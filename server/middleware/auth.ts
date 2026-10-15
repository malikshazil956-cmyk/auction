import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { queryOne, run } from '../db/index';

const JWT_SECRET = process.env.JWT_SECRET || 'japan-auto-auction-portal-secure-key-2026';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: 'admin' | 'client';
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  full_name: string;
  company_name: string;
  country: string;
  phone: string;
  whatsapp: string;
  required_deposit_jpy: number;
  custom_commission_jpy?: number | null;
  mfa_enabled: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  token?: string;
}

export function signToken(user: { id: string; email: string; role: string }): string {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export async function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  let token = req.cookies?.auth_token;
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; role: string };

    // Check session in database
    const session = await queryOne<{ id: string; user_id: string; expires_at: string }>(
      'SELECT id, user_id, expires_at FROM sessions WHERE id = ? AND user_id = ?',
      [token, decoded.id]
    );

    if (!session || new Date(session.expires_at) < new Date()) {
      return res.status(401).json({ error: 'Session expired or invalidated. Please log in again.' });
    }

    // Fetch up-to-date user record from database
    const user = await queryOne<AuthenticatedUser>(
      `SELECT id, email, role, status, full_name, company_name, country, phone, whatsapp, 
              required_deposit_jpy, custom_commission_jpy, mfa_enabled 
       FROM users WHERE id = ?`,
      [decoded.id]
    );

    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }

    if (user.status === 'suspended') {
      // Invalidate session immediately
      await run('DELETE FROM sessions WHERE id = ?', [token]);
      return res.status(403).json({ error: 'Your account has been suspended by administration. Access denied.' });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ error: 'Your registration request was not approved.' });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrative privileges required.' });
  }
  next();
}

export function requireApprovedClientOrAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role === 'admin') {
    return next();
  }
  if (req.user.role === 'client') {
    if (req.user.status !== 'approved') {
      return res.status(403).json({
        error: 'Your account is pending administrative review. You cannot access private auction inventory or execute bidding until approved.',
        accountStatus: req.user.status
      });
    }
    return next();
  }
  return res.status(403).json({ error: 'Access denied.' });
}
