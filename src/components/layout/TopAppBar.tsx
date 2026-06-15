import { useNavigate } from 'react-router-dom'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

interface Props {
  title?: string
  showBack?: boolean
  /** Show the RepairFlow brand lockup instead of a plain title. */
  brand?: boolean
  actions?: React.ReactNode
  className?: string
}

export function TopAppBar({ title, showBack, brand, actions, className }: Props) {
  const navigate = useNavigate()
  return (
    <header
      className={clsx(
        'fixed top-0 z-50 flex h-[64px] w-full items-center justify-between border-b border-outline-variant bg-surface px-md md:left-[240px] md:w-[calc(100%-240px)]',
        className,
      )}
    >
      <div className="flex items-center gap-sm">
        {showBack && (
          <button
            aria-label="Back"
            onClick={() => navigate(-1)}
            className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-on-surface active:scale-95"
          >
            <MaterialSymbol name="arrow_back" />
          </button>
        )}
        {brand ? (
          <div className="flex items-center gap-sm">
            <MaterialSymbol name="build" className="text-primary-container" />
            <h1 className="font-headline-md text-headline-md font-bold text-primary">RepairFlow</h1>
          </div>
        ) : (
          <h1 className="font-headline-sm text-headline-sm font-bold text-on-surface">{title}</h1>
        )}
      </div>
      {actions && <div className="flex items-center gap-md text-on-surface-variant">{actions}</div>}
    </header>
  )
}
