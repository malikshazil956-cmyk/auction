# External Integrations Configuration Guide

## 1. Multi-Channel Notifications

### Email Dispatch (SMTP / AWS SES / Postmark)
Configure these environment variables in `.env`:
- `SMTP_HOST`: Hostname (e.g. `email-smtp.ap-northeast-1.amazonaws.com`)
- `SMTP_PORT`: Port (typically `587` for TLS)
- `SMTP_USER`: SMTP username
- `SMTP_PASS`: SMTP password
- `SMTP_FROM_EMAIL`: Verified sender (e.g. `auctions@tokyoglobal-export.jp`)

*Behavior when unconfigured*: All notifications are persisted to the database queue in status `not_configured`, and available immediately inside the portal in-app notification center.

### WhatsApp Business API (Meta Cloud API / Twilio)
Configure:
- `WHATSAPP_API_KEY`: Meta System User access token
- `WHATSAPP_PHONE_ID`: Sender WhatsApp phone ID
- `WHATSAPP_BUSINESS_ACCOUNT_ID`: WABA ID

*Behavior when unconfigured*: Truthfully reports `Not configured`. Core bidding and financial workflows are not blocked by notification dispatch failures.

---

## 2. Foreign Exchange Rates (FX)
- `EXCHANGE_RATE_API_KEY`: API key for Open Exchange Rates or Fixer.io.
- Base portal currency is Japanese Yen (JPY).
- *Behavior when unconfigured*: In accordance with Section 8, the portal displays base JPY amounts with status `Data unavailable` for foreign currencies (USD, EUR, AUD) rather than displaying fabricated conversions.

---

## 3. Online Payment Gateway
- `STRIPE_SECRET_KEY` or `PAYMENT_GATEWAY_KEY`
- `STRIPE_WEBHOOK_SECRET`
- *Behavior when unconfigured*: Truthfully displays `Not configured`. All client deposits operate exclusively through verified manual bank telegraphic transfer (SWIFT/TT) with administrative approval and audit logging.

---

## 4. Shipping Carriers
Maritime carriers serving Japan (Toyofuji, Eastern Car Liner, Armacup, Hoegh Autoliners) provide vessel manifests. When vessel name, voyage number, and booking references are entered by shipping coordinators, statuses transition to `booked`, `loaded`, `departed`, and `arrived` with private document downloads.
