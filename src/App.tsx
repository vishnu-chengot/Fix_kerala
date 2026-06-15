import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { Login } from '@/pages/Login'
import { Dashboard } from '@/pages/Dashboard'
import { Intake } from '@/pages/Intake'
import { IntakeScanning } from '@/pages/IntakeScanning'
import { IntakeSummary } from '@/pages/IntakeSummary'
import { JobDetails } from '@/pages/JobDetails'
import { Inventory } from '@/pages/Inventory'
import { ServiceHistory } from '@/pages/ServiceHistory'
import { Reviews } from '@/pages/Reviews'
import { CustomerTracking } from '@/pages/CustomerTracking'
import { NotFound } from '@/pages/NotFound'

function Protected({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute>{children}</ProtectedRoute>
}

export function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/track/:token" element={<CustomerTracking />} />

      {/* Authenticated app */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
      <Route path="/intake" element={<Protected><Intake /></Protected>} />
      <Route path="/intake/scan" element={<Protected><IntakeScanning /></Protected>} />
      <Route path="/intake/summary" element={<Protected><IntakeSummary /></Protected>} />
      <Route path="/jobs/:id" element={<Protected><JobDetails /></Protected>} />
      <Route path="/inventory" element={<Protected><Inventory /></Protected>} />
      <Route path="/history" element={<Protected><ServiceHistory /></Protected>} />
      <Route path="/reviews" element={<Protected><Reviews /></Protected>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
