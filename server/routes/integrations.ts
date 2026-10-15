import { Router, Response } from 'express';
import { queryOne, run, query } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireAdmin } from '../middleware/auth';
import { processAuctionLotsBatch } from '../services/importAdapter';

const router = Router();

router.use(authenticateToken);
router.use(requireAdmin);

// Get real configuration status of all external services
router.get('/status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawSetting = await queryOne<{ value_json: string }>(
      "SELECT value_json FROM system_settings WHERE key = 'integrations_status'"
    );

    let integrations = rawSetting ? JSON.parse(rawSetting.value_json) : {};

    // Check environment variables securely (only reporting boolean presence, never values)
    const envStatus = {
      smtp_configured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      whatsapp_configured: Boolean(process.env.WHATSAPP_API_KEY && process.env.WHATSAPP_PHONE_ID),
      exchange_rate_configured: Boolean(process.env.EXCHANGE_RATE_API_KEY),
      payment_gateway_configured: Boolean(process.env.STRIPE_SECRET_KEY || process.env.PAYMENT_GATEWAY_KEY),
      auction_feed_configured: Boolean(process.env.AUCTION_FEED_API_KEY && process.env.AUCTION_FEED_ENDPOINT)
    };

    integrations.email_service.configured = envStatus.smtp_configured;
    integrations.email_service.status = envStatus.smtp_configured ? 'Configured' : 'Not configured';

    integrations.whatsapp_service.configured = envStatus.whatsapp_configured;
    integrations.whatsapp_service.status = envStatus.whatsapp_configured ? 'Configured' : 'Not configured';

    integrations.exchange_rate_provider.configured = envStatus.exchange_rate_configured;
    integrations.exchange_rate_provider.status = envStatus.exchange_rate_configured ? 'Available' : 'Data unavailable';

    integrations.payment_gateway.configured = envStatus.payment_gateway_configured;
    integrations.payment_gateway.status = envStatus.payment_gateway_configured ? 'Configured' : 'Not configured';

    integrations.auction_feed.configured = envStatus.auction_feed_configured;
    integrations.auction_feed.status = envStatus.auction_feed_configured ? 'Configured' : 'Not configured';

    // Fetch recent import audit logs
    const recentImports = await query<any>(
      "SELECT * FROM audit_logs WHERE action = 'import.auction_lots_batch' ORDER BY created_at DESC LIMIT 5"
    );

    res.json({
      integrations,
      envStatus,
      recentImports: recentImports.map(i => ({
        ...i,
        details: JSON.parse(i.details_json || '{}')
      }))
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Import Adapter: Ingest lots payload with schema validation and idempotence
router.post('/import-lots', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { lots } = req.body;
    if (!Array.isArray(lots)) {
      return res.status(400).json({ error: "Invalid payload format. Expected an array of lots under 'lots' key." });
    }

    if (lots.length === 0) {
      return res.status(400).json({ error: 'Array is empty. Please provide at least one lot record.' });
    }

    const result = await processAuctionLotsBatch(lots, {
      id: req.user!.id,
      email: req.user!.email,
      role: req.user!.role
    });

    // Update integration last sync timestamp
    const now = new Date().toISOString();
    const rawSetting = await queryOne<{ value_json: string }>(
      "SELECT value_json FROM system_settings WHERE key = 'integrations_status'"
    );
    if (rawSetting) {
      try {
        const integrations = JSON.parse(rawSetting.value_json);
        integrations.auction_feed.last_sync = now;
        integrations.auction_feed.sync_errors_count = result.errors.length;
        await run(
          "UPDATE system_settings SET value_json = ?, updated_at = ? WHERE key = 'integrations_status'",
          [JSON.stringify(integrations), now]
        );
      } catch {}
    }

    res.json({
      success: true,
      batchId: result.batchId,
      totalReceived: result.totalReceived,
      inserted: result.inserted,
      updated: result.updated,
      errorCount: result.errors.length,
      errors: result.errors
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
