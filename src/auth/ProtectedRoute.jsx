import { Navigate, useLocation } from 'react-router-dom'
import { Spinner } from '../components/Feedback'
import { useAuth } from './AuthContext'

/**
 * A guard at the door of a page.
 * Not logged in: go to /login, then come back here afterwards.
 * Wrong role (e.g. a student opening /instructor): go to the home page.
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}
