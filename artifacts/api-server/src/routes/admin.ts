import { Router } from "express";
import { db, usersTable, transactionsTable, gamesTable, bonusesTable, playerBonusesTable, walletsTable, auditLogsTable, eventsTable, leaguesTable, sportsTable, betsTable, betLegsTable, selectionsTable, marketsTable } from "@workspace/db";
import { eq, desc, ilike, and, sql, or, gte, inArray } from "drizzle-orm";
import { UpdateAdminUserBody } from "@workspace/api-zod";
import { getUserFromRequest } from "./auth";

const router = Router();

async function requireAdmin(req: any, res: any): Promise<any | null> {
  const user = await getUserFromRequest(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return null; }
  if (!["admin", "super_admin"].includes(user.role)) { res.status(403).json({ error: "Forbidden" }); return null; }
  return user;
}

async function logAudit(actorId: number, action: string, entity: string, entityId?: string | number, details?: object, req?: any) {
  await db.insert(auditLogsTable).values({
    actorId,
    action,
    entity,
    entityId: entityId ? String(entityId) : undefined,
    details: details ? JSON.stringify(details) : undefined,
    ipAddress: req ? (req.headers["x-forwarded-for"] as string || req.socket.remoteAddress || undefined) : undefined,
  }).catch(() => {});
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
  const [{ pendingBets }] = await db.select({ pendingBets: sql<number>`count(*)::int` }).from(betsTable).where(eq(betsTable.status, "pending"));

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
    pendingBets: pendingBets ?? 0,
  });
});

router.get("/admin/revenue", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const { period = "30d" } = req.query as { period?: string };
  const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const rawData = await db.execute(sql`
    SELECT
      date_trunc('day', created_at)::date::text AS date,
      COALESCE(SUM(CASE WHEN type = 'wager' THEN cast(amount as decimal) ELSE 0 END), 0)::float AS ggr,
      COALESCE(SUM(CASE WHEN type = 'deposit' THEN cast(amount as decimal) ELSE 0 END), 0)::float AS deposits,
      COALESCE(SUM(CASE WHEN type = 'withdrawal' THEN cast(amount as decimal) ELSE 0 END), 0)::float AS withdrawals,
      COUNT(DISTINCT CASE WHEN type = 'deposit' THEN user_id END)::int AS new_players
    FROM transactions
    WHERE created_at >= ${startDate}
    GROUP BY 1
    ORDER BY 1
  `);

  const dataByDate = Object.fromEntries(rawData.rows.map((r: any) => [r.date, r]));
  const points = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    const row = dataByDate[dateStr] ?? {};
    points.push({
      date: dateStr,
      ggr: Number(row.ggr ?? 0),
      deposits: Number(row.deposits ?? 0),
      withdrawals: Number(row.withdrawals ?? 0),
      newPlayers: Number(row.new_players ?? 0),
    });
  }
  return res.json(points);
});

router.get("/admin/realtime", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const now = new Date();
  const tenMinAgo = new Date(now.getTime() - 10 * 60 * 1000);
  const oneMinAgo = new Date(now.getTime() - 60 * 1000);
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);

  const [[{ activeNow }], [{ betsPerMinute }], [{ betsToday }], [{ revenueLast1h }], [{ depositsLast24h }], [{ withdrawalsLast24h }], [{ newPlayersLast24h }]] = await Promise.all([
    db.select({ activeNow: sql<number>`count(distinct user_id)::int` }).from(transactionsTable).where(and(eq(transactionsTable.type, "wager"), gte(transactionsTable.createdAt, tenMinAgo))),
    db.select({ betsPerMinute: sql<number>`count(*)::int` }).from(transactionsTable).where(and(eq(transactionsTable.type, "wager"), gte(transactionsTable.createdAt, oneMinAgo))),
    db.select({ betsToday: sql<number>`count(*)::int` }).from(transactionsTable).where(and(eq(transactionsTable.type, "wager"), gte(transactionsTable.createdAt, todayStart))),
    db.select({ revenueLast1h: sql<number>`coalesce(sum(cast(amount as decimal)), 0)::float` }).from(transactionsTable).where(and(eq(transactionsTable.type, "wager"), gte(transactionsTable.createdAt, oneHourAgo))),
    db.select({ depositsLast24h: sql<number>`coalesce(sum(cast(amount as decimal)), 0)::float` }).from(transactionsTable).where(and(eq(transactionsTable.type, "deposit"), gte(transactionsTable.createdAt, twentyFourHoursAgo))),
    db.select({ withdrawalsLast24h: sql<number>`coalesce(sum(cast(amount as decimal)), 0)::float` }).from(transactionsTable).where(and(eq(transactionsTable.type, "withdrawal"), gte(transactionsTable.createdAt, twentyFourHoursAgo))),
    db.select({ newPlayersLast24h: sql<number>`count(*)::int` }).from(usersTable).where(gte(usersTable.createdAt, twentyFourHoursAgo)),
  ]);

  // Most wagered game today — find a wager transaction from today and join to game
  let topGameTitle = "N/A";
  try {
    const topWager = await db
      .select({ title: gamesTable.title })
      .from(transactionsTable)
      .innerJoin(gamesTable, eq(gamesTable.id, transactionsTable.gameId))
      .where(and(
        eq(transactionsTable.type, "wager"),
        gte(transactionsTable.createdAt, todayStart),
        sql`${transactionsTable.gameId} IS NOT NULL`,
      ))
      .groupBy(gamesTable.id, gamesTable.title)
      .limit(1);
    if (topWager[0]) topGameTitle = topWager[0].title;
  } catch (_) { /* no wagers with game_id today */ }

  return res.json({
    activeNow: activeNow ?? 0,
    betsPerMinute: betsPerMinute ?? 0,
    betsToday: betsToday ?? 0,
    revenueLast1h: revenueLast1h ?? 0,
    depositsLast24h: depositsLast24h ?? 0,
    withdrawalsLast24h: withdrawalsLast24h ?? 0,
    newPlayersLast24h: newPlayersLast24h ?? 0,
    topGameToday: topGameTitle,
  });
});

router.get("/admin/revenue/hourly", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

  const rawData = await db.execute(sql`
    SELECT
      date_part('hour', created_at)::int AS hour_num,
      to_char(created_at, 'HH24:00') AS hour,
      COALESCE(SUM(CASE WHEN type = 'wager' THEN cast(amount as decimal) ELSE 0 END), 0)::float AS ggr,
      COALESCE(SUM(CASE WHEN type = 'deposit' THEN cast(amount as decimal) ELSE 0 END), 0)::float AS deposits,
      COUNT(CASE WHEN type = 'wager' THEN 1 END)::int AS bets
    FROM transactions
    WHERE created_at >= ${todayStart}
    GROUP BY 1, 2
    ORDER BY 1
  `);

  // Fill all 24 hours (0–23) with real data or zeros
  const dataByHour = Object.fromEntries((rawData.rows as any[]).map((r) => [r.hour_num, r]));
  const currentHour = new Date().getHours();
  const points = [];
  for (let h = 0; h <= currentHour; h++) {
    const row = dataByHour[h] ?? {};
    points.push({
      hour: `${String(h).padStart(2, "0")}:00`,
      ggr: Number(row.ggr ?? 0),
      deposits: Number(row.deposits ?? 0),
      bets: Number(row.bets ?? 0),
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

  const userIds = users.map((u) => u.id);
  const wallets = userIds.length ? await db.select().from(walletsTable).where(inArray(walletsTable.userId, userIds)) : [];
  const walletMap = Object.fromEntries(wallets.map((w) => [w.userId, parseFloat(w.mainBalance)]));

  return res.json({
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      status: u.status,
      balance: walletMap[u.id] ?? 0,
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
  const [target] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  if (!target) return res.status(404).json({ error: "User not found" });

  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, id)).limit(1);
  const recentTxs = await db.select().from(transactionsTable).where(eq(transactionsTable.userId, id)).orderBy(desc(transactionsTable.createdAt)).limit(10);

  return res.json({
    id: target.id,
    username: target.username,
    email: target.email,
    role: target.role,
    status: target.status,
    balance: wallet ? parseFloat(wallet.mainBalance) : 0,
    bonusBalance: wallet ? parseFloat(wallet.bonusBalance) : 0,
    totalDeposited: parseFloat(target.totalDeposited ?? "0"),
    totalWagered: parseFloat(target.totalWagered ?? "0"),
    totalWithdrawn: parseFloat(target.totalWithdrawn ?? "0"),
    vipTier: target.vipTier ?? "bronze",
    vipPoints: parseFloat(target.vipPoints ?? "0"),
    country: target.country,
    createdAt: target.createdAt,
    lastLogin: target.lastLogin,
    recentTransactions: recentTxs.map((t) => ({
      id: t.id, type: t.type, amount: parseFloat(t.amount), status: t.status, description: t.description, createdAt: t.createdAt,
    })),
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

  await logAudit(user.id, `update_user_${Object.keys(updates).join("_")}`, "user", id, updates, req);

  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, id)).limit(1);

  return res.json({
    id: updated.id,
    username: updated.username,
    email: updated.email,
    role: updated.role,
    status: updated.status,
    balance: wallet ? parseFloat(wallet.mainBalance) : 0,
    totalDeposited: parseFloat(updated.totalDeposited ?? "0"),
    totalWagered: parseFloat(updated.totalWagered ?? "0"),
    vipTier: updated.vipTier ?? "bronze",
    country: updated.country,
    createdAt: updated.createdAt,
    lastLogin: updated.lastLogin,
  });
});

router.post("/admin/users/:id/adjust-balance", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const id = Number(req.params.id);
  const { amount, reason } = req.body as { amount: number; reason: string };
  if (!amount || !reason) return res.status(400).json({ error: "amount and reason required" });

  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, id)).limit(1);
  if (!wallet) return res.status(404).json({ error: "Wallet not found" });

  const newBalance = parseFloat(wallet.mainBalance) + amount;
  if (newBalance < 0) return res.status(400).json({ error: "Balance cannot go negative" });

  await db.update(walletsTable).set({ mainBalance: String(newBalance) }).where(eq(walletsTable.userId, id));
  await db.insert(transactionsTable).values({ userId: id, type: amount > 0 ? "admin_credit" : "admin_debit", amount: String(Math.abs(amount)), currency: "USD", status: "completed", description: `Admin: ${reason}` });
  await logAudit(user.id, "adjust_balance", "user", id, { amount, reason }, req);

  return res.json({ success: true, newBalance });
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

router.post("/admin/transactions/:id/approve", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const id = Number(req.params.id);
  const [tx] = await db.select().from(transactionsTable).where(eq(transactionsTable.id, id)).limit(1);
  if (!tx) return res.status(404).json({ error: "Transaction not found" });
  if (tx.status !== "pending") return res.status(400).json({ error: "Transaction is not pending" });

  const [updated] = await db.update(transactionsTable).set({ status: "completed" }).where(eq(transactionsTable.id, id)).returning();
  await logAudit(user.id, "approve_withdrawal", "transaction", id, {}, req);

  return res.json({ success: true, transaction: { id: updated.id, status: updated.status } });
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

// Admin bonuses management
router.get("/admin/bonuses", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const bonuses = await db.select().from(bonusesTable).orderBy(desc(bonusesTable.createdAt));
  return res.json(bonuses.map((b) => ({
    id: b.id, name: b.name, description: b.description, type: b.type,
    value: b.value, minDeposit: b.minDeposit, wageringRequirement: b.wageringRequirement,
    isActive: b.isActive, expiresAt: b.expiresAt, createdAt: b.createdAt,
  })));
});

router.post("/admin/bonuses", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const { name, description, type, value, minDeposit = 0, wageringRequirement = 30, expiresAt } = req.body;
  if (!name || !type || !value) return res.status(400).json({ error: "name, type, value required" });

  const [bonus] = await db.insert(bonusesTable).values({
    name, description, type, value, minDeposit, wageringRequirement,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined,
  }).returning();

  await logAudit(user.id, "create_bonus", "bonus", bonus.id, { name, type, value }, req);
  return res.json({ id: bonus.id, name: bonus.name, type: bonus.type, value: bonus.value, isActive: bonus.isActive });
});

router.patch("/admin/bonuses/:id", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const id = Number(req.params.id);
  const updates: any = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.value !== undefined) updates.value = req.body.value;
  if (req.body.isActive !== undefined) updates.isActive = req.body.isActive;
  if (req.body.wageringRequirement !== undefined) updates.wageringRequirement = req.body.wageringRequirement;

  const [updated] = await db.update(bonusesTable).set(updates).where(eq(bonusesTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Bonus not found" });
  await logAudit(user.id, "update_bonus", "bonus", id, updates, req);
  return res.json({ success: true, bonus: { id: updated.id, name: updated.name, isActive: updated.isActive } });
});

// Admin sportsbook management
router.get("/admin/sportsbook/events", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const { status, limit = "30", offset = "0" } = req.query as Record<string, string>;
  const conditions: any[] = [];
  if (status) conditions.push(eq(eventsTable.status, status as any));

  const events = await db
    .select({ event: eventsTable, league: leaguesTable, sport: sportsTable })
    .from(eventsTable)
    .innerJoin(leaguesTable, eq(eventsTable.leagueId, leaguesTable.id))
    .innerJoin(sportsTable, eq(leaguesTable.sportId, sportsTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(eventsTable.startTime))
    .limit(Number(limit))
    .offset(Number(offset));

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(eventsTable).where(conditions.length ? and(...conditions) : undefined);

  return res.json({
    events: events.map(({ event, league, sport }) => ({
      id: event.id, homeTeam: event.homeTeam, awayTeam: event.awayTeam,
      homeScore: event.homeScore, awayScore: event.awayScore, status: event.status,
      startTime: event.startTime, minute: event.minute,
      leagueName: league.name, sport: sport.name, sportIcon: sport.icon,
    })),
    total: total ?? 0,
  });
});

router.delete("/admin/sportsbook/events/:id", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;
  const id = Number(req.params.id);
  await db.delete(selectionsTable).where(inArray(selectionsTable.marketId,
    (await db.select({ id: marketsTable.id }).from(marketsTable).where(eq(marketsTable.eventId, id))).map(m => m.id)
  ));
  await db.delete(marketsTable).where(eq(marketsTable.eventId, id));
  await db.delete(eventsTable).where(eq(eventsTable.id, id));
  await logAudit(user.id, "delete_event", "event", id, {}, req);
  return res.json({ success: true });
});

router.post("/admin/sportsbook/events", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const { leagueId, homeTeam, awayTeam, startTime, status, selections } = req.body as {
    leagueId: number; homeTeam: string; awayTeam: string;
    startTime: string; status?: string;
    selections: Array<{ name: string; odds: number }>;
  };

  if (!leagueId || !homeTeam || !awayTeam || !startTime) {
    return res.status(400).json({ error: "leagueId, homeTeam, awayTeam, startTime required" });
  }

  const [event] = await db.insert(eventsTable).values({
    leagueId, homeTeam, awayTeam,
    startTime: new Date(startTime),
    status: (status ?? "upcoming") as any,
  }).returning();

  const marketName = selections?.length === 2 ? "Match Winner" : "Match Result";
  const marketType = selections?.length === 2 ? "1x2" : "1x2";

  const [market] = await db.insert(marketsTable).values({ eventId: event.id, name: marketName, type: marketType }).returning();

  if (selections?.length) {
    for (const sel of selections) {
      await db.insert(selectionsTable).values({ marketId: market.id, name: sel.name, odds: String(sel.odds) });
    }
  }

  await logAudit(user.id, "create_event", "event", event.id, { homeTeam, awayTeam }, req);
  return res.json({ success: true, event });
});

router.post("/admin/sportsbook/events/:id/settle", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const id = Number(req.params.id);
  const { homeScore, awayScore, winningSide } = req.body as { homeScore: number; awayScore: number; winningSide: "home" | "draw" | "away" };
  if (homeScore === undefined || awayScore === undefined || !winningSide) return res.status(400).json({ error: "homeScore, awayScore, winningSide required" });

  const [event] = await db.select().from(eventsTable).where(eq(eventsTable.id, id)).limit(1);
  if (!event) return res.status(404).json({ error: "Event not found" });
  if (event.status === "finished") return res.status(400).json({ error: "Event already settled" });

  await db.update(eventsTable).set({ status: "finished", homeScore, awayScore }).where(eq(eventsTable.id, id));

  const markets = await db.select().from(marketsTable).where(eq(marketsTable.eventId, id));
  const marketIds = markets.map((m) => m.id);

  if (marketIds.length) {
    const sels = await db.select().from(selectionsTable).where(inArray(selectionsTable.marketId, marketIds));
    for (const sel of sels) {
      const market = markets.find((m) => m.id === sel.marketId);
      if (!market) continue;
      let result = "lost";
      if (market.type === "1x2") {
        if (winningSide === "home" && sel.name !== "Draw" && sels.filter(s => s.marketId === sel.marketId).indexOf(sel) === 0) result = "won";
        else if (winningSide === "draw" && sel.name === "Draw") result = "won";
        else if (winningSide === "away" && sels.filter(s => s.marketId === sel.marketId).indexOf(sel) === 2) result = "won";
      } else if (market.type === "over_under") {
        const totalGoals = homeScore + awayScore;
        if (sel.name.startsWith("Over") && totalGoals > 2.5) result = "won";
        else if (sel.name.startsWith("Under") && totalGoals <= 2.5) result = "won";
      } else if (market.type === "btts") {
        const bothScored = homeScore > 0 && awayScore > 0;
        if (sel.name === "Yes" && bothScored) result = "won";
        else if (sel.name === "No" && !bothScored) result = "won";
      }
      await db.update(selectionsTable).set({ result }).where(eq(selectionsTable.id, sel.id));
    }

    const winningSelIds = new Set(
      (await db.select().from(selectionsTable).where(inArray(selectionsTable.marketId, marketIds)))
        .filter((s) => s.result === "won").map((s) => s.id)
    );

    const pendingBets = await db.select().from(betsTable).where(eq(betsTable.status, "pending"));
    for (const bet of pendingBets) {
      const legs = await db.select().from(betLegsTable).where(eq(betLegsTable.betId, bet.id));
      const relevantLegs = legs.filter((l) => marketIds.includes(
        sels.find((s) => s.id === l.selectionId)?.marketId ?? -1
      ));
      if (!relevantLegs.length) continue;

      let betWon = true;
      for (const leg of relevantLegs) {
        const legResult = winningSelIds.has(leg.selectionId) ? "won" : "lost";
        await db.update(betLegsTable).set({ status: legResult }).where(eq(betLegsTable.id, leg.id));
        if (legResult === "lost") betWon = false;
      }

      const allLegs = await db.select().from(betLegsTable).where(eq(betLegsTable.betId, bet.id));
      const allSettled = allLegs.every((l) => l.status !== "pending");
      if (allSettled) {
        const betStatus = allLegs.every((l) => l.status === "won") ? "won" : "lost";
        const actualWin = betStatus === "won" ? parseFloat(bet.potentialWin) : 0;
        await db.update(betsTable).set({ status: betStatus, actualWin: String(actualWin), settledAt: new Date() }).where(eq(betsTable.id, bet.id));
        if (betStatus === "won") {
          const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, bet.userId)).limit(1);
          if (wallet) {
            await db.update(walletsTable).set({ mainBalance: String(parseFloat(wallet.mainBalance) + actualWin) }).where(eq(walletsTable.userId, bet.userId));
            await db.insert(transactionsTable).values({ userId: bet.userId, type: "win", amount: String(actualWin), currency: "USD", status: "completed", description: `Sports bet win #${bet.id}` });
          }
        }
      }
    }
  }

  await logAudit(user.id, "settle_event", "event", id, { homeScore, awayScore, winningSide }, req);
  return res.json({ success: true, message: `Event settled: ${homeScore}-${awayScore} (${winningSide})` });
});

router.patch("/admin/sportsbook/events/:id", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const id = Number(req.params.id);
  const { homeScore, awayScore, status, minute } = req.body;
  const updates: any = {};
  if (homeScore !== undefined) updates.homeScore = homeScore;
  if (awayScore !== undefined) updates.awayScore = awayScore;
  if (status !== undefined) updates.status = status;
  if (minute !== undefined) updates.minute = minute;

  const [updated] = await db.update(eventsTable).set(updates).where(eq(eventsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Event not found" });
  await logAudit(user.id, "update_event", "event", id, updates, req);
  return res.json({ success: true });
});

// Audit log
router.get("/admin/audit-log", async (req, res) => {
  const user = await requireAdmin(req, res);
  if (!user) return;

  const { limit = "50", offset = "0" } = req.query as Record<string, string>;

  const logs = await db
    .select({ log: auditLogsTable, actor: usersTable })
    .from(auditLogsTable)
    .leftJoin(usersTable, eq(auditLogsTable.actorId, usersTable.id))
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(Number(limit))
    .offset(Number(offset));

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(auditLogsTable);

  return res.json({
    logs: logs.map(({ log, actor }) => ({
      id: log.id, action: log.action, entity: log.entity, entityId: log.entityId,
      details: log.details ? JSON.parse(log.details) : null,
      actorUsername: actor?.username ?? "system",
      ipAddress: log.ipAddress, createdAt: log.createdAt,
    })),
    total: total ?? 0,
  });
});

export default router;
