import { clsx } from 'clsx'

interface Props {
  status: 'active' | 'used' | 'revoked' | 'pending' | 'accepted' | 'rejected' | string
  className?: string
}

const VARIANTS: Record<string, string> = {
  active:   'border-emerald-700/60 text-emerald-400 bg-emerald-950/20',
  accepted: 'border-emerald-700/60 text-emerald-400 bg-emerald-950/20',
  pending:  'border-yellow-700/60 text-yellow-400 bg-yellow-950/20',
  used:     'border-yellow-700/60 text-yellow-400 bg-yellow-950/20',
  rejected: 'border-red-700/60 text-red-400 bg-red-950/20',
  revoked:  'border-red-700/60 text-red-400 bg-red-950/20',
}

export default function StatusBadge({ status, className }: Props) {
  return (
    <span className={clsx(
      'k-mono-badge text-xs py-0.5',
      VARIANTS[status] ?? 'border-k-border text-k-muted',
      className
    )}>
      {status}
    </span>
  )
}
