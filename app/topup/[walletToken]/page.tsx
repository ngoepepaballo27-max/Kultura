'use client'

import { useState, use } from 'react'

interface Props {
  params: Promise<{ walletToken: string }>
}

type Step = 'show_qr' | 'enter_amount' | 'redirecting' | 'confirming' | 'success' | 'error'

export default function TopupPage({ params }: Props) {
  const { walletToken } = use(params)

  const [step, setStep]     = useState<Step>('show_qr')
  const [amount, setAmount] = useState('')
  const [error, setError]   = useState('')
  const [balance, setBalance] = useState<number | null>(null)

  const PRESETS = [50, 100, 200, 500]

  async function initiateTopup() {
    const amt = parseFloat(amount)
    if (!amt || amt < 10) { setError('Minimum top-up is R10'); return }
    if (amt > 10000)      { setError('Maximum top-up is R10,000'); return }

    setError('')
    setStep('redirecting')

    const res = await fetch('/api/wallets/topup/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wallet_token: walletToken, amount_zar: amt }),
    })

    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Payment initiation failed')
      setStep('enter_amount')
      return
    }

    // Redirect to Paystack hosted checkout
    window.location.href = data.authorization_url
  }

  // On return from Paystack, check for ?ref= query param
  if (typeof window !== 'undefined') {
    const urlRef = new URLSearchParams(window.location.search).get('ref')
    if (urlRef && step === 'show_qr') {
      setStep('confirming')
      // Poll for balance update (webhook may take a moment)
      setTimeout(async () => {
        const res = await fetch(`/api/wallets/balance?token=${walletToken}`)
        if (res.ok) {
          const d = await res.json()
          setBalance(d.balance)
        }
        setStep('success')
      }, 2000)
    }
  }

  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">

        <div className="mb-10">
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-3">
            Kultura Balance
          </div>
          <h1 className="font-display text-5xl tracking-widest text-k-text">
            TOP UP
          </h1>
          <div className="w-8 h-px bg-k-accent mt-3" />
        </div>

        {step === 'show_qr' && (
          <div className="space-y-6">
            <div className="k-card p-6 text-center">
              <p className="font-mono text-xs tracking-widest text-k-muted uppercase mb-4">
                Your Wallet QR
              </p>
              <p className="text-k-sub text-sm leading-relaxed">
                Vendors will scan this QR to charge your balance at the event.
                Keep it ready on your phone.
              </p>
              <div className="mt-6 font-mono text-xs text-k-muted break-all">
                {walletToken.slice(0, 16)}...
              </div>
            </div>

            <button
              onClick={() => setStep('enter_amount')}
              className="k-btn-primary w-full"
            >
              Load Balance →
            </button>
          </div>
        )}

        {step === 'enter_amount' && (
          <div className="space-y-6">
            <div>
              <label className="k-label">Amount (ZAR)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-k-muted font-mono text-sm">R</span>
                <input
                  type="number"
                  className="k-input pl-8 text-2xl font-mono"
                  placeholder="0.00"
                  min={10}
                  max={10000}
                  step={10}
                  value={amount}
                  onChange={e => { setAmount(e.target.value); setError('') }}
                  autoFocus
                />
              </div>
              {error && <p className="mt-1.5 text-k-red font-mono text-xs">{error}</p>}
            </div>

            {/* Quick preset amounts */}
            <div className="grid grid-cols-4 gap-2">
              {PRESETS.map(p => (
                <button
                  key={p}
                  onClick={() => setAmount(String(p))}
                  className={`py-2 rounded font-mono text-sm border transition-colors ${
                    amount === String(p)
                      ? 'border-k-accent text-k-accent bg-k-accent/10'
                      : 'border-k-border text-k-muted hover:border-k-border2'
                  }`}
                >
                  R{p}
                </button>
              ))}
            </div>

            <button
              onClick={initiateTopup}
              className="k-btn-primary w-full"
            >
              Pay with Card →
            </button>

            <button onClick={() => setStep('show_qr')} className="k-btn-ghost w-full">
              Cancel
            </button>
          </div>
        )}

        {step === 'redirecting' && (
          <div className="text-center py-12">
            <div className="font-mono text-xs tracking-widest text-k-muted uppercase animate-pulse">
              Opening secure payment...
            </div>
          </div>
        )}

        {step === 'confirming' && (
          <div className="text-center py-12">
            <div className="font-mono text-xs tracking-widest text-k-muted uppercase animate-pulse">
              Confirming payment...
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="k-card p-8 text-center">
            <div className="font-display text-5xl tracking-widest text-k-green mb-2">
              LOADED
            </div>
            {balance !== null && (
              <div className="mt-4">
                <div className="k-label">Current Balance</div>
                <div className="text-k-text text-3xl font-mono font-medium">
                  R {balance.toFixed(2)}
                </div>
              </div>
            )}
            <p className="text-k-sub font-mono text-xs mt-6 leading-relaxed">
              Your Kultura Balance is ready.<br />
              Vendors will scan your wallet QR at the event.
            </p>
          </div>
        )}

      </div>
    </main>
  )
}
