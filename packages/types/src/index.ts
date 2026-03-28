export interface Student {
  id: string;
  roll_no: string;
  name?: string;
  phone?: string;
  email?: string;
  college_id?: string;
  course_id?: string;
  branch_id?: string;
  year?: number;
  semester?: number;
  created_at?: string;
}

// Academic Hierarchy
export interface Course {
  id: string;
  name: string;
  code: string;
  created_at?: string;
}

export interface Branch {
  id: string;
  course_id: string;
  name: string;
  code?: string;
  created_at?: string;
}

export interface AcademicYear {
  id: string;
  course_id: string;
  branch_id: string;
  year_number: number;
  label?: string;
  created_at?: string;
}

export interface Subject {
  id: string;
  name: string;
  code?: string;
  course_id: string;
  branch_id: string;
  semester: number;
  description?: string;
  created_at?: string;
}

// Instructor
export interface Instructor {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at?: string;
}

// Categories
export interface Category {
  id: string;
  name: string;
  description?: string;
  created_at?: string;
}

// Quiz & Questions
export interface Quiz {
  id: string;
  title: string;
  subject_id?: string;
  category_id?: string;
  type: 'practice' | 'summative' | 'diagnostic' | 'mock';
  difficulty_mix?: Record<string, number>;
  total_questions: number;
  created_at?: string;
}

export interface Question {
  id: string;
  quiz_id: string;
  subject_id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c?: string;
  option_d?: string;
  correct_option: string;
  difficulty: 'easy' | 'medium' | 'hard';
  images?: string[];
  tags?: string[];
  explanation?: string;
  created_at?: string;
}

// Attempt & Analytics
export interface Attempt {
  id: string;
  student_id: string;
  quiz_id: string;
  started_at: string;
  finished_at?: string;
  score?: number;
  status: 'started' | 'submitted' | 'graded';
}

export interface MasteryStats {
  subject_id: string;
  subject_name: string;
  skill_score: number;
  level: 'easy' | 'medium' | 'hard';
  questions_attempted: number;
  questions_correct: number;
}
