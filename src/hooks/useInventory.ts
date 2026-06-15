import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { PartInventory } from '@/types/database'

async function fetchInventory(): Promise<PartInventory[]> {
  const { data, error } = await supabase
    .from('parts_inventory')
    .select('*')
    .order('category', { ascending: true })
    .order('name', { ascending: true })
  if (error) throw error
  return (data ?? []) as PartInventory[]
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
