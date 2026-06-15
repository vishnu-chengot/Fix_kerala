import { clsx } from '@/lib/clsx'

interface Props {
  children: React.ReactNode
  className?: string
  dot?: string
}

/** Pill-shaped status chip. */
export function Chip({ children, className, dot }: Props) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-xs px-3 py-1 rounded-full font-label-sm text-label-sm uppercase tracking-wider',
        className,
      )}
    >
      {dot && <span className={clsx('w-2 h-2 rounded-full', dot)} />}
      {children}
    </span>
  )
}
