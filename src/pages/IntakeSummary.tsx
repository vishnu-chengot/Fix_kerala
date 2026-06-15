import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/Spinner'
import { useCreateIntake, type IntakeInput } from '@/hooks/useJobMutations'
import { currency, deviceIcon } from '@/types/domain'

export function IntakeSummary() {
  const navigate = useNavigate()
  const location = useLocation() as { state?: { intake?: IntakeInput } }
  const intake = location.state?.intake
  const createIntake = useCreateIntake()
  const [authorized, setAuthorized] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reached directly without going through the form.
  if (!intake) return <Navigate to="/intake" replace />

  const total = intake.services.reduce((s, x) => s + (x.price || 0), 0)

  async function authorize() {
    if (!intake) return
    setError(null)
    try {
      const job = await createIntake.mutateAsync(intake)
      navigate(`/jobs/${job.id}`, { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create the repair job.')
    }
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar title="Authorization" showBack />

      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-lg mt-md">
          <div className="mb-xs flex items-center justify-between">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Step 2 of 2</span>
            <span className="font-label-sm text-label-sm font-bold text-primary">Summary &amp; Authorization</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
            <div className="h-full rounded-full bg-primary" style={{ width: '100%' }} />
          </div>
        </div>

        <h1 className="mb-lg font-headline-lg-mobile text-headline-lg-mobile text-on-surface">Confirm the details</h1>

        {/* Device + customer */}
        <section className="mb-lg flex items-center gap-md rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
            <MaterialSymbol name={deviceIcon(intake.device.device_type)} />
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-headline-sm text-headline-sm text-on-surface">{intake.device.model}</h3>
            <p className="truncate font-body-md text-body-md text-on-surface-variant">
              {intake.customer.full_name}
              {intake.device.serial_number ? ` • Serial: ${intake.device.serial_number}` : ''}
            </p>
          </div>
        </section>

        {/* Issue */}
        {intake.issue_summary && (
          <section className="mb-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
            <h3 className="mb-xs font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">Reported Issue</h3>
            <p className="font-body-md text-body-md text-on-surface">{intake.issue_summary}</p>
          </section>
        )}

        {/* Charges */}
        <section className="mb-lg overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
          <div className="border-b border-outline-variant p-md">
            <h3 className="font-label-md text-label-md font-bold text-on-surface">Estimated Charges</h3>
          </div>
          <div className="flex flex-col gap-sm p-md">
            {intake.services.map((s, i) => (
              <div key={i} className="flex items-start justify-between">
                <div>
                  <p className="font-label-md text-label-md text-on-surface">{s.name}</p>
                  {s.description && <p className="font-label-sm text-label-sm text-on-surface-variant">{s.description}</p>}
                </div>
                <p className="font-label-md text-label-md text-on-surface">{currency(s.price)}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between bg-surface p-md">
            <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-on-surface-variant">Estimate Total</span>
            <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{currency(total)}</span>
          </div>
        </section>

        {/* Authorization */}
        <section className="mb-lg rounded-xl border border-outline-variant bg-surface-container-low p-md">
          <label className="flex cursor-pointer items-start gap-sm">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => setAuthorized(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-outline-variant text-primary-container focus:ring-primary-container"
            />
            <span className="font-body-md text-body-md text-on-surface">
              The customer authorizes diagnostic and repair work up to the estimated total. Final cost may vary after diagnosis.
            </span>
          </label>
        </section>

        {error && <ErrorState message={error} />}
      </div>

      <div className="sticky bottom-[88px] z-30 -mx-container-margin border-t border-outline-variant bg-surface px-container-margin pt-md md:bottom-md md:mx-0 md:rounded-xl md:border">
        <Button
          fullWidth
          icon="check"
          disabled={!authorized}
          loading={createIntake.isPending}
          onClick={authorize}
        >
          Authorize &amp; Create Job
        </Button>
      </div>
    </AppShell>
  )
}
