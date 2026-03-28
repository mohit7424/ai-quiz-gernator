import { Router } from 'express';
import { AdminController } from './controllers/admin.controller';
import { authMiddleware, roleMiddleware } from '../../middleware/auth';

const router: Router = Router();
const adminController = new AdminController();

// All admin routes require authentication
router.use(authMiddleware);

// Admin-only operations
router.use(roleMiddleware(['admin']));

// Instructor management
router.post('/instructors', adminController.createInstructor);

export default router;
