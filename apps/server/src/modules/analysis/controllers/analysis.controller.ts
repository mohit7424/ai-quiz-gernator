import { Response, NextFunction } from 'express';
import { AnalysisService } from '../services/analysis.service';
import { AuthRequest } from '../../../middleware/auth';

export class AnalysisController {
  private analysisService: AnalysisService;

  constructor() {
    this.analysisService = new AnalysisService();
  }

  getStudentAnalysis = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      if (!studentId) {
        throw { status: 400, message: 'Only students can access personalized analysis' };
      }

      const analysis = await this.analysisService.analyzeStudentPerformance(studentId);

      res.status(200).json({
        success: true,
        data: analysis,
      });
    } catch (error) {
      next(error);
    }
  };

  getImprovement = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      const { subjectId } = req.query;
      
      if (!studentId) throw { status: 400, message: 'Student ID missing' };
      if (!subjectId) throw { status: 400, message: 'Subject ID missing' };

      const history = await this.analysisService.getMasteryImprovement(studentId, subjectId as string);

      res.status(200).json({
        success: true,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  };
}
