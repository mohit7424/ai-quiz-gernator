import { Response, NextFunction } from 'express';
import { AdaptiveService } from '../services/adaptive.service';
import { AuthRequest } from '../../../middleware/auth';
import { z } from 'zod';

const generateQuizSchema = z.object({
  subjectIds: z.array(z.string().uuid()).min(1).max(20),
  quizSize: z.number().int().min(1).max(50).default(10),
  mode: z.enum(['rule_based', 'ai_weak_concepts']).default('rule_based'),
});

export class AdaptiveController {
  private adaptiveService: AdaptiveService;

  constructor() {
    this.adaptiveService = new AdaptiveService();
  }

  generateQuiz = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      if (!studentId) {
        throw { status: 400, message: 'Only students can generate personalized quizzes' };
      }

      const { subjectIds, quizSize, mode } = generateQuizSchema.parse(req.body);
      const quiz = mode === 'ai_weak_concepts'
        ? await this.adaptiveService.generatePersonalizedAiQuiz(studentId, subjectIds, quizSize)
        : await this.adaptiveService.generatePersonalizedQuiz(studentId, subjectIds, quizSize);

      res.status(200).json({
        success: true,
        data: quiz,
      });
    } catch (error) {
      next(error);
    }
  };
}
