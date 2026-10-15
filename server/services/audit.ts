import crypto from 'crypto';
import { run } from '../db/index';

export interface AuditLogEntry {
  actor_id?: string | null;
  actor_email?: string | null;
  actor_role?: string | null;
  action: string;
  target_type: string;
  target_id?: string | null;
  details: Record<string, any>;
  ip_address?: string | null;
}

export async function createAuditLog(entry: AuditLogEntry): Promise<void> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  // Strip any accidental passwords, secrets, or tokens from details
  const sanitizedDetails = { ...entry.details };
  delete sanitizedDetails.password;
  delete sanitizedDetails.password_hash;
  delete sanitizedDetails.token;
  delete sanitizedDetails.secret;
  delete sanitizedDetails.cookie;

  await run(
    `INSERT INTO audit_logs (id, actor_id, actor_email, actor_role, action, target_type, target_id, details_json, ip_address, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      entry.actor_id || null,
      entry.actor_email || null,
      entry.actor_role || null,
      entry.action,
      entry.target_type,
      entry.target_id || null,
      JSON.stringify(sanitizedDetails),
      entry.ip_address || null,
      now
    ]
  );
}
