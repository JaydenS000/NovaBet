import { Router } from "express";
import { db, promoCodesTable, promoCodeUsesTable, walletsTable, transactionsTable, bonusesTable, playerBonusesTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { getUserFromRequest } from "./auth";

const router = Router();

router.post("/promo/redeem", async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { code } = req.body as { code: string };
  if (!code?.trim()) return res.status(400).json({ error: "Code required" });

  const [promo] = await db.select().from(promoCodesTable).where(eq(promoCodesTable.code, code.trim().toUpperCase())).limit(1);
  if (!promo || !promo.isActive) return res.status(404).json({ error: "Invalid or expired promo code" });

  if (promo.expiresAt && new Date() > promo.expiresAt) {
    return res.status(400).json({ error: "Promo code has expired" });
  }
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
    return res.status(400).json({ error: "Promo code usage limit reached" });
  }

  const [alreadyUsed] = await db.select().from(promoCodeUsesTable)
    .where(and(eq(promoCodeUsesTable.promoCodeId, promo.id), eq(promoCodeUsesTable.userId, user.id))).limit(1);
  if (alreadyUsed) return res.status(400).json({ error: "You have already used this promo code" });

  await db.insert(promoCodeUsesTable).values({ promoCodeId: promo.id, userId: user.id });
  await db.update(promoCodesTable).set({ usedCount: sql`used_count + 1` }).where(eq(promoCodesTable.id, promo.id));

  let rewardMessage = "";
  if (promo.rewardType === "cash" && promo.rewardAmount > 0) {
    const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id)).limit(1);
    if (wallet) {
      await db.update(walletsTable).set({ mainBalance: String(parseFloat(wallet.mainBalance) + promo.rewardAmount) }).where(eq(walletsTable.userId, user.id));
      await db.insert(transactionsTable).values({ userId: user.id, type: "promo", amount: String(promo.rewardAmount), currency: "USD", status: "completed", description: `Promo code: ${code}` });
    }
    rewardMessage = `$${promo.rewardAmount} added to your balance`;
  } else if (promo.rewardType === "bonus" && promo.bonusId) {
    const [bonus] = await db.select().from(bonusesTable).where(eq(bonusesTable.id, promo.bonusId)).limit(1);
    if (bonus) {
      const wageringRequired = bonus.value * bonus.wageringRequirement;
      await db.insert(playerBonusesTable).values({
        userId: user.id, bonusId: bonus.id, amount: String(bonus.value),
        wageredAmount: "0", wageringRequired: String(wageringRequired), status: "active",
      });
      const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, user.id)).limit(1);
      if (wallet) {
        await db.update(walletsTable).set({ bonusBalance: String(parseFloat(wallet.bonusBalance) + bonus.value) }).where(eq(walletsTable.userId, user.id));
      }
      rewardMessage = `${bonus.name} bonus ($${bonus.value}) activated`;
    }
  }

  return res.json({ success: true, message: rewardMessage || "Promo code redeemed!", rewardType: promo.rewardType, rewardAmount: promo.rewardAmount });
});

export default router;
