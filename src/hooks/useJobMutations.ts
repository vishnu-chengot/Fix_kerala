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
  // Charges are added later by the technician after diagnosis, so intake creates
  // the job with no line items. Kept optional for backward compatibility.
  services?: { name: string; description?: string; price: number }[]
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

      const services = input.services ?? []
      const total = services.reduce((s, x) => s + (x.price || 0), 0)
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

      if (services.length) {
        const { error: sErr } = await supabase
          .from('job_services')
          .insert(services.map((s) => ({ ...s, job_id: job.id })))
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

// --- Job editing: estimate lines, parts, notes, assignment ------------------

/** Append a timeline entry (company_id is auto-stamped from the parent job). */
async function appendUpdate(jobId: string, label: string, note?: string | null) {
  await supabase.from('job_updates').insert({ job_id: jobId, label, note: note ?? null })
}

/**
 * Recompute and persist a job's total_cost from its current line items:
 * sum(services.price) + sum(parts.quantity * unit_price). The owner price_override
 * (if set) is applied for *display*, not stored here.
 */
async function recomputeTotal(jobId: string) {
  const [{ data: services }, { data: parts }] = await Promise.all([
    supabase.from('job_services').select('price').eq('job_id', jobId),
    supabase.from('job_parts').select('quantity, unit_price').eq('job_id', jobId),
  ])
  const svcTotal = (services ?? []).reduce((s, x) => s + Number(x.price || 0), 0)
  const partTotal = (parts ?? []).reduce((s, x) => s + Number(x.quantity || 0) * Number(x.unit_price || 0), 0)
  const total = Math.round((svcTotal + partTotal) * 100) / 100
  await supabase.from('repair_jobs').update({ total_cost: total }).eq('id', jobId)
  return total
}

function useJobInvalidation() {
  const qc = useQueryClient()
  return (jobId: string) => {
    qc.invalidateQueries({ queryKey: ['job', jobId] })
    qc.invalidateQueries({ queryKey: ['jobs'] })
    qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
  }
}

/** Patch arbitrary job fields (diagnosis notes, price override, etc.). */
export function useUpdateJob() {
  const invalidate = useJobInvalidation()
  return useMutation({
    mutationFn: async ({
      id,
      patch,
      timeline,
    }: {
      id: string
      patch: Partial<{
        diagnosis_notes: string | null
        price_override: number | null
        estimated_completion: string | null
        location: string | null
        issue_summary: string | null
      }>
      timeline?: { label: string; note?: string }
    }) => {
      const { error } = await supabase.from('repair_jobs').update(patch).eq('id', id)
      if (error) throw error
      if (timeline) await appendUpdate(id, timeline.label, timeline.note)
    },
    onSuccess: (_d, vars) => invalidate(vars.id),
  })
}

/** Add an estimate line item, then recompute the job total. */
export function useAddService() {
  const invalidate = useJobInvalidation()
  return useMutation({
    mutationFn: async ({
      jobId,
      name,
      description,
      price,
    }: {
      jobId: string
      name: string
      description?: string
      price: number
    }) => {
      const { error } = await supabase
        .from('job_services')
        .insert({ job_id: jobId, name, description: description || null, price })
      if (error) throw error
      await recomputeTotal(jobId)
    },
    onSuccess: (_d, vars) => invalidate(vars.jobId),
  })
}

export function useDeleteService() {
  const invalidate = useJobInvalidation()
  return useMutation({
    mutationFn: async ({ id, jobId }: { id: string; jobId: string }) => {
      const { error } = await supabase.from('job_services').delete().eq('id', id)
      if (error) throw error
      await recomputeTotal(jobId)
    },
    onSuccess: (_d, vars) => invalidate(vars.jobId),
  })
}

/** Add a part to a job (optionally linked to an inventory item), then recompute. */
export function useAddJobPart() {
  const invalidate = useJobInvalidation()
  return useMutation({
    mutationFn: async ({
      jobId,
      part_name,
      part_number,
      part_id,
      quantity,
      unit_price,
    }: {
      jobId: string
      part_name: string
      part_number?: string | null
      part_id?: string | null
      quantity: number
      unit_price: number
    }) => {
      const { error } = await supabase.from('job_parts').insert({
        job_id: jobId,
        part_name,
        part_number: part_number || null,
        part_id: part_id || null,
        quantity,
        unit_price,
      })
      if (error) throw error
      await recomputeTotal(jobId)
      await appendUpdate(jobId, 'Part added', `${quantity}× ${part_name}`)
    },
    onSuccess: (_d, vars) => invalidate(vars.jobId),
  })
}

export function useDeleteJobPart() {
  const invalidate = useJobInvalidation()
  return useMutation({
    mutationFn: async ({ id, jobId }: { id: string; jobId: string }) => {
      const { error } = await supabase.from('job_parts').delete().eq('id', id)
      if (error) throw error
      await recomputeTotal(jobId)
    },
    onSuccess: (_d, vars) => invalidate(vars.jobId),
  })
}

/** Assign (or reassign) the repair person for a job, and log it to the timeline. */
export function useAssignJob() {
  const invalidate = useJobInvalidation()
  return useMutation({
    mutationFn: async ({
      jobId,
      userId,
      userName,
    }: {
      jobId: string
      userId: string
      userName: string
    }) => {
      const { error } = await supabase.from('repair_jobs').update({ assigned_to: userId }).eq('id', jobId)
      if (error) throw error
      await appendUpdate(jobId, 'Assigned', `Assigned to ${userName}`)
    },
    onSuccess: (_d, vars) => invalidate(vars.jobId),
  })
}
