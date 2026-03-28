import { db } from '../../../../db';
import { students, subjects, student_subject_mastery, attempts, quizzes } from '../../../../db/schema';
import { eq, and, desc } from 'drizzle-orm';

export class StudentRepository {
  async getProfile(studentId: string): Promise<any> {
    return await db.query.students.findFirst({
      where: eq(students.id, studentId),
      with: {
        course: true,
        branch: true,
      } as any,
    });
  }

  async getSubjects(courseId: string, branchId: string, semester: number): Promise<any[]> {
    return await db.select().from(subjects).where(
      and(
        eq(subjects.course_id, courseId),
        eq(subjects.branch_id, branchId),
        eq(subjects.semester, semester)
      )
    );
  }

  async getMasteryScores(studentId: string): Promise<any[]> {
    return await db.query.student_subject_mastery.findMany({
      where: eq(student_subject_mastery.student_id, studentId),
      with: {
        subject: true,
      } as any,
    });
  }

  async getRecentAttempts(studentId: string, limit: number = 5): Promise<any[]> {
    return await db.query.attempts.findMany({
      where: eq(attempts.student_id, studentId),
      orderBy: [desc(attempts.started_at)],
      limit,
      with: {
        quiz: true,
      } as any,
    });
  }

  async updateProfile(studentId: string, data: any): Promise<any> {
    const [updated] = await db.update(students)
      .set(data)
      .where(eq(students.id, studentId))
      .returning();
    return updated;
  }
}
