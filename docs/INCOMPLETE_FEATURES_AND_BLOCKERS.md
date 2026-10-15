# Incomplete Features, Unresolved Assumptions & Production Blockers

In compliance with Mandatory Rule #6 (*"Do not claim the application is production-ready merely because the interface works. Identify any infrastructure, provider configuration, security testing, or deployment steps still required"*), the following items are formally documented:

---

## 1. External Infrastructure & Credential Blockers
The core software architecture and security state machines are fully operational. However, production deployment cannot complete live automated synchronization until the business owner provisions real external API credentials:

1. **Auction Feed Pipeline Credentials**:
   - **Current State**: Modular schema import adapter is active (`/api/integrations/import-lots`), and manual JSON batch ingestions succeed with full deduplication.
   - **Blocker**: The real Japanese auction house EDI endpoint URL, API keys, or SFTP login credentials have not yet been provided.
   - **Required Action**: Supply `AUCTION_FEED_ENDPOINT` and `AUCTION_FEED_API_KEY` once agreement with USS/TAA data distributor is executed.

2. **WhatsApp Business API Account**:
   - **Current State**: Notification queue buffers WhatsApp alerts and gracefully marks status as `not_configured`.
   - **Blocker**: Meta Cloud API system user access token and phone number ID are unconfigured.
   - **Required Action**: Set `WHATSAPP_API_KEY` and `WHATSAPP_PHONE_ID`.

3. **Production Mail Server (SMTP/SES)**:
   - **Current State**: System falls back to in-app notification center.
   - **Blocker**: SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) are unset in `.env`.
   - **Required Action**: Configure production AWS SES or corporate SMTP server.

4. **Live Currency Exchange Feed (FX)**:
   - **Current State**: System displays authoritative base currency (JPY) and marks foreign conversions (USD, EUR, AUD) as `Data unavailable`.
   - **Blocker**: API key for Open Exchange Rates or Bank of Japan feed is not supplied.
   - **Required Action**: Set `EXCHANGE_RATE_API_KEY`.

5. **Online Payment Gateway**:
   - **Current State**: System enforces verified manual bank telegraphic transfer (SWIFT/TT) with administrative approval and audit logging.
   - **Blocker**: Online payment merchant accounts have not been selected.
   - **Required Action**: When selected, configure webhook secrets to verify cryptographic signatures.

---

## 2. Phase-Two Features (Architecture Prepared, Implementation Deferred)
In accordance with Section 17, the application architecture includes database columns and modular interfaces for these features, but initial core portal prioritization kept them deferred:

1. **Auction Sheet Machine Translation**:
   - *Architecture*: Column `sheet_translation_en` and `translation_status` exist on `auction_lots`.
   - *Status*: Interface displays honest status: `"Translation service not configured. Original Japanese inspection markings preserved."`
2. **Client Loyalty Tiers**:
   - *Architecture*: Per-client `custom_commission_jpy` and `required_deposit_jpy` are fully functional in admin settings. Automated loyalty tiers based on annual volume will be added in Phase 2.
3. **In-App Client-Admin Real-Time Chat**:
   - *Status*: Deferred to Phase 2; communications currently utilize in-app notifications, WhatsApp numbers, and email.
4. **Historical Sold-Price Interactive Trend Charts**:
   - *Architecture*: Historical comps calculation and market average formulas are active and strictly based on verified closed auction lots (`sold_price_jpy > 0`). Visual time-series charts will be incorporated once larger sample sizes are accumulated.

---

## 3. Unresolved Assumptions
1. **Auction Hall Bidding Increments**: Assumed standard Japanese auction bidding step of ¥10,000 JPY.
2. **Port Handling Fees**: Estimated base maritime freight for Yokohama, Kobe, Nagoya, and Moji ports based on standard Japanese Ro-Ro and container carrier averages. These remain configurable by administrators under `/api/admin/settings/fees_config`.
