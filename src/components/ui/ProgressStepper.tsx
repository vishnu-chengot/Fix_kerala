import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from './MaterialSymbol'
import { PIPELINE, pipelineIndex } from '@/types/domain'
import type { JobStatus } from '@/types/database'

interface Props {
  status: JobStatus
  /** Render the stalled (striped/error) treatment, e.g. delayed jobs. */
  stalled?: boolean
}

/** Horizontal Intake → Diagnosis → Parts → Repair → Ready stepper. */
export function ProgressStepper({ status, stalled }: Props) {
  const active = pipelineIndex(status)
  return (
    <div className="relative flex items-center justify-between">
      <div className="absolute left-0 top-1/2 h-[2px] w-full -translate-y-1/2 bg-surface-container-high" />
      <div
        className={clsx('absolute left-0 top-1/2 h-[2px] -translate-y-1/2', stalled ? 'bg-error' : 'bg-primary-container')}
        style={{ width: `${(active / (PIPELINE.length - 1)) * 100}%` }}
      />
      {PIPELINE.map((step, i) => {
        const done = i < active
        const current = i === active
        return (
          <div key={step.key} className="z-10 flex flex-col items-center gap-xs bg-surface px-1">
            <div
              className={clsx(
                'flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-surface',
                done && 'bg-primary-container text-on-primary',
                current && !stalled && 'border-2 border-primary-container bg-surface-container-lowest',
                current && stalled && 'border-2 border-error bg-surface-container-lowest',
                !done && !current && 'border-2 border-outline-variant bg-surface-container-high text-on-surface-variant',
              )}
            >
              {done ? (
                <MaterialSymbol name="check" filled size={16} />
              ) : current ? (
                <span className={clsx('h-3 w-3 rounded-full', stalled ? 'bg-error' : 'bg-primary-container')} />
              ) : null}
            </div>
            <span
              className={clsx(
                'font-label-sm text-label-sm',
                current ? (stalled ? 'font-bold text-error' : 'font-bold text-primary-container') : 'text-on-surface-variant',
              )}
            >
              {step.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
