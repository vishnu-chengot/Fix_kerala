import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { DeviceType, JobStatus } from '@/types/database'

export interface IntakeInput {
  customer: { full_name: string; phone?: string; email?: string }
  device: {
    device_type: DeviceType
    brand?: string
    model: string
    color?: string
    serial_number?: string
    imei?: string
    storage?: string
  }
  issue_summary?: string
  services: { name: string; description?: string; price: number }[]
}

function genJobNumber(): string {
  // Demo-friendly, human-readable. Collisions are vanishingly unlikely at shop scale;
  // the DB unique constraint is the real guard.
  const n = Math.floor(1000 + Math.random() * 9000)
  return `RO-${n}`
}

/** Creates customer → device → repair_job (+ services) in sequence. */
export function useCreateIntake() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: IntakeInput) => {
      const { data: customer, error: cErr } = await supabase
        .from('customers')
        .insert({
          full_name: input.customer.full_name,
          phone: input.customer.phone || null,
          email: input.customer.email || null,
        })
        .select()
        .single()
      if (cErr) throw cErr

      const { data: device, error: dErr } = await supabase
        .from('devices')
        .insert({ ...input.device, customer_id: customer.id })
        .select()
        .single()
      if (dErr) throw dErr

      const total = input.services.reduce((s, x) => s + (x.price || 0), 0)
      const { data: job, error: jErr } = await supabase
        .from('repair_jobs')
        .insert({
          job_number: genJobNumber(),
          customer_id: customer.id,
          device_id: device.id,
          status: 'intake' as JobStatus,
          issue_summary: input.issue_summary || null,
          total_cost: total,
          progress_pct: 5,
        })
        .select()
        .single()
      if (jErr) throw jErr

      if (input.services.length) {
        const { error: sErr } = await supabase
          .from('job_services')
          .insert(input.services.map((s) => ({ ...s, job_id: job.id })))
        if (sErr) throw sErr
      }

      await supabase.from('job_updates').insert({ job_id: job.id, label: 'Device Received', note: 'Checked in at front desk' })
      return job
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['jobs'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })
}

export function useUpdateJobStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status, progress }: { id: string; status: JobStatus; progress?: number }) => {
      const patch: { status: JobStatus; progress_pct?: number } = { status }
      if (progress != null) patch.progress_pct = progress
      const { error } = await supabase.from('repair_jobs').update(patch).eq('id', id)
      if (error) throw error
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['job', vars.id] })
      qc.invalidateQueries({ queryKey: ['jobs'] })
    },
  })
}
