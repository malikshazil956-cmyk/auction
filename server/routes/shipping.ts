import { Router, Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { query, queryOne, run } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireApprovedClientOrAdmin, requireAdmin } from '../middleware/auth';
import { fileUpload } from '../middleware/upload';
import { createAuditLog } from '../services/audit';
import { notifyUser } from '../services/notificationQueue';

const router = Router();

router.use(authenticateToken);
router.use(requireApprovedClientOrAdmin);

// List shipments
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { status, clientId } = req.query;

    let sql = `
      SELECT s.*, 
             u.full_name as client_name, u.company_name as client_company,
             l.lot_number, l.auction_house, l.make, l.model, l.year, l.chassis_code, l.photos_json,
             i.invoice_number, i.status as invoice_status
      FROM shipments s
      JOIN users u ON s.client_id = u.id
      JOIN auction_lots l ON s.lot_id = l.id
      LEFT JOIN invoices i ON s.invoice_id = i.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (user.role === 'client') {
      sql += ' AND s.client_id = ?';
      params.push(user.id);
    } else if (clientId && typeof clientId === 'string') {
      sql += ' AND s.client_id = ?';
      params.push(clientId);
    }

    if (status && typeof status === 'string' && status !== 'all') {
      sql += ' AND s.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY s.created_at DESC';

    const shipments = await query<any>(sql, params);

    // Attach documents count and photos
    const enriched = await Promise.all(
      shipments.map(async (s) => {
        let photos = [];
        try { photos = JSON.parse(s.photos_json || '[]'); } catch {}

        const docs = await query<any>(
          'SELECT id, doc_type, file_name, file_size, mime_type, uploaded_at FROM shipping_documents WHERE shipment_id = ?',
          [s.id]
        );

        return {
          ...s,
          photos,
          documents: docs
        };
      })
    );

    res.json(enriched);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Update shipment status and vessel details
router.post('/:id/update', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, shippingType, destinationPort, vesselName, voyageNumber, bookingReference, etdDate, etaDate, notes } = req.body;

    const validStatuses = ['pending_booking', 'booked', 'loaded', 'departed', 'arrived'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid shipment status' });
    }

    const shipment = await queryOne<{ id: string; client_id: string; status: string }>(
      'SELECT id, client_id, status FROM shipments WHERE id = ?',
      [req.params.id]
    );

    if (!shipment) return res.status(404).json({ error: 'Shipment record not found' });

    const now = new Date().toISOString();
    await run(
      `UPDATE shipments 
       SET status = COALESCE(?, status),
           shipping_type = COALESCE(?, shipping_type),
           destination_port = COALESCE(?, destination_port),
           vessel_name = ?,
           voyage_number = ?,
           booking_reference = ?,
           etd_date = ?,
           eta_date = ?,
           notes = ?,
           updated_at = ?
       WHERE id = ?`,
      [
        status || null,
        shippingType || null,
        destinationPort || null,
        vesselName || null,
        voyageNumber || null,
        bookingReference || null,
        etdDate || null,
        etaDate || null,
        notes || null,
        now,
        shipment.id
      ]
    );

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'shipping.updated',
      target_type: 'shipments',
      target_id: shipment.id,
      details: { newStatus: status, vesselName, bookingReference },
      ip_address: req.ip
    });

    if (status && status !== shipment.status) {
      await notifyUser(
        shipment.client_id,
        'Shipment Status Updated',
        `Your vehicle shipment tracking status is now: ${status.replace('_', ' ').toUpperCase()}.`
      );
    }

    res.json({ success: true, message: 'Shipment updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Upload shipping document
router.post('/:id/documents', requireAdmin, fileUpload.single('shipping_doc'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'File is required' });
    }

    const { docType } = req.body;
    const validDocTypes = ['export_certificate', 'bill_of_lading', 'inspection_certificate', 'commercial_invoice', 'other'];
    if (!validDocTypes.includes(docType)) {
      return res.status(400).json({ error: `Invalid docType. Must be one of: ${validDocTypes.join(', ')}` });
    }

    const shipment = await queryOne<{ id: string; client_id: string }>(
      'SELECT id, client_id FROM shipments WHERE id = ?',
      [req.params.id]
    );

    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

    const docId = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO shipping_documents (
        id, shipment_id, doc_type, file_name, file_path, file_size, mime_type, uploaded_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        docId,
        shipment.id,
        docType,
        req.file.originalname,
        req.file.path,
        req.file.size,
        req.file.mimetype,
        now
      ]
    );

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'shipping.doc_uploaded',
      target_type: 'shipping_documents',
      target_id: docId,
      details: { docType, fileName: req.file.originalname },
      ip_address: req.ip
    });

    await notifyUser(
      shipment.client_id,
      'Shipping Document Uploaded',
      `A new document (${docType.replace('_', ' ')}) has been uploaded for your shipment.`
    );

    res.status(201).json({ success: true, docId, message: 'Shipping document uploaded securely.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Secure, authorized document download
router.get('/documents/:docId/download', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const doc = await queryOne<{
      id: string;
      shipment_id: string;
      doc_type: string;
      file_name: string;
      file_path: string;
      mime_type: string;
      client_id: string;
    }>(
      `SELECT d.*, s.client_id 
       FROM shipping_documents d
       JOIN shipments s ON d.shipment_id = s.id
       WHERE d.id = ?`,
      [req.params.docId]
    );

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Authorization check: only owning client or admin can download!
    if (user.role === 'client' && doc.client_id !== user.id) {
      return res.status(403).json({ error: 'Unauthorized to access this document.' });
    }

    if (!fs.existsSync(doc.file_path)) {
      return res.status(404).json({ error: 'Stored document file is missing on server.' });
    }

    // Set download headers
    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.file_name)}"`);
    fs.createReadStream(doc.file_path).pipe(res);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
