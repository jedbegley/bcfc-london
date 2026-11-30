import { londonToday } from "../fixtureDisplay";

export async function getArticleFixture(client, slug) {
  if (slug !== "november-player-of-the-month-2026") return null;

  const { data, error } = await client.from("matches")
    .select("id, opponent, match_date, kickoff_time, venue, venue_details, availability_open")
    .eq("id", 15)
    .eq("status", "Upcoming")
    .gte("match_date", londonToday())
    .maybeSingle();
  if (error) console.error("Could not load the fixture linked to the news article", error);
  return data;
}
