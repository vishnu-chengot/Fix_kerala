import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input, Textarea } from '@/components/ui/Input'
import { Dropdown } from '@/components/ui/Dropdown'
import { ProgressStepper } from '@/components/ui/ProgressStepper'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useJob } from '@/hooks/useJob'
import { useInventory } from '@/hooks/useInventory'
import { useAuth } from '@/hooks/useAuth'
import { can } from '@/lib/permissions'
import {
  useUpdateJobStatus,
  useUpdateJob,
  useAddService,
  useDeleteService,
  useAddJobPart,
  useDeleteJobPart,
  useAssignJob,
} from '@/hooks/useJobMutations'
import {
  STATUS_META,
  PART_STATUS_META,
  deviceIcon,
  deviceLabel,
  currency,
  fullDate,
  pipelineIndex,
  PIPELINE,
  inventoryIcon,
} from '@/types/domain'
import type { JobStatus, PartInventory } from '@/types/database'
import type { JobWithRelations } from '@/types/domain'
import { clsx } from '@/lib/clsx'

const ALL_STATUSES: JobStatus[] = [
  'intake', 'diagnosis', 'awaiting_approval', 'parts_ordered', 'in_repair',
  'awaiting_payment', 'ready_for_pickup', 'completed', 'delayed', 'canceled',
]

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
  const { profile, role } = useAuth()
  const updateStatus = useUpdateJobStatus()
  const assign = useAssignJob()
  const [copied, setCopied] = useState(false)

  const canEdit = can(role, 'manageJobs')
  const canOverride = can(role, 'overridePrice')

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
  const partsTotal = job.parts.reduce((s, p) => s + Number(p.quantity) * Number(p.unit_price), 0)
  const computedTotal = servicesTotal + partsTotal
  const effectiveTotal = job.price_override ?? job.total_cost ?? computedTotal

  function advance() {
    if (!next || !job) return
    const idx = pipelineIndex(next.to)
    const progress = Math.round((idx / (PIPELINE.length - 1)) * 100)
    updateStatus.mutate({ id: job.id, status: next.to, progress })
  }

  // Jump directly to any status (quick same-day fixes, delays, cancellations).
  function setStatus(s: JobStatus) {
    if (!job || s === job.status) return
    const idx = pipelineIndex(s)
    const progress = idx >= 0 ? Math.round((idx / (PIPELINE.length - 1)) * 100) : undefined
    updateStatus.mutate({ id: job.id, status: s, progress })
  }

  async function copyLink() {
    await navigator.clipboard?.writeText(trackingUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  function assignToMe() {
    if (!job || !profile) return
    assign.mutate({ jobId: job.id, userId: profile.id, userName: profile.full_name })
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

        {/* Assigned repair person */}
        <div className="mt-md flex items-center gap-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label-sm font-bold text-on-secondary-container">
            {job.assignee ? job.assignee.full_name.slice(0, 1).toUpperCase() : <MaterialSymbol name="engineering" size={20} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Repair person</p>
            <p className="truncate font-label-md text-label-md font-bold text-on-surface">
              {job.assignee?.full_name ?? 'Unassigned'}
            </p>
          </div>
          {canEdit && job.assignee?.id !== profile?.id && (
            <Button variant="secondary" className="h-9 px-sm" loading={assign.isPending} onClick={assignToMe}>
              {job.assignee ? 'Reassign to me' : 'Assign to me'}
            </Button>
          )}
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

        {/* Quick status jump — for fast same-day fixes, skip straight to the
            right status instead of advancing one stage at a time. */}
        {canEdit && job.status !== 'completed' && job.status !== 'canceled' && (
          <div className="mt-md flex flex-col gap-xs border-t border-surface-variant/50 pt-md sm:flex-row sm:items-center">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
              Set status
            </span>
            <Dropdown
              name="quick_status"
              value={job.status}
              disabled={updateStatus.isPending}
              onChange={(v) => setStatus(v as JobStatus)}
              className="sm:ml-auto sm:w-[240px]"
              options={ALL_STATUSES.map((s) => ({
                value: s,
                label: STATUS_META[s].label,
                dotClass: STATUS_META[s].dot,
              }))}
            />
          </div>
        )}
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

      {/* Reported issue */}
      {job.issue_summary && (
        <section className="mb-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
          <div className="mb-sm flex items-center gap-sm text-on-surface-variant">
            <MaterialSymbol name="report" />
            <h4 className="font-label-md text-label-md uppercase">Reported Issue</h4>
          </div>
          <p className="font-body-md text-body-md text-on-surface">{job.issue_summary}</p>
        </section>
      )}

      {/* Diagnosis (editable) */}
      <DiagnosisEditor job={job} canEdit={canEdit} onEnsureAssigned={() => maybeAutoAssign(job, profile, assign)} />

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

      {/* Parts */}
      <PartsEditor job={job} canEdit={canEdit} onEnsureAssigned={() => maybeAutoAssign(job, profile, assign)} />

      {/* Charges / services + estimate */}
      <ChargesEditor
        job={job}
        canEdit={canEdit}
        canOverride={canOverride}
        partsTotal={partsTotal}
        computedTotal={computedTotal}
        effectiveTotal={effectiveTotal}
        onEnsureAssigned={() => maybeAutoAssign(job, profile, assign)}
      />

      {/* Ready for pickup */}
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
      {next && canEdit && (
        <div className="sticky bottom-[88px] z-30 -mx-container-margin border-t border-outline-variant bg-surface px-container-margin pt-md md:bottom-md md:mx-0 md:rounded-xl md:border">
          <Button fullWidth loading={updateStatus.isPending} onClick={advance} icon="arrow_forward">
            {next.label}
          </Button>
        </div>
      )}
    </Shell>
  )
}

// Auto-assign the current user the first time they edit an unassigned job.
function maybeAutoAssign(
  job: JobWithRelations,
  profile: { id: string; full_name: string } | null,
  assign: ReturnType<typeof useAssignJob>,
) {
  if (!job.assigned_to && profile) {
    assign.mutate({ jobId: job.id, userId: profile.id, userName: profile.full_name })
  }
}

function DiagnosisEditor({
  job,
  canEdit,
  onEnsureAssigned,
}: {
  job: JobWithRelations
  canEdit: boolean
  onEnsureAssigned: () => void
}) {
  const update = useUpdateJob()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(job.diagnosis_notes ?? '')

  async function save() {
    onEnsureAssigned()
    await update.mutateAsync({
      id: job.id,
      patch: { diagnosis_notes: text.trim() || null },
      timeline: { label: 'Diagnosis updated', note: text.trim().slice(0, 120) || undefined },
    })
    setEditing(false)
  }

  if (!canEdit && !job.diagnosis_notes) return null

  return (
    <section className="mb-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
      <div className="mb-sm flex items-center justify-between">
        <div className="flex items-center gap-sm text-primary">
          <MaterialSymbol name="biotech" />
          <h4 className="font-label-md text-label-md uppercase">Diagnosis</h4>
        </div>
        {canEdit && !editing && (
          <button onClick={() => { setText(job.diagnosis_notes ?? ''); setEditing(true) }} className="font-label-sm text-label-sm font-bold text-primary active:opacity-70">
            {job.diagnosis_notes ? 'Edit' : 'Add notes'}
          </button>
        )}
      </div>
      {editing ? (
        <div className="space-y-sm">
          <Textarea name="diagnosis" value={text} onChange={(e) => setText(e.target.value)} placeholder="Describe the fault, tests run and findings…" autoFocus />
          <div className="flex gap-sm">
            <Button variant="secondary" className="h-9 px-md" onClick={() => setEditing(false)}>Cancel</Button>
            <Button className="h-9 px-md" loading={update.isPending} onClick={save} icon="save">Save</Button>
          </div>
        </div>
      ) : job.diagnosis_notes ? (
        <p className="font-body-md text-body-md italic text-on-surface-variant">"{job.diagnosis_notes}"</p>
      ) : (
        <p className="font-body-md text-body-md text-on-surface-variant">No diagnosis recorded yet.</p>
      )}
    </section>
  )
}

function PartsEditor({
  job,
  canEdit,
  onEnsureAssigned,
}: {
  job: JobWithRelations
  canEdit: boolean
  onEnsureAssigned: () => void
}) {
  const del = useDeleteJobPart()
  const [picking, setPicking] = useState(false)

  if (!canEdit && job.parts.length === 0) return null

  return (
    <section className="mb-lg">
      <div className="mb-md flex items-center justify-between">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">Parts</h3>
        {canEdit && (
          <Button variant="secondary" className="h-9 px-md" icon="add" onClick={() => setPicking(true)}>Add part</Button>
        )}
      </div>

      {picking && <PartPicker job={job} onEnsureAssigned={onEnsureAssigned} onClose={() => setPicking(false)} />}

      {job.parts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-md font-body-md text-body-md text-on-surface-variant">
          No parts added.
        </p>
      ) : (
        <div className="space-y-sm">
          {job.parts.map((part) => {
            const pm = PART_STATUS_META[part.status]
            const lineTotal = Number(part.quantity) * Number(part.unit_price)
            return (
              <div key={part.id} className="relative overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest p-md">
                <div className="absolute left-0 top-0 h-full w-1 bg-tertiary" />
                <div className="flex items-start justify-between pl-2">
                  <div className="min-w-0">
                    <h4 className="font-label-md text-label-md text-on-surface">{part.part_name}</h4>
                    <p className="font-body-md text-body-md text-on-surface-variant">
                      {part.quantity} × {currency(Number(part.unit_price))}
                      {part.part_number ? ` • #${part.part_number}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-sm">
                    <span className="font-label-md text-label-md font-bold text-on-surface">{currency(lineTotal)}</span>
                    {canEdit && (
                      <button
                        aria-label={`Remove ${part.part_name}`}
                        onClick={() => del.mutate({ id: part.id, jobId: job.id })}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant active:scale-95"
                      >
                        <MaterialSymbol name="delete" size={18} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-sm border-t border-surface-variant pl-2 pt-2 text-on-surface-variant">
                  <span className={clsx('rounded px-2 py-0.5 font-label-sm text-label-sm', pm.chip)}>{pm.label}</span>
                  {part.eta && (
                    <span className="font-body-md text-body-md">Est. Arrival: {fullDate(part.eta)}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

function PartPicker({
  job,
  onClose,
  onEnsureAssigned,
}: {
  job: JobWithRelations
  onClose: () => void
  onEnsureAssigned: () => void
}) {
  const inv = useInventory()
  const add = useAddJobPart()
  const [search, setSearch] = useState('')
  // 'list' = browse inventory; 'form' = adjust price/qty before adding (works
  // for both an inventory item and a custom part).
  const [view, setView] = useState<'list' | 'form'>('list')
  const [partId, setPartId] = useState<string | null>(null)
  const [stock, setStock] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [partNumber, setPartNumber] = useState('')
  const [price, setPrice] = useState(0)
  const [qty, setQty] = useState(1)

  const items = useMemo(() => {
    const q = search.trim().toLowerCase()
    const all = inv.data ?? []
    if (!q) return all
    return all.filter((p) => p.name.toLowerCase().includes(q) || (p.sku?.toLowerCase().includes(q) ?? false))
  }, [inv.data, search])

  // Pick an inventory item → open the editable form pre-filled with its details
  // so the technician can adjust the charge/quantity before adding.
  function selectInventory(p: PartInventory) {
    setPartId(p.id)
    setStock(p.quantity)
    setName(p.name)
    setPartNumber(p.sku ?? '')
    setPrice(Number(p.price))
    setQty(1)
    setView('form')
  }

  function startCustom() {
    setPartId(null)
    setStock(null)
    setName('')
    setPartNumber('')
    setPrice(0)
    setQty(1)
    setView('form')
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    onEnsureAssigned()
    await add.mutateAsync({
      jobId: job.id,
      part_name: name.trim(),
      part_number: partNumber.trim() || null,
      part_id: partId,
      quantity: Math.max(1, qty),
      unit_price: price,
    })
    onClose()
  }

  const title = view === 'form' ? (partId ? 'Adjust part & charge' : 'Add a custom part') : 'Add part from inventory'

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 md:items-center md:p-md" onClick={onClose}>
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-surface p-lg md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-md flex items-center justify-between">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">{title}</h3>
          <button aria-label="Close" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant active:scale-95">
            <MaterialSymbol name="close" />
          </button>
        </div>

        {view === 'form' ? (
          <form className="space-y-md" onSubmit={submit}>
            <Input label="Part name" name="name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus={!partId} />
            <Input label="Part number" name="part_number" value={partNumber} onChange={(e) => setPartNumber(e.target.value)} autoComplete="off" placeholder="Optional" />
            <div className="grid grid-cols-2 gap-md">
              <Input
                label="Unit price"
                name="price"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                placeholder="0.00"
                value={price || ''}
                onChange={(e) => setPrice(Number(e.target.value))}
                required
              />
              <Input
                label="Quantity"
                name="qty"
                type="number"
                inputMode="numeric"
                min={1}
                step="1"
                placeholder="1"
                hint={stock != null ? `${stock} in stock` : undefined}
                value={qty || ''}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                required
              />
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-container-low px-md py-sm">
              <span className="font-label-md text-label-md text-on-surface-variant">Line total</span>
              <span className="font-label-md text-label-md font-bold text-on-surface">{currency(Math.max(1, qty) * price)}</span>
            </div>
            {add.isError && <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">{(add.error as Error).message}</p>}
            <div className="flex gap-sm">
              <Button type="button" variant="secondary" fullWidth onClick={() => setView('list')}>Back</Button>
              <Button type="submit" fullWidth loading={add.isPending} icon="add">Add part</Button>
            </div>
          </form>
        ) : (
          <>
            <Input name="search" type="search" inputMode="search" placeholder="Search inventory…" value={search} onChange={(e) => setSearch(e.target.value)} icon="search" />
            <div className="mt-md max-h-[50dvh] space-y-sm overflow-y-auto">
              {inv.isLoading ? (
                <PageLoader />
              ) : items.length === 0 ? (
                <p className="p-md text-center font-body-md text-body-md text-on-surface-variant">No matching parts.</p>
              ) : (
                items.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => selectInventory(p)}
                    className="flex w-full items-center gap-md rounded-lg border border-outline-variant bg-surface-container-lowest p-md text-left active:scale-[0.99]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
                      <MaterialSymbol name={inventoryIcon(p.category)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate font-label-md text-label-md font-bold text-on-surface">{p.name}</h4>
                      <p className="truncate font-label-sm text-label-sm text-on-surface-variant">{p.sku ?? 'No SKU'} • {p.quantity} in stock</p>
                    </div>
                    <span className="font-label-md text-label-md text-on-surface">{currency(Number(p.price))}</span>
                  </button>
                ))
              )}
            </div>
            <Button variant="secondary" fullWidth className="mt-md" icon="edit" onClick={startCustom}>
              Add a custom part instead
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

function ChargesEditor({
  job,
  canEdit,
  canOverride,
  partsTotal,
  computedTotal,
  effectiveTotal,
  onEnsureAssigned,
}: {
  job: JobWithRelations
  canEdit: boolean
  canOverride: boolean
  partsTotal: number
  computedTotal: number
  effectiveTotal: number
  onEnsureAssigned: () => void
}) {
  const addService = useAddService()
  const delService = useDeleteService()
  const updateJob = useUpdateJob()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [price, setPrice] = useState(0)
  const [overrideOpen, setOverrideOpen] = useState(false)
  const [overrideValue, setOverrideValue] = useState(job.price_override ?? job.total_cost ?? 0)

  const overridden = job.price_override != null

  async function add(e: React.FormEvent) {
    e.preventDefault()
    onEnsureAssigned()
    await addService.mutateAsync({ jobId: job.id, name: name.trim(), price })
    setName('')
    setPrice(0)
    setAdding(false)
  }

  async function saveOverride() {
    await updateJob.mutateAsync({
      id: job.id,
      patch: { price_override: overrideValue },
      timeline: { label: 'Price adjusted', note: `Final price set to ${currency(overrideValue)}` },
    })
    setOverrideOpen(false)
  }

  async function clearOverride() {
    await updateJob.mutateAsync({ id: job.id, patch: { price_override: null } })
    setOverrideOpen(false)
  }

  if (!canEdit && job.services.length === 0 && partsTotal === 0) return null

  return (
    <section className="mb-lg">
      <div className="mb-sm flex items-center justify-between">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">
          {job.status === 'awaiting_payment' ? 'Final Charges' : 'Estimate'}
        </h3>
        {canEdit && (
          <Button variant="secondary" className="h-9 px-md" icon="add" onClick={() => setAdding((v) => !v)}>Add line</Button>
        )}
      </div>

      {adding && (
        <form className="mb-sm flex flex-col gap-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-md md:flex-row md:items-end" onSubmit={add}>
          <Input className="flex-1" label="Service / labour" name="svc_name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
          <Input label="Price" name="svc_price" type="number" inputMode="decimal" min={0} step="0.01" placeholder="0.00" value={price || ''} onChange={(e) => setPrice(Number(e.target.value))} required />
          <Button type="submit" loading={addService.isPending} icon="add" className="h-[48px]">Add</Button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
        <div className="flex flex-col gap-sm border-b border-surface-variant/50 p-md">
          {job.services.map((s) => (
            <div key={s.id} className="flex items-start justify-between gap-sm">
              <div className="min-w-0">
                <p className="font-label-md text-label-md text-on-surface">{s.name}</p>
                {s.description && <p className="font-label-sm text-label-sm text-on-surface-variant">{s.description}</p>}
              </div>
              <div className="flex items-center gap-sm">
                <p className="font-label-md text-label-md text-on-surface">{currency(Number(s.price))}</p>
                {canEdit && (
                  <button
                    aria-label={`Remove ${s.name}`}
                    onClick={() => delService.mutate({ id: s.id, jobId: job.id })}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant active:scale-95"
                  >
                    <MaterialSymbol name="delete" size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
          {partsTotal > 0 && (
            <div className="flex items-center justify-between text-on-surface-variant">
              <p className="font-label-md text-label-md">Parts ({job.parts.length})</p>
              <p className="font-label-md text-label-md">{currency(partsTotal)}</p>
            </div>
          )}
          {job.services.length === 0 && partsTotal === 0 && (
            <p className="font-body-md text-body-md text-on-surface-variant">No charges yet.</p>
          )}
        </div>

        <div className="flex items-center justify-between bg-surface p-md">
          <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-on-surface-variant">Total</span>
          <div className="text-right">
            {overridden && (
              <span className="block font-label-sm text-label-sm text-on-surface-variant line-through">{currency(computedTotal)}</span>
            )}
            <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{currency(effectiveTotal)}</span>
            {overridden && <span className="ml-xs font-label-sm text-label-sm text-primary-container">adjusted</span>}
          </div>
        </div>

        {/* Owner price override */}
        {canOverride && (
          <div className="border-t border-surface-variant/50 p-md">
            {overrideOpen ? (
              <div className="flex flex-col gap-sm md:flex-row md:items-end">
                <Input
                  className="flex-1"
                  label="Final price (override)"
                  name="override"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  placeholder="0.00"
                  value={overrideValue || ''}
                  onChange={(e) => setOverrideValue(Number(e.target.value))}
                />
                <Button className="h-[48px]" loading={updateJob.isPending} icon="check" onClick={saveOverride}>Set price</Button>
                {overridden && <Button variant="secondary" className="h-[48px]" onClick={clearOverride}>Reset to computed</Button>}
                <Button variant="ghost" className="h-[48px]" onClick={() => setOverrideOpen(false)}>Cancel</Button>
              </div>
            ) : (
              <button onClick={() => { setOverrideValue(job.price_override ?? job.total_cost ?? computedTotal); setOverrideOpen(true) }} className="flex items-center gap-xs font-label-md text-label-md font-bold text-primary active:opacity-70">
                <MaterialSymbol name="edit" size={18} />
                {overridden ? 'Edit final price' : 'Set a custom final price'}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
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
