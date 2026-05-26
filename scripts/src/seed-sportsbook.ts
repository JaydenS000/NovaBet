import { db, sportsTable, leaguesTable, eventsTable, marketsTable, selectionsTable, missionsTable, achievementsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

function odds(v: number) { return String(v.toFixed(2)); }

async function seedSportsbook() {
  console.log("Seeding sportsbook…");

  const [existingSport] = await db.select().from(sportsTable).limit(1);
  if (existingSport) {
    console.log("Sportsbook already seeded, skipping.");
  } else {
    const sports = await db.insert(sportsTable).values([
      { name: "Football", slug: "football", icon: "⚽", sortOrder: 1 },
      { name: "Basketball", slug: "basketball", icon: "🏀", sortOrder: 2 },
      { name: "Tennis", slug: "tennis", icon: "🎾", sortOrder: 3 },
      { name: "Baseball", slug: "baseball", icon: "⚾", sortOrder: 4 },
      { name: "MMA", slug: "mma", icon: "🥊", sortOrder: 5 },
      { name: "Esports", slug: "esports", icon: "🎮", sortOrder: 6 },
    ]).returning();

    const footId = sports.find(s => s.slug === "football")!.id;
    const bballId = sports.find(s => s.slug === "basketball")!.id;
    const tennisId = sports.find(s => s.slug === "tennis")!.id;
    const mmId = sports.find(s => s.slug === "mma")!.id;
    const esportsId = sports.find(s => s.slug === "esports")!.id;

    const leagues = await db.insert(leaguesTable).values([
      { sportId: footId, name: "Premier League", country: "England" },
      { sportId: footId, name: "La Liga", country: "Spain" },
      { sportId: footId, name: "Champions League", country: "Europe" },
      { sportId: bballId, name: "NBA", country: "USA" },
      { sportId: bballId, name: "EuroLeague", country: "Europe" },
      { sportId: tennisId, name: "ATP Tour", country: "International" },
      { sportId: mmId, name: "UFC", country: "USA" },
      { sportId: esportsId, name: "CS2 Major", country: "International" },
      { sportId: esportsId, name: "League of Legends", country: "International" },
    ]).returning();

    const plId = leagues.find(l => l.name === "Premier League")!.id;
    const laligaId = leagues.find(l => l.name === "La Liga")!.id;
    const clId = leagues.find(l => l.name === "Champions League")!.id;
    const nbaId = leagues.find(l => l.name === "NBA")!.id;
    const atpId = leagues.find(l => l.name === "ATP Tour")!.id;
    const ufcId = leagues.find(l => l.name === "UFC")!.id;
    const cs2Id = leagues.find(l => l.name === "CS2 Major")!.id;

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const in2h = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const in4h = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const in6h = new Date(Date.now() + 6 * 60 * 60 * 1000);

    const events = await db.insert(eventsTable).values([
      { leagueId: plId, homeTeam: "Manchester City", awayTeam: "Arsenal", status: "upcoming", startTime: in2h },
      { leagueId: plId, homeTeam: "Liverpool", awayTeam: "Chelsea", status: "upcoming", startTime: in4h },
      { leagueId: plId, homeTeam: "Manchester United", awayTeam: "Tottenham", status: "live", startTime: new Date(Date.now() - 45 * 60 * 1000), homeScore: 1, awayScore: 0, minute: 47 },
      { leagueId: laligaId, homeTeam: "Real Madrid", awayTeam: "Barcelona", status: "upcoming", startTime: tomorrow },
      { leagueId: laligaId, homeTeam: "Atletico Madrid", awayTeam: "Sevilla", status: "upcoming", startTime: in6h },
      { leagueId: clId, homeTeam: "Bayern Munich", awayTeam: "Paris Saint-Germain", status: "upcoming", startTime: tomorrow },
      { leagueId: clId, homeTeam: "Inter Milan", awayTeam: "Borussia Dortmund", status: "live", startTime: new Date(Date.now() - 60 * 60 * 1000), homeScore: 2, awayScore: 1, minute: 62 },
      { leagueId: nbaId, homeTeam: "Los Angeles Lakers", awayTeam: "Boston Celtics", status: "upcoming", startTime: in4h },
      { leagueId: nbaId, homeTeam: "Golden State Warriors", awayTeam: "Miami Heat", status: "upcoming", startTime: in6h },
      { leagueId: atpId, homeTeam: "Djokovic", awayTeam: "Alcaraz", status: "upcoming", startTime: in2h },
      { leagueId: ufcId, homeTeam: "Jon Jones", awayTeam: "Stipe Miocic", status: "upcoming", startTime: tomorrow },
      { leagueId: cs2Id, homeTeam: "NaVi", awayTeam: "Team Vitality", status: "upcoming", startTime: in4h },
    ]).returning();

    for (const event of events) {
      const home = event.homeTeam.split(" ").pop()!;
      const away = event.awayTeam.split(" ").pop()!;

      const isClose = Math.random() > 0.5;
      const homeOdds = isClose ? (1.7 + Math.random() * 0.6) : (1.4 + Math.random() * 0.5);
      const awayOdds = isClose ? (1.7 + Math.random() * 0.6) : (2.5 + Math.random() * 1.5);
      const drawOdds = 3.0 + Math.random() * 0.8;

      const [market1x2] = await db.insert(marketsTable).values({
        eventId: event.id, name: "Match Result (1X2)", type: "1x2", isOpen: event.status !== "finished",
      }).returning();

      await db.insert(selectionsTable).values([
        { marketId: market1x2.id, name: home, odds: odds(homeOdds), isActive: true },
        { marketId: market1x2.id, name: "Draw", odds: odds(drawOdds), isActive: true },
        { marketId: market1x2.id, name: away, odds: odds(awayOdds), isActive: true },
      ]);

      const [overUnder] = await db.insert(marketsTable).values({
        eventId: event.id, name: "Total Goals (Over/Under 2.5)", type: "over_under", isOpen: true,
      }).returning();
      await db.insert(selectionsTable).values([
        { marketId: overUnder.id, name: "Over 2.5", odds: odds(1.7 + Math.random() * 0.4), isActive: true },
        { marketId: overUnder.id, name: "Under 2.5", odds: odds(1.9 + Math.random() * 0.4), isActive: true },
      ]);

      const [btts] = await db.insert(marketsTable).values({
        eventId: event.id, name: "Both Teams to Score", type: "btts", isOpen: true,
      }).returning();
      await db.insert(selectionsTable).values([
        { marketId: btts.id, name: "Yes", odds: odds(1.6 + Math.random() * 0.4), isActive: true },
        { marketId: btts.id, name: "No", odds: odds(1.9 + Math.random() * 0.5), isActive: true },
      ]);
    }

    console.log("Sportsbook seeded.");
  }

  const [existingMission] = await db.select().from(missionsTable).limit(1);
  if (existingMission) {
    console.log("Missions already seeded, skipping.");
  } else {
    await db.insert(missionsTable).values([
      { name: "Daily Spin", description: "Play any game 3 times today", type: "play_games", target: 3, rewardType: "bonus", rewardAmount: "5.00", icon: "🎰", sortOrder: 1 },
      { name: "Hot Streak", description: "Win 2 games in a row", type: "win_streak", target: 2, rewardType: "cash", rewardAmount: "10.00", icon: "🔥", sortOrder: 2 },
      { name: "Sports Bettor", description: "Place 1 sports bet", type: "place_bet", target: 1, rewardType: "bonus", rewardAmount: "5.00", icon: "⚽", sortOrder: 3 },
      { name: "High Roller", description: "Wager $100 total today", type: "wager_total", target: 100, rewardType: "cash", rewardAmount: "15.00", icon: "💎", sortOrder: 4 },
      { name: "Chat Buddy", description: "Send 5 messages in chat", type: "chat_messages", target: 5, rewardType: "bonus", rewardAmount: "3.00", icon: "💬", sortOrder: 5 },
    ]);

    await db.insert(achievementsTable).values([
      { name: "First Steps", description: "Place your first bet", icon: "🎯", category: "general", condition: "total_bets", conditionValue: 1, rarity: "common", xpReward: 100, sortOrder: 1 },
      { name: "Lucky Charm", description: "Win 10 games total", icon: "🍀", category: "casino", condition: "total_wins", conditionValue: 10, rarity: "common", xpReward: 250, sortOrder: 2 },
      { name: "High Roller", description: "Wager $1,000 total", icon: "💰", category: "casino", condition: "total_wagered", conditionValue: 1000, rarity: "uncommon", xpReward: 500, sortOrder: 3 },
      { name: "Sports Fan", description: "Place 10 sports bets", icon: "⚽", category: "sportsbook", condition: "sports_bets", conditionValue: 10, rarity: "uncommon", xpReward: 300, sortOrder: 4 },
      { name: "Accumulator King", description: "Win an accumulator bet", icon: "👑", category: "sportsbook", condition: "acca_wins", conditionValue: 1, rarity: "rare", xpReward: 750, sortOrder: 5 },
      { name: "Whale", description: "Wager $10,000 total", icon: "🐋", category: "casino", condition: "total_wagered", conditionValue: 10000, rarity: "rare", xpReward: 1000, sortOrder: 6 },
      { name: "VIP Status", description: "Reach Gold VIP tier", icon: "⭐", category: "vip", condition: "vip_tier", conditionValue: 2, rarity: "epic", xpReward: 1500, sortOrder: 7 },
      { name: "Legend", description: "Wager $100,000 total", icon: "🏆", category: "casino", condition: "total_wagered", conditionValue: 100000, rarity: "legendary", xpReward: 5000, sortOrder: 8 },
    ]);

    console.log("Missions and achievements seeded.");
  }

  process.exit(0);
}

seedSportsbook().catch(err => { console.error(err); process.exit(1); });
