import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase-server'
import { getAuthenticatedUser, requireRole, forbidden, unauthorized } from '@/lib/auth'
import { generateToken } from '@/lib/tokens'
import { sendAcceptanceEmail } from '@/lib/email'

const schema = z.object({
  application_id:   z.string().uuid(),
  action:           z.enum(['accept', 'reject']),
  rejection_reason: z.string().max(500).trim().optional(),
})

export async function POST(req: NextRequest) {
  const actor = await getAuthenticatedUser(req)
  if (!actor) return unauthorized()
  if (!requireRole(actor, ['admin'])) return forbidden()

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 422 })
  }

  const { application_id, action, rejection_reason } = parsed.data
  const db = createServiceClient()

  // Fetch application — must be pending
  const { data: app } = await db
    .from('applications')
    .select('*, events(id, name)')
    .eq('id', application_id)
    .eq('status', 'pending')
    .single()

  if (!app) {
    return NextResponse.json(
      { error: 'Application not found or already reviewed' },
      { status: 404 }
    )
  }

  const now = new Date().toISOString()

  if (action === 'reject') {
    await db.from('applications').update({
      status: 'rejected',
      reviewed_by: actor.id,
      reviewed_at: now,
      rejection_reason: rejection_reason ?? null,
      updated_at: now,
    }).eq('id', application_id)

    await db.from('audit_logs').insert({
      event_id: app.event_id,
      action: 'application_rejected',
      actor_id: actor.id,
      actor_role: 'admin',
      target_type: 'application',
      target_id: application_id,
      metadata: { email: app.email, reason: rejection_reason },
    })

    return NextResponse.json({ success: true, status: 'rejected' })
  }

  // ── ACCEPT: create ticket + wallet ────────────────────────────────────────
  const ticketToken = generateToken()
  const walletToken = generateToken()

  const [{ error: ticketErr }, { error: walletErr }] = await Promise.all([
    db.from('tickets').insert({
      event_id: app.event_id,
      application_id,
      token: ticketToken,
    }),
    db.from('wallets').insert({
      event_id: app.event_id,
      application_id,
      token: walletToken,
    }),
  ])

  if (ticketErr || walletErr) {
    console.error('[accept] ticket/wallet creation error:', ticketErr, walletErr)
    return NextResponse.json({ error: 'Failed to create ticket or wallet' }, { status: 500 })
  }

  await db.from('applications').update({
    status: 'accepted',
    reviewed_by: actor.id,
    reviewed_at: now,
    updated_at: now,
  }).eq('id', application_id)

  await db.from('audit_logs').insert({
    event_id: app.event_id,
    action: 'application_accepted',
    actor_id: actor.id,
    actor_role: 'admin',
    target_type: 'application',
    target_id: application_id,
    metadata: { email: app.email, ticket_token_prefix: ticketToken.slice(0, 8) },
  })

  // Send acceptance email — fire-and-forget (don't fail the request if email fails)
  const base = process.env.NEXT_PUBLIC_BASE_URL!
  sendAcceptanceEmail({
    to: app.email,
    full_name: app.full_name,
    ticketUrl: `${base}/ticket/${ticketToken}`,
    topupUrl: `${base}/topup/${walletToken}`,
  }).catch((err) => console.error('[email] acceptance send failed:', err))

  return NextResponse.json({
    success: true,
    status: 'accepted',
    ticketToken,
    walletToken,
  })
}
