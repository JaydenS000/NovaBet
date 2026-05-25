import { Router } from "express";
import { db, bonusesTable, playerBonusesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getUserFromRequest } from "./auth";

const router = Router();

router.get("/bonuses", async (req, res) => {
  const bonuses = await db.select().from(bonusesTable).where(eq(bonusesTable.isActive, true));
  return res.json(bonuses.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    type: b.type,
    value: b.value,
    minDeposit: b.minDeposit,
    wageringRequirement: b.wageringRequirement,
    isActive: b.isActive,
    expiresAt: b.expiresAt,
  })));
});

router.get("/bonuses/active", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const playerBonuses = await db
    .select({ pb: playerBonusesTable, b: bonusesTable })
    .from(playerBonusesTable)
    .innerJoin(bonusesTable, eq(playerBonusesTable.bonusId, bonusesTable.id))
    .where(and(eq(playerBonusesTable.userId, user.id), eq(playerBonusesTable.status, "active")));

  return res.json(playerBonuses.map(({ pb, b }) => ({
    id: pb.id,
    bonusId: pb.bonusId,
    bonusName: b.name,
    amount: parseFloat(pb.amount),
    wageredAmount: parseFloat(pb.wageredAmount),
    wageringRequired: parseFloat(pb.wageringRequired),
    status: pb.status,
    claimedAt: pb.claimedAt,
    expiresAt: pb.expiresAt,
  })));
});

router.post("/bonuses/:id/claim", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const bonusId = Number(req.params.id);
  if (isNaN(bonusId)) return res.status(400).json({ error: "Invalid bonus ID" });

  const bonuses = await db.select().from(bonusesTable).where(eq(bonusesTable.id, bonusId)).limit(1);
  const bonus = bonuses[0];
  if (!bonus || !bonus.isActive) return res.status(404).json({ error: "Bonus not found" });

  const bonusAmount = bonus.value;
  const wageringRequired = bonusAmount * bonus.wageringRequirement;

  const [pb] = await db.insert(playerBonusesTable).values({
    userId: user.id,
    bonusId: bonus.id,
    amount: String(bonusAmount),
    wageredAmount: "0",
    wageringRequired: String(wageringRequired),
    status: "active",
    expiresAt: bonus.expiresAt,
  }).returning();

  return res.json({
    id: pb.id,
    bonusId: pb.bonusId,
    bonusName: bonus.name,
    amount: parseFloat(pb.amount),
    wageredAmount: parseFloat(pb.wageredAmount),
    wageringRequired: parseFloat(pb.wageringRequired),
    status: pb.status,
    claimedAt: pb.claimedAt,
    expiresAt: pb.expiresAt,
  });
});

export default router;
