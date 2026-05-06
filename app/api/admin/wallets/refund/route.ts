import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase-server'
import { getAuthenticatedUser, requireRole, forbidden, unauthorized } from '@/lib/auth'

const schema = z.object({
  wallet_id: z.string().uuid(),
  amount:    z.number().positive().multipleOf(0.01),
  reason:    z.string().min(3).max(500).trim(),
})

export async function POST(req: NextRequest) {
  const actor = await getAuthenticatedUser(req)
  if (!actor) return unauthorized()
  if (!requireRole(actor, ['admin'])) return forbidden()

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 422 })
  }

  const { wallet_id, amount, reason } = parsed.data
  const db = createServiceClient()

  const { data, error } = await db.rpc('admin_refund_wallet', {
    p_wallet_id: wallet_id,
    p_amount:    amount,
    p_admin_id:  actor.id,
    p_reason:    reason,
  })

  if (error) {
    return NextResponse.json({ error: 'System error' }, { status: 500 })
  }

  const result = data as { success: boolean; error?: string; new_balance?: number }
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  return NextResponse.json({ success: true, new_balance: result.new_balance })
}
