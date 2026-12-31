import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Spinner from './Spinner'

/**
 * Gate for authenticated routes. `roles` narrows access further; a signed-in
 * user without one of them is sent to the dashboard rather than the login
 * page, since re-authenticating would not help them.
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner full label="Checking your session" />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  // Signed in but wrong role: send them to their dashboard, not the marketing
  // page — re-authenticating would not gain them access.
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />

  return children
}
