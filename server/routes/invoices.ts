import { Router, Response } from 'express';
import { query, queryOne, run } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireApprovedClientOrAdmin, requireAdmin } from '../middleware/auth';
import { generateInvoiceForWonLot } from '../services/invoiceGenerator';
import { createAuditLog } from '../services/audit';
import { notifyUser } from '../services/notificationQueue';

const router = Router();

router.use(authenticateToken);
router.use(requireApprovedClientOrAdmin);

// Sanitize string to prevent CSV formula injection in spreadsheet software
function sanitizeCsvCell(value: any): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`; // prefix with apostrophe to neutralize formula execution
  }
  return `"${str.replace(/"/g, '""')}"`;
}

// List invoices
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { status, clientId } = req.query;

    let sql = `
      SELECT i.*, 
             u.full_name as client_name, u.company_name as client_company, u.email as client_email,
             l.lot_number, l.auction_house, l.make, l.model, l.year
      FROM invoices i
      JOIN users u ON i.client_id = u.id
      LEFT JOIN auction_lots l ON i.lot_id = l.id
      WHERE 1=1
    `;
    const params: any[] = [];

    // Client scope enforcement
    if (user.role === 'client') {
      sql += ' AND i.client_id = ?';
      params.push(user.id);
    } else if (clientId && typeof clientId === 'string') {
      sql += ' AND i.client_id = ?';
      params.push(clientId);
    }

    if (status && typeof status === 'string' && status !== 'all') {
      sql += ' AND i.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY i.created_at DESC';

    const invoices = await query<any>(sql, params);

    const formatted = invoices.map(inv => {
      let lineItems = [];
      let bankDetails = {};
      try {
        lineItems = JSON.parse(inv.line_items_json || '[]');
      } catch {}
      try {
        bankDetails = JSON.parse(inv.company_bank_details_snapshot || '{}');
      } catch {}
      return {
        ...inv,
        lineItems,
        bankDetails
      };
    });

    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Single invoice detail
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const invoice = await queryOne<any>(
      `SELECT i.*, 
              u.full_name as client_name, u.company_name as client_company, u.email as client_email,
              u.phone as client_phone, u.country as client_country,
              l.lot_number, l.auction_house, l.make, l.model, l.year, l.chassis_code
       FROM invoices i
       JOIN users u ON i.client_id = u.id
       LEFT JOIN auction_lots l ON i.lot_id = l.id
       WHERE i.id = ?`,
      [req.params.id]
    );

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // Client authorization check
    if (user.role === 'client' && invoice.client_id !== user.id) {
      return res.status(403).json({ error: 'Unauthorized to view this invoice' });
    }

    let lineItems = [];
    let bankDetails = {};
    try {
      lineItems = JSON.parse(invoice.line_items_json || '[]');
    } catch {}
    try {
      bankDetails = JSON.parse(invoice.company_bank_details_snapshot || '{}');
    } catch {}

    res.json({
      ...invoice,
      lineItems,
      bankDetails
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Generate invoice for won bid
router.post('/generate', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { bidRequestId, destinationPort, shippingType, dueDateDays, applyDepositJpy } = req.body;

    if (!bidRequestId) {
      return res.status(400).json({ error: 'Bid request ID is required' });
    }
    if (!destinationPort) {
      return res.status(400).json({ error: 'Destination port is required' });
    }

    const invoiceId = await generateInvoiceForWonLot({
      bidRequestId,
      destinationPort,
      shippingType: shippingType === 'Container' ? 'Container' : 'RORO',
      dueDateDays: Number(dueDateDays) || 5,
      applyDepositJpy: typeof applyDepositJpy === 'number' ? applyDepositJpy : undefined,
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      actorRole: 'admin'
    });

    const invoice = await queryOne<{ invoice_number: string; client_id: string }>(
      'SELECT invoice_number, client_id FROM invoices WHERE id = ?',
      [invoiceId]
    );

    if (invoice) {
      await notifyUser(
        invoice.client_id,
        'Export Invoice Issued',
        `Invoice ${invoice.invoice_number} has been generated and issued for your won vehicle.`
      );
    }

    res.status(201).json({
      success: true,
      invoiceId,
      message: 'Invoice created successfully with frozen itemization snapshot.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Update invoice status (e.g. paid, partially_paid, cancelled)
router.post('/:id/status', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.body;
    const valid = ['issued', 'paid', 'partially_paid', 'overdue', 'cancelled'];
    if (!valid.includes(status)) {
      return res.status(400).json({ error: 'Invalid invoice status' });
    }

    const now = new Date().toISOString();
    await run('UPDATE invoices SET status = ?, updated_at = ? WHERE id = ?', [status, now, req.params.id]);

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: `invoice.status_${status}`,
      target_type: 'invoices',
      target_id: req.params.id,
      details: { newStatus: status },
      ip_address: req.ip
    });

    res.json({ success: true, message: `Invoice status updated to ${status}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: CSV export with formula injection prevention
router.get('/export/csv', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const invoices = await query<any>(`
      SELECT i.invoice_number, i.status, i.subtotal_jpy, i.deposit_applied_jpy, i.amount_due_jpy,
             i.due_date, i.issued_at,
             u.full_name as client_name, u.company_name as client_company, u.email as client_email,
             l.lot_number, l.make, l.model, l.year
      FROM invoices i
      JOIN users u ON i.client_id = u.id
      LEFT JOIN auction_lots l ON i.lot_id = l.id
      ORDER BY i.created_at DESC
    `);

    const headers = [
      'Invoice Number', 'Client Name', 'Company', 'Email', 'Vehicle Lot',
      'Make / Model', 'Year', 'Status', 'Subtotal (JPY)', 'Deposit Applied (JPY)',
      'Amount Due (JPY)', 'Due Date', 'Issued Date'
    ];

    const lines = [headers.join(',')];

    for (const inv of invoices) {
      const row = [
        sanitizeCsvCell(inv.invoice_number),
        sanitizeCsvCell(inv.client_name),
        sanitizeCsvCell(inv.client_company),
        sanitizeCsvCell(inv.client_email),
        sanitizeCsvCell(inv.lot_number || 'N/A'),
        sanitizeCsvCell(`${inv.make || ''} ${inv.model || ''}`.trim() || 'N/A'),
        sanitizeCsvCell(inv.year || ''),
        sanitizeCsvCell(inv.status),
        sanitizeCsvCell(inv.subtotal_jpy),
        sanitizeCsvCell(inv.deposit_applied_jpy),
        sanitizeCsvCell(inv.amount_due_jpy),
        sanitizeCsvCell(inv.due_date),
        sanitizeCsvCell(inv.issued_at || '')
      ];
      lines.push(row.join(','));
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="invoices-export-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(lines.join('\r\n'));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
