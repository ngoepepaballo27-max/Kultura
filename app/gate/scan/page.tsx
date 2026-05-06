'use client'

import { useState, useCallback, useRef } from 'react'
import dynamic from 'next/dynamic'

// Dynamically import scanner to avoid SSR issues with camera APIs
const QRScanner = dynamic(() => import('@/components/gate/QRScanner'), { ssr: false })

const EVENT_ID = process.env.NEXT_PUBLIC_EVENT_ID!

type ScanResult = {
  result: 'valid' | 'already_used' | 'invalid_token' | 'wrong_event' | 'revoked'
  valid: boolean
  guest_name?: string
}

type PageState = 'idle' | 'scanning' | 'validating' | 'result'

const RESULT_MESSAGES: Record<ScanResult['result'], string> = {
  valid:         'ENTRY GRANTED',
  already_used:  'ALREADY SCANNED',
  invalid_token: 'INVALID TICKET',
  wrong_event:   'WRONG EVENT',
  revoked:       'TICKET REVOKED',
}

export default function GateScanPage() {
  const [pageState, setPageState]   = useState<PageState>('idle')
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const cooldownRef = useRef(false)
  const resetTimer  = useRef<ReturnType<typeof setTimeout>>()

  const handleScan = useCallback(async (token: string) => {
    if (cooldownRef.current || pageState !== 'scanning') return
    cooldownRef.current = true

    setPageState('validating')

    try {
      const res = await fetch('/api/tickets/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, event_id: EVENT_ID }),
        credentials: 'include',
      })

      const data: ScanResult = await res.json()
      setScanResult(data)
      setPageState('result')

      // Vibrate on result (works on Android Chrome)
      if ('vibrate' in navigator) {
        navigator.vibrate(data.valid ? [100, 50, 100] : [300])
      }

      // Auto-reset after 4 seconds
      resetTimer.current = setTimeout(() => {
        setScanResult(null)
        setPageState('scanning')
        cooldownRef.current = false
      }, 4000)

    } catch {
      setScanResult({ result: 'invalid_token', valid: false })
      setPageState('result')
      resetTimer.current = setTimeout(() => {
        setScanResult(null)
        setPageState('scanning')
        cooldownRef.current = false
      }, 3000)
    }
  }, [pageState])

  function startScanning() {
    setPageState('scanning')
    cooldownRef.current = false
  }

  function stopScanning() {
    clearTimeout(resetTimer.current)
    setPageState('idle')
    setScanResult(null)
    cooldownRef.current = false
  }

  const isValid   = scanResult?.valid === true
  const isScanning = pageState === 'scanning' || pageState === 'validating'

  return (
    <main className="min-h-dvh bg-k-bg flex flex-col">

      {/* Header */}
      <div className="px-6 pt-8 pb-4 border-b border-k-border flex items-center justify-between">
        <div>
          <div className="font-display text-2xl tracking-widest text-k-text">KULTURA</div>
          <div className="font-mono text-xs tracking-widest text-k-muted uppercase">Gate · Entry Scanner</div>
        </div>
        {isScanning && (
          <button onClick={stopScanning} className="k-mono-badge border-k-border text-k-muted text-xs py-1 px-3">
            Stop
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">

        {/* IDLE */}
        {pageState === 'idle' && (
          <div className="text-center w-full max-w-xs">
            <div className="mb-8">
              {/* Camera icon */}
              <svg className="mx-auto mb-4 text-k-muted" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
              <p className="text-k-sub font-mono text-sm">Ready to scan</p>
            </div>
            <button onClick={startScanning} className="k-btn-primary w-full text-lg py-4">
              START SCANNING
            </button>
          </div>
        )}

        {/* SCANNING */}
        {pageState === 'scanning' && (
          <div className="w-full max-w-xs">
            <QRScanner onScan={handleScan} active={true} />
          </div>
        )}

        {/* VALIDATING */}
        {pageState === 'validating' && (
          <div className="text-center">
            <div className="font-mono text-xs tracking-widest text-k-muted uppercase animate-pulse">
              Checking ticket...
            </div>
          </div>
        )}

        {/* RESULT — large, high-contrast, readable in sunlight */}
        {pageState === 'result' && scanResult && (
          <div className="w-full max-w-xs text-center animate-in fade-in duration-200">
            <div
              className={`rounded-2xl border-2 px-6 py-10 ${
                isValid
                  ? 'bg-emerald-950/60 border-k-green'
                  : 'bg-red-950/60 border-k-red'
              }`}
            >
              {/* Big icon */}
              <div className="text-8xl mb-4 leading-none select-none">
                {isValid ? '✓' : '✕'}
              </div>

              {/* Status word */}
              <div className={`font-display text-5xl tracking-widest leading-none mb-4 ${
                isValid ? 'text-k-green' : 'text-k-red'
              }`}>
                {isValid ? 'VALID' : 'DENIED'}
              </div>

              {/* Guest name */}
              {scanResult.guest_name && (
                <div className="text-k-text text-xl font-medium mb-2">
                  {scanResult.guest_name}
                </div>
              )}

              {/* Detail */}
              <div className={`font-mono text-xs tracking-widest uppercase ${
                isValid ? 'text-emerald-400' : 'text-red-400'
              }`}>
                {RESULT_MESSAGES[scanResult.result]}
              </div>
            </div>

            <button
              onClick={() => { setScanResult(null); setPageState('scanning'); cooldownRef.current = false; clearTimeout(resetTimer.current) }}
              className="mt-4 w-full k-btn-ghost py-3 text-xs"
            >
              Scan Next
            </button>
          </div>
        )}
      </div>

      {/* Scan count footer */}
      <div className="px-6 py-4 border-t border-k-border text-center">
        <span className="font-mono text-xs text-k-muted tracking-wider">
          Event: {process.env.NEXT_PUBLIC_EVENT_ID?.slice(0, 8)}...
        </span>
      </div>
    </main>
  )
}
