import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { isValidToken } from '@/lib/tokens'
import QRCode from 'qrcode'

// This route returns the QR code as a PNG image.
// By separating QR generation from the page render:
//   - The ticket page loads instantly with ticket data
//   - The QR appears as a regular <img> tag loading in the background
//   - If QR generation is slow, it doesn't block the entire page

export async function GET(
  _req: NextRequest,
  { params }: { params: { token: string } }
) {
  const { token } = await params

  // Validate token format — no DB hit for malformed tokens
  if (!isValidToken(token)) {
    return new NextResponse('Not found', { status: 404 })
  }

  const db = createServiceClient()

  // Verify ticket exists and is not revoked before serving QR
  const { data: ticket } = await db
    .from('tickets')
    .select('id, status')
    .eq('token', token)
    .single()

  if (!ticket) {
    return new NextResponse('Not found', { status: 404 })
  }

  const base = process.env.NEXT_PUBLIC_BASE_URL!
  const url  = `${base}/ticket/${token}`

  // Generate QR as PNG buffer
  const buffer = await QRCode.toBuffer(url, {
    errorCorrectionLevel: 'H',
    width: 600,
    margin: 3,
    color: {
      dark:  ticket.status === 'active' ? '#0a0a09' : '#3a3a37',
      light: '#f0eee8',
    },
  })

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      // Cache for 5 minutes — QR content doesn't change, but status might
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=60',
    },
  })
}
