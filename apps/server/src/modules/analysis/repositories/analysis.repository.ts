import { db } from '../../../../db';
import { attempts, attempt_answers, questions, student_subject_mastery, subjects, student_skill_history, student_analysis_snapshots } from '../../../../db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';

export class AnalysisRepository {
  async getSavedAnalysis(studentId: string) {
    return await db.query.student_analysis_snapshots.findFirst({
      where: eq(student_analysis_snapshots.student_id, studentId),
    });
  }

  async upsertAnalysis(studentId: string, analysis: Record<string, unknown>) {
    const [saved] = await db.insert(student_analysis_snapshots)
      .values({
        student_id: studentId,
        analysis,
        updated_at: new Date(),
      })
      .onConflictDoUpdate({
        target: [student_analysis_snapshots.student_id],
        set: {
          analysis,
          updated_at: new Date(),
        },
      })
      .returning();

    return saved;
  }

  async getStudentPerformanceData(studentId: string) {
    // 1. Get mastery scores
    const mastery = await db.select({
      subject: subjects.name,
      score: student_subject_mastery.skill_score,
      level: student_subject_mastery.current_level,
      attempted: student_subject_mastery.questions_attempted,
      correct: student_subject_mastery.questions_correct,
    })
    .from(student_subject_mastery)
    .innerJoin(subjects, eq(student_subject_mastery.subject_id, subjects.id))
    .where(eq(student_subject_mastery.student_id, studentId));

    // 2. Get recent wrong answers with tags/explanations
    const weakQuestions = await db.select({
      subject: subjects.name,
      question: questions.question_text,
      tags: questions.tags,
      difficulty: questions.difficulty,
    })
    .from(attempt_answers)
    .innerJoin(attempts, eq(attempt_answers.attempt_id, attempts.id))
    .innerJoin(questions, eq(attempt_answers.question_id, questions.id))
    .innerJoin(subjects, eq(questions.subject_id, subjects.id))
    .where(
      and(
        eq(attempts.student_id, studentId),
        eq(attempt_answers.is_correct, false)
      )
    )
    .orderBy(desc(attempt_answers.answered_at))
    .limit(10);

    return { mastery, weakQuestions };
  }

  async getMasteryImprovement(studentId: string, subjectId: string) {
    return await db.select()
      .from(student_skill_history)
      .where(
        and(
          eq(student_skill_history.student_id, studentId),
          eq(student_skill_history.subject_id, subjectId)
        )
      )
      .orderBy(student_skill_history.recorded_at);
  }

  async getLatestSubmittedAttemptAt(studentId: string) {
    const [row] = await db.select({
      latest: sql<Date>`max(coalesce(${attempts.finished_at}, ${attempts.started_at}))`,
    })
      .from(attempts)
      .where(
        and(
          eq(attempts.student_id, studentId),
          eq(attempts.status, 'submitted')
        )
      );

    return row?.latest || null;
  }
}
