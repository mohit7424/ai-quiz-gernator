import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { z } from 'zod';
import { AuthRequest } from '../../../middleware/auth';

const registerSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(1).max(120),
  roll_no: z.string().trim().min(1).max(64),
  phone: z.string().trim().max(32).optional(),
  college_id: z.string().trim().max(128).optional(),
  course_id: z.string().uuid().optional(),
  branch_id: z.string().uuid().optional(),
  year: z.number().int().min(1).max(8).optional(),
  semester: z.number().int().min(1).max(16).optional(),
});

const registerAdminSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(1).max(120),
  bypass_key: z.string().min(1),
});

const createInstructorSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(1).max(120),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email(),
  otp: z.string().trim().length(6),
  new_password: z.string().min(8).max(128),
});

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = registerSchema.parse(req.body);
      const result = await this.authService.register(validatedData);
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const result = await this.authService.login(email, password);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  registerAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { bypass_key, ...validatedData } = registerAdminSchema.parse(req.body);
      const result = await this.authService.registerAdmin(validatedData, bypass_key);
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  createInstructor = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role !== 'admin') {
        throw { status: 403, message: 'Only admin can create instructors' };
      }

      const validatedData = createInstructorSchema.parse(req.body);
      const result = await this.authService.createInstructorByAdmin(validatedData);
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = forgotPasswordSchema.parse(req.body);
      const result = await this.authService.requestForgotPassword(email);
      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, otp, new_password } = resetPasswordSchema.parse(req.body);
      const result = await this.authService.resetPassword(email, otp, new_password);
      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };
}
