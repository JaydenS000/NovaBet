import { db, promoCodesTable, bonusesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seedPromos() {
  const [existing] = await db.select().from(promoCodesTable).limit(1);
  if (existing) { console.log("Promo codes already seeded."); process.exit(0); }

  const [welcomeBonus] = await db.select().from(bonusesTable).where(eq(bonusesTable.type, "welcome")).limit(1);

  await db.insert(promoCodesTable).values([
    { code: "WELCOME100", description: "$100 free cash for new players", rewardType: "cash", rewardAmount: 100, maxUses: 500, isActive: true },
    { code: "NOVABET50", description: "$50 bonus cash", rewardType: "cash", rewardAmount: 50, maxUses: 1000, isActive: true },
    { code: "SPORTS25", description: "$25 sportsbook credit", rewardType: "cash", rewardAmount: 25, maxUses: 200, isActive: true },
    { code: "VIP2025", description: "$200 VIP bonus", rewardType: "cash", rewardAmount: 200, maxUses: 50, isActive: true },
    { code: "RELOAD10", description: "10% reload bonus up to $10", rewardType: "cash", rewardAmount: 10, maxUses: null, isActive: true },
    ...(welcomeBonus ? [{ code: "BONUS2025", description: "Activate welcome bonus", rewardType: "bonus" as const, rewardAmount: welcomeBonus.value, bonusId: welcomeBonus.id, maxUses: 100, isActive: true }] : []),
  ]);

  console.log("Promo codes seeded.");
  process.exit(0);
}

seedPromos().catch(err => { console.error(err); process.exit(1); });
