import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { tokens } from '../lib/api'
import { AuthContext } from './AuthContext'

/**
 * Remembers who is logged in. Like a receptionist: on page load it checks
 * whether you still have a valid badge (token), and asks /me/ who you are.
 */
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null) // { id, username, first_name, last_name, email, role }
  const [loading, setLoading] = useState(Boolean(tokens.access))

  // On first load: if we have a token, find out who it belongs to
  useEffect(() => {
    if (!tokens.access) return
    api.get('/me/')
      .then((res) => setUser(res.data))
      .catch(() => tokens.clear())
      .finally(() => setLoading(false))
  }, [])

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
    setUser(me.data)
    return me.data
  }, [])

  const register = useCallback(async (form) => {
    await api.post('/auth/register/', form)
    return login(form.username, form.password)
  }, [login])

  const logout = useCallback(() => {
    tokens.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
