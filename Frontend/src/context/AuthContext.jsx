import { useCallback, useMemo, useState } from 'react'
import api from '../services/api.js'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children }) {
  const getStoredSession = () => {
    const storage = localStorage.getItem('koravault_token')
      ? localStorage
      : sessionStorage

    return {
      token: storage.getItem('koravault_token') || '',
      user: JSON.parse(storage.getItem('koravault_user') || 'null'),
    }
  }

  const [session] = useState(getStoredSession)
  const [user, setUser] = useState(session.user)
  const [token, setToken] = useState(session.token)

  const saveSession = useCallback((result, remember = true) => {
    const storage = remember ? localStorage : sessionStorage

    localStorage.removeItem('koravault_token')
    localStorage.removeItem('koravault_user')
    sessionStorage.removeItem('koravault_token')
    sessionStorage.removeItem('koravault_user')

    storage.setItem('koravault_token', result.token)
    storage.setItem('koravault_user', JSON.stringify(result.user))
    setToken(result.token)
    setUser(result.user)
  }, [])

  const login = useCallback(async (credentials, remember = true) => {
    const { data } = await api.post('/auth/login', credentials)
    saveSession(data, remember)
    return data
  }, [saveSession])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    saveSession(data)
    return data
  }, [saveSession])

  const logout = useCallback(() => {
    localStorage.removeItem('koravault_token')
    localStorage.removeItem('koravault_user')
    sessionStorage.removeItem('koravault_token')
    sessionStorage.removeItem('koravault_user')
    setToken('')
    setUser(null)
  }, [])

  const updateUser = useCallback((updatedUser) => {
    const storage = localStorage.getItem('koravault_token')
      ? localStorage
      : sessionStorage

    storage.setItem('koravault_user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      updateUser,
    }),
    [user, token, login, register, logout, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
