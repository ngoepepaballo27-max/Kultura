import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { verifyPaystackSignature } from '@/lib/paystack'

export async function POST(req: NextRequest) {
  // Read raw body before any parsing — signature is computed on raw bytes
  const rawBody = await req.text()
  const signature = req.headers.get('x-paystack-signature')

  // CRITICAL: Verify Paystack HMAC-SHA512 signature.
  // Without this check, anyone can POST a fake "payment succeeded" webhook
  // and load a wallet with free balance.
  if (!verifyPaystackSignature(rawBody, signature)) {
    console.warn('[topup/confirm] invalid signature from', req.headers.get('x-forwarded-for'))
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let event: Record<string, unknown>
  try {
    event = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // Only process successful charges
  if (event.event !== 'charge.success') {
    return NextResponse.json({ received: true }) // Acknowledge other events silently
  }

  const data = event.data as {
    reference: string
    amount: number
    metadata?: { wallet_token?: string }
    customer?: { email?: string }
  }

  const { reference, amount, metadata } = data
  const walletToken = metadata?.wallet_token

  if (!walletToken || !reference) {
    console.error('[topup/confirm] missing wallet_token or reference in Paystack metadata')
    return NextResponse.json({ error: 'Missing metadata' }, { status: 400 })
  }

  // Paystack amount is in kobo (ZAR cents) — convert to rands
  const amountZAR = amount / 100

  const db = createServiceClient()

  const { data: result, error } = await db.rpc('topup_wallet', {
    p_wallet_token: walletToken,
    p_amount:       amountZAR,
    p_operator_id:  null, // system-initiated — no human actor
    p_reference:    reference,
    p_description:  `Paystack top-up — ref: ${reference}`,
  })

  if (error) {
    console.error('[topup/confirm] rpc error:', error)
    // Return 200 to Paystack so it doesn't retry indefinitely —
    // but log the failure for manual investigation.
    return NextResponse.json({ received: true, processed: false })
  }

  const res = result as { success: boolean; error?: string; new_balance?: number }

  if (!res.success) {
    console.error('[topup/confirm] topup_wallet returned error:', res.error, 'ref:', reference)
    // DUPLICATE_REFERENCE is expected on retries — not a real error
    if (res.error === 'DUPLICATE_REFERENCE') {
      return NextResponse.json({ received: true, duplicate: true })
    }
    return NextResponse.json({ received: true, processed: false })
  }

  return NextResponse.json({ received: true, new_balance: res.new_balance })
}
