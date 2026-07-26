import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Company, Role } from '@/types/database'

/** A user row for the super-admin Users page, with its company name resolved. */
export interface AdminUser {
  id: string
  full_name: string
  role: Role
  company_id: string | null
  created_at: string
  company: { name: string } | null
}

/** All users across every company (super-admin only; RLS enforces). */
export function useAllUsers() {
  return useQuery({
    queryKey: ['admin-users'],
    queryFn: async (): Promise<AdminUser[]> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role, company_id, created_at, company:companies(name)')
        .order('created_at', { ascending: false })
      if (error) throw error
      // PostgREST returns the embedded relation as an array or object depending
      // on cardinality; normalize to a single object | null.
      return (data ?? []).map((u) => ({
        ...u,
        company: Array.isArray(u.company) ? (u.company[0] ?? null) : u.company,
      })) as AdminUser[]
    },
  })
}

/** Change any user's role (super-admin only; RLS policy profiles_super_manage). */
export function useUpdateUserRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: Role }) => {
      const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  })
}

/** All companies on the platform (super-admin only; RLS enforces). */
export function useCompanies() {
  return useQuery({
    queryKey: ['companies'],
    queryFn: async (): Promise<Company[]> => {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as Company[]
    },
  })
}

function slugify(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
}

export interface NewCompanyInput {
  name: string
  currency: string
  phone?: string
  address?: string
}

/** Create a company (super-admin only). */
export function useCreateCompany() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: NewCompanyInput): Promise<Company> => {
      const slug = `${slugify(input.name) || 'company'}-${Math.random().toString(36).slice(2, 6)}`
      const { data, error } = await supabase
        .from('companies')
        .insert({
          name: input.name.trim(),
          slug,
          currency: input.currency,
          phone: input.phone?.trim() || null,
          address: input.address?.trim() || null,
        })
        .select()
        .single()
      if (error) throw error
      return data as Company
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['companies'] }),
  })
}
