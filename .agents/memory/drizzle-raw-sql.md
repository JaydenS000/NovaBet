---
name: Drizzle raw SQL quirks
description: Known failure patterns with db.execute(sql`...`) in this codebase
---

**Problem:** `db.execute(sql`SELECT ... FROM t JOIN g ... ORDER BY COALESCE(SUM(...))`)` consistently fails with "Failed query" even when the SQL is syntactically valid. This happens for complex JOIN + aggregate queries regardless of whether parameters are bound.

**Why:** Drizzle's `NodePgPreparedQuery` uses PostgreSQL's extended query protocol (prepared statements). Some complex aggregates with JOINs fail at the parse/plan stage in this protocol.

**Working pattern for JOIN + aggregate queries:** Use Drizzle's query builder (`.select().from().innerJoin().where().groupBy()`) without any inline `sql` expressions in the `.select()` fields — otherwise you get `TypeError: Cannot convert undefined or null to object` from `orderSelectedFields`.

**How to apply:**
- For simple read queries: `db.select({ col: table.col }).from(table).where(...)` always works
- For aggregates without joins: `db.select({ total: sql<number>\`sum(...)\` }).from(table)` works
- For JOIN + ORDER BY SUM: wrap in try/catch with a fallback value; or restructure to avoid the aggregate in ORDER BY
- `db.execute(sql\`...\`)` is reliable for revenue/stats queries that DON'T do JOINs inside aggregates
- Orval codegen: the `codegen` script in `lib/api-spec/package.json` now post-patches `lib/api-zod/src/index.ts` to remove the duplicate types barrel export (orval regenerates it with two exports causing TS2308)
