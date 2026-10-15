import { Router, Response } from 'express';
import { query, queryOne, run } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireAdmin } from '../middleware/auth';
import { createAuditLog } from '../services/audit';
import { notifyUser } from '../services/notificationQueue';
import { getClientBalanceSummary } from '../services/depositLedger';

const router = Router();

// Protect all admin routes with auth + requireAdmin
router.use(authenticateToken);
router.use(requireAdmin);

// List clients with status filtering and balance summary
router.get('/clients', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, search } = req.query;
    let sql = `
      SELECT id, email, role, status, full_name, company_name, country, phone, whatsapp,
             trade_license_path, rejection_reason, admin_notes, required_deposit_jpy,
             custom_commission_jpy, created_at, approved_at
      FROM users WHERE role = 'client'
    `;
    const params: any[] = [];

    if (status && typeof status === 'string') {
      sql += ' AND status = ?';
      params.push(status);
    }

    if (search && typeof search === 'string') {
      sql += ' AND (email LIKE ? OR full_name LIKE ? OR company_name LIKE ? OR country LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY created_at DESC';

    const clients = await query<any>(sql, params);

    // Attach verified balance and active holds to each client
    const enriched = await Promise.all(
      clients.map(async (c) => {
        const balance = await getClientBalanceSummary(c.id);
        return {
          ...c,
          hasTradeLicense: Boolean(c.trade_license_path),
          balance
        };
      })
    );

    res.json(enriched);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get single client details
router.get('/clients/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const client = await queryOne<any>(
      `SELECT id, email, role, status, full_name, company_name, country, phone, whatsapp,
              trade_license_path, rejection_reason, admin_notes, required_deposit_jpy,
              custom_commission_jpy, created_at, approved_at
       FROM users WHERE id = ? AND role = 'client'`,
      [req.params.id]
    );

    if (!client) {
      return res.status(404).json({ error: 'Client account not found' });
    }

    const balance = await getClientBalanceSummary(client.id);
    const ledger = await query<any>(
      'SELECT * FROM deposit_ledger WHERE client_id = ? ORDER BY created_at DESC',
      [client.id]
    );
    const bids = await query<any>(
      `SELECT b.*, l.make, l.model, l.year, l.lot_number, l.auction_house 
       FROM bid_requests b
       JOIN auction_lots l ON b.lot_id = l.id
       WHERE b.client_id = ? ORDER BY b.created_at DESC`,
      [client.id]
    );

    res.json({
      client: {
        ...client,
        hasTradeLicense: Boolean(client.trade_license_path)
      },
      balance,
      ledger,
      bids
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update client account status (approve, reject, suspend, reactivate)
router.post('/clients/:id/status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, rejectionReason, adminNotes } = req.body;
    const validStatuses = ['approved', 'rejected', 'suspended', 'pending'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const client = await queryOne<{ id: string; email: string; status: string; full_name: string }>(
      "SELECT id, email, status, full_name FROM users WHERE id = ? AND role = 'client'",
      [req.params.id]
    );

    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const now = new Date().toISOString();
    let approvedAt = null;
    if (status === 'approved') {
      approvedAt = now;
    }

    await run(
      `UPDATE users 
       SET status = ?, 
           rejection_reason = ?, 
           admin_notes = COALESCE(?, admin_notes),
           approved_at = COALESCE(?, approved_at),
           updated_at = ?
       WHERE id = ?`,
      [status, rejectionReason || null, adminNotes || null, approvedAt, now, client.id]
    );

    // If suspended or rejected, terminate any active sessions
    if (status === 'suspended' || status === 'rejected') {
      await run('DELETE FROM sessions WHERE user_id = ?', [client.id]);
    }

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: `client.status_${status}`,
      target_type: 'users',
      target_id: client.id,
      details: {
        oldStatus: client.status,
        newStatus: status,
        rejectionReason: rejectionReason || null
      },
      ip_address: req.ip
    });

    // Notify client of status change
    let msg = `Your account status has been updated to '${status}'.`;
    if (status === 'approved') {
      msg = 'Congratulations! Your dealer account has been approved. You now have full access to Japanese vehicle auction inventory and bidding requests.';
    } else if (status === 'rejected') {
      msg = `Your registration was not approved. Reason: ${rejectionReason || 'Compliance criteria not met'}.`;
    } else if (status === 'suspended') {
      msg = 'Your dealer account has been suspended by administration. Please contact support.';
    }

    await notifyUser(client.id, `Account Status: ${status.toUpperCase()}`, msg);

    res.json({ success: true, message: `Client status updated to ${status}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Configure client deposit requirement and custom commission
router.post('/clients/:id/settings', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { requiredDepositJpy, customCommissionJpy, adminNotes } = req.body;
    const now = new Date().toISOString();

    await run(
      `UPDATE users 
       SET required_deposit_jpy = COALESCE(?, required_deposit_jpy),
           custom_commission_jpy = ?,
           admin_notes = COALESCE(?, admin_notes),
           updated_at = ?
       WHERE id = ? AND role = 'client'`,
      [
        typeof requiredDepositJpy === 'number' ? requiredDepositJpy : null,
        typeof customCommissionJpy === 'number' ? customCommissionJpy : null,
        adminNotes || null,
        now,
        req.params.id
      ]
    );

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'client.settings_updated',
      target_type: 'users',
      target_id: req.params.id,
      details: { requiredDepositJpy, customCommissionJpy },
      ip_address: req.ip
    });

    res.json({ success: true, message: 'Client settings updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Audit Logs query
router.get('/audit-logs', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { action, targetType, limit = 100 } = req.query;
    let sql = 'SELECT * FROM audit_logs WHERE 1=1';
    const params: any[] = [];

    if (action && typeof action === 'string') {
      sql += ' AND action LIKE ?';
      params.push(`%${action}%`);
    }
    if (targetType && typeof targetType === 'string') {
      sql += ' AND target_type = ?';
      params.push(targetType);
    }

    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(Math.min(Number(limit) || 100, 250));

    const logs = await query<any>(sql, params);
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// System Analytics (derived strictly from real records)
router.get('/analytics', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const totalClients = (await queryOne<{ count: number }>("SELECT COUNT(*) as count FROM users WHERE role = 'client'"))?.count || 0;
    const pendingClients = (await queryOne<{ count: number }>("SELECT COUNT(*) as count FROM users WHERE role = 'client' AND status = 'pending'"))?.count || 0;
    const approvedClients = (await queryOne<{ count: number }>("SELECT COUNT(*) as count FROM users WHERE role = 'client' AND status = 'approved'"))?.count || 0;

    const totalLots = (await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM auction_lots'))?.count || 0;
    const activeLots = (await queryOne<{ count: number }>("SELECT COUNT(*) as count FROM auction_lots WHERE status = 'active'"))?.count || 0;

    const bidsByStatus = await query<{ status: string; count: number }>(
      'SELECT status, COUNT(*) as count FROM bid_requests GROUP BY status'
    );
    const bidCounts: Record<string, number> = {};
    for (const row of bidsByStatus) {
      bidCounts[row.status] = row.count;
    }

    const wonCount = bidCounts['won'] || 0;
    const lostCount = bidCounts['lost'] || 0;
    const closedBids = wonCount + lostCount;
    const winRatePercent = closedBids > 0 ? Math.round((wonCount / closedBids) * 100) : null;

    // Financial totals strictly from verified ledger
    const totalDeposits = (await queryOne<{ total: number | null }>(
      "SELECT SUM(amount_jpy) as total FROM deposit_ledger WHERE type = 'deposit_received' AND status = 'verified'"
    ))?.total || 0;

    const totalInvoicesAmount = (await queryOne<{ total: number | null }>(
      "SELECT SUM(subtotal_jpy) as total FROM invoices WHERE status != 'cancelled'"
    ))?.total || 0;

    // Popular models from actual lots
    const popularModels = await query<{ make: string; model: string; count: number }>(
      'SELECT make, model, COUNT(*) as count FROM auction_lots GROUP BY make, model ORDER BY count DESC LIMIT 5'
    );

    res.json({
      clients: {
        total: totalClients,
        pending: pendingClients,
        approved: approvedClients
      },
      inventory: {
        totalLots,
        activeLots
      },
      bidding: {
        totalRequests: Object.values(bidCounts).reduce((a, b) => a + b, 0),
        pending: bidCounts['pending'] || 0,
        approved: bidCounts['approved'] || 0,
        locked: bidCounts['locked'] || 0,
        bidPlaced: bidCounts['bid_placed'] || 0,
        won: wonCount,
        lost: lostCount,
        winRatePercent
      },
      finances: {
        verifiedDepositsJpy: totalDeposits,
        totalInvoicedJpy: totalInvoicesAmount
      },
      popularModels
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// System Settings
router.get('/settings', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rows = await query<{ key: string; value_json: string }>('SELECT key, value_json FROM system_settings');
    const settings: Record<string, any> = {};
    for (const r of rows) {
      try {
        settings[r.key] = JSON.parse(r.value_json);
      } catch {
        settings[r.key] = r.value_json;
      }
    }
    res.json(settings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update System Settings
router.post('/settings/:key', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { key } = req.params;
    const valueJson = JSON.stringify(req.body);
    const now = new Date().toISOString();

    await run(
      'INSERT OR REPLACE INTO system_settings (key, value_json, updated_at) VALUES (?, ?, ?)',
      [key, valueJson, now]
    );

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'settings.updated',
      target_type: 'system_settings',
      target_id: key,
      details: { key },
      ip_address: req.ip
    });

    res.json({ success: true, message: `Setting '${key}' updated successfully` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
