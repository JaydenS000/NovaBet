import { Router } from "express";
import { db, chatMessagesTable, liveFeedTable, usersTable, gamesTable, walletsTable, transactionsTable } from "@workspace/db";
import { SendChatMessageBody } from "@workspace/api-zod";
import { eq, desc, gte, and, sql } from "drizzle-orm";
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
    type: m.type,
    metadata: m.metadata ? JSON.parse(m.metadata) : null,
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
    type: "chat",
  }).returning();

  trackMissionProgress(user.id, "chat_messages", 1).catch(() => {});

  return res.status(201).json({
    id: message.id,
    username: user.username,
    message: message.message,
    type: message.type,
    metadata: null,
    avatarUrl: user.avatarUrl,
    vipTier: user.vipTier,
    createdAt: message.createdAt,
  });
});

router.post("/chat/tip", async (req, res) => {
  const sender = await getUserFromRequest(req);
  if (!sender) return res.status(401).json({ error: "Unauthorized" });

  const { recipientUsername, amount } = req.body;
  if (!recipientUsername || typeof recipientUsername !== "string") return res.status(400).json({ error: "Invalid recipient" });
  if (typeof amount !== "number" || amount < 0.01 || amount > 10000) return res.status(400).json({ error: "Invalid amount (min $0.01, max $10,000)" });

  if (recipientUsername.toLowerCase() === sender.username.toLowerCase()) {
    return res.status(400).json({ error: "You cannot tip yourself" });
  }

  const recipients = await db.select().from(usersTable)
    .where(eq(usersTable.username, recipientUsername)).limit(1);
  const recipient = recipients[0];
  if (!recipient) return res.status(404).json({ error: "User not found" });

  const senderWallets = await db.select().from(walletsTable)
    .where(eq(walletsTable.userId, sender.id)).limit(1);
  const senderWallet = senderWallets[0];
  if (!senderWallet || parseFloat(senderWallet.mainBalance) < amount) {
    return res.status(400).json({ error: "Insufficient balance" });
  }

  const newSenderBalance = parseFloat(senderWallet.mainBalance) - amount;
  await db.update(walletsTable)
    .set({ mainBalance: String(newSenderBalance) })
    .where(eq(walletsTable.userId, sender.id));

  const recipientWallets = await db.select().from(walletsTable)
    .where(eq(walletsTable.userId, recipient.id)).limit(1);
  let recipientWallet = recipientWallets[0];
  if (!recipientWallet) {
    const [newWallet] = await db.insert(walletsTable).values({ userId: recipient.id }).returning();
    recipientWallet = newWallet;
  }
  const newRecipientBalance = parseFloat(recipientWallet.mainBalance) + amount;
  await db.update(walletsTable)
    .set({ mainBalance: String(newRecipientBalance) })
    .where(eq(walletsTable.userId, recipient.id));

  await db.insert(transactionsTable).values([
    {
      userId: sender.id,
      type: "tip_sent",
      amount: String(-amount),
      currency: "USD",
      status: "completed",
      description: `Tip sent to ${recipientUsername}`,
    },
    {
      userId: recipient.id,
      type: "tip_received",
      amount: String(amount),
      currency: "USD",
      status: "completed",
      description: `Tip received from ${sender.username}`,
    },
  ]);

  const metadata = { sender: sender.username, recipient: recipientUsername, amount };
  const [systemMsg] = await db.insert(chatMessagesTable).values({
    userId: sender.id,
    message: `tipped ${recipientUsername} $${amount.toFixed(2)}`,
    type: "tip",
    metadata: JSON.stringify(metadata),
  }).returning();

  return res.status(201).json({
    id: systemMsg.id,
    username: sender.username,
    message: systemMsg.message,
    type: systemMsg.type,
    metadata,
    avatarUrl: sender.avatarUrl,
    vipTier: sender.vipTier,
    createdAt: systemMsg.createdAt,
  });
});

router.post("/chat/rain", async (req, res) => {
  const sender = await getUserFromRequest(req);
  if (!sender) return res.status(401).json({ error: "Unauthorized" });

  const { totalAmount } = req.body;
  if (typeof totalAmount !== "number" || totalAmount < 1 || totalAmount > 100000) return res.status(400).json({ error: "Invalid amount (min $1, max $100,000)" });

  const senderWallets = await db.select().from(walletsTable)
    .where(eq(walletsTable.userId, sender.id)).limit(1);
  const senderWallet = senderWallets[0];
  if (!senderWallet || parseFloat(senderWallet.mainBalance) < totalAmount) {
    return res.status(400).json({ error: "Insufficient balance" });
  }

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  const activeUserRows = await db
    .selectDistinct({ userId: chatMessagesTable.userId })
    .from(chatMessagesTable)
    .where(gte(chatMessagesTable.createdAt, fiveMinutesAgo));

  const activeUserIds = activeUserRows
    .map(r => r.userId)
    .filter(id => id !== sender.id);

  if (activeUserIds.length === 0) {
    return res.status(400).json({ error: "No active users to rain on. Users must have chatted in the last 5 minutes." });
  }

  const perPerson = Math.floor((totalAmount / activeUserIds.length) * 100) / 100;
  const actualTotal = perPerson * activeUserIds.length;

  const newSenderBalance = parseFloat(senderWallet.mainBalance) - actualTotal;
  await db.update(walletsTable)
    .set({ mainBalance: String(newSenderBalance) })
    .where(eq(walletsTable.userId, sender.id));

  const activeUsers = await db.select({ id: usersTable.id, username: usersTable.username })
    .from(usersTable)
    .where(sql`${usersTable.id} = ANY(${activeUserIds})`);

  for (const activeUser of activeUsers) {
    const wallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, activeUser.id)).limit(1);
    const wallet = wallets[0];
    if (wallet) {
      await db.update(walletsTable)
        .set({ mainBalance: String(parseFloat(wallet.mainBalance) + perPerson) })
        .where(eq(walletsTable.userId, activeUser.id));
    }
    await db.insert(transactionsTable).values({
      userId: activeUser.id,
      type: "rain_received",
      amount: String(perPerson),
      currency: "USD",
      status: "completed",
      description: `Rain from ${sender.username}`,
    });
  }

  await db.insert(transactionsTable).values({
    userId: sender.id,
    type: "rain_sent",
    amount: String(-actualTotal),
    currency: "USD",
    status: "completed",
    description: `Rain: $${actualTotal.toFixed(2)} to ${activeUsers.length} users`,
  });

  const recipients = activeUsers.map(u => u.username);
  const metadata = { sender: sender.username, totalAmount: actualTotal, perPerson, recipients };
  const [systemMsg] = await db.insert(chatMessagesTable).values({
    userId: sender.id,
    message: `made it rain $${actualTotal.toFixed(2)} ($${perPerson.toFixed(2)} each) on ${activeUsers.length} active users!`,
    type: "rain",
    metadata: JSON.stringify(metadata),
  }).returning();

  return res.status(201).json({
    id: systemMsg.id,
    username: sender.username,
    message: systemMsg.message,
    type: systemMsg.type,
    metadata,
    avatarUrl: sender.avatarUrl,
    vipTier: sender.vipTier,
    createdAt: systemMsg.createdAt,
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
