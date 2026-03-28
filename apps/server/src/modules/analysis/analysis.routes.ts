import { Router } from 'express';
import { AnalysisController } from './controllers/analysis.controller';
import { authMiddleware } from '../../middleware/auth';

const router: Router = Router();
const analysisController = new AnalysisController();

router.use(authMiddleware);
router.get('/student', analysisController.getStudentAnalysis);
router.get('/improvement', analysisController.getImprovement);

export default router;
