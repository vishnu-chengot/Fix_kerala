import { useMemo, useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Dropdown } from '@/components/ui/Dropdown'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Input'
import { useInventory, useAdjustStock, useAddPart, useUpdatePart, useReportDefective, type PartInput, type PartInventoryRow } from '@/hooks/useInventory'
import { inventoryIcon, currency } from '@/types/domain'
import type { PartInventory, InventoryCategory } from '@/types/database'
import { useAuth } from '@/hooks/useAuth'
import { can } from '@/lib/permissions'
import { clsx } from '@/lib/clsx'

const LOW_STOCK_THRESHOLD = 5
const ALL_CATEGORIES: InventoryCategory[] = ['Screens', 'Batteries', 'Charge Ports', 'Logic Boards', 'Cameras', 'Other']

export function Inventory() {
  const inv = useInventory()
  const adjust = useAdjustStock()
  const { role } = useAuth()
  const canManage = can(role, 'manageInventory') // owner/manager: edit catalog + stock
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<InventoryCategory | 'All'>('All')
  // null = closed, 'new' = add form, PartInventory = edit that part.
  const [editing, setEditing] = useState<PartInventory | 'new' | null>(null)
  const [reporting, setReporting] = useState<PartInventoryRow | null>(null)

  const items = inv.data ?? []

  const categories = useMemo(() => {
    const set = new Set<InventoryCategory>()
    for (const item of items) set.add(item.category)
    return Array.from(set)
  }, [items])

  const totalUnits = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        (item.sku?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [items, search, category])

  function changeQuantity(item: PartInventory, delta: number) {
    const next = Math.max(0, item.quantity + delta)
    if (next === item.quantity) return
    adjust.mutate({ id: item.id, quantity: next })
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar
        title="Inventory"
        actions={
          canManage ? (
            <button
              aria-label="Add part"
              onClick={() => setEditing('new')}
              className="flex h-10 w-10 items-center justify-center rounded-full text-primary active:scale-95"
            >
              <MaterialSymbol name="add" />
            </button>
          ) : undefined
        }
      />

      {editing && (
        <PartForm part={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}

      {reporting && (
        <ReportDefectiveForm part={reporting} onClose={() => setReporting(null)} />
      )}

      {/* Header */}
      <section className="mb-lg mt-md flex items-start justify-between gap-md">
        <div>
          <h2 className="font-display-lg text-display-lg text-on-surface">Inventory</h2>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            {items.length} item{items.length === 1 ? '' : 's'} · {totalUnits} unit{totalUnits === 1 ? '' : 's'} in stock
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-surface-container-high px-3 py-1 font-label-md text-label-md text-on-surface-variant">
          {items.length} Parts
        </span>
      </section>

      {/* Search */}
      <div className="relative mb-lg">
        <span className="pointer-events-none absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant">
          <MaterialSymbol name="search" />
        </span>
        <input
          type="search"
          inputMode="search"
          enterKeyHint="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search parts or SKUs"
          className="form-input min-h-[48px] w-full rounded-full border border-surface-variant bg-surface-container-lowest pl-[48px] pr-md font-body-md text-body-md focus:border-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container"
        />
      </div>

      {/* Category filter chips */}
      <section className="no-scrollbar -mx-container-margin mb-lg flex gap-sm overflow-x-auto px-container-margin">
        <CategoryChip
          label="All"
          active={category === 'All'}
          onClick={() => setCategory('All')}
        />
        {categories.map((cat) => (
          <CategoryChip
            key={cat}
            label={cat}
            active={category === cat}
            onClick={() => setCategory(cat)}
          />
        ))}
      </section>

      {/* List */}
      {inv.isLoading ? (
        <PageLoader />
      ) : inv.isError ? (
        <ErrorState message="Couldn't load inventory." />
      ) : filtered.length > 0 ? (
        <div className="space-y-sm">
          {filtered.map((item) => {
            const lowStock = item.quantity <= LOW_STOCK_THRESHOLD
            return (
              <div
                key={item.id}
                className="flex items-center gap-md rounded-xl border border-outline-variant bg-surface-container-lowest p-md"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
                  <MaterialSymbol name={inventoryIcon(item.category)} />
                </div>

                <button
                  type="button"
                  onClick={canManage ? () => setEditing(item) : undefined}
                  disabled={!canManage}
                  className={clsx('min-w-0 flex-1 text-left', canManage && 'active:opacity-70')}
                  aria-label={canManage ? `Edit ${item.name}` : item.name}
                >
                  <h3 className="truncate font-label-md text-label-md font-bold text-on-surface">{item.name}</h3>
                  <p className="truncate font-label-sm text-label-sm text-on-surface-variant">
                    {item.sku ?? 'No SKU'}
                    {item.location ? ` · ${item.location}` : ''}
                    {item.creator?.full_name ? ` · by ${item.creator.full_name.split(' ')[0]}` : ''}
                  </p>
                  <div className="mt-xs flex flex-wrap items-center gap-x-sm gap-y-1">
                    <span className="font-label-md text-label-md text-on-surface">{currency(item.price)}</span>
                    {lowStock && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-error-container px-2 py-0.5 font-label-sm text-[11px] font-bold text-on-error-container">
                        <MaterialSymbol name="warning" size={13} filled />
                        Low
                      </span>
                    )}
                  </div>
                </button>

                {/* Report defective */}
                <button
                  aria-label={`Report ${item.name} defective`}
                  onClick={() => setReporting(item)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors active:scale-95 hover:text-error"
                >
                  <MaterialSymbol name="report" size={20} />
                </button>

                {/* Quantity — editable stepper for managers, read-only otherwise */}
                {canManage ? (
                  <div className="flex shrink-0 items-center gap-sm">
                    <button
                      aria-label={`Decrease ${item.name}`}
                      disabled={item.quantity === 0 || adjust.isPending}
                      onClick={() => changeQuantity(item, -1)}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant text-on-surface transition-transform active:scale-95 disabled:opacity-40"
                    >
                      <MaterialSymbol name="remove" size={20} />
                    </button>
                    <span
                      className={clsx(
                        'w-8 text-center font-headline-sm text-headline-sm font-bold',
                        lowStock ? 'text-primary-container' : 'text-on-surface',
                      )}
                    >
                      {item.quantity}
                    </span>
                    <button
                      aria-label={`Increase ${item.name}`}
                      disabled={adjust.isPending}
                      onClick={() => changeQuantity(item, 1)}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container transition-transform active:scale-95 disabled:opacity-40"
                    >
                      <MaterialSymbol name="add" size={20} />
                    </button>
                  </div>
                ) : (
                  <div className="flex shrink-0 flex-col items-center">
                    <span className={clsx('font-headline-sm text-headline-sm font-bold', lowStock ? 'text-primary-container' : 'text-on-surface')}>
                      {item.quantity}
                    </span>
                    <span className="font-label-sm text-[10px] uppercase tracking-wider text-on-surface-variant">in stock</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-sm rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-md py-xl text-center">
          <MaterialSymbol
            name={search || category !== 'All' ? 'search_off' : 'inventory_2'}
            className="text-on-surface-variant"
            size={48}
          />
          <h4 className="font-headline-sm text-headline-sm text-on-surface">
            {search || category !== 'All' ? 'No matching parts' : 'No parts in stock'}
          </h4>
          <p className="max-w-xs font-body-md text-body-md text-on-surface-variant">
            {search || category !== 'All'
              ? 'Try a different search term or category.'
              : 'Add parts to your inventory to track stock levels.'}
          </p>
        </div>
      )}
    </AppShell>
  )
}

function PartForm({ part, onClose }: { part: PartInventory | null; onClose: () => void }) {
  const add = useAddPart()
  const update = useUpdatePart()
  const [form, setForm] = useState<PartInput>({
    category: part?.category ?? 'Screens',
    name: part?.name ?? '',
    sku: part?.sku ?? '',
    quantity: part?.quantity ?? 0,
    price: part?.price ?? 0,
    location: part?.location ?? '',
  })
  const busy = add.isPending || update.isPending
  const err = (add.error ?? update.error) as Error | null

  function set<K extends keyof PartInput>(key: K, value: PartInput[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (part) await update.mutateAsync({ id: part.id, patch: form })
    else await add.mutateAsync(form)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-0 md:items-center md:p-md" onClick={onClose}>
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-surface p-lg md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-md flex items-center justify-between">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">{part ? 'Edit part' : 'Add part'}</h3>
          <button aria-label="Close" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant active:scale-95">
            <MaterialSymbol name="close" />
          </button>
        </div>
        <form className="space-y-md" onSubmit={submit}>
          <Input label="Part name" name="name" value={form.name} onChange={(e) => set('name', e.target.value)} required autoFocus />
          <Dropdown
            label="Category"
            name="category"
            value={form.category}
            onChange={(v) => set('category', v as InventoryCategory)}
            options={ALL_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <div className="grid grid-cols-2 gap-md">
            <Input label="Price" name="price" type="number" inputMode="decimal" min={0} step="0.01" placeholder="0.00" value={form.price || ''} onChange={(e) => set('price', Number(e.target.value))} required />
            <Input label="Quantity" name="quantity" type="number" inputMode="numeric" min={0} step="1" placeholder="0" value={form.quantity || ''} onChange={(e) => set('quantity', Number(e.target.value))} required />
          </div>
          <Input label="SKU" name="sku" value={form.sku ?? ''} onChange={(e) => set('sku', e.target.value)} placeholder="Optional" autoComplete="off" />
          <Input label="Location" name="location" value={form.location ?? ''} onChange={(e) => set('location', e.target.value)} placeholder="e.g. A1-03" autoComplete="off" />
          {err && (
            <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">{err.message}</p>
          )}
          <div className="flex gap-sm pt-sm">
            <Button type="button" variant="secondary" fullWidth onClick={onClose}>Cancel</Button>
            <Button type="submit" fullWidth loading={busy} icon="save">{part ? 'Save' : 'Add part'}</Button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ReportDefectiveForm({ part, onClose }: { part: PartInventoryRow; onClose: () => void }) {
  const report = useReportDefective()
  const [quantity, setQuantity] = useState(1)
  const [reason, setReason] = useState('')
  const busy = report.isPending
  const err = report.error as Error | null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    await report.mutateAsync({ part, quantity, reason })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 md:items-center md:p-md" onClick={onClose}>
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-surface p-lg md:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-md flex items-center justify-between">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Report defective stock</h3>
          <button aria-label="Close" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant active:scale-95">
            <MaterialSymbol name="close" />
          </button>
        </div>

        <div className="mb-md flex items-center gap-md rounded-lg border border-outline-variant bg-surface-container-lowest p-md">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-error-container text-on-error-container">
            <MaterialSymbol name="report" filled />
          </div>
          <div className="min-w-0">
            <p className="truncate font-label-md text-label-md font-bold text-on-surface">{part.name}</p>
            <p className="font-label-sm text-label-sm text-on-surface-variant">{part.quantity} in stock</p>
          </div>
        </div>

        <form className="space-y-md" onSubmit={submit}>
          <Input
            label="Defective quantity"
            name="defective_qty"
            type="number"
            inputMode="numeric"
            min={1}
            max={part.quantity}
            step="1"
            placeholder="1"
            value={quantity || ''}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            hint={`Removed from stock (max ${part.quantity})`}
            required
          />
          <Textarea
            label="Reason"
            name="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. dead on arrival, cracked on inspection…"
          />
          {err && (
            <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">{err.message}</p>
          )}
          <div className="flex gap-sm pt-sm">
            <Button type="button" variant="secondary" fullWidth onClick={onClose}>Cancel</Button>
            <Button type="submit" fullWidth loading={busy} icon="report">Report &amp; remove</Button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CategoryChip({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'flex flex-shrink-0 items-center whitespace-nowrap rounded-full px-4 py-2 font-label-md text-label-md transition-all active:scale-95',
        active
          ? 'bg-primary-container text-on-primary'
          : 'border border-outline-variant bg-surface-container-lowest text-on-surface',
      )}
    >
      {label}
    </button>
  )
}
