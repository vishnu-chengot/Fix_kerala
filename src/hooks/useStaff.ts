import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Profile, Role } from '@/types/database'

/** All staff in the caller's company (RLS scopes the result). */
export function useStaff() {
  return useQuery({
    queryKey: ['staff'],
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as Profile[]
    },
  })
}

export interface NewStaffInput {
  full_name: string
  email: string
  temp_password: string
  role: Role
  /** Super-admin only: the company the new owner belongs to. */
  company_id?: string
}

/** Provision a staff account via the create-staff-user edge function. */
export function useCreateStaff() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: NewStaffInput) => {
      const { data, error } = await supabase.functions.invoke('create-staff-user', {
        body: input,
      })
      if (error) {
        // A non-2xx response carries the JSON {error} body on error.context.
        let msg = error.message
        const ctx = (error as { context?: { json?: () => Promise<{ error?: string }> } }).context
        if (ctx?.json) {
          try {
            const body = await ctx.json()
            if (body?.error) msg = body.error
          } catch { /* keep generic message */ }
        }
        throw new Error(msg)
      }
      if ((data as { error?: string })?.error) throw new Error((data as { error: string }).error)
      return data as { user_id: string; email: string; role: Role }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  })
}

/** Change a co-worker's role (owner/manager only, enforced by RLS). */
export function useUpdateStaffRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: Role }) => {
      const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  })
}
