import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { aiService } from '../services/aiService';

const router = Router();

router.post('/parse', requireAuth, async (req: Request, res: Response) => {
  try {
    const { transcript, language } = req.body;

    if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Transcript text is required' });
    }

    const result = await aiService.parseVoiceTranscript(transcript.trim());
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to parse voice input' });
  }
});

export default router;
