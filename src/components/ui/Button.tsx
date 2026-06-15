import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from './MaterialSymbol'

type Variant = 'primary' | 'secondary' | 'ghost'

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: string
  iconFilled?: boolean
  fullWidth?: boolean
  loading?: boolean
}

const base =
  'inline-flex items-center justify-center gap-sm font-label-md text-label-md font-bold rounded-lg ' +
  'h-touch-target px-md transition-transform active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none'

const variants: Record<Variant, string> = {
  primary: 'bg-primary-container text-on-primary shadow-sm',
  secondary: 'bg-surface-container-lowest border border-outline-variant text-on-surface',
  ghost: 'text-primary',
}

export function Button({
  variant = 'primary',
  icon,
  iconFilled,
  fullWidth,
  loading,
  className,
  children,
  disabled,
  ...rest
}: Props) {
  return (
    <button
      className={clsx(base, variants[variant], fullWidth && 'w-full', className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon && <MaterialSymbol name={icon} filled={iconFilled} size={20} />
      )}
      {children}
    </button>
  )
}
