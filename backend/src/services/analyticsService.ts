import { supabase } from '../config/supabase';

export class AnalyticsService {
  async getAnalytics(userId: string) {
    const { data, error } = await supabase
      .from('transactions')
      .select('type, amount, date, created_at, categories(name)')
      .eq('user_id', userId);
      
    if (error) throw error;
    
    const categorySpending: Record<string, number> = {};
    const monthlySpendingMap: Record<string, { income: number; expense: number }> = {};
    let income = 0;
    let expenses = 0;
    
    data?.forEach((tx: any) => {
      const amount = Number(tx.amount);
      const rawDate = tx.date || tx.created_at || new Date().toISOString();
      const monthKey = rawDate.slice(0, 7); // YYYY-MM

      if (!monthlySpendingMap[monthKey]) {
        monthlySpendingMap[monthKey] = { income: 0, expense: 0 };
      }

      if (tx.type === 'income') {
        income += amount;
        monthlySpendingMap[monthKey].income += amount;
      } else {
        expenses += amount;
        monthlySpendingMap[monthKey].expense += amount;
        const catName = tx.categories?.name || 'Uncategorized';
        categorySpending[catName] = (categorySpending[catName] || 0) + amount;
      }
    });

    const monthly_spending = Object.entries(monthlySpendingMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, totals]) => ({
        month,
        income: totals.income,
        expense: totals.expense
      }));

    const totalExpenseSum = expenses || 1;
    const spendingByCategory = Object.entries(categorySpending).map(([name, amount]) => ({
      name,
      amount,
      categoryName: name,
      totalAmount: amount,
      percentage: Math.round((amount / totalExpenseSum) * 100)
    }));

    const savingsAmount = income - expenses;
    const savingsRate = income > 0 ? Math.max(0, Math.round((savingsAmount / income) * 100)) : 0;

    const overallSavings = {
      totalIncome: income,
      totalExpense: expenses,
      savingsAmount,
      savingsRate
    };

    return {
      spendingByCategory,
      overallSavings,
      category_spending: spendingByCategory,
      monthly_spending,
      income_vs_expense: { income, expenses },
      savings: savingsAmount,
      budget_progress: expenses > 0 && income > 0 ? Math.min(Math.round((expenses / income) * 100), 100) : 0
    };
  }
}
