import { Response, NextFunction } from 'express';
import { CategoryRepository } from '../repositories/category.repository';
import { AuthRequest } from '../../../middleware/auth';
import { z } from 'zod';

const createCategorySchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  subjectIds: z.array(z.string().uuid()),
});

export class CategoryController {
  private categoryRepository: CategoryRepository;

  constructor() {
    this.categoryRepository = new CategoryRepository();
  }

  create = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { name, description, subjectIds } = createCategorySchema.parse(req.body);
      
      const category = await this.categoryRepository.createCategory({ name, description });
      await this.categoryRepository.linkSubjects(category.id, subjectIds);

      res.status(201).json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const categories = await this.categoryRepository.getAllCategories();
      res.status(200).json({
        success: true,
        data: categories,
      });
    } catch (error) {
      next(error);
    }
  };
}
