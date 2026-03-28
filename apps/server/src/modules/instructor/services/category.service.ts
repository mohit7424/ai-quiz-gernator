import { CategoryRepository } from '../repositories/category.repository';

export class CategoryService {
  private categoryRepository: CategoryRepository;

  constructor() {
    this.categoryRepository = new CategoryRepository();
  }

  async createCategory(data: { name: string; description?: string; subject_ids: string[] }) {
    const category = await this.categoryRepository.createCategory({
      name: data.name,
      description: data.description,
    });

    if (data.subject_ids.length > 0) {
      await this.categoryRepository.linkSubjects(category.id, data.subject_ids);
    }

    return category;
  }

  async getCategories() {
    return await this.categoryRepository.getAllCategories();
  }
}
