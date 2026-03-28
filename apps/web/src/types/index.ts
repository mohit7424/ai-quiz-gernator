// Import shared types from @parakh/types
import type {
  Student,
  Course,
  Branch,
  AcademicYear,
  Subject,
  Instructor,
  Attempt,
  MasteryStats,
  Quiz,
} from '@parakh/types'

// Re-export shared types
export type {
  Student,
  Course,
  Branch,
  AcademicYear,
  Subject,
  Instructor,
  Attempt,
  MasteryStats,
  Quiz,
}

// Virtual Semester interface for UI
export interface Semester {
  id: string;
  semester_number: number;
  label?: string;
  year_id?: string;
}

// Re-export Question type from @parakh/types
export { type Question as SharedQuestion } from '@parakh/types'

// Frontend-specific Question extension with more fields
export interface Question {
  id: string
  question_text: string
  option_a: string
  option_b: string
  option_c?: string
  option_d?: string
  difficulty: 'easy' | 'medium' | 'hard'
  images?: string[]
  tags?: string[]
  explanation?: string
}

// Auth
export interface AuthUser {
  id: string
  email: string
  name: string
  role: 'student' | 'instructor' | 'admin'
  student_id?: string
  created_at?: string
}

export interface RegisterData {
  email: string
  password: string
  name: string
  roll_no: string
  role?: 'student' | 'instructor' | 'admin'
  phone?: string
  college_id?: string
  course_id?: string
  branch_id?: string
  year?: number
  semester?: number
}

export interface LoginData {
  email: string
  password: string
}

export interface AuthResponse {
  user: AuthUser
  token: string
}

// Student
export interface StudentProfile {
  id: string
  roll_no: string
  name: string
  email: string
  phone?: string
  college_id?: string
  course_id?: string
  branch_id?: string
  year?: number
  semester?: number
}

export interface SubjectMastery {
  subject_id: string
  subject_name: string
  mastery_score: number
  total_attempts: number
  correct_count: number
}

export interface DashboardData {
  profile: StudentProfile
  mastery: SubjectMastery[]
  recentAttempts: AttemptSummary[]
  subjects: Subject[]
  weakSubjects: SubjectMastery[]
}

// Frontend-specific quiz types
export interface QuizDetail {
  id: string
  title: string
  type?: string
  total_questions?: number
  metadata?: {
    time_limit_minutes?: number
    source?: 'subject_prompt' | 'notes_pdf' | string
    generated_at?: string
    mode?: 'rule_based' | 'ai_weak_concepts'
    weak_topics?: string[]
  }
  subject?: Subject
  subject_id?: string
  created_at?: string
  questions: Question[]
}

export interface QuestionBank {
  id: string
  title: string
  type: 'question_bank'
  total_questions: number
  subject_id?: string | null
  course_id?: string | null
  branch_id?: string | null
  semester?: number | null
  created_at?: string
  subject?: Subject
}

export interface QuestionBankQuestion {
  id: string
  quiz_id: string
  question_text: string
  option_a: string
  option_b: string
  option_c?: string | null
  option_d?: string | null
  images?: string[]
  correct_option: 'A' | 'B' | 'C' | 'D'
  difficulty: 'easy' | 'medium' | 'hard'
  explanation?: string | null
  archived: boolean
  created_at?: string
}

export interface CreateQuizFromBankPayload {
  source_question_bank_id: string
  title: string
  question_count: number
  time_limit_minutes: number
  total_marks: number
  course_id: string
  branch_id?: string
  semester?: number
}

export interface HierarchyQuestion {
  id: string
  quiz_id: string
  question_text: string
  option_a: string
  option_b: string
  option_c?: string | null
  option_d?: string | null
  images?: string[]
  correct_option: 'A' | 'B' | 'C' | 'D'
  difficulty: 'easy' | 'medium' | 'hard'
  explanation?: string | null
  archived: boolean
  created_at?: string
  source_quiz_title?: string
  source_course_id?: string | null
  source_branch_id?: string | null
  source_semester?: number | null
  source_subject_id?: string | null
}

export interface CreateQuizFromHierarchyPayload {
  title: string
  question_count: number
  time_limit_minutes: number
  total_marks: number
  assignment_course_id: string
  assignment_branch_id?: string
  assignment_semester?: number
  source_course_id: string
  source_branch_id?: string
  source_semester?: number
  source_subject_id?: string
}

// Quiz with populated subject (for display)
export interface QuizWithSubject extends Quiz {
  subject?: Subject
}

export interface AttemptSummary {
  id: string
  quiz_id: string
  quiz_title?: string
  score?: number
  total?: number
  status: string
  created_at: string
}

export interface AnswerPayload {
  question_id: string
  selected_option?: string | null
}

export interface AttemptResult {
  score: number
  total: number
  status?: 'submitted' | 'failed'
  mode?: 'manual' | 'timeout' | 'anti_cheat'
  reason?: string
  mistakes?: AttemptMistake[]
}

export interface AttemptMistake {
  question_id: string
  question_text: string
  selected_option: 'A' | 'B' | 'C' | 'D' | null
  selected_answer_text: string | null
  correct_option: 'A' | 'B' | 'C' | 'D'
  correct_answer_text: string | null
  explanation: string | null
}

export interface GeneratePracticePayload {
  subject_id: string
  title: string
  question_count: number
  time_limit_minutes: number
  instructions?: string
}

export interface GeneratedPracticeSet {
  id: string
  title: string
  total_questions: number
  subject_id: string
  source: 'subject_prompt' | 'notes_pdf'
  metadata?: {
    time_limit_minutes?: number
    generated_at?: string
    notes_filename?: string
  }
}

// Adaptive
export interface AdaptiveQuizRequest {
  subjectIds: string[]
  quizSize: number
  mode?: 'rule_based' | 'ai_weak_concepts'
}

export interface AdaptiveQuiz {
  title: string
  description: string
  questions: Question[]
  metadata: {
    avgScore: number
    distribution: { easy: number; medium: number; hard: number }
    wrongQuestionsIncluded: number
    mode?: 'rule_based' | 'ai_weak_concepts'
    weak_topics?: string[]
  }
}

// Analysis
export interface AnalysisData {
  overallSummary: string
  strengths: string[]
  weaknesses: string[]
  recommendations: { topic: string; action: string; priority: string }[]
  motivationQuote?: string
  diagnose?: {
    misunderstood_concepts: string[]
    error_patterns: string[]
    confidence_level: 'low' | 'medium' | 'high'
  }
  next_best_action?: {
    immediate_actions: string[]
    study_plan_24h: string[]
    priority_topics: string[]
  }
  measurable_improvement?: {
    baseline_accuracy: number
    target_accuracy: number
    expected_gain_percent: number
    verification_window_days: number
    success_criteria: string[]
  }
}

export interface ImprovementEntry {
  date: string
  subject_id: string
  mastery_score: number
}

// Admin
export interface CsvImportJob {
  id: string
  filename: string
  uploaded_by: string | null
  job_type: 'csv_import' | 'ai_generate' | 'notes_to_quiz' | 'ai_direct_quiz'
  status: 'pending' | 'processing' | 'done' | 'failed'
  summary?: {
    processed?: number
    duplicates?: number
    errors?: number
    error?: string
    quiz_id?: string
    title?: string
  } | null
}

export interface QuestionStat {
  id: string
  text: string
  totalAttempts: number
  totalCorrect: number
  successRate: number
}

export interface StudentProgress {
  studentId: string
  name: string
  rollNo: string
  avgMastery: number
  totalAttempts: number
}

export interface InstructorQuestionUploadStat {
  instructorId: string
  name: string | null
  email: string
  totalQuestions: number
}

// Frontend-specific category type with subjects
export interface Category {
  id: string
  name: string
  description?: string
  subjects?: Subject[]
  category_subjects?: { id: string; subject_id: string }[]
}

// API Response wrapper
export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

export interface ApiError {
  success: false
  status: number
  message: string
  errors?: {
    fieldErrors?: Record<string, string[]>
    formErrors?: string[]
  }
}
