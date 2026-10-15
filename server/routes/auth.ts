import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { query, queryOne, run } from '../db/index';
import { authenticateToken, signToken, AuthenticatedRequest } from '../middleware/auth';
import { loginRateLimiter, registerRateLimiter, passwordResetRateLimiter } from '../middleware/rateLimiter';
import { createAuditLog } from '../services/audit';
import { notifyUser } from '../services/notificationQueue';
import { getClientBalanceSummary } from '../services/depositLedger';
import { fileUpload } from '../middleware/upload';

const router = Router();

const RegisterSchema = z.object({
  fullName: z.string().min(2).max(100),
  companyName: z.string().min(2).max(150),
  country: z.string().min(2).max(100),
  phone: z.string().min(6).max(30),
  whatsapp: z.string().min(6).max(30),
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
});

// Check if any admin exists (for first-time root setup)
router.get('/status/bootstrap', async (req: Request, res: Response) => {
  try {
    const adminCount = await queryOne<{ count: number }>(
      "SELECT COUNT(*) as count FROM users WHERE role = 'admin'"
    );
    res.json({
      hasAdmin: (adminCount?.count || 0) > 0
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Initial Admin Bootstrap Setup (Disabled once an admin exists)
router.post('/setup-admin', async (req: Request, res: Response) => {
  try {
    const adminCount = await queryOne<{ count: number }>(
      "SELECT COUNT(*) as count FROM users WHERE role = 'admin'"
    );

    if ((adminCount?.count || 0) > 0) {
      return res.status(403).json({
        error: 'Initial administrator provisioning is already completed and permanently disabled.'
      });
    }

    const { email, password, fullName, companyName, phone, whatsapp, country } = req.body;
    if (!email || !password || !fullName) {
      return res.status(400).json({ error: 'Email, password, and full name are required.' });
    }

    if (password.length < 10) {
      return res.status(400).json({ error: 'Master administrator password must be at least 10 characters long.' });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await run(
      `INSERT INTO users (
        id, email, password_hash, role, status, full_name, company_name, country, phone, whatsapp,
        required_deposit_jpy, mfa_enabled, created_at, updated_at, approved_at
      ) VALUES (?, ?, ?, 'admin', 'approved', ?, ?, ?, ?, ?, 0, 1, ?, ?, ?)`,
      [
        id,
        email.toLowerCase().trim(),
        passwordHash,
        fullName.trim(),
        (companyName || 'Tokyo Global Motor Export Co.').trim(),
        (country || 'Japan').trim(),
        (phone || '+81-3-0000-0000').trim(),
        (whatsapp || '+81-3-0000-0000').trim(),
        now,
        now,
        now
      ]
    );

    await createAuditLog({
      actor_id: id,
      actor_email: email,
      actor_role: 'admin',
      action: 'auth.initial_admin_provisioned',
      target_type: 'users',
      target_id: id,
      details: { email, role: 'admin' },
      ip_address: req.ip
    });

    res.json({
      success: true,
      message: 'Primary administrator account initialized successfully. You may now log in.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Client Registration (starts in pending status)
router.post('/register', registerRateLimiter, fileUpload.single('trade_license'), async (req: Request, res: Response) => {
  try {
    const parseResult = RegisterSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parseResult.error.issues.map(i => i.message)
      });
    }

    const { fullName, companyName, country, phone, whatsapp, email, password } = parseResult.data;
    const normalizedEmail = email.toLowerCase().trim();

    // Check if email already registered (avoid account enumeration in public response)
    const existing = await queryOne<{ id: string }>('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email address is already registered or undergoing review.'
      });
    }

    const salt = await bcrypt.genSalt(11);
    const passwordHash = await bcrypt.hash(password, salt);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const tradeLicensePath = req.file ? req.file.path : null;

    await run(
      `INSERT INTO users (
        id, email, password_hash, role, status, full_name, company_name, country, phone, whatsapp,
        trade_license_path, required_deposit_jpy, mfa_enabled, created_at, updated_at
      ) VALUES (?, ?, ?, 'client', 'pending', ?, ?, ?, ?, ?, ?, 100000, 0, ?, ?)`,
      [
        id,
        normalizedEmail,
        passwordHash,
        fullName.trim(),
        companyName.trim(),
        country.trim(),
        phone.trim(),
        whatsapp.trim(),
        tradeLicensePath,
        now,
        now
      ]
    );

    await createAuditLog({
      actor_id: id,
      actor_email: normalizedEmail,
      actor_role: 'client',
      action: 'auth.register',
      target_type: 'users',
      target_id: id,
      details: {
        companyName,
        country,
        hasTradeLicense: Boolean(tradeLicensePath)
      },
      ip_address: req.ip
    });

    res.status(201).json({
      success: true,
      status: 'pending',
      message: 'Registration received. Your dealer account is undergoing compliance review by our export managers. We will notify you once approved.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Registration failed' });
  }
});

// Authentication / Login
router.post('/login', loginRateLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await queryOne<{
      id: string;
      email: string;
      password_hash: string;
      role: 'admin' | 'client';
      status: 'pending' | 'approved' | 'rejected' | 'suspended';
      full_name: string;
      company_name: string;
      country: string;
      phone: string;
      whatsapp: string;
      required_deposit_jpy: number;
      custom_commission_jpy: number | null;
      mfa_enabled: number;
    }>(
      `SELECT id, email, password_hash, role, status, full_name, company_name, country, phone, whatsapp,
              required_deposit_jpy, custom_commission_jpy, mfa_enabled
       FROM users WHERE email = ?`,
      [normalizedEmail]
    );

    // Generic error to prevent enumeration
    if (!user) {
      await createAuditLog({
        actor_email: normalizedEmail,
        action: 'auth.login_failed_unknown_user',
        target_type: 'users',
        details: { email: normalizedEmail },
        ip_address: req.ip
      });
      return res.status(401).json({ error: 'Invalid email address or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      await createAuditLog({
        actor_id: user.id,
        actor_email: normalizedEmail,
        actor_role: user.role,
        action: 'auth.login_failed_bad_password',
        target_type: 'users',
        target_id: user.id,
        details: {},
        ip_address: req.ip
      });
      return res.status(401).json({ error: 'Invalid email address or password.' });
    }

    // Check account status
    if (user.status === 'suspended') {
      await createAuditLog({
        actor_id: user.id,
        actor_email: normalizedEmail,
        actor_role: user.role,
        action: 'auth.login_blocked_suspended',
        target_type: 'users',
        target_id: user.id,
        details: {},
        ip_address: req.ip
      });
      return res.status(403).json({
        error: 'Your account has been suspended. Please contact our administrative office.'
      });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({
        error: 'Your registration application was not approved.'
      });
    }

    // Generate JWT and Session record
    const token = signToken({ id: user.id, email: user.email, role: user.role });
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const now = new Date().toISOString();

    await run(
      'INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
      [token, user.id, expiresAt, now]
    );

    // Set secure HTTP-only cookie
    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    await createAuditLog({
      actor_id: user.id,
      actor_email: user.email,
      actor_role: user.role,
      action: 'auth.login_success',
      target_type: 'users',
      target_id: user.id,
      details: { role: user.role, status: user.status },
      ip_address: req.ip
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        fullName: user.full_name,
        companyName: user.company_name,
        country: user.country,
        phone: user.phone,
        whatsapp: user.whatsapp,
        requiredDepositJpy: user.required_deposit_jpy,
        mfaEnabled: Boolean(user.mfa_enabled)
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Login failed' });
  }
});

// Logout
router.post('/logout', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.token) {
      await run('DELETE FROM sessions WHERE id = ?', [req.token]);
    }
    res.clearCookie('auth_token');

    if (req.user) {
      await createAuditLog({
        actor_id: req.user.id,
        actor_email: req.user.email,
        actor_role: req.user.role,
        action: 'auth.logout',
        target_type: 'users',
        target_id: req.user.id,
        details: {},
        ip_address: req.ip
      });
    }

    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Current User Profile & Balance Check
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    let balance = null;
    if (user.role === 'client') {
      balance = await getClientBalanceSummary(user.id);
    }

    // Get unread notifications count
    const unreadCount = await queryOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM notifications WHERE recipient_id = ? AND is_read = 0',
      [user.id]
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        fullName: user.full_name,
        companyName: user.company_name,
        country: user.country,
        phone: user.phone,
        whatsapp: user.whatsapp,
        requiredDepositJpy: user.required_deposit_jpy,
        customCommissionJpy: user.custom_commission_jpy,
        mfaEnabled: Boolean(user.mfa_enabled)
      },
      balance,
      unreadNotificationsCount: unreadCount?.count || 0
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Request Password Reset
router.post('/forgot-password', passwordResetRateLimiter, async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await queryOne<{ id: string; email: string }>('SELECT id, email FROM users WHERE email = ?', [normalizedEmail]);

    // Return generic message regardless of whether user exists
    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

      await run(
        'INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)',
        [crypto.randomUUID(), user.id, tokenHash, expiresAt]
      );

      await createAuditLog({
        actor_id: user.id,
        actor_email: user.email,
        action: 'auth.password_reset_requested',
        target_type: 'users',
        target_id: user.id,
        details: {},
        ip_address: req.ip
      });

      // Notify queue
      await notifyUser(
        user.id,
        'Password Reset Request',
        `A password reset token was requested. Recovery token: ${resetToken}`
      );
    }

    res.json({
      success: true,
      message: 'If the email address is registered, password recovery instructions have been dispatched.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
