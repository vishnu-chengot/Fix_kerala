import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useJobs, ACTIVE_STATUSES } from '@/hooks/useJobs'
import { useDashboardStats } from '@/hooks/useDashboardStats'
import { useAuth } from '@/hooks/useAuth'
import { useCountUp } from '@/hooks/useCountUp'
import { can } from '@/lib/permissions'
import { STATUS_META, deviceIcon } from '@/types/domain'
import type { JobStatus } from '@/types/database'
import { clsx } from '@/lib/clsx'

type MetricKey = 'total' | 'inProgress' | 'awaitingParts' | 'readyForPickup'

const METRICS: {
  key: MetricKey
  icon: string
  /** Tailwind classes for the icon chip (background + icon color). */
  chip: string
  label: string
  /** When true, this metric becomes a filled call-to-action once its count > 0. */
  actionable?: boolean
  statuses: JobStatus[]
}[] = [
  { key: 'total', icon: 'assignment', chip: 'bg-primary-container/20 text-primary', label: 'Active Repairs', statuses: ACTIVE_STATUSES },
  { key: 'inProgress', icon: 'build', chip: 'bg-secondary-container/50 text-on-secondary-container', label: 'In Progress', statuses: ['intake', 'diagnosis', 'awaiting_approval', 'in_repair'] },
  { key: 'awaitingParts', icon: 'inventory_2', chip: 'bg-tertiary-container/50 text-on-tertiary-container', label: 'Awaiting Parts', statuses: ['parts_ordered', 'delayed'] },
  { key: 'readyForPickup', icon: 'check_circle', chip: 'bg-emerald-500/15 text-emerald-600', label: 'Ready for Pickup', actionable: true, statuses: ['ready_for_pickup', 'awaiting_payment'] },
]

export function Dashboard() {
  const { profile, user, role } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [searching, setSearching] = useState(false)
  const [activeMetric, setActiveMetric] = useState<MetricKey | null>(null)

  const stats = useDashboardStats()
  const activeStatuses = useMemo(
    () => METRICS.find((m) => m.key === activeMetric)?.statuses ?? ACTIVE_STATUSES,
    [activeMetric],
  )
  const jobs = useJobs({ statuses: activeStatuses, search })

  const greetingName = useMemo(() => {
    const name = profile?.full_name || user?.email?.split('@')[0] || 'there'
    return name.split(' ')[0]
  }, [profile, user])

  const activeMeta = METRICS.find((m) => m.key === activeMetric)

  return (
    <AppShell hasTopBar>
      <TopAppBar
        brand
        actions={
          <button
            aria-label="Search"
            onClick={() => setSearching((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-primary active:scale-95"
          >
            <MaterialSymbol name={searching ? 'close' : 'search'} />
          </button>
        }
      />

      {/* Header */}
      <section className="mb-lg">
        <p className="font-label-md text-on-surface-variant">Good day, {greetingName}</p>
        <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">Dashboard</h2>
      </section>

      {/* Search */}
      {searching && (
        <div className="relative mb-lg">
          <span className="pointer-events-none absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant">
            <MaterialSymbol name="search" />
          </span>
          <input
            autoFocus
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by job #, device, or customer"
            className="form-input min-h-[48px] w-full rounded-full border border-surface-variant bg-surface-container-lowest pl-[48px] pr-md font-body-md text-body-md focus:border-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container"
          />
        </div>
      )}

      {/* Metrics — tap to filter the list below */}
      <section className="mb-lg grid grid-cols-2 gap-gutter">
        {METRICS.map((m) => {
          const value = stats.data?.[m.key] ?? 0
          return (
            <Metric
              key={m.key}
              icon={m.icon}
              chip={m.chip}
              value={value}
              label={m.label}
              // Only the ready-for-pickup card fills in — and only when there's
              // actually something to act on. No more permanently-orange tile.
              highlight={!!m.actionable && value > 0}
              selected={activeMetric === m.key}
              onClick={() => setActiveMetric((cur) => (cur === m.key ? null : m.key))}
            />
          )
        })}
      </section>

      {/* Quick actions */}
      <section className="no-scrollbar -mx-container-margin mb-lg flex gap-sm overflow-x-auto px-container-margin">
        <QuickAction icon="add_circle" label="New Repair" onClick={() => navigate('/intake')} />
        <QuickAction icon="qr_code_scanner" label="Scan QR" onClick={() => navigate('/intake/scan')} />
        <QuickAction icon="inventory_2" label="Inventory" onClick={() => navigate('/inventory')} />
        {can(role, 'manageStaff') && <QuickAction icon="group" label="Team" onClick={() => navigate('/team')} />}
        {can(role, 'manageCompanySettings') && <QuickAction icon="settings" label="Settings" onClick={() => navigate('/settings')} />}
        <QuickAction icon="history" label="History" onClick={() => navigate('/history')} />
      </section>

      {/* Recent repairs */}
      <section className="mb-lg">
        <div className="mb-md flex items-center justify-between">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">
            {search ? 'Search Results' : activeMeta ? activeMeta.label : 'Recent Repairs'}
          </h3>
          {activeMetric && (
            <button onClick={() => setActiveMetric(null)} className="flex items-center gap-xs font-label-sm text-label-sm font-bold text-primary active:opacity-70">
              <MaterialSymbol name="close" size={16} /> Clear filter
            </button>
          )}
        </div>

        {jobs.isLoading || stats.isLoading ? (
          <PageLoader />
        ) : jobs.isError ? (
          <ErrorState message="Couldn't load repairs." />
        ) : jobs.data && jobs.data.length > 0 ? (
          <div className="space-y-sm">
            {jobs.data.map((job, i) => {
              const meta = STATUS_META[job.status]
              return (
                <div
                  key={job.id}
                  onClick={() => navigate(`/jobs/${job.id}`)}
                  style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}
                  className="group flex animate-rise-in cursor-pointer items-center gap-md rounded-xl border border-outline-variant bg-surface-container-lowest p-md transition-colors active:bg-surface-container-low"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
                    <MaterialSymbol name={deviceIcon(job.device?.device_type)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between gap-sm">
                      <span className="font-label-sm text-label-sm text-on-surface-variant">#{job.job_number}</span>
                      <span className={clsx('rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider', meta.chip)}>
                        {meta.label}
                      </span>
                    </div>
                    <h4 className="truncate font-label-md text-label-md font-bold text-on-surface">
                      {job.device?.model ?? 'Device'}
                    </h4>
                    <p className="truncate font-body-md text-body-md text-on-surface-variant">
                      {job.customer?.full_name ?? 'Walk-in'}
                      {job.assignee && (
                        <span className="ml-xs inline-flex items-center gap-0.5 text-on-surface-variant">
                          • <MaterialSymbol name="engineering" size={14} /> {job.assignee.full_name.split(' ')[0]}
                        </span>
                      )}
                    </p>
                  </div>
                  <MaterialSymbol
                    name="chevron_right"
                    className="text-on-surface-variant transition-transform group-active:translate-x-1"
                  />
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState search={search} onNew={() => navigate('/intake')} />
        )}
      </section>
    </AppShell>
  )
}

function Metric({
  icon,
  chip,
  value,
  label,
  highlight,
  selected,
  onClick,
}: {
  icon: string
  chip: string
  value: number
  label: string
  highlight?: boolean
  selected?: boolean
  onClick?: () => void
}) {
  const shown = useCountUp(value)
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={clsx(
        'flex flex-col gap-md rounded-2xl p-md text-left transition-all active:scale-[0.98]',
        highlight
          ? 'bg-primary-container text-on-primary-container shadow-sm'
          : 'border border-outline-variant bg-surface-container-lowest',
        selected && 'ring-2 ring-primary-container ring-offset-2 ring-offset-background',
      )}
    >
      <span
        className={clsx(
          'flex h-10 w-10 items-center justify-center rounded-xl',
          highlight ? 'bg-on-primary-container/15 text-on-primary-container' : chip,
        )}
      >
        <MaterialSymbol name={icon} size={22} filled={highlight} />
      </span>
      <div>
        <div
          className={clsx('font-display-lg text-display-lg leading-none', highlight ? '' : 'text-on-surface')}
          style={highlight ? { color: 'inherit' } : undefined}
        >
          {shown}
        </div>
        <div className={clsx('mt-1 font-label-sm text-label-sm', highlight ? 'opacity-80' : 'text-on-surface-variant')}>
          {label}
        </div>
      </div>
    </button>
  )
}

function QuickAction({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-shrink-0 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-3 transition-all active:scale-95"
    >
      <MaterialSymbol name={icon} className="text-primary" />
      <span className="whitespace-nowrap font-label-md text-label-md">{label}</span>
    </button>
  )
}

function EmptyState({ search, onNew }: { search: string; onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-sm rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-md py-xl text-center">
      <MaterialSymbol name={search ? 'search_off' : 'build_circle'} className="text-on-surface-variant" size={48} />
      <h4 className="font-headline-sm text-headline-sm text-on-surface">
        {search ? 'No matching repairs' : 'No repairs here'}
      </h4>
      <p className="max-w-xs font-body-md text-body-md text-on-surface-variant">
        {search ? 'Try a different job number, device, or customer name.' : 'Create your first repair intake to get started.'}
      </p>
      {!search && (
        <Link
          to="/intake"
          onClick={onNew}
          className="mt-sm inline-flex h-touch-target items-center gap-sm rounded-lg bg-primary-container px-lg font-label-md font-bold text-on-primary"
        >
          <MaterialSymbol name="add" size={20} />
          New Repair
        </Link>
      )}
    </div>
  )
}
