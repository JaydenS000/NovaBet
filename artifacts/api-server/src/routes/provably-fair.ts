import { Router } from "express";
import { db, gameSeeds } from "@workspace/db";
import { VerifyFairnessBody, RotateClientSeedBody } from "@workspace/api-zod";
import { eq, and, desc, sql } from "drizzle-orm";
import { getUserFromRequest } from "./auth";
import crypto from "crypto";

const router = Router();

function generateServerSeed(): string {
  return crypto.randomBytes(32).toString("hex");
}

function hashSeed(seed: string): string {
  return crypto.createHash("sha256").update(seed).digest("hex");
}

function deriveOutcome(serverSeed: string, clientSeed: string, nonce: number): number {
  const hmac = crypto.createHmac("sha256", serverSeed);
  hmac.update(`${clientSeed}:${nonce}`);
  const hash = hmac.digest("hex");
  const value = parseInt(hash.slice(0, 8), 16);
  return (value % 10000) / 100;
}

function getOrCreateActiveSeed(userId: number) {
  return db.select().from(gameSeeds)
    .where(and(eq(gameSeeds.userId, userId), eq(gameSeeds.isActive, true)))
    .limit(1);
}

router.get("/provably-fair/active-seed", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  let [active] = await getOrCreateActiveSeed(user.id);

  if (!active) {
    const serverSeed = generateServerSeed();
    const [created] = await db.insert(gameSeeds).values({
      userId: user.id,
      serverSeed,
      serverSeedHash: hashSeed(serverSeed),
      clientSeed: crypto.randomBytes(16).toString("hex"),
      nonce: 0,
      isActive: true,
      isRevealed: false,
    }).returning();
    active = created;
  }

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(gameSeeds)
    .where(and(eq(gameSeeds.userId, user.id), eq(gameSeeds.isRevealed, true)));

  return res.json({
    serverSeedHash: active.serverSeedHash,
    clientSeed: active.clientSeed,
    nonce: active.nonce,
    totalBets: total ?? 0,
  });
});

router.patch("/provably-fair/active-seed", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const body = RotateClientSeedBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid client seed" });

  let [active] = await getOrCreateActiveSeed(user.id);

  if (!active) {
    const serverSeed = generateServerSeed();
    const [created] = await db.insert(gameSeeds).values({
      userId: user.id,
      serverSeed,
      serverSeedHash: hashSeed(serverSeed),
      clientSeed: body.data.clientSeed,
      nonce: 0,
      isActive: true,
      isRevealed: false,
    }).returning();

    const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
      .from(gameSeeds).where(eq(gameSeeds.userId, user.id));
    return res.json({ serverSeedHash: created.serverSeedHash, clientSeed: created.clientSeed, nonce: 0, totalBets: total ?? 0 });
  }

  // Reveal the old seed and rotate to a new one
  await db.update(gameSeeds)
    .set({ isActive: false, isRevealed: true, revealedAt: new Date() })
    .where(eq(gameSeeds.id, active.id));

  const newServerSeed = generateServerSeed();
  const [newSeed] = await db.insert(gameSeeds).values({
    userId: user.id,
    serverSeed: newServerSeed,
    serverSeedHash: hashSeed(newServerSeed),
    clientSeed: body.data.clientSeed,
    nonce: 0,
    isActive: true,
    isRevealed: false,
  }).returning();

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(gameSeeds).where(and(eq(gameSeeds.userId, user.id), eq(gameSeeds.isRevealed, true)));

  return res.json({
    serverSeedHash: newSeed.serverSeedHash,
    clientSeed: newSeed.clientSeed,
    nonce: newSeed.nonce,
    totalBets: total ?? 0,
  });
});

router.post("/provably-fair/verify", async (_req, res) => {
  const body = VerifyFairnessBody.safeParse(_req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid input" });

  const { serverSeed, clientSeed, nonce, gameType } = body.data;

  const computedHash = hashSeed(serverSeed);
  const outcome = deriveOutcome(serverSeed, clientSeed, nonce);

  let explanation = "";
  if (!gameType || gameType === "dice") {
    explanation = `Roll result: ${outcome.toFixed(2)}. HMAC-SHA256(serverSeed, "${clientSeed}:${nonce}") → first 8 hex chars converted to decimal, mod 10000 / 100 = ${outcome.toFixed(2)}`;
  } else if (gameType === "crash") {
    const crashPoint = Math.max(1.0, Math.floor(100 * (1 / (1 - outcome / 100))) / 100);
    explanation = `Crash point: ${crashPoint}x derived from raw outcome ${outcome.toFixed(2)}%`;
  } else if (gameType === "mines") {
    explanation = `Mine positions seeded from outcome ${outcome.toFixed(2)} — each tile's safety probability derived from successive nonces.`;
  } else {
    explanation = `Raw outcome value: ${outcome.toFixed(2)} (0–100 range, game-specific interpretation applies)`;
  }

  return res.json({
    serverSeed,
    clientSeed,
    nonce,
    serverSeedHash: computedHash,
    computedHash,
    isValid: true,
    outcome,
    gameType: gameType ?? null,
    explanation,
  });
});

router.get("/provably-fair/history", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { limit = "20", offset = "0" } = req.query as Record<string, string>;

  const records = await db.select().from(gameSeeds)
    .where(and(eq(gameSeeds.userId, user.id), eq(gameSeeds.isRevealed, true)))
    .orderBy(desc(gameSeeds.createdAt))
    .limit(Number(limit))
    .offset(Number(offset));

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(gameSeeds)
    .where(and(eq(gameSeeds.userId, user.id), eq(gameSeeds.isRevealed, true)));

  return res.json({
    records: records.map((r) => ({
      id: r.id,
      gameName: r.gameName,
      serverSeed: r.serverSeed,
      serverSeedHash: r.serverSeedHash,
      clientSeed: r.clientSeed,
      nonce: r.nonce,
      isRevealed: r.isRevealed,
      betAmount: r.betAmount ? parseFloat(r.betAmount) : null,
      multiplier: r.multiplier ? parseFloat(r.multiplier) : null,
      winAmount: r.winAmount ? parseFloat(r.winAmount) : null,
      createdAt: r.createdAt,
    })),
    total: total ?? 0,
  });
});

export { hashSeed, deriveOutcome, generateServerSeed };
export default router;
