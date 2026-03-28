import { importQueue } from '../../../utils/queue';
import { db } from '../../../../db';
import { csv_import_jobs } from '../../../../db/schema';
import { AdminRepository } from '../repositories/admin.repository';
import { AuthService } from '../../auth/services/auth.service';
import path from 'path';

export class AdminService {
  private adminRepository: AdminRepository;
  private authService: AuthService;

  constructor() {
    this.adminRepository = new AdminRepository();
    this.authService = new AuthService();
  }

  async queueCsvImport(file: Express.Multer.File, userId: string, subjectId: string, questionBankTitle: string, mapping?: Record<string, string>) {
    const [job] = await db.insert(csv_import_jobs).values({
      filename: file.originalname,
      uploaded_by: userId,
      job_type: 'csv_import',
      status: 'pending',
      created_at: new Date(),
    }).returning();

    await importQueue.add('csv-import', {
      jobId: job.id,
      filePath: path.resolve(file.path),
      userId,
      subjectId,
      questionBankTitle,
      mapping,
    });

    return job;
  }

  async queueAiSubjectGeneration(input: {
    userId: string;
    subjectId: string;
    questionBankTitle: string;
    questionCount: number;
    timeLimitMinutes: number;
    instructions?: string;
  }) {
    const [job] = await db.insert(csv_import_jobs).values({
      filename: `AI Generate: ${input.questionBankTitle}`,
      uploaded_by: input.userId,
      job_type: 'ai_generate',
      status: 'pending',
      created_at: new Date(),
    }).returning();

    await importQueue.add('ai-generate-subject', {
      jobId: job.id,
      userId: input.userId,
      subjectId: input.subjectId,
      questionBankTitle: input.questionBankTitle,
      questionCount: input.questionCount,
      timeLimitMinutes: input.timeLimitMinutes,
      instructions: input.instructions,
    });

    return job;
  }

  async queueNotesToQuizGeneration(input: {
    file: Express.Multer.File;
    userId: string;
    subjectId: string;
    questionBankTitle: string;
    questionCount: number;
    timeLimitMinutes: number;
    instructions?: string;
  }) {
    const [job] = await db.insert(csv_import_jobs).values({
      filename: `Notes To Quiz: ${input.file.originalname}`,
      uploaded_by: input.userId,
      job_type: 'notes_to_quiz',
      status: 'pending',
      created_at: new Date(),
    }).returning();

    await importQueue.add('ai-generate-notes', {
      jobId: job.id,
      filePath: path.resolve(input.file.path),
      originalFilename: input.file.originalname,
      userId: input.userId,
      subjectId: input.subjectId,
      questionBankTitle: input.questionBankTitle,
      questionCount: input.questionCount,
      timeLimitMinutes: input.timeLimitMinutes,
      instructions: input.instructions,
    });

    return job;
  }

  async queueAiDirectQuizGeneration(input: {
    userId: string;
    subjectId: string;
    quizTitle: string;
    questionCount: number;
    timeLimitMinutes: number;
    totalMarks: number;
    assignmentCourseId: string;
    assignmentYearId?: string;
    assignmentBranchId?: string;
    assignmentSemester?: number;
    instructions?: string;
  }) {
    const [job] = await db.insert(csv_import_jobs).values({
      filename: `AI Direct Quiz: ${input.quizTitle}`,
      uploaded_by: input.userId,
      job_type: 'ai_direct_quiz',
      status: 'pending',
      created_at: new Date(),
    }).returning();

    await importQueue.add('ai-generate-direct-quiz', {
      jobId: job.id,
      userId: input.userId,
      subjectId: input.subjectId,
      quizTitle: input.quizTitle,
      questionCount: input.questionCount,
      timeLimitMinutes: input.timeLimitMinutes,
      totalMarks: input.totalMarks,
      assignmentCourseId: input.assignmentCourseId,
      assignmentYearId: input.assignmentYearId,
      assignmentBranchId: input.assignmentBranchId,
      assignmentSemester: input.assignmentSemester,
      instructions: input.instructions,
    });

    return job;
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

  async getSubjects() {
    return await this.adminRepository.getSubjects();
  }

  async createInstructor(data: { email: string; password: string; name: string }) {
    return await this.authService.createInstructorByAdmin(data);
  }

  async getImportJobs(userId?: string) {
    return await this.adminRepository.getImportJobs(userId);
  }
}
