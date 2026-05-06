-- ================================================================
-- KULTURA — DATABASE SCHEMA
-- Run in Supabase SQL Editor in this exact order.
-- ================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ================================================================
-- 1. PROFILES
-- ================================================================
CREATE TABLE profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  TEXT NOT NULL DEFAULT '',
  email      TEXT UNIQUE NOT NULL,
  instagram  TEXT,
  role       TEXT NOT NULL DEFAULT 'guest'
             CHECK (role IN ('guest', 'staff_gate', 'staff_vendor', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email
  ) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ================================================================
-- 2. EVENTS
-- ================================================================
CREATE TABLE events (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  slug         TEXT UNIQUE NOT NULL,
  description  TEXT,
  event_date   TIMESTAMPTZ NOT NULL,
  venue        TEXT,
  is_active    BOOLEAN DEFAULT TRUE,
  max_capacity INTEGER,
  created_by   UUID REFERENCES profiles(id),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================
-- 3. APPLICATIONS
-- ================================================================
CREATE TABLE applications (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id         UUID NOT NULL REFERENCES events(id),
  full_name        TEXT NOT NULL,
  email            TEXT NOT NULL,
  instagram        TEXT,
  reason           TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'accepted', 'rejected')),
  reviewed_by      UUID REFERENCES profiles(id),
  reviewed_at      TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, email)
);

CREATE INDEX idx_applications_email   ON applications(email);
CREATE INDEX idx_applications_status  ON applications(status);
CREATE INDEX idx_applications_event   ON applications(event_id);

-- ================================================================
-- 4. TICKETS
-- ================================================================
CREATE TABLE tickets (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id       UUID NOT NULL REFERENCES events(id),
  application_id UUID UNIQUE REFERENCES applications(id),
  profile_id     UUID REFERENCES profiles(id),
  token          TEXT UNIQUE NOT NULL,
  status         TEXT NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active', 'used', 'revoked')),
  used_at        TIMESTAMPTZ,
  used_by        UUID REFERENCES profiles(id),
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_tickets_token    ON tickets(token);
CREATE INDEX        idx_tickets_event_id ON tickets(event_id);

-- ================================================================
-- 5. WALLETS
-- balance CHECK prevents overdraft at DB level (defense in depth)
-- ================================================================
CREATE TABLE wallets (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id       UUID NOT NULL REFERENCES events(id),
  profile_id     UUID REFERENCES profiles(id),
  application_id UUID UNIQUE REFERENCES applications(id),
  token          TEXT UNIQUE NOT NULL,
  balance        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (balance >= 0),
  currency       TEXT NOT NULL DEFAULT 'ZAR',
  is_active      BOOLEAN DEFAULT TRUE,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_wallets_token      ON wallets(token);
CREATE INDEX        idx_wallets_profile_id ON wallets(profile_id);

-- ================================================================
-- 6. WALLET_TRANSACTIONS (immutable ledger)
-- ================================================================
CREATE TABLE wallet_transactions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id      UUID NOT NULL REFERENCES wallets(id),
  event_id       UUID NOT NULL REFERENCES events(id),
  type           TEXT NOT NULL CHECK (type IN ('topup', 'charge', 'refund', 'adjustment')),
  amount         NUMERIC(12, 2) NOT NULL,
  balance_before NUMERIC(12, 2) NOT NULL,
  balance_after  NUMERIC(12, 2) NOT NULL,
  operator_id    UUID REFERENCES profiles(id),
  vendor_id      UUID REFERENCES profiles(id),
  reference      TEXT,
  description    TEXT,
  metadata       JSONB DEFAULT '{}',
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_wallet_tx_wallet_id  ON wallet_transactions(wallet_id);
CREATE INDEX idx_wallet_tx_event_id   ON wallet_transactions(event_id);
CREATE INDEX idx_wallet_tx_created_at ON wallet_transactions(created_at);
CREATE INDEX idx_wallet_tx_reference  ON wallet_transactions(reference) WHERE reference IS NOT NULL;

-- ================================================================
-- 7. GATE_SCANS (all attempts, including failures)
-- ================================================================
CREATE TABLE gate_scans (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id     UUID REFERENCES tickets(id),
  event_id      UUID NOT NULL REFERENCES events(id),
  scanned_by    UUID NOT NULL REFERENCES profiles(id),
  token_scanned TEXT NOT NULL,
  result        TEXT NOT NULL CHECK (result IN ('valid','already_used','invalid_token','wrong_event','revoked')),
  ip_address    TEXT,
  user_agent    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_gate_scans_event_id  ON gate_scans(event_id);
CREATE INDEX idx_gate_scans_ticket_id ON gate_scans(ticket_id);
CREATE INDEX idx_gate_scans_created   ON gate_scans(created_at);

-- ================================================================
-- 8. AUDIT_LOGS (append-only — never delete)
-- ================================================================
CREATE TABLE audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id    UUID REFERENCES events(id),
  action      TEXT NOT NULL,
  actor_id    UUID REFERENCES profiles(id),
  actor_role  TEXT,
  target_type TEXT,
  target_id   TEXT,
  old_data    JSONB,
  new_data    JSONB,
  metadata    JSONB DEFAULT '{}',
  ip_address  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_event_id   ON audit_logs(event_id);
CREATE INDEX idx_audit_actor_id   ON audit_logs(actor_id);
CREATE INDEX idx_audit_action     ON audit_logs(action);
CREATE INDEX idx_audit_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_target     ON audit_logs(target_type, target_id);
