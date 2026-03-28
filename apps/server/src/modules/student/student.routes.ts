import { Router } from 'express';
import { StudentController } from './controllers/student.controller';
import { authMiddleware } from '../../middleware/auth';

const router: Router = Router();
const studentController = new StudentController();

router.use(authMiddleware);
router.get('/profile', studentController.getProfile);
router.post('/profile', studentController.updateProfile);
router.get('/dashboard', studentController.getDashboard);
router.get('/subjects', studentController.getSubjects);

export default router;
