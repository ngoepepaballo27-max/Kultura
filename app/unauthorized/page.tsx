import Link from 'next/link'

export default function UnauthorizedPage() {
  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6">
      <div className="text-center">
        <div className="font-display text-8xl tracking-widest text-k-red mb-4">403</div>
        <div className="font-mono text-xs tracking-widest text-k-muted uppercase mb-8">
          Access Denied
        </div>
        <Link href="/login" className="k-btn-ghost">
          Back to Login
        </Link>
      </div>
    </main>
  )
}
