import { Router, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { query, queryOne, run, transaction } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireApprovedClientOrAdmin, requireAdmin } from '../middleware/auth';
import { getClientBalanceSummary, atomicReserveBidHold, releaseBidHold } from '../services/depositLedger';
import { createAuditLog } from '../services/audit';
import { notifyUser } from '../services/notificationQueue';

const router = Router();

router.use(authenticateToken);
router.use(requireApprovedClientOrAdmin);

const SubmitBidSchema = z.object({
  lotId: z.string().min(1),
  maxBidJpy: z.number().int().positive('Max bid must be a positive integer in JPY'),
  targetPriceJpy: z.number().int().positive().optional().nullable(),
  clientNotes: z.string().max(500).optional().nullable()
});

// List bid requests
// If client: only their own bid requests!
// If admin: all bid requests with client and lot details, filterable
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { status, clientId, auctionHouse } = req.query;

    let sql = `
      SELECT b.*, 
             l.lot_number, l.auction_house, l.auction_date, l.auction_closing_time,
             l.make, l.model, l.year, l.grade, l.starting_price_jpy, l.photos_json,
             u.full_name as client_name, u.company_name as client_company, u.email as client_email
      FROM bid_requests b
      JOIN auction_lots l ON b.lot_id = l.id
      JOIN users u ON b.client_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    // Client authorization scoping: clients can NEVER see another client's bids
    if (user.role === 'client') {
      sql += ' AND b.client_id = ?';
      params.push(user.id);
    } else if (user.role === 'admin' && clientId && typeof clientId === 'string') {
      sql += ' AND b.client_id = ?';
      params.push(clientId);
    }

    if (status && typeof status === 'string' && status !== 'all') {
      sql += ' AND b.status = ?';
      params.push(status);
    }

    if (auctionHouse && typeof auctionHouse === 'string') {
      sql += ' AND l.auction_house = ?';
      params.push(auctionHouse);
    }

    sql += ' ORDER BY b.created_at DESC';

    const rows = await query<any>(sql, params);

    const formatted = rows.map((r) => {
      let photos = [];
      try {
        photos = JSON.parse(r.photos_json || '[]');
      } catch {
        photos = [];
      }
      return {
        ...r,
        photos
      };
    });

    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Client submits a new bid request
router.post('/submit', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    if (user.role !== 'client') {
      return res.status(403).json({ error: 'Only approved client accounts can submit bid requests.' });
    }

    const parseResult = SubmitBidSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parseResult.error.issues.map(i => i.message)
      });
    }

    const { lotId, maxBidJpy, targetPriceJpy, clientNotes } = parseResult.data;

    // 1. Fetch auction lot and verify status and authoritative closing time
    const lot = await queryOne<{
      id: string;
      status: string;
      starting_price_jpy: number;
      auction_closing_time: string;
      lot_number: string;
      make: string;
      model: string;
      auction_house: string;
    }>('SELECT id, status, starting_price_jpy, auction_closing_time, lot_number, make, model, auction_house FROM auction_lots WHERE id = ?', [lotId]);

    if (!lot) {
      return res.status(404).json({ error: 'Auction lot not found.' });
    }

    if (lot.status !== 'active') {
      return res.status(400).json({ error: `Auction lot is no longer active (Status: ${lot.status}).` });
    }

    // Authoritative server timestamp check: ensure auction has not ended
    const nowServer = new Date();
    const closingTime = new Date(lot.auction_closing_time);
    if (nowServer >= closingTime) {
      return res.status(400).json({ error: 'Bidding has closed for this vehicle. Auction deadline has passed.' });
    }

    // Starting price check
    if (maxBidJpy < lot.starting_price_jpy) {
      return res.status(400).json({
        error: `Authorized maximum bid (¥${maxBidJpy.toLocaleString()}) cannot be less than the starting price (¥${lot.starting_price_jpy.toLocaleString()}).`
      });
    }

    // 2. Check for existing active bid request on this lot by this client
    const existing = await queryOne<{ id: string; status: string }>(
      "SELECT id, status FROM bid_requests WHERE client_id = ? AND lot_id = ? AND status IN ('pending', 'approved', 'locked', 'bid_placed')",
      [user.id, lot.id]
    );
    if (existing) {
      return res.status(400).json({
        error: `You already have an active bid request (#${existing.id.slice(0, 8)}) for this lot in status '${existing.status}'.`
      });
    }

    // 3. Deposit balance verification & atomic hold reservation
    const balance = await getClientBalanceSummary(user.id);
    const requiredDeposit = user.required_deposit_jpy || 100000;

    if (balance.availableBalanceJpy < requiredDeposit) {
      return res.status(402).json({
        error: `Insufficient available deposit. Required: ¥${requiredDeposit.toLocaleString()}, Available: ¥${balance.availableBalanceJpy.toLocaleString()}. Please submit a deposit transfer to proceed.`,
        requiredDeposit,
        availableBalance: balance.availableBalanceJpy
      });
    }

    const bidRequestId = crypto.randomUUID();
    const nowIso = nowServer.toISOString();

    // Atomic insert and hold assignment
    await transaction(async () => {
      await run(
        `INSERT INTO bid_requests (
          id, lot_id, client_id, max_bid_jpy, target_price_jpy, client_notes,
          status, deposit_hold_amount_jpy, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
        [
          bidRequestId,
          lot.id,
          user.id,
          maxBidJpy,
          targetPriceJpy || null,
          clientNotes || null,
          requiredDeposit,
          nowIso,
          nowIso
        ]
      );
    });

    await createAuditLog({
      actor_id: user.id,
      actor_email: user.email,
      actor_role: 'client',
      action: 'bid.submitted',
      target_type: 'bid_requests',
      target_id: bidRequestId,
      details: {
        lotId: lot.id,
        lotNumber: lot.lot_number,
        maxBidJpy,
        holdAmount: requiredDeposit
      },
      ip_address: req.ip
    });

    res.status(201).json({
      success: true,
      bidRequestId,
      message: 'Bid request submitted successfully. Our auction bidding desk will review and confirm authorization.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Client cancels their bid request
router.post('/:id/cancel', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const bid = await queryOne<{
      id: string;
      client_id: string;
      status: string;
      lot_id: string;
      deposit_hold_amount_jpy: number;
    }>('SELECT id, client_id, status, lot_id, deposit_hold_amount_jpy FROM bid_requests WHERE id = ?', [req.params.id]);

    if (!bid) {
      return res.status(404).json({ error: 'Bid request not found.' });
    }

    // Authorization check
    if (user.role === 'client' && bid.client_id !== user.id) {
      return res.status(403).json({ error: 'Unauthorized to cancel another client’s bid request.' });
    }

    // Only cancellable if pending or approved and NOT locked/placed/won
    if (bid.status === 'locked' || bid.status === 'bid_placed' || bid.status === 'won') {
      return res.status(400).json({
        error: `Cannot cancel: Request is already '${bid.status}'. Bidding execution is locked or completed.`
      });
    }

    if (bid.status === 'cancelled' || bid.status === 'rejected' || bid.status === 'lost') {
      return res.status(400).json({
        error: `Bid request is already in terminal state '${bid.status}'.`
      });
    }

    const nowIso = new Date().toISOString();

    await transaction(async () => {
      // Release deposit hold
      await releaseBidHold(bid.id);

      await run(
        `UPDATE bid_requests 
         SET status = 'cancelled', deposit_hold_amount_jpy = 0, updated_at = ?
         WHERE id = ?`,
        [nowIso, bid.id]
      );
    });

    await createAuditLog({
      actor_id: user.id,
      actor_email: user.email,
      actor_role: user.role,
      action: 'bid.cancelled',
      target_type: 'bid_requests',
      target_id: bid.id,
      details: { previousStatus: bid.status },
      ip_address: req.ip
    });

    res.json({ success: true, message: 'Bid request cancelled. Any deposit hold has been released.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ADMIN: Approve bid request
router.post('/:id/approve', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { authorizedMaxBidJpy } = req.body;
    const bid = await queryOne<{ id: string; client_id: string; status: string; max_bid_jpy: number }>(
      'SELECT id, client_id, status, max_bid_jpy FROM bid_requests WHERE id = ?',
      [req.params.id]
    );

    if (!bid) return res.status(404).json({ error: 'Bid request not found' });
    if (bid.status !== 'pending') {
      return res.status(400).json({ error: `Cannot approve: Status is already '${bid.status}'` });
    }

    const finalMaxBid = typeof authorizedMaxBidJpy === 'number' && authorizedMaxBidJpy > 0
      ? authorizedMaxBidJpy
      : bid.max_bid_jpy;

    const now = new Date().toISOString();
    await run(
      `UPDATE bid_requests 
       SET status = 'approved', approved_by = ?, approved_at = ?, max_bid_jpy = ?, updated_at = ?
       WHERE id = ?`,
      [req.user!.id, now, finalMaxBid, now, bid.id]
    );

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'bid.approved',
      target_type: 'bid_requests',
      target_id: bid.id,
      details: { authorizedMaxBidJpy: finalMaxBid },
      ip_address: req.ip
    });

    await notifyUser(
      bid.client_id,
      'Bid Request Approved',
      `Your bid request for Lot #${bid.id.slice(0, 8)} has been approved with ceiling ¥${finalMaxBid.toLocaleString()}.`
    );

    res.json({ success: true, message: 'Bid request approved for execution.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ADMIN: Reject bid request
router.post('/:id/reject', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { rejectionReason } = req.body;
    const bid = await queryOne<{ id: string; client_id: string; status: string }>(
      'SELECT id, client_id, status FROM bid_requests WHERE id = ?',
      [req.params.id]
    );

    if (!bid) return res.status(404).json({ error: 'Bid request not found' });
    if (bid.status !== 'pending' && bid.status !== 'approved') {
      return res.status(400).json({ error: `Cannot reject: Request is already in '${bid.status}' status.` });
    }

    const now = new Date().toISOString();

    await transaction(async () => {
      // Release deposit hold
      await releaseBidHold(bid.id);

      await run(
        `UPDATE bid_requests 
         SET status = 'rejected', rejection_reason = ?, deposit_hold_amount_jpy = 0, updated_at = ?
         WHERE id = ?`,
        [rejectionReason || 'Declined by auction desk', now, bid.id]
      );
    });

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'bid.rejected',
      target_type: 'bid_requests',
      target_id: bid.id,
      details: { rejectionReason },
      ip_address: req.ip
    });

    await notifyUser(
      bid.client_id,
      'Bid Request Declined',
      `Your bid request for Lot #${bid.id.slice(0, 8)} was declined. Reason: ${rejectionReason || 'Declined by bidding desk'}.`
    );

    res.json({ success: true, message: 'Bid request rejected and hold released.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ADMIN: Lock bid request before live auction bidding execution
router.post('/:id/lock', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const bid = await queryOne<{ id: string; client_id: string; status: string }>(
      'SELECT id, client_id, status FROM bid_requests WHERE id = ?',
      [req.params.id]
    );

    if (!bid) return res.status(404).json({ error: 'Bid request not found' });
    if (bid.status !== 'approved') {
      return res.status(400).json({ error: `Cannot lock: Must be in 'approved' status, currently '${bid.status}'.` });
    }

    const now = new Date().toISOString();
    await run(
      `UPDATE bid_requests 
       SET status = 'locked', locked_by = ?, locked_at = ?, updated_at = ?
       WHERE id = ?`,
      [req.user!.id, now, now, bid.id]
    );

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'bid.locked',
      target_type: 'bid_requests',
      target_id: bid.id,
      details: {},
      ip_address: req.ip
    });

    res.json({ success: true, message: 'Bid request locked for live execution.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ADMIN: Record actual bid placed in Japanese auction house
router.post('/:id/record-bid-placed', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { actualBidPlacedJpy } = req.body;
    if (typeof actualBidPlacedJpy !== 'number' || actualBidPlacedJpy <= 0) {
      return res.status(400).json({ error: 'Valid actual bid placed in JPY is required.' });
    }

    const bid = await queryOne<{ id: string; client_id: string; status: string }>(
      'SELECT id, client_id, status FROM bid_requests WHERE id = ?',
      [req.params.id]
    );

    if (!bid) return res.status(404).json({ error: 'Bid request not found' });
    if (bid.status !== 'locked' && bid.status !== 'approved') {
      return res.status(400).json({ error: `Cannot record bid placement: status is '${bid.status}'.` });
    }

    const now = new Date().toISOString();
    await run(
      `UPDATE bid_requests 
       SET status = 'bid_placed', actual_bid_placed_jpy = ?, actual_bid_placed_at = ?, updated_at = ?
       WHERE id = ?`,
      [actualBidPlacedJpy, now, now, bid.id]
    );

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'bid.placed_recorded',
      target_type: 'bid_requests',
      target_id: bid.id,
      details: { actualBidPlacedJpy },
      ip_address: req.ip
    });

    await notifyUser(
      bid.client_id,
      'Bid Placed at Auction',
      `Our staff has submitted your bid of ¥${actualBidPlacedJpy.toLocaleString()} at the auction hall.`
    );

    res.json({ success: true, message: 'Actual bid placement recorded.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ADMIN: Record auction outcome (Won / Lost)
router.post('/:id/record-result', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { outcome, hammerPriceJpy } = req.body;
    if (outcome !== 'won' && outcome !== 'lost') {
      return res.status(400).json({ error: "Outcome must be 'won' or 'lost'." });
    }

    if (outcome === 'won' && (!hammerPriceJpy || hammerPriceJpy <= 0)) {
      return res.status(400).json({ error: 'Final hammer price in JPY is required when recording a won vehicle.' });
    }

    const bid = await queryOne<{ id: string; client_id: string; lot_id: string; status: string }>(
      'SELECT id, client_id, lot_id, status FROM bid_requests WHERE id = ?',
      [req.params.id]
    );

    if (!bid) return res.status(404).json({ error: 'Bid request not found' });

    const now = new Date().toISOString();

    await transaction(async () => {
      if (outcome === 'won') {
        await run(
          `UPDATE bid_requests 
           SET status = 'won', hammer_price_jpy = ?, result_recorded_by = ?, result_recorded_at = ?, updated_at = ?
           WHERE id = ?`,
          [hammerPriceJpy, req.user!.id, now, now, bid.id]
        );

        // Update lot status to ended and record verified sold price
        await run(
          `UPDATE auction_lots 
           SET status = 'ended', sold_price_jpy = ?, updated_at = ?
           WHERE id = ?`,
          [hammerPriceJpy, now, bid.lot_id]
        );
      } else {
        // Lost: safely release deposit hold
        await releaseBidHold(bid.id);

        await run(
          `UPDATE bid_requests 
           SET status = 'lost', hammer_price_jpy = COALESCE(?, hammer_price_jpy), 
               deposit_hold_amount_jpy = 0, result_recorded_by = ?, result_recorded_at = ?, updated_at = ?
           WHERE id = ?`,
          [hammerPriceJpy || null, req.user!.id, now, now, bid.id]
        );

        await run(
          `UPDATE auction_lots 
           SET status = 'ended', sold_price_jpy = COALESCE(?, sold_price_jpy), updated_at = ?
           WHERE id = ?`,
          [hammerPriceJpy || null, now, bid.lot_id]
        );
      }
    });

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: `bid.result_${outcome}`,
      target_type: 'bid_requests',
      target_id: bid.id,
      details: { outcome, hammerPriceJpy },
      ip_address: req.ip
    });

    if (outcome === 'won') {
      await notifyUser(
        bid.client_id,
        'Auction Result: WON!',
        `Congratulations! Vehicle won at hammer price ¥${hammerPriceJpy.toLocaleString()}. An itemized export invoice is ready to be issued.`
      );
    } else {
      await notifyUser(
        bid.client_id,
        'Auction Result: Outbid',
        'The lot did not close within your authorized ceiling. Your deposit hold has been returned to your available balance.'
      );
    }

    res.json({ success: true, message: `Auction outcome recorded as ${outcome.toUpperCase()}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
