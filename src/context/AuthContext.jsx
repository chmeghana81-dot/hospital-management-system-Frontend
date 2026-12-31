import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi, usersApi } from '../api/auth'
import { onAuthLost, tokens } from '../api/client'

const AuthContext = createContext(null)

export const ROLES = {
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  PATIENT: 'patient',
  RECEPTIONIST: 'receptionist',
}

export const STAFF_ROLES = [ROLES.ADMIN, ROLES.RECEPTIONIST]

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const signOut = useCallback(async () => {
    await authApi.logout()
    setUser(null)
  }, [])

  // The axios refresh interceptor calls this when the session is unrecoverable.
  useEffect(() => {
    onAuthLost.handler = () => setUser(null)
    return () => {
      onAuthLost.handler = () => {}
    }
  }, [])

  // Restore the session on load: the stored token is the source of truth, and
  // /users/profile/ confirms it is still valid.
  useEffect(() => {
    let cancelled = false
    async function restore() {
      if (!tokens.access) {
        setLoading(false)
        return
      }
      try {
        const profile = await usersApi.profile()
        if (!cancelled) setUser(profile)
      } catch {
        tokens.clear()
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    restore()
    return () => {
      cancelled = true
    }
  }, [])

  /**
   * `identifier` is a username, an email address or a phone number -- the
   * server works out which. `remember` decides whether the session outlives
   * the browser tab, on both sides: it picks the storage the tokens land in
   * here, and the refresh-token lifetime the server issues.
   */
  const signIn = useCallback(async ({ identifier, password, remember = false }) => {
    const data = await authApi.login({ identifier, password, remember_me: remember })
    tokens.save({ access: data.access, refresh: data.refresh, remember })
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload)
    // Someone who just filled in a registration form is on their own machine.
    tokens.save({ access: data.access, refresh: data.refresh, remember: true })
    setUser(data.user)
    return data.user
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      signIn,
      signOut,
      register,
      setUser,
      role: user?.role ?? null,
      isStaff: STAFF_ROLES.includes(user?.role),
      hasRole: (...roles) => roles.flat().includes(user?.role),
    }),
    [user, loading, signIn, signOut, register],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
