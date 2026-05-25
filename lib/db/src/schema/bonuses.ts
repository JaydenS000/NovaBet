import { pgTable, text, serial, timestamp, boolean, real, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const bonusesTable = pgTable("bonuses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(),
  value: real("value").notNull(),
  minDeposit: real("min_deposit").notNull().default(0),
  wageringRequirement: real("wagering_requirement").notNull().default(30),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const playerBonusesTable = pgTable("player_bonuses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  bonusId: integer("bonus_id").notNull().references(() => bonusesTable.id),
  amount: text("amount").notNull(),
  wageredAmount: text("wagered_amount").notNull().default("0"),
  wageringRequired: text("wagering_required").notNull(),
  status: text("status").notNull().default("active"),
  claimedAt: timestamp("claimed_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
});

export const insertBonusSchema = createInsertSchema(bonusesTable).omit({ id: true, createdAt: true });
export type InsertBonus = z.infer<typeof insertBonusSchema>;
export type Bonus = typeof bonusesTable.$inferSelect;

export const insertPlayerBonusSchema = createInsertSchema(playerBonusesTable).omit({ id: true, claimedAt: true });
export type InsertPlayerBonus = z.infer<typeof insertPlayerBonusSchema>;
export type PlayerBonus = typeof playerBonusesTable.$inferSelect;
