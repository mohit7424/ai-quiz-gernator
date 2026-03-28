import { db } from '../../../../db';
import { quizzes } from '../../../../db/schema';
import { eq, and, or, isNull } from 'drizzle-orm';

export class QuizRepository {
  async findQuizzes(filters: { courseId?: string; branchId?: string; semester?: number; categoryId?: string }): Promise<any[]> {
    const conditions = [eq(quizzes.type, 'practice')];

    if (filters.courseId) conditions.push(eq(quizzes.course_id, filters.courseId));
    if (filters.branchId) conditions.push(or(eq(quizzes.branch_id, filters.branchId), isNull(quizzes.branch_id)));
    if (filters.semester) conditions.push(or(eq(quizzes.semester, filters.semester), isNull(quizzes.semester)));
    if (filters.categoryId) conditions.push(eq(quizzes.category_id, filters.categoryId));

    const finalCondition = conditions.length > 0 ? and(...conditions) : undefined;

    return await db.query.quizzes.findMany({
      where: finalCondition,
      with: {
        subject: true,
      } as any,
    });
  }

  async findQuizById(quizId: string): Promise<any | null> {
    return await db.query.quizzes.findFirst({
      where: eq(quizzes.id, quizId),
      with: {
        subject: true,
        questions: true,
      } as any,
    });
  }

  async findQuizzesBySubject(subjectId: string): Promise<any[]> {
    return await db.query.quizzes.findMany({
      where: and(eq(quizzes.subject_id, subjectId), eq(quizzes.type, 'practice')),
    });
  }

  async create(data: any): Promise<any> {
    const [quiz] = await db.insert(quizzes).values(data).returning();
    return quiz;
  }
}
