import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const chatMessagesTable = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  message: text("message").notNull(),
  type: text("type").notNull().default("chat"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const liveFeedTable = pgTable("live_feed", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  gameId: integer("game_id").notNull(),
  gameName: text("game_name").notNull(),
  gameImageUrl: text("game_image_url"),
  betAmount: text("bet_amount").notNull(),
  multiplier: text("multiplier").notNull(),
  winAmount: text("win_amount").notNull(),
  currency: text("currency").notNull().default("USD"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessagesTable).omit({ id: true, createdAt: true });
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessagesTable.$inferSelect;

export const insertLiveFeedSchema = createInsertSchema(liveFeedTable).omit({ id: true, createdAt: true });
export type InsertLiveFeed = z.infer<typeof insertLiveFeedSchema>;
export type LiveFeed = typeof liveFeedTable.$inferSelect;
