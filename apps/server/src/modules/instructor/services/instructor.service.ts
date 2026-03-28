import { InstructorRepository } from '../repositories/instructor.repository';
import { AdminRepository } from '../../admin/repositories/admin.repository';

export class InstructorService {
  private instructorRepository: InstructorRepository;
  private adminRepository: AdminRepository;

  constructor() {
    this.instructorRepository = new InstructorRepository();
    this.adminRepository = new AdminRepository();
  }

  async getInstructors(limit: number = 20, offset: number = 0) {
    return await this.instructorRepository.getInstructors(limit, offset);
  }

  async getInstructorById(instructorId: string) {
    const instructor = await this.instructorRepository.getInstructorById(instructorId);
    if (!instructor) {
      throw { status: 404, message: 'Instructor not found' };
    }
    return instructor;
  }

  async updateInstructor(instructorId: string, data: Partial<{ name: string; email: string; password?: string }>) {
    const updateData: any = { ...data };
    
    if (data.password) {
      const bcrypt = require('bcryptjs');
      updateData.password_hash = await bcrypt.hash(data.password, 10);
      delete updateData.password;
    }

    const instructor = await this.instructorRepository.updateInstructor(instructorId, updateData);
    if (!instructor) {
      throw { status: 404, message: 'Instructor not found' };
    }
    return instructor;
  }

  async deleteInstructor(instructorId: string) {
    const deleted = await this.instructorRepository.deleteInstructor(instructorId);
    if (!deleted) {
      throw { status: 404, message: 'Instructor not found' };
    }
  }

  async getQuestionStats(filters?: any) {
    return await this.adminRepository.getQuestionStats(filters);
  }

  async getStudentProgress(filters?: any) {
    return await this.adminRepository.getStudentProgress(filters);
  }

  async getQuizAnalytics(quizId?: string) {
    return await this.adminRepository.getQuizAnalytics(quizId);
  }

  async getUploadJobs(userId?: string) {
    return await this.adminRepository.getImportJobs(userId);
  }

  async getInstructorQuestionUploads() {
    return await this.adminRepository.getInstructorQuestionUploads();
  }
}
