import axios, { isAxiosError } from 'axios'
import type { GameState, HandState, MoveResult, User } from './types'

export const http = axios.create({ baseURL: '/api', withCredentials: true })

export async function fetchMe(): Promise<User | null> {
  try {
    return (await http.get<User>('/auth/me')).data
  } catch (e) {
    if (isAxiosError(e) && e.response?.status === 401) return null

    throw e
  }
}

export const login = (userNameOrEmail: string, password: string) =>
  http.post<User>('/auth/login', { userNameOrEmail, password }).then((r) => r.data)

export const register = (userName: string, email: string, password: string) =>
  http.post<User>('/auth/register', { userName, email, password }).then((r) => r.data)

export const logout = () => http.post('/auth/logout')

export const fetchHand = () => http.get<HandState>('/game/hand').then((r) => r.data)

/** Move one of my knights to a tile, paying with the cards played. The server discards them, gives the Loot on the tile and redraws. */
export const moveKnight = (hero: string, tile: number, slugs: string[]) =>
  http.post<MoveResult>('/game/move', { hero, tile, slugs }).then((r) => r.data)

export const fetchGame = () => http.get<GameState>('/game').then((r) => r.data)

export const joinGame = () => http.post<GameState>('/game/join').then((r) => r.data)

export const leaveGame = () => http.post<GameState>('/game/leave').then((r) => r.data)

export const pickHero = (slug: string) => http.put<GameState>(`/game/heroes/${slug}`).then((r) => r.data)

export const unpickHero = (slug: string) => http.delete<GameState>(`/game/heroes/${slug}`).then((r) => r.data)

export const startGame = () => http.post<GameState>('/game/start').then((r) => r.data)

export const endGame = () => http.post<GameState>('/game/end').then((r) => r.data)

/** Turns an API error (plain message or validation problem) into one readable sentence. */
export function errorMessage(e: unknown): string {
  if (isAxiosError(e)) {
    const data = e.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined

    if (data?.message) return data.message

    if (data?.errors) return Object.values(data.errors).flat().join(' ')

    if (!e.response) return 'Cannot reach the server.'
  }

  return 'Something went wrong.'
}

/** End my turn: discard the cards listed (none is fine), then the server draws my hand back up to 5. */
export const endTurn = (discard: string[]) => http.post<MoveResult>('/game/end-turn', { discard }).then((r) => r.data)

/** Recover: play Recover cards to draw that many cards or remove that many wounds, or skip with no cards. */
export const recover = (slugs: string[], mode: 'draw' | 'wounds' | 'skip') =>
  http.post<MoveResult>('/game/recover', { slugs, mode }).then((r) => r.data)
