import { Router } from "express";
import { db, gamesTable } from "@workspace/db";
import { eq, ilike, and, desc, sql } from "drizzle-orm";

const router = Router();

router.get("/games", async (req, res) => {
  const { category, search, featured, limit = "20", offset = "0" } = req.query as Record<string, string>;
  const conditions: any[] = [];
  conditions.push(eq(gamesTable.isActive, true));
  if (category) conditions.push(eq(gamesTable.category, category));
  if (search) conditions.push(ilike(gamesTable.name, `%${search}%`));
  if (featured === "true") conditions.push(eq(gamesTable.isFeatured, true));

  const whereClause = conditions.length > 1 ? and(...conditions) : conditions[0];
  const games = await db.select().from(gamesTable).where(whereClause).orderBy(desc(gamesTable.playCount)).limit(Number(limit)).offset(Number(offset));
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(gamesTable).where(whereClause);
  return res.json({ games, total: count });
});

router.get("/games/featured", async (req, res) => {
  const games = await db.select().from(gamesTable)
    .where(and(eq(gamesTable.isActive, true), eq(gamesTable.isFeatured, true)))
    .orderBy(desc(gamesTable.playCount))
    .limit(12);
  return res.json(games);
});

router.get("/games/categories", async (req, res) => {
  const categoryIcons: Record<string, string> = {
    slots: "Slot",
    crash: "TrendingUp",
    mines: "Bomb",
    dice: "Dice5",
    roulette: "CircleDot",
    blackjack: "Club",
    towers: "Triangle",
    coinflip: "Coins",
    live: "Video",
    sports: "Trophy",
  };

  const rows = await db.select({
    category: gamesTable.category,
    count: sql<number>`count(*)::int`,
  }).from(gamesTable).where(eq(gamesTable.isActive, true)).groupBy(gamesTable.category);

  const categories = rows.map((r) => ({
    name: r.category.charAt(0).toUpperCase() + r.category.slice(1),
    slug: r.category,
    count: r.count,
    iconName: categoryIcons[r.category] ?? "Gamepad2",
  }));

  return res.json(categories);
});

router.get("/games/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid game ID" });
  const games = await db.select().from(gamesTable).where(eq(gamesTable.id, id)).limit(1);
  if (!games[0]) return res.status(404).json({ error: "Game not found" });
  return res.json(games[0]);
});

router.post("/games/:id/launch", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid game ID" });
  const games = await db.select().from(gamesTable).where(eq(gamesTable.id, id)).limit(1);
  if (!games[0]) return res.status(404).json({ error: "Game not found" });

  return res.json({
    sessionId: `session_${Date.now()}_${id}`,
    gameId: id,
    launchUrl: `/games/${games[0].slug}/play`,
  });
});

export default router;
