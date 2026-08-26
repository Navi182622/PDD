import { Request, Response } from 'express';
import { BudgetService } from '../services/budgetService';
import { sendSuccess, sendError } from '../utils/response';

const budgetService = new BudgetService();

export const getBudgets = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const budgets = await budgetService.getBudgets(userId);
    sendSuccess(res, budgets);
  } catch (err) {
    sendError(res, err);
  }
};

export const getBudgetById = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const budget = await budgetService.getBudgetById(req.params.id as string, userId);
    if (!budget) {
      return sendError(res, null, 'Budget not found', 404);
    }
    sendSuccess(res, budget);
  } catch (err: any) {
    sendError(res, err, err.message, 404);
  }
};

export const createBudget = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const budget = await budgetService.createBudget(userId, req.body);
    sendSuccess(res, budget, 'Budget created', 201);
  } catch (err: any) {
    sendError(res, err, err.message, 400);
  }
};

export const updateBudget = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const budget = await budgetService.updateBudget(req.params.id as string, userId, req.body);
    sendSuccess(res, budget);
  } catch (err) {
    sendError(res, err);
  }
};

export const deleteBudget = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    await budgetService.deleteBudget(req.params.id as string, userId);
    sendSuccess(res, null, 'Budget deleted');
  } catch (err) {
    sendError(res, err);
  }
};
