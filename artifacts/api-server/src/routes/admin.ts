import { Router } from "express";
import { db, usersTable, transactionsTable, gamesTable, bonusesTable, playerBonusesTable } from "@workspace/db";
import { eq, desc, ilike, and, sql, or } from "drizzle-orm";
import { UpdateAdminUserBody } from "@workspace/api-zod";
import { getUserFromRequest } from "./auth";

const router = Router();

async function requireAdmin(req: any, res: any): Promise<any | null> {
  const user = await getUserFromRequest(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return null; }
  if (!["admin", "super_admin"].includes(user.role)) { res.status(403).json({ error: "Forbidden" }); return null; }
  return user;
}

router.get("/admin/stats", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const [{ totalPlayers }] = await db.select({ totalPlayers: sql<number>`count(*)::int` }).from(usersTable);
  const [{ activePlayers }] = await db.select({ activePlayers: sql<number>`count(*)::int` }).from(usersTable).where(eq(usersTable.status, "active"));
  const [{ totalDeposits }] = await db.select({ totalDeposits: sql<number>`coalesce(sum(cast(amount as decimal)), 0)::float` }).from(transactionsTable).where(eq(transactionsTable.type, "deposit"));
  const [{ totalWithdrawals }] = await db.select({ totalWithdrawals: sql<number>`coalesce(sum(cast(amount as decimal)), 0)::float` }).from(transactionsTable).where(eq(transactionsTable.type, "withdrawal"));
  const [{ totalWagers }] = await db.select({ totalWagers: sql<number>`coalesce(sum(cast(amount as decimal)), 0)::float` }).from(transactionsTable).where(eq(transactionsTable.type, "wager"));
  const [{ pendingWithdrawals }] = await db.select({ pendingWithdrawals: sql<number>`count(*)::int` }).from(transactionsTable).where(and(eq(transactionsTable.type, "withdrawal"), eq(transactionsTable.status, "pending")));
  const [{ activeBonuses }] = await db.select({ activeBonuses: sql<number>`count(*)::int` }).from(playerBonusesTable).where(eq(playerBonusesTable.status, "active"));

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [{ newPlayersToday }] = await db.select({ newPlayersToday: sql<number>`count(*)::int` }).from(usersTable).where(sql`created_at >= ${today}`);
  const [{ ggrToday }] = await db.select({ ggrToday: sql<number>`coalesce(sum(cast(amount as decimal)), 0)::float` }).from(transactionsTable).where(and(eq(transactionsTable.type, "wager"), sql`created_at >= ${today}`));

  const totalRevenue = (totalDeposits ?? 0) - (totalWithdrawals ?? 0);

  return res.json({
    totalPlayers: totalPlayers ?? 0,
    activePlayers: activePlayers ?? 0,
    totalRevenue,
    totalDeposits: totalDeposits ?? 0,
    totalWithdrawals: totalWithdrawals ?? 0,
    totalWagers: totalWagers ?? 0,
    ggrToday: ggrToday ?? 0,
    pendingWithdrawals: pendingWithdrawals ?? 0,
    activeBonuses: activeBonuses ?? 0,
    newPlayersToday: newPlayersToday ?? 0,
  });
});

router.get("/admin/revenue", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const { period = "30d" } = req.query as { period?: string };
  const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;

  const points = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    points.push({
      date: dateStr,
      ggr: Math.floor(Math.random() * 5000) + 1000,
      deposits: Math.floor(Math.random() * 15000) + 5000,
      withdrawals: Math.floor(Math.random() * 8000) + 2000,
      newPlayers: Math.floor(Math.random() * 50) + 5,
    });
  }
  return res.json(points);
});

router.get("/admin/users", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const { search, status, limit = "20", offset = "0" } = req.query as Record<string, string>;
  const conditions: any[] = [];
  if (status) conditions.push(eq(usersTable.status, status));
  if (search) conditions.push(or(ilike(usersTable.username, `%${search}%`), ilike(usersTable.email, `%${search}%`)));

  const whereClause = conditions.length > 1 ? and(...conditions) : conditions[0];
  const users = await db.select().from(usersTable).where(whereClause).orderBy(desc(usersTable.createdAt)).limit(Number(limit)).offset(Number(offset));
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(usersTable).where(whereClause);

  return res.json({
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      status: u.status,
      balance: 0,
      totalDeposited: parseFloat(u.totalDeposited ?? "0"),
      totalWagered: parseFloat(u.totalWagered ?? "0"),
      vipTier: u.vipTier ?? "bronze",
      country: u.country,
      createdAt: u.createdAt,
      lastLogin: u.lastLogin,
    })),
    total: total ?? 0,
  });
});

router.get("/admin/users/:id", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const id = Number(req.params.id);
  const users = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  const target = users[0];
  if (!target) return res.status(404).json({ error: "User not found" });

  return res.json({
    id: target.id,
    username: target.username,
    email: target.email,
    role: target.role,
    status: target.status,
    balance: 0,
    totalDeposited: parseFloat(target.totalDeposited ?? "0"),
    totalWagered: parseFloat(target.totalWagered ?? "0"),
    vipTier: target.vipTier ?? "bronze",
    country: target.country,
    createdAt: target.createdAt,
    lastLogin: target.lastLogin,
  });
});

router.patch("/admin/users/:id", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const id = Number(req.params.id);
  const body = UpdateAdminUserBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid input" });

  const updates: any = {};
  if (body.data.status) updates.status = body.data.status;
  if (body.data.role) updates.role = body.data.role;

  const [updated] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "User not found" });

  return res.json({
    id: updated.id,
    username: updated.username,
    email: updated.email,
    role: updated.role,
    status: updated.status,
    balance: 0,
    totalDeposited: parseFloat(updated.totalDeposited ?? "0"),
    totalWagered: parseFloat(updated.totalWagered ?? "0"),
    vipTier: updated.vipTier ?? "bronze",
    country: updated.country,
    createdAt: updated.createdAt,
    lastLogin: updated.lastLogin,
  });
});

router.get("/admin/transactions", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const { type, status, limit = "20", offset = "0" } = req.query as Record<string, string>;
  const conditions: any[] = [];
  if (type) conditions.push(eq(transactionsTable.type, type));
  if (status) conditions.push(eq(transactionsTable.status, status));

  const whereClause = conditions.length > 1 ? and(...conditions) : conditions[0];

  const txs = await db
    .select({ t: transactionsTable, u: usersTable })
    .from(transactionsTable)
    .innerJoin(usersTable, eq(transactionsTable.userId, usersTable.id))
    .where(whereClause)
    .orderBy(desc(transactionsTable.createdAt))
    .limit(Number(limit))
    .offset(Number(offset));

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(transactionsTable).where(whereClause);

  return res.json({
    transactions: txs.map(({ t, u }) => ({
      id: t.id,
      playerId: t.userId,
      username: u.username,
      type: t.type,
      amount: parseFloat(t.amount),
      currency: t.currency,
      status: t.status,
      description: t.description,
      createdAt: t.createdAt,
    })),
    total: total ?? 0,
  });
});

router.get("/admin/games/stats", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const games = await db.select().from(gamesTable).limit(20);
  return res.json(games.map((g) => ({
    gameId: g.id,
    gameName: g.name,
    category: g.category,
    totalWagered: parseFloat(g.totalWagered ?? "0"),
    totalPaidOut: parseFloat(g.totalPaidOut ?? "0"),
    ggr: parseFloat(g.totalWagered ?? "0") - parseFloat(g.totalPaidOut ?? "0"),
    rtp: g.rtp,
    playCount: g.playCount,
  })));
});

export default router;
