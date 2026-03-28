import { api } from '@/lib/axios'
import type { QuestionStat, StudentProgress } from '@/types'

export const adminService = {
  async getQuestionStats(): Promise<QuestionStat[]> {
    const res = await api.get<{ success: boolean; data: QuestionStat[] }>('/admin/analytics/question-stats')
    return res.data.data
  },

  async getStudentProgress(): Promise<StudentProgress[]> {
    const res = await api.get<{ success: boolean; data: StudentProgress[] }>('/admin/analytics/student-progress')
    return res.data.data
  },

  async getQuizAnalytics(): Promise<unknown[]> {
    const res = await api.get<{ success: boolean; data: unknown[] }>('/admin/analytics/quiz-analytics')
    return res.data.data
  },
}
