import { createServiceClient, createAuthServerClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function AuditPage() {
  const auth = await createAuthServerClient()
  const { data: { user } } = await auth.auth.getUser()
  if (!user) redirect('/login')

  const db = createServiceClient()
  const { data: profile } = await db.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/unauthorized')

  const { data: logs } = await db
    .from('audit_logs')
    .select('*, profiles(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(500)

  const ACTION_COLORS: Record<string, string> = {
    application_accepted:        'text-emerald-400',
    application_rejected:        'text-red-400',
    wallet_charged:              'text-blue-400',
    wallet_charge_insufficient:  'text-yellow-400',
    wallet_topup:                'text-emerald-400',
    wallet_refund:               'text-purple-400',
    wallet_charge_invalid_token: 'text-red-400',
  }

  return (
    <main className="min-h-dvh bg-k-bg">
      <div className="border-b border-k-border px-8 py-6 flex items-center justify-between">
        <div>
          <div className="font-display text-3xl tracking-widest">KULTURA</div>
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase">Admin · Audit Log</div>
        </div>
        <nav className="flex items-center gap-4 font-mono text-xs tracking-widest text-k-muted uppercase">
          <Link href="/admin/applications" className="hover:text-k-text">Applications</Link>
          <Link href="/admin/wallets" className="hover:text-k-text">Wallets</Link>
          <Link href="/admin/audit" className="text-k-accent">Audit</Link>
        </nav>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-k-border">
              {['Timestamp','Action','Actor','Target','Details'].map(h => (
                <th key={h} className="text-left px-6 py-3 font-mono text-xs tracking-widest text-k-muted uppercase whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(logs ?? []).map(log => {
              const actor = log.profiles as { full_name?: string; email?: string } | null
              const metadata = log.metadata as Record<string, unknown>

              return (
                <tr key={log.id} className="border-b border-k-border hover:bg-k-bg2 transition-colors">
                  <td className="px-6 py-3 font-mono text-xs text-k-muted whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('en-ZA', {
                      month: 'short', day: 'numeric',
                      hour: '2-digit', minute: '2-digit', second: '2-digit'
                    })}
                  </td>
                  <td className="px-6 py-3">
                    <span className={`font-mono text-xs ${ACTION_COLORS[log.action] ?? 'text-k-sub'}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-k-sub whitespace-nowrap">
                    {actor?.full_name ?? actor?.email ?? log.actor_id?.slice(0, 8) ?? 'system'}
                    {log.actor_role && (
                      <span className="ml-2 text-k-muted opacity-60">({log.actor_role})</span>
                    )}
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-k-muted">
                    {log.target_type && (
                      <span className="text-k-sub">{log.target_type}</span>
                    )}
                    {log.target_id && (
                      <span className="opacity-50 ml-1">{log.target_id.slice(0, 8)}...</span>
                    )}
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-k-muted max-w-xs truncate">
                    {metadata && Object.keys(metadata).length > 0 && (
                      <span className="opacity-70">{JSON.stringify(metadata).slice(0, 80)}</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {(!logs || logs.length === 0) && (
          <div className="text-center py-16 text-k-muted font-mono text-xs uppercase tracking-widest">
            No audit logs yet
          </div>
        )}
      </div>
    </main>
  )
}
