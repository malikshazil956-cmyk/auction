export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'client')),
  status TEXT NOT NULL CHECK(status IN ('pending', 'approved', 'rejected', 'suspended')),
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
  mfa_enabled INTEGER NOT NULL DEFAULT 0,
  mfa_secret TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  approved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details_json TEXT NOT NULL,
  ip_address TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);

CREATE TABLE IF NOT EXISTS auction_lots (
  id TEXT PRIMARY KEY,
  source_feed TEXT NOT NULL,
  external_lot_id TEXT NOT NULL,
  lot_number TEXT NOT NULL,
  auction_house TEXT NOT NULL,
  auction_date TEXT NOT NULL,
  auction_closing_time TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active', 'ended', 'archived')),
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  grade TEXT NOT NULL,
  mileage_km INTEGER NOT NULL,
  transmission TEXT NOT NULL,
  engine_cc INTEGER NOT NULL,
  chassis_code TEXT NOT NULL,
  starting_price_jpy INTEGER NOT NULL,
  sold_price_jpy INTEGER,
  auction_sheet_url TEXT,
  sheet_translation_en TEXT,
  translation_status TEXT NOT NULL DEFAULT 'not_configured' CHECK(translation_status IN ('not_requested', 'not_configured', 'completed')),
  photos_json TEXT NOT NULL DEFAULT '[]',
  specifications_json TEXT NOT NULL DEFAULT '{}',
  shaken_expiry TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(auction_house, lot_number, auction_date)
);

CREATE INDEX IF NOT EXISTS idx_lots_status ON auction_lots(status);
CREATE INDEX IF NOT EXISTS idx_lots_make_model ON auction_lots(make, model);
CREATE INDEX IF NOT EXISTS idx_lots_closing ON auction_lots(auction_closing_time);
CREATE INDEX IF NOT EXISTS idx_lots_external ON auction_lots(source_feed, external_lot_id);

CREATE TABLE IF NOT EXISTS bid_requests (
  id TEXT PRIMARY KEY,
  lot_id TEXT NOT NULL REFERENCES auction_lots(id),
  client_id TEXT NOT NULL REFERENCES users(id),
  max_bid_jpy INTEGER NOT NULL,
  target_price_jpy INTEGER,
  client_notes TEXT,
  status TEXT NOT NULL CHECK(status IN ('pending', 'approved', 'rejected', 'locked', 'bid_placed', 'won', 'lost', 'cancelled')),
  deposit_hold_amount_jpy INTEGER NOT NULL DEFAULT 0,
  rejection_reason TEXT,
  approved_by TEXT REFERENCES users(id),
  approved_at TEXT,
  locked_by TEXT REFERENCES users(id),
  locked_at TEXT,
  actual_bid_placed_jpy INTEGER,
  actual_bid_placed_at TEXT,
  hammer_price_jpy INTEGER,
  result_recorded_by TEXT REFERENCES users(id),
  result_recorded_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bids_client ON bid_requests(client_id);
CREATE INDEX IF NOT EXISTS idx_bids_lot ON bid_requests(lot_id);
CREATE INDEX IF NOT EXISTS idx_bids_status ON bid_requests(status);

CREATE TABLE IF NOT EXISTS deposit_ledger (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES users(id),
  type TEXT NOT NULL CHECK(type IN ('deposit_received', 'deduction_applied', 'refund', 'adjustment')),
  status TEXT NOT NULL CHECK(status IN ('pending_verification', 'verified', 'rejected')),
  amount_jpy INTEGER NOT NULL,
  reference_number TEXT NOT NULL,
  proof_file_path TEXT,
  notes TEXT,
  recorded_by TEXT NOT NULL REFERENCES users(id),
  verified_by TEXT REFERENCES users(id),
  verified_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ledger_client ON deposit_ledger(client_id);
CREATE INDEX IF NOT EXISTS idx_ledger_status ON deposit_ledger(status);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT UNIQUE NOT NULL,
  client_id TEXT NOT NULL REFERENCES users(id),
  bid_request_id TEXT REFERENCES bid_requests(id),
  lot_id TEXT REFERENCES auction_lots(id),
  status TEXT NOT NULL CHECK(status IN ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled')),
  subtotal_jpy INTEGER NOT NULL,
  deposit_applied_jpy INTEGER NOT NULL DEFAULT 0,
  amount_due_jpy INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'JPY',
  due_date TEXT NOT NULL,
  line_items_json TEXT NOT NULL,
  company_bank_details_snapshot TEXT NOT NULL,
  issued_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);

CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES users(id),
  lot_id TEXT NOT NULL REFERENCES auction_lots(id),
  invoice_id TEXT REFERENCES invoices(id),
  shipping_type TEXT NOT NULL CHECK(shipping_type IN ('RORO', 'Container', 'Unassigned')),
  destination_port TEXT NOT NULL,
  destination_country TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending_booking', 'booked', 'loaded', 'departed', 'arrived')),
  vessel_name TEXT,
  voyage_number TEXT,
  booking_reference TEXT,
  etd_date TEXT,
  eta_date TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shipments_client ON shipments(client_id);
CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);

CREATE TABLE IF NOT EXISTS shipping_documents (
  id TEXT PRIMARY KEY,
  shipment_id TEXT NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL CHECK(doc_type IN ('export_certificate', 'bill_of_lading', 'inspection_certificate', 'commercial_invoice', 'other')),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  uploaded_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shipdoc_shipment ON shipping_documents(shipment_id);

CREATE TABLE IF NOT EXISTS watchlists (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lot_id TEXT NOT NULL REFERENCES auction_lots(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  UNIQUE(client_id, lot_id)
);

CREATE TABLE IF NOT EXISTS saved_searches (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  criteria_json TEXT NOT NULL,
  notify_email INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  recipient_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK(channel IN ('in_app', 'email', 'whatsapp')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  delivery_status TEXT NOT NULL CHECK(delivery_status IN ('pending', 'sent', 'failed', 'not_configured')),
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  sent_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_notif_recipient ON notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_notif_status ON notifications(delivery_status);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;
