import { BudgetRepository } from '../repositories/budgetRepository';

const repository = new BudgetRepository();

export class BudgetService {
  async getBudgets(userId: string) {
    return await repository.findAllByUser(userId);
  }

  async createBudget(userId: string, data: any) {
    if (!data.amount || !data.month || !data.year) {
      throw new Error('Amount, month, and year are required');
    }
    
    return await repository.create({
      ...data,
      user_id: userId,
    });
  }

  async updateBudget(id: string, userId: string, updates: any) {
    return await repository.update(id, userId, updates);
  }

  async deleteBudget(id: string, userId: string) {
    return await repository.delete(id, userId);
  }
}
