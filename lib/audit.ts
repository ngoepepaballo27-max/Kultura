import { createServiceClient } from './supabase-server'

interface AuditParams {
  event_id?: string
  action: string
  actor_id?: string
  actor_role?: string
  target_type?: string
  target_id?: string
  old_data?: Record<string, unknown>
  new_data?: Record<string, unknown>
  metadata?: Record<string, unknown>
  ip_address?: string
}

// Fire-and-forget audit logger.
// Always uses the service role client — audit logs must never be blocked by RLS.
export async function writeAudit(params: AuditParams): Promise<void> {
  try {
    const db = createServiceClient()
    await db.from('audit_logs').insert(params)
  } catch (err) {
    // Audit failure should never break the primary operation.
    // Log to console so Vercel captures it.
    console.error('[AUDIT ERROR]', err, params)
  }
}
