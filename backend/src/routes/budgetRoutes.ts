import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getBudgets, getBudgetById, createBudget, updateBudget, deleteBudget } from '../controllers/budgetController';

const router = Router();
router.use(requireAuth);

router.get('/', getBudgets);
router.post('/', createBudget);
router.get('/:id', getBudgetById);
router.put('/:id', updateBudget);
router.delete('/:id', deleteBudget);

export default router;
