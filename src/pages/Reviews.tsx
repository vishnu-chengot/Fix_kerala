import { useMemo } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useReviews, reviewStats } from '@/hooks/useReviews'
import { relativeTime } from '@/types/domain'
import type { Review } from '@/types/database'
import { clsx } from '@/lib/clsx'

export function Reviews() {
  const reviews = useReviews()
  const stats = useMemo(() => reviewStats(reviews.data ?? []), [reviews.data])

  return (
    <AppShell hasTopBar>
      <TopAppBar title="Ratings & Reviews" />

      {reviews.isLoading ? (
        <PageLoader />
      ) : reviews.isError ? (
        <ErrorState message="Couldn't load reviews." />
      ) : (
        <>
          {/* Summary */}
          <section className="mb-lg mt-md rounded-xl border border-outline-variant bg-surface-container-lowest p-lg">
            <div className="flex items-center gap-lg">
              <div className="flex flex-col items-center text-center">
                <span className="font-display-lg text-display-lg leading-none text-on-surface">
                  {stats.average.toFixed(1)}
                </span>
                <Stars rating={Math.round(stats.average)} size={22} className="mt-sm" />
                <p className="mt-sm font-label-sm text-label-sm text-on-surface-variant">
                  {stats.count} {stats.count === 1 ? 'review' : 'reviews'}
                </p>
              </div>

              <div className="min-w-0 flex-1 space-y-sm">
                {stats.distribution.map((bucket, i) => {
                  const star = 5 - i
                  const pct = stats.count > 0 ? Math.round((bucket / stats.count) * 100) : 0
                  return (
                    <div key={star} className="flex items-center gap-sm">
                      <span className="w-3 shrink-0 font-label-sm text-label-sm text-on-surface-variant">{star}</span>
                      <MaterialSymbol name="star" filled size={14} className="shrink-0 text-primary-container" />
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                        <div className="h-full rounded-full bg-primary-container" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-6 shrink-0 text-right font-label-sm text-label-sm text-on-surface-variant">
                        {bucket}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>

          {/* Review list */}
          <section className="mb-lg">
            <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">Recent Feedback</h3>
            {reviews.data && reviews.data.length > 0 ? (
              <div className="space-y-sm">
                {reviews.data.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            ) : (
              <EmptyState />
            )}
          </section>
        </>
      )}
    </AppShell>
  )
}

function ReviewCard({ review }: { review: Review }) {
  const initials = useMemo(() => deriveInitials(review.customer_name), [review.customer_name])
  const subline = [review.service_label, relativeTime(review.created_at)].filter(Boolean).join(' • ')

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
      <div className="flex items-start justify-between gap-md">
        <div className="flex min-w-0 items-center gap-md">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label-md text-label-md font-bold text-on-secondary-container">
            {initials}
          </div>
          <div className="min-w-0">
            <h4 className="truncate font-label-md text-label-md font-bold text-on-surface">{review.customer_name}</h4>
            <p className="truncate font-label-sm text-label-sm text-on-surface-variant">{subline}</p>
          </div>
        </div>
        <Stars rating={review.rating} size={18} className="shrink-0" />
      </div>

      {review.comment && (
        <p className="mt-sm font-body-md text-body-md text-on-surface">{review.comment}</p>
      )}

      {review.reply && (
        <div className="mt-md rounded-lg border border-outline-variant bg-surface p-md ml-lg">
          <div className="mb-xs flex items-center gap-xs text-primary">
            <MaterialSymbol name="reply" size={16} />
            <h5 className="font-label-sm text-label-sm font-bold uppercase tracking-wider">Replied</h5>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant">{review.reply}</p>
        </div>
      )}
    </div>
  )
}

function Stars({ rating, size, className }: { rating: number; size: number; className?: string }) {
  return (
    <div className={clsx('flex', className)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= rating
        return (
          <MaterialSymbol
            key={n}
            name="star"
            filled={filled}
            size={size}
            className={filled ? 'text-primary-container' : 'text-outline-variant'}
          />
        )
      })}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-sm rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-md py-xl text-center">
      <MaterialSymbol name="reviews" className="text-on-surface-variant" size={48} />
      <h4 className="font-headline-sm text-headline-sm text-on-surface">No reviews yet</h4>
      <p className="max-w-xs font-body-md text-body-md text-on-surface-variant">
        Customer feedback from completed repairs will appear here.
      </p>
    </div>
  )
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
