/** Centralized client for the persistent Pawssible API. */
const TOKEN_KEY = 'pawssible.session.v1'
const API_ROOT = '/api'

export type Session = { token: string; user: { id: number; email: string; full_name: string; role: 'owner' | 'provider' | 'admin'; active: number } }
export type ProviderApplication = { ownerName: string; businessName: string; email: string; password: string; phone: string; address: string; municipality: string; category: string; description: string }

export function readSession(): Session | null {
  try {
    const value = sessionStorage.getItem(TOKEN_KEY)
    return value ? JSON.parse(value) as Session : null
  } catch { return null }
}

export function clearSession() { sessionStorage.removeItem(TOKEN_KEY) }

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const session = readSession()
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  if (session?.token) headers.set('Authorization', `Bearer ${session.token}`)
  const response = await fetch(`${API_ROOT}${path}`, { ...options, headers })
  const value = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(value.error || `Request failed (${response.status})`)
  return value as T
}

export async function register(fullName: string, email: string, password: string) {
  const session = await api<Session>('/auth/register', { method: 'POST', body: JSON.stringify({ fullName, email, password }) })
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify(session))
  return session
}

export async function login(email: string, password: string) {
  const session = await api<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify(session))
  return session
}

export async function registerProvider(application: ProviderApplication) {
  const session = await api<Session>('/provider-applications', { method: 'POST', body: JSON.stringify(application) })
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify(session))
  return session
}

