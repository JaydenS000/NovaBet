import { db, usersTable, chatMessagesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seedChat() {
  const [existing] = await db.select().from(chatMessagesTable).limit(1);
  if (existing) { console.log("Chat already seeded."); process.exit(0); }

  const users = await db.select().from(usersTable);
  if (users.length === 0) { console.log("No users found — run seed-all first."); process.exit(1); }

  const userMap: Record<string, number> = {};
  for (const u of users) userMap[u.username] = u.id;

  const msgs = [
    { username: "cryptoking",   message: "Just hit 25x on Nova Crash! 🚀" },
    { username: "highroller",   message: "Lightning Roulette is insane tonight" },
    { username: "luckystrike",  message: "Anyone playing the Champions League match?" },
    { username: "admin",        message: "Weekend reload bonus is live — 50% up to $200!" },
    { username: "cryptoking",   message: "gg @highroller nice win bro" },
    { username: "luckystrike",  message: "Gates of Olympus just paid me 200x 😱" },
    { username: "highroller",   message: "VIP Platinum grind is real 💎" },
    { username: "cryptoking",   message: "What's everyone's fav game here?" },
    { username: "luckystrike",  message: "Nova Dice for me — best RTP in the house" },
    { username: "admin",        message: "New games dropping next week! Stay tuned 🎮" },
  ];

  let delay = 0;
  const now = Date.now();
  for (const m of msgs) {
    const userId = userMap[m.username];
    if (!userId) continue;
    const createdAt = new Date(now - (msgs.length - delay) * 120000);
    await db.insert(chatMessagesTable).values({ userId, message: m.message, createdAt });
    delay++;
  }

  console.log(`Seeded ${msgs.length} chat messages.`);
  process.exit(0);
}

seedChat().catch(err => { console.error(err); process.exit(1); });
