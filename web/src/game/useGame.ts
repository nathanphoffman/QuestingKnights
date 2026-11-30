import { useQuery } from '@tanstack/react-query'
import { fetchGame } from '../api/client'
import { RETRY_ATTEMPTS, RETRY_DELAY_MS } from './constants'

export const gameKey = ['game'] as const

/** The current game (lobby or started). Kept fresh by useGameLive. */
export function useGame() {
  return useQuery({ queryKey: gameKey, queryFn: fetchGame, retry: RETRY_ATTEMPTS, retryDelay: RETRY_DELAY_MS })
}
