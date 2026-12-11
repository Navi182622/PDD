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

// PUT /api/v1/notifications/read-all — mark all notifications as read
router.put('/read-all', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    await notificationService.markAllAsRead(userId);
    res.json({ success: true, data: null, message: 'All notifications marked as read' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to update notifications' });
  }
});

// PUT /api/v1/notifications/:id/read — mark single notification as read
router.put('/:id/read', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    await notificationService.markAsRead(req.params.id as string, userId);
    res.json({ success: true, data: null, message: 'Notification marked as read' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to update notification' });
  }
});

// DELETE /api/v1/notifications/read — dismiss all read notifications
router.delete('/read', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    await notificationService.clearReadNotifications(userId);
    res.json({ success: true, data: null, message: 'Read notifications cleared' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to clear read notifications' });
  }
});

// DELETE /api/v1/notifications/:id — dismiss single notification
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    await notificationService.deleteNotification(req.params.id as string, userId);
    res.json({ success: true, data: null, message: 'Notification dismissed' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to delete notification' });
  }
});

const prefMemoryStore = new Map<string, any>();

// GET /api/v1/notifications/preferences — load user notification prefs
router.get('/preferences', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error && error.code !== 'PGRST205') throw error;

    const prefs = data || prefMemoryStore.get(userId) || {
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

    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .upsert(payload, { onConflict: 'user_id' })
        .select()
        .single();

      if (error && error.code !== 'PGRST205') throw error;
      if (data) {
        prefMemoryStore.set(userId, data);
        return res.json({ success: true, data, message: 'Preferences saved' });
      }
    } catch (dbErr: any) {
      if (dbErr.code !== 'PGRST205') throw dbErr;
    }

    // Memory fallback
    const merged = { ...(prefMemoryStore.get(userId) || {}), ...payload };
    prefMemoryStore.set(userId, merged);
    res.json({ success: true, data: merged, message: 'Preferences saved' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to save preferences' });
  }
});

export default router;

