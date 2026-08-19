import { Request, Response } from 'express';
import { ProfileService } from '../services/profileService';
import { sendSuccess, sendError } from '../utils/response';

const profileService = new ProfileService();

export const getProfile = async (req: Request, res: Response) => {
  try {
    const profile = await profileService.getProfile(req.user.id);
    sendSuccess(res, profile);
  } catch (err) {
    sendError(res, err);
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const profile = await profileService.updateProfile(req.user.id, req.body);
    sendSuccess(res, profile);
  } catch (err) {
    sendError(res, err);
  }
};
