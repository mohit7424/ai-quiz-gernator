import { db } from '../../../../db';
import { quiz_categories, category_subjects } from '../../../../db/schema';

export class CategoryRepository {
  async createCategory(data: { name: string; description?: string }) {
    const [category] = await db.insert(quiz_categories).values(data).returning();
    return category;
  }

  async linkSubjects(categoryId: string, subjectIds: string[]) {
    const links = subjectIds.map(id => ({
      category_id: categoryId,
      subject_id: id,
    }));
    return await db.insert(category_subjects).values(links).returning();
  }

  async getAllCategories() {
    return await db.query.quiz_categories.findMany({
      with: {
        category_subjects: true,
      },
    });
  }
}
