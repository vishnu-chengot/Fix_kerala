import { Link, useLocation } from 'react-router-dom'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { NAV_ITEMS, isActive } from './navItems'
import { useAuth } from '@/hooks/useAuth'

export function SideNav() {
  const { pathname } = useLocation()
  const { user, signOut } = useAuth()

  return (
    <nav className="fixed left-0 top-0 z-40 hidden h-full w-[240px] flex-col border-r border-outline-variant bg-surface px-md pt-xl md:flex">
      <div className="mb-xl flex items-center gap-sm px-sm">
        <MaterialSymbol name="build" className="text-primary-container" />
        <span className="font-headline-md text-headline-md font-bold text-primary">RepairFlow</span>
      </div>

      <div className="flex flex-col gap-sm">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item, pathname)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={clsx(
                'flex items-center gap-md rounded-lg px-md py-sm transition-colors',
                active
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-low',
              )}
            >
              <MaterialSymbol name={item.icon} filled={active} />
              <span className={clsx('font-label-md text-label-md', active && 'font-bold')}>{item.label}</span>
            </Link>
          )
        })}
      </div>

      <div className="mt-auto mb-lg border-t border-outline-variant pt-md">
        <p className="truncate px-sm font-label-sm text-label-sm text-on-surface-variant">{user?.email}</p>
        <button
          onClick={() => void signOut()}
          className="mt-sm flex w-full items-center gap-md rounded-lg px-md py-sm text-on-surface-variant transition-colors hover:bg-surface-container-low"
        >
          <MaterialSymbol name="logout" />
          <span className="font-label-md text-label-md">Sign out</span>
        </button>
      </div>
    </nav>
  )
}
