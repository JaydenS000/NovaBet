/**
 * Odds Sync — fetches live/upcoming events and odds from The Odds API
 * and upserts them into the local DB.
 *
 * POST /api/admin/sync-odds   — manual trigger (admin only)
 *
 * The Odds API docs: https://the-odds-api.com/liveapi/guides/v4/
 */

import { Router } from "express";
import { db } from "@workspace/db";
import {
  sportsTable,
  leaguesTable,
  eventsTable,
  marketsTable,
  selectionsTable,
} from "@workspace/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { getUserFromRequest } from "./auth";

const router = Router();

const ODDS_API_BASE = "https://api.the-odds-api.com/v4";
const API_KEY = process.env.ODDS_API_KEY ?? "";

// Map The Odds API sport keys → our emoji icons and canonical names
const SPORT_MAP: Record<string, { name: string; icon: string; slug: string }> = {
  soccer_epl:             { name: "Premier League",       icon: "⚽", slug: "soccer" },
  soccer_spain_la_liga:   { name: "La Liga",              icon: "⚽", slug: "soccer" },
  soccer_italy_serie_a:   { name: "Serie A",              icon: "⚽", slug: "soccer" },
  soccer_germany_bundesliga: { name: "Bundesliga",        icon: "⚽", slug: "soccer" },
  soccer_france_ligue_one: { name: "Ligue 1",             icon: "⚽", slug: "soccer" },
  soccer_uefa_champs_league: { name: "Champions League",  icon: "⚽", slug: "soccer" },
  basketball_nba:         { name: "NBA",                  icon: "🏀", slug: "basketball" },
  americanfootball_nfl:   { name: "NFL",                  icon: "🏈", slug: "football" },
  icehockey_nhl:          { name: "NHL",                  icon: "🏒", slug: "hockey" },
  tennis_atp_french_open: { name: "French Open (ATP)",    icon: "🎾", slug: "tennis" },
  tennis_wta_french_open: { name: "French Open (WTA)",    icon: "🎾", slug: "tennis" },
  baseball_mlb:           { name: "MLB",                  icon: "⚾", slug: "baseball" },
  mma_mixed_martial_arts: { name: "MMA",                  icon: "🥊", slug: "mma" },
};

// Top-level sport slugs (parent category)
const PARENT_SPORTS: Record<string, { name: string; icon: string; sortOrder: number }> = {
  soccer:     { name: "Football",    icon: "⚽", sortOrder: 1 },
  basketball: { name: "Basketball",  icon: "🏀", sortOrder: 2 },
  football:   { name: "Am. Football", icon: "🏈", sortOrder: 3 },
  hockey:     { name: "Ice Hockey",  icon: "🏒", sortOrder: 4 },
  tennis:     { name: "Tennis",      icon: "🎾", sortOrder: 5 },
  baseball:   { name: "Baseball",    icon: "⚾", sortOrder: 6 },
  mma:        { name: "MMA",         icon: "🥊", sortOrder: 7 },
};

async function oddsApiFetch(path: string, params: Record<string, string> = {}) {
  const url = new URL(`${ODDS_API_BASE}${path}`);
  url.searchParams.set("apiKey", API_KEY);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString());
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Odds API ${path} → ${res.status}: ${body}`);
  }
  return res.json();
}

/** Ensure a parent sport row exists; return its id */
async function upsertSport(slug: string): Promise<number> {
  const def = PARENT_SPORTS[slug];
  if (!def) throw new Error(`Unknown parent sport slug: ${slug}`);

  const existing = await db
    .select({ id: sportsTable.id })
    .from(sportsTable)
    .where(eq(sportsTable.slug, slug))
    .limit(1);

  if (existing.length > 0) return existing[0].id;

  const [row] = await db
    .insert(sportsTable)
    .values({ name: def.name, slug, icon: def.icon, isActive: true, sortOrder: def.sortOrder })
    .returning({ id: sportsTable.id });
  return row.id;
}

/** Ensure a league row exists; return its id */
async function upsertLeague(sportId: number, leagueName: string): Promise<number> {
  const existing = await db
    .select({ id: leaguesTable.id })
    .from(leaguesTable)
    .where(and(eq(leaguesTable.sportId, sportId), eq(leaguesTable.name, leagueName)))
    .limit(1);

  if (existing.length > 0) return existing[0].id;

  const [row] = await db
    .insert(leaguesTable)
    .values({ sportId, name: leagueName, isActive: true })
    .returning({ id: leaguesTable.id });
  return row.id;
}

interface OddsEvent {
  id: string;
  sport_key: string;
  sport_title: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  bookmakers: Array<{
    key: string;
    markets: Array<{
      key: string;
      outcomes: Array<{ name: string; price: number }>;
    }>;
  }>;
}

function bestH2HOdds(event: OddsEvent): Array<{ name: string; price: number }> | null {
  // Average odds across all bookmakers for the h2h market
  const allH2H: Array<{ name: string; price: number }[]> = [];

  for (const bm of event.bookmakers) {
    const market = bm.markets.find((m) => m.key === "h2h");
    if (market && market.outcomes.length >= 2) {
      allH2H.push(market.outcomes);
    }
  }

  if (allH2H.length === 0) return null;

  // Collect all outcome names
  const namesSet = new Set<string>();
  for (const outcomes of allH2H) for (const o of outcomes) namesSet.add(o.name);
  const names = [...namesSet];

  // Average price for each outcome
  return names.map((name) => {
    const prices = allH2H.flatMap((outcomes) => outcomes.filter((o) => o.name === name).map((o) => o.price));
    const avg = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
    return { name, price: parseFloat(avg.toFixed(2)) };
  });
}

export async function syncOddsFromApi(): Promise<{ sportsProcessed: number; eventsUpserted: number; errors: string[] }> {
  if (!API_KEY) throw new Error("ODDS_API_KEY not set");

  const errors: string[] = [];
  let eventsUpserted = 0;
  const sportsProcessed = new Set<string>();

  // Only sync sport keys we have mappings for
  const sportKeys = Object.keys(SPORT_MAP);

  for (const sportKey of sportKeys) {
    const def = SPORT_MAP[sportKey];
    if (!def) continue;

    let events: OddsEvent[];
    try {
      events = await oddsApiFetch(`/sports/${sportKey}/odds`, {
        regions: "uk,eu",
        markets: "h2h",
        oddsFormat: "decimal",
        dateFormat: "iso",
      });
    } catch (err: any) {
      // 422 = sport not currently in season / no events — skip silently
      if (err.message?.includes("422") || err.message?.includes("404")) continue;
      errors.push(`${sportKey}: ${err.message}`);
      continue;
    }

    if (!Array.isArray(events) || events.length === 0) continue;

    // Ensure sport + league rows exist
    const sportId = await upsertSport(def.slug);
    const leagueId = await upsertLeague(sportId, def.name);
    sportsProcessed.add(def.slug);

    for (const event of events) {
      const odds = bestH2HOdds(event);
      if (!odds || odds.length < 2) continue;

      const startTime = new Date(event.commence_time);
      const now = new Date();
      const status = startTime <= now ? "live" : "upcoming";

      try {
        // Upsert event by externalId
        const existing = await db
          .select({ id: eventsTable.id })
          .from(eventsTable)
          .where(eq(eventsTable.externalId, event.id))
          .limit(1);

        let eventId: number;

        if (existing.length > 0) {
          eventId = existing[0].id;
          // Update status and startTime
          await db
            .update(eventsTable)
            .set({ status: status as any, startTime })
            .where(eq(eventsTable.id, eventId));
        } else {
          const [newEvent] = await db
            .insert(eventsTable)
            .values({
              externalId: event.id,
              leagueId,
              homeTeam: event.home_team,
              awayTeam: event.away_team,
              status: status as any,
              startTime,
            })
            .returning({ id: eventsTable.id });
          eventId = newEvent.id;
        }

        // Upsert 1x2 market
        const existingMarket = await db
          .select({ id: marketsTable.id })
          .from(marketsTable)
          .where(and(eq(marketsTable.eventId, eventId), eq(marketsTable.type, "1x2")))
          .limit(1);

        let marketId: number;
        if (existingMarket.length > 0) {
          marketId = existingMarket[0].id;
        } else {
          const [market] = await db
            .insert(marketsTable)
            .values({ eventId, name: "Match Winner", type: "1x2", isOpen: true })
            .returning({ id: marketsTable.id });
          marketId = market.id;
        }

        // Delete and re-insert selections so odds are always current
        await db.delete(selectionsTable).where(eq(selectionsTable.marketId, marketId));

        // Map outcomes: home = event.home_team, away = event.away_team, draw = "Draw"
        const selectionValues = odds.map((o) => {
          let label = o.name;
          if (o.name === event.home_team) label = "Home";
          else if (o.name === event.away_team) label = "Away";
          else label = "Draw";
          return { marketId, name: label, odds: String(o.price), isActive: true };
        });

        if (selectionValues.length > 0) {
          await db.insert(selectionsTable).values(selectionValues);
        }

        eventsUpserted++;
      } catch (err: any) {
        errors.push(`Event ${event.id}: ${err.message}`);
      }
    }
  }

  return { sportsProcessed: sportsProcessed.size, eventsUpserted, errors };
}

// POST /api/admin/sync-odds — manual admin trigger
router.post("/admin/sync-odds", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  if (!["admin", "super_admin"].includes(user.role)) {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const result = await syncOddsFromApi();
    return res.json({ success: true, ...result });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
