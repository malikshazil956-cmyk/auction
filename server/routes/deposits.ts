import { Router, Response } from 'express';
import { query, queryOne } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireApprovedClientOrAdmin, requireAdmin } from '../middleware/auth';
import { fileUpload } from '../middleware/upload';
import {
  getClientBalanceSummary,
  recordDepositTransaction,
  verifyDepositTransaction
} from '../services/depositLedger';
import { notifyUser } from '../services/notificationQueue';

const router = Router();

router.use(authenticateToken);
router.use(requireApprovedClientOrAdmin);

// Get client deposit ledger and balance summary
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { clientId, status } = req.query;

    let targetClientId = user.id;
    if (user.role === 'admin' && clientId && typeof clientId === 'string') {
      targetClientId = clientId;
    }

    let sql = `
      SELECT d.*, 
             u.full_name as client_name, u.company_name as client_company, u.email as client_email,
             v.full_name as verified_by_name
      FROM deposit_ledger d
      JOIN users u ON d.client_id = u.id
      LEFT JOIN users v ON d.verified_by = v.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (user.role === 'client') {
      sql += ' AND d.client_id = ?';
      params.push(user.id);
    } else if (clientId) {
      sql += ' AND d.client_id = ?';
      params.push(targetClientId);
    }

    if (status && typeof status === 'string' && status !== 'all') {
      sql += ' AND d.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY d.created_at DESC';

    const transactions = await query<any>(sql, params);
    const balance = await getClientBalanceSummary(targetClientId);

    res.json({
      balance,
      transactions
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Client submits bank transfer notification
router.post('/submit-transfer', fileUpload.single('transfer_proof'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { amountJpy, referenceNumber, notes } = req.body;

    const parsedAmount = Number(amountJpy);
    if (!parsedAmount || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Valid deposit amount in JPY is required.' });
    }
    if (!referenceNumber || !String(referenceNumber).trim()) {
      return res.status(400).json({ error: 'Bank transfer reference number is required.' });
    }

    const proofFilePath = req.file ? req.file.path : undefined;

    const depositId = await recordDepositTransaction({
      clientId: user.id,
      type: 'deposit_received',
      amountJpy: parsedAmount,
      referenceNumber: String(referenceNumber).trim(),
      notes: notes ? String(notes).trim() : undefined,
      proofFilePath,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      autoVerify: false // Requires admin verification
    });

    res.status(201).json({
      success: true,
      depositId,
      message: 'Bank transfer notice submitted. Funds will be credited to your available balance upon banking verification.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin verifies or rejects deposit
router.post('/:id/verify', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, adminNotes } = req.body;
    if (status !== 'verified' && status !== 'rejected') {
      return res.status(400).json({ error: "Status must be 'verified' or 'rejected'." });
    }

    await verifyDepositTransaction(
      req.params.id,
      req.user!.id,
      req.user!.email,
      status,
      adminNotes
    );

    const deposit = await queryOne<{ client_id: string; amount_jpy: number }>(
      'SELECT client_id, amount_jpy FROM deposit_ledger WHERE id = ?',
      [req.params.id]
    );

    if (deposit) {
      const title = status === 'verified' ? 'Deposit Verified & Credited' : 'Deposit Slip Rejected';
      const msg = status === 'verified'
        ? `Your bank transfer of ¥${Math.abs(deposit.amount_jpy).toLocaleString()} has been confirmed and credited to your available balance.`
        : `Your bank transfer submission was rejected. Reason: ${adminNotes || 'Remittance could not be verified'}.`;
      await notifyUser(deposit.client_id, title, msg);
    }

    res.json({ success: true, message: `Deposit record marked as ${status}.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin manual transaction (adjustment, received wire, refund)
router.post('/admin-record', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { clientId, type, amountJpy, referenceNumber, notes } = req.body;
    const validTypes = ['deposit_received', 'adjustment', 'refund', 'deduction_applied'];

    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: `Invalid transaction type. Must be one of: ${validTypes.join(', ')}` });
    }
    if (!clientId) {
      return res.status(400).json({ error: 'Client ID is required' });
    }
    if (typeof amountJpy !== 'number' || amountJpy === 0) {
      return res.status(400).json({ error: 'Valid non-zero amount in JPY is required' });
    }

    const client = await queryOne<{ id: string }>("SELECT id FROM users WHERE id = ? AND role = 'client'", [clientId]);
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const id = await recordDepositTransaction({
      clientId,
      type,
      amountJpy,
      referenceNumber: referenceNumber || `ADMIN-${Date.now()}`,
      notes,
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      actorRole: 'admin',
      autoVerify: true // Admin created records are verified immediately
    });

    res.json({ success: true, transactionId: id, message: 'Ledger transaction recorded successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
