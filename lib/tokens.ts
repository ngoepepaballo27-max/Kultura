import { randomBytes } from 'crypto'

// 256-bit cryptographically random token, hex-encoded (64 chars).
// Contains NO identifiable information — no email, event ID, or status.
// Collision probability: 1 in 2^256 — negligible.
export function generateToken(): string {
  return randomBytes(32).toString('hex')
}

// Validate token format before any DB lookup.
// Prevents log injection, path traversal, and unnecessary queries.
export function isValidToken(token: string): boolean {
  return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)
}
