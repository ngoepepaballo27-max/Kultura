import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase-server'
import { initializePaystackPayment } from '@/lib/paystack'
import { isValidToken } from '@/lib/tokens'
import { randomBytes } from 'crypto'

const schema = z.object({
  wallet_token: z.string().min(32).max(128),
  amount_zar:   z.number().positive().min(10).max(10000).multipleOf(0.01),
})

export async function POST(req: NextRequest) {
  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.flatten().fieldErrors },
      { status: 422 }
    )
  }

  const { wallet_token, amount_zar } = parsed.data

  if (!isValidToken(wallet_token)) {
    return NextResponse.json({ error: 'Invalid wallet token' }, { status: 400 })
  }

  const db = createServiceClient()

  // Verify wallet exists and is active
  const { data: wallet } = await db
    .from('wallets')
    .select('id, event_id, applications(email, full_name)')
    .eq('token', wallet_token)
    .eq('is_active', true)
    .single()

  if (!wallet) {
    return NextResponse.json({ error: 'Wallet not found' }, { status: 404 })
  }

  const app = wallet.applications as { email: string; full_name: string } | null
  if (!app) {
    return NextResponse.json({ error: 'No application linked to this wallet' }, { status: 400 })
  }

  // Generate unique payment reference
  const reference = `KLT-${randomBytes(8).toString('hex').toUpperCase()}`
  const amount_kobo = Math.round(amount_zar * 100) // Convert ZAR to kobo

  try {
    const payment = await initializePaystackPayment({
      email: app.email,
      amount_kobo,
      reference,
      wallet_token,
      callback_url: `${process.env.NEXT_PUBLIC_BASE_URL}/topup/${wallet_token}?ref=${reference}`,
    })

    return NextResponse.json({
      authorization_url: payment.authorization_url,
      reference,
    })
  } catch (err) {
    console.error('[topup/initiate] paystack error:', err)
    return NextResponse.json({ error: 'Failed to initialize payment' }, { status: 500 })
  }
}
