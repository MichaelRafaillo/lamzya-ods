import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { canAccessStaffApp, isDriver } from '../constants/roles'
import { homeRouteForUser, ROUTES } from '../constants/routes'

/** Staff app shell — drivers are redirected to their run page. */
export function StaffRoute() {
  const { user, loading } = useAuth()

  if (loading) return null

  if (isDriver(user)) {
    return <Navigate to={ROUTES.DRIVER_RUN} replace />
  }

  if (!canAccessStaffApp(user)) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  return <Outlet />
}

/** Driver-only shell — staff are sent to the dashboard. */
export function DriverRoute() {
  const { user, loading } = useAuth()

  if (loading) return null

  if (!isDriver(user)) {
    return <Navigate to={homeRouteForUser(user)} replace />
  }

  return <Outlet />
}

/** Post-login / catch-all home based on role. */
export function HomeRedirect() {
  const { user, loading, isAuthenticated } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900">
        <div className="text-slate-600 dark:text-slate-300">Loading...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  return <Navigate to={homeRouteForUser(user)} replace />
}
