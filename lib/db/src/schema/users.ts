import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("player"),
  status: text("status").notNull().default("active"),
  avatarUrl: text("avatar_url"),
  country: text("country"),
  vipTier: text("vip_tier").notNull().default("bronze"),
  vipPoints: text("vip_points").notNull().default("0"),
  totalWagered: text("total_wagered").notNull().default("0"),
  totalDeposited: text("total_deposited").notNull().default("0"),
  totalWithdrawn: text("total_withdrawn").notNull().default("0"),
  gamesPlayed: integer("games_played").notNull().default(0),
  kycStatus: text("kyc_status").notNull().default("not_started"),
  lastLogin: timestamp("last_login", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
