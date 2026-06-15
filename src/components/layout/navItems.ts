export interface NavItem {
  to: string
  label: string
  icon: string
  /** Highlighted center action in the bottom bar. */
  primary?: boolean
  /** Extra path prefixes that should also mark this item active. */
  match?: string[]
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Home', icon: 'home', match: ['/jobs'] },
  { to: '/inventory', label: 'Inventory', icon: 'inventory_2' },
  { to: '/intake', label: 'New', icon: 'add', primary: true },
  { to: '/history', label: 'History', icon: 'history' },
  { to: '/reviews', label: 'Reviews', icon: 'reviews' },
]

export function isActive(item: NavItem, pathname: string): boolean {
  if (pathname === item.to) return true
  if (pathname.startsWith(item.to + '/')) return true
  return (item.match ?? []).some((m) => pathname === m || pathname.startsWith(m + '/'))
}
