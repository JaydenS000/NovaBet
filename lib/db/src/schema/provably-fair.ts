import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { gamesTable } from "./games";

export const gameSeeds = pgTable("game_seeds", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  gameId: integer("game_id").references(() => gamesTable.id),
  gameName: text("game_name"),
  serverSeed: text("server_seed").notNull(),
  serverSeedHash: text("server_seed_hash").notNull(),
  clientSeed: text("client_seed").notNull(),
  nonce: integer("nonce").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  isRevealed: boolean("is_revealed").notNull().default(false),
  outcome: text("outcome"),
  betAmount: text("bet_amount"),
  multiplier: text("multiplier"),
  winAmount: text("win_amount"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  revealedAt: timestamp("revealed_at", { withTimezone: true }),
});

export const insertGameSeedSchema = createInsertSchema(gameSeeds).omit({ id: true, createdAt: true });
export type InsertGameSeed = z.infer<typeof insertGameSeedSchema>;
export type GameSeed = typeof gameSeeds.$inferSelect;
