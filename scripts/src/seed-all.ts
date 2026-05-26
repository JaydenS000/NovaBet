import { db, usersTable, walletsTable, gamesTable, bonusesTable, promoCodesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { createHash } from "crypto";

function hashPassword(password: string): string {
  return createHash("sha256").update(password + "casino_salt").digest("hex");
}

async function seedAll() {
  console.log("Starting full database seed...");

  // === USERS ===
  const [existingUser] = await db.select().from(usersTable).limit(1);
  if (!existingUser) {
    console.log("Seeding users...");
    const passwordHash = hashPassword("123");

    const users = await db.insert(usersTable).values([
      {
        username: "admin",
        email: "admin@novabet.com",
        passwordHash,
        role: "super_admin",
        status: "active",
        vipTier: "platinum",
        vipPoints: "50000",
        totalWagered: "250000",
        totalDeposited: "10000",
        totalWithdrawn: "5000",
        gamesPlayed: 1250,
        country: "US",
      },
      {
        username: "cryptoking",
        email: "cryptoking@example.com",
        passwordHash,
        role: "player",
        status: "active",
        vipTier: "platinum",
        vipPoints: "42500",
        totalWagered: "180000",
        totalDeposited: "25000",
        totalWithdrawn: "18000",
        gamesPlayed: 820,
        country: "CA",
      },
      {
        username: "luckystrike",
        email: "luckystrike@example.com",
        passwordHash,
        role: "player",
        status: "active",
        vipTier: "gold",
        vipPoints: "18200",
        totalWagered: "62000",
        totalDeposited: "8000",
        totalWithdrawn: "3500",
        gamesPlayed: 410,
        country: "GB",
      },
      {
        username: "highroller",
        email: "highroller@example.com",
        passwordHash,
        role: "player",
        status: "active",
        vipTier: "gold",
        vipPoints: "21000",
        totalWagered: "95000",
        totalDeposited: "30000",
        totalWithdrawn: "22000",
        gamesPlayed: 630,
        country: "AU",
      },
    ]).returning();

    for (const user of users) {
      const balances: Record<string, string> = {
        admin: "5000",
        cryptoking: "12450.75",
        luckystrike: "2800.50",
        highroller: "8750.00",
      };
      await db.insert(walletsTable).values({
        userId: user.id,
        mainBalance: balances[user.username] ?? "1000",
        bonusBalance: "0",
        lockedBalance: "0",
        cashbackBalance: "0",
        currency: "USD",
      });
    }
    console.log(`Seeded ${users.length} users with wallets.`);
  } else {
    console.log("Users already seeded, skipping.");
  }

  // === GAMES ===
  const [existingGame] = await db.select().from(gamesTable).limit(1);
  if (!existingGame) {
    console.log("Seeding games...");
    await db.insert(gamesTable).values([
      { name: "Nova Crash", slug: "nova-crash", category: "originals", provider: "NovaBet Originals", imageUrl: "https://images.unsplash.com/photo-1596838132731-3301c3fd4317?w=400&h=300&fit=crop", isFeatured: true, rtp: 97.0, description: "Watch the multiplier climb. Cash out before it crashes!", minBet: 0.1, maxBet: 5000, playCount: 45820 },
      { name: "Nova Dice", slug: "nova-dice", category: "originals", provider: "NovaBet Originals", imageUrl: "https://images.unsplash.com/photo-1518098268026-4e89f1a2cd8e?w=400&h=300&fit=crop", isFeatured: true, rtp: 99.0, description: "Predict whether the dice roll will be over or under your target.", minBet: 0.1, maxBet: 10000, playCount: 62400 },
      { name: "Nova Mines", slug: "nova-mines", category: "originals", provider: "NovaBet Originals", imageUrl: "https://images.unsplash.com/photo-1612404730960-5c71577fca11?w=400&h=300&fit=crop", isFeatured: false, rtp: 97.5, description: "Navigate the minefield and multiply your wins.", minBet: 0.1, maxBet: 2000, playCount: 38900 },
      { name: "Nova Plinko", slug: "nova-plinko", category: "originals", provider: "NovaBet Originals", imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop", isFeatured: false, rtp: 97.0, description: "Drop the ball and watch it bounce to multipliers.", minBet: 0.1, maxBet: 5000, playCount: 29100 },
      { name: "Nova Wheel", slug: "nova-wheel", category: "originals", provider: "NovaBet Originals", imageUrl: "https://images.unsplash.com/photo-1509741102003-ca64bfe5e0b5?w=400&h=300&fit=crop", isFeatured: false, rtp: 97.8, description: "Spin the wheel of fortune for massive multipliers.", minBet: 0.5, maxBet: 1000, playCount: 21500 },
      { name: "Aztec Gold", slug: "aztec-gold", category: "slots", provider: "PragmaticPlay", imageUrl: "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=400&h=300&fit=crop", isFeatured: true, rtp: 96.5, description: "Explore ancient temples for legendary wins.", minBet: 0.2, maxBet: 200, playCount: 98200 },
      { name: "Lucky Dragon", slug: "lucky-dragon", category: "slots", provider: "PragmaticPlay", imageUrl: "https://images.unsplash.com/photo-1605870445919-838d190e8e1b?w=400&h=300&fit=crop", isFeatured: false, rtp: 96.0, description: "Journey to the Far East for fortune and luck.", minBet: 0.2, maxBet: 400, playCount: 75600 },
      { name: "Space Fortune", slug: "space-fortune", category: "slots", provider: "Evolution", imageUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&h=300&fit=crop", isFeatured: false, rtp: 95.8, description: "Blast off into cosmic wins among the stars.", minBet: 0.1, maxBet: 500, playCount: 51300 },
      { name: "Wild West Gold", slug: "wild-west-gold", category: "slots", provider: "PragmaticPlay", imageUrl: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=400&h=300&fit=crop", isFeatured: false, rtp: 96.5, description: "Saddle up for wild west wins.", minBet: 0.25, maxBet: 250, playCount: 38900 },
      { name: "Gates of Olympus", slug: "gates-of-olympus", category: "slots", provider: "PragmaticPlay", imageUrl: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400&h=300&fit=crop", isFeatured: true, rtp: 96.5, description: "Enter the realm of the gods for divine multipliers.", minBet: 0.2, maxBet: 1000, playCount: 120500 },
      { name: "Sweet Bonanza", slug: "sweet-bonanza", category: "slots", provider: "PragmaticPlay", imageUrl: "https://images.unsplash.com/photo-1531928351158-2f736078e0a1?w=400&h=300&fit=crop", isFeatured: false, rtp: 96.5, description: "Candy-coated wins in this tumbling reels slot.", minBet: 0.2, maxBet: 200, playCount: 89400 },
      { name: "Live Blackjack VIP", slug: "live-blackjack-vip", category: "live", provider: "Evolution", imageUrl: "https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?w=400&h=300&fit=crop", isFeatured: true, rtp: 99.5, description: "Beat the dealer at our premium VIP tables.", minBet: 25, maxBet: 50000, playCount: 67800 },
      { name: "Lightning Roulette", slug: "lightning-roulette", category: "live", provider: "Evolution", imageUrl: "https://images.unsplash.com/photo-1609710228159-0fa9bd7c0827?w=400&h=300&fit=crop", isFeatured: true, rtp: 97.3, description: "Lightning strikes for up to 500x multipliers.", minBet: 0.5, maxBet: 10000, playCount: 104200 },
      { name: "Live Baccarat", slug: "live-baccarat", category: "live", provider: "Evolution", imageUrl: "https://images.unsplash.com/photo-1518895312237-a9e23508077d?w=400&h=300&fit=crop", isFeatured: false, rtp: 98.9, description: "Classic baccarat with live dealers.", minBet: 5, maxBet: 25000, playCount: 45600 },
      { name: "Crazy Time", slug: "crazy-time", category: "live", provider: "Evolution", imageUrl: "https://images.unsplash.com/photo-1492136344046-866c85e0bf04?w=400&h=300&fit=crop", isFeatured: true, rtp: 96.08, description: "The most entertaining game show in the casino.", minBet: 0.1, maxBet: 2000, playCount: 156000 },
    ]);
    console.log("Seeded 15 games.");
  } else {
    console.log("Games already seeded, skipping.");
  }

  // === BONUSES ===
  const [existingBonus] = await db.select().from(bonusesTable).limit(1);
  if (!existingBonus) {
    console.log("Seeding bonuses...");
    await db.insert(bonusesTable).values([
      { name: "Welcome Bonus", description: "100% match on your first deposit up to $500. Start your journey with double the funds!", type: "deposit", value: 100, minDeposit: 20, wageringRequirement: 35, isActive: true },
      { name: "Weekend Reload", description: "50% match every weekend up to $200. Keep the momentum going!", type: "deposit", value: 50, minDeposit: 10, wageringRequirement: 25, isActive: true },
      { name: "Free Play Bonus", description: "$25 free play credited instantly. No deposit required!", type: "flat", value: 25, minDeposit: 0, wageringRequirement: 20, isActive: true },
      { name: "High Roller Bonus", description: "75% match on deposits over $500 up to $1000. For serious players only.", type: "deposit", value: 75, minDeposit: 500, wageringRequirement: 30, isActive: true },
    ]);
    console.log("Seeded 4 bonuses.");
  } else {
    console.log("Bonuses already seeded, skipping.");
  }

  // === PROMO CODES ===
  const [existingPromo] = await db.select().from(promoCodesTable).limit(1);
  if (!existingPromo) {
    console.log("Seeding promo codes...");
    await db.insert(promoCodesTable).values([
      { code: "WELCOME100", description: "$100 free cash for new players", rewardType: "cash", rewardAmount: 100, maxUses: 500, isActive: true },
      { code: "NOVABET50", description: "$50 bonus cash", rewardType: "cash", rewardAmount: 50, maxUses: 1000, isActive: true },
      { code: "SPORTS25", description: "$25 sportsbook credit", rewardType: "cash", rewardAmount: 25, maxUses: 200, isActive: true },
      { code: "VIP2025", description: "$200 VIP bonus", rewardType: "cash", rewardAmount: 200, maxUses: 50, isActive: true },
      { code: "RELOAD10", description: "$10 reload bonus", rewardType: "cash", rewardAmount: 10, maxUses: null, isActive: true },
    ]);
    console.log("Seeded promo codes.");
  } else {
    console.log("Promo codes already seeded, skipping.");
  }

  console.log("Seed complete!");
  process.exit(0);
}

seedAll().catch(err => { console.error(err); process.exit(1); });
