import { TransactionRepository } from '../repositories/transactionRepository';

const repository = new TransactionRepository();

export class TransactionService {
  async getTransactions(userId: string) {
    return await repository.findAllByUser(userId);
  }

  async getTransactionById(id: string, userId: string) {
    const transaction = await repository.findById(id, userId);
    if (!transaction) throw new Error('Transaction not found');
    return transaction;
  }

  async createTransaction(userId: string, data: any) {
    if (!data.amount || !data.type) {
      throw new Error('Amount and type are required');
    }
    
    const txDate = data.date || data.transaction_date || new Date().toISOString().split('T')[0];
    const transactionData = {
      ...data,
      user_id: userId,
      date: txDate,
      transaction_date: txDate,
    };
    
    return await repository.create(transactionData);
  }

  async updateTransaction(id: string, userId: string, updates: any) {
    return await repository.update(id, userId, updates);
  }

  async deleteTransaction(id: string, userId: string) {
    return await repository.delete(id, userId);
  }
}
