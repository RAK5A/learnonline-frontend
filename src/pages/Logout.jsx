import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Spinner } from '../components/Feedback'

/**
 * /logout: logs out, then goes to the home page.
 * It is a page of its own so that you have already left the protected page when
 * the login ends. Otherwise that page would send you to /login and remember itself
 * as the place to return to, even for the next person who logs in.
 */
export default function Logout() {
  const { user, logout } = useAuth()
  useEffect(() => { logout() }, [logout])
  return user ? <Spinner label="Logging out…" /> : <Navigate to="/" replace />
}
