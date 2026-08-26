import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { aiService } from '../services/aiService';

const router = Router();
router.use(requireAuth);

router.get('/insights', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const insights = await aiService.getInsights(userId);
    res.json({ success: true, data: insights });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to fetch AI insights' });
  }
});

router.post('/categorize', async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ success: false, message: 'Text field is required' });
    }
    const result = await aiService.categorizeText(text);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to categorize text' });
  }
});

router.get('/anomalies', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const anomalies = await aiService.getAnomalies(userId);
    res.json({ success: true, data: anomalies });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to detect anomalies' });
  }
});

router.get('/budget-recommendation', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const recommendations = await aiService.getBudgetRecommendations(userId);
    res.json({ success: true, data: recommendations });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to get budget recommendations' });
  }
});

router.post('/chat', async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const { message } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ success: false, message: 'Message field is required' });
    }
    const result = await aiService.chatQuery(userId, message);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to process AI chat query' });
  }
});

export default router;
