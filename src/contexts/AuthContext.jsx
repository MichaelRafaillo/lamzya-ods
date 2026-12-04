import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import authService from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('auth_user')
    return stored ? JSON.parse(stored) : null
  })
  const [token, setToken] = useState(() => localStorage.getItem('auth_token'))
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('auth_token')))

  const persistSession = useCallback((nextUser, nextToken) => {
    setUser(nextUser)
    setToken(nextToken)
    localStorage.setItem('auth_user', JSON.stringify(nextUser))
    localStorage.setItem('auth_token', nextToken)
  }, [])

  const clearSession = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('auth_user')
    localStorage.removeItem('auth_token')
  }, [])

  const login = useCallback(async (credentials) => {
    const response = await authService.login({
      ...credentials,
      device_name: 'web',
    })

    persistSession(response.data.user, response.data.token)
    return response.data.user
  }, [persistSession])

  const logout = useCallback(async () => {
    try {
      if (token) {
        await authService.logout()
      }
    } finally {
      clearSession()
    }
  }, [clearSession, token])

  const refreshUser = useCallback(async () => {
    const currentUser = await authService.me()
    setUser(currentUser)
    localStorage.setItem('auth_user', JSON.stringify(currentUser))
    return currentUser
  }, [])

  useEffect(() => {
    let active = true

    async function bootstrap() {
      if (!token) {
        setLoading(false)
        return
      }

      try {
        const currentUser = await authService.me()
        if (active) {
          setUser(currentUser)
          localStorage.setItem('auth_user', JSON.stringify(currentUser))
        }
      } catch {
        if (active) {
          clearSession()
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    bootstrap()

    return () => {
      active = false
    }
  }, [clearSession, token])

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      refreshUser,
    }),
    [user, token, loading, login, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }

  return context
}
