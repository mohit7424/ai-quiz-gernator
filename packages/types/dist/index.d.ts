interface Student {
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
interface Course {
    id: string;
    name: string;
    code: string;
    created_at?: string;
}
interface Branch {
    id: string;
    course_id: string;
    name: string;
    code?: string;
    created_at?: string;
}
interface AcademicYear {
    id: string;
    course_id: string;
    branch_id: string;
    year_number: number;
    label?: string;
    created_at?: string;
}
interface Subject {
    id: string;
    name: string;
    code?: string;
    course_id: string;
    branch_id: string;
    semester: number;
    description?: string;
    created_at?: string;
}
interface Instructor {
    id: string;
    email: string;
    name: string;
    role: string;
    created_at?: string;
}
interface Category {
    id: string;
    name: string;
    description?: string;
    created_at?: string;
}
interface Quiz {
    id: string;
    title: string;
    subject_id?: string;
    category_id?: string;
    type: 'practice' | 'summative' | 'diagnostic' | 'mock';
    difficulty_mix?: Record<string, number>;
    total_questions: number;
    created_at?: string;
}
interface Question {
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
interface Attempt {
    id: string;
    student_id: string;
    quiz_id: string;
    started_at: string;
    finished_at?: string;
    score?: number;
    status: 'started' | 'submitted' | 'graded';
}
interface MasteryStats {
    subject_id: string;
    subject_name: string;
    skill_score: number;
    level: 'easy' | 'medium' | 'hard';
    questions_attempted: number;
    questions_correct: number;
}

export type { AcademicYear, Attempt, Branch, Category, Course, Instructor, MasteryStats, Question, Quiz, Student, Subject };
