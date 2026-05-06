'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'

interface Application {
  id: string
  full_name: string
  email: string
  instagram?: string
  reason: string
  status: 'pending' | 'accepted' | 'rejected'
  created_at: string
  events?: { name: string }
}

interface Props {
  applications: Application[]
}

const STATUS_STYLES = {
  pending:  'border-yellow-700/60 text-yellow-400 bg-yellow-950/30',
  accepted: 'border-emerald-700/60 text-emerald-400 bg-emerald-950/30',
  rejected: 'border-red-700/60 text-red-400 bg-red-950/30',
}

export default function AdminApplicationsClient({ applications: initial }: Props) {
  const [apps, setApps]     = useState(initial)
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('pending')
  const [selected, setSelected] = useState<Application | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [isPending, startTransition] = useTransition()
  const [actionError, setActionError] = useState('')

  const filtered = filter === 'all' ? apps : apps.filter(a => a.status === filter)
  const counts = {
    all:      apps.length,
    pending:  apps.filter(a => a.status === 'pending').length,
    accepted: apps.filter(a => a.status === 'accepted').length,
    rejected: apps.filter(a => a.status === 'rejected').length,
  }

  async function handleAction(applicationId: string, action: 'accept' | 'reject') {
    setActionError('')
    startTransition(async () => {
      const res = await fetch('/api/applications/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          application_id: applicationId,
          action,
          rejection_reason: action === 'reject' ? rejectionReason : undefined,
        }),
        credentials: 'include',
      })

      const data = await res.json()

      if (!res.ok) {
        setActionError(data.error ?? 'Action failed')
        return
      }

      setApps(prev => prev.map(a =>
        a.id === applicationId ? { ...a, status: data.status } : a
      ))
      setSelected(null)
      setRejectionReason('')
    })
  }

  return (
    <main className="min-h-dvh bg-k-bg">
      {/* Header */}
      <div className="border-b border-k-border px-8 py-6 flex items-center justify-between">
        <div>
          <div className="font-display text-3xl tracking-widest text-k-text">KULTURA</div>
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase">Admin · Applications</div>
        </div>
        <nav className="flex items-center gap-4 font-mono text-xs tracking-widest text-k-muted uppercase">
          <Link href="/admin/applications" className="text-k-accent">Applications</Link>
          <Link href="/admin/wallets" className="hover:text-k-text transition-colors">Wallets</Link>
          <Link href="/admin/audit" className="hover:text-k-text transition-colors">Audit</Link>
        </nav>
      </div>

      <div className="flex h-[calc(100dvh-73px)]">
        {/* Left panel — list */}
        <div className="w-full max-w-md border-r border-k-border flex flex-col">
          {/* Filter tabs */}
          <div className="flex border-b border-k-border">
            {(['pending','accepted','rejected','all'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-3 font-mono text-xs tracking-widest uppercase transition-colors ${
                  filter === f
                    ? 'text-k-accent border-b-2 border-k-accent -mb-px'
                    : 'text-k-muted hover:text-k-text'
                }`}
              >
                {f} <span className="opacity-60">({counts[f]})</span>
              </button>
            ))}
          </div>

          {/* Application list */}
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-k-muted font-mono text-xs">
                No {filter} applications
              </div>
            ) : (
              filtered.map(app => (
                <button
                  key={app.id}
                  onClick={() => setSelected(app)}
                  className={`w-full text-left px-5 py-4 border-b border-k-border hover:bg-k-bg2 transition-colors ${
                    selected?.id === app.id ? 'bg-k-bg2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-k-text font-medium text-sm">{app.full_name}</span>
                    <span className={`k-mono-badge text-xs py-0.5 ${STATUS_STYLES[app.status]}`}>
                      {app.status}
                    </span>
                  </div>
                  <div className="text-k-muted font-mono text-xs">{app.email}</div>
                  {app.instagram && (
                    <div className="text-k-muted font-mono text-xs">@{app.instagram}</div>
                  )}
                  <div className="text-k-muted font-mono text-xs mt-1">
                    {new Date(app.created_at).toLocaleDateString('en-ZA')}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right panel — detail */}
        <div className="flex-1 overflow-y-auto">
          {!selected ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center text-k-muted">
                <div className="font-mono text-xs tracking-widest uppercase">Select an application</div>
              </div>
            </div>
          ) : (
            <div className="p-8 max-w-xl">
              <div className="flex items-start justify-between mb-8">
                <div>
                  <h2 className="text-k-text text-2xl font-medium">{selected.full_name}</h2>
                  <div className="text-k-muted font-mono text-sm mt-1">{selected.email}</div>
                  {selected.instagram && (
                    <a
                      href={`https://instagram.com/${selected.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-k-accent font-mono text-sm hover:opacity-80"
                    >
                      @{selected.instagram} ↗
                    </a>
                  )}
                </div>
                <span className={`k-mono-badge ${STATUS_STYLES[selected.status]}`}>
                  {selected.status}
                </span>
              </div>

              <div className="mb-8">
                <div className="k-label">Why they want to attend</div>
                <p className="text-k-sub leading-relaxed text-sm whitespace-pre-wrap">
                  {selected.reason}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-8">
                <div>
                  <div className="k-label">Applied</div>
                  <div className="text-k-text text-sm">
                    {new Date(selected.created_at).toLocaleDateString('en-ZA', {
                      year: 'numeric', month: 'long', day: 'numeric'
                    })}
                  </div>
                </div>
                <div>
                  <div className="k-label">Event</div>
                  <div className="text-k-text text-sm">{selected.events?.name ?? '—'}</div>
                </div>
              </div>

              {actionError && (
                <div className="mb-4 bg-red-950/40 border border-k-red/30 rounded px-4 py-3">
                  <p className="text-k-red font-mono text-xs">{actionError}</p>
                </div>
              )}

              {selected.status === 'pending' && (
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleAction(selected.id, 'accept')}
                      disabled={isPending}
                      className="k-btn-primary flex-1 disabled:opacity-50"
                    >
                      {isPending ? '...' : 'ACCEPT'}
                    </button>
                    <button
                      onClick={() => handleAction(selected.id, 'reject')}
                      disabled={isPending}
                      className="flex-1 py-3 rounded font-mono text-sm tracking-widest uppercase
                                 bg-red-950/40 border border-k-red/40 text-k-red
                                 hover:bg-red-950/60 active:scale-95 transition-all
                                 disabled:opacity-50"
                    >
                      {isPending ? '...' : 'REJECT'}
                    </button>
                  </div>

                  <input
                    type="text"
                    className="k-input text-sm"
                    placeholder="Rejection reason (optional)"
                    value={rejectionReason}
                    onChange={e => setRejectionReason(e.target.value)}
                  />
                </div>
              )}

              {selected.status !== 'pending' && (
                <div className={`k-mono-badge text-sm py-2 px-4 text-center ${STATUS_STYLES[selected.status]}`}>
                  Application {selected.status}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
