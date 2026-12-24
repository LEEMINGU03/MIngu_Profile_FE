import { useSyncExternalStore } from 'react'
import { createStore } from '../lib/store'

// Admin login state and requests to /admin/**. The session itself lives in an HttpOnly cookie, so this only tracks what the server said.
// expired: was logged in, but the session ended. The editor stays mounted behind the login so nothing typed is lost.
type State = { status: 'checking' | 'down' | 'out' | 'in' | 'expired' }

const API = import.meta.env.VITE_API_URL as string | undefined
const store = createStore<State>({ status: 'checking' })
export const useSession = () => useSyncExternalStore(store.subscribe, store.get)

export class ApiError extends Error {
  constructor(readonly status: number, readonly code?: string, readonly retryAfter = 0, readonly errors: { field: string; message: string }[] = []) { super(code || String(status)) }
}

const send = (path: string, init?: RequestInit) => {
  if (!API) throw new Error('VITE_API_URL is not set')
  return fetch(API + path, { ...init, credentials: 'include', signal: AbortSignal.timeout(10000) })
}

async function fail(res: Response): Promise<never> {
  const { code, errors } = await res.json().catch(() => ({}))
  if (code === 'UNAUTHORIZED') store.set({ status: ['in', 'expired'].includes(store.get().status) ? 'expired' : 'out' })
  throw new ApiError(res.status, code, Number(res.headers.get('Retry-After')) || 0, errors)
}

let csrf: { headerName: string; token: string } | null = null
async function csrfHeader() {
  if (!csrf) {
    const res = await send('/admin/csrf')
    csrf = res.ok ? await res.json() : await fail(res)
  }
  return { [csrf!.headerName]: csrf!.token }
}

export async function adminApi<T = void>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, retry = true): Promise<T> {
  const headers: Record<string, string> = method === 'GET' ? {} : await csrfHeader()
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await send(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T
  return fail(res).catch(e => {
    // the token changes with the session: get a new one and try once more
    if (e.code !== 'CSRF_INVALID' || !retry) throw e
    csrf = null
    return adminApi<T>(method, path, body, false)
  })
}

export async function checkSession() {
  try {
    await adminApi('GET', '/admin/me')
    store.set({ status: 'in' })
  } catch (e) {
    // 401 is already handled in fail(). Any other failure only matters before the page has opened.
    if (!(e instanceof ApiError && e.status === 401) && store.get().status === 'checking') store.set({ status: 'down' })
  }
}

export function retryCheck() { store.set({ status: 'checking' }); checkSession() }

export async function login(username: string, password: string) {
  await adminApi('POST', '/admin/login', { username, password })
  csrf = null
  store.set({ status: 'in' })
}

export async function logout() {
  try { await adminApi('POST', '/admin/logout') } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) throw e // 401: the session had already ended
  }
  csrf = null
  store.set({ status: 'out' })
}
