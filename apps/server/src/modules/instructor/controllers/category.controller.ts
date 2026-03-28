import { RequestHandler, Response, NextFunction } from 'express';
import { CategoryService } from '../services/category.service';
import { AuthRequest } from '../../../middleware/auth';
import { z } from 'zod';

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(255),
  description: z.string().trim().optional(),
  subject_ids: z.array(z.string().uuid()),
});

export class CategoryController {
  private categoryService: CategoryService;

  constructor() {
    this.categoryService = new CategoryService();
  }

  create = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validatedData = createCategorySchema.parse(req.body);
      const category = await this.categoryService.createCategory(validatedData);
      res.status(201).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const categories = await this.categoryService.getCategories();
      res.status(200).json({ success: true, data: categories });
    } catch (error) {
      next(error);
    }
  };
}
