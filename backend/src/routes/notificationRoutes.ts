import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { notificationService } from '../services/notificationService';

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

export default router;
