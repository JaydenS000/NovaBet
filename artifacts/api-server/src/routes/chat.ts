import { Router } from "express";
import { db, chatMessagesTable, liveFeedTable, usersTable, gamesTable } from "@workspace/db";
import { SendChatMessageBody } from "@workspace/api-zod";
import { eq, desc } from "drizzle-orm";
import { getUserFromRequest } from "./auth";
import { trackMissionProgress } from "./missions-tracker";

const router = Router();

router.get("/chat/messages", async (req, res) => {
  const { limit = "50" } = req.query as { limit?: string };

  const messages = await db
    .select({ m: chatMessagesTable, u: usersTable })
    .from(chatMessagesTable)
    .innerJoin(usersTable, eq(chatMessagesTable.userId, usersTable.id))
    .orderBy(desc(chatMessagesTable.createdAt))
    .limit(Number(limit));

  return res.json(messages.reverse().map(({ m, u }) => ({
    id: m.id,
    username: u.username,
    message: m.message,
    avatarUrl: u.avatarUrl,
    vipTier: u.vipTier,
    createdAt: m.createdAt,
  })));
});

router.post("/chat/messages", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const body = SendChatMessageBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid message" });

  const [message] = await db.insert(chatMessagesTable).values({
    userId: user.id,
    message: body.data.message,
  }).returning();

  trackMissionProgress(user.id, "chat_messages", 1).catch(() => {});

  return res.status(201).json({
    id: message.id,
    username: user.username,
    message: message.message,
    avatarUrl: user.avatarUrl,
    vipTier: user.vipTier,
    createdAt: message.createdAt,
  });
});

router.get("/feed/live", async (req, res) => {
  const entries = await db
    .select({ f: liveFeedTable, u: usersTable })
    .from(liveFeedTable)
    .innerJoin(usersTable, eq(liveFeedTable.userId, usersTable.id))
    .orderBy(desc(liveFeedTable.createdAt))
    .limit(30);

  return res.json(entries.map(({ f, u }) => ({
    id: f.id,
    username: u.username,
    gameName: f.gameName,
    gameImageUrl: f.gameImageUrl,
    betAmount: parseFloat(f.betAmount),
    multiplier: parseFloat(f.multiplier),
    winAmount: parseFloat(f.winAmount),
    currency: f.currency,
    createdAt: f.createdAt,
  })));
});

export default router;
