import { Navigate, useLocation } from 'react-router-dom'
import { ErrorBox, Spinner } from '../components/Feedback'
import { useAuth } from './AuthContext'

/**
 * A guard at the door of a page.
 * Server not answering: say so and stay here (AuthProvider keeps trying).
 * Not logged in: go to /login, then come back here afterwards.
 * Wrong role (e.g. a student opening /instructor): go to the home page.
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading, offline, retry } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner />
  if (!user && offline) {
    return <ErrorBox message="Cannot reach the server. You are still logged in, and this page opens by itself when the server is back." onRetry={retry} />
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}
