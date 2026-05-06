import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase-server'
import { getAuthenticatedUser, requireRole, forbidden, unauthorized } from '@/lib/auth'
import { isValidToken } from '@/lib/tokens'

const schema = z.object({
  wallet_token: z.string().min(32).max(128),
  amount:       z.number().positive().multipleOf(0.01).max(50000),
  event_id:     z.string().uuid(),
  description:  z.string().max(200).trim().optional(),
})

export async function POST(req: NextRequest) {
  const actor = await getAuthenticatedUser(req)
  if (!actor) return unauthorized()
  if (!requireRole(actor, ['staff_vendor', 'admin'])) return forbidden()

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

  const { wallet_token, amount, event_id, description } = parsed.data

  if (!isValidToken(wallet_token)) {
    return NextResponse.json({ error: 'INVALID_TOKEN', message: 'Invalid wallet token' }, { status: 400 })
  }

  const db = createServiceClient()

  // All balance logic is inside the atomic Postgres function
  const { data, error } = await db.rpc('charge_wallet', {
    p_wallet_token: wallet_token,
    p_amount:       amount,
    p_vendor_id:    actor.id,
    p_operator_id:  actor.id,
    p_description:  description ?? null,
    p_event_id:     event_id,
  })

  if (error) {
    console.error('[charge_wallet] rpc error:', error)
    return NextResponse.json({ error: 'System error' }, { status: 500 })
  }

  const result = data as {
    success: boolean
    error?: string
    message?: string
    available?: number
    requested?: number
    new_balance?: number
    amount_charged?: number
    transaction_id?: string
  }

  if (!result.success) {
    const statusMap: Record<string, number> = {
      INSUFFICIENT_BALANCE: 402,
      WALLET_NOT_FOUND:     404,
      INVALID_AMOUNT:       400,
      WRONG_EVENT:          400,
      INVALID_TOKEN:        400,
    }
    return NextResponse.json(result, {
      status: statusMap[result.error ?? ''] ?? 400,
    })
  }

  return NextResponse.json(result)
}
