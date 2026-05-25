# NovaBet Casino Platform

A world-class online casino platform comparable to Roobet/Stake, featuring proprietary in-house games, wallet ecosystem, VIP system, live chat, and a full admin dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/casino run dev` — run the casino frontend (port 22412)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter routing, TanStack Query, Tailwind CSS, Shadcn UI, Recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all contracts)
- `lib/db/src/schema/` — Drizzle table definitions (users, games, transactions, bonuses, chat)
- `artifacts/api-server/src/routes/` — Express route handlers (auth, games, wallet, bonuses, vip, leaderboard, chat, players, admin)
- `artifacts/casino/src/` — React frontend (pages, components, auth context)

## Architecture decisions

- Simple token-based auth (base64 encoded user ID + timestamp) stored in localStorage — suitable for demo, swap for JWT in production
- Passwords hashed with SHA256 + static salt — swap for Argon2 in production
- Wallet balances stored as `text` to avoid floating-point precision issues
- Admin endpoints protected by role check middleware
- Revenue chart uses mock data for demo; real data requires time-series aggregation

## Product

- **Game Lobby** (`/`): Category browsing, game grid, live wins ticker, featured banner, persistent chat sidebar
- **Game Detail** (`/games/:id`): Game info, launch button, big wins for that game
- **Wallet** (`/wallet`): Balance cards (main/bonus/cashback), deposit/withdraw forms, transaction history
- **Bonuses** (`/bonuses`): Available bonus cards + active bonuses with wagering progress
- **VIP** (`/vip`): Tier progression, perks comparison, current status
- **Leaderboard** (`/leaderboard`): Ranked players with period filter
- **Profile** (`/profile`): Player stats, username/avatar editor
- **Admin Dashboard** (`/admin`): KPI stats, revenue chart, quick actions
- **Admin Users** (`/admin/users`): Searchable user table, status controls
- **Admin Transactions** (`/admin/transactions`): Filterable transaction review
- **Admin Game Stats** (`/admin/games`): RTP tracking, wagered vs paid out

## Seeded test accounts

All accounts use password: `123` (hashed as SHA256 of `123casino_salt`)
- `admin@novabet.com` — Admin/Super Admin access
- `cryptoking@example.com` — VIP Platinum player
- `luckystrike@example.com` — Gold player
- `highroller@example.com` — VIP Gold player

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after every change to `openapi.yaml`
- Always restart the API server after route changes (it needs a rebuild via esbuild)
- The casino frontend does NOT need a restart after code changes (Vite HMR handles it)
- DB password hashing is intentionally simplified for demo — use Argon2 before going to production

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
