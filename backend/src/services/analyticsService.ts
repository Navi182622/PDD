import { supabase } from '../config/supabase';

export class AnalyticsService {
  async getAnalytics(userId: string) {
    const { data, error } = await supabase
      .from('transactions')
      .select('type, amount, categories(name)')
      .eq('user_id', userId);
      
    if (error) throw error;
    
    const categorySpending: Record<string, number> = {};
    let income = 0;
    let expenses = 0;
    
    data?.forEach((tx: any) => {
      const amount = Number(tx.amount);
      if (tx.type === 'income') {
        income += amount;
      } else {
        expenses += amount;
        const catName = tx.categories?.name || 'Uncategorized';
        categorySpending[catName] = (categorySpending[catName] || 0) + amount;
      }
    });

    return {
      category_spending: Object.entries(categorySpending).map(([name, amount]) => ({ name, amount })),
      monthly_spending: [], // Stub for timeline
      income_vs_expense: { income, expenses },
      savings: income - expenses,
      budget_progress: 0 // Stub
    };
  }
}
