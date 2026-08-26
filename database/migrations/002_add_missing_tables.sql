-- =============================================
-- Migration 002: Add Missing Tables & Columns
-- Run this on existing databases to bring them up to date
-- =============================================

-- Add notification_type enum if it doesn't exist
DO $$ BEGIN
  CREATE TYPE notification_type AS ENUM ('budget_warning', 'budget_exceeded', 'anomaly', 'ai_insight', 'reminder', 'system');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- =============================================
-- Update profiles table (rename from users if needed)
-- =============================================
DO $$ BEGIN
  -- Add currency column if missing
  ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'INR';
EXCEPTION
  WHEN undefined_table THEN
    -- If profiles doesn't exist but users does, rename it
    ALTER TABLE IF EXISTS public.users RENAME TO profiles;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'INR';
END $$;

-- =============================================
-- Update transactions table
-- =============================================
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS merchant TEXT;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS payment_method TEXT;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());

-- Add constraint if not exists
DO $$ BEGIN
  ALTER TABLE public.transactions ADD CONSTRAINT transactions_amount_positive CHECK (amount > 0);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Add missing indexes
CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON public.transactions(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON public.transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON public.transactions(category_id);

-- =============================================
-- Update budgets table — change month format
-- =============================================
-- If budgets.month is VARCHAR, we need to handle the migration
-- For new installs, the schema.sql handles this directly
-- For existing installs with VARCHAR month, add year column
ALTER TABLE public.budgets ADD COLUMN IF NOT EXISTS year INTEGER;
ALTER TABLE public.budgets ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());

-- =============================================
-- Create receipts table
-- =============================================
CREATE TABLE IF NOT EXISTS public.receipts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
    file_url TEXT NOT NULL,
    ocr_text TEXT,
    processed_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can manage own receipts" ON public.receipts FOR ALL USING (auth.uid() = user_id);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE INDEX IF NOT EXISTS idx_receipts_user_id ON public.receipts(user_id);
CREATE INDEX IF NOT EXISTS idx_receipts_transaction_id ON public.receipts(transaction_id);

-- =============================================
-- Create ai_insights table
-- =============================================
CREATE TABLE IF NOT EXISTS public.ai_insights (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL DEFAULT 'tip',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can manage own ai insights" ON public.ai_insights FOR ALL USING (auth.uid() = user_id);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE INDEX IF NOT EXISTS idx_ai_insights_user_id ON public.ai_insights(user_id);

-- =============================================
-- Create notifications table
-- =============================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    type notification_type NOT NULL DEFAULT 'system',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can manage own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id, is_read) WHERE is_read = FALSE;

-- =============================================
-- Create user_preferences table
-- =============================================
CREATE TABLE IF NOT EXISTS public.user_preferences (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
    email_notifications BOOLEAN DEFAULT TRUE,
    push_notifications BOOLEAN DEFAULT TRUE,
    budget_alerts BOOLEAN DEFAULT TRUE,
    theme TEXT DEFAULT 'system',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Users can manage own preferences" ON public.user_preferences FOR ALL USING (auth.uid() = user_id);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON public.user_preferences(user_id);

-- =============================================
-- Add new default categories (skip if they exist)
-- =============================================
INSERT INTO public.categories (name, type, icon, color)
SELECT * FROM (VALUES
  ('Investment', 'income'::transaction_type, '📈', '#009688'),
  ('Gift', 'income'::transaction_type, '🎁', '#E91E63'),
  ('Other Income', 'income'::transaction_type, '💰', '#607D8B'),
  ('Bills', 'expense'::transaction_type, '📄', '#795548'),
  ('Health', 'expense'::transaction_type, '🏥', '#00BCD4'),
  ('Education', 'expense'::transaction_type, '📚', '#3F51B5'),
  ('Other Expense', 'expense'::transaction_type, '📦', '#9E9E9E')
) AS v(name, type, icon, color)
WHERE NOT EXISTS (
  SELECT 1 FROM public.categories c WHERE c.name = v.name AND c.user_id IS NULL
);

-- Update existing category icons to emoji if they use text names
UPDATE public.categories SET icon = '💼' WHERE name = 'Salary' AND user_id IS NULL AND icon NOT LIKE '%💼%';
UPDATE public.categories SET icon = '💻' WHERE name = 'Freelance' AND user_id IS NULL AND icon NOT LIKE '%💻%';
UPDATE public.categories SET icon = '🍔' WHERE name = 'Food & Dining' AND user_id IS NULL AND icon NOT LIKE '%🍔%';
UPDATE public.categories SET icon = '🚗' WHERE name = 'Transportation' AND user_id IS NULL AND icon NOT LIKE '%🚗%';
UPDATE public.categories SET icon = '⚡' WHERE name = 'Utilities' AND user_id IS NULL AND icon NOT LIKE '%⚡%';
UPDATE public.categories SET icon = '🎬' WHERE name = 'Entertainment' AND user_id IS NULL AND icon NOT LIKE '%🎬%';
UPDATE public.categories SET icon = '🛍️' WHERE name = 'Shopping' AND user_id IS NULL AND icon NOT LIKE '%🛍%';

-- =============================================
-- Update triggers
-- =============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone_number)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    COALESCE(new.phone, '')
  );

  INSERT INTO public.user_preferences (user_id)
  VALUES (new.id);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_transactions_updated_at ON public.transactions;
CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_budgets_updated_at ON public.budgets;
CREATE TRIGGER update_budgets_updated_at BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();
