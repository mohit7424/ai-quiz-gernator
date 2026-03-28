import { RequestHandler, Response, NextFunction } from 'express';
import { HierarchyService } from '../services/hierarchy.service';
import { AuthRequest } from '../../../middleware/auth';
import { z } from 'zod';

// Validation schemas
const createCourseSchema = z.object({
  name: z.string().trim().min(1).max(255),
  code: z.string().trim().min(1).max(32),
});

const createBranchSchema = z.object({
  course_id: z.string().uuid(),
  name: z.string().trim().min(1).max(255),
  code: z.string().trim().min(1).max(32).optional(),
});

const createAcademicYearSchema = z.object({
  course_id: z.string().uuid(),
  branch_id: z.string().uuid().optional(),
  year_number: z.number().int().min(1),
  label: z.string().trim().optional(),
});

const createSubjectSchema = z.object({
  course_id: z.string().uuid(),
  branch_id: z.string().uuid(),
  semester: z.number().int().min(1),
  name: z.string().trim().min(1).max(255),
  code: z.string().trim().min(1).max(64).optional(),
  description: z.string().trim().optional(),
});

export class HierarchyController {
  private hierarchyService: HierarchyService;

  constructor() {
    this.hierarchyService = new HierarchyService();
  }

  // Course endpoints
  createCourse = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validatedData = createCourseSchema.parse(req.body);
      const course = await this.hierarchyService.createCourse(validatedData);
      res.status(201).json({ success: true, data: course });
    } catch (error) {
      next(error);
    }
  };

  getCourses = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const courses = await this.hierarchyService.getCourses();
      res.status(200).json({ success: true, data: courses });
    } catch (error) {
      next(error);
    }
  };

  getCourseById = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { courseId } = req.params;
      const course = await this.hierarchyService.getCourseById(courseId);
      res.status(200).json({ success: true, data: course });
    } catch (error) {
      next(error);
    }
  };

  updateCourse = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { courseId } = req.params;
      const validatedData = createCourseSchema.partial().parse(req.body);
      const course = await this.hierarchyService.updateCourse(courseId, validatedData);
      res.status(200).json({ success: true, data: course });
    } catch (error) {
      next(error);
    }
  };

  deleteCourse = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { courseId } = req.params;
      await this.hierarchyService.deleteCourse(courseId);
      res.status(200).json({ success: true, message: 'Course deleted' });
    } catch (error) {
      next(error);
    }
  };

  // Branch endpoints
  createBranch = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validatedData = createBranchSchema.parse(req.body);
      const branch = await this.hierarchyService.createBranch(validatedData);
      res.status(201).json({ success: true, data: branch });
    } catch (error) {
      next(error);
    }
  };

  getBranchesByCourse = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { courseId } = req.params;
      const branches = await this.hierarchyService.getBranchesByCourse(courseId);
      res.status(200).json({ success: true, data: branches });
    } catch (error) {
      next(error);
    }
  };

  updateBranch = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { branchId } = req.params;
      const validatedData = createBranchSchema.partial().parse(req.body);
      const branch = await this.hierarchyService.updateBranch(branchId, validatedData);
      res.status(200).json({ success: true, data: branch });
    } catch (error) {
      next(error);
    }
  };

  deleteBranch = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { branchId } = req.params;
      await this.hierarchyService.deleteBranch(branchId);
      res.status(200).json({ success: true, message: 'Branch deleted' });
    } catch (error) {
      next(error);
    }
  };

  // Academic Year endpoints
  createAcademicYear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validatedData = createAcademicYearSchema.parse(req.body);
      const year = await this.hierarchyService.createAcademicYear(validatedData);
      res.status(201).json({ success: true, data: year });
    } catch (error) {
      next(error);
    }
  };

  getAcademicYears = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { courseId } = req.query;
      const years = await this.hierarchyService.getAcademicYears(
        courseId as string
      );
      res.status(200).json({ success: true, data: years });
    } catch (error) {
      next(error);
    }
  };

  updateAcademicYear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { yearId } = req.params;
      const validatedData = createAcademicYearSchema.partial().parse(req.body);
      const year = await this.hierarchyService.updateAcademicYear(yearId, validatedData);
      res.status(200).json({ success: true, data: year });
    } catch (error) {
      next(error);
    }
  };

  deleteAcademicYear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { yearId } = req.params;
      await this.hierarchyService.deleteAcademicYear(yearId);
      res.status(200).json({ success: true, message: 'Academic year deleted' });
    } catch (error) {
      next(error);
    }
  };

  // Semester endpoints (Virtual/Static)
  getSemesters = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { courseId, yearId } = req.query;
      
      if (!yearId || typeof yearId !== 'string') {
        return res.status(200).json({ success: true, data: [] });
      }

      // Quick UUID format check to avoid PG crash
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(yearId)) {
        return res.status(200).json({ success: true, data: [] });
      }
      
      const semesters = await this.hierarchyService.getSemesters(
        courseId as string,
        yearId as string
      );
      
      res.status(200).json({ success: true, data: semesters });
    } catch (error: any) {
      console.error('[HierarchyController] getSemesters ERROR:', error);
      next(error);
    }
  };

  // Subject endpoints
  createSubject = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validatedData = createSubjectSchema.parse(req.body);
      const subject = await this.hierarchyService.createSubject(validatedData);
      res.status(201).json({ success: true, data: subject });
    } catch (error) {
      next(error);
    }
  };

  getSubjectsBySemester = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { semester } = req.params; // semester number (1, 2, 3...)
      const { courseId, branchId } = req.query;
      
      if (!courseId || !branchId || typeof courseId !== 'string' || typeof branchId !== 'string') {
        return res.status(400).json({ success: false, message: 'courseId and branchId are required' });
      }

      const semesterNum = parseInt(semester);
      if (isNaN(semesterNum)) {
        return res.status(400).json({ success: false, message: 'Invalid semester number' });
      }

      const subjects = await this.hierarchyService.getSubjectsBySemester(
        semesterNum,
        courseId,
        branchId
      );
      res.status(200).json({ success: true, data: subjects });
    } catch (error) {
      next(error);
    }
  };

  getAllSubjects = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjects = await this.hierarchyService.getAllSubjects();
      res.status(200).json({ success: true, data: subjects });
    } catch (error) {
      next(error);
    }
  };

  updateSubject = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { subjectId } = req.params;
      const validatedData = createSubjectSchema.partial().parse(req.body);
      const subject = await this.hierarchyService.updateSubject(subjectId, validatedData);
      res.status(200).json({ success: true, data: subject });
    } catch (error) {
      next(error);
    }
  };

  deleteSubject = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { subjectId } = req.params;
      await this.hierarchyService.deleteSubject(subjectId);
      res.status(200).json({ success: true, message: 'Subject deleted' });
    } catch (error) {
      next(error);
    }
  };
}
