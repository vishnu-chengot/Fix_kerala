import { Link, useLocation } from 'react-router-dom'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { NAV_ITEMS, isActive } from './navItems'
import { InstallAppButton } from './InstallAppButton'
import { useAuth } from '@/hooks/useAuth'
import { can } from '@/lib/permissions'

/**
 * Full-screen-ish bottom sheet for mobile. Lists every nav item the user is
 * allowed to see (so Team / Settings / Companies / Users are reachable on a
 * phone), plus account info and a Sign out action — which the bottom bar alone
 * has no room for.
 */
export function MobileMenu({ onClose }: { onClose: () => void }) {
  const { pathname } = useLocation()
  const { user, role, company, signOut } = useAuth()
  const items = NAV_ITEMS.filter((item) => can(role, item.perm))

  return (
    <div className="fixed inset-0 z-[70] flex items-end bg-black/40 md:hidden" onClick={onClose}>
      <div
        className="max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl bg-surface pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Account header */}
        <div className="flex items-center gap-md border-b border-outline-variant p-lg">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container font-headline-sm font-bold text-on-secondary-container">
            {(user?.email ?? '?').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-label-md text-label-md font-bold text-on-surface">
              {company?.name ?? 'RepairFlow'}
            </p>
            <p className="truncate font-label-sm text-label-sm text-on-surface-variant">{user?.email}</p>
            {role && (
              <p className="font-label-sm text-label-sm capitalize text-on-surface-variant/70">
                {role.replace('_', ' ')}
              </p>
            )}
          </div>
          <button
            aria-label="Close menu"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant active:scale-95"
          >
            <MaterialSymbol name="close" />
          </button>
        </div>

        {/* All permitted destinations */}
        <nav className="grid grid-cols-1 gap-xs p-md">
          {items.map((item) => {
            const active = isActive(item, pathname)
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={clsx(
                  'flex items-center gap-md rounded-lg px-md py-sm transition-colors',
                  active
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'text-on-surface hover:bg-surface-container-low',
                )}
              >
                <MaterialSymbol name={item.icon} filled={active} />
                <span className={clsx('font-label-md text-label-md', active && 'font-bold')}>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Install + Sign out */}
        <div className="space-y-sm border-t border-outline-variant p-md">
          <InstallAppButton />
          <button
            onClick={() => { onClose(); void signOut() }}
            className="flex w-full items-center gap-md rounded-lg px-md py-sm text-error transition-colors active:bg-error-container/30"
          >
            <MaterialSymbol name="logout" />
            <span className="font-label-md text-label-md font-bold">Sign out</span>
          </button>
        </div>
      </div>
    </div>
  )
}