import { supabase } from '../config/supabase';
import { Notification } from '../types';

export class NotificationService {
  async getNotifications(userId: string): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return data || [];
  }

  async markAsRead(id: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
  }

  async createNotification(
    userId: string,
    type: Notification['type'],
    title: string,
    message: string,
    metadata?: Record<string, any>
  ): Promise<Notification> {
    const { data, error } = await supabase
      .from('notifications')
      .insert([{ user_id: userId, type, title, message, metadata }])
      .select('*')
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Check budgets and create notifications for approaching/exceeded limits
   */
  async checkBudgetAlerts(userId: string): Promise<void> {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const { data: budgets } = await supabase
      .from('budgets')
      .select('*, categories(name)')
      .eq('user_id', userId)
      .eq('month', currentMonth)
      .eq('year', currentYear);

    if (!budgets || budgets.length === 0) return;

    const startOfMonth = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;

    for (const budget of budgets) {
      const { data: transactions } = await supabase
        .from('transactions')
        .select('amount')
        .eq('user_id', userId)
        .eq('type', 'expense')
        .eq('category_id', budget.category_id)
        .gte('date', startOfMonth);

      const spent = transactions?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;
      const percentage = (spent / Number(budget.amount)) * 100;
      const categoryName = (budget.categories as any)?.name || 'General';

      if (percentage >= 100) {
        await this.createNotification(
          userId,
          'budget_exceeded',
          `Budget Exceeded: ${categoryName}`,
          `You've spent ₹${spent.toFixed(0)} of your ₹${budget.amount} budget for ${categoryName} (${percentage.toFixed(0)}%).`,
          { budget_id: budget.id, category: categoryName, spent, limit: budget.amount }
        );
      } else if (percentage >= 80) {
        await this.createNotification(
          userId,
          'budget_warning',
          `Budget Warning: ${categoryName}`,
          `You've used ${percentage.toFixed(0)}% of your ${categoryName} budget (₹${spent.toFixed(0)} of ₹${budget.amount}).`,
          { budget_id: budget.id, category: categoryName, spent, limit: budget.amount }
        );
      }
    }
  }
}

export const notificationService = new NotificationService();
