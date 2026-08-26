import { supabase } from '../config/supabase';
import { Transaction } from '../types';

function mapTransaction(tx: any): Transaction {
  if (!tx) return tx;
  const txDate = tx.date || tx.transaction_date || (tx.created_at ? tx.created_at.split('T')[0] : new Date().toISOString().split('T')[0]);
  return {
    ...tx,
    date: txDate,
    transaction_date: txDate,
    categories: tx.categories || undefined,
  };
}

export class TransactionRepository {
  async findAllByUser(userId: string): Promise<Transaction[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select('*, categories(*)')
      .eq('user_id', userId)
      .order('date', { ascending: false });
    
    if (error) {
      console.error('Error fetching transactions:', error.message);
      throw error;
    }
    return (data || []).map(mapTransaction);
  }

  async findById(id: string, userId: string): Promise<Transaction | null> {
    const { data, error } = await supabase
      .from('transactions')
      .select('*, categories(*)')
      .eq('id', id)
      .eq('user_id', userId)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }
    return mapTransaction(data);
  }

  async create(transaction: any): Promise<Transaction> {
    const txDate = transaction.date || transaction.transaction_date || new Date().toISOString().split('T')[0];
    
    // Construct clean payload matching Supabase transactions schema
    const payload: any = {
      user_id: transaction.user_id,
      amount: transaction.amount,
      type: transaction.type,
      description: transaction.description || transaction.merchant || '',
      date: txDate,
      category_id: transaction.category_id || null,
      receipt_url: transaction.receipt_url || null,
      ai_generated: transaction.ai_generated || false,
    };

    const { data, error } = await supabase
      .from('transactions')
      .insert([payload])
      .select('*, categories(*)')
      .single();
      
    if (error) {
      console.error('Error creating transaction in Supabase:', error.message);
      throw error;
    }

    return mapTransaction(data);
  }

  async update(id: string, userId: string, updates: any): Promise<Transaction> {
    const payload: any = {};
    if (updates.amount !== undefined) payload.amount = updates.amount;
    if (updates.type !== undefined) payload.type = updates.type;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.category_id !== undefined) payload.category_id = updates.category_id;
    if (updates.receipt_url !== undefined) payload.receipt_url = updates.receipt_url;
    if (updates.date || updates.transaction_date) payload.date = updates.date || updates.transaction_date;

    const { data, error } = await supabase
      .from('transactions')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*, categories(*)')
      .single();
      
    if (error) {
      console.error('Error updating transaction in Supabase:', error.message);
      throw error;
    }

    return mapTransaction(data);
  }

  async delete(id: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting transaction in Supabase:', error.message);
      throw error;
    }
  }
}
