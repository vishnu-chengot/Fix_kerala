import { clsx } from '@/lib/clsx'

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'section' | 'article'
  padded?: boolean
}

/** Standard surface card: white container, 1px outline, no shadow (per design system). */
export function Card({ as: Tag = 'div', padded = true, className, children, ...rest }: Props) {
  return (
    <Tag
      className={clsx(
        'bg-surface-container-lowest border border-outline-variant rounded-xl',
        padded && 'p-md',
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  )
}
