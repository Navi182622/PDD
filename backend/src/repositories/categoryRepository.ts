import { supabase } from '../config/supabase';
import { Category } from '../types';

export class CategoryRepository {
  async findAll(userId: string): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .or(`user_id.is.null,user_id.eq.${userId}`)
      .order('name', { ascending: true });
      
    if (error) {
      console.error('Error fetching categories from Supabase:', error.message);
      throw error;
    }
    return data || [];
  }

  async create(category: Omit<Category, 'id' | 'created_at'>): Promise<Category> {
    const payload = {
      name: category.name,
      type: category.type,
      icon: category.icon || '📁',
      color: category.color || '#3B82F6',
      user_id: category.user_id || null,
    };

    const { data, error } = await supabase
      .from('categories')
      .insert([payload])
      .select()
      .single();
      
    if (error) {
      console.error('Error creating category in Supabase:', error.message);
      throw error;
    }

    return data;
  }
}
