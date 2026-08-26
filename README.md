# Smart AI Expense Tracker — Unified Web & Android Platform

A full-stack expense management platform with AI-driven categorization, intelligent spending insights, OCR receipt scanning, budget tracking, and real-time synchronization between Next.js Web and Jetpack Compose Android clients via a unified Express/Supabase backend.

```
                    +-----------------------------+
                    |  Supabase PostgreSQL DB     |
                    |  (users, transactions,      |
                    |   categories, budgets)      |
                    +--------------+--------------+
                                   ^
                                   |  Supabase JS SDK / Service Client
                    +--------------+--------------+
                    |   Node.js Express Backend   |
                    |   http://localhost:5000     |
                    +-------+--------------+------+
                            ^              ^
   REST API / JSON          |              |  REST API / Retrofit
   http://localhost:5000    |              |  http://10.0.2.2:5000
                            |              |
           +----------------+--+        +--+----------------+
           | Web Application   |        |  Android App      |
           | (Next.js + TS)    |        | (Kotlin Compose)  |
           +-------------------+        +-------------------+
```

---

## 🚀 System Architecture & Completed Phases

- **PHASE 1: Repository Audit**: Directory structure alignment (`web/`, `android/`, `backend/`, `database/`, `docs/`).
- **PHASE 2: Database + Supabase**: Live Supabase PostgreSQL database schemas (`users`, `transactions`, `categories`, `budgets`, `receipts`).
- **PHASE 3: Backend REST APIs**: Express.js server providing `/api/v1/dashboard`, `/api/v1/transactions`, `/api/v1/categories`, `/api/v1/budgets`, `/api/v1/analytics`, `/api/v1/profile`.
- **PHASE 4: Authentication**: Supabase Auth integration with JWT token validation and RLS data isolation.
- **PHASE 5: Web Application**: Next.js App Router with interactive dashboard, analytics charts, transaction filters, theme switcher, and multi-tab profile controls.
- **PHASE 6: Android Application**: Kotlin Jetpack Compose app integrated with Retrofit 2 and OkHttp calling backend REST endpoints.
- **PHASE 7: Cross-Platform Sync**: Universal backend alignment ensuring data created on Android or Web instantly reflects in the database.
- **PHASE 8: AI Feature Engine**: Automated spending categorization (`POST /api/v1/ai/categorize`), personalized saving tips (`GET /api/v1/ai/insights`), and assistant chat (`POST /api/v1/ai/chat`).
- **PHASE 9: OCR Receipt Processing**: Receipt image parser (`POST /api/v1/ocr/scan`) extracting total amount, merchant name, date, and suggested category.
- **PHASE 10: Security & Final Audit**: Secret variable protection in `.env.local`, RLS database isolation, and 0-error build verification across all 3 codebases.
- **PHASE 11: GitHub & Artifacts**: Clean commit readiness, protected `.gitignore`, and walkthrough documentation.

---

## 📦 Getting Started & Local Development

### 1. Backend Server (`backend/`)
```bash
cd backend
npm install
npm run dev
# Server running at http://localhost:5000
```

### 2. Web Application (`web/`)
```bash
cd web
npm install
npm run dev
# Web app running at http://localhost:3000
```

### 3. Android Application (`android/`)
```bash
cd android
.\gradlew.bat assembleDebug
```

---

## 🔌 Core API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/v1/health` | `GET` | Health check endpoint |
| `/api/v1/dashboard` | `GET` | Aggregated dashboard balance, income, expense, and recent entries |
| `/api/v1/transactions` | `GET`, `POST`, `DELETE` | Transaction CRUD operations |
| `/api/v1/categories` | `GET` | Income & expense category list |
| `/api/v1/budgets` | `GET`, `POST` | Monthly category budget limits |
| `/api/v1/analytics` | `GET` | Breakdown metrics & income vs expense ratios |
| `/api/v1/profile` | `GET`, `PUT` | User profile info & preferences |
| `/api/v1/ai/insights` | `GET` | AI spending analysis & savings recommendations |
| `/api/v1/ai/categorize` | `POST` | AI category classification for merchant/text |
| `/api/v1/ocr/scan` | `POST` | OCR receipt image parser & auto-fill payload |
