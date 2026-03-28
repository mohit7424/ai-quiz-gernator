import { Response, NextFunction } from 'express';
import { QuizService } from '../services/quiz.service';
import { AuthRequest } from '../../../middleware/auth';
import { StudentService } from '../../student/services/student.service';
import { sanitizeQuestions } from '../../../utils/question';

export class QuizController {
  private quizService: QuizService;
  private studentService: StudentService;

  constructor() {
    this.quizService = new QuizService();
    this.studentService = new StudentService();
  }

  getQuizzes = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      let filters: any = {};

      if (req.user?.role === 'student' && req.user.student_id) {
        const profile = await this.studentService.getProfile(req.user.student_id);
        filters = {
          courseId: profile.course_id,
          branchId: profile.branch_id,
          semester: profile.semester,
        };
      } else {
        filters = {
          courseId: req.query.courseId as string,
          branchId: req.query.branchId as string,
          semester: req.query.semester ? parseInt(req.query.semester as string) : undefined,
        };
      }

      const quizzes = await this.quizService.getQuizzes(filters);
      res.status(200).json({
        success: true,
        data: quizzes,
      });
    } catch (error) {
      next(error);
    }
  };

  getQuizById = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { quizId } = req.params;
      const quiz = await this.quizService.getQuizById(quizId) as any;

      if (req.user?.role === 'student' && quiz.questions) {
        quiz.questions = sanitizeQuestions(quiz.questions);
      }

      res.status(200).json({
        success: true,
        data: quiz,
      });
    } catch (error) {
      next(error);
    }
  };

  getQuizzesBySubject = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { subjectId } = req.params;
      const quizzes = await this.quizService.getQuizzesBySubject(subjectId);
      res.status(200).json({
        success: true,
        data: quizzes,
      });
    } catch (error) {
      next(error);
    }
  };

  createQuiz = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const quiz = await this.quizService.createQuiz(req.body);
      res.status(201).json({
        success: true,
        data: quiz,
      });
    } catch (error) {
      next(error);
    }
  };
}
