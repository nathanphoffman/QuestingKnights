import axios, { isAxiosError } from 'axios'
import type { MonsterCardData, User } from './types'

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

export const fetchHand = (size = 7) =>
  http.get<MonsterCardData[]>('/cards/hand', { params: { size } }).then((r) => r.data)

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
