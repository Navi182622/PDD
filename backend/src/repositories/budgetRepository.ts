import { supabase } from '../config/supabase';
import { Budget } from '../types';

export class BudgetRepository {
  async findAllByUser(userId: string): Promise<Budget[]> {
    const { data, error } = await supabase
      .from('budgets')
      .select('*, categories(*)')
      .eq('user_id', userId)
      .order('year', { ascending: false })
      .order('month', { ascending: false });
      
    if (error) throw error;
    return data;
  }

  async create(budget: Omit<Budget, 'id' | 'created_at' | 'updated_at'>): Promise<Budget> {
    const { data, error } = await supabase
      .from('budgets')
      .insert([budget])
      .select()
      .single();
      
    if (error) throw error;
    return data;
  }

  async update(id: string, userId: string, updates: Partial<Budget>): Promise<Budget> {
    const { data, error } = await supabase
      .from('budgets')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();
      
    if (error) throw error;
    return data;
  }

  async delete(id: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('budgets')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
      
    if (error) throw error;
  }
}
