---
name: API server zod imports
description: The API server cannot import zod directly — only inline validation or @workspace/api-zod schemas work
---

The `@workspace/api-server` package does NOT have `zod` as a direct dependency.

**Rule:** Never `import { z } from "zod"` or `import { z } from "zod/v4"` in API server route files. esbuild cannot resolve these.

**Why:** The package.json only lists `@workspace/api-zod` for schema validation, not the raw zod package. Adding zod directly is possible but not the established pattern.

**How to apply:**
- For body validation in route handlers, use inline JS type checks (typeof, nullish checks)
- Or import pre-built schemas from `@workspace/api-zod` (e.g. `import { DepositBody } from "@workspace/api-zod"`)
- Never use `z.object().safeParse()` inline in route files unless zod is added as a dep
