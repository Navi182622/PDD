import { supabase } from '../config/supabase';
import { Category } from '../types';

export class CategoryRepository {
  async findAll(userId: string): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .or(`user_id.is.null,user_id.eq.${userId}`);
      
    if (error) throw error;
    return data;
  }

  async create(category: Omit<Category, 'id' | 'created_at'>): Promise<Category> {
    const { data, error } = await supabase
      .from('categories')
      .insert([category])
      .select()
      .single();
      
    if (error) throw error;
    return data;
  }
}
