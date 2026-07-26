import type { Role } from '@/types/database'

// Capabilities gated by role. One source of truth, reused by nav, routes and pages.
export type Permission =
  | 'viewDashboard'
  | 'manageJobs' // create intake, edit job work (services/parts/notes/assignment)
  | 'viewInventory' // see the inventory list + report defective stock
  | 'manageInventory' // add/edit parts, adjust stock
  | 'overridePrice' // owner-set final price
  | 'manageStaff' // create/edit company staff
  | 'manageCompanySettings' // edit company profile (name, currency, logo…)
  | 'replyFeedback' // reply to customer reviews
  | 'manageCompanies' // super-admin: onboard companies
  | 'manageUsers' // super-admin: view all users + change roles

const ALL_PERMISSIONS: Permission[] = [
  'viewDashboard',
  'manageJobs',
  'viewInventory',
  'manageInventory',
  'overridePrice',
  'manageStaff',
  'manageCompanySettings',
  'replyFeedback',
  'manageCompanies',
  'manageUsers',
]

const MATRIX: Record<Role, Permission[]> = {
  // Super_admin is the platform operator. RLS already grants them full access to
  // every tenant's data, so the UI mirrors that: they see all menus and options.
  super_admin: ALL_PERMISSIONS,
  owner: [
    'viewDashboard',
    'manageJobs',
    'viewInventory',
    'manageInventory',
    'overridePrice',
    'manageStaff',
    'manageCompanySettings',
    'replyFeedback',
  ],
  manager: [
    'viewDashboard',
    'manageJobs',
    'viewInventory',
    'manageInventory',
    'manageStaff',
    'manageCompanySettings',
    'replyFeedback',
  ],
  technician: ['viewDashboard', 'manageJobs', 'viewInventory'],
  front_desk: ['viewDashboard', 'manageJobs', 'viewInventory', 'replyFeedback'],
}

export function can(role: Role | null | undefined, perm: Permission): boolean {
  if (!role) return false
  return MATRIX[role]?.includes(perm) ?? false
}
