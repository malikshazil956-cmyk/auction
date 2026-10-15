import { Router, Response } from 'express';
import { query, run } from '../db/index';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

// Get current user's in-app notifications
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const rows = await query<any>(
      'SELECT * FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC LIMIT 50',
      [user.id]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Mark notification as read
router.post('/:id/read', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    await run(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_id = ?',
      [req.params.id, user.id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Mark all as read
router.post('/read-all', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    await run(
      'UPDATE notifications SET is_read = 1 WHERE recipient_id = ?',
      [user.id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
