import { useQuery } from '@tanstack/react-query'
import { fetchMe } from '../api/client'
import { RETRY_ATTEMPTS, RETRY_DELAY_MS } from '../game/constants'

export const meKey = ['me'] as const

/** `data` is the signed-in user, or null when signed out. */
export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: fetchMe,
    staleTime: Infinity,
    // fetchMe turns "not logged in" (401) into null, so an error here means the server could not be reached
    // (e.g. the API is still starting). Keep trying for a while instead of treating it as logged out.
    retry: RETRY_ATTEMPTS,
    retryDelay: RETRY_DELAY_MS,
  })
}
