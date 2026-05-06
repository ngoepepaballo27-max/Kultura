import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase-server'
import { isValidToken } from '@/lib/tokens'

interface Props {
  params: Promise<{ token: string }>
}

export const dynamic = 'force-dynamic'

export default async function WalletQRPage({ params }: Props) {
  const { token } = await params

  if (!isValidToken(token)) return notFound()

  const db = createServiceClient()
  const { data: wallet } = await db
    .from('wallets')
    .select('id, is_active, applications(full_name), events(name)')
    .eq('token', token)
    .eq('is_active', true)
    .single()

  if (!wallet) return notFound()

  // SECURITY: We do NOT show the balance here.
  // Balance is only returned to the authenticated vendor AFTER a successful charge.
  // QR loads via <img src="/api/wallets/qr/TOKEN"> — page renders instantly.
  const qrSrc = `/api/wallets/qr/${token}`
  const app = wallet.applications as { full_name: string } | null

  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-xs text-center">
        <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-2">
          Kultura Balance
        </div>
        <div className="font-display text-3xl tracking-widest text-k-text mb-6">
          WALLET QR
        </div>

        <div className="k-card p-6">
          <div className="h-1 bg-k-accent mb-6 -mx-6 -mt-6 rounded-t-lg" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrSrc}
            alt="Wallet QR Code"
            width={220}
            height={220}
            className="mx-auto rounded-lg bg-k-bg3"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="mt-4 font-mono text-xs text-k-muted">
            {app?.full_name ?? 'Guest'}
          </div>
        </div>

        <p className="text-k-muted font-mono text-xs mt-6 leading-relaxed">
          Show this to vendors to pay at the event.<br />
          Balance is not shown here for security.
        </p>
      </div>
    </main>
  )
}
