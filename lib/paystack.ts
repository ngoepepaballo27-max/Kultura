import crypto from 'crypto'

// Verify Paystack webhook signature using HMAC-SHA512.
// CRITICAL: Without this, anyone can POST a fake "payment succeeded" event
// and credit a wallet with free balance.
// Uses timing-safe comparison to prevent timing attacks.
export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null
): boolean {
  if (!signature) return false

  const expected = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY!)
    .update(rawBody)
    .digest('hex')

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(signature, 'hex')
    )
  } catch {
    return false
  }
}

// Initialize a Paystack payment. Returns authorization URL.
export async function initializePaystackPayment(params: {
  email: string
  amount_kobo: number // Amount in kobo (ZAR cents × 100)
  reference: string
  wallet_token: string
  callback_url: string
}) {
  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: params.email,
      amount: params.amount_kobo,
      reference: params.reference,
      callback_url: params.callback_url,
      metadata: {
        wallet_token: params.wallet_token,
      },
    }),
  })

  if (!res.ok) throw new Error(`Paystack init failed: ${res.status}`)
  const data = await res.json()
  return data.data as { authorization_url: string; access_code: string; reference: string }
}
