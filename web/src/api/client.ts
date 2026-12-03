import axios, { isAxiosError } from 'axios'
import type { ActionType, GameState, HandState, MoveResult, User } from './types'

const HTTP_UNAUTHORIZED = 401

export const http = axios.create({ baseURL: '/api', withCredentials: true })

export async function fetchMe(): Promise<User | null> {
  try {
    return (await http.get<User>('/auth/me')).data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === HTTP_UNAUTHORIZED) return null

    throw error
  }
}

export const login = (userNameOrEmail: string, password: string) =>
  http.post<User>('/auth/login', { userNameOrEmail, password }).then((response) => response.data)

export const register = (userName: string, email: string, password: string) =>
  http.post<User>('/auth/register', { userName, email, password }).then((response) => response.data)

export const guest = () => http.post<User>('/auth/guest').then((response) => response.data)

export const logout = () => http.post('/auth/logout')

export const fetchHand = () => http.get<HandState>('/game/hand').then((response) => response.data)

/** Move one of my knights to a tile, paying with the cards played. The server discards them, gives the Loot on the tile and redraws. */
export const moveKnight = (hero: string, tile: number, slugs: string[]) =>
  http.post<MoveResult>('/game/move', { hero, tile, slugs }).then((response) => response.data)

export const fetchGame = () => http.get<GameState>('/game').then((response) => response.data)

export const joinGame = () => http.post<GameState>('/game/join').then((response) => response.data)

export const leaveGame = () => http.post<GameState>('/game/leave').then((response) => response.data)

export const pickHero = (slug: string) => http.put<GameState>(`/game/heroes/${slug}`).then((response) => response.data)

export const unpickHero = (slug: string) => http.delete<GameState>(`/game/heroes/${slug}`).then((response) => response.data)

export const startGame = () => http.post<GameState>('/game/start').then((response) => response.data)

export const endGame = () => http.post<GameState>('/game/end').then((response) => response.data)

/** Turns an API error (plain message or validation problem) into one readable sentence. */
export function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined

    if (data?.message) return data.message

    if (data?.errors) return Object.values(data.errors).flat().join(' ')

    if (!error.response) return 'Cannot reach the server.'
  }

  return 'Something went wrong.'
}

/** End my turn: discard the cards listed (none is fine), then the server draws my hand back up to 5. */
export const endTurn = (discard: string[]) => http.post<MoveResult>('/game/end-turn', { discard }).then((response) => response.data)

/** Recover: play Recover cards to draw that many cards or remove that many wounds, or skip with no cards. */
export const recover = (slugs: string[], mode: 'draw' | 'wounds' | 'skip') =>
  http.post<MoveResult>('/game/recover', { slugs, mode }).then((response) => response.data)

/** One half of a fight: the cards played to Block or to Attack (none is fine). */
export const fightMonster = (phase: 'block' | 'attack', slugs: string[]) =>
  http.post<MoveResult>(`/game/${phase}`, { slugs }).then((response) => response.data)

/** A Town's free Recover. */
export const townRecover = (mode: 'draw' | 'wounds' | 'skip') => http.post<MoveResult>('/game/town', { mode }).then((response) => response.data)

/** Hire companions on offer, paying with Command cards. Empty lists hire nobody. */
export const hireCompanions = (companions: string[], slugs: string[]) =>
  http.post<MoveResult>('/game/hire', { companions, slugs }).then((response) => response.data)

/** Answer an event with one of its symbols. No cards takes the penalty. */
export const answerEvent = (type: ActionType, slugs: string[]) => http.post<MoveResult>('/game/event', { type, slugs }).then((response) => response.data)
