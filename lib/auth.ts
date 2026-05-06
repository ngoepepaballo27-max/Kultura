import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createServiceClient } from './supabase-server'

export type Role = 'guest' | 'staff_gate' | 'staff_vendor' | 'admin'

export interface AuthUser {
  id: string
  email: string
  role: Role
}

// Verifies auth from request cookies, then fetches role from DB.
// Role is ALWAYS read from the database — never trusted from JWT alone.
export async function getAuthenticatedUser(req: NextRequest): Promise<AuthUser | null> {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: () => {},
      },
    }
  )

  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return null

  // Always fetch role from database — not from JWT claims
  const serviceClient = createServiceClient()
  const { data: profile } = await serviceClient
    .from('profiles')
    .select('id, email, role')
    .eq('id', user.id)
    .single()

  if (!profile) return null
  return profile as AuthUser
}

export function requireRole(user: AuthUser | null, allowed: Role[]): boolean {
  if (!user) return false
  return allowed.includes(user.role)
}

export function unauthorized() {
  return Response.json({ error: 'Unauthorized' }, { status: 401 })
}

export function forbidden() {
  return Response.json({ error: 'Forbidden' }, { status: 403 })
}
