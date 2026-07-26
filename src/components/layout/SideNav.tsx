import { Link, useLocation } from 'react-router-dom'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { NAV_ITEMS, isActive } from './navItems'
import { InstallAppButton } from './InstallAppButton'
import { useAuth } from '@/hooks/useAuth'
import { can } from '@/lib/permissions'

export function SideNav() {
  const { pathname } = useLocation()
  const { user, role, company, signOut } = useAuth()
  const items = NAV_ITEMS.filter((item) => can(role, item.perm))

  return (
    <nav className="fixed left-0 top-0 z-40 hidden h-full w-[240px] flex-col border-r border-outline-variant bg-surface px-md pt-xl md:flex">
      <div className="mb-xl flex items-center gap-sm px-sm">
        <MaterialSymbol name="build" className="text-primary-container" />
        <span className="truncate font-headline-md text-headline-md font-bold text-primary">
          {company?.name ?? 'RepairFlow'}
        </span>
      </div>

      <div className="flex flex-col gap-sm">
        {items.map((item) => {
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
        <InstallAppButton className="mb-md" />
        <p className="truncate px-sm font-label-sm text-label-sm text-on-surface-variant">{user?.email}</p>
        {role && (
          <p className="px-sm font-label-sm text-label-sm capitalize text-on-surface-variant/70">
            {role.replace('_', ' ')}
          </p>
        )}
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
