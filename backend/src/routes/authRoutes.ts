import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { supabase } from '../config/supabase';

const router = Router();

// POST /api/v1/auth/register - Create confirmed user via Admin API (bypasses Supabase SMTP rate limit)
router.post('/register', async (req: Request, res: Response) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const firstName = String(req.body?.first_name || '').trim();
    const lastName = String(req.body?.last_name || '').trim();
    const phone = String(req.body?.phone || req.body?.phone_number || '').trim();
    const combinedName = [firstName, lastName].filter(Boolean).join(' ').trim();
    const fullName = combinedName || (req.body?.full_name ? String(req.body.full_name).trim() : email.split('@')[0]);

    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        first_name: firstName || undefined,
        last_name: lastName || undefined,
        phone: phone || undefined,
      }
    });

    if (error) {
      const msg = error.message?.toLowerCase().includes('already')
        ? 'An account with this email already exists. Please sign in.'
        : error.message || 'Failed to create account';
      return res.status(400).json({ success: false, message: msg });
    }

    const userId = data.user?.id;
    if (userId) {
      const profilePayload: Record<string, any> = {
        id: userId,
        email,
        full_name: fullName,
        currency: 'INR',
      };
      if (phone) {
        profilePayload.phone_number = phone;
      }
      const { error: profErr } = await supabase
        .from('profiles')
        .upsert(profilePayload, { onConflict: 'id' });
      if (profErr) {
        await supabase.from('users').upsert(profilePayload, { onConflict: 'id' });
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { id: userId, email, full_name: fullName, phone }
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message || 'Registration failed' });
  }
});

// GET /api/v1/auth/me - Return authenticated user details
router.get('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    
    // Fetch latest profile from database (with fallback to legacy users table)
    let { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profErr) {
      const fallback = await supabase.from('users').select('*').eq('id', user.id).maybeSingle();
      profile = fallback.data;
    }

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

    let { data, error } = await supabase
      .from('profiles')
      .upsert(updates, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      const fallback = await supabase
        .from('users')
        .upsert(updates, { onConflict: 'id' })
        .select()
        .single();
      data = fallback.data;
      error = fallback.error;
    }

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

