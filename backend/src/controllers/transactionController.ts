import { Request, Response } from 'express';
import { TransactionService } from '../services/transactionService';
import { sendSuccess, sendError } from '../utils/response';

const transactionService = new TransactionService();

export const getTransactions = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const transactions = await transactionService.getTransactions(userId);
    sendSuccess(res, transactions);
  } catch (err) {
    sendError(res, err);
  }
};

export const createTransaction = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const transaction = await transactionService.createTransaction(userId, req.body);
    sendSuccess(res, transaction, 'Transaction created', 201);
  } catch (err: any) {
    sendError(res, err, err.message, 400);
  }
};

export const getTransactionById = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const transaction = await transactionService.getTransactionById(req.params.id as string, userId);
    sendSuccess(res, transaction);
  } catch (err: any) {
    sendError(res, err, err.message, 404);
  }
};

export const updateTransaction = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const transaction = await transactionService.updateTransaction(req.params.id as string, userId, req.body);
    sendSuccess(res, transaction);
  } catch (err) {
    sendError(res, err);
  }
};

export const deleteTransaction = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    await transactionService.deleteTransaction(req.params.id as string, userId);
    sendSuccess(res, null, 'Transaction deleted', 204);
  } catch (err) {
    sendError(res, err);
  }
};
