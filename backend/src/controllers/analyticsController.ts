import { Request, Response } from 'express';
import { AnalyticsService } from '../services/analyticsService';
import { sendSuccess, sendError } from '../utils/response';

const analyticsService = new AnalyticsService();

export const getAnalytics = async (req: Request, res: Response) => {
  try {
    const data = await analyticsService.getAnalytics(req.user.id);
    sendSuccess(res, data);
  } catch (err) {
    sendError(res, err);
  }
};
