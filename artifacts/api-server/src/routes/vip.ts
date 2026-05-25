import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getUserFromRequest } from "./auth";

const router = Router();

const VIP_TIERS = [
  { tier: 0, name: "Bronze", minPoints: 0, cashbackRate: 0.02, rakebackRate: 0.05, color: "#cd7f32", perks: ["2% cashback", "Weekly bonus", "Basic support"] },
  { tier: 1, name: "Silver", minPoints: 1000, cashbackRate: 0.05, rakebackRate: 0.08, color: "#c0c0c0", perks: ["5% cashback", "Reload bonuses", "Priority support", "Faster withdrawals"] },
  { tier: 2, name: "Gold", minPoints: 5000, cashbackRate: 0.08, rakebackRate: 0.12, color: "#ffd700", perks: ["8% cashback", "12% rakeback", "Custom bonuses", "Dedicated host", "24h withdrawals"] },
  { tier: 3, name: "Platinum", minPoints: 20000, cashbackRate: 0.12, rakebackRate: 0.18, color: "#e5e4e2", perks: ["12% cashback", "18% rakeback", "VIP events", "Personal manager", "Instant withdrawals"] },
  { tier: 4, name: "Diamond", minPoints: 100000, cashbackRate: 0.20, rakebackRate: 0.25, color: "#b9f2ff", perks: ["20% cashback", "25% rakeback", "Luxury gifts", "Exclusive events", "Top-tier support", "No withdrawal limits"] },
];

router.get("/vip/status", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const points = parseFloat(user.vipPoints ?? "0");
  const currentTierIndex = [...VIP_TIERS].reverse().findIndex((t) => points >= t.minPoints);
  const tier = VIP_TIERS[VIP_TIERS.length - 1 - (currentTierIndex === -1 ? VIP_TIERS.length - 1 : currentTierIndex)];
  const nextTier = tier.tier < VIP_TIERS.length - 1 ? VIP_TIERS[tier.tier + 1] : null;

  return res.json({
    tier: tier.tier,
    tierName: tier.name,
    points,
    pointsToNextTier: nextTier ? nextTier.minPoints - points : 0,
    nextTierName: nextTier?.name ?? null,
    cashbackRate: tier.cashbackRate,
    rakebackRate: tier.rakebackRate,
    weeklyBonus: tier.tier * 25,
    monthlyBonus: tier.tier * 100,
  });
});

router.get("/vip/tiers", async (_req, res) => {
  return res.json(VIP_TIERS);
});

export default router;
