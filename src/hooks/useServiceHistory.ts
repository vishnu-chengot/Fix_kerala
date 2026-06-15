import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Warranty } from '@/types/database'
import type { JobListItem } from '@/types/domain'

async function fetchWarranties(): Promise<Warranty[]> {
  const { data, error } = await supabase
    .from('warranties')
    .select('*')
    .order('expires_on', { ascending: true })
  if (error) throw error
  return (data ?? []) as Warranty[]
}

export function useWarranties() {
  return useQuery({ queryKey: ['warranties'], queryFn: fetchWarranties })
}

const SELECT = '*, device:devices(model,device_type,brand), customer:customers(full_name)'

async function fetchHistory(): Promise<JobListItem[]> {
  const { data, error } = await supabase
    .from('repair_jobs')
    .select(SELECT)
    .in('status', ['completed', 'ready_for_pickup', 'canceled'])
    .order('updated_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as JobListItem[]
}

export function useServiceHistory() {
  return useQuery({ queryKey: ['service-history'], queryFn: fetchHistory })
}
