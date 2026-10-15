import crypto from 'crypto';
import { z } from 'zod';
import { query, queryOne, run, transaction } from '../db/index';
import { createAuditLog } from './audit';

export const RawAuctionLotSchema = z.object({
  source_feed: z.string().min(1),
  external_lot_id: z.string().min(1),
  lot_number: z.string().min(1),
  auction_house: z.string().min(1),
  auction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  auction_closing_time: z.string().datetime(), // ISO 8601 UTC
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1960).max(2035),
  grade: z.string().min(1),
  mileage_km: z.number().int().nonnegative(),
  transmission: z.string().min(1),
  engine_cc: z.number().int().positive(),
  chassis_code: z.string().min(1),
  starting_price_jpy: z.number().int().nonnegative(),
  sold_price_jpy: z.number().int().nonnegative().optional().nullable(),
  auction_sheet_url: z.string().url().optional().nullable(),
  photos: z.array(z.string()).default([]),
  specifications: z.record(z.string(), z.any()).default({}),
  shaken_expiry: z.string().optional().nullable(),
  status: z.enum(['active', 'ended', 'archived']).default('active')
});

export type RawAuctionLot = z.infer<typeof RawAuctionLotSchema>;

export interface ImportBatchResult {
  totalReceived: number;
  inserted: number;
  updated: number;
  skipped: number;
  errors: Array<{ lotNumber: string; externalId: string; error: string }>;
  batchId: string;
  timestamp: string;
}

export async function processAuctionLotsBatch(
  lots: unknown[],
  actor: { id?: string; email?: string; role?: string }
): Promise<ImportBatchResult> {
  const batchId = crypto.randomUUID();
  const timestamp = new Date().toISOString();
  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  const errors: Array<{ lotNumber: string; externalId: string; error: string }> = [];

  for (const item of lots) {
    const parseResult = RawAuctionLotSchema.safeParse(item);
    if (!parseResult.success) {
      const rawObj = (item as any) || {};
      errors.push({
        lotNumber: String(rawObj.lot_number || 'UNKNOWN'),
        externalId: String(rawObj.external_lot_id || 'UNKNOWN'),
        error: parseResult.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ')
      });
      continue;
    }

    const lot = parseResult.data;

    try {
      // Check for existing lot by source feed & external_lot_id, or unique compound (auction_house, lot_number, auction_date)
      const existing = await queryOne<{ id: string; status: string; starting_price_jpy: number; sold_price_jpy: number | null }>(
        `SELECT id, status, starting_price_jpy, sold_price_jpy FROM auction_lots 
         WHERE (source_feed = ? AND external_lot_id = ?) 
            OR (auction_house = ? AND lot_number = ? AND auction_date = ?)`,
        [lot.source_feed, lot.external_lot_id, lot.auction_house, lot.lot_number, lot.auction_date]
      );

      if (existing) {
        // Safe idempotent upsert: preserve existing bids, invoices, translations
        await run(
          `UPDATE auction_lots 
           SET status = ?, 
               starting_price_jpy = ?, 
               sold_price_jpy = COALESCE(?, sold_price_jpy),
               photos_json = ?, 
               specifications_json = ?, 
               auction_sheet_url = COALESCE(?, auction_sheet_url),
               updated_at = ?
           WHERE id = ?`,
          [
            lot.status,
            lot.starting_price_jpy,
            lot.sold_price_jpy ?? null,
            JSON.stringify(lot.photos),
            JSON.stringify(lot.specifications),
            lot.auction_sheet_url ?? null,
            timestamp,
            existing.id
          ]
        );
        updated++;
      } else {
        const id = crypto.randomUUID();
        await run(
          `INSERT INTO auction_lots (
            id, source_feed, external_lot_id, lot_number, auction_house, auction_date, auction_closing_time,
            status, make, model, year, grade, mileage_km, transmission, engine_cc, chassis_code,
            starting_price_jpy, sold_price_jpy, auction_sheet_url, translation_status, photos_json,
            specifications_json, shaken_expiry, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'not_configured', ?, ?, ?, ?, ?)`,
          [
            id,
            lot.source_feed,
            lot.external_lot_id,
            lot.lot_number,
            lot.auction_house,
            lot.auction_date,
            lot.auction_closing_time,
            lot.status,
            lot.make.toUpperCase(),
            lot.model.toUpperCase(),
            lot.year,
            lot.grade,
            lot.mileage_km,
            lot.transmission,
            lot.engine_cc,
            lot.chassis_code.toUpperCase(),
            lot.starting_price_jpy,
            lot.sold_price_jpy ?? null,
            lot.auction_sheet_url ?? null,
            JSON.stringify(lot.photos),
            JSON.stringify(lot.specifications),
            lot.shaken_expiry ?? null,
            timestamp,
            timestamp
          ]
        );
        inserted++;
      }
    } catch (dbErr: any) {
      errors.push({
        lotNumber: lot.lot_number,
        externalId: lot.external_lot_id,
        error: dbErr.message || 'Database error'
      });
    }
  }

  // Record audit log
  await createAuditLog({
    actor_id: actor.id || null,
    actor_email: actor.email || 'system',
    actor_role: actor.role || 'system',
    action: 'import.auction_lots_batch',
    target_type: 'auction_lots',
    target_id: batchId,
    details: {
      totalReceived: lots.length,
      inserted,
      updated,
      skipped,
      errorCount: errors.length
    }
  });

  return {
    totalReceived: lots.length,
    inserted,
    updated,
    skipped,
    errors,
    batchId,
    timestamp
  };
}
