import { db } from '../../../../db';
import { courses, branches, academic_years, subjects } from '../../../../db/schema';
import { eq, and, asc } from 'drizzle-orm';

export class HierarchyRepository {
  
  // Course repository methods
  async createCourse(data: { name: string; code: string }) {
    const [course] = await db.insert(courses).values(data).returning();
    return course;
  }

  async getCourses() {
    return await db.select().from(courses);
  }

  async getCourseById(courseId: string) {
    const result = await db.select().from(courses).where(eq(courses.id, courseId));
    return result[0] || null;
  }

  async updateCourse(courseId: string, data: Partial<{ name: string; code: string }>) {
    const [course] = await db
      .update(courses)
      .set(data)
      .where(eq(courses.id, courseId))
      .returning();
    return course;
  }

  async deleteCourse(courseId: string) {
    const result = await db
      .delete(courses)
      .where(eq(courses.id, courseId))
      .returning();
    return result.length > 0;
  }

  // Branch repository methods
  async createBranch(data: { course_id: string; name: string; code?: string }) {
    const [branch] = await db.insert(branches).values(data).returning();
    return branch;
  }

  async getBranchesByCourse(courseId: string) {
    return await db.select().from(branches).where(eq(branches.course_id, courseId));
  }

  async getFirstBranchByCourse(courseId: string) {
    const result = await db
      .select()
      .from(branches)
      .where(eq(branches.course_id, courseId))
      .orderBy(asc(branches.created_at))
      .limit(1);
    return result[0] || null;
  }

  async updateBranch(branchId: string, data: Partial<{ course_id: string; name: string; code: string }>) {
    const [branch] = await db
      .update(branches)
      .set(data)
      .where(eq(branches.id, branchId))
      .returning();
    return branch;
  }

  async deleteBranch(branchId: string) {
    const result = await db
      .delete(branches)
      .where(eq(branches.id, branchId))
      .returning();
    return result.length > 0;
  }

  // Academic Year repository methods
  async createAcademicYear(data: { course_id: string; branch_id: string; year_number: number; label?: string }) {
    const [year] = await db.insert(academic_years).values(data).returning();
    return year;
  }

  async getAcademicYears(courseId?: string) {
    let query = db.select().from(academic_years);

    if (courseId) {
      return await query.where(eq(academic_years.course_id, courseId));
    }

    return await query;
  }

  async getAcademicYearById(yearId: string) {
    const result = await db.select().from(academic_years).where(eq(academic_years.id, yearId)).limit(1);
    return result[0] || null;
  }

  async updateAcademicYear(yearId: string, data: Partial<{ course_id: string; branch_id: string; year_number: number; label: string }>) {
    const [year] = await db
      .update(academic_years)
      .set(data)
      .where(eq(academic_years.id, yearId))
      .returning();
    return year;
  }

  async deleteAcademicYear(yearId: string) {
    const result = await db
      .delete(academic_years)
      .where(eq(academic_years.id, yearId))
      .returning();
    return result.length > 0;
  }

  // Subject repository methods
  async createSubject(data: { course_id: string; branch_id: string; semester: number; name: string; code?: string; description?: string }) {
    const [subject] = await db.insert(subjects).values(data).returning();
    return subject;
  }

  async getSubjectsBySemester(semester: number, courseId: string, branchId: string) {
    return await db.select().from(subjects).where(
      and(
        eq(subjects.semester, semester),
        eq(subjects.course_id, courseId),
        eq(subjects.branch_id, branchId)
      )
    );
  }

  async getAllSubjects() {
    return await db.select().from(subjects);
  }

  async updateSubject(subjectId: string, data: Partial<{ course_id: string; branch_id: string; semester: number; name: string; code: string; description: string }>) {
    const [subject] = await db
      .update(subjects)
      .set(data)
      .where(eq(subjects.id, subjectId))
      .returning();
    return subject;
  }

  async deleteSubject(subjectId: string) {
    const result = await db
      .delete(subjects)
      .where(eq(subjects.id, subjectId))
      .returning();
    return result.length > 0;
  }
}
