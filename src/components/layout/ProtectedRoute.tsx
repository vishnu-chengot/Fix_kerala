import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { PageLoader } from '@/components/ui/Spinner'
import { can, type Permission } from '@/lib/permissions'
import type { Role } from '@/types/database'

/** Where a role lands by default ("/" and unauthorized redirects). */
export function homePath(role: Role | null | undefined): string {
  return role === 'super_admin' ? '/admin/companies' : '/dashboard'
}

export function ProtectedRoute({
  children,
  perm,
}: {
  children: React.ReactNode
  /** Permission required for this route. Omit for any signed-in user. */
  perm?: Permission
}) {
  const { session, loading, role, profile } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader />
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />

  // Force a password reset for edge-function-provisioned staff on first login.
  if (profile?.must_change_password && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }

  if (perm && !can(role, perm)) {
    return <Navigate to={homePath(role)} replace />
  }
  return <>{children}</>
}
