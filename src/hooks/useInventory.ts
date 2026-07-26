import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { InventoryCategory, PartInventory } from '@/types/database'

export interface PartInput {
  category: InventoryCategory
  name: string
  sku?: string | null
  quantity: number
  price: number
  location?: string | null
}

/** Inventory row plus the resolved name of whoever added it. */
export interface PartInventoryRow extends PartInventory {
  creator?: { full_name: string } | null
}

async function fetchInventory(): Promise<PartInventoryRow[]> {
  const { data, error } = await supabase
    .from('parts_inventory')
    .select('*, creator:profiles(full_name)')
    .order('category', { ascending: true })
    .order('name', { ascending: true })
  if (error) throw error
  return (data ?? []).map((row: PartInventoryRow & { creator?: { full_name: string }[] | { full_name: string } | null }) => ({
    ...row,
    creator: Array.isArray(row.creator) ? (row.creator[0] ?? null) : row.creator ?? null,
  })) as PartInventoryRow[]
}

export function useInventory() {
  return useQuery({ queryKey: ['inventory'], queryFn: fetchInventory })
}

/** Adjust a part's stock count by a delta (e.g. +1 / -1). */
export function useAdjustStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      const { error } = await supabase
        .from('parts_inventory')
        .update({ quantity: Math.max(0, quantity) })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }),
  })
}

/** Add a new part to inventory (company_id is auto-stamped by the DB trigger). */
export function useAddPart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: PartInput) => {
      // Record who added the part for accountability.
      const { data: auth } = await supabase.auth.getUser()
      const { error } = await supabase.from('parts_inventory').insert({
        category: input.category,
        name: input.name.trim(),
        sku: input.sku?.trim() || null,
        quantity: Math.max(0, Math.round(input.quantity)),
        price: input.price,
        location: input.location?.trim() || null,
        created_by: auth.user?.id ?? null,
      })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }),
  })
}

/**
 * Report defective/damaged stock: logs a part_report and removes the affected
 * units from on-hand quantity.
 */
export function useReportDefective() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      part,
      quantity,
      reason,
    }: {
      part: PartInventory
      quantity: number
      reason: string
    }) => {
      const qty = Math.max(1, Math.round(quantity))
      const { data: auth } = await supabase.auth.getUser()
      const { error: repErr } = await supabase.from('part_reports').insert({
        part_id: part.id,
        part_name: part.name,
        reported_by: auth.user?.id ?? null,
        quantity: qty,
        reason: reason.trim() || null,
      })
      if (repErr) throw repErr
      // Decrement on-hand stock, floored at 0.
      const { error: stockErr } = await supabase
        .from('parts_inventory')
        .update({ quantity: Math.max(0, part.quantity - qty) })
        .eq('id', part.id)
      if (stockErr) throw stockErr
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }),
  })
}

/** Edit an existing part (name, sku, price, category, location, quantity). */
export function useUpdatePart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<PartInput> }) => {
      const { error } = await supabase.from('parts_inventory').update(patch).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }),
  })
}
