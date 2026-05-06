import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase-server'
import { isValidToken } from '@/lib/tokens'

interface Props {
  params: Promise<{ token: string }>
}

export const dynamic = 'force-dynamic'

export default async function TicketPage({ params }: Props) {
  const { token } = await params

  if (!isValidToken(token)) return notFound()

  const db = createServiceClient()

  const { data: ticket, error } = await db
    .from('tickets')
    .select(`
      id,
      status,
      used_at,
      created_at,
      applications ( full_name, email ),
      events ( name, event_date, venue )
    `)
    .eq('token', token)
    .single()

  if (error || !ticket) return notFound()

  const app   = ticket.applications as { full_name: string; email: string } | null
  const event = ticket.events as { name: string; event_date: string; venue: string } | null

  const eventDate = event?.event_date
    ? new Date(event.event_date).toLocaleDateString('en-ZA', {
        weekday: 'long',
        year:    'numeric',
        month:   'long',
        day:     'numeric',
      })
    : null

  const isActive  = ticket.status === 'active'
  const isUsed    = ticket.status === 'used'
  const isRevoked = ticket.status === 'revoked'

  // QR is served by /api/tickets/qr/[token] — it loads as a plain <img> after
  // the page renders, so the ticket page itself never blocks on QR generation.
  const qrSrc = `/api/tickets/qr/${token}`

  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">

        {/* Status banners */}
        {isUsed && (
          <div className="mb-5 bg-yellow-950/40 border border-yellow-700/40 rounded px-4 py-3 text-center">
            <span className="font-mono text-xs tracking-widest text-yellow-400 uppercase">
              Ticket Already Used
            </span>
          </div>
        )}
        {isRevoked && (
          <div className="mb-5 bg-red-950/40 border border-red-700/40 rounded px-4 py-3 text-center">
            <span className="font-mono text-xs tracking-widest text-red-400 uppercase">
              Ticket Revoked
            </span>
          </div>
        )}

        {/* Ticket card */}
        <div className="bg-k-bg2 border border-k-border rounded-lg overflow-hidden">

          <div className="h-1 bg-k-accent" />

          <div className="p-8">

            {/* Header */}
            <div className="mb-8">
              <div className="font-display text-4xl tracking-widest text-k-text leading-none">
                KULTURA
              </div>
              <div className="font-mono text-xs tracking-widest text-k-muted uppercase mt-1">
                Private Event — Admission
              </div>
            </div>

            {/* QR Code — loads independently via <img>, never blocks page render */}
            <div className={`flex justify-center mb-8 ${!isActive ? 'opacity-25' : ''}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrSrc}
                alt="Entry QR Code"
                width={240}
                height={240}
                className="rounded-xl bg-k-bg3"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            {isUsed && ticket.used_at && (
              <div className="mb-4 text-center">
                <span className="font-mono text-xs text-yellow-500">
                  Scanned at{' '}
                  {new Date(ticket.used_at).toLocaleTimeString('en-ZA', {
                    hour: '2-digit', minute: '2-digit',
                  })}
                </span>
              </div>
            )}

            {/* Perforated divider */}
            <div className="flex items-center gap-3 my-6">
              <div className="flex-1 border-t border-dashed border-k-border" />
              <div className="w-2 h-2 rounded-full bg-k-bg3 border border-k-border flex-shrink-0" />
              <div className="flex-1 border-t border-dashed border-k-border" />
            </div>

            {/* Guest details */}
            <div className="space-y-4">

              <div>
                <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-1">
                  Guest
                </div>
                <div className="text-k-text font-medium text-lg">
                  {app?.full_name ?? 'Guest'}
                </div>
              </div>

              {event?.name && (
                <div>
                  <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-1">
                    Event
                  </div>
                  <div className="text-k-text">{event.name}</div>
                </div>
              )}

              {(eventDate || event?.venue) && (
                <div className="grid grid-cols-2 gap-4">
                  {eventDate && (
                    <div>
                      <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-1">
                        Date
                      </div>
                      <div className="text-k-sub text-sm leading-snug">{eventDate}</div>
                    </div>
                  )}
                  {event?.venue && (
                    <div>
                      <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-1">
                        Venue
                      </div>
                      <div className="text-k-sub text-sm">{event.venue}</div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-1">
                  Ticket ID
                </div>
                <div className="text-k-muted font-mono text-xs">
                  {token.slice(0, 16)}···
                </div>
              </div>

            </div>
          </div>

          <div className={`h-1 ${isActive ? 'bg-k-accent' : 'bg-k-border'}`} />
        </div>

        <p className="text-center text-k-muted font-mono text-xs mt-6 leading-relaxed">
          {isActive
            ? <>Present this QR at the gate.<br />Do not share this ticket.</>
            : <>This ticket has been {ticket.status}.</>
          }
        </p>

      </div>
    </main>
  )
}
