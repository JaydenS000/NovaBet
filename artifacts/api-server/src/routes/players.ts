import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { UpdateProfileBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { getUserFromRequest } from "./auth";

const router = Router();

router.get("/players/me", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  return res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    totalWagered: parseFloat(user.totalWagered ?? "0"),
    totalDeposited: parseFloat(user.totalDeposited ?? "0"),
    totalWithdrawn: parseFloat(user.totalWithdrawn ?? "0"),
    gamesPlayed: user.gamesPlayed ?? 0,
    vipTier: user.vipTier ?? "bronze",
  });
});

router.patch("/players/me", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const body = UpdateProfileBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid input" });

  const updates: any = {};
  if (body.data.username) updates.username = body.data.username;
  if (body.data.avatarUrl) updates.avatarUrl = body.data.avatarUrl;

  const [updated] = await db.update(usersTable).set(updates).where(eq(usersTable.id, user.id)).returning();

  return res.json({
    id: updated.id,
    username: updated.username,
    email: updated.email,
    role: updated.role,
    avatarUrl: updated.avatarUrl,
    createdAt: updated.createdAt,
    totalWagered: parseFloat(updated.totalWagered ?? "0"),
    totalDeposited: parseFloat(updated.totalDeposited ?? "0"),
    totalWithdrawn: parseFloat(updated.totalWithdrawn ?? "0"),
    gamesPlayed: updated.gamesPlayed ?? 0,
    vipTier: updated.vipTier ?? "bronze",
  });
});

export default router;
