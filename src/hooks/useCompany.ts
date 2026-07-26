import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import type { Company } from '@/types/database'

type CompanyPatch = Partial<Pick<Company, 'name' | 'currency' | 'logo_url' | 'address' | 'phone'>>

/** Update the signed-in user's company profile (owner only, enforced by RLS). */
export function useUpdateCompany() {
  const { company, refreshProfile } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (patch: CompanyPatch) => {
      if (!company) throw new Error('No company in context')
      const { error } = await supabase.from('companies').update(patch).eq('id', company.id)
      if (error) throw error
    },
    onSuccess: async () => {
      await refreshProfile() // refreshes company in context (and active currency)
      qc.invalidateQueries({ queryKey: ['jobs'] })
    },
  })
}
