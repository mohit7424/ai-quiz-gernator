import { RequestHandler, Response, NextFunction } from 'express';
import { InstructorService } from '../services/instructor.service';
import { AuthRequest } from '../../../middleware/auth';
import { z } from 'zod';

const getInstructorsSchema = z.object({
  limit: z.coerce.number().positive().optional(),
  offset: z.coerce.number().nonnegative().optional(),
});

export class InstructorController {
  private instructorService: InstructorService;

  constructor() {
    this.instructorService = new InstructorService();
  }

  // Get all instructors (admin only)
  getInstructors = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role !== 'admin') {
        throw { status: 403, message: 'Only admin can view instructors' };
      }

      const { limit = 20, offset = 0 } = getInstructorsSchema.parse(req.query);
      const instructors = await this.instructorService.getInstructors(limit, offset);
      res.status(200).json({ success: true, data: instructors });
    } catch (error) {
      next(error);
    }
  };

  // Get instructor by ID (admin only)
  getInstructorById = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role !== 'admin') {
        throw { status: 403, message: 'Only admin can view instructor details' };
      }

      const { instructorId } = req.params;
      const instructor = await this.instructorService.getInstructorById(instructorId);
      res.status(200).json({ success: true, data: instructor });
    } catch (error) {
      next(error);
    }
  };

  // Update instructor (admin only)
  updateInstructor = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role !== 'admin') {
        throw { status: 403, message: 'Only admin can update instructors' };
      }

      const { instructorId } = req.params;
      const updateSchema = z.object({
        name: z.string().trim().optional(),
        email: z.string().email().optional(),
        password: z.string().min(6).optional(),
      });

      const validatedData = updateSchema.parse(req.body);
      const instructor = await this.instructorService.updateInstructor(instructorId, validatedData);
      res.status(200).json({ success: true, data: instructor });
    } catch (error) {
      next(error);
    }
  };

  // Delete instructor (admin only)
  deleteInstructor = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role !== 'admin') {
        throw { status: 403, message: 'Only admin can delete instructors' };
      }

      const { instructorId } = req.params;
      await this.instructorService.deleteInstructor(instructorId);
      res.status(200).json({ success: true, message: 'Instructor deleted' });
    } catch (error) {
      next(error);
    }
  };

  getProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role !== 'instructor') {
        throw { status: 403, message: 'Only instructors can view their profile' };
      }

      const instructor = await this.instructorService.getInstructorById(req.user.id);
      res.status(200).json({ success: true, data: instructor });
    } catch (error) {
      next(error);
    }
  };

  // Update own profile
  updateProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role !== 'instructor') {
        throw { status: 403, message: 'Only instructors can update their profile' };
      }

      const updateSchema = z.object({
        name: z.string().trim().optional(),
      });

      const validatedData = updateSchema.parse(req.body);
      const instructor = await this.instructorService.updateInstructor(req.user.id, validatedData);
      res.status(200).json({ success: true, data: instructor });
    } catch (error) {
      next(error);
    }
  };

  getQuestionStats = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const filterSchema = z.object({
        courseId: z.string().optional(),
        branchId: z.string().optional(),
        semester: z.coerce.number().optional(),
        subjectId: z.string().optional(),
      });
      const filters = filterSchema.parse(req.query);
      const stats = await this.instructorService.getQuestionStats(filters);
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
        semester: z.coerce.number().optional(),
        subjectId: z.string().optional(),
      });
      const filters = filterSchema.parse(req.query);
      const progress = await this.instructorService.getStudentProgress(filters);
      res.status(200).json({ success: true, data: progress });
    } catch (error) {
      next(error);
    }
  };

  getQuizAnalytics = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { quizId } = req.query;
      const analytics = await this.instructorService.getQuizAnalytics(quizId as string);
      res.status(200).json({ success: true, data: analytics });
    } catch (error) {
      next(error);
    }
  };

  getUploadJobs = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const jobs = await this.instructorService.getUploadJobs(userId);
      res.status(200).json({ success: true, data: jobs });
    } catch (error) {
      next(error);
    }
  };

  getInstructorQuestionUploads = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role !== 'admin') {
        throw { status: 403, message: 'Only admin can view instructor upload stats' };
      }

      const stats = await this.instructorService.getInstructorQuestionUploads();
      res.status(200).json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  };
}
