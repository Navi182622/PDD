# API Documentation

## Base URL
`/api/v1`

## Endpoints (Draft)

### Authentication
- Handled primarily by Supabase client libraries, but backend will verify tokens.

### Transactions
- `GET /transactions` - List user transactions
- `POST /transactions` - Create a new transaction
- `GET /transactions/:id` - Get transaction details
- `PUT /transactions/:id` - Update a transaction
- `DELETE /transactions/:id` - Delete a transaction

### Analytics
- `GET /analytics/summary` - Get high-level summary for charts
- `GET /analytics/insights` - Get AI-generated insights

*(Full API specification to be documented as development progresses)*
