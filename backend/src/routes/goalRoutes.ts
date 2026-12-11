import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { supabase } from '../config/supabase';

const router = Router();
router.use(requireAuth);

// GET /api/v1/goals
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      if (error.message?.includes('schema cache') || error.code === 'PGRST205') {
        return res.json({ success: true, data: [], migrationRequired: true });
      }
      throw error;
    }
    res.json({ success: true, data: data || [] });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to fetch goals' });
  }
});

// GET /api/v1/goals/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', userId)
      .single();

    if (error) return res.status(404).json({ success: false, message: 'Goal not found' });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/v1/goals
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { name, description, target_amount, current_amount, deadline, category, icon, color } = req.body;

    if (!name || !target_amount) {
      return res.status(400).json({ success: false, message: 'Name and target_amount are required' });
    }

    const { data, error } = await supabase
      .from('goals')
      .insert([{
        user_id: userId,
        name,
        description: description || null,
        target_amount: Number(target_amount),
        current_amount: Number(current_amount || 0),
        deadline: deadline || null,
        category: category || 'savings',
        icon: icon || 'target',
        color: color || '#6366f1',
      }])
      .select()
      .single();

    if (error) {
      if (error.message?.includes('schema cache') || error.code === 'PGRST205') {
        return res.status(503).json({
          success: false,
          message: 'Goals table is not created in Supabase yet. Run database/migrations/003_create_goals_subscriptions.sql in Supabase SQL Editor.'
        });
      }
      throw error;
    }
    res.status(201).json({ success: true, data, message: 'Goal created' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/v1/goals/:id
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const updates: any = {};
    const fields = ['name', 'description', 'target_amount', 'current_amount', 'deadline', 'category', 'icon', 'color', 'is_completed'];
    fields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const { data, error } = await supabase
      .from('goals')
      .update(updates)
      .eq('id', req.params.id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, data, message: 'Goal updated' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/v1/goals/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { error } = await supabase
      .from('goals')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', userId);

    if (error) throw error;
    res.json({ success: true, data: null, message: 'Goal deleted' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
