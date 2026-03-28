import { RequestHandler, Response, NextFunction } from 'express';
import { AdminService } from '../services/admin.service';
import { AuthRequest } from '../../../middleware/auth';
import multer from 'multer';
import { z } from 'zod';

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

export class AdminController {
  private adminService: AdminService;
  static uploadMiddleware: RequestHandler = upload.single('csv');

  constructor() {
    this.adminService = new AdminService();
  }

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
        throw { status: 400, message: 'Subject and question bank title are required for import' };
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

  getQuestionStats = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const filterSchema = z.object({
        courseId: z.string().optional(),
        branchId: z.string().optional(),
        semesterId: z.string().optional(),
        subjectId: z.string().optional(),
      });
      const filters = filterSchema.parse(req.query);
      const stats = await this.adminService.getQuestionStats(filters);
      res.status(200).json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  };

  getStudentProgress = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const filterSchema = z.object({
        courseId: z.string().optional(),
        branchId: z.string().optional(),
        year: z.coerce.number().optional(),
        semesterId: z.string().optional(),
        subjectId: z.string().optional(),
      });
      const filters = filterSchema.parse(req.query);
      const progress = await this.adminService.getStudentProgress(filters);
      res.status(200).json({ success: true, data: progress });
    } catch (error) {
      next(error);
    }
  };

  getQuizAnalytics = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { quizId } = req.query;
      const analytics = await this.adminService.getQuizAnalytics(quizId as string);
      res.status(200).json({ success: true, data: analytics });
    } catch (error) {
      next(error);
    }
  };

  getSubjects = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjects = await this.adminService.getSubjects();
      res.status(200).json({ success: true, data: subjects });
    } catch (error) {
      next(error);
    }
  };

  createInstructor = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validatedData = z.object({
        email: z.string().trim().email(),
        password: z.string().min(8).max(128),
        name: z.string().trim().min(1).max(120),
      }).parse(req.body);
      
      const instructor = await this.adminService.createInstructor(validatedData);
      res.status(201).json({ success: true, data: instructor });
    } catch (error) {
      next(error);
    }
  };
}
