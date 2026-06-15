import { useQuery } from '@tanstack/react-query'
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
