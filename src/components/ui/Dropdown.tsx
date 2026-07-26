import { useEffect, useRef, useState } from 'react'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from './MaterialSymbol'

export interface DropdownOption {
  value: string
  label: string
  /** Optional leading colour dot (e.g. a tailwind bg-* class for job status). */
  dotClass?: string
}

export interface DropdownProps {
  label?: string
  hint?: string
  error?: string | null
  value: string
  onChange: (value: string) => void
  options: DropdownOption[]
  placeholder?: string
  disabled?: boolean
  className?: string
  name?: string
  /** Constrain the trigger width (the menu matches the trigger). */
  buttonClassName?: string
}

/**
 * A styled select replacement: a button that matches our text inputs plus a
 * themed popover menu (native <select> can't be styled cross-browser). Closes on
 * outside click, Escape, or selection.
 */
export function Dropdown({
  label,
  hint,
  error,
  value,
  onChange,
  options,
  placeholder = 'Select…',
  disabled,
  className,
  name,
  buttonClassName,
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selected = options.find((o) => o.value === value)

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={clsx('space-y-xs', className)}>
      {label && (
        <span className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
          {label}
        </span>
      )}

      <div ref={ref} className="relative">
        <button
          type="button"
          name={name}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={clsx(
            'flex min-h-[48px] w-full items-center justify-between gap-sm rounded-lg border bg-surface-container-lowest px-md text-left font-body-md text-body-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container disabled:opacity-50',
            error ? 'border-error' : open ? 'border-primary-container' : 'border-outline-variant',
            buttonClassName,
          )}
        >
          <span className={clsx('flex min-w-0 items-center gap-sm', !selected && 'text-surface-dim')}>
            {selected?.dotClass && <span className={clsx('h-2.5 w-2.5 shrink-0 rounded-full', selected.dotClass)} />}
            <span className="truncate">{selected ? selected.label : placeholder}</span>
          </span>
          <MaterialSymbol
            name="expand_more"
            className={clsx('shrink-0 text-on-surface-variant transition-transform', open && 'rotate-180')}
          />
        </button>

        {open && (
          <ul
            role="listbox"
            className="absolute z-[80] mt-1 max-h-64 w-full overflow-auto rounded-lg border border-outline-variant bg-surface-container-lowest p-1 shadow-lg"
          >
            {options.map((opt) => {
              const active = opt.value === value
              return (
                <li key={opt.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChange(opt.value)
                      setOpen(false)
                    }}
                    className={clsx(
                      'flex w-full items-center gap-sm rounded-md px-md py-sm text-left font-body-md text-body-md transition-colors',
                      active
                        ? 'bg-primary-container/15 font-bold text-primary'
                        : 'text-on-surface hover:bg-surface-container-low',
                    )}
                  >
                    {opt.dotClass && <span className={clsx('h-2.5 w-2.5 shrink-0 rounded-full', opt.dotClass)} />}
                    <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    {active && <MaterialSymbol name="check" size={18} className="shrink-0 text-primary" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {error ? (
        <p className="font-label-sm text-label-sm text-error">{error}</p>
      ) : hint ? (
        <p className="font-label-sm text-label-sm text-on-surface-variant">{hint}</p>
      ) : null}
    </div>
  )
}
