import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../utils/response';
import { supabase } from '../config/supabase';

export const uploadReceipt = async (req: Request, res: Response): Promise<any> => {
  try {
    const userId = req.user.id;
    // Stub for OCR integration later
    const { image_url, merchant, extracted_amount, transaction_id } = req.body;
    
    if (!image_url) {
      return sendError(res, 'image_url is required', 'Bad Request', 400);
    }

    const { data, error } = await supabase
      .from('receipts')
      .insert([{
        user_id: userId,
        transaction_id,
        image_url,
        merchant,
        extracted_amount
      }])
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data, 'Receipt uploaded successfully', 201);
  } catch (err) {
    sendError(res, err);
  }
};
