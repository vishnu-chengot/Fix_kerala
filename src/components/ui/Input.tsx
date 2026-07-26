import { forwardRef } from 'react'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from './MaterialSymbol'

// Shared form controls. They standardize the mobile/PWA essentials that were
// missing on the inline inputs: 16px text (no iOS zoom), 48px touch target,
// a visible focus ring, and proper type/inputMode/autoComplete/enterKeyHint.

const base =
  'form-input block w-full min-h-[48px] rounded-lg border bg-surface-container-lowest px-md font-body-md text-body-md text-on-surface placeholder:text-surface-dim transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container'
const ok = 'border-outline-variant focus:border-primary-container'
const bad = 'border-error focus:border-error focus-visible:ring-error'

interface FieldWrap {
  label?: string
  hint?: string
  error?: string | null
  icon?: string
}

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    FieldWrap {}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon, className, id, ...props },
  ref,
) {
  const inputId = id ?? props.name
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId}>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-md top-1/2 z-10 -translate-y-1/2 text-on-surface-variant">
            <MaterialSymbol name={icon} />
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={clsx(base, error ? bad : ok, icon && 'pl-[48px]', className)}
          {...props}
        />
      </div>
    </FieldShell>
  )
})

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    FieldWrap {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, className, id, ...props },
  ref,
) {
  const inputId = id ?? props.name
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId}>
      <textarea
        ref={ref}
        id={inputId}
        className={clsx(
          base,
          error ? bad : ok,
          'min-h-[100px] resize-none py-md leading-6',
          className,
        )}
        {...props}
      />
    </FieldShell>
  )
})

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    FieldWrap {}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, className, id, children, ...props },
  ref,
) {
  const inputId = id ?? props.name
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId}>
      <select
        ref={ref}
        id={inputId}
        className={clsx(base, error ? bad : ok, 'appearance-none pr-[40px]', className)}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  )
})

function FieldShell({
  label,
  hint,
  error,
  htmlFor,
  children,
}: FieldWrap & { htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-xs">
      {label && (
        <label
          htmlFor={htmlFor}
          className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant"
        >
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="font-label-sm text-label-sm text-error">{error}</p>
      ) : hint ? (
        <p className="font-label-sm text-label-sm text-on-surface-variant">{hint}</p>
      ) : null}
    </div>
  )
}
