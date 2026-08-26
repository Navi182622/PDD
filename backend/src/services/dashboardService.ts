import { supabase } from '../config/supabase';
import { notificationService } from './notificationService';

export class DashboardService {
  async getDashboardData(userId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startDateStr = startOfMonth.toISOString().split('T')[0];
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const monthStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    // 1. Get all-time transactions for true total balance
    const { data: allTransactions, error: allTxError } = await supabase
      .from('transactions')
      .select('type, amount')
      .eq('user_id', userId);

    if (allTxError) throw allTxError;

    let allTimeIncome = 0;
    let allTimeExpense = 0;
    allTransactions?.forEach(tx => {
      if (tx.type === 'income') allTimeIncome += Number(tx.amount);
      if (tx.type === 'expense') allTimeExpense += Number(tx.amount);
    });
    const totalBalance = allTimeIncome - allTimeExpense;

    // 2. Get this month's transactions
    const { data: monthTransactions, error: monthTxError } = await supabase
      .from('transactions')
      .select('type, amount, date')
      .eq('user_id', userId)
      .gte('date', startDateStr);

    if (monthTxError) throw monthTxError;

    let monthlyIncome = 0;
    let monthlyExpense = 0;
    monthTransactions?.forEach(tx => {
      if (tx.type === 'income') monthlyIncome += Number(tx.amount);
      if (tx.type === 'expense') monthlyExpense += Number(tx.amount);
    });

    // 3. Get recent 5 transactions with category details
    const { data: recentTransactions, error: recentError } = await supabase
      .from('transactions')
      .select('*, categories(*)')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(5);

    if (recentError) throw recentError;

    // 4. Get active budgets for current month
    let budgets: any[] = [];
    const { data: bData } = await supabase
      .from('budgets')
      .select('amount, category_id, categories(*)')
      .eq('user_id', userId);

    if (bData) {
      budgets = bData.filter((b: any) => {
        const m = String(b.month);
        return m === monthStr || m === String(currentMonth) || (b.year === currentYear && b.month === currentMonth);
      });
    }

    const totalBudget = budgets.reduce((sum, b) => sum + Number(b.amount || 0), 0);

    // Check budget alerts in background (non-blocking)
    notificationService.checkBudgetAlerts(userId).catch(err =>
      console.warn('Budget alert check notice:', err?.message)
    );

    return {
      totalBalance,
      monthlyIncome,
      monthlyExpense,
      totalBudget,
      activeBudgetsCount: budgets.length,
      budgetProgress: totalBudget > 0 ? Math.min(Math.round((monthlyExpense / totalBudget) * 100), 100) : 0,
      savings: monthlyIncome - monthlyExpense,
      recentTransactions: (recentTransactions || []).map(tx => ({
        ...tx,
        transaction_date: tx.date || tx.transaction_date,
        category: tx.categories || { name: 'General', icon: '💰' }
      }))
    };
  }
}
