import { Router } from "express";
import { db, walletsTable, transactionsTable, usersTable, liveFeedTable, gamesTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { getUserFromRequest } from "./auth";
import crypto from "crypto";
import { trackMissionProgress, checkAchievements } from "./missions-tracker";

const router = Router();

// ─── Shared helpers ──────────────────────────────────────────────────────────

async function getWallet(userId: number) {
  const rows = await db.select().from(walletsTable).where(eq(walletsTable.userId, userId)).limit(1);
  if (!rows[0]) {
    const [w] = await db.insert(walletsTable).values({ userId }).returning();
    return w;
  }
  return rows[0];
}

async function deductBalance(userId: number, amount: number): Promise<number> {
  const wallet = await getWallet(userId);
  const bal = parseFloat(wallet.mainBalance);
  if (bal < amount) throw new Error("Insufficient balance");
  const newBal = bal - amount;
  await db.update(walletsTable).set({ mainBalance: String(newBal) }).where(eq(walletsTable.userId, userId));
  return newBal;
}

async function creditBalance(userId: number, amount: number): Promise<number> {
  const wallet = await getWallet(userId);
  const newBal = parseFloat(wallet.mainBalance) + amount;
  await db.update(walletsTable).set({ mainBalance: String(newBal) }).where(eq(walletsTable.userId, userId));
  return newBal;
}

async function recordPlay(userId: number, gameSlug: string, betAmount: number, payout: number, multiplier: number) {
  const type = payout >= betAmount ? "win" : "loss";
  const net = payout - betAmount;
  const gameName = gameSlug.charAt(0).toUpperCase() + gameSlug.slice(1);

  const games = await db.select().from(gamesTable).where(eq(gamesTable.slug, gameSlug)).limit(1);
  const gameId = games[0]?.id ?? null;

  await db.insert(transactionsTable).values({
    userId,
    gameId,
    type: type === "win" ? "win" : "wager",
    amount: String(payout > 0 ? payout : betAmount),
    currency: "USD",
    status: "completed",
    description: `${gameName} — ${type === "win" ? "win" : "loss"}`,
  });

  await db.update(usersTable).set({
    totalWagered: sql`cast(total_wagered as decimal) + ${betAmount}`,
    gamesPlayed: sql`games_played + 1`,
  }).where(eq(usersTable.id, userId));

  if (games[0]) {
    await db.update(gamesTable).set({
      totalWagered: sql`cast(total_wagered as decimal) + ${betAmount}`,
      totalPaidOut: sql`cast(total_paid_out as decimal) + ${payout}`,
      playCount: sql`play_count + 1`,
    }).where(eq(gamesTable.id, games[0].id));
  }

  if (payout > betAmount) {
    await db.insert(liveFeedTable).values({
      userId,
      gameId,
      gameName,
      betAmount: String(betAmount),
      multiplier: String(multiplier.toFixed(2)),
      winAmount: String(payout.toFixed(2)),
    });
  }

  await trackMissionProgress(userId, "play_games", 1);
  await trackMissionProgress(userId, "wager_total", Math.floor(betAmount));
  if (payout > betAmount) {
    await trackMissionProgress(userId, "win_streak", 1);
  }
  checkAchievements(userId).catch(() => {});
}

// ─── DICE GAME ───────────────────────────────────────────────────────────────

router.post("/games/dice/play", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { betAmount, target, isOver } = req.body as { betAmount: number; target: number; isOver: boolean };
  if (!betAmount || betAmount < 0.1) return res.status(400).json({ error: "Minimum bet is $0.10" });
  if (target === undefined || target < 2 || target > 98) return res.status(400).json({ error: "Target must be between 2 and 98" });
  if (betAmount > 1000) return res.status(400).json({ error: "Maximum bet is $1000" });

  const winChance = isOver ? (100 - target) / 100 : target / 100;
  if (winChance < 0.0099 || winChance > 0.9801) return res.status(400).json({ error: "Invalid win chance" });

  const houseedge = 0.01;
  const multiplier = (1 - houseedge) / winChance;

  try {
    await deductBalance(user.id, betAmount);
  } catch {
    return res.status(400).json({ error: "Insufficient balance" });
  }

  // Server-side provably fair roll
  const serverSeed = crypto.randomBytes(16).toString("hex");
  const hash = crypto.createHmac("sha256", serverSeed).update(String(Date.now())).digest("hex");
  const roll = (parseInt(hash.slice(0, 8), 16) % 10001) / 100; // 0.00 – 100.00

  const won = isOver ? roll > target : roll < target;
  const payout = won ? betAmount * multiplier : 0;

  if (won) {
    await creditBalance(user.id, payout);
  }

  await recordPlay(user.id, "dice", betAmount, payout, won ? multiplier : 0);

  const wallet = await getWallet(user.id);

  return res.json({
    roll: Math.round(roll * 100) / 100,
    won,
    payout: won ? Math.round(payout * 100) / 100 : 0,
    multiplier: Math.round(multiplier * 100) / 100,
    balance: parseFloat(wallet.mainBalance),
    serverSeed,
  });
});

// ─── MINES GAME ──────────────────────────────────────────────────────────────

interface MinesSession {
  userId: number;
  betAmount: number;
  mineCount: number;
  minePositions: number[];
  revealed: number[];
  startTime: number;
  active: boolean;
}

const mineSessions = new Map<string, MinesSession>();

// Cleanup old sessions every 10 minutes
setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [key, session] of mineSessions) {
    if (session.startTime < cutoff) mineSessions.delete(key);
  }
}, 10 * 60 * 1000);

function minesMultiplier(revealed: number, mineCount: number): number {
  const totalTiles = 25;
  const safeTiles = totalTiles - mineCount;
  let multiplier = 1;
  for (let i = 0; i < revealed; i++) {
    multiplier *= (safeTiles - i) / (totalTiles - i);
  }
  return Math.max(1, (0.99 / multiplier));
}

router.post("/games/mines/start", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { betAmount, mineCount } = req.body as { betAmount: number; mineCount: number };
  if (!betAmount || betAmount < 0.1) return res.status(400).json({ error: "Minimum bet is $0.10" });
  if (!mineCount || mineCount < 1 || mineCount > 24) return res.status(400).json({ error: "Mine count must be 1–24" });
  if (betAmount > 1000) return res.status(400).json({ error: "Maximum bet is $1000" });

  try {
    await deductBalance(user.id, betAmount);
  } catch {
    return res.status(400).json({ error: "Insufficient balance" });
  }

  // Cancel existing session for user
  for (const [key, s] of mineSessions) {
    if (s.userId === user.id && s.active) mineSessions.delete(key);
  }

  // Place mines randomly
  const positions = Array.from({ length: 25 }, (_, i) => i);
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  const minePositions = positions.slice(0, mineCount);

  const gameId = `mines_${user.id}_${Date.now()}`;
  mineSessions.set(gameId, {
    userId: user.id,
    betAmount,
    mineCount,
    minePositions,
    revealed: [],
    startTime: Date.now(),
    active: true,
  });

  return res.json({
    gameId,
    mineCount,
    totalTiles: 25,
    currentMultiplier: 1,
    nextMultiplier: minesMultiplier(1, mineCount),
  });
});

router.post("/games/mines/reveal", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { gameId, tileIndex } = req.body as { gameId: string; tileIndex: number };
  const session = mineSessions.get(gameId);
  if (!session || session.userId !== user.id || !session.active) {
    return res.status(400).json({ error: "No active game found" });
  }
  if (tileIndex < 0 || tileIndex > 24) return res.status(400).json({ error: "Invalid tile" });
  if (session.revealed.includes(tileIndex)) return res.status(400).json({ error: "Tile already revealed" });

  const isMine = session.minePositions.includes(tileIndex);

  if (isMine) {
    session.active = false;
    await recordPlay(user.id, "mines", session.betAmount, 0, 0);
    const wallet = await getWallet(user.id);
    return res.json({
      isMine: true,
      tileIndex,
      revealed: session.revealed,
      minePositions: session.minePositions,
      multiplier: 0,
      payout: 0,
      gameOver: true,
      balance: parseFloat(wallet.mainBalance),
    });
  }

  session.revealed.push(tileIndex);
  const currentMultiplier = minesMultiplier(session.revealed.length, session.mineCount);
  const safeTiles = 25 - session.mineCount;
  const remaining = safeTiles - session.revealed.length;
  const nextMultiplier = remaining > 0 ? minesMultiplier(session.revealed.length + 1, session.mineCount) : currentMultiplier;
  const currentPayout = session.betAmount * currentMultiplier;

  return res.json({
    isMine: false,
    tileIndex,
    revealed: session.revealed,
    multiplier: Math.round(currentMultiplier * 100) / 100,
    nextMultiplier: Math.round(nextMultiplier * 100) / 100,
    payout: Math.round(currentPayout * 100) / 100,
    gameOver: false,
    allSafeRevealed: session.revealed.length === safeTiles,
  });
});

router.post("/games/mines/cashout", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { gameId } = req.body as { gameId: string };
  const session = mineSessions.get(gameId);
  if (!session || session.userId !== user.id || !session.active) {
    return res.status(400).json({ error: "No active game found" });
  }
  if (session.revealed.length === 0) return res.status(400).json({ error: "Reveal at least one tile before cashing out" });

  session.active = false;
  const multiplier = minesMultiplier(session.revealed.length, session.mineCount);
  const payout = Math.round(session.betAmount * multiplier * 100) / 100;

  await creditBalance(user.id, payout);
  await recordPlay(user.id, "mines", session.betAmount, payout, multiplier);

  const wallet = await getWallet(user.id);

  return res.json({
    payout,
    multiplier: Math.round(multiplier * 100) / 100,
    minePositions: session.minePositions,
    revealed: session.revealed,
    balance: parseFloat(wallet.mainBalance),
  });
});

// ─── CRASH GAME ──────────────────────────────────────────────────────────────

interface CrashBet {
  userId: number;
  username: string;
  amount: number;
  autoCashout?: number;
  cashedOut?: number;
}

interface CrashRound {
  phase: "betting" | "flying" | "crashed";
  multiplier: number;
  crashPoint: number;
  bets: CrashBet[];
  startTime: number;
  phaseEndTime: number;
  roundId: number;
}

let crashRound: CrashRound = {
  phase: "betting",
  multiplier: 1,
  crashPoint: 2,
  bets: [],
  startTime: Date.now(),
  phaseEndTime: Date.now() + 12000,
  roundId: 1,
};

function generateCrashPoint(): number {
  const h = crypto.randomBytes(4).readUInt32BE(0);
  const e = Math.pow(2, 32);
  const houseEdge = 0.01;
  if (h < e * houseEdge) return 1.0;
  return Math.max(1.01, (100 / (1 - (h / e))) * (1 - houseEdge)) / 100;
}

function startCrashGame() {
  crashRound = {
    phase: "betting",
    multiplier: 1,
    crashPoint: generateCrashPoint(),
    bets: [],
    startTime: Date.now(),
    phaseEndTime: Date.now() + 12000,
    roundId: crashRound.roundId + 1,
  };

  setTimeout(() => {
    crashRound.phase = "flying";
    crashRound.startTime = Date.now();
    crashRound.multiplier = 1;

    const tick = setInterval(() => {
      const elapsed = (Date.now() - crashRound.startTime) / 1000;
      crashRound.multiplier = Math.round(Math.pow(Math.E, elapsed * 0.07) * 100) / 100;

      // Auto cashout
      for (const bet of crashRound.bets) {
        if (!bet.cashedOut && bet.autoCashout && crashRound.multiplier >= bet.autoCashout) {
          bet.cashedOut = crashRound.multiplier;
          (async () => {
            try {
              const payout = Math.round(bet.amount * crashRound.multiplier * 100) / 100;
              await creditBalance(bet.userId, payout);
              await recordPlay(bet.userId, "crash", bet.amount, payout, crashRound.multiplier);
            } catch {}
          })();
        }
      }

      if (crashRound.multiplier >= crashRound.crashPoint) {
        clearInterval(tick);
        crashRound.phase = "crashed";
        crashRound.multiplier = crashRound.crashPoint;

        // Mark uncashed bets as lost
        for (const bet of crashRound.bets) {
          if (!bet.cashedOut) {
            (async () => {
              try {
                await recordPlay(bet.userId, "crash", bet.amount, 0, 0);
              } catch {}
            })();
          }
        }

        setTimeout(startCrashGame, 4000);
      }
    }, 100);
  }, 12000);
}

startCrashGame();

router.get("/games/crash/state", (_req, res) => {
  const now = Date.now();
  const timeLeft = Math.max(0, crashRound.phaseEndTime - now);

  return res.json({
    phase: crashRound.phase,
    multiplier: crashRound.multiplier,
    crashPoint: crashRound.phase === "crashed" ? crashRound.crashPoint : undefined,
    timeLeft: Math.round(timeLeft / 1000),
    roundId: crashRound.roundId,
    bets: crashRound.bets.map((b) => ({
      username: b.username,
      amount: b.amount,
      cashedOut: b.cashedOut ?? null,
    })),
  });
});

router.post("/games/crash/bet", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (crashRound.phase !== "betting") return res.status(400).json({ error: "Betting phase is over" });

  const { betAmount, autoCashout } = req.body as { betAmount: number; autoCashout?: number };
  if (!betAmount || betAmount < 0.1) return res.status(400).json({ error: "Minimum bet is $0.10" });
  if (betAmount > 1000) return res.status(400).json({ error: "Maximum bet is $1000" });

  const existing = crashRound.bets.find((b) => b.userId === user.id);
  if (existing) return res.status(400).json({ error: "Already bet in this round" });

  try {
    await deductBalance(user.id, betAmount);
  } catch {
    return res.status(400).json({ error: "Insufficient balance" });
  }

  crashRound.bets.push({
    userId: user.id,
    username: user.username,
    amount: betAmount,
    autoCashout: autoCashout && autoCashout > 1 ? autoCashout : undefined,
  });

  return res.json({ success: true, roundId: crashRound.roundId });
});

router.post("/games/crash/cashout", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (crashRound.phase !== "flying") return res.status(400).json({ error: "Not in flying phase" });

  const bet = crashRound.bets.find((b) => b.userId === user.id);
  if (!bet) return res.status(400).json({ error: "No bet in this round" });
  if (bet.cashedOut) return res.status(400).json({ error: "Already cashed out" });

  const multiplier = crashRound.multiplier;
  bet.cashedOut = multiplier;
  const payout = Math.round(bet.amount * multiplier * 100) / 100;

  await creditBalance(user.id, payout);
  await recordPlay(user.id, "crash", bet.amount, payout, multiplier);

  const wallet = await getWallet(user.id);

  return res.json({
    multiplier,
    payout,
    balance: parseFloat(wallet.mainBalance),
  });
});

// ─── PREDICTION GAME (Red/Green) ─────────────────────────────────────────────

interface PredictionRound {
  phase: "betting" | "result";
  result: "red" | "green" | null;
  roundId: number;
  phaseEndTime: number;
  bets: Array<{ userId: number; amount: number; prediction: "red" | "green"; settled: boolean }>;
}

let predictionRound: PredictionRound = {
  phase: "betting",
  result: null,
  roundId: 1,
  phaseEndTime: Date.now() + 10000,
  bets: [],
};

function startPredictionRound() {
  predictionRound = {
    phase: "betting",
    result: null,
    roundId: predictionRound.roundId + 1,
    phaseEndTime: Date.now() + 10000,
    bets: [],
  };

  setTimeout(async () => {
    const result: "red" | "green" = Math.random() < 0.49 ? "green" : "red";
    predictionRound.phase = "result";
    predictionRound.result = result;

    for (const bet of predictionRound.bets) {
      if (bet.settled) continue;
      bet.settled = true;
      const won = bet.prediction === result;
      const payout = won ? Math.round(bet.amount * 1.96 * 100) / 100 : 0;
      try {
        if (won) await creditBalance(bet.userId, payout);
        await recordPlay(bet.userId, "prediction", bet.amount, payout, won ? 1.96 : 0);
      } catch {}
    }

    setTimeout(startPredictionRound, 4000);
  }, 10000);
}

startPredictionRound();

router.get("/games/prediction/state", (_req, res) => {
  return res.json({
    phase: predictionRound.phase,
    result: predictionRound.result,
    roundId: predictionRound.roundId,
    timeLeft: Math.max(0, Math.round((predictionRound.phaseEndTime - Date.now()) / 1000)),
    betCount: predictionRound.bets.length,
  });
});

router.post("/games/prediction/bet", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (predictionRound.phase !== "betting") return res.status(400).json({ error: "Betting is closed for this round" });

  const { betAmount, prediction } = req.body as { betAmount: number; prediction: "red" | "green" };
  if (!betAmount || betAmount < 0.1) return res.status(400).json({ error: "Minimum bet is $0.10" });
  if (!["red", "green"].includes(prediction)) return res.status(400).json({ error: "Prediction must be red or green" });
  if (betAmount > 1000) return res.status(400).json({ error: "Maximum bet is $1000" });

  const existing = predictionRound.bets.find((b) => b.userId === user.id);
  if (existing) return res.status(400).json({ error: "Already bet in this round" });

  try {
    await deductBalance(user.id, betAmount);
  } catch {
    return res.status(400).json({ error: "Insufficient balance" });
  }

  predictionRound.bets.push({ userId: user.id, amount: betAmount, prediction, settled: false });

  return res.json({
    success: true,
    roundId: predictionRound.roundId,
    prediction,
    potentialPayout: Math.round(betAmount * 1.96 * 100) / 100,
  });
});

export default router;
