import { api } from '@/lib/axios'
import type { AnalysisData, ImprovementEntry } from '@/types'

const ANALYSIS_REQUEST_TIMEOUT_MS = 60000

export const analysisService = {
  async getStudentAnalysis(): Promise<AnalysisData> {
    const res = await api.get<{ success: boolean; data: AnalysisData }>('/analysis/student', {
      timeout: ANALYSIS_REQUEST_TIMEOUT_MS,
    })
    return res.data.data
  },

  async getImprovement(subjectId: string): Promise<ImprovementEntry[]> {
    const res = await api.get<{ success: boolean; data: ImprovementEntry[] }>('/analysis/improvement', {
      params: { subjectId },
    })
    return res.data.data
  },
}
