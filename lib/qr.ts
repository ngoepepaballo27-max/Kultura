import QRCode from 'qrcode'

// QR contains ONLY a URL with the token — no name, balance, or event ID.
// Scanning reveals nothing until the server validates the token.
export async function generateQRDataUri(
  token: string,
  type: 'ticket' | 'wallet'
): Promise<string> {
  const base = process.env.NEXT_PUBLIC_BASE_URL
  const url = type === 'ticket'
    ? `${base}/ticket/${token}`
    : `${base}/wallet-qr/${token}`

  return QRCode.toDataURL(url, {
    errorCorrectionLevel: 'H', // High — survives partial physical damage
    width: 600,
    margin: 3,
    color: {
      dark: '#0a0a09',
      light: '#f0eee8',
    },
  })
}
