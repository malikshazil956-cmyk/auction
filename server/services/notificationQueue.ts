import crypto from 'crypto';
import { run, queryOne } from '../db/index';

export interface EnqueueNotificationParams {
  recipient_id?: string | null;
  channel: 'in_app' | 'email' | 'whatsapp';
  title: string;
  message: string;
}

export async function enqueueNotification(params: EnqueueNotificationParams): Promise<string> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  // Check if provider is configured in environment
  let deliveryStatus: 'pending' | 'sent' | 'failed' | 'not_configured' = 'pending';
  let errorMessage: string | null = null;

  if (params.channel === 'email') {
    const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
    if (!hasSmtp) {
      deliveryStatus = 'not_configured';
      errorMessage = 'Email dispatch provider not configured in server environment.';
    }
  } else if (params.channel === 'whatsapp') {
    const hasWhatsApp = Boolean(process.env.WHATSAPP_API_KEY && process.env.WHATSAPP_PHONE_ID);
    if (!hasWhatsApp) {
      deliveryStatus = 'not_configured';
      errorMessage = 'WhatsApp Business API provider not configured in server environment.';
    }
  } else {
    // in_app notifications are immediately available to the user
    deliveryStatus = 'sent';
  }

  await run(
    `INSERT INTO notifications (id, recipient_id, channel, title, message, delivery_status, error_message, retry_count, is_read, created_at, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
    [
      id,
      params.recipient_id || null,
      params.channel,
      params.title,
      params.message,
      deliveryStatus,
      errorMessage,
      now,
      deliveryStatus === 'sent' ? now : null
    ]
  );

  return id;
}

export async function notifyUser(userId: string, title: string, message: string) {
  // Always create an in-app notification
  await enqueueNotification({
    recipient_id: userId,
    channel: 'in_app',
    title,
    message
  });

  // Attempt email notification (will record 'not_configured' honestly if SMTP not set)
  await enqueueNotification({
    recipient_id: userId,
    channel: 'email',
    title,
    message
  });

  // Attempt whatsapp notification
  await enqueueNotification({
    recipient_id: userId,
    channel: 'whatsapp',
    title,
    message
  });
}
