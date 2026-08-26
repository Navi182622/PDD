// =============================================
// Backend Types — Complete Type Definitions
// =============================================

export interface Profile {
  id: string;
  full_name?: string;
  email: string;
  phone?: string;
  phone_number?: string;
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
  color?: string;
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
  date?: string;
  transaction_date?: string;
  receipt_url?: string;
  ai_generated?: boolean;
  categories?: Category;
  created_at?: string;
  updated_at?: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id?: string | null;
  amount: number;
  month: number;
  year: number;
  categories?: Category;
  created_at?: string;
  updated_at?: string;
}

export interface Receipt {
  id: string;
  user_id: string;
  transaction_id?: string | null;
  file_url: string;
  ocr_text?: string;
  processed_data?: Record<string, any>;
  created_at?: string;
}

export interface AIInsight {
  id: string;
  user_id: string;
  type: 'tip' | 'warning' | 'achievement' | 'anomaly';
  title: string;
  message: string;
  metadata?: Record<string, any>;
  is_read?: boolean;
  created_at?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'budget_warning' | 'budget_exceeded' | 'anomaly' | 'ai_insight' | 'reminder' | 'system';
  title: string;
  message: string;
  metadata?: Record<string, any>;
  is_read: boolean;
  created_at?: string;
}

export interface UserPreference {
  id: string;
  user_id: string;
  email_notifications: boolean;
  push_notifications: boolean;
  budget_alerts: boolean;
  theme: string;
  created_at?: string;
  updated_at?: string;
}

// =============================================
// Request/Response types
// =============================================

export interface CreateTransactionRequest {
  amount: number;
  type: 'income' | 'expense';
  description?: string;
  merchant?: string;
  category_id?: string;
  payment_method?: string;
  date?: string;
  transaction_date?: string;
}

export interface UpdateTransactionRequest {
  amount?: number;
  description?: string;
  merchant?: string;
  category_id?: string;
  payment_method?: string;
  date?: string;
  transaction_date?: string;
}

export interface CreateBudgetRequest {
  category_id?: string;
  amount: number;
  month: number;
  year: number;
}

export interface VoiceParseRequest {
  transcript: string;
  language?: string;
}

export interface VoiceParseResult {
  amount?: number;
  type: 'income' | 'expense';
  category?: string;
  merchant?: string;
  payment_method?: string;
  description?: string;
  date?: string;
  confidence: number;
  raw_transcript: string;
}

export interface OCRResult {
  merchant: string;
  amount: number;
  date: string;
  suggested_category: string;
  items?: string[];
  raw_text: string;
  confidence: number;
}

export interface CategorizeResult {
  category_name: string;
  confidence: number;
  type: 'expense' | 'income';
}
