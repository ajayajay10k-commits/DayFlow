import { useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import { AuthContext } from './context.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api('/auth/me')
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch((error) => {
        if (error.status !== 401) console.error('Could not restore the Dayflow session:', error)
      })
      .finally(() => setLoading(false))
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    async signIn(credentials) {
      const result = await api('/auth/login', { method: 'POST', body: JSON.stringify(credentials) })
      setUser(result.user)
    },
    async signUp(details) {
      const result = await api('/auth/register', { method: 'POST', body: JSON.stringify(details) })
      setUser(result.user)
    },
    async signOut() {
      await api('/auth/logout', { method: 'POST' })
      setUser(null)
    },
  }), [user, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
