import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { ocrService } from '../services/ocrService';
import multer from 'multer';

const router = Router();
router.use(requireAuth);

// Configure multer for in-memory storage (max 10MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

router.post('/process', upload.single('receipt'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      // If no file uploaded, check for text-based OCR
      const { text } = req.body;
      if (text) {
        const parsed = ocrService.parseReceiptText(text);
        return res.json({ success: true, data: parsed });
      }
      return res.status(400).json({ success: false, message: 'Receipt image or text is required' });
    }

    const result = await ocrService.processReceiptImage(req.file.buffer, req.file.mimetype);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to process receipt image'
    });
  }
});

// Keep legacy /scan endpoint for backward compatibility
router.post('/scan', upload.single('receipt'), async (req: Request, res: Response) => {
  try {
    if (req.file) {
      const result = await ocrService.processReceiptImage(req.file.buffer, req.file.mimetype);
      return res.json({ success: true, data: result });
    }

    const { text } = req.body;
    const parsed = ocrService.parseReceiptText(text || '');
    res.json({ success: true, data: parsed });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to scan receipt'
    });
  }
});

export default router;
