import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { JobListItem } from '@/types/domain'
import type { JobStatus } from '@/types/database'

const SELECT =
  '*, device:devices(model,device_type,brand), customer:customers(full_name), ' +
  'assignee:profiles!repair_jobs_assigned_to_fkey(id, full_name, avatar_url)'

export interface JobsFilter {
  statuses?: JobStatus[]
  search?: string
}

async function fetchJobs(filter: JobsFilter): Promise<JobListItem[]> {
  let q = supabase.from('repair_jobs').select(SELECT).order('updated_at', { ascending: false })
  if (filter.statuses?.length) q = q.in('status', filter.statuses)
  const { data, error } = await q
  if (error) throw error
  let rows = (data ?? []) as unknown as JobListItem[]
  if (filter.search?.trim()) {
    const s = filter.search.trim().toLowerCase()
    rows = rows.filter(
      (j) =>
        j.job_number.toLowerCase().includes(s) ||
        j.device?.model?.toLowerCase().includes(s) ||
        j.customer?.full_name?.toLowerCase().includes(s),
    )
  }
  return rows
}

export function useJobs(filter: JobsFilter = {}) {
  return useQuery({
    queryKey: ['jobs', filter],
    queryFn: () => fetchJobs(filter),
  })
}

export const ACTIVE_STATUSES: JobStatus[] = [
  'intake',
  'diagnosis',
  'awaiting_approval',
  'parts_ordered',
  'in_repair',
  'awaiting_payment',
  'delayed',
]

/** Jobs currently in the shop (not completed/canceled/picked up). */
export function useActiveJobs(search?: string) {
  return useJobs({ statuses: ACTIVE_STATUSES, search })
}
