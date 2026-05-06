'use client'

import { useState, useCallback, useRef } from 'react'
import dynamic from 'next/dynamic'

const QRScanner = dynamic(() => import('@/components/gate/QRScanner'), { ssr: false })

const EVENT_ID = process.env.NEXT_PUBLIC_EVENT_ID!

type POSStep = 'enter_amount' | 'scan_wallet' | 'charging' | 'success' | 'error'

interface ChargeResult {
  success: boolean
  error?: string
  message?: string
  available?: number
  new_balance?: number
  amount_charged?: number
  transaction_id?: string
}

const NUM_KEYS = ['1','2','3','4','5','6','7','8','9','.','0','⌫']

export default function VendorPOSPage() {
  const [step, setStep]         = useState<POSStep>('enter_amount')
  const [display, setDisplay]   = useState('0')
  const [result, setResult]     = useState<ChargeResult | null>(null)
  const [description, setDescription] = useState('')
  const cooldownRef = useRef(false)

  // ── Numpad logic ────────────────────────────────────────────────
  function pressKey(key: string) {
    setDisplay(prev => {
      if (key === '⌫') {
        const next = prev.slice(0, -1)
        return next === '' || next === '-' ? '0' : next
      }
      if (key === '.') {
        if (prev.includes('.')) return prev
        return prev + '.'
      }
      // Max 5 digits before decimal, 2 after
      const [int, dec] = prev.split('.')
      if (dec !== undefined && dec.length >= 2) return prev
      if (dec === undefined && int.length >= 5) return prev

      if (prev === '0' && key !== '.') return key
      return prev + key
    })
  }

  const displayAmount = parseFloat(display) || 0
  const isValidAmount = displayAmount >= 1 && displayAmount <= 50000

  // ── Wallet scan ────────────────────────────────────────────────
  const handleWalletScan = useCallback(async (rawToken: string) => {
    if (cooldownRef.current) return
    cooldownRef.current = true

    // Extract wallet token from URL if needed
    let token = rawToken.trim()
    const urlMatch = token.match(/\/wallet-qr\/([a-f0-9]{64})/)
    if (urlMatch) token = urlMatch[1]

    setStep('charging')

    try {
      const res = await fetch('/api/wallets/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet_token: token,
          amount: displayAmount,
          event_id: EVENT_ID,
          description: description.trim() || undefined,
        }),
        credentials: 'include',
      })

      const data: ChargeResult = await res.json()
      setResult(data)
      setStep(data.success ? 'success' : 'error')

      if ('vibrate' in navigator) {
        navigator.vibrate(data.success ? [100, 50, 100] : [300])
      }
    } catch {
      setResult({ success: false, message: 'Network error — please try again' })
      setStep('error')
    }
  }, [displayAmount, description])

  function reset() {
    setDisplay('0')
    setDescription('')
    setResult(null)
    setStep('enter_amount')
    cooldownRef.current = false
  }

  // ── STEP: Enter Amount ─────────────────────────────────────────
  if (step === 'enter_amount') return (
    <main className="min-h-dvh bg-k-bg flex flex-col">
      <div className="px-6 pt-8 pb-4 border-b border-k-border">
        <div className="font-display text-2xl tracking-widest text-k-text">KULTURA</div>
        <div className="font-mono text-xs tracking-widest text-k-muted uppercase">Vendor · Point of Sale</div>
      </div>

      <div className="flex-1 flex flex-col px-6 py-6">
        {/* Amount display */}
        <div className="flex-1 flex flex-col items-center justify-center mb-4">
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-2">Amount</div>
          <div className={`font-mono text-7xl font-medium tracking-tight ${displayAmount > 0 ? 'text-k-text' : 'text-k-muted'}`}>
            R {display}
          </div>
          {!isValidAmount && displayAmount > 0 && (
            <p className="text-k-red font-mono text-xs mt-2">
              {displayAmount < 1 ? 'Min R1.00' : 'Max R50,000'}
            </p>
          )}
        </div>

        {/* Description (optional) */}
        <input
          type="text"
          className="k-input mb-4 text-sm"
          placeholder="Description (optional)"
          value={description}
          onChange={e => setDescription(e.target.value)}
          maxLength={100}
        />

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {NUM_KEYS.map(key => (
            <button
              key={key}
              onClick={() => pressKey(key)}
              className={`
                rounded-lg py-5 font-mono text-xl font-medium
                transition-all active:scale-95 select-none
                ${key === '⌫'
                  ? 'bg-k-bg3 text-k-sub border border-k-border hover:border-k-border2'
                  : 'bg-k-bg2 text-k-text border border-k-border hover:bg-k-bg3 hover:border-k-border2'
                }
              `}
            >
              {key}
            </button>
          ))}
        </div>

        <button
          onClick={() => setStep('scan_wallet')}
          disabled={!isValidAmount}
          className="k-btn-primary w-full text-base py-4"
        >
          SCAN WALLET →
        </button>
      </div>
    </main>
  )

  // ── STEP: Scan Wallet ──────────────────────────────────────────
  if (step === 'scan_wallet') return (
    <main className="min-h-dvh bg-k-bg flex flex-col">
      <div className="px-6 pt-8 pb-4 border-b border-k-border flex items-center justify-between">
        <div>
          <div className="font-display text-2xl tracking-widest text-k-text">KULTURA</div>
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase">Scan Guest Wallet</div>
        </div>
        <button onClick={() => setStep('enter_amount')} className="k-mono-badge border-k-border text-k-muted text-xs py-1 px-3">
          Back
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 gap-6">
        {/* Amount reminder */}
        <div className="k-card px-6 py-4 text-center">
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-1">Charging</div>
          <div className="font-mono text-3xl text-k-accent font-medium">R {display}</div>
          {description && <div className="font-mono text-xs text-k-muted mt-1">{description}</div>}
        </div>

        <QRScanner onScan={handleWalletScan} active={true} />
      </div>
    </main>
  )

  // ── STEP: Charging ─────────────────────────────────────────────
  if (step === 'charging') return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center">
      <div className="text-center">
        <div className="font-mono text-xs tracking-widest text-k-muted uppercase animate-pulse">
          Processing...
        </div>
      </div>
    </main>
  )

  // ── STEP: Success ──────────────────────────────────────────────
  if (step === 'success' && result) return (
    <main className="min-h-dvh bg-k-bg flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-xs text-center">
        <div className="k-card border-k-green/30 p-8">
          <div className="font-display text-7xl tracking-widest text-k-green leading-none mb-2">
            PAID
          </div>
          <div className="font-mono text-4xl text-k-text font-medium mt-4">
            R {result.amount_charged?.toFixed(2)}
          </div>
          {description && (
            <div className="font-mono text-xs text-k-muted mt-2">{description}</div>
          )}

          <div className="mt-6 pt-6 border-t border-k-border">
            <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-1">
              Remaining Balance
            </div>
            <div className="font-mono text-2xl text-k-sub">
              R {result.new_balance?.toFixed(2)}
            </div>
          </div>

          {result.transaction_id && (
            <div className="mt-4 font-mono text-xs text-k-muted break-all">
              TXN: {result.transaction_id.slice(0, 16)}...
            </div>
          )}
        </div>

        <button onClick={reset} className="k-btn-primary w-full mt-4">
          NEW TRANSACTION
        </button>
      </div>
    </main>
  )

  // ── STEP: Error ────────────────────────────────────────────────
  if (step === 'error' && result) return (
    <main className="min-h-dvh bg-k-bg flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-xs text-center">
        <div className="k-card border-k-red/30 p-8">
          <div className="font-display text-5xl tracking-widest text-k-red leading-none mb-4">
            DECLINED
          </div>
          <div className="text-k-sub font-mono text-sm leading-relaxed">
            {result.message ?? 'Transaction failed'}
          </div>
          {result.available !== undefined && (
            <div className="mt-4 pt-4 border-t border-k-border">
              <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-1">
                Available
              </div>
              <div className="font-mono text-xl text-k-sub">
                R {result.available.toFixed(2)}
              </div>
              <div className="font-mono text-xs text-k-muted mt-1">
                Requested: R {displayAmount.toFixed(2)}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-4">
          <button onClick={() => { setStep('scan_wallet'); cooldownRef.current = false }} className="k-btn-ghost flex-1">
            Try Again
          </button>
          <button onClick={reset} className="k-btn-primary flex-1">
            New Sale
          </button>
        </div>
      </div>
    </main>
  )

  return null
}
