---
name: Chat tip/rain schema
description: DB schema and API endpoints for chat tipping and rain features
---

**DB:** `chat_messages` table has two added columns:
- `type TEXT NOT NULL DEFAULT 'chat'` — values: 'chat', 'tip', 'rain', 'system'
- `metadata TEXT NULL` — JSON string with tip/rain details

**API endpoints:**
- `POST /api/chat/tip` — body: `{ recipientUsername: string, amount: number }` — deducts from sender, credits recipient, creates system chat message
- `POST /api/chat/rain` — body: `{ totalAmount: number }` — splits equally among users active in last 5 min

**Wallet tx types added:** tip_sent, tip_received, rain_sent, rain_received — all handled in wallet.tsx TX_ICONS and TX_COLORS maps and CREDIT_TYPES set.

**Rain logic:** Active users = those who sent a chat message in the last 5 minutes. Sender must not be included in rain recipients.
