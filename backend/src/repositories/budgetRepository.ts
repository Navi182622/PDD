import { supabase } from '../config/supabase';
import { Budget } from '../types';

export class BudgetRepository {
  async findAllByUser(userId: string): Promise<Budget[]> {
    const { data, error } = await supabase
      .from('budgets')
      .select('*, categories(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching budgets from Supabase:', error.message);
      throw error;
    }
    return data || [];
  }

  async findById(id: string, userId: string): Promise<Budget | null> {
    const { data, error } = await supabase
      .from('budgets')
      .select('*, categories(*)')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  }

  async create(budget: any): Promise<Budget> {
    const now = new Date();
    // DB schema: month is INTEGER (1–12), year is INTEGER
    const payload = {
      user_id: budget.user_id,
      category_id: budget.category_id || null,
      amount: Number(budget.amount),
      month: Number(budget.month) || now.getMonth() + 1,
      year: Number(budget.year) || now.getFullYear(),
    };

    const { data, error } = await supabase
      .from('budgets')
      .insert([payload])
      .select('*, categories(*)')
      .single();

    if (error) {
      console.error('Error creating budget in Supabase:', error.message);
      throw error;
    }

    return data;
  }

  async update(id: string, userId: string, updates: Partial<Budget>): Promise<Budget> {
    const payload: any = {};
    if (updates.amount !== undefined) payload.amount = Number(updates.amount);
    if (updates.category_id !== undefined) payload.category_id = updates.category_id;
    if (updates.month !== undefined) payload.month = Number(updates.month);
    if (updates.year !== undefined) payload.year = Number(updates.year);

    const { data, error } = await supabase
      .from('budgets')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*, categories(*)')
      .single();

    if (error) {
      console.error('Error updating budget in Supabase:', error.message);
      throw error;
    }

    return data;
  }

  async delete(id: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('budgets')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting budget in Supabase:', error.message);
      throw error;
    }
  }
}
