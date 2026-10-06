import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { supabase } from '../config/supabase';

const router = Router();
router.use(requireAuth);

/**
 * POST /api/v1/whatif
 * Run a what-if financial simulation based on user's real data
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { scenario, amount, category, duration_months = 12 } = req.body;

    if (!scenario || !amount) {
      return res.status(400).json({ success: false, message: 'scenario and amount are required' });
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString().split('T')[0];

    // Get current month data
    const { data: monthTx } = await supabase
      .from('transactions')
      .select('type, amount, categories(name)')
      .eq('user_id', userId)
      .gte('date', startOfMonth);

    // Get 3-month average for stability
    const { data: recentTx } = await supabase
      .from('transactions')
      .select('type, amount, date')
      .eq('user_id', userId)
      .gte('date', threeMonthsAgo);

    // Get goals
    const { data: goals } = await supabase
      .from('goals')
      .select('name, target_amount, current_amount, deadline')
      .eq('user_id', userId)
      .eq('is_completed', false);

    // Current state
    let monthIncome = 0, monthExpense = 0;
    (monthTx || []).forEach(t => {
      if (t.type === 'income') monthIncome += Number(t.amount);
      else monthExpense += Number(t.amount);
    });

    // 3-month averages
    const months: Record<string, { income: number; expense: number }> = {};
    (recentTx || []).forEach(t => {
      const mk = t.date.slice(0, 7);
      if (!months[mk]) months[mk] = { income: 0, expense: 0 };
      if (t.type === 'income') months[mk].income += Number(t.amount);
      else months[mk].expense += Number(t.amount);
    });
    const monthlyAvgs = Object.values(months);
    const avgIncome = monthlyAvgs.length > 0 ? monthlyAvgs.reduce((s, m) => s + m.income, 0) / monthlyAvgs.length : monthIncome;
    const avgExpense = monthlyAvgs.length > 0 ? monthlyAvgs.reduce((s, m) => s + m.expense, 0) / monthlyAvgs.length : monthExpense;

    const currentBalance = monthIncome - monthExpense;
    const current = {
      monthlyIncome: avgIncome,
      monthlyExpense: avgExpense,
      monthlySavings: avgIncome - avgExpense,
      projectedSavings: (avgIncome - avgExpense) * duration_months,
    };

    // Calculate projected scenario
    let projectedIncome = avgIncome;
    let projectedExpense = avgExpense;
    let scenarioLabel = '';
    let scenarioDescription = '';

    const val = Number(amount);

    switch (scenario) {
      case 'save_more':
        projectedExpense = Math.max(0, avgExpense - val);
        scenarioLabel = `Save ₹${val} More Monthly`;
        scenarioDescription = `Reducing monthly spending by ₹${val}`;
        break;
      case 'reduce_category':
        projectedExpense = Math.max(0, avgExpense * (1 - val / 100));
        scenarioLabel = `Reduce ${category || 'Spending'} by ${val}%`;
        scenarioDescription = `Cutting ${category || 'spending'} expenses by ${val}%`;
        break;
      case 'big_purchase':
        projectedExpense = avgExpense + val / duration_months;
        scenarioLabel = `Buy ₹${val} Item`;
        scenarioDescription = `Spreading ₹${val} purchase over ${duration_months} months`;
        break;
      case 'income_drop':
        projectedIncome = avgIncome * (1 - val / 100);
        scenarioLabel = `Income Drops by ${val}%`;
        scenarioDescription = `Monthly income reduces by ${val}% (₹${Math.round(avgIncome * val / 100)})`;
        break;
      case 'income_increase':
        projectedIncome = avgIncome * (1 + val / 100);
        scenarioLabel = `Income Increases by ${val}%`;
        scenarioDescription = `Monthly income increases by ${val}% (₹${Math.round(avgIncome * val / 100)})`;
        break;
      case 'expense_increase':
        projectedExpense = avgExpense + val;
        scenarioLabel = `Monthly Expense Increases by ₹${val}`;
        scenarioDescription = `Adding ₹${val} to monthly expenses (e.g., rent increase)`;
        break;
      default:
        projectedExpense = avgExpense;
        scenarioLabel = 'Custom Scenario';
        scenarioDescription = `Custom financial scenario with ₹${val}`;
    }

    const projected = {
      monthlyIncome: Math.round(projectedIncome * 100) / 100,
      monthlyExpense: Math.round(projectedExpense * 100) / 100,
      monthlySavings: Math.round((projectedIncome - projectedExpense) * 100) / 100,
      projectedSavings: Math.round((projectedIncome - projectedExpense) * duration_months * 100) / 100,
    };

    const difference = {
      monthlyIncome: projected.monthlyIncome - current.monthlyIncome,
      monthlyExpense: projected.monthlyExpense - current.monthlyExpense,
      monthlySavings: projected.monthlySavings - current.monthlySavings,
      projectedSavings: projected.projectedSavings - current.projectedSavings,
    };

    // Goal impact analysis
    const goalImpacts = (goals || []).map(goal => {
      const remaining = Number(goal.target_amount) - Number(goal.current_amount);
      const currentMonthsToGoal = current.monthlySavings > 0 ? remaining / current.monthlySavings : Infinity;
      const projectedMonthsToGoal = projected.monthlySavings > 0 ? remaining / projected.monthlySavings : Infinity;
      const monthsDifference = currentMonthsToGoal - projectedMonthsToGoal;

      return {
        goal_name: goal.name,
        current_months_to_complete: Math.ceil(currentMonthsToGoal),
        projected_months_to_complete: Math.ceil(projectedMonthsToGoal),
        months_saved: monthsDifference > 0 ? Math.round(monthsDifference) : 0,
        months_delayed: monthsDifference < 0 ? Math.round(Math.abs(monthsDifference)) : 0,
      };
    });

    // Build month-by-month projection
    const monthlyProjection = [];
    let runningBalance = 0;
    for (let i = 1; i <= Math.min(duration_months, 12); i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      runningBalance += projected.monthlySavings;
      monthlyProjection.push({
        month: d.toLocaleString('default', { month: 'short', year: 'numeric' }),
        income: projected.monthlyIncome,
        expense: projected.monthlyExpense,
        savings: projected.monthlySavings,
        cumulative_savings: Math.round(runningBalance * 100) / 100,
      });
    }

    res.json({
      success: true,
      data: {
        scenario: scenarioLabel,
        description: scenarioDescription,
        disclaimer: 'This is a simulation based on your tracked data. Not financial advice.',
        duration_months,
        current,
        projected,
        difference,
        goal_impacts: goalImpacts,
        monthly_projection: monthlyProjection,
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'What-if simulation failed' });
  }
});

export default router;
