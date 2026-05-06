'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

interface Props {
  onScan: (value: string) => void
  active: boolean
}

export default function QRScanner({ onScan, active }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const scannerRef   = useRef<{ stop: () => Promise<void> } | null>(null)
  const [cameraError, setCameraError] = useState('')

  const startScanner = useCallback(async () => {
    if (!active || !containerRef.current) return

    try {
      const { Html5Qrcode } = await import('html5-qrcode')
      const scanner = new Html5Qrcode('qr-reader-element')
      scannerRef.current = scanner

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 260, height: 260 },
          aspectRatio: 1.0,
        },
        (decodedText: string) => {
          // Extract token from URL if it's a full URL
          let token = decodedText.trim()
          const urlMatch = token.match(/\/ticket\/([a-f0-9]{64})/)
          if (urlMatch) token = urlMatch[1]

          onScan(token)
        },
        undefined // Silent on failed decode attempts
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (msg.toLowerCase().includes('permission')) {
        setCameraError('Camera permission denied. Please allow camera access and try again.')
      } else if (msg.toLowerCase().includes('notfound')) {
        setCameraError('No camera found on this device.')
      } else {
        setCameraError('Failed to start camera. Please refresh and try again.')
      }
    }
  }, [active, onScan])

  useEffect(() => {
    if (active) {
      startScanner()
    } else {
      scannerRef.current?.stop().catch(() => null)
      scannerRef.current = null
    }

    return () => {
      scannerRef.current?.stop().catch(() => null)
    }
  }, [active, startScanner])

  if (cameraError) {
    return (
      <div className="w-full max-w-xs mx-auto bg-red-950/30 border border-k-red/30 rounded-lg p-6 text-center">
        <p className="text-k-red font-mono text-xs leading-relaxed">{cameraError}</p>
        <button
          onClick={() => { setCameraError(''); startScanner() }}
          className="mt-4 k-btn-ghost text-xs py-2 px-4"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="w-full max-w-xs mx-auto">
      <div
        id="qr-reader-element"
        className="rounded-xl overflow-hidden border border-k-border"
        style={{ width: '100%', minHeight: '300px' }}
      />
      <p className="text-center text-k-muted font-mono text-xs mt-3 tracking-wider uppercase">
        Aim at QR code
      </p>
    </div>
  )
}
