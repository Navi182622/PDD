import { Response } from 'express';

export const sendSuccess = (res: Response, data: any, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const sendError = (res: Response, error: any, message: string = 'An error occurred', statusCode: number = 500) => {
  console.error('[API Error]:', error);
  res.status(statusCode).json({
    success: false,
    message: error?.message || message,
    error: process.env.NODE_ENV === 'development' ? error : undefined,
  });
};
