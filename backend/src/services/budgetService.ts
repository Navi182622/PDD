import { BudgetRepository } from '../repositories/budgetRepository';

const repository = new BudgetRepository();

export class BudgetService {
  async getBudgets(userId: string) {
    return await repository.findAllByUser(userId);
  }

  async getBudgetById(id: string, userId: string) {
    return await repository.findById(id, userId);
  }

  async createBudget(userId: string, data: any) {
    if (!data.amount || Number(data.amount) <= 0) {
      throw new Error('Amount must be a positive number');
    }

    const now = new Date();
    const month = data.month || now.getMonth() + 1;
    const year = data.year || now.getFullYear();

    const payload = {
      user_id: userId,
      category_id: data.category_id || null,
      amount: Number(data.amount),
      month: Number(month),
      year: Number(year),
    };

    return await repository.create(payload);
  }

  async updateBudget(id: string, userId: string, updates: any) {
    const payload: any = {};
    if (updates.amount) payload.amount = Number(updates.amount);
    if (updates.category_id !== undefined) payload.category_id = updates.category_id;
    if (updates.month) payload.month = Number(updates.month);
    if (updates.year) payload.year = Number(updates.year);

    return await repository.update(id, userId, payload);
  }

  async deleteBudget(id: string, userId: string) {
    return await repository.delete(id, userId);
  }
}
