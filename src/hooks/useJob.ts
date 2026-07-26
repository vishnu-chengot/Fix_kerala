import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { JobWithRelations } from '@/types/domain'

const SELECT =
  '*, device:devices(*), customer:customers(*), ' +
  'assignee:profiles!repair_jobs_assigned_to_fkey(id, full_name, avatar_url), ' +
  'services:job_services(*), parts:job_parts(*), updates:job_updates(*)'

async function fetchJob(id: string): Promise<JobWithRelations> {
  const { data, error } = await supabase.from('repair_jobs').select(SELECT).eq('id', id).single()
  if (error) throw error
  const job = data as unknown as JobWithRelations
  job.services = [...(job.services ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  job.parts = [...(job.parts ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  job.updates = [...(job.updates ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  return job
}

export function useJob(id: string | undefined) {
  return useQuery({
    queryKey: ['job', id],
    queryFn: () => fetchJob(id!),
    enabled: !!id,
  })
}
