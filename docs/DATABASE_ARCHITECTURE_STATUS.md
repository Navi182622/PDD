# Database Architecture Status

## 1. Executive Summary
This document establishes the official database architecture for the **Smart AI Expense Tracker**. The application uses **Supabase PostgreSQL** as its single, unified source of truth.

---

## 2. Core Architectural Answers

| Question | Status / Answer |
|---|---|
| **Is this project using MongoDB/Mongoose?** | **NO.** Zero references or dependencies on MongoDB/Mongoose exist in the codebase. |
| **Is it using Supabase/PostgreSQL?** | **YES.** Supabase JS SDK (`@supabase/supabase-js`) is used across all backend repositories and service modules. |
| **Are both being used?** | **NO.** Only Supabase PostgreSQL is present. |
| **Which database is the current source of truth?** | **Supabase PostgreSQL**. |
| **Are mock/fallback databases being used?** | **NO in-memory mock databases exist.** Operations query Supabase directly. |
| **Are any web pages using hardcoded mock data?** | **NO.** All pages (`/`, `/transactions`, `/budgets`, `/goals`, `/subscriptions`, `/health`, `/whatif`, `/notifications`, `/profile`) pull live data via API. |

---

## 3. Database Schema Overview

The relational PostgreSQL database in Supabase contains the following core tables:

1. **`profiles`**
   - `id` (UUID, Primary Key, references `auth.users.id`)
   - `full_name` (TEXT)
   - `email` (TEXT)
   - `phone_number` (TEXT)
   - `avatar_url` (TEXT)
   - `updated_at` (TIMESTAMPTZ)

2. **`categories`**
   - `id` (UUID, Primary Key)
   - `name` (TEXT)
   - `type` (TEXT: `income` | `expense`)
   - `icon` (TEXT)
   - `color` (TEXT)

3. **`transactions`**
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, references `auth.users.id`)
   - `amount` (NUMERIC)
   - `type` (TEXT: `income` | `expense`)
   - `description` (TEXT)
   - `date` (DATE)
   - `category_id` (UUID, references `categories.id`)
   - `receipt_url` (TEXT)
   - `ai_generated` (BOOLEAN)

4. **`budgets`**
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, references `auth.users.id`)
   - `category_id` (UUID, references `categories.id`)
   - `amount` (NUMERIC)
   - `month` (INTEGER)
   - `year` (INTEGER)

5. **`goals`**
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, references `auth.users.id`)
   - `name` (TEXT)
   - `target_amount` (NUMERIC)
   - `current_amount` (NUMERIC)
   - `deadline` (DATE)
   - `category` (TEXT)
   - `is_completed` (BOOLEAN)

6. **`subscriptions`**
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, references `auth.users.id`)
   - `name` (TEXT)
   - `amount` (NUMERIC)
   - `billing_cycle` (TEXT)
   - `next_billing_date` (DATE)
   - `category` (TEXT)
   - `is_active` (BOOLEAN)

7. **`notifications`**
   - `id` (UUID, Primary Key)
   - `user_id` (UUID, references `auth.users.id`)
   - `type` (TEXT)
   - `title` (TEXT)
   - `message` (TEXT)
   - `is_read` (BOOLEAN)
   - `created_at` (TIMESTAMPTZ)

8. **`user_preferences`**
   - `user_id` (UUID, Primary Key, references `auth.users.id`)
   - `email_notifications` (BOOLEAN)
   - `push_notifications` (BOOLEAN)
   - `budget_alerts` (BOOLEAN)
   - `theme` (TEXT)

---

## 4. RLS & Multi-Tenant Security
All queries enforce `user_id = req.user.id` at the repository layer. Supabase Row Level Security (RLS) policies restrict user data access to authenticated owners.
