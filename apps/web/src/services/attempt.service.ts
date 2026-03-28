import { api } from '@/lib/axios'
import type { Attempt, AttemptResult, AnswerPayload } from '@/types'

export const attemptService = {
  async startAttempt(quizId: string): Promise<Attempt> {
    const res = await api.post<{ success: boolean; data: Attempt }>('/attempts/start', { quizId })
    return res.data.data
  },

  async submitAttempt(
    attemptId: string,
    answers: AnswerPayload[],
    options?: { mode?: 'manual' | 'timeout' | 'anti_cheat'; reason?: string }
  ): Promise<AttemptResult> {
    const res = await api.post<{ success: boolean; data: AttemptResult }>('/attempts/submit', {
      attemptId,
      answers,
      mode: options?.mode ?? 'manual',
      reason: options?.reason,
    })
    return res.data.data
  },
}
