import { Request, Response } from 'express';
import { CategoryService } from '../services/categoryService';
import { sendSuccess, sendError } from '../utils/response';

const categoryService = new CategoryService();

export const getCategories = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const categories = await categoryService.getCategories(userId);
    sendSuccess(res, categories);
  } catch (err) {
    sendError(res, err);
  }
};

export const createCategory = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const category = await categoryService.createCategory(userId, req.body);
    sendSuccess(res, category, 'Category created', 201);
  } catch (err: any) {
    sendError(res, err, err.message, 400);
  }
};
