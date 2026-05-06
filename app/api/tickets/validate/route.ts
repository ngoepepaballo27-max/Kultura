import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase-server'
import { getAuthenticatedUser, requireRole, forbidden, unauthorized } from '@/lib/auth'
import { isValidToken } from '@/lib/tokens'

const schema = z.object({
  token:    z.string().min(32).max(128),
  event_id: z.string().uuid(),
})

export async function POST(req: NextRequest) {
  const actor = await getAuthenticatedUser(req)
  if (!actor) return unauthorized()
  if (!requireRole(actor, ['staff_gate', 'admin'])) return forbidden()

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ result: 'invalid_token', valid: false }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ result: 'invalid_token', valid: false }, { status: 400 })
  }

  const { token, event_id } = parsed.data
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
  const ua = req.headers.get('user-agent') ?? ''

  // Reject malformed tokens before touching the database
  if (!isValidToken(token)) {
    return NextResponse.json({ result: 'invalid_token', valid: false })
  }

  const db = createServiceClient()

  const { data: ticket } = await db
    .from('tickets')
    .select('id, event_id, status, applications(full_name)')
    .eq('token', token)
    .single()

  // Determine result
  let result: 'valid' | 'already_used' | 'invalid_token' | 'wrong_event' | 'revoked'

  if (!ticket)                           result = 'invalid_token'
  else if (ticket.event_id !== event_id) result = 'wrong_event'
  else if (ticket.status === 'revoked')  result = 'revoked'
  else if (ticket.status === 'used')     result = 'already_used'
  else                                   result = 'valid'

  // Mark used — only if currently active (race-safe: WHERE status = 'active')
  if (result === 'valid') {
    const { error: updateErr, count } = await db
      .from('tickets')
      .update({
        status: 'used',
        used_at: new Date().toISOString(),
        used_by: actor.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', ticket!.id)
      .eq('status', 'active') // Only succeeds if still active
      .select('id', { count: 'exact', head: true })

    if (updateErr || count === 0) {
      // Another scan won the race
      result = 'already_used'
    }
  }

  // Log every scan attempt — including failures
  await db.from('gate_scans').insert({
    ticket_id:     ticket?.id ?? null,
    event_id,
    scanned_by:    actor.id,
    token_scanned: token,
    result,
    ip_address:    ip,
    user_agent:    ua,
  })

  const isValid = result === 'valid'
  const app = ticket?.applications as { full_name?: string } | null

  return NextResponse.json({
    result,
    valid: isValid,
    guest_name: isValid && app ? app.full_name : undefined,
  })
}
