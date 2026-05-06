import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// ─── Service Role Client ──────────────────────────────────────────────────────
// Bypasses RLS. ONLY import in Route Handlers (app/api/**) or Server Actions.
// NEVER import in components/ or any 'use client' file.
// If SUPABASE_SERVICE_ROLE_KEY appears in your browser bundle, you have a bug.
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

// ─── Auth Server Client (Server Components / Actions) ────────────────────────
// Respects RLS. Uses request cookies.
export async function createAuthServerClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Can't set cookies in Server Components — expected
          }
        },
      },
    }
  )
}
