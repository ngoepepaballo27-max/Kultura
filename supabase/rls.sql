-- ================================================================
-- KULTURA — ROW LEVEL SECURITY POLICIES
-- Run AFTER schema.sql
-- ================================================================

ALTER TABLE profiles            ENABLE ROW LEVEL SECURITY;
ALTER TABLE events              ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications        ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets             ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets             ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE gate_scans          ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs          ENABLE ROW LEVEL SECURITY;

-- ── Helper: get role from DB (never from JWT claims) ──────────────────────────
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid()
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- ================================================================
-- PROFILES
-- ================================================================
CREATE POLICY "profiles: user reads own" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "profiles: admin reads all" ON profiles
  FOR SELECT USING (get_user_role() = 'admin');

CREATE POLICY "profiles: user updates own" ON profiles
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY "profiles: admin updates any" ON profiles
  FOR UPDATE USING (get_user_role() = 'admin');

CREATE POLICY "profiles: system inserts" ON profiles
  FOR INSERT WITH CHECK (id = auth.uid());

-- ================================================================
-- EVENTS
-- ================================================================
CREATE POLICY "events: authenticated view active" ON events
  FOR SELECT USING (is_active = TRUE AND auth.uid() IS NOT NULL);

CREATE POLICY "events: admin manages" ON events
  FOR ALL USING (get_user_role() = 'admin');

-- ================================================================
-- APPLICATIONS
-- ================================================================
-- Public insert — anyone can apply (no auth required)
CREATE POLICY "applications: public submit" ON applications
  FOR INSERT WITH CHECK (TRUE);

-- User views only their own (matched by email — pre-auth flow)
CREATE POLICY "applications: user views own" ON applications
  FOR SELECT USING (
    email = (SELECT email FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "applications: admin views all" ON applications
  FOR SELECT USING (get_user_role() = 'admin');

CREATE POLICY "applications: admin updates" ON applications
  FOR UPDATE USING (get_user_role() = 'admin');

-- ================================================================
-- TICKETS
-- ================================================================
CREATE POLICY "tickets: user views own" ON tickets
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "tickets: gate staff + admin views all" ON tickets
  FOR SELECT USING (get_user_role() IN ('staff_gate', 'admin'));

CREATE POLICY "tickets: gate staff + admin updates" ON tickets
  FOR UPDATE USING (get_user_role() IN ('staff_gate', 'admin'));

CREATE POLICY "tickets: admin inserts" ON tickets
  FOR INSERT WITH CHECK (get_user_role() = 'admin');

-- ================================================================
-- WALLETS
-- Vendor staff access wallets ONLY via charge_wallet() (SECURITY DEFINER)
-- They cannot query the wallets table directly from the client.
-- ================================================================
CREATE POLICY "wallets: user views own" ON wallets
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "wallets: admin manages" ON wallets
  FOR ALL USING (get_user_role() = 'admin');

-- ================================================================
-- WALLET_TRANSACTIONS
-- ================================================================
CREATE POLICY "wallet_tx: user views own" ON wallet_transactions
  FOR SELECT USING (
    wallet_id IN (SELECT id FROM wallets WHERE profile_id = auth.uid())
  );

CREATE POLICY "wallet_tx: admin views all" ON wallet_transactions
  FOR SELECT USING (get_user_role() = 'admin');

-- ================================================================
-- GATE_SCANS
-- ================================================================
CREATE POLICY "gate_scans: staff inserts" ON gate_scans
  FOR INSERT WITH CHECK (get_user_role() IN ('staff_gate', 'admin'));

CREATE POLICY "gate_scans: staff + admin views" ON gate_scans
  FOR SELECT USING (get_user_role() IN ('staff_gate', 'admin'));

-- ================================================================
-- AUDIT_LOGS (read: admin only; write: any — via SECURITY DEFINER fns)
-- ================================================================
CREATE POLICY "audit: admin views" ON audit_logs
  FOR SELECT USING (get_user_role() = 'admin');

CREATE POLICY "audit: system inserts" ON audit_logs
  FOR INSERT WITH CHECK (TRUE);
