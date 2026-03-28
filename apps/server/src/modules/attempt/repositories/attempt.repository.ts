import { db } from '../../../../db';
import { attempts, attempt_answers, student_subject_mastery, student_skill_history, question_stats } from '../../../../db/schema';
import { eq, sql } from 'drizzle-orm';

interface SubjectMasteryUpdate {
  subjectId: string;
  attempted: number;
  correct: number;
}

interface QuestionStatUpdate {
  questionId: string;
  isCorrect: boolean;
}

export class AttemptRepository {
  async createAttempt(data: any) {
    const [newAttempt] = await db.insert(attempts).values(data).returning();
    return newAttempt;
  }

  async updateAttempt(id: string, data: any) {
    const [updated] = await db.update(attempts).set(data).where(eq(attempts.id, id)).returning();
    return updated;
  }

  async createAttemptAnswers(answers: any[]) {
    return await db.insert(attempt_answers).values(answers).returning();
  }

  async getAttemptWithAnswers(id: string) {
    return await db.query.attempts.findFirst({
      where: eq(attempts.id, id),
    });
  }

  async updateMasteryBatch(studentId: string, updates: SubjectMasteryUpdate[]) {
    if (updates.length === 0) {
      return;
    }

    await db.transaction(async (tx) => {
      for (const update of updates) {
        const scoreDelta = update.correct * 2 - (update.attempted - update.correct);

        const [mastery] = await tx.insert(student_subject_mastery).values({
          student_id: studentId,
          subject_id: update.subjectId,
          skill_score: Math.max(0, Math.min(100, 50 + scoreDelta)),
          current_level: 'medium',
          questions_attempted: update.attempted,
          questions_correct: update.correct,
          last_updated: new Date(),
        }).onConflictDoUpdate({
          target: [student_subject_mastery.student_id, student_subject_mastery.subject_id],
          set: {
            skill_score: sql<number>`GREATEST(0, LEAST(100, ${student_subject_mastery.skill_score} + ${scoreDelta}))`,
            current_level: sql<string>`CASE
              WHEN GREATEST(0, LEAST(100, ${student_subject_mastery.skill_score} + ${scoreDelta})) > 70 THEN 'hard'
              WHEN GREATEST(0, LEAST(100, ${student_subject_mastery.skill_score} + ${scoreDelta})) > 40 THEN 'medium'
              ELSE 'easy'
            END`,
            questions_attempted: sql<number>`${student_subject_mastery.questions_attempted} + ${update.attempted}`,
            questions_correct: sql<number>`${student_subject_mastery.questions_correct} + ${update.correct}`,
            last_updated: new Date(),
          },
        }).returning();

        await tx.insert(student_skill_history).values({
          student_id: studentId,
          subject_id: update.subjectId,
          skill_score: mastery.skill_score,
        });
      }
    });
  }

  async updateQuestionStatsBatch(updates: QuestionStatUpdate[]) {
    if (updates.length === 0) {
      return;
    }

    await db.transaction(async (tx) => {
      for (const update of updates) {
        await tx.insert(question_stats)
          .values({
            question_id: update.questionId,
            total_attempts: 1,
            total_correct: update.isCorrect ? 1 : 0,
          })
          .onConflictDoUpdate({
            target: question_stats.question_id,
            set: {
              total_attempts: sql`${question_stats.total_attempts} + 1`,
              total_correct: update.isCorrect ? sql`${question_stats.total_correct} + 1` : sql`${question_stats.total_correct}`,
              last_updated: new Date(),
            },
          });
      }
    });
  }
}
