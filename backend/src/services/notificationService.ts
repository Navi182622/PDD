import { supabase } from '../config/supabase';
import { Notification } from '../types';

interface UserState {
  readIds: Set<string>;
  dismissedIds: Set<string>;
  customNotifications: Notification[];
}

const memoryStore = new Map<string, UserState>();

function getUserState(userId: string): UserState {
  if (!memoryStore.has(userId)) {
    memoryStore.set(userId, {
      readIds: new Set<string>(),
      dismissedIds: new Set<string>(),
      customNotifications: []
    });
  }
  return memoryStore.get(userId)!;
}

export class NotificationService {
  async getNotifications(userId: string): Promise<Notification[]> {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        if (error.code === 'PGRST205') {
          return await this.generateRealNotifications(userId);
        }
        throw error;
      }
      return data || [];
    } catch (err: any) {
      if (err.code === 'PGRST205' || err.message?.includes('PGRST205') || err.message?.includes('schema cache')) {
        return await this.generateRealNotifications(userId);
      }
      throw err;
    }
  }

  async markAsRead(id: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq('user_id', userId);

      if (error && error.code === 'PGRST205') {
        const state = getUserState(userId);
        state.readIds.add(id);
        const custom = state.customNotifications.find(n => n.id === id);
        if (custom) custom.is_read = true;
        return;
      }
      if (error) throw error;
    } catch (err: any) {
      if (err.code === 'PGRST205' || err.message?.includes('PGRST205')) {
        const state = getUserState(userId);
        state.readIds.add(id);
        const custom = state.customNotifications.find(n => n.id === id);
        if (custom) custom.is_read = true;
        return;
      }
      throw err;
    }
  }

  async markAllAsRead(userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error && error.code === 'PGRST205') {
        const state = getUserState(userId);
        const items = await this.generateRealNotifications(userId);
        items.forEach(item => state.readIds.add(item.id));
        state.customNotifications.forEach(n => n.is_read = true);
        return;
      }
      if (error) throw error;
    } catch (err: any) {
      if (err.code === 'PGRST205' || err.message?.includes('PGRST205')) {
        const state = getUserState(userId);
        const items = await this.generateRealNotifications(userId);
        items.forEach(item => state.readIds.add(item.id));
        state.customNotifications.forEach(n => n.is_read = true);
        return;
      }
      throw err;
    }
  }

  async deleteNotification(id: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (error && error.code === 'PGRST205') {
        const state = getUserState(userId);
        state.dismissedIds.add(id);
        state.customNotifications = state.customNotifications.filter(n => n.id !== id);
        return;
      }
      if (error) throw error;
    } catch (err: any) {
      if (err.code === 'PGRST205' || err.message?.includes('PGRST205')) {
        const state = getUserState(userId);
        state.dismissedIds.add(id);
        state.customNotifications = state.customNotifications.filter(n => n.id !== id);
        return;
      }
      throw err;
    }
  }

  async clearReadNotifications(userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId)
        .eq('is_read', true);

      if (error && error.code === 'PGRST205') {
        const state = getUserState(userId);
        const items = await this.generateRealNotifications(userId);
        items.filter(item => item.is_read).forEach(item => state.dismissedIds.add(item.id));
        state.customNotifications = state.customNotifications.filter(n => !n.is_read);
        return;
      }
      if (error) throw error;
    } catch (err: any) {
      if (err.code === 'PGRST205' || err.message?.includes('PGRST205')) {
        const state = getUserState(userId);
        const items = await this.generateRealNotifications(userId);
        items.filter(item => item.is_read).forEach(item => state.dismissedIds.add(item.id));
        state.customNotifications = state.customNotifications.filter(n => !n.is_read);
        return;
      }
      throw err;
    }
  }

  async createNotification(
    userId: string,
    type: Notification['type'],
    title: string,
    message: string,
    metadata?: Record<string, any>
  ): Promise<Notification> {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert([{ user_id: userId, type, title, message, metadata }])
        .select('*')
        .single();

      if (error && error.code === 'PGRST205') {
        const state = getUserState(userId);
        const fallbackNotif: Notification = {
          id: `custom-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          user_id: userId,
          type,
          title,
          message,
          metadata,
          is_read: false,
          created_at: new Date().toISOString()
        };
        state.customNotifications.unshift(fallbackNotif);
        return fallbackNotif;
      }

      if (error) throw error;
      return data;
    } catch (err: any) {
      if (err.code === 'PGRST205' || err.message?.includes('PGRST205')) {
        const state = getUserState(userId);
        const fallbackNotif: Notification = {
          id: `custom-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          user_id: userId,
          type,
          title,
          message,
          metadata,
          is_read: false,
          created_at: new Date().toISOString()
        };
        state.customNotifications.unshift(fallbackNotif);
        return fallbackNotif;
      }
      throw err;
    }
  }

  /**
   * Generates real notifications derived from the user's active database records
   * (budgets, transactions, categories).
   */
  private async generateRealNotifications(userId: string): Promise<Notification[]> {
    const state = getUserState(userId);
    const notifications: Notification[] = [];

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const startOfMonth = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;

    // 1. Fetch real budgets for this user
    const { data: budgets } = await supabase
      .from('budgets')
      .select('*, categories(*)')
      .eq('user_id', userId)
      .eq('month', currentMonth);

    // 2. Fetch real transactions for this user
    const { data: transactions } = await supabase
      .from('transactions')
      .select('*, categories(*)')
      .eq('user_id', userId)
      .order('date', { ascending: false });

    // Calculate budget alerts
    if (budgets && budgets.length > 0) {
      for (const budget of budgets) {
        const categoryName = (budget.categories as any)?.name || 'General';
        const budgetTx = (transactions || []).filter(
          t => t.type === 'expense' && t.category_id === budget.category_id && (t.date >= startOfMonth || !t.date)
        );
        const spent = budgetTx.reduce((sum, t) => sum + Number(t.amount || 0), 0);
        const limit = Number(budget.amount);
        const percentage = limit > 0 ? (spent / limit) * 100 : 0;

        if (percentage >= 100) {
          const id = `budget-exceeded-${budget.id}-${currentMonth}-${currentYear}`;
          if (!state.dismissedIds.has(id)) {
            notifications.push({
              id,
              user_id: userId,
              type: 'budget_exceeded',
              title: `Budget Exceeded: ${categoryName}`,
              message: `You've spent ₹${spent.toFixed(0)} of your ₹${limit.toFixed(0)} budget for ${categoryName} (${percentage.toFixed(0)}%).`,
              metadata: {
                budget_id: budget.id,
                category: categoryName,
                spent,
                limit,
                percentage: Math.round(percentage),
                period: `${now.toLocaleString('default', { month: 'short' })} ${currentYear}`
              },
              is_read: state.readIds.has(id),
              created_at: new Date(now.getFullYear(), now.getMonth(), Math.min(now.getDate(), 2)).toISOString()
            });
          }
        } else if (percentage >= 75) {
          const id = `budget-warning-${budget.id}-${currentMonth}-${currentYear}`;
          if (!state.dismissedIds.has(id)) {
            notifications.push({
              id,
              user_id: userId,
              type: 'budget_warning',
              title: `Budget Warning: ${categoryName}`,
              message: `You've used ${percentage.toFixed(0)}% of your ${categoryName} budget (₹${spent.toFixed(0)} of ₹${limit.toFixed(0)}).`,
              metadata: {
                budget_id: budget.id,
                category: categoryName,
                spent,
                limit,
                percentage: Math.round(percentage),
                period: `${now.toLocaleString('default', { month: 'short' })} ${currentYear}`
              },
              is_read: state.readIds.has(id),
              created_at: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 1)).toISOString()
            });
          }
        }
      }
    }

    // High expense notifications from real transactions
    if (transactions && transactions.length > 0) {
      const recentExpenses = transactions.filter(t => t.type === 'expense').slice(0, 5);
      for (const tx of recentExpenses) {
        const amt = Number(tx.amount);
        if (amt >= 2000) {
          const id = `tx-high-${tx.id}`;
          if (!state.dismissedIds.has(id)) {
            const catName = (tx.categories as any)?.name || 'General';
            notifications.push({
              id,
              user_id: userId,
              type: 'anomaly',
              title: `Significant Expense: ₹${amt.toFixed(0)}`,
              message: `A transaction of ₹${amt.toFixed(0)} for ${tx.description || catName} was recorded on ${tx.date || 'recently'}.`,
              metadata: {
                transaction_id: tx.id,
                amount: amt,
                category: catName,
                date: tx.date
              },
              is_read: state.readIds.has(id),
              created_at: tx.created_at || (tx.date ? new Date(tx.date).toISOString() : new Date().toISOString())
            });
          }
        }
      }

      // Monthly savings update
      const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
      const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
      const netSavings = totalIncome - totalExpense;

      const monthlyUpdateId = `system-summary-${currentMonth}-${currentYear}`;
      if (!state.dismissedIds.has(monthlyUpdateId)) {
        notifications.push({
          id: monthlyUpdateId,
          user_id: userId,
          type: 'system',
          title: `Monthly Financial Pulse`,
          message: `Your net cashflow is ${netSavings >= 0 ? '+' : ''}₹${netSavings.toFixed(0)} across ${transactions.length} recorded transactions.`,
          metadata: {
            income: totalIncome,
            expense: totalExpense,
            net: netSavings,
            transactions_count: transactions.length
          },
          is_read: state.readIds.has(monthlyUpdateId),
          created_at: new Date(now.getFullYear(), now.getMonth(), 1, 9, 0, 0).toISOString()
        });
      }
    }

    // Append custom notifications created during session
    for (const custom of state.customNotifications) {
      if (!state.dismissedIds.has(custom.id)) {
        notifications.unshift(custom);
      }
    }

    // Sort by created_at descending
    return notifications.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  }

  async checkBudgetAlerts(userId: string): Promise<void> {
    await this.generateRealNotifications(userId);
  }
}

export const notificationService = new NotificationService();
