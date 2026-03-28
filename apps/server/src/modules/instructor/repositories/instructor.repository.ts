import { db } from '../../../../db';
import { users } from '../../../../db/schema';
import { eq } from 'drizzle-orm';

export class InstructorRepository {
  
  async getInstructors(limit: number = 20, offset: number = 0) {
    return await db.query.users.findMany({
      where: eq(users.role, 'instructor'),
      limit,
      offset,
      columns: {
        id: true,
        email: true,
        name: true,
        role: true,
        created_at: true,
        password_hash: false, // Exclude password hash
      },
    });
  }

  async getInstructorById(instructorId: string) {
    const instructor = await db.query.users.findFirst({
      where: eq(users.id, instructorId),
      columns: {
        id: true,
        email: true,
        name: true,
        role: true,
        created_at: true,
        password_hash: false, // Exclude password hash
      },
    });
    return instructor;
  }

  async updateInstructor(instructorId: string, data: any) {
    const [instructor] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, instructorId))
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        created_at: users.created_at,
      });
    return instructor;
  }

  async deleteInstructor(instructorId: string) {
    const { quizzes, csv_import_jobs, password_reset_otps, question_flags } = require('../../../../db/schema');
    
    return await db.transaction(async (tx) => {
      // Detach resources instead of deleting them (Prevent cascade)
      await tx.update(quizzes)
        .set({ created_by: null })
        .where(eq(quizzes.created_by, instructorId));

      await tx.update(csv_import_jobs)
        .set({ uploaded_by: null })
        .where(eq(csv_import_jobs.uploaded_by, instructorId));

      await tx.update(question_flags)
        .set({ reporter_id: null })
        .where(eq(question_flags.reporter_id, instructorId));

      // Clean up sensitive/temporary data for this user
      await tx.delete(password_reset_otps)
        .where(eq(password_reset_otps.user_id, instructorId));

      // Finally delete the user
      const result = await tx
        .delete(users)
        .where(eq(users.id, instructorId))
        .returning();
      
      return result.length > 0;
    });
  }
}
