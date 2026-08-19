# Backend API Documentation

**Base URL:** `/api/v1`

## Authentication
All endpoints (except `/health`) require a valid Supabase JWT sent in the `Authorization` header as a Bearer token.
- **Header:** `Authorization: Bearer <token>`
- **Error:** `401 Unauthorized` if missing, invalid, or expired.

---

## 1. Profile API
**Endpoint:** `/profile`

### GET `/profile`
Fetch the authenticated user's profile.
- **Response:** `200 OK`
```json
{
  "success": true,
  "data": { "id": "uuid", "full_name": "...", "email": "..." }
}
```

### PUT `/profile`
Update the user's profile.
- **Body:** `{ "full_name": "New Name", "currency": "EUR" }`
- **Response:** `200 OK`

---

## 2. Transactions API
**Endpoint:** `/transactions`

### GET `/transactions`
Get all transactions for the user, ordered by date.
- **Response:** `200 OK` (Array of transactions)

### POST `/transactions`
Create a transaction.
- **Body:**
```json
{
  "category_id": "uuid",
  "type": "expense",
  "amount": 100.50,
  "description": "Lunch",
  "transaction_date": "2026-08-19"
}
```
- **Response:** `201 Created`

### GET `/transactions/:id`
Get a specific transaction.
- **Response:** `200 OK` | `404 Not Found`

### PUT `/transactions/:id`
Update a transaction.
- **Body:** Partial transaction object.
- **Response:** `200 OK`

### DELETE `/transactions/:id`
Delete a transaction.
- **Response:** `204 No Content`

---

## 3. Categories API
**Endpoint:** `/categories`

### GET `/categories`
Get all system categories + user's custom categories.
- **Response:** `200 OK`

### POST `/categories`
Create a custom category.
- **Body:** `{ "name": "Travel", "type": "expense", "icon": "plane" }`
- **Response:** `201 Created`

---

## 4. Budgets API
**Endpoint:** `/budgets`

### GET `/budgets`
Get all budgets for the user.
- **Response:** `200 OK`

### POST `/budgets`
Create a new budget.
- **Body:** `{ "category_id": "uuid", "amount": 500, "month": 8, "year": 2026 }`
- **Response:** `201 Created`

### PUT `/budgets/:id`
Update a budget.
- **Body:** Partial budget object.
- **Response:** `200 OK`

### DELETE `/budgets/:id`
Delete a budget.
- **Response:** `204 No Content`

---

## 5. Dashboard API
**Endpoint:** `/dashboard`

### GET `/dashboard`
Get aggregated data for the home dashboard.
- **Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "balance": 1500,
    "income": 2000,
    "expenses": 500,
    "budget": 1000,
    "budget_usage": 50,
    "recent_transactions": [...]
  }
}
```

---

## 6. Analytics API
**Endpoint:** `/analytics`

### GET `/analytics`
Get detailed spending analytics.
- **Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "category_spending": [{ "name": "Food", "amount": 200 }],
    "income_vs_expense": { "income": 2000, "expenses": 500 },
    "savings": 1500
  }
}
```

---

## 7. Receipts API
**Endpoint:** `/receipts`

### POST `/receipts`
Upload a receipt (Stub).
- **Body:** `{ "image_url": "url", "merchant": "store", "extracted_amount": 10.00 }`
- **Response:** `201 Created`
