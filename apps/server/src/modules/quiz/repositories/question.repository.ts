import { db } from '../../../../db';
import { questions, attempt_answers, attempts } from '../../../../db/schema';
import { eq, and, inArray, sql, notInArray, desc, asc } from 'drizzle-orm';

function shuffleArray<T>(items: T[]) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }

  return shuffled;
}

export class QuestionRepository {
  async getQuestionsByDifficulty(subjectIds: string[], difficulty: string, limit: number, excludeIds: string[] = []) {
    if (limit <= 0 || subjectIds.length === 0) {
      return [];
    }

    const filters = [
      inArray(questions.subject_id, subjectIds),
      eq(questions.difficulty, difficulty),
      eq(questions.archived, false),
    ];

    if (excludeIds.length > 0) {
      filters.push(notInArray(questions.id, excludeIds));
    }

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(questions)
      .where(and(...filters));

    if (!count) {
      return [];
    }

    const sampleWindow = Math.min(Math.max(limit * 3, limit), count);
    const maxOffset = Math.max(count - sampleWindow, 0);
    const offset = maxOffset > 0 ? Math.floor(Math.random() * (maxOffset + 1)) : 0;

    const sampledQuestions = await db
      .select()
      .from(questions)
      .where(and(...filters))
      .orderBy(asc(questions.id))
      .limit(sampleWindow)
      .offset(offset);

    return shuffleArray(sampledQuestions).slice(0, limit);
  }

  async getWrongQuestions(studentId: string, subjectIds: string[], limit: number) {
    if (limit <= 0 || subjectIds.length === 0) {
      return [];
    }

    return await db
      .select({
        question: questions,
      })
      .from(attempt_answers)
      .innerJoin(attempts, eq(attempt_answers.attempt_id, attempts.id))
      .innerJoin(questions, eq(attempt_answers.question_id, questions.id))
      .where(
        and(
          eq(attempts.student_id, studentId),
          inArray(questions.subject_id, subjectIds),
          eq(attempt_answers.is_correct, false),
          eq(questions.archived, false)
        )
      )
      .orderBy(desc(attempt_answers.answered_at))
      .limit(limit);
  }
}
