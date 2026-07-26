import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { ProgressStepper } from '@/components/ui/ProgressStepper'
import { PageLoader } from '@/components/ui/Spinner'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { useTracking, useSubmitFeedback } from '@/hooks/useTracking'
import { STATUS_META, formatCurrency, deviceIcon, fullDate } from '@/types/domain'
import { clsx } from '@/lib/clsx'

export function CustomerTracking() {
  const { token } = useParams()
  const { data, isLoading, isError } = useTracking(token)

  if (isLoading) return <Centered><PageLoader /></Centered>
  if (isError || !data) {
    return (
      <Centered>
        <div className="flex flex-col items-center gap-sm px-md text-center">
          <MaterialSymbol name="search_off" className="text-on-surface-variant" size={48} />
          <h1 className="font-headline-sm text-headline-sm text-on-surface">Tracking link not found</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">Please check the link from your repair shop.</p>
        </div>
      </Centered>
    )
  }

  const { job, device, customer_first_name, updates, currency: currencyCode } = data
  const meta = STATUS_META[job.status]
  const stalled = job.status === 'delayed'
  const ready = job.status === 'ready_for_pickup' || job.status === 'completed'
  const canceled = job.status === 'canceled'

  return (
    <div className="min-h-dvh bg-background pb-xl">
      {/* Status bar */}
      <div className="fixed top-0 left-0 right-0 z-[60] flex justify-center border-b border-outline-variant bg-surface py-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span className="font-label-sm text-label-sm text-on-surface-variant">Live Status</span>
        </div>
      </div>

      {/* App bar */}
      <header className="fixed top-[25px] left-0 right-0 z-50 flex h-[64px] items-center justify-between border-b border-outline-variant bg-surface px-md">
        <div className="flex items-center gap-sm">
          <MaterialSymbol name="build" className="text-primary-container" />
          <h1 className="font-headline-md text-headline-md font-bold text-primary">RepairFlow</h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-container-margin pt-[104px]">
        {/* Hero */}
        <section className="mb-lg">
          <p className="mb-xs font-label-md text-label-md text-primary">Live Status Update</p>
          <h2 className="mb-xs font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
            Tracking #{job.job_number}
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">for {customer_first_name || 'you'}</p>
        </section>

        {/* Canceled */}
        {canceled && (
          <section className="mb-lg flex items-center gap-md rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-variant text-on-surface-variant">
              <MaterialSymbol name="cancel" />
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">This repair was canceled.</h3>
              <p className="mt-xs font-body-md text-body-md text-on-surface-variant">{job.cancel_reason ?? 'All work on this device has stopped.'}</p>
            </div>
          </section>
        )}

        {/* Progress card */}
        {!canceled && (
          <div className="mb-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-lg">
            <div className="mb-md flex items-center justify-between">
              <span className={clsx('rounded-full px-3 py-1 font-label-md text-label-md uppercase tracking-wider', meta.chip)}>
                {meta.label}
              </span>
              <span className="font-label-md text-label-md text-on-surface-variant">{job.progress_pct}%</span>
            </div>
            <div className="relative mb-lg h-3 w-full overflow-hidden rounded-full bg-surface-container-high">
              <div
                className={clsx('absolute left-0 top-0 h-full rounded-full', stalled ? 'bg-error' : 'bg-primary-container shimmer')}
                style={{ width: `${job.progress_pct}%` }}
              />
            </div>
            <ProgressStepper status={job.status} stalled={stalled} />
          </div>
        )}

        {/* Delayed alert */}
        {stalled && (
          <section className="mb-lg flex gap-md rounded-xl border border-error/20 bg-error-container p-md">
            <MaterialSymbol name="info" className="mt-xs text-error" />
            <div>
              <h3 className="font-label-md text-label-md font-bold text-on-error-container">Important Update</h3>
              <p className="font-body-md text-body-md text-on-error-container">
                We're waiting on a specialized part. New estimated completion: <strong>{fullDate(job.estimated_completion)}</strong>.
              </p>
            </div>
          </section>
        )}

        {/* Ready for pickup */}
        {ready && (
          <section className="mb-lg flex flex-col items-center gap-xs rounded-xl border border-emerald-200 bg-emerald-50 p-md text-center">
            <MaterialSymbol name="check_circle" filled className="text-emerald-600" size={32} />
            <h3 className="font-headline-sm text-headline-sm text-emerald-800">Ready for Pickup</h3>
            <p className="font-body-md text-body-md text-emerald-700">Your device is repaired and ready to collect.</p>
            <p className="mt-sm font-label-md text-label-md tracking-[0.3em] text-on-surface">{job.job_number}</p>
          </section>
        )}

        {/* Stats */}
        {!canceled && (
          <section className="mb-lg grid grid-cols-2 gap-md">
            <div className="flex flex-col rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
              <MaterialSymbol name="calendar_today" className="mb-sm text-primary" />
              <span className="font-label-md text-label-md text-on-surface-variant">Est. Completion</span>
              <span className="mt-1 font-headline-sm text-headline-sm text-on-surface">{fullDate(job.estimated_completion)}</span>
            </div>
            <div className="flex flex-col rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
              <MaterialSymbol name="payments" className="mb-sm text-primary" />
              <span className="font-label-md text-label-md text-on-surface-variant">{ready ? 'Final Cost' : 'Estimate'}</span>
              <span className="mt-1 font-headline-sm text-headline-sm text-on-surface">{formatCurrency(Number(job.effective_total), currencyCode)}</span>
            </div>
          </section>
        )}

        {/* Device card */}
        <section className="mb-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
          <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">Device Details</h3>
          <div className="flex items-center gap-md border-b border-outline-variant pb-md">
            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-surface-container text-primary">
              <MaterialSymbol name={deviceIcon(device?.device_type)} size={32} />
            </div>
            <div>
              <p className="font-headline-sm text-headline-sm text-on-surface">{device?.model ?? 'Your device'}</p>
              {device?.serial_number && (
                <p className="font-body-md text-body-md text-on-surface-variant">Serial: {device.serial_number}</p>
              )}
              {device?.imei && <p className="font-body-md text-body-md text-on-surface-variant">IMEI: {device.imei}</p>}
            </div>
          </div>
          {job.diagnosis_notes && (
            <div className="pt-md">
              <p className="mb-2 font-label-md text-label-md uppercase text-on-surface-variant">Notes from Technician</p>
              <p className="font-body-md text-body-md text-on-surface">"{job.diagnosis_notes}"</p>
            </div>
          )}
        </section>

        {/* Timeline */}
        {updates.length > 0 && (
          <section className="mb-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
            <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">Progress</h3>
            <ol className="relative ml-2 border-l border-outline-variant pl-6">
              {updates.map((u) => (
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

        {/* Feedback — once the repair is done */}
        {ready && <FeedbackSection token={token!} />}

        {/* Shop footer */}
        <section className="pb-xl pt-md text-center">
          <h5 className="mb-xs font-headline-sm text-headline-sm">Downtown Repair Pro</h5>
          <p className="mb-lg font-body-md text-body-md text-on-surface-variant">452 Industrial Way, San Francisco, CA</p>
          <a
            href="tel:+15551234567"
            className="flex h-touch-target items-center justify-center gap-md rounded-xl bg-primary-container font-bold text-on-primary active:scale-95"
          >
            <MaterialSymbol name="call" />
            Call Shop
          </a>
        </section>
      </main>
    </div>
  )
}

function FeedbackSection({ token }: { token: string }) {
  const submit = useSubmitFeedback()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [name, setName] = useState('')

  if (submit.isSuccess) {
    return (
      <section className="mb-lg flex flex-col items-center gap-xs rounded-xl border border-emerald-200 bg-emerald-50 p-lg text-center">
        <MaterialSymbol name="favorite" filled className="text-emerald-600" size={32} />
        <h3 className="font-headline-sm text-headline-sm text-emerald-800">Thank you for your feedback!</h3>
        <p className="font-body-md text-body-md text-emerald-700">We really appreciate you taking the time.</p>
      </section>
    )
  }

  // The RPC rejects a second submission for the same job.
  const alreadySubmitted = submit.isError && /already submitted/i.test((submit.error as Error).message)

  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (rating < 1) return
    await submit.mutateAsync({ token, rating, comment, customer_name: name }).catch(() => {})
  }

  return (
    <section className="mb-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-lg">
      <h3 className="mb-xs font-headline-sm text-headline-sm text-on-surface">How did we do?</h3>
      <p className="mb-md font-body-md text-body-md text-on-surface-variant">Rate your repair experience.</p>

      <form onSubmit={send} className="space-y-md">
        <div className="flex justify-center gap-xs" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => {
            const active = n <= (hover || rating)
            return (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n === 1 ? '' : 's'}`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                className="p-1 transition-transform active:scale-90"
              >
                <MaterialSymbol name="star" filled={active} size={36} className={active ? 'text-primary-container' : 'text-outline-variant'} />
              </button>
            )
          })}
        </div>

        <Input label="Your name" name="fb_name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" autoComplete="name" />
        <Textarea name="fb_comment" label="Comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Tell us about your experience…" />

        {alreadySubmitted ? (
          <p className="rounded-lg bg-secondary-container px-md py-sm font-label-md text-label-md text-on-secondary-container">
            Feedback has already been submitted for this repair. Thank you!
          </p>
        ) : submit.isError ? (
          <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">
            {(submit.error as Error).message}
          </p>
        ) : null}

        <Button type="submit" fullWidth loading={submit.isPending} disabled={rating < 1 || alreadySubmitted} icon="send">
          Submit feedback
        </Button>
      </form>
    </section>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh items-center justify-center bg-background">{children}</div>
}
