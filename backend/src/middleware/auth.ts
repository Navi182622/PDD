import { Request, Response, NextFunction } from 'express';
import { supabase } from '../config/supabase';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

// Track synchronized users in memory to reduce redundant DB queries
const syncedUserIds = new Set<string>();

/**
 * Ensures that an authenticated user has a corresponding row in the public tables
 */
async function ensureUserProfileExists(user: any): Promise<void> {
  if (syncedUserIds.has(user.id)) return;

  try {
    const fullName = user.user_metadata?.full_name || user.user_metadata?.name || (user.email ? user.email.split('@')[0] : 'Expense Tracker User');
    const phone = user.phone || user.user_metadata?.phone || null;
    const avatarUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture || null;

    // Check if user exists in public.profiles (the correct table per DB schema)
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (!existingProfile) {
      await supabase.from('profiles').upsert({
        id: user.id,
        email: user.email || null,
        full_name: fullName,
        phone_number: phone,
        avatar_url: avatarUrl,
      }, { onConflict: 'id' });
    }

    syncedUserIds.add(user.id);
  } catch (syncErr) {
    console.error('Non-blocking user profile sync notice:', syncErr);
  }
}

export const requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Unauthorized: No token provided'
    });
  }

  const token = authHeader.split(' ')[1]?.trim();

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Unauthorized: Empty token'
    });
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: error?.message || 'Unauthorized: Invalid or expired session token'
      });
    }

    req.user = data.user;
    
    // Ensure public profile exists for database relations
    await ensureUserProfileExists(data.user);

    next();
  } catch (err: any) {
    console.error('Auth verification error:', err);
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Unauthorized: Authentication validation failed'
    });
  }
};

