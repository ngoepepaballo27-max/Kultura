'use client'

import { useState, FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase-client'

// Where each role lands after login if no ?next= param is set
const ROLE_HOME: Record<string, string> = {
  admin:        '/admin/applications',
  staff_gate:   '/gate/scan',
  staff_vendor: '/vendor/pos',
  guest:        '/apply',
}

export default function LoginPage() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const next         = searchParams.get('next') // may be null — resolved after login

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const supabase = getSupabaseClient()
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError || !data.user) {
      setError('Invalid email or password.')
      setLoading(false)
      return
    }

    // If a ?next= param was set (e.g. middleware sent them here), honour it.
    // Otherwise fetch their role and send them to the right home page.
    if (next) {
      router.push(next)
      router.refresh()
      return
    }

    // Fetch role to determine where to send them
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single()

    const destination = ROLE_HOME[profile?.role ?? 'guest'] ?? '/apply'
    router.push(destination)
    router.refresh()
  }

  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-12">
          <div className="font-display text-6xl tracking-widest text-k-text mb-2">KULTURA</div>
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase">Staff Access</div>
          <div className="w-8 h-px bg-k-accent mt-3" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="k-label">Email</label>
            <input
              type="email"
              className="k-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className="k-label">Password</label>
            <input
              type="password"
              className="k-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="bg-red-950/40 border border-k-red/30 rounded px-4 py-3">
              <p className="text-k-red font-mono text-xs">{error}</p>
            </div>
          )}

          <button type="submit" disabled={loading} className="k-btn-primary w-full">
            {loading ? 'SIGNING IN...' : 'SIGN IN'}
          </button>
        </form>
      </div>
    </main>
  )
}
