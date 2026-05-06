import { createServiceClient, createAuthServerClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function AdminTicketsPage() {
  const auth = await createAuthServerClient()
  const { data: { user } } = await auth.auth.getUser()
  if (!user) redirect('/login')

  const db = createServiceClient()
  const { data: profile } = await db.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/unauthorized')

  const { data: tickets } = await db
    .from('tickets')
    .select('id, token, status, used_at, created_at, applications(full_name, email), events(name), profiles!tickets_used_by_fkey(full_name)')
    .order('created_at', { ascending: false })
    .limit(300)

  const counts = {
    active:  tickets?.filter(t => t.status === 'active').length ?? 0,
    used:    tickets?.filter(t => t.status === 'used').length ?? 0,
    revoked: tickets?.filter(t => t.status === 'revoked').length ?? 0,
  }

  const STATUS_STYLES: Record<string, string> = {
    active:  'border-emerald-700/60 text-emerald-400 bg-emerald-950/20',
    used:    'border-yellow-700/60 text-yellow-400 bg-yellow-950/20',
    revoked: 'border-red-700/60 text-k-red bg-red-950/20',
  }

  return (
    <main className="min-h-dvh bg-k-bg">
      <div className="border-b border-k-border px-8 py-6 flex items-center justify-between">
        <div>
          <div className="font-display text-3xl tracking-widest">KULTURA</div>
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase">Admin · Tickets</div>
        </div>
        <nav className="flex items-center gap-4 font-mono text-xs tracking-widest text-k-muted uppercase">
          <Link href="/admin/applications" className="hover:text-k-text">Applications</Link>
          <Link href="/admin/tickets" className="text-k-accent">Tickets</Link>
          <Link href="/admin/wallets" className="hover:text-k-text">Wallets</Link>
          <Link href="/admin/audit" className="hover:text-k-text">Audit</Link>
        </nav>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 border-b border-k-border">
        {Object.entries(counts).map(([status, count]) => (
          <div key={status} className="px-8 py-5 border-r border-k-border last:border-0">
            <div className="k-label">{status}</div>
            <div className="font-mono text-3xl text-k-text font-medium">{count}</div>
          </div>
        ))}
      </div>

      {/* Ticket table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-k-border">
              {['Guest', 'Email', 'Status', 'Token (prefix)', 'Created', 'Scanned at'].map(h => (
                <th key={h} className="text-left px-6 py-3 font-mono text-xs tracking-widest text-k-muted uppercase whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(tickets ?? []).map(ticket => {
              const app  = ticket.applications as { full_name: string; email: string } | null
              return (
                <tr key={ticket.id} className="border-b border-k-border hover:bg-k-bg2 transition-colors">
                  <td className="px-6 py-3 text-k-text font-medium whitespace-nowrap">
                    {app?.full_name ?? '—'}
                  </td>
                  <td className="px-6 py-3 text-k-muted font-mono text-xs">
                    {app?.email ?? '—'}
                  </td>
                  <td className="px-6 py-3">
                    <span className={`k-mono-badge text-xs py-0.5 ${STATUS_STYLES[ticket.status]}`}>
                      {ticket.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-k-muted">
                    {ticket.token.slice(0, 16)}...
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-k-muted whitespace-nowrap">
                    {new Date(ticket.created_at).toLocaleDateString('en-ZA')}
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-k-muted whitespace-nowrap">
                    {ticket.used_at
                      ? new Date(ticket.used_at).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })
                      : '—'
                    }
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </main>
  )
}
