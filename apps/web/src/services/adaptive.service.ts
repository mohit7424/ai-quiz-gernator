import { api } from '@/lib/axios'
import type { AdaptiveQuiz, AdaptiveQuizRequest } from '@/types'

export const adaptiveService = {
  async generateQuiz(data: AdaptiveQuizRequest): Promise<AdaptiveQuiz> {
    const res = await api.post<{ success: boolean; data: AdaptiveQuiz }>('/adaptive/generate', data)
    return res.data.data
  },
}
