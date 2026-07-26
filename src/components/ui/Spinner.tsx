import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from './MaterialSymbol'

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

/** Branded loader: a pulsing wrench badge inside a spinning arc. */
export function BrandLoader({ size = 56 }: { size?: number }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className="relative inline-flex items-center justify-center"
      style={{ height: size, width: size }}
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-primary-container/20" />
      <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-primary-container/30 border-t-primary-container" />
      <span
        className="relative flex items-center justify-center rounded-full bg-primary-container text-on-primary shadow-md"
        style={{ height: size * 0.6, width: size * 0.6 }}
      >
        <MaterialSymbol name="build" filled size={Math.round(size * 0.32)} />
      </span>
    </span>
  )
}

export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <BrandLoader />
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
