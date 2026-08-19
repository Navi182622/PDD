import { supabase } from '../config/supabase';

export class DashboardService {
  async getDashboardData(userId: string) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0,0,0,0);
    
    const { data: transactions, error: txError } = await supabase
      .from('transactions')
      .select('type, amount, transaction_date')
      .eq('user_id', userId)
      .gte('transaction_date', startOfMonth.toISOString().split('T')[0]);
      
    if (txError) throw txError;
    
    const { data: recentTransactions, error: recentError } = await supabase
      .from('transactions')
      .select('*, categories(*)')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .limit(5);
      
    if (recentError) throw recentError;
    
    const { data: budgets, error: budgetError } = await supabase
      .from('budgets')
      .select('amount')
      .eq('user_id', userId)
      .eq('month', startOfMonth.getMonth() + 1)
      .eq('year', startOfMonth.getFullYear());
      
    if (budgetError) throw budgetError;

    let income = 0;
    let expenses = 0;
    
    transactions?.forEach(tx => {
      if (tx.type === 'income') income += Number(tx.amount);
      if (tx.type === 'expense') expenses += Number(tx.amount);
    });
    
    const totalBudget = budgets?.reduce((sum, b) => sum + Number(b.amount), 0) || 0;
    
    return {
      totalBalance: income - expenses,
      monthlyIncome: income,
      monthlyExpense: expenses,
      activeBudgetsCount: budgets?.length || 0,
      recentTransactions: recentTransactions?.map(tx => ({
        ...tx,
        category: tx.categories
      })) || []
    };
  }
}
