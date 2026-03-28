import { RequestHandler, Response, NextFunction } from 'express';
import { AuthRequest } from '../../../middleware/auth';
import multer from 'multer';
import { z } from 'zod';
import { AdminService } from '../../admin/services/admin.service';
import { CategoryService } from '../services/category.service';
import { QuizService } from '../../quiz/services/quiz.service';
import { QuestionBankService } from '../services/question-bank.service';
import fs from 'fs/promises';

const csvMappingSchema = z.object({
  question: z.string().min(1).optional(),
  option_a: z.string().min(1).optional(),
  option_b: z.string().min(1).optional(),
  option_c: z.string().min(1).optional(),
  option_d: z.string().min(1).optional(),
  correct_option: z.string().min(1).optional(),
  difficulty: z.string().min(1).optional(),
  images: z.string().min(1).optional(),
  explanation: z.string().min(1).optional(),
});

const createMergeQuizSchema = z.object({
  title: z.string().trim().min(1).max(255),
  description: z.string().trim().optional(),
  subject_ids: z.array(z.string().uuid()).min(1),
  time_limit: z.number().int().min(1).optional(),
  total_marks: z.number().int().min(1).optional(),
  assignment_course_id: z.string().uuid(),
  assignment_year_id: z.string().uuid().optional(),
  assignment_branch_id: z.string().uuid().optional(),
  assignment_semester: z.coerce.number().int().min(1).max(8).optional(),
});

const generatePracticeSchema = z.object({
  subject_id: z.string().uuid(),
  title: z.string().trim().min(1).max(255).optional(),
  question_count: z.coerce.number().int().min(5).max(40).default(10),
  time_limit_minutes: z.coerce.number().int().min(1).max(180).default(20),
  instructions: z.string().trim().max(2000).optional(),
});

const questionBankFiltersSchema = z.object({
  course_id: z.string().uuid().optional(),
  branch_id: z.string().uuid().optional(),
  semester: z.coerce.number().int().min(1).max(8).optional(),
  subject_id: z.string().uuid().optional(),
});

const updateQuestionSchema = z.object({
  question_text: z.string().trim().min(10).optional(),
  option_a: z.string().trim().min(1).optional(),
  option_b: z.string().trim().min(1).optional(),
  option_c: z.string().trim().optional().nullable(),
  option_d: z.string().trim().optional().nullable(),
  correct_option: z.enum(['A', 'B', 'C', 'D']).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  explanation: z.string().trim().optional().nullable(),
  images: z.array(z.string().trim().min(1)).optional(),
});

const createQuizFromBankSchema = z.object({
  source_question_bank_id: z.string().uuid(),
  title: z.string().trim().min(1).max(255),
  question_count: z.coerce.number().int().min(1).max(200),
  time_limit_minutes: z.coerce.number().int().min(1).max(240).default(30),
  total_marks: z.coerce.number().int().min(1).max(1000).default(100),
  course_id: z.string().uuid(),
  branch_id: z.string().uuid().optional(),
  semester: z.coerce.number().int().min(1).max(8).optional(),
});

const createQuizFromHierarchySchema = z.object({
  title: z.string().trim().min(1).max(255),
  question_count: z.coerce.number().int().min(1).max(200),
  time_limit_minutes: z.coerce.number().int().min(1).max(240).default(30),
  total_marks: z.coerce.number().int().min(1).max(1000).default(100),
  assignment_course_id: z.string().uuid(),
  assignment_branch_id: z.string().uuid().optional(),
  assignment_semester: z.coerce.number().int().min(1).max(8).optional(),
  source_course_id: z.string().uuid(),
  source_branch_id: z.string().uuid().optional(),
  source_semester: z.coerce.number().int().min(1).max(8).optional(),
  source_subject_id: z.string().uuid().optional(),
});

const createQuizFromAiSchema = z.object({
  subject_id: z.string().uuid(),
  title: z.string().trim().min(1).max(255),
  question_count: z.coerce.number().int().min(5).max(40).default(10),
  time_limit_minutes: z.coerce.number().int().min(1).max(240).default(30),
  total_marks: z.coerce.number().int().min(1).max(1000).default(100),
  assignment_course_id: z.string().uuid(),
  assignment_year_id: z.string().uuid().optional(),
  assignment_branch_id: z.string().uuid().optional(),
  assignment_semester: z.coerce.number().int().min(1).max(8).optional(),
  instructions: z.string().trim().max(2000).optional(),
});

const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const isCsv = file.mimetype === 'text/csv' || file.originalname.toLowerCase().endsWith('.csv');
    if (!isCsv) {
      return callback(new Error('Only CSV uploads are supported'));
    }

    callback(null, true);
  },
});

const pdfUpload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const isPdf = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return callback(new Error('Only PDF uploads are supported'));
    }

    callback(null, true);
  },
});

export class QuizController {
  private adminService: AdminService;
  private categoryService: CategoryService;
  private quizService: QuizService;
  private questionBankService: QuestionBankService;
  
  static uploadMiddleware: RequestHandler = upload.single('csv');
  static uploadPdfMiddleware: RequestHandler = pdfUpload.single('notes');

  constructor() {
    this.adminService = new AdminService();
    this.categoryService = new CategoryService();
    this.quizService = new QuizService();
    this.questionBankService = new QuestionBankService();
  }

  // CSV upload for question import
  uploadCsv = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const file = req.file;
      if (!file) {
        throw { status: 400, message: 'No file uploaded' };
      }

      let mapping: Record<string, string> | undefined;
      if (typeof req.body?.mapping === 'string' && req.body.mapping.trim().length > 0) {
        try {
          const parsed = csvMappingSchema.parse(JSON.parse(req.body.mapping));
          mapping = Object.fromEntries(
            Object.entries(parsed).filter(([, value]) => typeof value === 'string' && value.length > 0)
          ) as Record<string, string>;
        } catch {
          throw { status: 400, message: 'Invalid CSV mapping payload' };
        }
      }

      const userId = req.user?.id;
      if (!userId) {
        throw { status: 401, message: 'Unauthorized' };
      }

      const { subject_id } = req.body;
      const questionBankTitle = String(req.body?.question_bank_title || req.body?.quiz_title || '').trim();
      if (!subject_id || !questionBankTitle) {
        throw { status: 400, message: 'Missing subject_id or question_bank_title' };
      }

      const job = await this.adminService.queueCsvImport(file, userId, subject_id, questionBankTitle, mapping);

      res.status(202).json({
        success: true,
        message: 'CSV upload started.',
        data: job,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Special action: Merge multiple subjects and create a quiz immediately
   */
  createMergeQuiz = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validatedData = createMergeQuizSchema.parse(req.body);

      if (!validatedData.assignment_branch_id && validatedData.assignment_semester) {
        throw { status: 400, message: 'assignment_branch_id is required when assignment_semester is provided' };
      }
      
      // 1. Create a category to represent the merged pool
      const category = await this.categoryService.createCategory({
        name: `${validatedData.title} (Pooled)`,
        description: validatedData.description || `Merged set for ${validatedData.title}`,
        subject_ids: validatedData.subject_ids
      });

      // 2. Create the actual quiz linking to this category
      const quiz = await this.quizService.createQuiz({
        title: validatedData.title,
        category_id: category.id,
        course_id: validatedData.assignment_course_id,
        branch_id: validatedData.assignment_branch_id || null,
        semester: validatedData.assignment_semester || null,
        time_limit: validatedData.time_limit || 60,
        total_marks: validatedData.total_marks || 100,
        type: 'practice',
        metadata: {
          assignment_scope: {
            course_id: validatedData.assignment_course_id,
            year_id: validatedData.assignment_year_id || null,
            branch_id: validatedData.assignment_branch_id || null,
            semester: validatedData.assignment_semester || null,
          },
        },
        settings: {
          randomize: true,
          show_explanation: true
        }
      });

      res.status(201).json({
        success: true,
        message: 'Quiz created from merged subjects successfully',
        data: quiz
      });
    } catch (error) {
      next(error);
    }
  };

  generatePracticeSet = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw { status: 401, message: 'Unauthorized' };
      }

      const payload = generatePracticeSchema.parse(req.body);
      const questionBankTitle = payload.title?.trim();
      if (!questionBankTitle) {
        throw { status: 400, message: 'title is required for queued AI generation jobs' };
      }

      const data = await this.adminService.queueAiSubjectGeneration({
        userId,
        subjectId: payload.subject_id,
        questionBankTitle,
        questionCount: payload.question_count,
        timeLimitMinutes: payload.time_limit_minutes,
        instructions: payload.instructions?.trim() || undefined,
      });

      res.status(202).json({
        success: true,
        message: 'AI generation started. Track progress in Recent Jobs.',
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  generatePracticeSetFromNotes = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const file = req.file;

    try {
      const userId = req.user?.id;
      if (!userId) {
        throw { status: 401, message: 'Unauthorized' };
      }

      if (!file) {
        throw { status: 400, message: 'No notes PDF file uploaded' };
      }

      const payload = generatePracticeSchema.parse(req.body);
      const questionBankTitle = payload.title?.trim();
      if (!questionBankTitle) {
        throw { status: 400, message: 'title is required for notes generation jobs' };
      }

      const data = await this.adminService.queueNotesToQuizGeneration({
        file,
        userId,
        subjectId: payload.subject_id,
        questionBankTitle,
        questionCount: payload.question_count,
        timeLimitMinutes: payload.time_limit_minutes,
        instructions: payload.instructions?.trim() || undefined,
      });

      res.status(202).json({
        success: true,
        message: 'Notes-to-quiz generation started. Track progress in Recent Jobs.',
        data,
      });
    } catch (error) {
      if (file?.path) {
        await fs.unlink(file.path).catch(() => null);
      }
      next(error);
    }
  };

  getQuestionBanks = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const filters = questionBankFiltersSchema.parse(req.query);
      const data = await this.questionBankService.getQuestionBanks({
        courseId: filters.course_id,
        branchId: filters.branch_id,
        semester: filters.semester,
        subjectId: filters.subject_id,
      }, req.user?.id, req.user?.role);

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  getQuestionsByQuestionBank = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { questionBankId } = req.params;
      const data = await this.questionBankService.getQuestionsByQuestionBank(questionBankId, req.user?.id, req.user?.role);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  getQuestionsByHierarchy = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const filters = questionBankFiltersSchema.parse(req.query);
      const data = await this.questionBankService.getQuestionsByHierarchy({
        courseId: filters.course_id,
        branchId: filters.branch_id,
        semester: filters.semester,
        subjectId: filters.subject_id,
      }, req.user?.id, req.user?.role);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

  updateQuestionInQuestionBank = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { questionId } = req.params;
      const payload = updateQuestionSchema.parse(req.body);
      const data = await this.questionBankService.updateQuestion(questionId, payload, req.user?.id, req.user?.role);
      res.status(200).json({ success: true, data, message: 'Question updated successfully' });
    } catch (error) {
      next(error);
    }
  };

  archiveQuestionInQuestionBank = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { questionId } = req.params;
      const data = await this.questionBankService.archiveQuestion(questionId, req.user?.id, req.user?.role);
      res.status(200).json({ success: true, data, message: 'Question archived successfully' });
    } catch (error) {
      next(error);
    }
  };

  createQuizFromQuestionBank = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw { status: 401, message: 'Unauthorized' };
      }

      const payload = createQuizFromBankSchema.parse(req.body);
      const data = await this.questionBankService.createPracticeQuizFromQuestionBank({
        sourceQuestionBankId: payload.source_question_bank_id,
        title: payload.title,
        questionCount: payload.question_count,
        timeLimitMinutes: payload.time_limit_minutes,
        totalMarks: payload.total_marks,
        createdBy: userId,
        courseId: payload.course_id,
        branchId: payload.branch_id,
        semester: payload.semester,
      });

      res.status(201).json({
        success: true,
        message: 'Quiz created from question bank successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  createQuizFromHierarchy = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw { status: 401, message: 'Unauthorized' };
      }

      const payload = createQuizFromHierarchySchema.parse(req.body);
      const data = await this.questionBankService.createPracticeQuizFromHierarchy({
        title: payload.title,
        questionCount: payload.question_count,
        timeLimitMinutes: payload.time_limit_minutes,
        totalMarks: payload.total_marks,
        createdBy: userId,
        assignmentCourseId: payload.assignment_course_id,
        assignmentBranchId: payload.assignment_branch_id,
        assignmentSemester: payload.assignment_semester,
        sourceCourseId: payload.source_course_id,
        sourceBranchId: payload.source_branch_id,
        sourceSemester: payload.source_semester,
        sourceSubjectId: payload.source_subject_id,
        role: req.user?.role,
      });

      res.status(201).json({
        success: true,
        message: 'Quiz created from hierarchy question pool successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  createQuizFromAi = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw { status: 401, message: 'Unauthorized' };
      }

      const payload = createQuizFromAiSchema.parse(req.body);
      if (!payload.assignment_branch_id && payload.assignment_semester) {
        throw { status: 400, message: 'assignment_branch_id is required when assignment_semester is provided' };
      }

      const data = await this.adminService.queueAiDirectQuizGeneration({
        userId,
        subjectId: payload.subject_id,
        quizTitle: payload.title,
        questionCount: payload.question_count,
        timeLimitMinutes: payload.time_limit_minutes,
        totalMarks: payload.total_marks,
        assignmentCourseId: payload.assignment_course_id,
        assignmentYearId: payload.assignment_year_id,
        assignmentBranchId: payload.assignment_branch_id,
        assignmentSemester: payload.assignment_semester,
        instructions: payload.instructions?.trim() || undefined,
      });

      res.status(202).json({
        success: true,
        message: 'AI quiz creation started. Track progress in Recent Jobs.',
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}
