import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import axios from 'axios'

interface AuthContextProps {
  isAuthenticated: boolean
  accessToken: string | null
  login: (username: string, password: string) => Promise<void>
  register: (username: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(
    localStorage.getItem('accessToken')
  )
  const [refreshToken, setRefreshToken] = useState<string | null>(
    localStorage.getItem('refreshToken')
  )

  const isAuthenticated = !!accessToken

  useEffect(() => {
    axios.defaults.baseURL = 'http://localhost:8000/api'
  }, [])

  useEffect(() => {
    if (accessToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
      localStorage.setItem('accessToken', accessToken)
    } else {
      delete axios.defaults.headers.common['Authorization']
      localStorage.removeItem('accessToken')
    }
  }, [accessToken])

  useEffect(() => {
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken)
    } else {
      localStorage.removeItem('refreshToken')
    }
  }, [refreshToken])

  // Auto-refresh access token on 401 and retry once
  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config
        const status = error?.response?.status
        const isAuthUrl = typeof originalRequest?.url === 'string' && originalRequest.url.includes('/auth/token')
        if (status === 401 && refreshToken && !isAuthUrl && !originalRequest?._retry) {
          try {
            originalRequest._retry = true
            const { data } = await axios.post('/auth/token/refresh/', { refresh: refreshToken })
            setAccessToken(data.access)
            originalRequest.headers = {
              ...(originalRequest.headers || {}),
              Authorization: `Bearer ${data.access}`,
            }
            return axios.request(originalRequest)
          } catch (refreshError) {
            setAccessToken(null)
            setRefreshToken(null)
          }
        }
        return Promise.reject(error)
      }
    )
    return () => {
      axios.interceptors.response.eject(interceptorId)
    }
  }, [refreshToken])

  async function login(username: string, password: string) {
    const { data } = await axios.post('/auth/token/', { username, password })
    setAccessToken(data.access)
    setRefreshToken(data.refresh)
  }

  async function register(username: string, email: string, password: string) {
    await axios.post('/auth/register/', { username, email, password })
    await login(username, password)
  }

  function logout() {
    setAccessToken(null)
    setRefreshToken(null)
  }

  const value = useMemo(
    () => ({ isAuthenticated, accessToken, login, register, logout }),
    [isAuthenticated, accessToken]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
