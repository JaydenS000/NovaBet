import { pgTable, text, serial, timestamp, integer, boolean, numeric, pgEnum } from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { createInsertSchema } from "drizzle-zod";
import { usersTable } from "./users";

export const missionStatusEnum = pgEnum("mission_status", ["active", "completed", "claimed", "expired"]);

export const missionsTable = pgTable("missions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(),
  target: integer("target").notNull(),
  rewardType: text("reward_type").notNull().default("bonus"),
  rewardAmount: numeric("reward_amount", { precision: 10, scale: 2 }).notNull(),
  icon: text("icon").notNull().default("⭐"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const userMissionsTable = pgTable("user_missions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  missionId: integer("mission_id").notNull().references(() => missionsTable.id),
  progress: integer("progress").notNull().default(0),
  status: missionStatusEnum("status").notNull().default("active"),
  claimedAt: timestamp("claimed_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const achievementsTable = pgTable("achievements", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  category: text("category").notNull().default("general"),
  condition: text("condition").notNull(),
  conditionValue: integer("condition_value").notNull(),
  rarity: text("rarity").notNull().default("common"),
  xpReward: integer("xp_reward").notNull().default(100),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const userAchievementsTable = pgTable("user_achievements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  achievementId: integer("achievement_id").notNull().references(() => achievementsTable.id),
  unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserMissionSchema = createInsertSchema(userMissionsTable).omit({ id: true, createdAt: true });
export type InsertUserMission = z.infer<typeof insertUserMissionSchema>;
export type Mission = typeof missionsTable.$inferSelect;
export type UserMission = typeof userMissionsTable.$inferSelect;
export type Achievement = typeof achievementsTable.$inferSelect;
export type UserAchievement = typeof userAchievementsTable.$inferSelect;
