import { Navigate, Outlet, useLocation } from 'react-router-dom'
import PageLoader from '../components/ui/PageLoader'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES } from '../constants/routes'

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <PageLoader label="Loading admin" />
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />
  }

  return <Outlet />
}
