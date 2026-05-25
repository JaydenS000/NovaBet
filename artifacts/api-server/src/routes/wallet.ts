import { Router } from "express";
import { db, walletsTable, transactionsTable } from "@workspace/db";
import { DepositBody, WithdrawBody } from "@workspace/api-zod";
import { eq, desc, and } from "drizzle-orm";
import { getUserFromRequest } from "./auth";

const router = Router();

router.get("/wallet/balance", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const wallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id)).limit(1);
  let wallet = wallets[0];
  if (!wallet) {
    const [newWallet] = await db.insert(walletsTable).values({ userId: user.id }).returning();
    wallet = newWallet;
  }

  return res.json({
    mainBalance: parseFloat(wallet.mainBalance),
    bonusBalance: parseFloat(wallet.bonusBalance),
    lockedBalance: parseFloat(wallet.lockedBalance),
    cashbackBalance: parseFloat(wallet.cashbackBalance),
    currency: wallet.currency,
  });
});

router.post("/wallet/deposit", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const body = DepositBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid input" });

  const { amount, method } = body.data;

  const wallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id)).limit(1);
  const wallet = wallets[0];
  if (!wallet) return res.status(404).json({ error: "Wallet not found" });

  const newBalance = parseFloat(wallet.mainBalance) + amount;
  await db.update(walletsTable).set({ mainBalance: String(newBalance) }).where(eq(walletsTable.userId, user.id));

  const [tx] = await db.insert(transactionsTable).values({
    userId: user.id,
    type: "deposit",
    amount: String(amount),
    currency: "USD",
    status: "completed",
    description: `Deposit via ${method}`,
  }).returning();

  return res.json({
    id: tx.id,
    type: tx.type,
    amount: parseFloat(tx.amount),
    currency: tx.currency,
    status: tx.status,
    description: tx.description,
    createdAt: tx.createdAt,
    gameName: null,
  });
});

router.post("/wallet/withdraw", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const body = WithdrawBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid input" });

  const { amount, method } = body.data;

  const wallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id)).limit(1);
  const wallet = wallets[0];
  if (!wallet) return res.status(404).json({ error: "Wallet not found" });

  const currentBalance = parseFloat(wallet.mainBalance);
  if (currentBalance < amount) return res.status(400).json({ error: "Insufficient balance" });

  await db.update(walletsTable).set({ mainBalance: String(currentBalance - amount) }).where(eq(walletsTable.userId, user.id));

  const [tx] = await db.insert(transactionsTable).values({
    userId: user.id,
    type: "withdrawal",
    amount: String(amount),
    currency: "USD",
    status: "pending",
    description: `Withdrawal via ${method}`,
  }).returning();

  return res.json({
    id: tx.id,
    type: tx.type,
    amount: parseFloat(tx.amount),
    currency: tx.currency,
    status: tx.status,
    description: tx.description,
    createdAt: tx.createdAt,
    gameName: null,
  });
});

router.get("/wallet/transactions", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { type, limit = "20", offset = "0" } = req.query as Record<string, string>;

  let query = db.select().from(transactionsTable).where(eq(transactionsTable.userId, user.id));
  const txs = await db.select().from(transactionsTable)
    .where(type ? and(eq(transactionsTable.userId, user.id), eq(transactionsTable.type, type)) : eq(transactionsTable.userId, user.id))
    .orderBy(desc(transactionsTable.createdAt))
    .limit(Number(limit))
    .offset(Number(offset));

  const total = txs.length;

  return res.json({
    transactions: txs.map((t) => ({
      id: t.id,
      type: t.type,
      amount: parseFloat(t.amount),
      currency: t.currency,
      status: t.status,
      description: t.description,
      createdAt: t.createdAt,
      gameName: null,
    })),
    total,
  });
});

export default router;
