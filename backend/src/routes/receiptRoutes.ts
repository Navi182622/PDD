import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { uploadReceipt } from '../controllers/receiptController';

const router = Router();
router.use(requireAuth);

router.post('/', uploadReceipt);

export default router;
