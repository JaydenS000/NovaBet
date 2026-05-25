import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { desc, sql } from "drizzle-orm";

const router = Router();

router.get("/leaderboard", async (req, res) => {
  const { period = "weekly" } = req.query as { period?: string };

  const users = await db.select({
    id: usersTable.id,
    username: usersTable.username,
    totalWagered: usersTable.totalWagered,
    avatarUrl: usersTable.avatarUrl,
  })
    .from(usersTable)
    .orderBy(sql`cast(${usersTable.totalWagered} as decimal) desc`)
    .limit(50);

  const entries = users.map((u, idx) => ({
    rank: idx + 1,
    username: u.username,
    wagered: parseFloat(u.totalWagered),
    profit: parseFloat(u.totalWagered) * 0.02 * (Math.random() > 0.5 ? 1 : -1),
    avatarUrl: u.avatarUrl,
  }));

  return res.json(entries);
});

export default router;
