import { api } from '@/lib/axios'
import type { Quiz, QuizDetail } from '@/types'

export const quizService = {
  async getQuizzes(params?: { courseId?: string; branchId?: string; semesterId?: string }): Promise<Quiz[]> {
    const res = await api.get<{ success: boolean; data: Quiz[] }>('/quizzes', { params })
    return res.data.data
  },

  async getQuizById(quizId: string): Promise<QuizDetail> {
    const res = await api.get<{ success: boolean; data: QuizDetail }>(`/quizzes/${quizId}`)
    return res.data.data
  },

  async getQuizzesBySubject(subjectId: string): Promise<Quiz[]> {
    const res = await api.get<{ success: boolean; data: Quiz[] }>(`/quizzes/subject/${subjectId}`)
    return res.data.data
  },
}
