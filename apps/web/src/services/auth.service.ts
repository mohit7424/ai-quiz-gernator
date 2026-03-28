import { api } from '@/lib/axios'
import type { AuthResponse, LoginData, RegisterData } from '@/types'

export const authService = {
  async login(data: LoginData): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>('/auth/login', data)
    return res.data.data
  },

  async register(data: RegisterData): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>('/auth/register', data)
    return res.data.data
  },
}
