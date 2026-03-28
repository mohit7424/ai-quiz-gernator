import { Router } from 'express';
import { AdaptiveController } from './controllers/adaptive.controller';
import { authMiddleware } from '../../middleware/auth';
import { adaptiveRateLimiter } from '../../middleware/security';

const router: Router = Router();
const adaptiveController = new AdaptiveController();

router.use(authMiddleware);
router.post('/generate', adaptiveRateLimiter, adaptiveController.generateQuiz);

export default router;
