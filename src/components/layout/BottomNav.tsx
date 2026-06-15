import { Link, useLocation } from 'react-router-dom'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { NAV_ITEMS, isActive } from './navItems'

export function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav className="fixed bottom-0 z-50 flex h-[80px] w-full items-center justify-around border-t border-outline-variant bg-surface px-sm pb-safe md:hidden">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item, pathname)
        if (item.primary) {
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.label}
              className="flex w-1/5 flex-col items-center justify-center"
            >
              <span className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-lg transition-transform active:scale-95">
                <MaterialSymbol name={item.icon} size={28} />
              </span>
              <span className="mt-1 font-label-sm text-[10px] text-on-surface-variant">{item.label}</span>
            </Link>
          )
        }
        return (
          <Link
            key={item.to}
            to={item.to}
            className={clsx(
              'flex w-1/5 flex-col items-center justify-center py-1 transition-all active:scale-95',
              active ? 'text-primary-container' : 'text-on-surface-variant',
            )}
          >
            <MaterialSymbol name={item.icon} filled={active} className="mb-1" />
            <span className={clsx('font-label-sm text-[10px]', active && 'font-bold')}>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
