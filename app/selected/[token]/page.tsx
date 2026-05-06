import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase-server'
import { isValidToken } from '@/lib/tokens'

interface Props {
  params: { token: string }
}

export const dynamic = 'force-dynamic'

// This page is linked from the acceptance email as a landing page.
// It reads the TICKET token and surfaces wallet + ticket links.
export default async function SelectedPage({ params }: Props) {
  const { token } = await params

  if (!isValidToken(token)) return notFound()

  const db = createServiceClient()

  const { data: ticket } = await db
    .from('tickets')
    .select('id, token, applications(full_name, email), events(name, event_date, venue), wallets:wallets(token)')
    .eq('token', token)
    .single()

  if (!ticket) return notFound()

  const app    = ticket.applications as { full_name: string; email: string } | null
  const event  = ticket.events as { name: string; event_date: string; venue: string } | null
  const walletArr = ticket.wallets as { token: string }[] | null
  const walletToken = Array.isArray(walletArr) ? walletArr[0]?.token : (walletArr as { token: string } | null)?.token

  const base = process.env.NEXT_PUBLIC_BASE_URL!

  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-12">
          <div className="font-mono text-xs tracking-widest text-k-accent uppercase mb-3">
            You&apos;re Selected
          </div>
          <h1 className="font-display text-6xl tracking-widest text-k-text leading-none mb-4">
            KULTURA
          </h1>
          <div className="w-12 h-px bg-k-accent" />
        </div>

        <div className="mb-8">
          <p className="text-k-text text-xl font-medium mb-2">{app?.full_name}</p>
          <p className="text-k-sub text-sm leading-relaxed">
            Your invitation is confirmed. Below are your access links.
            Keep this page bookmarked.
          </p>
        </div>

        {event && (
          <div className="k-card p-5 mb-6">
            <div className="k-label">Event Details</div>
            <div className="text-k-text font-medium">{event.name}</div>
            {event.event_date && (
              <div className="text-k-sub text-sm mt-1">
                {new Date(event.event_date).toLocaleDateString('en-ZA', {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                })}
              </div>
            )}
            {event.venue && (
              <div className="text-k-muted font-mono text-xs mt-1">{event.venue}</div>
            )}
          </div>
        )}

        <div className="space-y-3">
          <Link
            href={`${base}/ticket/${token}`}
            className="k-btn-primary w-full text-center block"
          >
            VIEW ENTRY TICKET →
          </Link>

          {walletToken && (
            <Link
              href={`${base}/topup/${walletToken}`}
              className="k-btn-ghost w-full text-center block"
            >
              LOAD KULTURA BALANCE →
            </Link>
          )}
        </div>

        <p className="text-k-muted font-mono text-xs mt-8 text-center leading-relaxed">
          Do not share your ticket link.<br />
          Your QR code is for your entry only.
        </p>
      </div>
    </main>
  )
}
