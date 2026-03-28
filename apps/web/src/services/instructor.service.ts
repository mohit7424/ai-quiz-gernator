import { api } from '@/lib/axios';
import type { CreateQuizFromBankPayload, CreateQuizFromHierarchyPayload, CsvImportJob, GeneratePracticePayload, HierarchyQuestion, InstructorQuestionUploadStat, QuestionBank, QuestionBankQuestion, Subject } from '@/types';

export const instructorService = {
  // Get all instructors
  async getInstructors(limit = 20, offset = 0) {
    const response = await api.get('/instructors', {
      params: { limit, offset },
    });
    return response.data.data;
  },

  // Get instructor by ID
  async getInstructorById(instructorId: string) {
    const response = await api.get(`/instructors/id/${instructorId}`);
    return response.data.data;
  },

  // Create new instructor (admin only)
  async createInstructor(data: { email: string; password: string; name: string }) {
    const response = await api.post('/admin/instructors', data);
    return response.data.data;
  },

  // Update instructor
  async updateInstructor(instructorId: string, data: { name?: string; email?: string; password?: string }) {
    const response = await api.put(`/instructors/id/${instructorId}`, data);
    return response.data.data;
  },

  // Delete instructor
  async deleteInstructor(instructorId: string) {
    await api.delete(`/instructors/id/${instructorId}`);
  },

  // Get current instructor profile
  async getProfile() {
    const response = await api.get('/instructors/profile/me');
    return response.data.data;
  },

  // Update own profile
  async updateProfile(data: { name?: string }) {
    const response = await api.put('/instructors/profile/me', data);
    return response.data.data;
  },

  // Quiz Merging operations
  async createMergeQuiz(data: {
    title: string
    description?: string
    subject_ids: string[]
    total_marks?: number
    time_limit?: number
    assignment_course_id: string
    assignment_year_id?: string
    assignment_branch_id?: string
    assignment_semester?: number
  }): Promise<any> {
    const res = await api.post<{ success: boolean; data: any }>('/instructors/quizzes/merge-subjects', data)
    return res.data.data
  },

  async getListAllSubjects(): Promise<Subject[]> {
    const res = await api.get<{ success: boolean; data: Subject[] }>('/instructors/list-all-subjects')
    return res.data.data
  },

  async getUploadJobs(): Promise<any[]> {
    const res = await api.get<{ success: boolean; data: any[] }>('/instructors/upload-jobs')
    return res.data.data
  },

  async getQuestionBanks(filters?: { course_id?: string; branch_id?: string; semester?: number; subject_id?: string }): Promise<QuestionBank[]> {
    const res = await api.get<{ success: boolean; data: QuestionBank[] }>('/instructors/question-banks', {
      params: filters,
    })
    return res.data.data
  },

  async getQuestionBankQuestions(questionBankId: string): Promise<QuestionBankQuestion[]> {
    const res = await api.get<{ success: boolean; data: QuestionBankQuestion[] }>(`/instructors/question-banks/${questionBankId}/questions`)
    return res.data.data
  },

  async getQuestionsByHierarchy(filters?: { course_id?: string; branch_id?: string; semester?: number; subject_id?: string }): Promise<HierarchyQuestion[]> {
    const res = await api.get<{ success: boolean; data: HierarchyQuestion[] }>('/instructors/questions', {
      params: filters,
    })
    return res.data.data
  },

  async updateQuestionInQuestionBank(questionId: string, payload: Partial<Pick<QuestionBankQuestion, 'question_text' | 'option_a' | 'option_b' | 'option_c' | 'option_d' | 'correct_option' | 'difficulty' | 'explanation' | 'images'>>) {
    const res = await api.patch<{ success: boolean; data: QuestionBankQuestion }>(`/instructors/question-banks/questions/${questionId}`, payload)
    return res.data.data
  },

  async archiveQuestionInQuestionBank(questionId: string) {
    const res = await api.delete<{ success: boolean; data: { archived?: boolean; alreadyArchived?: boolean } }>(`/instructors/question-banks/questions/${questionId}`)
    return res.data.data
  },

  async createQuizFromQuestionBank(payload: CreateQuizFromBankPayload) {
    const res = await api.post<{ success: boolean; data: any }>('/instructors/quizzes/from-question-bank', payload)
    return res.data.data
  },

  async createQuizFromHierarchy(payload: CreateQuizFromHierarchyPayload) {
    const res = await api.post<{ success: boolean; data: any }>('/instructors/quizzes/from-hierarchy', payload)
    return res.data.data
  },

  async createQuizFromAi(payload: {
    subject_id: string
    title: string
    question_count: number
    time_limit_minutes: number
    total_marks: number
    assignment_course_id: string
    assignment_year_id?: string
    assignment_branch_id?: string
    assignment_semester?: number
    instructions?: string
  }): Promise<CsvImportJob> {
    const res = await api.post<{ success: boolean; data: CsvImportJob }>('/instructors/quizzes/from-ai', payload)
    return res.data.data
  },

  // CSV Upload
  async uploadCsv(file: File, subjectId: string, questionBankTitle: string, mapping?: Record<string, string>): Promise<CsvImportJob> {
    const form = new FormData()
    form.append('csv', file)
    form.append('subject_id', subjectId)
    form.append('question_bank_title', questionBankTitle)
    if (mapping && Object.keys(mapping).length > 0) {
      form.append('mapping', JSON.stringify(mapping))
    }
    const res = await api.post<{ success: boolean; data: CsvImportJob }>('/instructors/upload-csv', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data.data
  },

  async generatePracticeSet(payload: GeneratePracticePayload): Promise<CsvImportJob> {
    const res = await api.post<{ success: boolean; data: CsvImportJob }>('/instructors/generate-practice', payload)
    return res.data.data
  },

  async generatePracticeSetFromNotes(file: File, payload: GeneratePracticePayload): Promise<CsvImportJob> {
    const form = new FormData()
    form.append('notes', file)
    form.append('subject_id', payload.subject_id)
    form.append('title', payload.title)
    form.append('question_count', String(payload.question_count))
    form.append('time_limit_minutes', String(payload.time_limit_minutes))
    if (payload.instructions?.trim()) {
      form.append('instructions', payload.instructions.trim())
    }

    const res = await api.post<{ success: boolean; data: CsvImportJob }>('/instructors/upload-notes', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })

    return res.data.data
  },

  async getQuestionStats(filters?: any): Promise<any[]> {
    const res = await api.get<{ success: boolean; data: any[] }>('/instructors/analytics/question-stats', {
      params: filters,
    })
    return res.data.data
  },

  async getStudentProgress(filters?: any): Promise<any[]> {
    const res = await api.get<{ success: boolean; data: any[] }>('/instructors/analytics/student-progress', {
      params: filters,
    })
    return res.data.data
  },

  async getQuizAnalytics(quizId?: string): Promise<any[]> {
    const res = await api.get<{ success: boolean; data: any[] }>('/instructors/analytics/quiz-analytics', {
      params: { quizId },
    })
    return res.data.data
  },

  async getInstructorQuestionUploads(): Promise<InstructorQuestionUploadStat[]> {
    const res = await api.get<{ success: boolean; data: InstructorQuestionUploadStat[] }>('/instructors/analytics/instructor-question-uploads')
    return res.data.data
  },
};
