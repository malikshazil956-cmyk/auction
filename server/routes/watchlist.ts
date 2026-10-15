import { Router, Response } from 'express';
import crypto from 'crypto';
import { query, queryOne, run } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireApprovedClientOrAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);
router.use(requireApprovedClientOrAdmin);

// Get client's watchlisted lots
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const rows = await query<any>(`
      SELECT w.id as watchlist_id, w.created_at as saved_at,
             l.*
      FROM watchlists w
      JOIN auction_lots l ON w.lot_id = l.id
      WHERE w.client_id = ?
      ORDER BY w.created_at DESC
    `, [user.id]);

    const formatted = rows.map(r => {
      let photos = [];
      try { photos = JSON.parse(r.photos_json || '[]'); } catch {}
      return { ...r, photos };
    });

    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle lot on watchlist
router.post('/toggle', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { lotId } = req.body;
    if (!lotId) return res.status(400).json({ error: 'Lot ID is required' });

    const existing = await queryOne<{ id: string }>(
      'SELECT id FROM watchlists WHERE client_id = ? AND lot_id = ?',
      [user.id, lotId]
    );

    if (existing) {
      await run('DELETE FROM watchlists WHERE id = ?', [existing.id]);
      return res.json({ saved: false, message: 'Removed from watchlist' });
    } else {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      await run(
        'INSERT INTO watchlists (id, client_id, lot_id, created_at) VALUES (?, ?, ?, ?)',
        [id, user.id, lotId, now]
      );
      return res.json({ saved: true, message: 'Saved to watchlist' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List saved searches
router.get('/searches', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const searches = await query<any>(
      'SELECT * FROM saved_searches WHERE client_id = ? ORDER BY created_at DESC',
      [user.id]
    );

    const formatted = searches.map(s => {
      let criteria = {};
      try { criteria = JSON.parse(s.criteria_json || '{}'); } catch {}
      return { ...s, criteria };
    });

    res.json(formatted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Save search criteria
router.post('/searches', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { name, criteria, notifyEmail = 1 } = req.body;

    if (!name || !criteria) {
      return res.status(400).json({ error: 'Search name and filter criteria are required' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      'INSERT INTO saved_searches (id, client_id, name, criteria_json, notify_email, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, user.id, String(name).trim(), JSON.stringify(criteria), notifyEmail ? 1 : 0, now]
    );

    res.status(201).json({ success: true, id, message: 'Search criteria saved' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete saved search
router.delete('/searches/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    await run('DELETE FROM saved_searches WHERE id = ? AND client_id = ?', [req.params.id, user.id]);
    res.json({ success: true, message: 'Saved search removed' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
