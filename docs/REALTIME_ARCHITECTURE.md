# Realtime Synchronization Architecture

## 1. Overview
This document specifies the Realtime synchronization architecture for **Smart AI Expense Tracker**. The architecture combines Supabase Realtime WebSocket subscriptions with state refetching to provide responsive updates across Web and Mobile clients.

---

## 2. Realtime Subscription Pipeline

```
[ Supabase PostgreSQL Database ]
              │ (CDC / Postgres Changes)
              ▼
    [ Supabase Realtime Engine ]
              │ (WebSocket Channel)
              ▼
   [ useRealtime Hook / Client ]
              │ (postgres_changes Event)
              ▼
 [ React Component State Reload ]
```

---

## 3. Subscription Specifications

| Entity Table | Filter | Events Listened | Triggered Action |
|---|---|---|---|
| `transactions` | `user_id=eq.${userId}` | `INSERT`, `UPDATE`, `DELETE` | Refetches transaction list, updates dashboard balance and monthly spend |
| `notifications` | `user_id=eq.${userId}` | `INSERT`, `UPDATE` | Updates unread notification badge, appends new alert to feed |
| `goals` | `user_id=eq.${userId}` | `INSERT`, `UPDATE`, `DELETE` | Re-renders savings progress bars and required monthly contribution |
| `budgets` | `user_id=eq.${userId}` | `INSERT`, `UPDATE`, `DELETE` | Recalculates category spending limits and remaining budget |
| `subscriptions` | `user_id=eq.${userId}` | `INSERT`, `UPDATE`, `DELETE` | Updates total recurring commitment and upcoming renewal alerts |

---

## 4. Lifecycle Management & Memory Leak Prevention

1. **Explicit Unsubscribe**: Calling `supabase.removeChannel(channel)` on component unmount guarantees no lingering listeners exist.
2. **Callback Stability**: Utilizing React `useRef` for callbacks prevents unnecessary re-subscribes during render cycles.
3. **User-Scoped Filter**: Subscribing only to `user_id=eq.${userId}` ensures clients receive changes belonging exclusively to the authenticated user.
