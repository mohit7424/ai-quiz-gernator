import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import type { AuthUser, LoginData, RegisterData } from '@/types'
import { authService } from '@/services/auth.service'

interface AuthContextType {
  user: AuthUser | null
  token: string | null
  isLoading: boolean
  login: (data: LoginData) => Promise<AuthUser>
  register: (data: RegisterData) => Promise<AuthUser>
  logout: () => void
  isAuthenticated: boolean
  updateUserInfo: (data: Partial<AuthUser>) => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    if (storedToken && storedUser) {
      try {
        setToken(storedToken)
        setUser(JSON.parse(storedUser) as AuthUser)
      } catch {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (data: LoginData) => {
    const result = await authService.login(data)
    setUser(result.user)
    setToken(result.token)
    localStorage.setItem('token', result.token)
    localStorage.setItem('user', JSON.stringify(result.user))
    return result.user
  }

  const register = async (data: RegisterData) => {
    const result = await authService.register(data)
    setUser(result.user)
    setToken(result.token)
    localStorage.setItem('token', result.token)
    localStorage.setItem('user', JSON.stringify(result.user))
    return result.user
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  const updateUserInfo = (data: Partial<AuthUser>) => {
    if (user) {
      const newUser = { ...user, ...data }
      setUser(newUser)
      localStorage.setItem('user', JSON.stringify(newUser))
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        updateUserInfo,
        isAuthenticated: !!token && !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
