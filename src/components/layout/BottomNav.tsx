import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { NAV_ITEMS, isActive } from './navItems'
import { MobileMenu } from './MobileMenu'
import { useAuth } from '@/hooks/useAuth'
import { can } from '@/lib/permissions'

export function BottomNav() {
  const { pathname } = useLocation()
  const { role } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  // Bottom-bar items: the quick-access ones. Cap at 4 so the "More" button
  // (which opens a sheet with everything else + sign out) always has a slot.
  const barItems = NAV_ITEMS.filter((item) => !item.desktopOnly && can(role, item.perm)).slice(0, 4)

  return (
    <>
      <nav className="fixed bottom-0 z-50 flex h-[80px] w-full items-center justify-around border-t border-outline-variant bg-surface px-sm pb-safe md:hidden">
        {barItems.map((item) => {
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

        {/* More — opens the full menu (all destinations + account + sign out) */}
        <button
          onClick={() => setMenuOpen(true)}
          aria-label="More"
          className="flex w-1/5 flex-col items-center justify-center py-1 text-on-surface-variant transition-all active:scale-95"
        >
          <MaterialSymbol name="menu" className="mb-1" />
          <span className="font-label-sm text-[10px]">More</span>
        </button>
      </nav>

      {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
    </>
  )
}