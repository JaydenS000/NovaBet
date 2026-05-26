import { Router } from "express";
import { db, missionsTable, userMissionsTable, achievementsTable, userAchievementsTable, walletsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { getUserFromRequest } from "./auth";

const router = Router();

router.get("/missions", async (req, res) => {
  const user = await getUserFromRequest(req);

  const missions = await db.select().from(missionsTable).where(eq(missionsTable.isActive, true)).orderBy(missionsTable.sortOrder);

  if (!user) {
    return res.json(missions.map((m) => ({
      id: m.id, name: m.name, description: m.description, type: m.type,
      target: m.target, rewardType: m.rewardType, rewardAmount: parseFloat(m.rewardAmount),
      icon: m.icon, progress: 0, status: "active", expiresAt: null,
    })));
  }

  const userMissions = await db.select().from(userMissionsTable)
    .where(eq(userMissionsTable.userId, user.id));

  const now = new Date();
  const result = await Promise.all(missions.map(async (m) => {
    let um = userMissions.find((u) => u.missionId === m.id);
    if (!um) {
      const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const [created] = await db.insert(userMissionsTable).values({
        userId: user.id, missionId: m.id, progress: 0, status: "active", expiresAt,
      }).returning();
      um = created;
    }
    return {
      id: m.id, name: m.name, description: m.description, type: m.type,
      target: m.target, rewardType: m.rewardType, rewardAmount: parseFloat(m.rewardAmount),
      icon: m.icon, progress: um.progress, status: um.status, expiresAt: um.expiresAt,
    };
  }));

  return res.json(result);
});

router.post("/missions/:id/claim", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const missionId = parseInt(req.params.id, 10);
  const [mission] = await db.select().from(missionsTable).where(eq(missionsTable.id, missionId)).limit(1);
  if (!mission) return res.status(404).json({ error: "Mission not found" });

  const [um] = await db.select().from(userMissionsTable)
    .where(and(eq(userMissionsTable.userId, user.id), eq(userMissionsTable.missionId, missionId))).limit(1);

  if (!um) return res.status(400).json({ error: "Mission not started" });
  if (um.status === "claimed") return res.status(400).json({ error: "Already claimed" });
  if (um.progress < mission.target) return res.status(400).json({ error: "Mission not yet completed" });

  await db.update(userMissionsTable)
    .set({ status: "claimed", claimedAt: new Date() })
    .where(eq(userMissionsTable.id, um.id));

  if (mission.rewardType === "bonus" || mission.rewardType === "cash") {
    const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id)).limit(1);
    if (wallet) {
      const current = parseFloat(wallet.mainBalance);
      await db.update(walletsTable).set({ mainBalance: String(current + parseFloat(mission.rewardAmount)) })
        .where(eq(walletsTable.userId, user.id));
    }
  }

  return res.json({
    success: true,
    message: `Claimed ${mission.rewardType === "cash" ? "$" : ""}${mission.rewardAmount} reward!`,
    rewardType: mission.rewardType,
    rewardAmount: parseFloat(mission.rewardAmount),
  });
});

router.get("/achievements", async (req, res) => {
  const user = await getUserFromRequest(req);

  const achievements = await db.select().from(achievementsTable).orderBy(achievementsTable.sortOrder);

  if (!user) {
    return res.json(achievements.map((a) => ({
      id: a.id, name: a.name, description: a.description, icon: a.icon,
      category: a.category, rarity: a.rarity, xpReward: a.xpReward,
      conditionValue: a.conditionValue, unlocked: false, unlockedAt: null,
    })));
  }

  const unlocked = await db.select().from(userAchievementsTable)
    .where(eq(userAchievementsTable.userId, user.id));

  return res.json(achievements.map((a) => {
    const ua = unlocked.find((u) => u.achievementId === a.id);
    return {
      id: a.id, name: a.name, description: a.description, icon: a.icon,
      category: a.category, rarity: a.rarity, xpReward: a.xpReward,
      conditionValue: a.conditionValue, unlocked: !!ua, unlockedAt: ua?.unlockedAt ?? null,
    };
  }));
});

export default router;
