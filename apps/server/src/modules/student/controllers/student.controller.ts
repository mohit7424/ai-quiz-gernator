import { Response, NextFunction } from 'express';
import { StudentService } from '../services/student.service';
import { AuthRequest } from '../../../middleware/auth';

export class StudentController {
  private studentService: StudentService;

  constructor() {
    this.studentService = new StudentService();
  }

  getProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      if (!studentId) {
        throw { status: 400, message: 'User is not a student' };
      }
      const profile = await this.studentService.getProfile(studentId);
      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  };

  getDashboard = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      if (!studentId) {
        throw { status: 400, message: 'User is not a student' };
      }
      const dashboardData = await this.studentService.getDashboard(studentId);
      res.status(200).json({
        success: true,
        data: dashboardData,
      });
    } catch (error) {
      next(error);
    }
  };

  getSubjects = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      if (!studentId) {
        throw { status: 400, message: 'User is not a student' };
      }
      const subjects = await this.studentService.getSubjects(studentId);
      res.status(200).json({
        success: true,
        data: subjects,
      });
    } catch (error) {
      next(error);
    }
  };

  updateProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      if (!studentId) {
        throw { status: 400, message: 'User is not a student' };
      }
      const updated = await this.studentService.updateProfile(studentId, req.body);
      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };
}
