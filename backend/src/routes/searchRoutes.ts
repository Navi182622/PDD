import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { supabase } from '../config/supabase';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/v1/search?q=query
 * Search across transactions, categories, budgets, goals, subscriptions
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const query = (req.query.q as string || '').trim().toLowerCase();

    if (!query || query.length < 2) {
      return res.json({ success: true, data: { transactions: [], goals: [], subscriptions: [], budgets: [] } });
    }

    // Search transactions — by description, merchant, amount
    const { data: transactions } = await supabase
      .from('transactions')
      .select('id, type, amount, description, merchant, date, categories(name, icon)')
      .eq('user_id', userId)
      .or(`description.ilike.%${query}%,merchant.ilike.%${query}%`)
      .order('date', { ascending: false })
      .limit(10);

    // Also match by amount if query is a number
    let amountMatches: any[] = [];
    const numericQuery = parseFloat(query.replace(/[₹$€£,]/g, ''));
    if (!isNaN(numericQuery) && numericQuery > 0) {
      const { data: amtData } = await supabase
        .from('transactions')
        .select('id, type, amount, description, merchant, date, categories(name, icon)')
        .eq('user_id', userId)
        .eq('amount', numericQuery)
        .order('date', { ascending: false })
        .limit(5);
      amountMatches = amtData || [];
    }

    // Merge and deduplicate transaction results
    const txMap = new Map();
    [...(transactions || []), ...amountMatches].forEach(t => txMap.set(t.id, t));
    const mergedTransactions = Array.from(txMap.values()).slice(0, 15);

    // Search goals
    const { data: goals } = await supabase
      .from('goals')
      .select('id, name, target_amount, current_amount, deadline, is_completed')
      .eq('user_id', userId)
      .ilike('name', `%${query}%`)
      .limit(5);

    // Search subscriptions
    const { data: subscriptions } = await supabase
      .from('subscriptions')
      .select('id, name, amount, billing_cycle, next_billing_date, category')
      .eq('user_id', userId)
      .or(`name.ilike.%${query}%,category.ilike.%${query}%`)
      .limit(5);

    // Search budgets
    const { data: budgets } = await supabase
      .from('budgets')
      .select('id, amount, month, year, categories(name, icon)')
      .eq('user_id', userId)
      .limit(5);

    // Filter budgets by category name match
    const filteredBudgets = (budgets || []).filter(b =>
      (b.categories as any)?.name?.toLowerCase().includes(query)
    );

    res.json({
      success: true,
      data: {
        transactions: mergedTransactions,
        goals: goals || [],
        subscriptions: subscriptions || [],
        budgets: filteredBudgets,
        query,
        total: mergedTransactions.length + (goals?.length || 0) + (subscriptions?.length || 0) + filteredBudgets.length,
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Search failed' });
  }
});

export default router;
