import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { ProgressStepper } from '@/components/ui/ProgressStepper'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useJob } from '@/hooks/useJob'
import { useUpdateJobStatus } from '@/hooks/useJobMutations'
import {
  STATUS_META,
  PART_STATUS_META,
  deviceIcon,
  deviceLabel,
  currency,
  fullDate,
  pipelineIndex,
  PIPELINE,
} from '@/types/domain'
import type { JobStatus } from '@/types/database'
import { clsx } from '@/lib/clsx'

const NEXT_STATUS: Partial<Record<JobStatus, { to: JobStatus; label: string }>> = {
  intake: { to: 'diagnosis', label: 'Start Diagnosis' },
  diagnosis: { to: 'awaiting_approval', label: 'Send for Approval' },
  awaiting_approval: { to: 'parts_ordered', label: 'Approve & Order Parts' },
  parts_ordered: { to: 'in_repair', label: 'Begin Repair' },
  in_repair: { to: 'awaiting_payment', label: 'Complete Repair' },
  awaiting_payment: { to: 'ready_for_pickup', label: 'Collect Payment' },
  ready_for_pickup: { to: 'completed', label: 'Mark Picked Up' },
}

export function JobDetails() {
  const { id } = useParams()
  const { data: job, isLoading, isError } = useJob(id)
  const updateStatus = useUpdateJobStatus()
  const [copied, setCopied] = useState(false)

  const trackingUrl = useMemo(
    () => (job ? `${window.location.origin}/track/${job.public_token}` : ''),
    [job],
  )

  if (isLoading) return <Shell><PageLoader /></Shell>
  if (isError || !job) return <Shell><ErrorState message="Repair job not found." /></Shell>

  const meta = STATUS_META[job.status]
  const stalled = job.status === 'delayed'
  const next = NEXT_STATUS[job.status]
  const servicesTotal = job.services.reduce((s, x) => s + Number(x.price), 0)

  function advance() {
    if (!next || !job) return
    const idx = pipelineIndex(next.to)
    const progress = Math.round((idx / (PIPELINE.length - 1)) * 100)
    updateStatus.mutate({ id: job.id, status: next.to, progress })
  }

  async function copyLink() {
    await navigator.clipboard?.writeText(trackingUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <Shell
      title={`Job #${job.job_number}`}
      actions={
        <button aria-label="Copy tracking link" onClick={copyLink} className="flex h-10 w-10 items-center justify-center rounded-full active:scale-95">
          <MaterialSymbol name={copied ? 'check' : 'share'} className={copied ? 'text-primary-container' : ''} />
        </button>
      }
    >
      {/* Hero */}
      <section className="mb-lg mt-md">
        <div className="flex items-start justify-between gap-md">
          <div className="min-w-0">
            <h2 className="font-display-lg text-display-lg text-on-surface">{job.customer?.full_name ?? 'Walk-in'}</h2>
            <p className="mt-xs flex items-center gap-xs font-body-md text-body-md text-on-surface-variant">
              <MaterialSymbol name={deviceIcon(job.device?.device_type)} size={18} />
              {deviceLabel(job.device)}
              {job.device?.color ? ` • ${job.device.color}` : ''}
            </p>
            {job.location && (
              <span className="mt-sm inline-flex items-center gap-xs rounded-full bg-primary-container/10 px-2 py-1 font-label-sm text-label-sm text-primary-container">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary-container" />
                At {job.location}
              </span>
            )}
          </div>
          <Chip className={meta.chip} dot={meta.dot}>{meta.label}</Chip>
        </div>
      </section>

      {/* Progress */}
      <section className="mb-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
        <div className="mb-md flex items-center justify-between">
          <h3 className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">Repair Progress</h3>
          <span className={clsx('font-label-md text-label-md', stalled ? 'font-bold text-error' : 'text-primary-container')}>
            {stalled ? `Stalled at ${job.progress_pct}%` : `${job.progress_pct}%`}
          </span>
        </div>
        <ProgressStepper status={job.status} stalled={stalled} />
      </section>

      {/* Canceled banner */}
      {job.status === 'canceled' && (
        <section className="mb-lg flex items-start gap-md rounded-xl border border-outline-variant bg-surface-container-low p-md">
          <MaterialSymbol name="cancel" className="text-on-surface-variant" />
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">This repair was canceled</h3>
            <p className="mt-xs font-body-md text-body-md text-on-surface-variant">{job.cancel_reason ?? 'No reason recorded.'}</p>
          </div>
        </section>
      )}

      {/* Delayed alert */}
      {stalled && (
        <section className="mb-lg flex gap-md rounded-xl border border-error/20 bg-error-container p-md">
          <MaterialSymbol name="warning" className="mt-xs text-error" filled />
          <div>
            <h3 className="font-label-md text-label-md font-bold text-on-error-container">Delayed — parts pending</h3>
            <p className="font-body-md text-body-md text-on-error-container">
              Waiting on a part delivery. New estimated completion: {fullDate(job.estimated_completion)}.
            </p>
          </div>
        </section>
      )}

      {/* Diagnosis / issue insights */}
      {(job.issue_summary || job.diagnosis_notes) && (
        <section className="mb-lg grid grid-cols-1 gap-md md:grid-cols-2">
          {job.issue_summary && (
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
              <div className="mb-sm flex items-center gap-sm text-on-surface-variant">
                <MaterialSymbol name="report" />
                <h4 className="font-label-md text-label-md uppercase">Reported Issue</h4>
              </div>
              <p className="font-body-md text-body-md text-on-surface">{job.issue_summary}</p>
            </div>
          )}
          {job.diagnosis_notes && (
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
              <div className="mb-sm flex items-center gap-sm text-primary">
                <MaterialSymbol name="biotech" />
                <h4 className="font-label-md text-label-md uppercase">Diagnosis</h4>
              </div>
              <p className="font-body-md text-body-md italic text-on-surface-variant">"{job.diagnosis_notes}"</p>
            </div>
          )}
        </section>
      )}

      {/* Device details */}
      <section className="mb-lg overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
        <div className="border-b border-outline-variant bg-surface-container-low/50 p-md">
          <h3 className="font-label-md text-label-md font-bold text-on-surface">Device Details</h3>
        </div>
        <dl className="flex flex-col gap-sm p-md">
          <Detail label="Model" value={job.device?.model} />
          <Detail label="Brand" value={job.device?.brand} />
          <Detail label="Serial Number" value={job.device?.serial_number} />
          <Detail label="IMEI" value={job.device?.imei} />
          <Detail label="Storage" value={job.device?.storage} />
          <Detail label="Customer Phone" value={job.customer?.phone} />
        </dl>
      </section>

      {/* Parts on order */}
      {job.parts.length > 0 && (
        <section className="mb-lg">
          <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">Awaiting Parts</h3>
          <div className="space-y-sm">
            {job.parts.map((part) => {
              const pm = PART_STATUS_META[part.status]
              return (
                <div key={part.id} className="relative overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest p-md">
                  <div className="absolute left-0 top-0 h-full w-1 bg-tertiary" />
                  <div className="flex items-start justify-between pl-2">
                    <div>
                      <h4 className="font-label-md text-label-md text-on-surface">{part.part_name}</h4>
                      {part.part_number && (
                        <p className="font-body-md text-body-md text-on-surface-variant">Part #{part.part_number}</p>
                      )}
                    </div>
                    <span className={clsx('rounded px-2 py-1 font-label-sm text-label-sm', pm.chip)}>{pm.label}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-sm border-t border-surface-variant pl-2 pt-2 text-on-surface-variant">
                    <MaterialSymbol name="calendar_today" size={18} />
                    <span className="font-body-md text-body-md">
                      {part.eta ? `Est. Arrival: ${fullDate(part.eta)}` : 'Awaiting tracking number'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Charges / services */}
      {job.services.length > 0 && (
        <section className="mb-lg">
          <h3 className="mb-sm font-headline-sm text-headline-sm text-on-surface">
            {job.status === 'awaiting_payment' ? 'Final Charges' : 'Estimate'}
          </h3>
          <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
            <div className="flex flex-col gap-sm border-b border-surface-variant/50 p-md">
              {job.services.map((s) => (
                <div key={s.id} className="flex items-start justify-between">
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{s.name}</p>
                    {s.description && <p className="font-label-sm text-label-sm text-on-surface-variant">{s.description}</p>}
                  </div>
                  <p className="font-label-md text-label-md text-on-surface">{currency(Number(s.price))}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between bg-surface p-md">
              <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-on-surface-variant">Total</span>
              <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
                {currency(job.total_cost || servicesTotal)}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Ready for pickup / tracking link */}
      {(job.status === 'ready_for_pickup' || job.status === 'completed') && (
        <section className="mb-lg flex flex-col items-center gap-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-lg text-center">
          <MaterialSymbol name="check_circle" filled className="text-emerald-600" size={40} />
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Ready for Pickup</h3>
          <p className="font-body-md text-body-md text-on-surface-variant">Share this code with the customer at the counter.</p>
          <p className="mt-sm font-label-md text-label-md tracking-[0.3em] text-on-surface">{job.job_number}</p>
        </section>
      )}

      {/* Timeline */}
      {job.updates.length > 0 && (
        <section className="mb-lg">
          <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">Timeline</h3>
          <ol className="relative ml-2 border-l border-outline-variant pl-6">
            {job.updates.map((u) => (
              <li key={u.id} className="relative mb-lg last:mb-0">
                <span className="absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full border-2 border-surface bg-primary-container">
                  <MaterialSymbol name="check" filled size={12} className="text-on-primary" />
                </span>
                <p className="font-label-md text-label-md font-semibold text-on-surface">{u.label}</p>
                {u.note && <p className="font-body-md text-body-md text-on-surface-variant">{u.note}</p>}
                <p className="font-label-sm text-label-sm text-on-surface-variant">
                  {new Date(u.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Tracking link */}
      <section className="mb-lg flex items-center gap-sm rounded-xl border border-outline-variant bg-surface-container-low p-md">
        <MaterialSymbol name="link" className="text-on-surface-variant" />
        <span className="min-w-0 flex-1 truncate font-body-md text-body-md text-on-surface-variant">{trackingUrl}</span>
        <Button variant="ghost" onClick={copyLink} className="h-9 px-sm">{copied ? 'Copied' : 'Copy'}</Button>
      </section>

      {/* Sticky action */}
      {next && (
        <div className="sticky bottom-[88px] z-30 -mx-container-margin border-t border-outline-variant bg-surface px-container-margin pt-md md:bottom-md md:mx-0 md:rounded-xl md:border">
          <Button fullWidth loading={updateStatus.isPending} onClick={advance} icon="arrow_forward">
            {next.label}
          </Button>
        </div>
      )}
    </Shell>
  )
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex items-center justify-between border-b border-outline-variant/50 py-xs last:border-0">
      <dt className="font-body-md text-body-md text-on-surface-variant">{label}</dt>
      <dd className="font-body-md text-body-md font-medium text-on-surface">{value}</dd>
    </div>
  )
}

function Shell({ title, actions, children }: { title?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <AppShell hasTopBar>
      <TopAppBar title={title ?? 'Repair Job'} showBack actions={actions} />
      {children}
    </AppShell>
  )
}
