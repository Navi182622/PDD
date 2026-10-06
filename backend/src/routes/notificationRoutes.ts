import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { notificationService } from '../services/notificationService';
import { supabase } from '../config/supabase';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const notifications = await notificationService.getNotifications(userId);
    res.json({ success: true, data: notifications });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to fetch notifications' });
  }
});

router.put('/:id/read', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    await notificationService.markAsRead(req.params.id as string, userId);
    res.json({ success: true, data: null, message: 'Notification marked as read' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to update notification' });
  }
});

// GET /api/v1/notifications/preferences — load user notification prefs
router.get('/preferences', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;

    // Return defaults if no row yet
    const prefs = data || {
      user_id: userId,
      email_notifications: true,
      push_notifications: true,
      budget_alerts: true,
      theme: 'system',
    };
    res.json({ success: true, data: prefs });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to fetch preferences' });
  }
});

// PUT /api/v1/notifications/preferences — persist user notification prefs
router.put('/preferences', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { email_notifications, push_notifications, budget_alerts, theme } = req.body;

    const payload: Record<string, any> = { user_id: userId };
    if (email_notifications !== undefined) payload.email_notifications = Boolean(email_notifications);
    if (push_notifications !== undefined) payload.push_notifications = Boolean(push_notifications);
    if (budget_alerts !== undefined) payload.budget_alerts = Boolean(budget_alerts);
    if (theme !== undefined) payload.theme = String(theme);

    const { data, error } = await supabase
      .from('user_preferences')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, data, message: 'Preferences saved' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to save preferences' });
  }
});

export default router;

