import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export interface DashboardStats {
  inProgress: number
  awaitingParts: number
  readyForPickup: number
  total: number
}

async function fetchStats(): Promise<DashboardStats> {
  const { data, error } = await supabase.from('repair_jobs').select('status')
  if (error) throw error
  const rows = data ?? []
  return {
    total: rows.length,
    inProgress: rows.filter((r) => ['diagnosis', 'in_repair', 'awaiting_approval', 'intake'].includes(r.status)).length,
    awaitingParts: rows.filter((r) => ['parts_ordered', 'delayed'].includes(r.status)).length,
    readyForPickup: rows.filter((r) => ['ready_for_pickup', 'awaiting_payment'].includes(r.status)).length,
  }
}

export function useDashboardStats() {
  return useQuery({ queryKey: ['dashboard-stats'], queryFn: fetchStats })
}
