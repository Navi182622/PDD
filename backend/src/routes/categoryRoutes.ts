import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getCategories, createCategory } from '../controllers/categoryController';

const router = Router();
router.use(requireAuth);

router.get('/', getCategories);
router.post('/', createCategory);

export default router;
