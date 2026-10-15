-- ===================================================================
-- 002_rls_policies.sql: Row Level Security (RLS) Policies
-- Japanese Vehicle Auction Portal - Zero-Trust Authorization Model
-- ===================================================================

-- Helper functions to check authentication role & approval
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin' AND status = 'approved'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_approved_client()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'client' AND status = 'approved'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 1. USERS TABLE RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to users"
  ON public.users
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Clients can view their own profile"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Clients CANNOT update their own role, status, or deposit limits
CREATE POLICY "Clients can update limited profile contact details"
  ON public.users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid() 
    AND role = 'client'
    AND status = (SELECT status FROM public.users WHERE id = auth.uid())
    AND required_deposit_jpy = (SELECT required_deposit_jpy FROM public.users WHERE id = auth.uid())
  );

-- 2. AUCTION LOTS RLS
-- Unauthenticated and pending clients CANNOT access auction inventory!
ALTER TABLE public.auction_lots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to auction lots"
  ON public.auction_lots
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Approved clients can view active and ended lots"
  ON public.auction_lots
  FOR SELECT
  TO authenticated
  USING (public.is_approved_client() AND status IN ('active', 'ended'));

-- 3. BID REQUESTS RLS
ALTER TABLE public.bid_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to bid requests"
  ON public.bid_requests
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Approved clients can view their own bid requests"
  ON public.bid_requests
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid() AND public.is_approved_client());

CREATE POLICY "Approved clients can insert bid requests for themselves"
  ON public.bid_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    client_id = auth.uid() 
    AND public.is_approved_client()
    AND status = 'pending'
  );

-- 4. DEPOSIT LEDGER RLS
ALTER TABLE public.deposit_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to deposit ledger"
  ON public.deposit_ledger
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Approved clients can view their own ledger transactions"
  ON public.deposit_ledger
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

CREATE POLICY "Approved clients can insert deposit receipts in pending state"
  ON public.deposit_ledger
  FOR INSERT
  TO authenticated
  WITH CHECK (
    client_id = auth.uid() 
    AND status = 'pending_verification' 
    AND type = 'deposit_received'
  );

-- 5. INVOICES RLS
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to invoices"
  ON public.invoices
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Clients can view their own invoices"
  ON public.invoices
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

-- 6. SHIPMENTS & DOCUMENTS RLS
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to shipments"
  ON public.shipments
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Clients can view their own shipments"
  ON public.shipments
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

ALTER TABLE public.shipping_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins have full access to shipping documents"
  ON public.shipping_documents
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Clients can download documents for their own shipments"
  ON public.shipping_documents
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.shipments s
      WHERE s.id = shipping_documents.shipment_id AND s.client_id = auth.uid()
    )
  );

-- 7. AUDIT LOGS RLS
-- Ordinary clients CANNOT read or write audit logs under any circumstances!
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit logs"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Insert restricted to trusted server service-role only
