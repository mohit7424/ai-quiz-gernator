import { HierarchyRepository } from '../repositories/hierarchy.repository';

export class HierarchyService {
  private hierarchyRepository: HierarchyRepository;

  constructor() {
    this.hierarchyRepository = new HierarchyRepository();
  }

  // Course operations
  async createCourse(data: { name: string; code: string }) {
    const course = await this.hierarchyRepository.createCourse(data);
    if (!course) {
      throw { status: 500, message: 'Failed to create course' };
    }
    return course;
  }

  async getCourses() {
    return await this.hierarchyRepository.getCourses();
  }

  async getCourseById(courseId: string) {
    const course = await this.hierarchyRepository.getCourseById(courseId);
    if (!course) {
      throw { status: 404, message: 'Course not found' };
    }
    return course;
  }

  async updateCourse(courseId: string, data: Partial<{ name: string; code: string }>) {
    const course = await this.hierarchyRepository.updateCourse(courseId, data);
    if (!course) {
      throw { status: 404, message: 'Course not found' };
    }
    return course;
  }

  async deleteCourse(courseId: string) {
    const deleted = await this.hierarchyRepository.deleteCourse(courseId);
    if (!deleted) {
      throw { status: 404, message: 'Course not found' };
    }
  }

  // Branch operations
  async createBranch(data: { course_id: string; name: string; code?: string }) {
    const branch = await this.hierarchyRepository.createBranch(data);
    if (!branch) {
      throw { status: 500, message: 'Failed to create branch' };
    }
    return branch;
  }

  async getBranchesByCourse(courseId: string) {
    return await this.hierarchyRepository.getBranchesByCourse(courseId);
  }

  async updateBranch(branchId: string, data: Partial<{ course_id: string; name: string; code: string }>) {
    const branch = await this.hierarchyRepository.updateBranch(branchId, data);
    if (!branch) {
      throw { status: 404, message: 'Branch not found' };
    }
    return branch;
  }

  async deleteBranch(branchId: string) {
    const deleted = await this.hierarchyRepository.deleteBranch(branchId);
    if (!deleted) {
      throw { status: 404, message: 'Branch not found' };
    }
  }

  private async resolveBranchForCourse(courseId: string, preferredBranchId?: string) {
    if (preferredBranchId) {
      return preferredBranchId;
    }

    const firstBranch = await this.hierarchyRepository.getFirstBranchByCourse(courseId);
    if (!firstBranch) {
      throw { status: 400, message: 'Create at least one branch in this course first' };
    }

    return firstBranch.id;
  }

  private semesterRangeForYear(yearNumber: number) {
    const first = yearNumber * 2 - 1;
    return [first, first + 1] as const;
  }

  // Academic Year operations
  async createAcademicYear(data: { course_id: string; branch_id?: string; year_number: number; label?: string }) {
    const branchId = await this.resolveBranchForCourse(data.course_id, data.branch_id);
    const year = await this.hierarchyRepository.createAcademicYear({
      ...data,
      branch_id: branchId,
    });
    if (!year) {
      throw { status: 500, message: 'Failed to create academic year' };
    }
    return year;
  }

  async getAcademicYears(courseId?: string) {
    return await this.hierarchyRepository.getAcademicYears(courseId);
  }

  async updateAcademicYear(yearId: string, data: Partial<{ course_id: string; branch_id?: string; year_number: number; label: string }>) {
    const year = await this.hierarchyRepository.updateAcademicYear(yearId, data);
    if (!year) {
      throw { status: 404, message: 'Academic year not found' };
    }
    return year;
  }

  async deleteAcademicYear(yearId: string) {
    const deleted = await this.hierarchyRepository.deleteAcademicYear(yearId);
    if (!deleted) {
      throw { status: 404, message: 'Academic year not found' };
    }
  }

  // Virtual Semester operations (Static based on Year)
  async getSemesters(courseId?: string, yearId?: string) {
    if (!yearId) {
      return [];
    }
    const year = await this.hierarchyRepository.getAcademicYearById(yearId);
    if (!year) {
      const error: any = new Error('Academic year not found');
      error.status = 404;
      throw error;
    }

    const [sem1, sem2] = this.semesterRangeForYear(year.year_number);
    return [
      { id: sem1.toString(), semester_number: sem1, label: `Semester ${sem1}`, year_id: yearId },
      { id: sem2.toString(), semester_number: sem2, label: `Semester ${sem2}`, year_id: yearId },
    ];
  }

  // Subject operations
  async createSubject(data: { course_id: string; branch_id: string; semester: number; name: string; code?: string; description?: string }) {
    const subject = await this.hierarchyRepository.createSubject(data);
    if (!subject) {
      throw { status: 500, message: 'Failed to create subject' };
    }
    return subject;
  }

  async getSubjectsBySemester(semester: number, courseId: string, branchId: string) {
    return await this.hierarchyRepository.getSubjectsBySemester(semester, courseId, branchId);
  }

  async getAllSubjects() {
    return await this.hierarchyRepository.getAllSubjects();
  }

  async updateSubject(subjectId: string, data: Partial<{ course_id: string; branch_id: string; semester: number; name: string; code: string; description: string }>) {
    const subject = await this.hierarchyRepository.updateSubject(subjectId, data);
    if (!subject) {
      throw { status: 404, message: 'Subject not found' };
    }
    return subject;
  }

  async deleteSubject(subjectId: string) {
    const deleted = await this.hierarchyRepository.deleteSubject(subjectId);
    if (!deleted) {
      throw { status: 404, message: 'Subject not found' };
    }
  }
}
