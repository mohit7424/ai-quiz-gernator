import { Router } from 'express';
import { QuizController } from './controllers/quiz.controller';
import { authMiddleware } from '../../middleware/auth';

const router: Router = Router();
const quizController = new QuizController();

router.use(authMiddleware);
router.get('/', quizController.getQuizzes);
router.get('/subject/:subjectId', quizController.getQuizzesBySubject);
router.get('/:quizId', quizController.getQuizById);

export default router;
