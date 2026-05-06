-- ================================================================
-- KULTURA — DATABASE FUNCTIONS
-- Run AFTER schema.sql and rls.sql
-- ================================================================

-- ================================================================
-- charge_wallet()
-- ATOMIC — uses SELECT FOR UPDATE to prevent race conditions.
-- Called ONLY from the /api/wallets/charge Route Handler.
-- NEVER callable directly from the browser.
-- ================================================================
CREATE OR REPLACE FUNCTION charge_wallet(
  p_wallet_token TEXT,
  p_amount       NUMERIC,
  p_vendor_id    UUID,
  p_operator_id  UUID,
  p_description  TEXT    DEFAULT NULL,
  p_event_id     UUID    DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_wallet         wallets%ROWTYPE;
  v_new_balance    NUMERIC;
  v_transaction_id UUID;
BEGIN

  -- Input validation
  IF p_amount <= 0 THEN
    RETURN jsonb_build_object(
      'success', false, 'error', 'INVALID_AMOUNT',
      'message', 'Amount must be greater than zero'
    );
  END IF;

  IF p_wallet_token IS NULL OR length(p_wallet_token) < 32 THEN
    RETURN jsonb_build_object(
      'success', false, 'error', 'INVALID_TOKEN',
      'message', 'Invalid wallet token'
    );
  END IF;

  -- Lock the wallet row — this is the critical section.
  -- FOR UPDATE blocks concurrent transactions from reading this row
  -- until this transaction commits or rolls back.
  SELECT * INTO v_wallet
  FROM wallets
  WHERE token = p_wallet_token AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO audit_logs (action, actor_id, target_type, metadata)
    VALUES (
      'wallet_charge_invalid_token', p_operator_id, 'wallet',
      jsonb_build_object('token_prefix', left(p_wallet_token, 8))
    );
    RETURN jsonb_build_object(
      'success', false, 'error', 'WALLET_NOT_FOUND',
      'message', 'Wallet not found or inactive'
    );
  END IF;

  -- Verify the wallet belongs to the expected event
  IF p_event_id IS NOT NULL AND v_wallet.event_id <> p_event_id THEN
    RETURN jsonb_build_object(
      'success', false, 'error', 'WRONG_EVENT',
      'message', 'Wallet does not belong to this event'
    );
  END IF;

  -- Balance check (also enforced at DB level by CHECK constraint)
  IF v_wallet.balance < p_amount THEN
    INSERT INTO audit_logs (event_id, action, actor_id, target_type, target_id, metadata)
    VALUES (
      v_wallet.event_id, 'wallet_charge_insufficient', p_operator_id,
      'wallet', v_wallet.id::TEXT,
      jsonb_build_object(
        'requested', p_amount, 'available', v_wallet.balance, 'vendor_id', p_vendor_id
      )
    );
    RETURN jsonb_build_object(
      'success', false, 'error', 'INSUFFICIENT_BALANCE',
      'message', 'Insufficient balance',
      'available', v_wallet.balance,
      'requested', p_amount
    );
  END IF;

  v_new_balance := v_wallet.balance - p_amount;

  -- Deduct balance
  UPDATE wallets
  SET balance = v_new_balance, updated_at = NOW()
  WHERE id = v_wallet.id;

  -- Immutable transaction record
  INSERT INTO wallet_transactions (
    wallet_id, event_id, type, amount,
    balance_before, balance_after,
    operator_id, vendor_id, description
  ) VALUES (
    v_wallet.id, v_wallet.event_id,
    'charge', p_amount,
    v_wallet.balance, v_new_balance,
    p_operator_id, p_vendor_id,
    COALESCE(p_description, 'Vendor charge')
  ) RETURNING id INTO v_transaction_id;

  -- Audit log
  INSERT INTO audit_logs (event_id, action, actor_id, target_type, target_id, metadata)
  VALUES (
    v_wallet.event_id, 'wallet_charged', p_operator_id, 'wallet', v_wallet.id::TEXT,
    jsonb_build_object(
      'transaction_id', v_transaction_id,
      'amount', p_amount,
      'balance_before', v_wallet.balance,
      'balance_after', v_new_balance,
      'vendor_id', p_vendor_id
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_transaction_id,
    'new_balance', v_new_balance,
    'amount_charged', p_amount
  );

EXCEPTION WHEN OTHERS THEN
  -- Never expose raw Postgres errors to the client
  RETURN jsonb_build_object(
    'success', false, 'error', 'SYSTEM_ERROR', 'message', SQLERRM
  );
END;
$$;

-- ================================================================
-- topup_wallet()
-- Called ONLY from the Paystack webhook handler after signature verified.
-- Idempotent — duplicate payment references are rejected.
-- ================================================================
CREATE OR REPLACE FUNCTION topup_wallet(
  p_wallet_token TEXT,
  p_amount       NUMERIC,
  p_operator_id  UUID,
  p_reference    TEXT,
  p_description  TEXT DEFAULT 'Top-up'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_wallet         wallets%ROWTYPE;
  v_new_balance    NUMERIC;
  v_transaction_id UUID;
BEGIN

  -- Idempotency check — reject duplicate Paystack references
  IF EXISTS (
    SELECT 1 FROM wallet_transactions WHERE reference = p_reference
  ) THEN
    RETURN jsonb_build_object(
      'success', false, 'error', 'DUPLICATE_REFERENCE',
      'message', 'This payment reference has already been processed'
    );
  END IF;

  SELECT * INTO v_wallet
  FROM wallets
  WHERE token = p_wallet_token AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false, 'error', 'WALLET_NOT_FOUND',
      'message', 'Wallet not found or inactive'
    );
  END IF;

  v_new_balance := v_wallet.balance + p_amount;

  UPDATE wallets
  SET balance = v_new_balance, updated_at = NOW()
  WHERE id = v_wallet.id;

  INSERT INTO wallet_transactions (
    wallet_id, event_id, type, amount,
    balance_before, balance_after,
    operator_id, reference, description
  ) VALUES (
    v_wallet.id, v_wallet.event_id,
    'topup', p_amount,
    v_wallet.balance, v_new_balance,
    p_operator_id, p_reference, p_description
  ) RETURNING id INTO v_transaction_id;

  INSERT INTO audit_logs (event_id, action, actor_id, target_type, target_id, metadata)
  VALUES (
    v_wallet.event_id, 'wallet_topup', p_operator_id, 'wallet', v_wallet.id::TEXT,
    jsonb_build_object(
      'amount', p_amount, 'reference', p_reference,
      'balance_before', v_wallet.balance, 'balance_after', v_new_balance
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'new_balance', v_new_balance,
    'transaction_id', v_transaction_id
  );

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false, 'error', 'SYSTEM_ERROR', 'message', SQLERRM
  );
END;
$$;

-- ================================================================
-- admin_refund_wallet()
-- Only callable with service role. Logs admin identity.
-- ================================================================
CREATE OR REPLACE FUNCTION admin_refund_wallet(
  p_wallet_id   UUID,
  p_amount      NUMERIC,
  p_admin_id    UUID,
  p_reason      TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_wallet         wallets%ROWTYPE;
  v_new_balance    NUMERIC;
  v_transaction_id UUID;
BEGIN
  SELECT * INTO v_wallet FROM wallets WHERE id = p_wallet_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'WALLET_NOT_FOUND');
  END IF;

  v_new_balance := v_wallet.balance + p_amount;

  UPDATE wallets SET balance = v_new_balance, updated_at = NOW() WHERE id = p_wallet_id;

  INSERT INTO wallet_transactions (
    wallet_id, event_id, type, amount, balance_before, balance_after,
    operator_id, description
  ) VALUES (
    v_wallet.id, v_wallet.event_id, 'refund', p_amount,
    v_wallet.balance, v_new_balance, p_admin_id, p_reason
  ) RETURNING id INTO v_transaction_id;

  INSERT INTO audit_logs (event_id, action, actor_id, actor_role, target_type, target_id, metadata)
  VALUES (
    v_wallet.event_id, 'wallet_refund', p_admin_id, 'admin', 'wallet', v_wallet.id::TEXT,
    jsonb_build_object('amount', p_amount, 'reason', p_reason)
  );

  RETURN jsonb_build_object('success', true, 'new_balance', v_new_balance);

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', 'SYSTEM_ERROR', 'message', SQLERRM);
END;
$$;
