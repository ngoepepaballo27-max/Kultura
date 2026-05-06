import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase-server'

const schema = z.object({
  event_id:  z.string().uuid('Invalid event'),
  full_name: z.string().min(2).max(100).trim(),
  email:     z.string().email().toLowerCase().trim(),
  instagram: z.string().max(60).trim().optional(),
  reason:    z.string().min(20, 'Please write at least 20 characters').max(1000).trim(),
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

  const { event_id, full_name, email, instagram, reason } = parsed.data
  const db = createServiceClient()

  // Verify event exists and is active
  const { data: event } = await db
    .from('events')
    .select('id')
    .eq('id', event_id)
    .eq('is_active', true)
    .single()

  if (!event) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 })
  }

  const { data, error } = await db
    .from('applications')
    .insert({ event_id, full_name, email, instagram, reason })
    .select('id')
    .single()

  if (error) {
    // Unique violation — already applied
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'An application with this email already exists for this event' },
        { status: 409 }
      )
    }
    console.error('[applications] insert error:', error)
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 })
  }

  return NextResponse.json({ success: true, id: data.id }, { status: 201 })
}
