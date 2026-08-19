# Database Architecture

The Smart AI Expense Tracker uses PostgreSQL hosted on Supabase, serving as the single source of truth for both the Web and Android applications.

## Tables and Relationships

### 1. `profiles`
Extended user profile data linked directly to `auth.users`.
- **Primary Key:** `id` (UUID, Foreign Key to `auth.users(id)`)
- **Fields:** `full_name`, `email`, `phone`, `avatar_url`, `currency`, `created_at`, `updated_at`.
- **RLS:** Users can only view and update their own profile.

### 2. `categories`
Stores both system-wide and user-specific expense/income categories.
- **Primary Key:** `id` (UUID)
- **Relationships:** `user_id` (UUID, Foreign Key to `profiles.id`). If `user_id` is NULL, it is a system category available to everyone.
- **Fields:** `name`, `icon`, `type` (Enum: income/expense), `created_at`.
- **RLS:** Users can view system categories and their own categories. Users can only manage their own categories.

### 3. `transactions`
The core ledger for all user income and expenses.
- **Primary Key:** `id` (UUID)
- **Relationships:** `user_id` (FK to `profiles.id`), `category_id` (FK to `categories.id`).
- **Fields:** `type`, `amount`, `description`, `merchant`, `payment_method`, `transaction_date`, `receipt_url`, `created_at`, `updated_at`.
- **RLS:** Users can strictly only manage their own transactions.

### 4. `budgets`
User-defined budgets per category for a specific month/year.
- **Primary Key:** `id` (UUID)
- **Relationships:** `user_id` (FK to `profiles.id`), `category_id` (FK to `categories.id`).
- **Fields:** `amount`, `month`, `year`, `created_at`, `updated_at`.
- **Constraints:** UNIQUE constraint on `(user_id, category_id, month, year)`.
- **RLS:** Users can strictly only manage their own budgets.

### 5. `receipts`
Metadata and extracted information for scanned receipts.
- **Primary Key:** `id` (UUID)
- **Relationships:** `user_id` (FK to `profiles.id`), `transaction_id` (FK to `transactions.id`).
- **Fields:** `image_url`, `merchant`, `extracted_amount`, `extracted_date`, `ocr_data` (JSONB), `created_at`.
- **RLS:** Users can strictly only manage their own receipts.

### 6. `ai_insights`
AI-generated financial insights for users.
- **Primary Key:** `id` (UUID)
- **Relationships:** `user_id` (FK to `profiles.id`).
- **Fields:** `insight_type`, `title`, `description`, `metadata` (JSONB), `created_at`.
- **RLS:** Users can strictly only manage their own insights.

## Row Level Security (RLS)
Security is enforced at the database level. Every table (except system categories) requires `auth.uid() = user_id` for access. This guarantees that neither the Web nor the Android client can accidentally or maliciously expose another user's financial data.

## Migrations
Migrations are stored in `database/migrations/`.
- `001_initial_schema.sql`: Contains the complete table schemas, foreign keys, triggers, indexes, and RLS policies.
- `002_seed_data.sql`: Contains the initial system categories.
