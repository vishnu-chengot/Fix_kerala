import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TrackingPayload } from '@/types/database'

async function fetchTracking(token: string): Promise<TrackingPayload | null> {
  const { data, error } = await supabase.rpc('track_repair', { p_token: token })
  if (error) throw error
  // The RPC returns null when no job matches the token.
  return (data as TrackingPayload | null) ?? null
}

/** Public, unauthenticated customer tracking by opaque token. */
export function useTracking(token: string | undefined) {
  return useQuery({
    queryKey: ['tracking', token],
    queryFn: () => fetchTracking(token!),
    enabled: !!token,
  })
}

export interface FeedbackInput {
  token: string
  rating: number
  comment: string
  customer_name: string
}

/** Public feedback submission from the tracking page (token authorizes). */
export function useSubmitFeedback() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ token, rating, comment, customer_name }: FeedbackInput) => {
      const { error } = await supabase.rpc('submit_feedback', {
        p_token: token,
        p_rating: rating,
        p_comment: comment,
        p_customer_name: customer_name,
      })
      if (error) throw error
    },
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ['tracking', vars.token] }),
  })
}
