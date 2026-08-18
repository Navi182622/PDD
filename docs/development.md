# Development Guidelines

## General Rules
- **No Fake Auth**: All authentication must use real Supabase Auth (Google OAuth or real Phone SMS OTP).
- **Secrets Management**: Do not hardcode API keys or passwords. Use `.env` files and environment variables.
- **Simplicity**: Do not introduce unnecessary libraries or dependencies.
- **Navigation**: Maintain exactly five primary navigation items (Home, Transactions, Add, Analytics, Profile) across all clients.

## Web Setup
1. `cd web`
2. `npm install`
3. `npm run dev`

## Backend Setup
1. `cd backend`
2. `npm install`
3. `npm run dev`
