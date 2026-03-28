import { api } from '@/lib/axios'
import type { DashboardData, StudentProfile, Subject } from '@/types'

export const studentService = {
  async getProfile(): Promise<StudentProfile> {
    const res = await api.get<{ success: boolean; data: StudentProfile }>('/students/profile')
    return res.data.data
  },

  async getDashboard(): Promise<DashboardData> {
    const res = await api.get<{ success: boolean; data: DashboardData }>('/students/dashboard')
    return res.data.data
  },

  async getSubjects(): Promise<Subject[]> {
    const res = await api.get<{ success: boolean; data: Subject[] }>('/students/subjects')
    return res.data.data
  },
  
  async updateProfile(data: Partial<StudentProfile>): Promise<StudentProfile> {
    const res = await api.post<{ success: boolean; data: StudentProfile }>('/students/profile', data)
    return res.data.data
  },
}
