-- ===================================================================
-- 001_initial_schema.sql: Production PostgreSQL / Supabase Migration
-- Japanese Vehicle Auction Portal - Core Domain Schema
-- ===================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS & ACCOUNT ROLES
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'client')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'suspended')),
  full_name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  country TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  trade_license_path TEXT,
  rejection_reason TEXT,
  admin_notes TEXT,
  required_deposit_jpy INTEGER NOT NULL DEFAULT 100000,
  custom_commission_jpy INTEGER,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_secret TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON public.users(status);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

-- 2. SESSIONS
CREATE TABLE IF NOT EXISTS public.sessions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON public.sessions(expires_at);

-- 3. AUDIT LOGS (Immutable durable event trail)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON public.audit_logs(actor_id);

-- 4. AUCTION LOTS (Vehicle auction inventory)
CREATE TABLE IF NOT EXISTS public.auction_lots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_feed TEXT NOT NULL,
  external_lot_id TEXT NOT NULL,
  lot_number TEXT NOT NULL,
  auction_house TEXT NOT NULL,
  auction_date DATE NOT NULL,
  auction_closing_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'ended', 'archived')),
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL CHECK(year BETWEEN 1960 AND 2040),
  grade TEXT NOT NULL,
  mileage_km INTEGER NOT NULL CHECK(mileage_km >= 0),
  transmission TEXT NOT NULL,
  engine_cc INTEGER NOT NULL CHECK(engine_cc > 0),
  chassis_code TEXT NOT NULL,
  starting_price_jpy INTEGER NOT NULL CHECK(starting_price_jpy >= 0),
  sold_price_jpy INTEGER CHECK(sold_price_jpy >= 0),
  auction_sheet_url TEXT,
  sheet_translation_en TEXT,
  translation_status TEXT NOT NULL DEFAULT 'not_configured' CHECK(translation_status IN ('not_requested', 'not_configured', 'completed')),
  photos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  specifications_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  shaken_expiry DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_lot_house_date UNIQUE(auction_house, lot_number, auction_date)
);

CREATE INDEX IF NOT EXISTS idx_lots_status ON public.auction_lots(status);
CREATE INDEX IF NOT EXISTS idx_lots_make_model ON public.auction_lots(make, model);
CREATE INDEX IF NOT EXISTS idx_lots_closing ON public.auction_lots(auction_closing_time);

-- 5. BID REQUESTS (Workflow state machine)
CREATE TABLE IF NOT EXISTS public.bid_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id UUID NOT NULL REFERENCES public.auction_lots(id),
  client_id UUID NOT NULL REFERENCES public.users(id),
  max_bid_jpy INTEGER NOT NULL CHECK(max_bid_jpy > 0),
  target_price_jpy INTEGER,
  client_notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'locked', 'bid_placed', 'won', 'lost', 'cancelled')),
  deposit_hold_amount_jpy INTEGER NOT NULL DEFAULT 0 CHECK(deposit_hold_amount_jpy >= 0),
  rejection_reason TEXT,
  approved_by UUID REFERENCES public.users(id),
  approved_at TIMESTAMPTZ,
  locked_by UUID REFERENCES public.users(id),
  locked_at TIMESTAMPTZ,
  actual_bid_placed_jpy INTEGER CHECK(actual_bid_placed_jpy > 0),
  actual_bid_placed_at TIMESTAMPTZ,
  hammer_price_jpy INTEGER CHECK(hammer_price_jpy > 0),
  result_recorded_by UUID REFERENCES public.users(id),
  result_recorded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bids_client ON public.bid_requests(client_id);
CREATE INDEX IF NOT EXISTS idx_bids_lot ON public.bid_requests(lot_id);
CREATE INDEX IF NOT EXISTS idx_bids_status ON public.bid_requests(status);

-- 6. DEPOSIT LEDGER (Double-entry transaction balances)
CREATE TABLE IF NOT EXISTS public.deposit_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.users(id),
  type TEXT NOT NULL CHECK(type IN ('deposit_received', 'deduction_applied', 'refund', 'adjustment')),
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK(status IN ('pending_verification', 'verified', 'rejected')),
  amount_jpy INTEGER NOT NULL,
  reference_number TEXT NOT NULL,
  proof_file_path TEXT,
  notes TEXT,
  recorded_by UUID NOT NULL REFERENCES public.users(id),
  verified_by UUID REFERENCES public.users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ledger_client ON public.deposit_ledger(client_id);
CREATE INDEX IF NOT EXISTS idx_ledger_status ON public.deposit_ledger(status);

-- 7. INVOICES
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT UNIQUE NOT NULL,
  client_id UUID NOT NULL REFERENCES public.users(id),
  bid_request_id UUID REFERENCES public.bid_requests(id),
  lot_id UUID REFERENCES public.auction_lots(id),
  status TEXT NOT NULL DEFAULT 'issued' CHECK(status IN ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled')),
  subtotal_jpy INTEGER NOT NULL CHECK(subtotal_jpy >= 0),
  deposit_applied_jpy INTEGER NOT NULL DEFAULT 0 CHECK(deposit_applied_jpy >= 0),
  amount_due_jpy INTEGER NOT NULL CHECK(amount_due_jpy >= 0),
  currency TEXT NOT NULL DEFAULT 'JPY',
  due_date DATE NOT NULL,
  line_items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  company_bank_details_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  issued_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_client ON public.invoices(client_id);

-- 8. SHIPMENTS & PRIVATE DOCUMENTS
CREATE TABLE IF NOT EXISTS public.shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.users(id),
  lot_id UUID NOT NULL REFERENCES public.auction_lots(id),
  invoice_id UUID REFERENCES public.invoices(id),
  shipping_type TEXT NOT NULL CHECK(shipping_type IN ('RORO', 'Container', 'Unassigned')),
  destination_port TEXT NOT NULL,
  destination_country TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_booking' CHECK(status IN ('pending_booking', 'booked', 'loaded', 'departed', 'arrived')),
  vessel_name TEXT,
  voyage_number TEXT,
  booking_reference TEXT,
  etd_date DATE,
  eta_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shipping_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL CHECK(doc_type IN ('export_certificate', 'bill_of_lading', 'inspection_certificate', 'commercial_invoice', 'other')),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. NOTIFICATIONS & WATCHLISTS
CREATE TABLE IF NOT EXISTS public.watchlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  lot_id UUID NOT NULL REFERENCES public.auction_lots(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_client_lot UNIQUE(client_id, lot_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK(channel IN ('in_app', 'email', 'whatsapp')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  delivery_status TEXT NOT NULL CHECK(delivery_status IN ('pending', 'sent', 'failed', 'not_configured')),
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ
);
