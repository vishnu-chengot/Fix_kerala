import { clsx } from '@/lib/clsx'

interface Props {
  name: string
  filled?: boolean
  className?: string
  /** Inline font-size in px; falls back to the surrounding text size if omitted. */
  size?: number
  style?: React.CSSProperties
}

/** Renders a Google Material Symbols (Outlined) glyph. */
export function MaterialSymbol({ name, filled, className, size, style }: Props) {
  return (
    <span
      aria-hidden
      className={clsx('material-symbols-outlined', filled && 'filled', className)}
      style={size ? { fontSize: size, ...style } : style}
    >
      {name}
    </span>
  )
}
