import { clsx } from '@/lib/clsx'

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={clsx(
        'inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary-container border-t-transparent',
        className,
      )}
    />
  )
}

export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner className="h-8 w-8" />
    </div>
  )
}

export function ErrorState({ message }: { message?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-sm px-md text-center">
      <span className="material-symbols-outlined text-error" style={{ fontSize: 40 }}>
        error
      </span>
      <p className="font-body-md text-body-md text-on-surface-variant">
        {message ?? 'Something went wrong. Please try again.'}
      </p>
    </div>
  )
}
