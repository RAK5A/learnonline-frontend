import axios from 'axios'

// The Django API address, from frontend/.env
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api'
// The Django admin lives next to the API: http://127.0.0.1:8000/admin/
export const ADMIN_URL = API_URL.replace(/\/api\/?$/, '/admin/')
// The Django server's address without /api, e.g. http://127.0.0.1:8000
const SERVER_URL = API_URL.replace(/\/api\/?$/, '')

/**
 * Turn a picture address from Django, like /media/covers/cpu.jpg, into a full
 * address the browser can load. Full web links (https://...) are left as they are.
 */
export function mediaUrl(path) {
  if (!path) return null
  return path.startsWith('/media/') ? SERVER_URL + path : path
}

// ---------- Token storage ----------
// access: short-lived (1 hour), sent with every request.
// refresh: long-lived (7 days), only used to get a new access token.

export const tokens = {
  get access() { return localStorage.getItem('access') },
  get refresh() { return localStorage.getItem('refresh') },
  save({ access, refresh }) {
    if (access) localStorage.setItem('access', access)
    if (refresh) localStorage.setItem('refresh', refresh)
  },
  clear() {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
  },
}

const api = axios.create({ baseURL: API_URL })

const isAuthUrl = (url = '') => url.startsWith('/auth/')

// Attach the access token to every request, except login/register/refresh.
// (That's why "who am I" lives at /me/ and not /auth/me/.)
api.interceptors.request.use((config) => {
  if (tokens.access && !isAuthUrl(config.url)) {
    config.headers.Authorization = `Bearer ${tokens.access}`
  }
  return config
})

// If several requests fail at the same moment, they share one refresh call.
let refreshing = null

function refreshAccessToken() {
  refreshing ??= axios
    .post(`${API_URL}/auth/refresh/`, { refresh: tokens.refresh })
    .then((res) => {
      tokens.save({ access: res.data.access })
      return res.data.access
    })
    .finally(() => { refreshing = null })
  return refreshing
}

// When the access token has expired (401), get a new one and retry once.
// If the refresh token has expired too, log out and retry without a token,
// so public pages (home, catalog, course page) still load.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (error.response?.status !== 401 || !original || original._retry || isAuthUrl(original.url)) {
      return Promise.reject(error)
    }
    original._retry = true

    if (tokens.refresh) {
      try {
        const access = await refreshAccessToken()
        original.headers.Authorization = `Bearer ${access}`
        return api(original)
      } catch (refreshError) {
        // Only log out when the server refused the refresh token. If it is off or
        // has a problem, the login may still be fine, so keep it.
        const status = refreshError.response?.status
        if (!(status >= 400 && status < 500)) return Promise.reject(refreshError)
      }
    }
    if (!tokens.access && !tokens.refresh) return Promise.reject(error)

    tokens.clear()
    window.dispatchEvent(new Event('auth:logout')) // AuthProvider listens and clears the user
    delete original.headers.Authorization
    return api(original)
  },
)

/**
 * The first error message inside Django's answer, however deep it is, e.g.
 * { questions: { 1: { text: ["Too long."] } } } -> "Too long."
 */
export function firstMessage(value) {
  if (typeof value === 'string') return value
  if (value === null || typeof value !== 'object') return undefined
  for (const item of Object.values(value)) {
    const message = firstMessage(item)
    if (message) return message
  }
  return undefined
}

// Turn a failed request into one readable sentence for the user.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) return 'Cannot reach the server. Is Django running?'
  const data = error.response.data
  if (typeof data === 'string' || !data) return fallback
  if (data.detail) return String(data.detail)
  return firstMessage(data) ?? fallback
}

export default api
