import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { supabase } from '../config/supabase';

const router = Router();

// GET /api/v1/auth/me - Return authenticated user details
router.get('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    
    // Fetch latest profile from database (correct table: public.profiles)
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email || profile?.email || null,
        phone: user.phone || profile?.phone_number || null,
        full_name: profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || '',
        avatar_url: profile?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture || null,
        app_metadata: user.app_metadata,
        user_metadata: user.user_metadata,
        created_at: user.created_at
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to get user info' });
  }
});

// POST /api/v1/auth/sync - Explicitly sync user metadata from client
router.post('/sync', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    const { full_name, phone_number, avatar_url } = req.body;

    const updates: Record<string, any> = {
      id: user.id,
      updated_at: new Date().toISOString()
    };
    if (user.email) updates.email = user.email;
    if (full_name !== undefined) updates.full_name = full_name;
    if (phone_number !== undefined) updates.phone_number = phone_number;
    if (avatar_url !== undefined) updates.avatar_url = avatar_url;

    const { data, error } = await supabase
      .from('profiles')
      .upsert(updates, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.json({
      success: true,
      message: 'Profile synchronized successfully',
      data
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to sync user profile' });
  }
});

export default router;

