import { Router } from 'express';
import { AuthController } from './controllers/auth.controller';
import { authRateLimiter } from '../../middleware/security';

const router: Router = Router();
const authController = new AuthController();

router.post('/register', authRateLimiter, authController.register);
router.post('/register-admin', authRateLimiter, authController.registerAdmin);
router.post('/login', authRateLimiter, authController.login);
router.post('/forgot-password', authRateLimiter, authController.forgotPassword);
router.post('/reset-password', authRateLimiter, authController.resetPassword);

export default router;
