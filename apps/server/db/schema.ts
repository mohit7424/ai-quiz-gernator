// db/schema.ts
import {
  pgTable,
  uuid,
  text,
  varchar,
  integer,
  timestamp,
  boolean,
  jsonb,
  uniqueIndex,
  index,
  foreignKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// -----------------------------
// Core academic tables
// -----------------------------
export const courses = pgTable("courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  code: varchar("code", { length: 32 }).notNull(),
  metadata: jsonb("metadata"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const branches = pgTable("branches", {
  id: uuid("id").primaryKey().defaultRandom(),
  course_id: uuid("course_id").notNull().references(() => courses.id),
  name: text("name").notNull(),
  code: varchar("code", { length: 32 }),
  metadata: jsonb("metadata"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  idx_branches_course: index("idx_branches_course").on(table.course_id),
}));

export const academic_years = pgTable("academic_years", {
  id: uuid("id").primaryKey().defaultRandom(),
  course_id: uuid("course_id").notNull().references(() => courses.id),
  branch_id: uuid("branch_id").notNull().references(() => branches.id),
  year_number: integer("year_number").notNull(),
  label: varchar("label", { length: 64 }), // e.g., "Year 2"
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  idx_academicyears_course_branch: index("idx_academicyears_course_branch").on(table.course_id, table.branch_id),
}));

export const subjects = pgTable("subjects", {
  id: uuid("id").primaryKey().defaultRandom(),
  course_id: uuid("course_id").notNull().references(() => courses.id),
  branch_id: uuid("branch_id").notNull().references(() => branches.id),
  semester: integer("semester").notNull(),
  name: text("name").notNull(),
  code: varchar("code", { length: 64 }),
  description: text("description"),
  metadata: jsonb("metadata"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  idx_subjects_semester: index("idx_subjects_semester").on(table.semester),
}));

// -----------------------------
// Category / merging (multi-subject quizzes)
// -----------------------------
export const quiz_categories = pgTable("quiz_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  parent_id: uuid("parent_id"),
  metadata: jsonb("metadata"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  parent_id_fkey: foreignKey({
    columns: [table.parent_id],
    foreignColumns: [table.id],
  }),
  idx_categories_parent: index("idx_categories_parent").on(table.parent_id),
}));

export const category_subjects = pgTable("category_subjects", {
  id: uuid("id").primaryKey().defaultRandom(),
  category_id: uuid("category_id").notNull().references(() => quiz_categories.id),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uq_category_subject: uniqueIndex("uq_category_subject").on(table.category_id, table.subject_id),
}));

// -----------------------------
// Quizzes and Questions
// -----------------------------
export const quizzes = pgTable("quizzes", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  subject_id: uuid("subject_id").references(() => subjects.id),
  category_id: uuid("category_id").references(() => quiz_categories.id),
  course_id: uuid("course_id").references(() => courses.id),
  branch_id: uuid("branch_id").references(() => branches.id),
  semester: integer("semester"),
  type: varchar("type", { length: 32 }).default("practice").notNull(),
  visibility: varchar("visibility", { length: 32 }).default("course_only").notNull(),
  total_questions: integer("total_questions").default(0).notNull(),
  created_by: uuid("created_by"),
  metadata: jsonb("metadata"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  idx_quizzes_subject: index("idx_quizzes_subject").on(table.subject_id),
  idx_quizzes_course_branch: index("idx_quizzes_course_branch").on(table.course_id, table.branch_id),
  idx_quizzes_semester: index("idx_quizzes_semester").on(table.semester),
}));

export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  quiz_id: uuid("quiz_id").notNull().references(() => quizzes.id),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  course_id: uuid("course_id").references(() => courses.id),
  branch_id: uuid("branch_id").references(() => branches.id),
  semester: integer("semester"),
  question_text: text("question_text").notNull(),
  option_a: text("option_a").notNull(),
  option_b: text("option_b").notNull(),
  option_c: text("option_c"),
  option_d: text("option_d"),
  correct_option: varchar("correct_option", { length: 1 }).notNull(),
  correct_option_value: text("correct_option_value"),
  difficulty: varchar("difficulty", { length: 16 }).notNull(),
  images: jsonb("images").default([]),
  tags: jsonb("tags"),
  explanation: text("explanation"),
  archived: boolean("archived").default(false).notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  idx_questions_subject_difficulty: index("idx_questions_subject_difficulty").on(table.subject_id, table.difficulty),
  idx_questions_quiz: index("idx_questions_quiz").on(table.quiz_id),
  idx_questions_course_branch: index("idx_questions_course_branch").on(table.course_id, table.branch_id),
}));

export const subject_question_pool = pgTable("subject_question_pool", {
  id: uuid("id").primaryKey().defaultRandom(),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  difficulty: varchar("difficulty", { length: 16 }).notNull(),
  question_id: uuid("question_id").notNull().references(() => questions.id),
  weight: integer("weight").default(1),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  idx_pool_subject_diff: index("idx_pool_subject_diff").on(table.subject_id, table.difficulty),
}));

// -----------------------------
// Users / Students / Auth
// -----------------------------
export const students = pgTable("students", {
  id: uuid("id").primaryKey().defaultRandom(),
  roll_no: varchar("roll_no", { length: 64 }).notNull(),
  name: text("name"),
  phone: varchar("phone", { length: 32 }),
  email: varchar("email", { length: 256 }),
  password_hash: text("password_hash").notNull(),
  college_id: varchar("college_id", { length: 128 }),
  course_id: uuid("course_id").references(() => courses.id),
  branch_id: uuid("branch_id").references(() => branches.id),
  year: integer("year"),
  semester: integer("semester"),
  metadata: jsonb("metadata"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uq_students_roll_college: uniqueIndex("uq_students_roll_college").on(table.roll_no, table.college_id),
  idx_students_email: index("idx_students_email").on(table.email),
}));

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 256 }).notNull(),
  name: text("name"),
  password_hash: text("password_hash").notNull(),
  role: varchar("role", { length: 32 }).notNull(),
  student_id: uuid("student_id").references(() => students.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uq_users_email: uniqueIndex("uq_users_email").on(table.email),
}));

export const password_reset_otps = pgTable("password_reset_otps", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id").notNull().references(() => users.id),
  otp_hash: text("otp_hash").notNull(),
  purpose: varchar("purpose", { length: 32 }).default("forgot_password").notNull(),
  expires_at: timestamp("expires_at").notNull(),
  used_at: timestamp("used_at"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  idx_password_reset_otps_user: index("idx_password_reset_otps_user").on(table.user_id),
  idx_password_reset_otps_expires: index("idx_password_reset_otps_expires").on(table.expires_at),
}));

// -----------------------------
// Attempts & answers
// -----------------------------
export const attempts = pgTable("attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id),
  quiz_id: uuid("quiz_id").notNull().references(() => quizzes.id),
  started_at: timestamp("started_at").defaultNow().notNull(),
  finished_at: timestamp("finished_at"),
  score: integer("score"),
  duration_seconds: integer("duration_seconds"),
  status: varchar("status", { length: 32 }).default("started").notNull(),
  metadata: jsonb("metadata"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  idx_attempts_student: index("idx_attempts_student").on(table.student_id),
}));

export const attempt_answers = pgTable("attempt_answers", {
  id: uuid("id").primaryKey().defaultRandom(),
  attempt_id: uuid("attempt_id").notNull().references(() => attempts.id),
  question_id: uuid("question_id").notNull().references(() => questions.id),
  selected_option: varchar("selected_option", { length: 1 }),
  is_correct: boolean("is_correct"),
  marks: integer("marks"),
  answered_at: timestamp("answered_at").defaultNow().notNull(),
}, (table) => ({
  idx_attempt_answers_attempt: index("idx_attempt_answers_attempt").on(table.attempt_id),
}));

// -----------------------------
// Student mastery / skill tracking
// -----------------------------
export const student_subject_mastery = pgTable("student_subject_mastery", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  skill_score: integer("skill_score").default(50).notNull(),
  current_level: varchar("current_level", { length: 16 }).default("easy").notNull(),
  questions_attempted: integer("questions_attempted").default(0).notNull(),
  questions_correct: integer("questions_correct").default(0).notNull(),
  last_updated: timestamp("last_updated").defaultNow().notNull(),
}, (table) => ({
  uq_student_subject: uniqueIndex("uq_student_subject").on(table.student_id, table.subject_id),
  idx_mastery_student: index("idx_mastery_student").on(table.student_id),
}));

export const student_skill_history = pgTable("student_skill_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  skill_score: integer("skill_score").notNull(),
  recorded_at: timestamp("recorded_at").defaultNow().notNull(),
}, (table) => ({
  idx_skill_history_student: index("idx_skill_history_student").on(table.student_id),
}));

export const student_analysis_snapshots = pgTable("student_analysis_snapshots", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id),
  analysis: jsonb("analysis").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  uq_analysis_snapshot_student: uniqueIndex("uq_analysis_snapshot_student").on(table.student_id),
  idx_analysis_snapshot_student: index("idx_analysis_snapshot_student").on(table.student_id),
}));

// -----------------------------
// Question quality & flags
// -----------------------------
export const question_stats = pgTable("question_stats", {
  question_id: uuid("question_id").primaryKey().references(() => questions.id),
  total_attempts: integer("total_attempts").default(0).notNull(),
  total_correct: integer("total_correct").default(0).notNull(),
  last_updated: timestamp("last_updated").defaultNow().notNull(),
});

export const question_flags = pgTable("question_flags", {
  id: uuid("id").primaryKey().defaultRandom(),
  question_id: uuid("question_id").notNull().references(() => questions.id),
  reporter_id: uuid("reporter_id").references(() => users.id),
  reason: text("reason"),
  status: varchar("status", { length: 32 }).default("open").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

// -----------------------------
// Misc: audit / import jobs
// -----------------------------
export const csv_import_jobs = pgTable("csv_import_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  filename: varchar("filename", { length: 512 }).notNull(),
  uploaded_by: uuid("uploaded_by").references(() => users.id),
  job_type: varchar("job_type", { length: 64 }).default("csv_import").notNull(),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  summary: jsonb("summary"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at"),
}, (table) => ({
  idx_import_jobs_status: index("idx_import_jobs_status").on(table.status),
  idx_import_jobs_type: index("idx_import_jobs_type").on(table.job_type),
}));

// -----------------------------
// Relations helpers
// -----------------------------
export const coursesRelations = relations(courses, ({ many }) => ({
  branches: many(branches),
}));

export const branchesRelations = relations(branches, ({ one }) => ({
  course: one(courses, { fields: [branches.course_id], references: [courses.id] }),
}));

export const subjectsRelations = relations(subjects, ({ many }) => ({
  quizzes: many(quizzes),
}));

export const quizCategoriesRelations = relations(quiz_categories, ({ many }) => ({
  category_subjects: many(category_subjects),
  quizzes: many(quizzes),
}));

export const categorySubjectsRelations = relations(category_subjects, ({ one }) => ({
  category: one(quiz_categories, { fields: [category_subjects.category_id], references: [quiz_categories.id] }),
  subject: one(subjects, { fields: [category_subjects.subject_id], references: [subjects.id] }),
}));

export const quizzesRelations = relations(quizzes, ({ one, many }) => ({
  subject: one(subjects, { fields: [quizzes.subject_id], references: [subjects.id] }),
  category: one(quiz_categories, { fields: [quizzes.category_id], references: [quiz_categories.id] }),
  questions: many(questions),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  quiz: one(quizzes, { fields: [questions.quiz_id], references: [quizzes.id] }),
  subject: one(subjects, { fields: [questions.subject_id], references: [subjects.id] }),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  course: one(courses, { fields: [students.course_id], references: [courses.id] }),
  branch: one(branches, { fields: [students.branch_id], references: [branches.id] }),
  attempts: many(attempts),
  mastery: many(student_subject_mastery),
  skillHistory: many(student_skill_history),
  analysisSnapshots: many(student_analysis_snapshots),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  student: one(students, { fields: [users.student_id], references: [students.id] }),
  flags: many(question_flags),
  passwordResetOtps: many(password_reset_otps),
}));

export const passwordResetOtpsRelations = relations(password_reset_otps, ({ one }) => ({
  user: one(users, { fields: [password_reset_otps.user_id], references: [users.id] }),
}));

export const attemptsRelations = relations(attempts, ({ one, many }) => ({
  student: one(students, { fields: [attempts.student_id], references: [students.id] }),
  quiz: one(quizzes, { fields: [attempts.quiz_id], references: [quizzes.id] }),
  answers: many(attempt_answers),
}));

export const attemptAnswersRelations = relations(attempt_answers, ({ one }) => ({
  attempt: one(attempts, { fields: [attempt_answers.attempt_id], references: [attempts.id] }),
  question: one(questions, { fields: [attempt_answers.question_id], references: [questions.id] }),
}));

export const studentSubjectMasteryRelations = relations(student_subject_mastery, ({ one }) => ({
  student: one(students, { fields: [student_subject_mastery.student_id], references: [students.id] }),
  subject: one(subjects, { fields: [student_subject_mastery.subject_id], references: [subjects.id] }),
}));

export const studentSkillHistoryRelations = relations(student_skill_history, ({ one }) => ({
  student: one(students, { fields: [student_skill_history.student_id], references: [students.id] }),
  subject: one(subjects, { fields: [student_skill_history.subject_id], references: [subjects.id] }),
}));

export const studentAnalysisSnapshotsRelations = relations(student_analysis_snapshots, ({ one }) => ({
  student: one(students, { fields: [student_analysis_snapshots.student_id], references: [students.id] }),
}));

export const questionStatsRelations = relations(question_stats, ({ one }) => ({
  question: one(questions, { fields: [question_stats.question_id], references: [questions.id] }),
}));

export const questionFlagsRelations = relations(question_flags, ({ one }) => ({
  question: one(questions, { fields: [question_flags.question_id], references: [questions.id] }),
  reporter: one(users, { fields: [question_flags.reporter_id], references: [users.id] }),
}));

export const csvImportJobsRelations = relations(csv_import_jobs, ({ one }) => ({
  uploader: one(users, { fields: [csv_import_jobs.uploaded_by], references: [users.id] }),
}));