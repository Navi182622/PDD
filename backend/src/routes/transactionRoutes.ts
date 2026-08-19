import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  getTransactions,
  createTransaction,
  getTransactionById,
  updateTransaction,
  deleteTransaction
} from '../controllers/transactionController';

const router = Router();

// Apply requireAuth middleware to all transaction routes
router.use(requireAuth);

router.get('/', getTransactions);
router.post('/', createTransaction);
router.get('/:id', getTransactionById);
router.put('/:id', updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
