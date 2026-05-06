import { clsx } from 'clsx'
import { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

const VARIANTS = {
  primary: 'k-btn-primary',
  ghost:   'k-btn-ghost',
  danger:  `py-3 px-6 rounded font-mono text-sm tracking-widest uppercase
            bg-red-950/40 border border-k-red/40 text-k-red
            hover:bg-red-950/60 active:scale-95 transition-all
            disabled:opacity-50 disabled:cursor-not-allowed`,
}

const SIZES = {
  sm: 'text-xs py-2 px-4',
  md: '',
  lg: 'text-base py-4 px-8',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: Props) {
  return (
    <button
      className={clsx(VARIANTS[variant], size !== 'md' && SIZES[size], className)}
      {...props}
    >
      {children}
    </button>
  )
}
