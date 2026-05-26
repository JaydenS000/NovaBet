import { db, missionsTable, userMissionsTable, achievementsTable, userAchievementsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export type MissionType = "play_games" | "win_streak" | "place_bet" | "wager_total" | "chat_messages";

export async function trackMissionProgress(
  userId: number,
  type: MissionType,
  increment: number = 1,
): Promise<void> {
  try {
    const missions = await db.select().from(missionsTable)
      .where(and(eq(missionsTable.type, type), eq(missionsTable.isActive, true)));

    if (!missions.length) return;

    const now = new Date();

    for (const mission of missions) {
      const [um] = await db.select().from(userMissionsTable)
        .where(and(
          eq(userMissionsTable.userId, userId),
          eq(userMissionsTable.missionId, mission.id),
        )).limit(1);

      if (!um) {
        const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        await db.insert(userMissionsTable).values({
          userId,
          missionId: mission.id,
          progress: Math.min(increment, mission.target),
          status: increment >= mission.target ? "completed" : "active",
          expiresAt,
        });
        continue;
      }

      if (um.status === "completed" || um.status === "claimed") continue;

      if (um.expiresAt && um.expiresAt < now) {
        const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        await db.update(userMissionsTable)
          .set({ progress: Math.min(increment, mission.target), status: increment >= mission.target ? "completed" : "active", expiresAt })
          .where(eq(userMissionsTable.id, um.id));
        continue;
      }

      const newProgress = Math.min(um.progress + increment, mission.target);
      const newStatus = newProgress >= mission.target ? "completed" : "active";

      await db.update(userMissionsTable)
        .set({ progress: newProgress, status: newStatus })
        .where(eq(userMissionsTable.id, um.id));
    }
  } catch {
  }
}

export async function checkAchievements(userId: number): Promise<void> {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) return;

    const achievements = await db.select().from(achievementsTable);
    const unlocked = await db.select().from(userAchievementsTable)
      .where(eq(userAchievementsTable.userId, userId));
    const unlockedIds = new Set(unlocked.map((u) => u.achievementId));

    for (const achievement of achievements) {
      if (unlockedIds.has(achievement.id)) continue;

      let met = false;
      const val = achievement.conditionValue;

      switch (achievement.condition) {
        case "games_played":
          met = (user.gamesPlayed ?? 0) >= val;
          break;
        case "total_wagered":
          met = parseFloat(user.totalWagered ?? "0") >= val;
          break;
        default:
          break;
      }

      if (met) {
        await db.insert(userAchievementsTable).values({ userId, achievementId: achievement.id }).catch(() => {});
      }
    }
  } catch {
  }
}
