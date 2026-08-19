# Smart AI Expense Tracker Architecture

## System Architecture
The Smart AI Expense Tracker is a professional full-stack expense management system designed around a centralized, shared backend and database. This ensures complete data consistency across all platforms.

**Architecture Diagram:**
```text
WEB FRONTEND (Next.js + TypeScript)
        |
        |
ANDROID FRONTEND (Kotlin + Jetpack Compose)
        |
        |
        v
SHARED REST API (Node.js + Express + TypeScript)
        |
        v
SUPABASE (PostgreSQL + Authentication + Storage)
```

## Web Architecture
- **Framework:** Next.js with TypeScript and Tailwind CSS.
- **Component Architecture:** Modern React components (shadcn-style).
- **Navigation:** Exactly five primary items (Home, Transactions, Add, Analytics, Profile) accessible via Sidebar (desktop) or BottomNav (mobile).
- **Responsibility:** Consume the shared REST API for all data and business logic. It shares the exact same Supabase backend as the Android app.

## Android Architecture
- **Language/Toolkit:** Kotlin and Jetpack Compose (Material 3).
- **Architecture Pattern:** MVVM (Model-View-ViewModel) with the Repository pattern.
- **Networking:** Retrofit/OkHttp client configured to talk exclusively to the shared Node.js Express REST API.
- **Navigation:** Navigation Compose.
- **Tooling:** Built and managed natively using Android Studio and Gradle.

## Backend Architecture
- **Framework:** Node.js with Express and TypeScript.
- **Role:** A single, centralized REST API serving both the Web and Android clients.
- **Services:** Handles all business logic, interfaces with AI for categorization/insights, and manages Receipt OCR.

## Database Architecture
- **Provider:** Supabase PostgreSQL.
- **Schema:** Relational schema containing unified users, categories, transactions, and budgets.
- **Data Integrity:** A single source of truth for both web and mobile, avoiding duplicate or out-of-sync databases.

## Authentication Architecture
- **Provider:** Supabase Auth.
- **Methods:** Google OAuth and real Phone SMS OTP. No fake authentication or hardcoded credentials.
- **Flow:** Clients authenticate against Supabase to receive a JWT. This JWT is sent as a Bearer token in the `Authorization` header to the shared backend API for validation.
- **Cross-Platform:** The same authenticated user can log in on the Web, open Android, log in with the same account, and see the exact same transactions.

## API Communication
- Both Web and Android clients use standard HTTP libraries (fetch/axios for Web, Retrofit for Android) to call the centralized `/api/v1` routes.
- The Node.js Express backend connects directly to the Supabase PostgreSQL database for data resolution.

## Security Model
- **Token Validation:** All protected API routes validate the Supabase JWT using backend middleware.
- **Row Level Security (RLS):** Supabase PostgreSQL is configured with strict RLS policies ensuring users can only access their own profiles and transactions.
- **Environment Variables:** All secrets and API keys are stored securely using `.env` files and environment variables, never hardcoded.
