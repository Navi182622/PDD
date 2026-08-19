export interface Profile {
  id: string;
  full_name?: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  currency?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  user_id?: string | null;
  name: string;
  icon?: string;
  type: 'income' | 'expense';
  created_at?: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  category_id?: string | null;
  type: 'income' | 'expense';
  amount: number;
  description?: string;
  merchant?: string;
  payment_method?: string;
  transaction_date: string;
  receipt_url?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id?: string;
  amount: number;
  month: number;
  year: number;
  created_at?: string;
  updated_at?: string;
}
