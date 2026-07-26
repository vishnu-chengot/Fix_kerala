import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute, homePath } from '@/components/layout/ProtectedRoute'
import { useAuth } from '@/hooks/useAuth'
import { PageLoader } from '@/components/ui/Spinner'
import { Login } from '@/pages/Login'
import { ChangePassword } from '@/pages/ChangePassword'
import { Dashboard } from '@/pages/Dashboard'
import { Intake } from '@/pages/Intake'
import { IntakeScanning } from '@/pages/IntakeScanning'
import { JobDetails } from '@/pages/JobDetails'
import { Inventory } from '@/pages/Inventory'
import { ServiceHistory } from '@/pages/ServiceHistory'
import { Reviews } from '@/pages/Reviews'
import { Team } from '@/pages/Team'
import { CompanySettings } from '@/pages/CompanySettings'
import { Companies } from '@/pages/admin/Companies'
import { Users } from '@/pages/admin/Users'
import { CustomerTracking } from '@/pages/CustomerTracking'
import { NotFound } from '@/pages/NotFound'
import type { Permission } from '@/lib/permissions'

function Protected({ children, perm }: { children: React.ReactNode; perm?: Permission }) {
  return <ProtectedRoute perm={perm}>{children}</ProtectedRoute>
}

/** Sends each role to its default landing page. */
function RoleHome() {
  const { loading, session, role } = useAuth()
  if (loading) return <PageLoader />
  if (!session) return <Navigate to="/login" replace />
  return <Navigate to={homePath(role)} replace />
}

export function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/change-password" element={<Protected><ChangePassword /></Protected>} />
      <Route path="/track/:token" element={<CustomerTracking />} />

      {/* Authenticated app */}
      <Route path="/" element={<RoleHome />} />
      <Route path="/dashboard" element={<Protected perm="viewDashboard"><Dashboard /></Protected>} />
      <Route path="/intake" element={<Protected perm="manageJobs"><Intake /></Protected>} />
      <Route path="/intake/scan" element={<Protected perm="manageJobs"><IntakeScanning /></Protected>} />
      <Route path="/jobs/:id" element={<Protected perm="manageJobs"><JobDetails /></Protected>} />
      <Route path="/inventory" element={<Protected perm="viewInventory"><Inventory /></Protected>} />
      <Route path="/history" element={<Protected perm="viewDashboard"><ServiceHistory /></Protected>} />
      <Route path="/reviews" element={<Protected perm="viewDashboard"><Reviews /></Protected>} />
      <Route path="/team" element={<Protected perm="manageStaff"><Team /></Protected>} />
      <Route path="/settings" element={<Protected perm="manageCompanySettings"><CompanySettings /></Protected>} />

      {/* Super-admin */}
      <Route path="/admin/companies" element={<Protected perm="manageCompanies"><Companies /></Protected>} />
      <Route path="/admin/users" element={<Protected perm="manageUsers"><Users /></Protected>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
