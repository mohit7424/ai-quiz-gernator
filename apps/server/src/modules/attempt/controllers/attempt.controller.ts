import { Response, NextFunction } from 'express';
import { AttemptService } from '../services/attempt.service';
import { AuthRequest } from '../../../middleware/auth';
import { z } from 'zod';

const startAttemptSchema = z.object({
  quizId: z.string().uuid(),
});

const submitAttemptSchema = z.object({
  attemptId: z.string().uuid(),
  mode: z.enum(['manual', 'timeout', 'anti_cheat']).default('manual'),
  reason: z.string().max(500).optional(),
  answers: z.array(z.object({
    question_id: z.string().uuid(),
    selected_option: z.string().length(1).nullable().optional(),
  })),
});

export class AttemptController {
  private attemptService: AttemptService;

  constructor() {
    this.attemptService = new AttemptService();
  }

  start = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      if (!studentId) throw { status: 400, message: 'Only students can start attempts' };

      const { quizId } = startAttemptSchema.parse(req.body);
      const attempt = await this.attemptService.startAttempt(studentId, quizId);

      res.status(201).json({
        success: true,
        data: attempt,
      });
    } catch (error) {
      next(error);
    }
  };

  submit = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const studentId = req.user?.student_id;
      if (!studentId) throw { status: 400, message: 'Only students can submit attempts' };

      const { attemptId, answers, mode, reason } = submitAttemptSchema.parse(req.body);
      const result = await this.attemptService.submitAttempt(studentId, attemptId, answers, mode, reason);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
