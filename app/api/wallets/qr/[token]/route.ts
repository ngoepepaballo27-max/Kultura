import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { isValidToken } from '@/lib/tokens'
import QRCode from 'qrcode'

export async function GET(
  _req: NextRequest,
  { params }: { params: { token: string } }
) {
  const { token } = await params

  if (!isValidToken(token)) {
    return new NextResponse('Not found', { status: 404 })
  }

  const db = createServiceClient()

  const { data: wallet } = await db
    .from('wallets')
    .select('id, is_active')
    .eq('token', token)
    .single()

  if (!wallet) {
    return new NextResponse('Not found', { status: 404 })
  }

  const base = process.env.NEXT_PUBLIC_BASE_URL!
  const url  = `${base}/wallet-qr/${token}`

  const buffer = await QRCode.toBuffer(url, {
    errorCorrectionLevel: 'H',
    width: 600,
    margin: 3,
    color: {
      dark:  wallet.is_active ? '#0a0a09' : '#3a3a37',
      light: '#f0eee8',
    },
  })

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=60',
    },
  })
}
