import { pgTable, text, serial, timestamp, integer, boolean, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const eventStatusEnum = pgEnum("event_status", ["upcoming", "live", "finished", "cancelled"]);
export const betStatusEnum = pgEnum("bet_status", ["pending", "won", "lost", "void", "cashout"]);
export const betLegStatusEnum = pgEnum("bet_leg_status", ["pending", "won", "lost", "void"]);

export const sportsTable = pgTable("sports", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  icon: text("icon").notNull().default("🏆"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const leaguesTable = pgTable("leagues", {
  id: serial("id").primaryKey(),
  sportId: integer("sport_id").notNull().references(() => sportsTable.id),
  name: text("name").notNull(),
  country: text("country"),
  logoUrl: text("logo_url"),
  isActive: boolean("is_active").notNull().default(true),
});

export const eventsTable = pgTable("events", {
  id: serial("id").primaryKey(),
  externalId: text("external_id").unique(),
  leagueId: integer("league_id").notNull().references(() => leaguesTable.id),
  homeTeam: text("home_team").notNull(),
  awayTeam: text("away_team").notNull(),
  homeScore: integer("home_score"),
  awayScore: integer("away_score"),
  status: eventStatusEnum("status").notNull().default("upcoming"),
  startTime: timestamp("start_time", { withTimezone: true }).notNull(),
  minute: integer("minute"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const marketsTable = pgTable("markets", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => eventsTable.id),
  name: text("name").notNull(),
  type: text("type").notNull(),
  isOpen: boolean("is_open").notNull().default(true),
});

export const selectionsTable = pgTable("selections", {
  id: serial("id").primaryKey(),
  marketId: integer("market_id").notNull().references(() => marketsTable.id),
  name: text("name").notNull(),
  odds: numeric("odds", { precision: 8, scale: 2 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  result: text("result"),
});

export const betsTable = pgTable("bets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  type: text("type").notNull().default("single"),
  status: betStatusEnum("status").notNull().default("pending"),
  stake: numeric("stake", { precision: 12, scale: 2 }).notNull(),
  totalOdds: numeric("total_odds", { precision: 10, scale: 4 }).notNull(),
  potentialWin: numeric("potential_win", { precision: 12, scale: 2 }).notNull(),
  actualWin: numeric("actual_win", { precision: 12, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  settledAt: timestamp("settled_at", { withTimezone: true }),
});

export const betLegsTable = pgTable("bet_legs", {
  id: serial("id").primaryKey(),
  betId: integer("bet_id").notNull().references(() => betsTable.id),
  selectionId: integer("selection_id").notNull().references(() => selectionsTable.id),
  odds: numeric("odds", { precision: 8, scale: 2 }).notNull(),
  status: betLegStatusEnum("status").notNull().default("pending"),
});

export const insertBetSchema = createInsertSchema(betsTable).omit({ id: true, createdAt: true, settledAt: true });
export type InsertBet = z.infer<typeof insertBetSchema>;
export type Sport = typeof sportsTable.$inferSelect;
export type League = typeof leaguesTable.$inferSelect;
export type Event = typeof eventsTable.$inferSelect;
export type Market = typeof marketsTable.$inferSelect;
export type Selection = typeof selectionsTable.$inferSelect;
export type Bet = typeof betsTable.$inferSelect;
export type BetLeg = typeof betLegsTable.$inferSelect;
