export interface User {
  id: string;
  email: string;
  role: 'admin' | 'client';
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  fullName: string;
  companyName: string;
  country: string;
  phone: string;
  whatsapp: string;
  requiredDepositJpy: number;
  customCommissionJpy?: number | null;
  mfaEnabled: boolean;
  hasTradeLicense?: boolean;
  tradeLicensePath?: string | null;
  rejectionReason?: string | null;
  adminNotes?: string | null;
  createdAt?: string;
  approvedAt?: string | null;
}

export interface ClientBalance {
  verifiedBalanceJpy: number;
  pendingDepositsJpy: number;
  activeHoldsJpy: number;
  availableBalanceJpy: number;
  requiredDepositJpy: number;
  isEligibleForBidding: boolean;
}

export interface AuctionLot {
  id: string;
  source_feed: string;
  external_lot_id: string;
  lot_number: string;
  auction_house: string;
  auction_date: string;
  auction_closing_time: string;
  status: 'active' | 'ended' | 'archived';
  make: string;
  model: string;
  year: number;
  grade: string;
  mileage_km: number;
  transmission: string;
  engine_cc: number;
  chassis_code: string;
  starting_price_jpy: number;
  sold_price_jpy?: number | null;
  auction_sheet_url?: string | null;
  translation_status: 'not_requested' | 'not_configured' | 'completed';
  sheet_translation_en?: string | null;
  photos: string[];
  specifications?: Record<string, any>;
  shaken_expiry?: string | null;
  marketAverage?: {
    averageSoldPriceJpy: number;
    sampleSize: number;
  } | null;
}

export interface BidRequest {
  id: string;
  lot_id: string;
  client_id: string;
  max_bid_jpy: number;
  target_price_jpy?: number | null;
  client_notes?: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'locked' | 'bid_placed' | 'won' | 'lost' | 'cancelled';
  deposit_hold_amount_jpy: number;
  rejection_reason?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  locked_by?: string | null;
  locked_at?: string | null;
  actual_bid_placed_jpy?: number | null;
  actual_bid_placed_at?: string | null;
  hammer_price_jpy?: number | null;
  result_recorded_by?: string | null;
  result_recorded_at?: string | null;
  created_at: string;
  updated_at: string;

  // Joined lot fields
  lot_number?: string;
  auction_house?: string;
  auction_date?: string;
  auction_closing_time?: string;
  make?: string;
  model?: string;
  year?: number;
  grade?: string;
  starting_price_jpy?: number;
  photos?: string[];

  // Joined client fields (admin view)
  client_name?: string;
  client_company?: string;
  client_email?: string;
}

export interface DepositTransaction {
  id: string;
  client_id: string;
  type: 'deposit_received' | 'deduction_applied' | 'refund' | 'adjustment';
  status: 'pending_verification' | 'verified' | 'rejected';
  amount_jpy: number;
  reference_number: string;
  proof_file_path?: string | null;
  notes?: string | null;
  recorded_by: string;
  verified_by?: string | null;
  verified_by_name?: string | null;
  verified_at?: string | null;
  created_at: string;
  client_name?: string;
  client_company?: string;
  client_email?: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  client_id: string;
  bid_request_id?: string | null;
  lot_id?: string | null;
  status: 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled';
  subtotal_jpy: number;
  deposit_applied_jpy: number;
  amount_due_jpy: number;
  currency: string;
  due_date: string;
  issued_at?: string | null;
  created_at: string;
  lineItems: Array<{ description: string; amount_jpy: number }>;
  bankDetails: {
    configured?: boolean;
    beneficiary_name?: string;
    bank_name?: string;
    branch_code?: string;
    account_number?: string;
    swift_bic?: string;
    currency?: string;
    notes?: string;
  };
  client_name?: string;
  client_company?: string;
  client_email?: string;
  client_country?: string;
  lot_number?: string;
  make?: string;
  model?: string;
  year?: number;
  chassis_code?: string;
}

export interface Shipment {
  id: string;
  client_id: string;
  lot_id: string;
  invoice_id?: string | null;
  shipping_type: 'RORO' | 'Container' | 'Unassigned';
  destination_port: string;
  destination_country: string;
  status: 'pending_booking' | 'booked' | 'loaded' | 'departed' | 'arrived';
  vessel_name?: string | null;
  voyage_number?: string | null;
  booking_reference?: string | null;
  etd_date?: string | null;
  eta_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  photos?: string[];
  documents?: ShippingDocument[];
  client_name?: string;
  client_company?: string;
  lot_number?: string;
  make?: string;
  model?: string;
  year?: number;
  chassis_code?: string;
  invoice_number?: string;
}

export interface ShippingDocument {
  id: string;
  shipment_id: string;
  doc_type: 'export_certificate' | 'bill_of_lading' | 'inspection_certificate' | 'commercial_invoice' | 'other';
  file_name: string;
  file_size: number;
  mime_type: string;
  uploaded_at: string;
}

export interface NotificationItem {
  id: string;
  recipient_id: string;
  channel: 'in_app' | 'email' | 'whatsapp';
  title: string;
  message: string;
  delivery_status: 'pending' | 'sent' | 'failed' | 'not_configured';
  error_message?: string | null;
  is_read: number;
  created_at: string;
  sent_at?: string | null;
}

export interface AuditLog {
  id: string;
  actor_id?: string | null;
  actor_email?: string | null;
  actor_role?: string | null;
  action: string;
  target_type: string;
  target_id?: string | null;
  details_json: string;
  ip_address?: string | null;
  created_at: string;
}
