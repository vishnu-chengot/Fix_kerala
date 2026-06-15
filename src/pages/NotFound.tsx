import { Link } from 'react-router-dom'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

export function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-md bg-background px-md text-center">
      <MaterialSymbol name="search_off" className="text-on-surface-variant" size={56} />
      <h1 className="font-display-lg text-display-lg text-on-surface">Page not found</h1>
      <p className="font-body-md text-body-md text-on-surface-variant">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link
        to="/dashboard"
        className="mt-sm inline-flex h-touch-target items-center gap-sm rounded-lg bg-primary-container px-lg font-label-md font-bold text-on-primary"
      >
        <MaterialSymbol name="home" size={20} />
        Back to dashboard
      </Link>
    </div>
  )
}
