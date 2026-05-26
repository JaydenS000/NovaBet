import { Router } from "express";
import { db, sportsTable, leaguesTable, eventsTable, marketsTable, selectionsTable, betsTable, betLegsTable, walletsTable, transactionsTable, playerBonusesTable } from "@workspace/db";
import { eq, and, desc, sql, inArray } from "drizzle-orm";
import { getUserFromRequest } from "./auth";
import { trackMissionProgress } from "./missions-tracker";

const router = Router();

router.get("/sports", async (_req, res) => {
  const sports = await db.select().from(sportsTable).where(eq(sportsTable.isActive, true)).orderBy(sportsTable.sortOrder);

  const counts = await db
    .select({ sportId: leaguesTable.sportId, count: sql<number>`count(distinct ${eventsTable.id})::int` })
    .from(eventsTable)
    .innerJoin(leaguesTable, eq(eventsTable.leagueId, leaguesTable.id))
    .groupBy(leaguesTable.sportId);

  const countMap = Object.fromEntries(counts.map((c) => [c.sportId, c.count]));

  return res.json(
    sports.map((s) => ({ id: s.id, name: s.name, slug: s.slug, icon: s.icon, eventCount: countMap[s.id] ?? 0 }))
  );
});

router.get("/sports/events", async (req, res) => {
  const { sport, status, limit = "20", offset = "0" } = req.query as Record<string, string>;

  let query = db
    .select({
      event: eventsTable,
      league: leaguesTable,
      sport: sportsTable,
    })
    .from(eventsTable)
    .innerJoin(leaguesTable, eq(eventsTable.leagueId, leaguesTable.id))
    .innerJoin(sportsTable, eq(leaguesTable.sportId, sportsTable.id))
    .$dynamic();

  const conditions = [];
  if (sport) conditions.push(eq(sportsTable.slug, sport));
  if (status) conditions.push(eq(eventsTable.status, status as any));
  if (conditions.length) query = query.where(and(...conditions)) as any;

  const events = await query.orderBy(eventsTable.startTime).limit(Number(limit)).offset(Number(offset));

  const eventIds = events.map((e) => e.event.id);

  let mainMarkets: Array<{ market: any; selections: any[] }> = [];
  if (eventIds.length) {
    const markets = await db.select().from(marketsTable)
      .where(and(inArray(marketsTable.eventId, eventIds), eq(marketsTable.type, "1x2")));
    const marketIds = markets.map((m) => m.id);
    const selections = marketIds.length
      ? await db.select().from(selectionsTable).where(inArray(selectionsTable.marketId, marketIds))
      : [];
    mainMarkets = markets.map((m) => ({
      market: m,
      selections: selections.filter((s) => s.marketId === m.id),
    }));
  }

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(eventsTable)
    .innerJoin(leaguesTable, eq(eventsTable.leagueId, leaguesTable.id))
    .innerJoin(sportsTable, eq(leaguesTable.sportId, sportsTable.id));

  const formatted = events.map(({ event, league, sport: sp }) => {
    const mm = mainMarkets.find((m) => m.market.eventId === event.id);
    return {
      id: event.id,
      leagueId: event.leagueId,
      leagueName: league.name,
      sport: sp.name,
      sportIcon: sp.icon,
      homeTeam: event.homeTeam,
      awayTeam: event.awayTeam,
      homeScore: event.homeScore,
      awayScore: event.awayScore,
      status: event.status,
      startTime: event.startTime,
      minute: event.minute,
      mainMarket: mm
        ? {
            id: mm.market.id,
            eventId: mm.market.eventId,
            name: mm.market.name,
            type: mm.market.type,
            isOpen: mm.market.isOpen,
            selections: mm.selections.map((s) => ({
              id: s.id,
              marketId: s.marketId,
              name: s.name,
              odds: parseFloat(s.odds),
              isActive: s.isActive,
              result: s.result,
            })),
          }
        : undefined,
    };
  });

  return res.json({ events: formatted, total: total ?? 0 });
});

router.get("/sports/events/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid event ID" });

  const [row] = await db
    .select({ event: eventsTable, league: leaguesTable, sport: sportsTable })
    .from(eventsTable)
    .innerJoin(leaguesTable, eq(eventsTable.leagueId, leaguesTable.id))
    .innerJoin(sportsTable, eq(leaguesTable.sportId, sportsTable.id))
    .where(eq(eventsTable.id, id))
    .limit(1);

  if (!row) return res.status(404).json({ error: "Event not found" });

  const markets = await db.select().from(marketsTable).where(eq(marketsTable.eventId, id));
  const marketIds = markets.map((m) => m.id);
  const selections = marketIds.length
    ? await db.select().from(selectionsTable).where(inArray(selectionsTable.marketId, marketIds))
    : [];

  const marketsWithSelections = markets.map((m) => ({
    id: m.id,
    eventId: m.eventId,
    name: m.name,
    type: m.type,
    isOpen: m.isOpen,
    selections: selections
      .filter((s) => s.marketId === m.id)
      .map((s) => ({ id: s.id, marketId: s.marketId, name: s.name, odds: parseFloat(s.odds), isActive: s.isActive, result: s.result })),
  }));

  return res.json({
    id: row.event.id,
    leagueId: row.event.leagueId,
    leagueName: row.league.name,
    sport: row.sport.name,
    sportIcon: row.sport.icon,
    homeTeam: row.event.homeTeam,
    awayTeam: row.event.awayTeam,
    homeScore: row.event.homeScore,
    awayScore: row.event.awayScore,
    status: row.event.status,
    startTime: row.event.startTime,
    minute: row.event.minute,
    markets: marketsWithSelections,
  });
});

router.post("/bets", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { stake, legs } = req.body as { stake: number; legs: Array<{ selectionId: number; odds: number }> };
  if (!stake || !legs?.length) return res.status(400).json({ error: "stake and legs required" });
  if (stake < 0.5) return res.status(400).json({ error: "Minimum stake is $0.50" });

  const selectionIds = legs.map((l) => l.selectionId);
  const selections = await db.select().from(selectionsTable).where(inArray(selectionsTable.id, selectionIds));
  if (selections.length !== selectionIds.length) return res.status(400).json({ error: "One or more selections not found" });

  const totalOdds = legs.reduce((acc, l) => acc * l.odds, 1);
  const potentialWin = stake * totalOdds;

  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id)).limit(1);
  if (!wallet) return res.status(400).json({ error: "No wallet found" });

  const mainBalance = parseFloat(wallet.mainBalance);
  if (mainBalance < stake) return res.status(400).json({ error: "Insufficient balance" });

  // Deduct stake from main balance
  await db.update(walletsTable)
    .set({ mainBalance: String(mainBalance - stake) })
    .where(eq(walletsTable.userId, user.id));

  // Record wager transaction
  await db.insert(transactionsTable).values({
    userId: user.id,
    type: "wager",
    amount: String(stake),
    currency: "USD",
    status: "completed",
    description: `Sports bet - ${legs.length === 1 ? "Single" : "Accumulator"} @ ${totalOdds.toFixed(2)}`,
  });

  // Update wagering progress for active bonuses
  const activeBonus = await db.select().from(playerBonusesTable)
    .where(and(eq(playerBonusesTable.userId, user.id), eq(playerBonusesTable.status, "active")))
    .limit(1);

  if (activeBonus.length > 0) {
    const pb = activeBonus[0];
    const newWagered = parseFloat(pb.wageredAmount) + stake;
    const wageringRequired = parseFloat(pb.wageringRequired);
    if (newWagered >= wageringRequired) {
      // Bonus completed — unlock funds
      await db.update(playerBonusesTable)
        .set({ wageredAmount: String(newWagered), status: "completed" })
        .where(eq(playerBonusesTable.id, pb.id));
    } else {
      await db.update(playerBonusesTable)
        .set({ wageredAmount: String(newWagered) })
        .where(eq(playerBonusesTable.id, pb.id));
    }
  }

  const [bet] = await db.insert(betsTable).values({
    userId: user.id,
    type: legs.length === 1 ? "single" : "accumulator",
    status: "pending",
    stake: String(stake),
    totalOdds: String(totalOdds.toFixed(4)),
    potentialWin: String(potentialWin.toFixed(2)),
  }).returning();

  trackMissionProgress(user.id, "place_bet", 1).catch(() => {});
  trackMissionProgress(user.id, "wager_total", Math.floor(stake)).catch(() => {});

  // Fetch market/event info for each leg
  const marketData = await db
    .select({ selection: selectionsTable, market: marketsTable, event: eventsTable })
    .from(selectionsTable)
    .innerJoin(marketsTable, eq(selectionsTable.marketId, marketsTable.id))
    .innerJoin(eventsTable, eq(marketsTable.eventId, eventsTable.id))
    .where(inArray(selectionsTable.id, selectionIds));

  await db.insert(betLegsTable).values(
    legs.map((l) => ({ betId: bet.id, selectionId: l.selectionId, odds: String(l.odds), status: "pending" as const }))
  );

  return res.json({
    id: bet.id,
    type: bet.type,
    status: bet.status,
    stake: parseFloat(bet.stake),
    totalOdds: parseFloat(bet.totalOdds),
    potentialWin: parseFloat(bet.potentialWin),
    actualWin: null,
    createdAt: bet.createdAt,
    settledAt: null,
    legs: legs.map((l) => {
      const sel = selections.find((s) => s.id === l.selectionId)!;
      const md = marketData.find((m) => m.selection.id === l.selectionId);
      return {
        id: l.selectionId,
        selectionId: l.selectionId,
        selectionName: sel.name,
        marketName: md?.market.name ?? "Market",
        eventName: md ? `${md.event.homeTeam} vs ${md.event.awayTeam}` : "Event",
        odds: l.odds,
        status: "pending",
      };
    }),
  });
});

router.get("/bets", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { status, limit = "20", offset = "0" } = req.query as Record<string, string>;

  const conditions = [eq(betsTable.userId, user.id)];
  if (status) conditions.push(eq(betsTable.status, status as any));

  const bets = await db.select().from(betsTable)
    .where(and(...conditions))
    .orderBy(desc(betsTable.createdAt))
    .limit(Number(limit))
    .offset(Number(offset));

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(betsTable).where(and(...conditions));

  const betIds = bets.map((b) => b.id);
  const legs = betIds.length
    ? await db.select().from(betLegsTable).where(inArray(betLegsTable.betId, betIds))
    : [];

  const selIds = [...new Set(legs.map((l) => l.selectionId))];

  let marketData: Array<{ selection: any; market: any; event: any }> = [];
  if (selIds.length) {
    marketData = await db
      .select({ selection: selectionsTable, market: marketsTable, event: eventsTable })
      .from(selectionsTable)
      .innerJoin(marketsTable, eq(selectionsTable.marketId, marketsTable.id))
      .innerJoin(eventsTable, eq(marketsTable.eventId, eventsTable.id))
      .where(inArray(selectionsTable.id, selIds));
  }

  const formatted = bets.map((b) => {
    const betLegs = legs.filter((l) => l.betId === b.id);
    return {
      id: b.id,
      type: b.type,
      status: b.status,
      stake: parseFloat(b.stake),
      totalOdds: parseFloat(b.totalOdds),
      potentialWin: parseFloat(b.potentialWin),
      actualWin: b.actualWin ? parseFloat(b.actualWin) : null,
      createdAt: b.createdAt,
      settledAt: b.settledAt,
      legs: betLegs.map((l) => {
        const md = marketData.find((m) => m.selection.id === l.selectionId);
        return {
          id: l.id,
          selectionId: l.selectionId,
          selectionName: md?.selection.name ?? "Unknown",
          marketName: md?.market.name ?? "Market",
          eventName: md ? `${md.event.homeTeam} vs ${md.event.awayTeam}` : "Event",
          odds: parseFloat(l.odds),
          status: l.status,
        };
      }),
    };
  });

  return res.json({ bets: formatted, total: total ?? 0 });
});

router.get("/bets/:id", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const id = parseInt(req.params.id, 10);
  const [bet] = await db.select().from(betsTable).where(and(eq(betsTable.id, id), eq(betsTable.userId, user.id))).limit(1);
  if (!bet) return res.status(404).json({ error: "Bet not found" });

  const legs = await db.select().from(betLegsTable).where(eq(betLegsTable.betId, bet.id));
  const selIds = legs.map((l) => l.selectionId);

  let marketData: Array<{ selection: any; market: any; event: any }> = [];
  if (selIds.length) {
    marketData = await db
      .select({ selection: selectionsTable, market: marketsTable, event: eventsTable })
      .from(selectionsTable)
      .innerJoin(marketsTable, eq(selectionsTable.marketId, marketsTable.id))
      .innerJoin(eventsTable, eq(marketsTable.eventId, eventsTable.id))
      .where(inArray(selectionsTable.id, selIds));
  }

  return res.json({
    id: bet.id,
    type: bet.type,
    status: bet.status,
    stake: parseFloat(bet.stake),
    totalOdds: parseFloat(bet.totalOdds),
    potentialWin: parseFloat(bet.potentialWin),
    actualWin: bet.actualWin ? parseFloat(bet.actualWin) : null,
    createdAt: bet.createdAt,
    settledAt: bet.settledAt,
    legs: legs.map((l) => {
      const md = marketData.find((m) => m.selection.id === l.selectionId);
      return {
        id: l.id,
        selectionId: l.selectionId,
        selectionName: md?.selection.name ?? "Unknown",
        marketName: md?.market.name ?? "Market",
        eventName: md ? `${md.event.homeTeam} vs ${md.event.awayTeam}` : "Event",
        odds: parseFloat(l.odds),
        status: l.status,
      };
    }),
  });
});

export default router;
