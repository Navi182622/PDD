import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { supabase } from '../config/supabase';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/v1/health
 * Calculate and return a Financial Health Score (0-100) with explanations
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString().split('T')[0];

    // Fetch all-time transactions
    const { data: allTx } = await supabase
      .from('transactions')
      .select('type, amount, date')
      .eq('user_id', userId);

    // Fetch current month transactions
    const { data: monthTx } = await supabase
      .from('transactions')
      .select('type, amount, date')
      .eq('user_id', userId)
      .gte('date', startOfMonth);

    // Fetch last 3 months transactions
    const { data: recentTx } = await supabase
      .from('transactions')
      .select('type, amount, date')
      .eq('user_id', userId)
      .gte('date', threeMonthsAgo);

    // Fetch budgets for current month
    const { data: budgets } = await supabase
      .from('budgets')
      .select('amount')
      .eq('user_id', userId)
      .eq('month', now.getMonth() + 1)
      .eq('year', now.getFullYear());

    // Fetch goals
    const { data: goals } = await supabase
      .from('goals')
      .select('target_amount, current_amount, is_completed')
      .eq('user_id', userId);

    // Calculations
    let allTimeIncome = 0, allTimeExpense = 0;
    (allTx || []).forEach(t => {
      if (t.type === 'income') allTimeIncome += Number(t.amount);
      else allTimeExpense += Number(t.amount);
    });

    let monthIncome = 0, monthExpense = 0;
    (monthTx || []).forEach(t => {
      if (t.type === 'income') monthIncome += Number(t.amount);
      else monthExpense += Number(t.amount);
    });

    // Savings ratio (0-25 points)
    const savingsRatio = monthIncome > 0 ? (monthIncome - monthExpense) / monthIncome : 0;
    let savingsScore = 0;
    if (savingsRatio >= 0.3) savingsScore = 25;
    else if (savingsRatio >= 0.2) savingsScore = 20;
    else if (savingsRatio >= 0.1) savingsScore = 15;
    else if (savingsRatio > 0) savingsScore = 8;
    else savingsScore = 0;

    // Emergency fund (all-time balance vs monthly expense) (0-25 points)
    const totalBalance = allTimeIncome - allTimeExpense;
    const emergencyMonths = monthExpense > 0 ? totalBalance / monthExpense : 0;
    let emergencyScore = 0;
    if (emergencyMonths >= 6) emergencyScore = 25;
    else if (emergencyMonths >= 3) emergencyScore = 20;
    else if (emergencyMonths >= 1) emergencyScore = 12;
    else if (emergencyMonths >= 0) emergencyScore = 5;

    // Budget adherence (0-25 points)
    const totalBudget = (budgets || []).reduce((s, b) => s + Number(b.amount), 0);
    let budgetScore = 25;
    if (totalBudget > 0) {
      const ratio = monthExpense / totalBudget;
      if (ratio <= 0.7) budgetScore = 25;
      else if (ratio <= 0.9) budgetScore = 20;
      else if (ratio <= 1.0) budgetScore = 12;
      else budgetScore = 0; // Over budget
    } else {
      budgetScore = 10; // No budget set
    }

    // Goal progress (0-25 points)
    let goalScore = 10; // Neutral if no goals
    if (goals && goals.length > 0) {
      const avgProgress = goals.reduce((s, g) => {
        return s + Math.min(Number(g.current_amount) / Number(g.target_amount), 1);
      }, 0) / goals.length;
      goalScore = Math.round(avgProgress * 25);
      if (goals.some(g => g.is_completed)) goalScore = Math.min(goalScore + 5, 25);
    }

    const totalScore = Math.min(Math.round(savingsScore + emergencyScore + budgetScore + goalScore), 100);

    // Score interpretation
    let grade = 'Poor';
    let color = '#ef4444';
    if (totalScore >= 80) { grade = 'Excellent'; color = '#10b981'; }
    else if (totalScore >= 60) { grade = 'Good'; color = '#3b82f6'; }
    else if (totalScore >= 40) { grade = 'Fair'; color = '#f59e0b'; }
    else if (totalScore >= 20) { grade = 'Needs Improvement'; color = '#f97316'; }

    // Build explanations
    const factors = [
      {
        name: 'Savings Rate',
        score: savingsScore,
        maxScore: 25,
        value: `${Math.round(savingsRatio * 100)}%`,
        status: savingsScore >= 20 ? 'good' : savingsScore >= 12 ? 'fair' : 'poor',
        tip: savingsRatio < 0.2 ? 'Aim to save at least 20% of your monthly income.' : 'Great savings rate! Keep it up.',
      },
      {
        name: 'Emergency Fund',
        score: emergencyScore,
        maxScore: 25,
        value: `${emergencyMonths.toFixed(1)} months`,
        status: emergencyScore >= 20 ? 'good' : emergencyScore >= 12 ? 'fair' : 'poor',
        tip: emergencyMonths < 3 ? 'Build an emergency fund covering 3-6 months of expenses.' : 'Emergency fund looks solid!',
      },
      {
        name: 'Budget Adherence',
        score: budgetScore,
        maxScore: 25,
        value: totalBudget > 0 ? `${Math.round((monthExpense / totalBudget) * 100)}% used` : 'No budget set',
        status: budgetScore >= 20 ? 'good' : budgetScore >= 12 ? 'fair' : 'poor',
        tip: totalBudget === 0 ? 'Set a monthly budget to track spending.' : (monthExpense > totalBudget ? 'You exceeded your budget this month.' : 'Staying within budget!'),
      },
      {
        name: 'Goal Progress',
        score: goalScore,
        maxScore: 25,
        value: goals && goals.length > 0 ? `${goals.length} goal(s)` : 'No goals',
        status: goalScore >= 18 ? 'good' : goalScore >= 10 ? 'fair' : 'poor',
        tip: !goals || goals.length === 0 ? 'Set financial goals to improve your score.' : 'Keep contributing toward your goals!',
      },
    ];

    res.json({
      success: true,
      data: {
        score: totalScore,
        grade,
        color,
        disclaimer: 'This is a simplified score based on your tracked data, not professional financial advice.',
        factors,
        summary: {
          monthlyIncome: monthIncome,
          monthlyExpense: monthExpense,
          totalBalance,
          savingsRate: Math.round(savingsRatio * 100),
          emergencyMonths: Math.round(emergencyMonths * 10) / 10,
        }
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to calculate financial health' });
  }
});

export default router;
