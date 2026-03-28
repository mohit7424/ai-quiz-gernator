import { db } from '../../../../db';
import { attempts, questions, question_stats, students, student_subject_mastery, subjects, csv_import_jobs, quizzes, users } from '../../../../db/schema';
import { eq, and, sql, desc, avg, count } from 'drizzle-orm';

export class AdminRepository {
  async getImportJobs(userId?: string) {
    const query = db.select().from(csv_import_jobs).orderBy(desc(csv_import_jobs.created_at));
    if (userId) {
      return await query.where(eq(csv_import_jobs.uploaded_by, userId)).limit(10);
    }
    return await query.limit(50);
  }

  async getQuestionStats(filters: { courseId?: string; branchId?: string; semester?: number; subjectId?: string } = {}) {
    const successRateExpr = sql<number>`coalesce(${question_stats.total_correct}::float / NULLIF(${question_stats.total_attempts}, 0) * 100, 0)`;

    let query: any = db.select({
      id: questions.id,
      text: questions.question_text,
      totalAttempts: question_stats.total_attempts,
      totalCorrect: question_stats.total_correct,
      successRate: successRateExpr,
    })
    .from(questions)
    .leftJoin(question_stats, eq(questions.id, question_stats.question_id));

    const conditions: any[] = [];
    if (filters.subjectId) conditions.push(eq(questions.subject_id, filters.subjectId));
    if (filters.courseId) conditions.push(eq(questions.course_id, filters.courseId));
    if (filters.branchId) conditions.push(eq(questions.branch_id, filters.branchId));
    if (filters.semester) conditions.push(eq(questions.semester, filters.semester));

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    return await query.orderBy(desc(successRateExpr));
  }

  async getStudentProgress(filters: { courseId?: string; branchId?: string; year?: number; semester?: number; subjectId?: string } = {}) {
    const avgMasteryExpr = sql<number>`coalesce(avg(${student_subject_mastery.skill_score})::float, 0)`;

    // Hierarchy conditions for the Students table
    const studentConditions: any[] = [];
    if (filters.courseId) studentConditions.push(eq(students.course_id, filters.courseId));
    if (filters.branchId) studentConditions.push(eq(students.branch_id, filters.branchId));
    if (filters.year) studentConditions.push(eq(students.year, filters.year));
    if (filters.semester) studentConditions.push(eq(students.semester, filters.semester));

    // Mastery join condition (so we can filter scores by subject without hiding students)
    const masteryJoinCondition = filters.subjectId 
      ? and(eq(students.id, student_subject_mastery.student_id), eq(student_subject_mastery.subject_id, filters.subjectId))
      : eq(students.id, student_subject_mastery.student_id);

    let query: any = db.select({
      studentId: students.id,
      name: students.name,
      rollNo: students.roll_no,
      avgMastery: avgMasteryExpr,
      totalAttempts: sql<number>`count(distinct ${attempts.id})`,
    })
    .from(students)
    .leftJoin(student_subject_mastery, masteryJoinCondition)
    .leftJoin(attempts, eq(students.id, attempts.student_id));

    if (studentConditions.length > 0) {
      query = query.where(and(...studentConditions));
    }

    return await query
      .groupBy(students.id, students.name, students.roll_no)
      .orderBy(desc(avgMasteryExpr));
  }

  async getQuizAnalytics(quizId?: string) {
    const query = db.select({
      quizId: attempts.quiz_id,
      avgScore: avg(attempts.score),
      count: count(attempts.id),
    })
    .from(attempts)
    .groupBy(attempts.quiz_id);

    if (quizId) {
      return await query.where(eq(attempts.quiz_id, quizId));
    }
    return await query;
  }

  async getSubjects() {
    return await db
      .select({
        id: subjects.id,
        name: subjects.name,
        code: subjects.code,
      })
      .from(subjects)
      .orderBy(subjects.name);
  }

  async getInstructorQuestionUploads() {
    const totalQuestionsExpr = sql<number>`coalesce(sum(${quizzes.total_questions}), 0)`;

    return await db
      .select({
        instructorId: users.id,
        name: users.name,
        email: users.email,
        totalQuestions: totalQuestionsExpr,
      })
      .from(users)
      .leftJoin(
        quizzes,
        and(
          eq(quizzes.created_by, users.id),
          eq(quizzes.type, 'question_bank')
        )
      )
      .where(eq(users.role, 'instructor'))
      .groupBy(users.id, users.name, users.email)
      .orderBy(desc(totalQuestionsExpr), users.name);
  }
}
