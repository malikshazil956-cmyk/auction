# Auction Feed Integration & Schema Specifications

## Integration Boundary
An external live auction pipeline for Japanese auction groups (USS, TAA, JU, CAA, ARAI, MIRIVE) exists, but its specific connection protocol and endpoint schema have not yet been supplied by the client.

In accordance with Section 12 of the requirements:
1. **No fictitious endpoints or simulated synchronization statuses were fabricated.**
2. When `AUCTION_FEED_ENDPOINT` and `AUCTION_FEED_API_KEY` are unset, the portal truthfully reports status: `Not configured`.
3. A modular import adapter (`server/services/importAdapter.ts`) has been implemented to ingest, validate, deduplicate, and upsert lot records.

---

## Required Feed Schema Specification
To connect the live pipeline, the auction feed data provider must furnish records conforming to the normalized JSON schema defined below:

```typescript
export interface RawAuctionLotPayload {
  // Source identifier: e.g. "USS_EDI", "TAA_FEED", "JU_DIRECT"
  source_feed: string;

  // Stable external lot identifier from the auction house
  external_lot_id: string;

  // Hall lot number
  lot_number: string;

  // Auction house name: e.g. "USS Tokyo", "TAA Kanto", "USS Yokohama"
  auction_house: string;

  // Scheduled auction date: "YYYY-MM-DD"
  auction_date: string;

  // Authoritative closing timestamp in ISO 8601 UTC format: e.g. "2026-10-15T04:30:00.000Z"
  // (Server-side validation uses this to enforce bidding deadlines regardless of browser clock)
  auction_closing_time: string;

  // Vehicle Make and Model (e.g. "TOYOTA", "LAND CRUISER PRADO")
  make: string;
  model: string;

  // Model year (integer: 1960 - 2040)
  year: number;

  // Auction inspection grade: "S", "6", "5", "4.5", "4", "3.5", "3", "RA", "R"
  grade: string;

  // Odometer reading in kilometers
  mileage_km: number;

  // Transmission: "Automatic", "6MT", "5MT", "CVT"
  transmission: string;

  // Engine displacement in cubic centimeters (e.g. 2800)
  engine_cc: number;

  // Japanese chassis number (VIN): e.g. "GDJ150-0089211"
  chassis_code: string;

  // Opening / Starting bid in Japanese Yen (JPY)
  starting_price_jpy: number;

  // Final sold price in JPY (null while active; populated upon auction conclusion)
  sold_price_jpy?: number | null;

  // High-resolution auction inspection sheet image URL
  auction_sheet_url?: string | null;

  // Array of exterior and interior vehicle photography URLs
  photos: string[];

  // Key-value pairs for vehicle options (e.g. sunroof, leather, navi, 7 seats)
  specifications: Record<string, any>;

  // Status: "active" | "ended" | "archived"
  status: "active" | "ended" | "archived";
}
```

---

## Adapter Features Implemented
1. **Idempotence**: Batches can be safely re-run without creating duplicate records.
2. **Compound Unique Matching**: Deduplication by `(auction_house, lot_number, auction_date)` as well as `(source_feed, external_lot_id)`.
3. **Preservation of References**: Ending or archiving lots does not break existing client bid requests, issued invoices, shipment manifests, or historical comps.
4. **Validation**: All ingested payloads are strictly validated using `Zod` (`RawAuctionLotSchema`). Partial errors are isolated and returned with line-level failure reasons.
