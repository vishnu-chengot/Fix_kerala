import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { clsx } from '@/lib/clsx'
import { MaterialSymbol } from './MaterialSymbol'

export interface ComboboxProps {
  label?: string
  hint?: string
  error?: string | null
  value: string
  onChange: (value: string) => void
  /** Suggestion list. The field is free-text: any typed value is accepted. */
  options: string[]
  placeholder?: string
  disabled?: boolean
  className?: string
  name?: string
  id?: string
  onBlur?: () => void
  /** Cap the number of suggestions shown while typing. */
  maxSuggestions?: number
}

/**
 * A creatable autocomplete: a text input backed by a suggestion popover. Users
 * can pick an existing option or keep typing to enter (create) a new value —
 * the field always holds whatever free text is typed. Filtering is
 * case-insensitive; when the text matches nothing an "Add …" row commits it.
 */
export function Combobox({
  label,
  hint,
  error,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  className,
  name,
  id,
  onBlur,
  maxSuggestions = 8,
}: ComboboxProps) {
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const wrapRef = useRef<HTMLDivElement>(null)
  const autoId = useId()
  const inputId = id ?? name ?? autoId

  const query = value.trim().toLowerCase()
  const filtered = useMemo(() => {
    const seen = new Set<string>()
    const uniq = options.filter((o) => {
      const k = o.toLowerCase()
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
    const matches = query
      ? uniq.filter((o) => o.toLowerCase().includes(query))
      : uniq
    return matches.slice(0, maxSuggestions)
  }, [options, query, maxSuggestions])

  // Offer to "create" only when there's text that doesn't already exist verbatim.
  const exactMatch = options.some((o) => o.toLowerCase() === query)
  const showCreate = query.length > 0 && !exactMatch
  const rows = filtered.length + (showCreate ? 1 : 0)

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
        onBlur?.()
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open, onBlur])

  useEffect(() => {
    setHighlight(0)
  }, [value, open])

  function commit(v: string) {
    onChange(v)
    setOpen(false)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) setOpen(true)
      else setHighlight((h) => Math.min(h + 1, rows - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Enter') {
      if (open && rows > 0) {
        e.preventDefault()
        if (highlight < filtered.length) commit(filtered[highlight])
        else commit(value.trim())
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className={clsx('space-y-xs', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant"
        >
          {label}
        </label>
      )}

      <div ref={wrapRef} className="relative">
        <input
          id={inputId}
          name={name}
          disabled={disabled}
          value={value}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value)
            if (!open) setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            // Let a click on an option register before we report blur.
            window.setTimeout(() => onBlur?.(), 120)
          }}
          className={clsx(
            'form-input block min-h-[48px] w-full rounded-lg border bg-surface-container-lowest px-md pr-[40px] font-body-md text-body-md text-on-surface placeholder:text-surface-dim transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container disabled:opacity-50',
            error
              ? 'border-error focus:border-error focus-visible:ring-error'
              : open
                ? 'border-primary-container'
                : 'border-outline-variant focus:border-primary-container',
          )}
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Toggle suggestions"
          onClick={() => setOpen((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant"
        >
          <MaterialSymbol name="expand_more" className={clsx('transition-transform', open && 'rotate-180')} />
        </button>

        {open && rows > 0 && (
          <ul
            role="listbox"
            className="absolute z-[80] mt-1 max-h-64 w-full overflow-auto rounded-lg border border-outline-variant bg-surface-container-lowest p-1 shadow-lg"
          >
            {filtered.map((opt, i) => {
              const active = i === highlight
              const isValue = opt.toLowerCase() === query
              return (
                <li key={opt}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => commit(opt)}
                    className={clsx(
                      'flex w-full items-center gap-sm rounded-md px-md py-sm text-left font-body-md text-body-md transition-colors',
                      active ? 'bg-primary-container/15 text-primary' : 'text-on-surface hover:bg-surface-container-low',
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{opt}</span>
                    {isValue && <MaterialSymbol name="check" size={18} className="shrink-0 text-primary" />}
                  </button>
                </li>
              )
            })}
            {showCreate && (
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={highlight === filtered.length}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setHighlight(filtered.length)}
                  onClick={() => commit(value.trim())}
                  className={clsx(
                    'flex w-full items-center gap-sm rounded-md px-md py-sm text-left font-body-md text-body-md transition-colors',
                    highlight === filtered.length
                      ? 'bg-primary-container/15 text-primary'
                      : 'text-primary hover:bg-surface-container-low',
                  )}
                >
                  <MaterialSymbol name="add" size={18} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate">
                    Add “{value.trim()}”
                  </span>
                </button>
              </li>
            )}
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