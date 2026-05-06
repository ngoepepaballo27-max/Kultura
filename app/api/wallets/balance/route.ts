import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getAuthenticatedUser, unauthorized } from '@/lib/auth'
import { isValidToken } from '@/lib/tokens'

export async function GET(req: NextRequest) {
  const actor = await getAuthenticatedUser(req)
  if (!actor) return unauthorized()

  const token = req.nextUrl.searchParams.get('token')
  if (!token || !isValidToken(token)) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 400 })
  }

  const db = createServiceClient()

  const { data: wallet } = await db
    .from('wallets')
    .select('id, balance, currency, profile_id, event_id')
    .eq('token', token)
    .eq('is_active', true)
    .single()

  if (!wallet) {
    return NextResponse.json({ error: 'Wallet not found' }, { status: 404 })
  }

  // Guests can only see their own wallet
  if (actor.role === 'guest' && wallet.profile_id !== actor.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Gate staff cannot see balances at all
  if (actor.role === 'staff_gate') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json({
    balance: wallet.balance,
    currency: wallet.currency,
  })
}
