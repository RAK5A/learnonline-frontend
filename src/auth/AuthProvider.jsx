import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { tokens } from '../lib/api'
import { AuthContext } from './AuthContext'

const RETRY_MS = 4000

/**
 * Remembers who is logged in. Like a receptionist: on page load it checks
 * whether you still have a valid badge (token), and asks /me/ who you are.
 */
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null) // { id, username, first_name, last_name, email, role }
  const [loading, setLoading] = useState(Boolean(tokens.access))
  const [offline, setOffline] = useState(false) // we have a token, but the server didn't answer
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!tokens.access) return
    let ignore = false
    let timer
    api.get('/me/')
      .then((res) => {
        if (ignore) return
        setOffline(false)
        if (tokens.access) setUser(res.data) // unless they logged out in the meantime
      })
      .catch((err) => {
        if (ignore) return
        if (err.response?.status === 401) {
          tokens.clear() // the server says the badge is no longer valid
          setOffline(false)
        } else {
          // The server is off or has a problem. That says nothing about the badge,
          // so keep it and ask again in a few seconds.
          setOffline(true)
          timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS)
        }
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true; clearTimeout(timer) }
  }, [attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  // api.js fires this when both tokens have expired
  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener('auth:logout', onLogout)
    return () => window.removeEventListener('auth:logout', onLogout)
  }, [])

  const login = useCallback(async (username, password) => {
    const res = await api.post('/auth/login/', { username, password })
    tokens.save(res.data) // save BOTH tokens first...
    const me = await api.get('/me/') // ...then ask who we are
    setOffline(false)
    setUser(me.data)
    return me.data
  }, [])

  const register = useCallback(async (form) => {
    await api.post('/auth/register/', form)
    return login(form.username, form.password)
  }, [login])

  const logout = useCallback(() => {
    tokens.clear()
    setOffline(false)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, offline, retry, login, register, logout }),
    [user, loading, offline, retry, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
