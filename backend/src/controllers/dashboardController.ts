import { Request, Response } from 'express';
import { DashboardService } from '../services/dashboardService';
import { sendSuccess, sendError } from '../utils/response';

const dashboardService = new DashboardService();

export const getDashboard = async (req: Request, res: Response) => {
  try {
    const data = await dashboardService.getDashboardData(req.user.id);
    sendSuccess(res, data);
  } catch (err) {
    sendError(res, err);
  }
};
