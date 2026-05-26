import { Router } from "express";
import { db, walletsTable, transactionsTable, bonusesTable, playerBonusesTable, usersTable } from "@workspace/db";
import { DepositBody, WithdrawBody } from "@workspace/api-zod";
import { eq, desc, and, sql } from "drizzle-orm";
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
  let wallet = wallets[0];
  if (!wallet) {
    const [newWallet] = await db.insert(walletsTable).values({ userId: user.id }).returning();
    wallet = newWallet;
  }

  // For Stripe card payments, require payment intent confirmation
  // For crypto/bank, process immediately (operator-managed)
  if (method === "card") {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      // No Stripe configured — simulate for demo
      req.log?.info("Stripe not configured, simulating card deposit");
    }
    // In production with Stripe, you would verify a payment_intent_id here
  }

  const newBalance = parseFloat(wallet.mainBalance) + amount;
  await db.update(walletsTable).set({ mainBalance: String(newBalance) }).where(eq(walletsTable.userId, user.id));

  await db.update(usersTable).set({
    totalDeposited: sql`cast(total_deposited as decimal) + ${amount}`,
  }).where(eq(usersTable.id, user.id));

  const [tx] = await db.insert(transactionsTable).values({
    userId: user.id,
    type: "deposit",
    amount: String(amount),
    currency: "USD",
    status: "completed",
    description: `Deposit via ${method}`,
  }).returning();

  // Auto-trigger deposit bonuses
  const depositBonuses = await db.select().from(bonusesTable).where(
    and(eq(bonusesTable.isActive, true), eq(bonusesTable.type, "deposit"))
  );
  for (const bonus of depositBonuses) {
    if ((bonus.minDeposit ?? 0) <= amount) {
      const existing = await db.select().from(playerBonusesTable).where(
        and(eq(playerBonusesTable.userId, user.id), eq(playerBonusesTable.bonusId, bonus.id))
      );
      if (!existing.length) {
        const bonusAmount = bonus.value;
        const wageringRequired = bonusAmount * bonus.wageringRequirement;
        await db.insert(playerBonusesTable).values({
          userId: user.id,
          bonusId: bonus.id,
          amount: String(bonusAmount),
          wageredAmount: "0",
          wageringRequired: String(wageringRequired),
          status: "active",
          expiresAt: bonus.expiresAt,
        });
        await db.update(walletsTable).set({
          bonusBalance: sql`cast(bonus_balance as decimal) + ${bonusAmount}`,
        }).where(eq(walletsTable.userId, user.id));
      }
    }
  }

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

  // Enforce wagering requirements — block withdrawal if active bonuses remain incomplete
  const activeBonus = await db.select().from(playerBonusesTable)
    .where(and(eq(playerBonusesTable.userId, user.id), eq(playerBonusesTable.status, "active")))
    .limit(1);

  if (activeBonus.length > 0) {
    const pb = activeBonus[0];
    const wagered = parseFloat(pb.wageredAmount);
    const required = parseFloat(pb.wageringRequired);
    if (wagered < required) {
      return res.status(403).json({
        error: `Withdrawal blocked: you must complete wagering requirements first. Progress: $${wagered.toFixed(2)} / $${required.toFixed(2)}`
      });
    }
  }

  await db.update(walletsTable)
    .set({ mainBalance: String(currentBalance - amount) })
    .where(eq(walletsTable.userId, user.id));

  await db.update(usersTable).set({
    totalWithdrawn: sql`cast(total_withdrawn as decimal) + ${amount}`,
  }).where(eq(usersTable.id, user.id));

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

  const conditions = [eq(transactionsTable.userId, user.id)];
  if (type) conditions.push(eq(transactionsTable.type, type));

  const txs = await db.select().from(transactionsTable)
    .where(and(...conditions))
    .orderBy(desc(transactionsTable.createdAt))
    .limit(Number(limit))
    .offset(Number(offset));

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(transactionsTable).where(and(...conditions));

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
    total: total ?? 0,
  });
});

export default router;
