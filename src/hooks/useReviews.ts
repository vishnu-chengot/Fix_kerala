import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Review } from '@/types/database'

async function fetchReviews(): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Review[]
}

export function useReviews() {
  return useQuery({ queryKey: ['reviews'], queryFn: fetchReviews })
}

export function reviewStats(reviews: Review[]) {
  if (!reviews.length) return { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] }
  const count = reviews.length
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
  const distribution = [5, 4, 3, 2, 1].map((star) => reviews.filter((r) => r.rating === star).length)
  return { average: Math.round((sum / count) * 10) / 10, count, distribution }
}
