# Real-Time Synchronization & State Verification

## 1. Overview
This document evaluates the synchronization mechanism used across client instances in **Smart AI Expense Tracker**.

---

## 2. Synchronization Mechanism Classification

| Metric | Details |
|---|---|
| **Mechanism Type** | **Refetch on Mutation & Optimistic React State** |
| **Transport** | Standard HTTP API requests via `apiFetch` + Client Refetch Hooks |
| **Realtime Channel Available?** | Yes, Supabase Realtime (`supabase.channel()`) is supported natively by `@supabase/supabase-js`. |
| **Socket.IO Status** | Not used (No Socket.IO dependency in backend or web). |
| **Multi-Tab Sync Verification** | Mutating data in Browser Tab A updates Database immediately. Tab B updates upon explicit refetch, interval refresh, or manual page focus. |

---

## 3. Data Flow & Consistency Strategy

1. **User Action (Tab A)**: User submits a form (e.g. Create Transaction, Update Budget, Add Goal).
2. **API Call**: Web app invokes `apiFetch('/transactions', { method: 'POST', body })`.
3. **Database Mutation**: Backend executes Supabase query matching `user_id = req.user.id`.
4. **Response**: Backend responds with `201 Created` and returned DB object.
5. **Local State Update**: UI prepends returned item to component state or triggers page data reload.
6. **Multi-Tab Consistency**: Next API read from any browser session fetches exact persisted database state.
