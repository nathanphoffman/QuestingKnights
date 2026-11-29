import { useQuery } from '@tanstack/react-query'
import { fetchMe } from '../api/client'

export const meKey = ['me'] as const

/** `data` is the signed-in user, or null when signed out. */
export function useMe() {
  return useQuery({ queryKey: meKey, queryFn: fetchMe, staleTime: Infinity, retry: false })
}
