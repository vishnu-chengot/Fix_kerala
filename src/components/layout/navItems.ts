import type { Permission } from '@/lib/permissions'

export interface NavItem {
  to: string
  label: string
  icon: string
  /** Permission required to see this item. */
  perm: Permission
  /** Highlighted center action in the bottom bar. */
  primary?: boolean
  /** Hidden from the mobile bottom bar (shown only in the desktop side nav). */
  desktopOnly?: boolean
  /** Extra path prefixes that should also mark this item active. */
  match?: string[]
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Home', icon: 'home', perm: 'viewDashboard', match: ['/jobs'] },
  { to: '/inventory', label: 'Inventory', icon: 'inventory_2', perm: 'viewInventory' },
  { to: '/intake', label: 'New', icon: 'add', perm: 'manageJobs', primary: true },
  { to: '/history', label: 'History', icon: 'history', perm: 'viewDashboard' },
  { to: '/reviews', label: 'Reviews', icon: 'reviews', perm: 'viewDashboard' },
  { to: '/team', label: 'Team', icon: 'group', perm: 'manageStaff', desktopOnly: true },
  { to: '/settings', label: 'Settings', icon: 'settings', perm: 'manageCompanySettings', desktopOnly: true },
  // Super-admin surfaces.
  { to: '/admin/companies', label: 'Companies', icon: 'apartment', perm: 'manageCompanies', desktopOnly: true },
  { to: '/admin/users', label: 'Users', icon: 'manage_accounts', perm: 'manageUsers', desktopOnly: true },
]

export function isActive(item: NavItem, pathname: string): boolean {
  if (pathname === item.to) return true
  if (pathname.startsWith(item.to + '/')) return true
  return (item.match ?? []).some((m) => pathname === m || pathname.startsWith(m + '/'))
}
