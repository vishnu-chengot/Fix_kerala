import { useMemo, useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useInventory, useAdjustStock } from '@/hooks/useInventory'
import { inventoryIcon, currency } from '@/types/domain'
import type { PartInventory, InventoryCategory } from '@/types/database'
import { clsx } from '@/lib/clsx'

const LOW_STOCK_THRESHOLD = 5

export function Inventory() {
  const inv = useInventory()
  const adjust = useAdjustStock()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<InventoryCategory | 'All'>('All')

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
      <TopAppBar title="Inventory" />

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
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search parts or SKUs"
          className="form-input min-h-[48px] w-full rounded-full border border-surface-variant bg-surface-container-lowest pl-[48px] pr-md font-body-md text-body-md focus:border-primary-container focus:outline-none focus:ring-0"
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

                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-label-md text-label-md font-bold text-on-surface">{item.name}</h3>
                  <p className="truncate font-label-sm text-label-sm text-on-surface-variant">
                    {item.sku ?? 'No SKU'}
                    {item.location ? ` · ${item.location}` : ''}
                  </p>
                  <div className="mt-xs flex items-center gap-sm">
                    <span className="font-label-md text-label-md text-on-surface">{currency(item.price)}</span>
                    {lowStock && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-error-container px-2 py-0.5 font-label-sm text-label-sm text-on-error-container">
                        <MaterialSymbol name="warning" size={14} />
                        Low stock
                      </span>
                    )}
                  </div>
                </div>

                {/* Quantity stepper */}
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
