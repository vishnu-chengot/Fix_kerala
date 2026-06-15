import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useActiveJobs } from '@/hooks/useJobs'
import { useDashboardStats } from '@/hooks/useDashboardStats'
import { useAuth } from '@/hooks/useAuth'
import { STATUS_META, deviceIcon } from '@/types/domain'
import { clsx } from '@/lib/clsx'

export function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [searching, setSearching] = useState(false)
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const stats = useDashboardStats()
  const jobs = useActiveJobs(search)

  const greetingName = useMemo(() => {
    const meta = (user?.user_metadata as { full_name?: string } | undefined)?.full_name
    return (meta || user?.email?.split('@')[0] || 'there').split(' ')[0]
  }, [user])

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar
        brand
        actions={
          <>
            <button
              aria-label="Search"
              onClick={() => setSearching((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-primary active:scale-95"
            >
              <MaterialSymbol name={searching ? 'close' : 'search'} />
            </button>
            <button
              aria-label="Select"
              onClick={() => { setSelectMode((v) => !v); setSelected(new Set()) }}
              className={clsx('flex h-10 w-10 items-center justify-center rounded-full active:scale-95', selectMode ? 'text-primary-container' : 'text-primary')}
            >
              <MaterialSymbol name="checklist" />
            </button>
          </>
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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by job #, device, or customer"
            className="form-input min-h-[48px] w-full rounded-full border border-surface-variant bg-surface-container-lowest pl-[48px] pr-md font-body-md text-body-md focus:border-primary-container focus:outline-none focus:ring-0"
          />
        </div>
      )}

      {/* Metrics */}
      <section className="mb-lg grid grid-cols-2 gap-gutter">
        <Metric icon="assignment" tint="text-primary" value={stats.data?.total ?? 0} label="Active Repairs" />
        <Metric icon="pending" tint="text-secondary" value={stats.data?.inProgress ?? 0} label="In Progress" />
        <Metric icon="inventory_2" tint="text-tertiary" value={stats.data?.awaitingParts ?? 0} label="Awaiting Parts" />
        <Metric icon="check_circle" tint="text-primary" value={stats.data?.readyForPickup ?? 0} label="Ready for Pickup" highlight />
      </section>

      {/* Quick actions */}
      <section className="no-scrollbar -mx-container-margin mb-lg flex gap-sm overflow-x-auto px-container-margin">
        <QuickAction icon="add_circle" label="New Repair" onClick={() => navigate('/intake')} />
        <QuickAction icon="qr_code_scanner" label="Scan QR" onClick={() => navigate('/intake/scan')} />
        <QuickAction icon="inventory_2" label="Inventory" onClick={() => navigate('/inventory')} />
        <QuickAction icon="history" label="History" onClick={() => navigate('/history')} />
      </section>

      {/* Recent repairs */}
      <section className="mb-lg">
        <div className="mb-md flex items-center justify-between">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">
            {search ? 'Search Results' : 'Recent Repairs'}
          </h3>
          {selectMode && selected.size > 0 && (
            <span className="font-label-md text-label-md text-primary-container">{selected.size} selected</span>
          )}
        </div>

        {jobs.isLoading || stats.isLoading ? (
          <PageLoader />
        ) : jobs.isError ? (
          <ErrorState message="Couldn't load repairs." />
        ) : jobs.data && jobs.data.length > 0 ? (
          <div className="space-y-sm">
            {jobs.data.map((job) => {
              const meta = STATUS_META[job.status]
              const isSel = selected.has(job.id)
              return (
                <div
                  key={job.id}
                  onClick={() => (selectMode ? toggleSelect(job.id) : navigate(`/jobs/${job.id}`))}
                  className={clsx(
                    'group flex cursor-pointer items-center gap-md rounded-xl border bg-surface-container-lowest p-md transition-colors active:bg-surface-container-low',
                    isSel ? 'border-primary-container ring-1 ring-primary-container' : 'border-outline-variant',
                  )}
                >
                  {selectMode && (
                    <MaterialSymbol
                      name={isSel ? 'check_box' : 'check_box_outline_blank'}
                      className={isSel ? 'text-primary-container' : 'text-on-surface-variant'}
                    />
                  )}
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
                    </p>
                  </div>
                  {!selectMode && (
                    <MaterialSymbol
                      name="chevron_right"
                      className="text-on-surface-variant transition-transform group-active:translate-x-1"
                    />
                  )}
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
  tint,
  value,
  label,
  highlight,
}: {
  icon: string
  tint: string
  value: number
  label: string
  highlight?: boolean
}) {
  return (
    <div
      className={clsx(
        'flex flex-col justify-between rounded-xl p-md',
        highlight
          ? 'bg-primary-container text-on-primary-container'
          : 'border border-outline-variant bg-surface-container-lowest',
      )}
    >
      <MaterialSymbol name={icon} className={clsx('mb-2', highlight ? '' : tint)} />
      <div>
        <div className="font-display-lg text-display-lg text-on-surface" style={highlight ? { color: 'inherit' } : undefined}>
          {value}
        </div>
        <div className={clsx('font-label-sm text-label-sm', highlight ? 'opacity-80' : 'text-on-surface-variant')}>
          {label}
        </div>
      </div>
    </div>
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
        {search ? 'No matching repairs' : 'No repairs yet'}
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
