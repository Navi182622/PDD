# Architecture Overview

## System Architecture
The Smart AI Expense Tracker is built using a modern decoupled client-server model.

### 1. Web Client (Next.js)
- Responsive Single Page Application (SPA) / Server-Side Rendered (SSR) app.
- Uses a Sidebar for desktop layouts and Bottom Navigation for mobile layouts.
- Primary navigation consists strictly of: Home, Transactions, Add, Analytics, Profile.

### 2. Android Client (Kotlin / Jetpack Compose)
- Native Android application utilizing MVVM architecture.
- Communicates with the shared Node.js backend.

### 3. Backend API (Node.js / Express)
- RESTful API handling business logic, data formatting, and interfacing with external AI/OCR services.
- Protected routes using Supabase JWT validation.

### 4. Database & Auth Layer (Supabase / PostgreSQL)
- Relational database storing user data, transactions, and budgets.
- Authentication handled centrally using Supabase Auth (Google OAuth, Phone OTP).

## Data Flow
Client (Web/Android) <--> Backend API (Express) <--> Database (Supabase)
