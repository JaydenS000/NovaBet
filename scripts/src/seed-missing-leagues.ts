import { db, sportsTable, leaguesTable } from "@workspace/db";

async function seedMissingLeagues() {
  console.log("Checking for missing leagues...");

  const sports = await db.select().from(sportsTable);
  const leagues = await db.select().from(leaguesTable);

  console.log("Sports:", sports.map(s => `${s.id}:${s.name}`).join(", "));
  console.log("Leagues:", leagues.map(l => `${l.id}:${l.name}`).join(", "));

  const leagueNames = new Set(leagues.map(l => l.name));

  const missing: { sportSlug: string; name: string; country: string }[] = [
    { sportSlug: "football", name: "La Liga", country: "Spain" },
    { sportSlug: "football", name: "Champions League", country: "Europe" },
    { sportSlug: "basketball", name: "NBA", country: "USA" },
    { sportSlug: "basketball", name: "EuroLeague", country: "Europe" },
    { sportSlug: "tennis", name: "ATP Tour", country: "International" },
    { sportSlug: "mma", name: "UFC", country: "USA" },
    { sportSlug: "esports", name: "CS2 Major", country: "International" },
  ];

  for (const m of missing) {
    if (leagueNames.has(m.name)) {
      console.log(`League "${m.name}" already exists, skipping.`);
      continue;
    }
    const sport = sports.find(s => s.slug === m.sportSlug);
    if (!sport) {
      console.log(`Sport "${m.sportSlug}" not found, skipping "${m.name}".`);
      continue;
    }
    const [inserted] = await db.insert(leaguesTable).values({ sportId: sport.id, name: m.name, country: m.country }).returning();
    console.log(`Created league: ${inserted.id}:${inserted.name} (sportId=${inserted.sportId})`);
  }

  // Print final state
  const finalLeagues = await db.select().from(leaguesTable);
  console.log("\nFinal leagues:");
  finalLeagues.forEach(l => {
    const sport = sports.find(s => s.id === l.sportId);
    console.log(`  id=${l.id} name="${l.name}" sport="${sport?.name}"`);
  });

  process.exit(0);
}

seedMissingLeagues().catch(e => { console.error(e); process.exit(1); });
