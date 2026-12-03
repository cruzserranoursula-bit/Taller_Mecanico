import { createContext, useContext, useMemo, useState } from 'react'
import { login as loginRequest } from '../services/authService'

const AuthContext = createContext(null)
const SESSION_KEY = 'taller-mecanico-session'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const storedSession = localStorage.getItem(SESSION_KEY)
    return storedSession ? JSON.parse(storedSession) : null
  })

  async function login(credentials) {
    const result = await loginRequest(credentials)
    const nextSession = {
      token: result.access_token,
      user: {
        username: result.username,
        fullName: result.full_name,
        role: result.role,
      },
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession))
    setSession(nextSession)
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    setSession(null)
  }

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    login,
    logout,
  }), [session])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.')
  }
  return context
}
