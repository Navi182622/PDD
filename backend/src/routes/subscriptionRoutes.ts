import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { supabase } from '../config/supabase';

const router = Router();
router.use(requireAuth);

// GET /api/v1/subscriptions
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .order('next_billing_date', { ascending: true });

    if (error) {
      if (error.message?.includes('schema cache') || error.code === 'PGRST205') {
        return res.json({ success: true, data: [], migrationRequired: true });
      }
      throw error;
    }
    res.json({ success: true, data: data || [] });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to fetch subscriptions' });
  }
});

// GET /api/v1/subscriptions/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', userId)
      .single();

    if (error) return res.status(404).json({ success: false, message: 'Subscription not found' });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/v1/subscriptions
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { name, amount, billing_cycle, next_billing_date, category, description, icon, color, auto_renew } = req.body;

    if (!name || !amount || !next_billing_date) {
      return res.status(400).json({ success: false, message: 'Name, amount, and next_billing_date are required' });
    }

    const { data, error } = await supabase
      .from('subscriptions')
      .insert([{
        user_id: userId,
        name,
        amount: Number(amount),
        billing_cycle: billing_cycle || 'monthly',
        next_billing_date,
        category: category || 'Entertainment',
        description: description || null,
        icon: icon || null,
        color: color || null,
        auto_renew: auto_renew !== false,
        is_active: true,
      }])
      .select()
      .single();

    if (error) {
      if (error.message?.includes('schema cache') || error.code === 'PGRST205') {
        return res.status(503).json({
          success: false,
          message: 'Subscriptions table is not created in Supabase yet. Run database/migrations/003_create_goals_subscriptions.sql in Supabase SQL Editor.'
        });
      }
      throw error;
    }
    res.status(201).json({ success: true, data, message: 'Subscription created' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/v1/subscriptions/:id
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const updates: any = {};
    const fields = ['name', 'amount', 'billing_cycle', 'next_billing_date', 'category', 'description', 'icon', 'color', 'is_active', 'auto_renew'];
    fields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const { data, error } = await supabase
      .from('subscriptions')
      .update(updates)
      .eq('id', req.params.id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, data, message: 'Subscription updated' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/v1/subscriptions/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { error } = await supabase
      .from('subscriptions')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', userId);

    if (error) throw error;
    res.json({ success: true, data: null, message: 'Subscription deleted' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/v1/subscriptions/summary — monthly/yearly totals
router.get('/meta/summary', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('subscriptions')
      .select('amount, billing_cycle')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (error) throw error;

    let monthlyTotal = 0;
    (data || []).forEach(sub => {
      const amount = Number(sub.amount);
      switch (sub.billing_cycle) {
        case 'weekly': monthlyTotal += amount * 4.33; break;
        case 'monthly': monthlyTotal += amount; break;
        case 'quarterly': monthlyTotal += amount / 3; break;
        case 'yearly': monthlyTotal += amount / 12; break;
      }
    });

    res.json({
      success: true,
      data: {
        monthly_total: Math.round(monthlyTotal * 100) / 100,
        yearly_total: Math.round(monthlyTotal * 12 * 100) / 100,
        active_count: (data || []).length,
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
