import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const localApi = Platform.OS === 'android' ? 'http://10.0.2.2:8787' : 'http://localhost:8787'
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || localApi).replace(/\/$/, '')
const TOKEN_KEY = 'pawssible.access-token.v1'

export type User = { id: number; email: string; full_name: string; role: 'owner' | 'provider' | 'admin'; active: number }
export type Pet = { id: number; owner_id: number; name: string; species: string; breed: string; birthdate?: string | null; sex?: string | null; weight?: number | null; notes?: string }
export type Service = { id: number; name: string; description: string; price: number; duration_minutes: number }
export type Schedule = { weekday: number; opens: string; closes: string; slot_minutes: number; break_start?: string | null; break_end?: string | null }
export type Provider = { id: number; business_name: string; address: string; municipality: string; province: string; category: string; description: string; phone: string; rating: number | null; review_count: number; services: Service[]; schedules: Schedule[] }
export type Appointment = { id: number; reference: string; owner_id: number; provider_id: number; service_id: number; pet_id: number; starts_at: string; ends_at: string; status: 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed'; notes: string; service: string; business_name: string }
export type Notification = { id: number; title: string; body: string; read_at: string | null; created_at: string }
type Session = { token: string; user: User }

export async function saveToken(token: string) { await SecureStore.setItemAsync(TOKEN_KEY, token) }
export async function clearToken() { await SecureStore.deleteItemAsync(TOKEN_KEY) }
export async function readToken() { return SecureStore.getItemAsync(TOKEN_KEY) }

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await readToken()
  const headers = new Headers(options.headers)
  if (options.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let response: Response
  try { response = await fetch(`${API_URL}/api${path}`, { ...options, headers }) }
  catch { throw new Error(`Hindi maabot ang Pawssible server sa ${API_URL}. Tingnan ang API address at tiyaking bukas ang server.`) }
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || `Hindi natuloy ang request (${response.status}).`)
  return result as T
}

export async function signIn(email: string, password: string) {
  const result = await request<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  await saveToken(result.token)
  return result.user
}

export async function signUp(fullName: string, email: string, password: string) {
  const result = await request<Session>('/auth/register', { method: 'POST', body: JSON.stringify({ fullName, email, password }) })
  await saveToken(result.token)
  return result.user
}
