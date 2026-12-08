import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const PERIOD = '2026/27 season · through 6 December 2026';
const CUTOFF = '2026-12-06';

export function buildSnapshots({ fixtures, profiles, appearances, stats, votes }) {
  // Fixture IDs + documented participants are the inputs from the private audit.
  // Include pre-season friendlies only when they are part of the agreed 2026/27 scope.
  const eligible = new Map(fixtures.filter((fixture) =>
    fixture.status === 'Completed' && fixture.match_date >= '2026-08-01'
    && fixture.match_date <= CUTOFF && !fixture.result_type?.startsWith('walkover')
    && Number.isInteger(fixture.our_score) && Number.isInteger(fixture.opponent_score)
  ).map((fixture) => [fixture.id, fixture]));
  const owners = new Map();
  const links = new Map();
  const userCounts = new Map();
  for (const profile of profiles) {
    if (profile.approved && !profile.is_guest && profile.user_id) {
      userCounts.set(profile.user_id, (userCounts.get(profile.user_id) ?? 0) + 1);
    }
  }
  for (const profile of profiles) {
    if (!profile.approved || profile.is_guest || userCounts.get(profile.user_id) !== 1) continue;
    owners.set(profile.id, profile.full_name.trim().split(/\s+/)[0]);
    for (const id of [profile.id, ...(profile.confirmed_alias_ids ?? [])]) {
      if (links.has(id)) throw new Error('A player identity maps to more than one account.');
      links.set(id, profile.id);
    }
  }

  const confirmed = new Map();
  const evidenceKey = ({ match_id, player_id }) => `${match_id}/${links.get(player_id)}`;
  for (const appearance of appearances) {
    if (!eligible.has(appearance.match_id)) throw new Error('Appearance falls outside the eligible fixtures.');
    if (!appearance.evidence?.trim()) throw new Error('Every appearance requires recorded evidence.');
    if (!links.has(appearance.player_id)) continue;
    confirmed.set(evidenceKey(appearance), {
      match_id: appearance.match_id,
      player_id: links.get(appearance.player_id),
    });
  }

  const statRows = new Map();
  for (const row of stats) {
    const key = evidenceKey(row);
    if (!confirmed.has(key)) continue;
    if (statRows.has(key)) throw new Error('Duplicate performance records require manual reconciliation.');
    statRows.set(key, row);
  }
  const voteCounts = new Map();
  for (const vote of votes) {
    const key = evidenceKey(vote);
    if (confirmed.has(key) && eligible.get(vote.match_id).motm_voting_closed === true) {
      voteCounts.set(key, (voteCounts.get(key) ?? 0) + 1);
    }
  }

  const entries = new Map();
  for (const [key, appearance] of confirmed) {
    const rows = entries.get(appearance.player_id) ?? [];
    rows.push({ fixture: eligible.get(appearance.match_id), stats: statRows.get(key), votes: voteCounts.get(key) ?? 0 });
    entries.set(appearance.player_id, rows);
  }
  const allLineupsVerified = eligible.size > 0 && [...eligible.values()].every(({ lineup_verified }) => lineup_verified === true);
  return [...entries].map(([player_id, rows]) => {
    const sum = (field) => rows.every(({ stats }) => Number.isInteger(stats?.[field]) && stats[field] >= 0)
      ? rows.reduce((total, { stats }) => total + stats[field], 0)
      : null;
    return { edition: 2026, player_id, snapshot: {
      firstName: owners.get(player_id),
      period: PERIOD,
      appearances: rows.length,
      goals: sum('goals'),
      assists: sum('assists'),
      fantasy: sum('fantasy_points'),
      motm: rows.filter(({ fixture, stats }) => fixture.motm_voting_closed && stats?.motm === true).length,
      votes: rows.reduce((total, row) => total + row.votes, 0),
      matchShare: allLineupsVerified ? Math.round(rows.length / eligible.size * 100) : null,
    } };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , inputPath, outputPath] = process.argv;
  if (!inputPath || !outputPath) throw new Error('Pass private input and output JSON paths.');
  const input = JSON.parse(await readFile(inputPath, 'utf8'));
  await writeFile(outputPath, JSON.stringify(buildSnapshots(input), null, 2) + '\n', { mode: 0o600, flag: 'wx' });
}
