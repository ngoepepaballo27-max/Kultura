'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'

interface Wallet {
  id: string
  token: string
  balance: number
  currency: string
  is_active: boolean
  created_at: string
  applications?: { full_name: string; email: string }
  events?: { name: string }
}

interface Props {
  wallets: Wallet[]
  adminId: string
}

export default function AdminWalletsClient({ wallets, adminId }: Props) {
  const [selected, setSelected] = useState<Wallet | null>(null)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [walletList, setWalletList] = useState(wallets)
  const [search, setSearch] = useState('')

  const filtered = walletList.filter(w => {
    const q = search.toLowerCase()
    return (
      w.applications?.full_name?.toLowerCase().includes(q) ||
      w.applications?.email?.toLowerCase().includes(q) ||
      w.token.startsWith(q)
    )
  })

  async function handleRefund() {
    const amt = parseFloat(refundAmount)
    if (!amt || amt <= 0 || !selected) return

    setMessage('')
    startTransition(async () => {
      const res = await fetch('/api/admin/wallets/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet_id: selected.id,
          amount: amt,
          reason: refundReason,
        }),
        credentials: 'include',
      })

      const data = await res.json()

      if (!res.ok) {
        setMessage(`Error: ${data.error}`)
        return
      }

      setWalletList(prev =>
        prev.map(w => w.id === selected.id ? { ...w, balance: data.new_balance } : w)
      )
      setSelected(prev => prev ? { ...prev, balance: data.new_balance } : null)
      setRefundAmount('')
      setRefundReason('')
      setMessage(`Refund of R${amt.toFixed(2)} applied. New balance: R${data.new_balance.toFixed(2)}`)
    })
  }

  return (
    <main className="min-h-dvh bg-k-bg">
      <div className="border-b border-k-border px-8 py-6 flex items-center justify-between">
        <div>
          <div className="font-display text-3xl tracking-widest">KULTURA</div>
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase">Admin · Wallets</div>
        </div>
        <nav className="flex items-center gap-4 font-mono text-xs tracking-widest text-k-muted uppercase">
          <Link href="/admin/applications" className="hover:text-k-text">Applications</Link>
          <Link href="/admin/wallets" className="text-k-accent">Wallets</Link>
          <Link href="/admin/audit" className="hover:text-k-text">Audit</Link>
        </nav>
      </div>

      <div className="flex h-[calc(100dvh-73px)]">
        {/* List */}
        <div className="w-full max-w-sm border-r border-k-border flex flex-col">
          <div className="p-4 border-b border-k-border">
            <input
              type="text"
              className="k-input text-sm"
              placeholder="Search by name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            {filtered.map(w => (
              <button
                key={w.id}
                onClick={() => { setSelected(w); setMessage('') }}
                className={`w-full text-left px-5 py-4 border-b border-k-border hover:bg-k-bg2 transition-colors ${
                  selected?.id === w.id ? 'bg-k-bg2' : ''
                }`}
              >
                <div className="flex justify-between mb-1">
                  <span className="text-k-text text-sm font-medium">
                    {w.applications?.full_name ?? 'Unknown'}
                  </span>
                  <span className={`font-mono text-sm font-medium ${
                    w.balance > 0 ? 'text-k-accent' : 'text-k-muted'
                  }`}>
                    R {w.balance.toFixed(2)}
                  </span>
                </div>
                <div className="text-k-muted font-mono text-xs">{w.applications?.email}</div>
                {!w.is_active && (
                  <span className="k-mono-badge border-k-red/40 text-k-red text-xs py-0.5 mt-1 inline-block">
                    Inactive
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Detail */}
        <div className="flex-1 overflow-y-auto p-8">
          {!selected ? (
            <div className="h-full flex items-center justify-center text-k-muted font-mono text-xs uppercase tracking-widest">
              Select a wallet
            </div>
          ) : (
            <div className="max-w-md space-y-8">
              <div>
                <h2 className="text-k-text text-2xl font-medium mb-1">
                  {selected.applications?.full_name ?? 'Unknown'}
                </h2>
                <div className="text-k-muted font-mono text-sm">{selected.applications?.email}</div>
              </div>

              <div className="k-card p-6">
                <div className="k-label">Current Balance</div>
                <div className="font-mono text-5xl text-k-accent font-medium">
                  R {selected.balance.toFixed(2)}
                </div>
                <div className="text-k-muted font-mono text-xs mt-2">{selected.currency}</div>
              </div>

              <div>
                <div className="k-label">Wallet Token (prefix)</div>
                <div className="font-mono text-xs text-k-muted break-all">
                  {selected.token.slice(0, 32)}...
                </div>
              </div>

              {/* Refund section */}
              <div className="k-card p-6 space-y-4">
                <div className="font-mono text-xs tracking-widest text-k-muted uppercase">
                  Refund / Adjustment
                </div>

                <div>
                  <label className="k-label">Amount (ZAR)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-k-muted font-mono text-sm">R</span>
                    <input
                      type="number"
                      className="k-input pl-8"
                      placeholder="0.00"
                      value={refundAmount}
                      onChange={e => setRefundAmount(e.target.value)}
                      min="0.01"
                      step="0.01"
                    />
                  </div>
                </div>

                <div>
                  <label className="k-label">Reason (required for audit)</label>
                  <input
                    type="text"
                    className="k-input"
                    placeholder="e.g. Event cancellation refund"
                    value={refundReason}
                    onChange={e => setRefundReason(e.target.value)}
                  />
                </div>

                {message && (
                  <div className={`k-mono-badge text-xs py-2 px-3 ${
                    message.startsWith('Error')
                      ? 'border-k-red/40 text-k-red bg-red-950/20'
                      : 'border-emerald-700/40 text-emerald-400 bg-emerald-950/20'
                  }`}>
                    {message}
                  </div>
                )}

                <button
                  onClick={handleRefund}
                  disabled={isPending || !refundAmount || !refundReason}
                  className="k-btn-primary w-full disabled:opacity-50"
                >
                  {isPending ? 'Processing...' : 'APPLY REFUND'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
