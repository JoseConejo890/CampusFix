import type { UserAccount } from '~/types/incidents'

interface Session {
  token: string
  user: UserAccount
}

interface AuthResponse {
  token?: string
  user?: UserAccount
  error?: string
}

const STORAGE_KEY = 'campusfix.session'

export function useAuth() {
  const apiBase = String(useRuntimeConfig().public.apiBase).replace(/\/+$/, '')
  const session = useState<Session | null>('auth-session', () => null)
  const isRestoring = useState('auth-restoring', () => true)
  const restoreError = useState('auth-restore-error', () => '')
  const user = computed(() => session.value?.user ?? null)

  function saveSession(value: Session | null) {
    session.value = value
    if (import.meta.client) {
      try {
        if (value) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
        } else {
          localStorage.removeItem(STORAGE_KEY)
        }
      } catch {
        // Session persistence can be unavailable in the browser.
      }
    }
  }

  function logout() {
    saveSession(null)
    restoreError.value = ''
  }

  function authHeaders(): Record<string, string> {
    return session.value ? { Authorization: `Bearer ${session.value.token}` } : {}
  }

  async function authFetch(path: string, options: RequestInit = {}) {
    const token = session.value?.token
    const headers = new Headers(options.headers)
    for (const [key, value] of Object.entries(authHeaders())) {
      headers.set(key, value)
    }
    const response = await fetch(`${apiBase}${path}`, { ...options, headers })
    if (response.status === 401 && token && session.value?.token === token) {
      logout()
    }
    return response
  }

  async function readResponse(response: Response): Promise<AuthResponse> {
    return await response.json().catch(() => ({})) ?? {}
  }

  async function restoreSession() {
    isRestoring.value = true
    restoreError.value = ''

    try {
      let token: unknown
      try {
        token = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')?.token
      } catch {
        saveSession(null)
      }
      if (typeof token !== 'string' || !token) return

      const response = await fetch(`${apiBase}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      if (response.status === 401) {
        logout()
        return
      }
      const payload = await readResponse(response)
      if (!response.ok || !payload.user) throw new Error()
      saveSession({ token, user: payload.user })
    } catch {
      restoreError.value = 'No se pudo comprobar tu sesión. Intenta de nuevo.'
    } finally {
      isRestoring.value = false
    }
  }

  async function login(email: string, password: string) {
    const response = await fetch(`${apiBase}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
    }).catch(() => { throw new Error('No se pudo conectar con la API.') })
    const payload = await readResponse(response)
    if (!response.ok || !payload.token || !payload.user) {
      throw new Error(payload.error || 'No se pudo iniciar sesión.')
    }
    saveSession({ token: payload.token, user: payload.user })
  }

  async function changePassword(currentPassword: string, newPassword: string) {
    const token = session.value?.token
    if (!token) throw new Error('Inicia sesión para cambiar tu contraseña.')

    const response = await fetch(`${apiBase}/auth/password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ currentPassword, newPassword }),
    }).catch(() => { throw new Error('No se pudo conectar con la API.') })
    const payload = await readResponse(response)

    // This endpoint also uses 401 when the current password is incorrect.
    if (response.status === 401 && payload.error === 'Authentication required' && session.value?.token === token) {
      logout()
    }
    if (!response.ok) {
      throw new Error(payload.error || 'No se pudo cambiar la contraseña.')
    }
  }

  return { user, isRestoring, restoreError, restoreSession, login, logout, changePassword, authHeaders, authFetch }
}
