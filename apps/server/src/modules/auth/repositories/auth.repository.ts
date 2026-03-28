import { db } from '../../../../db';
import { users, students, password_reset_otps } from '../../../../db/schema';
import { eq, and, isNull, gt } from 'drizzle-orm';

export class AuthRepository {
  async findUserByEmail(email: string) {
    return await db.query.users.findFirst({
      where: eq(users.email, email),
    });
  }

  async findStudentByRollNo(rollNo: string, collegeId?: string) {
    if (!collegeId) {
      return await db.query.students.findFirst({
        where: eq(students.roll_no, rollNo),
      });
    }
    return await db.query.students.findFirst({
      where: and(eq(students.roll_no, rollNo), eq(students.college_id, collegeId)),
    });
  }

  async createUser(userData: any, studentData?: any) {
    return await db.transaction(async (tx) => {
      let studentId = null;
      if (studentData) {
        const [newStudent] = await tx.insert(students).values(studentData).returning({ id: students.id });
        studentId = newStudent.id;
      }

      const [newUser] = await tx.insert(users).values({
        ...userData,
        student_id: studentId,
      }).returning();

      return newUser;
    });
  }

  async invalidateActivePasswordResetOtps(userId: string) {
    await db
      .update(password_reset_otps)
      .set({ used_at: new Date() })
      .where(and(eq(password_reset_otps.user_id, userId), isNull(password_reset_otps.used_at)));
  }

  async createPasswordResetOtp(userId: string, otpHash: string, expiresAt: Date) {
    const [otpRow] = await db
      .insert(password_reset_otps)
      .values({
        user_id: userId,
        otp_hash: otpHash,
        expires_at: expiresAt,
      })
      .returning();

    return otpRow;
  }

  async findValidPasswordResetOtp(userId: string, otpHash: string) {
    return await db.query.password_reset_otps.findFirst({
      where: and(
        eq(password_reset_otps.user_id, userId),
        eq(password_reset_otps.otp_hash, otpHash),
        isNull(password_reset_otps.used_at),
        gt(password_reset_otps.expires_at, new Date())
      ),
    });
  }

  async markPasswordResetOtpUsed(otpId: string) {
    await db
      .update(password_reset_otps)
      .set({ used_at: new Date() })
      .where(eq(password_reset_otps.id, otpId));
  }

  async updateUserPassword(userId: string, passwordHash: string) {
    await db
      .update(users)
      .set({ password_hash: passwordHash })
      .where(eq(users.id, userId));
  }
}
