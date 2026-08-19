import { CategoryRepository } from '../repositories/categoryRepository';

const repository = new CategoryRepository();

export class CategoryService {
  async getCategories(userId: string) {
    return await repository.findAll(userId);
  }

  async createCategory(userId: string, data: any) {
    if (!data.name || !data.type) {
      throw new Error('Name and type are required');
    }
    
    return await repository.create({
      ...data,
      user_id: userId,
    });
  }
}
