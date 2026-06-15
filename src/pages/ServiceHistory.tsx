import { Link } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useWarranties, useServiceHistory } from '@/hooks/useServiceHistory'
import {
  STATUS_META,
  WARRANTY_STATUS_META,
  deviceIcon,
  fullDate,
  currency,
} from '@/types/domain'
import type { Warranty } from '@/types/database'
import { clsx } from '@/lib/clsx'

const DAY_MS = 86_400_000
// Warranties are assumed to run ~one year; used to size the progress bar.
const WARRANTY_SPAN_DAYS = 365

function daysUntil(iso: string | null): number | null {
  if (!iso) return null
  return Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS)
}

export function ServiceHistory() {
  const warranties = useWarranties()
  const history = useServiceHistory()

  return (
    <AppShell hasTopBar>
      <TopAppBar title="Service History" showBack />

      {/* Header */}
      <section className="mb-lg mt-md">
        <h2 className="font-display-lg text-display-lg text-on-surface">My Repairs</h2>
        <p className="mt-sm font-body-md text-body-md text-on-surface-variant">
          Track your service history and manage warranties.
        </p>
      </section>

      {/* Active Warranties */}
      <section className="mb-xl">
        <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">Active Warranties</h3>

        {warranties.isLoading ? (
          <PageLoader />
        ) : warranties.isError ? (
          <ErrorState message="Couldn't load warranties." />
        ) : warranties.data && warranties.data.length > 0 ? (
          <div className="grid grid-cols-1 gap-md md:grid-cols-2 lg:grid-cols-3">
            {warranties.data.map((w) => (
              <WarrantyCard key={w.id} warranty={w} />
            ))}
          </div>
        ) : (
          <EmptyState icon="verified_user" title="No active warranties" message="Warranties from completed repairs will appear here." />
        )}
      </section>

      {/* Service History */}
      <section>
        <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">Service History</h3>

        {history.isLoading ? (
          <PageLoader />
        ) : history.isError ? (
          <ErrorState message="Couldn't load service history." />
        ) : history.data && history.data.length > 0 ? (
          <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
            {history.data.map((job) => {
              const meta = STATUS_META[job.status]
              return (
                <Link
                  key={job.id}
                  to={`/jobs/${job.id}`}
                  className="group flex items-center gap-md border-b border-outline-variant/50 p-md transition-colors last:border-0 active:bg-surface-container-low"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
                    <MaterialSymbol name={deviceIcon(job.device?.device_type)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-label-md text-label-md font-bold text-on-surface">
                      {job.device?.model ?? 'Device'}
                    </h4>
                    <p className="flex items-center gap-sm truncate font-body-md text-body-md text-on-surface-variant">
                      <span className="whitespace-nowrap">#{job.job_number}</span>
                      <span className="h-1 w-1 shrink-0 rounded-full bg-outline-variant" />
                      <span className="whitespace-nowrap">{fullDate(job.updated_at)}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className={clsx('rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', meta.chip)}>
                      {meta.label}
                    </span>
                    <div className="flex items-center gap-xs">
                      {job.total_cost > 0 && (
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {currency(job.total_cost)}
                        </span>
                      )}
                      <MaterialSymbol
                        name="chevron_right"
                        className="text-on-surface-variant transition-colors group-active:text-on-surface"
                      />
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <EmptyState icon="history" title="No service history yet" message="Completed repairs will show up here once jobs are finished." />
        )}
      </section>
    </AppShell>
  )
}

function WarrantyCard({ warranty }: { warranty: Warranty }) {
  const meta = WARRANTY_STATUS_META[warranty.status]
  const days = daysUntil(warranty.expires_on)
  const expired = warranty.status === 'expired' || (days !== null && days <= 0)
  const expiring = warranty.status === 'expiring'

  // Fuller bar as expiry approaches; full + error when expired.
  const fillPct = expired
    ? 100
    : days === null
      ? 0
      : Math.min(100, Math.max(4, Math.round(((WARRANTY_SPAN_DAYS - days) / WARRANTY_SPAN_DAYS) * 100)))

  const expiresLabel = expired
    ? 'Expired'
    : days === null
      ? 'No expiry set'
      : days === 1
        ? '1 day'
        : `${days} days`

  return (
    <div className="flex flex-col justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-md transition-transform active:scale-[0.98]">
      <div className="mb-lg flex items-start justify-between gap-sm">
        <div className="min-w-0">
          <span className="mb-xs block font-label-sm text-label-sm uppercase tracking-wider text-primary">
            {warranty.service_name}
          </span>
          <h4 className="truncate font-headline-sm text-headline-sm text-on-surface">
            {warranty.device_label ?? 'Device'}
          </h4>
        </div>
        <span className={clsx('flex shrink-0 items-center gap-xs rounded-md px-sm py-xs font-label-sm text-label-sm', meta.chip)}>
          <MaterialSymbol name={expiring || expired ? 'warning' : 'shield'} filled={!expiring && !expired} size={16} />
          {meta.label}
        </span>
      </div>

      <div>
        <div className="flex items-end justify-between">
          <div>
            <p className="mb-xs font-label-md text-label-md text-on-surface-variant">
              {expired ? 'Coverage' : 'Expires in'}
            </p>
            <p className={clsx('font-headline-md text-headline-md', expiring || expired ? 'text-error' : 'text-on-surface')}>
              {expiresLabel}
            </p>
          </div>
        </div>
        <div className="mt-sm h-1 w-full overflow-hidden rounded-full bg-surface-container-high">
          <div
            className={clsx('h-full rounded-full', expired || expiring ? 'bg-error' : 'bg-primary-container')}
            style={{ width: `${fillPct}%` }}
          />
        </div>
      </div>
    </div>
  )
}

function EmptyState({ icon, title, message }: { icon: string; title: string; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-sm rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-md py-xl text-center">
      <MaterialSymbol name={icon} className="text-on-surface-variant" size={48} />
      <h4 className="font-headline-sm text-headline-sm text-on-surface">{title}</h4>
      <p className="max-w-xs font-body-md text-body-md text-on-surface-variant">{message}</p>
    </div>
  )
}
