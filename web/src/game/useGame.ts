import { useQuery } from '@tanstack/react-query'
import { fetchGame } from '../api/client'

export const gameKey = ['game'] as const

/** The current game (lobby or started). Kept fresh by useGameLive. */
export function useGame() {
  return useQuery({ queryKey: gameKey, queryFn: fetchGame, retry: 30, retryDelay: 1000 })
}
