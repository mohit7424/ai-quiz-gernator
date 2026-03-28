import { Router } from 'express';
import { AttemptController } from './controllers/attempt.controller';
import { authMiddleware } from '../../middleware/auth';

const router: Router = Router();
const attemptController = new AttemptController();

router.use(authMiddleware);
router.post('/start', attemptController.start);
router.post('/submit', attemptController.submit);

export default router;
