import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSnapshots } from '../scripts/build-wrapped-snapshots.mjs';
import { playerSlides } from '../app/wrapped/playerSlides.mjs';

const fixture = { id: 1, match_date: '2026-09-13', status: 'Completed', our_score: 2, opponent_score: 1, motm_voting_closed: true, lineup_verified: true };
const owner = { id: 1, user_id: 'owner', approved: false, full_name: 'Alex Example', confirmed_alias_ids: [2] };
const guest = { id: 2, is_guest: true };
const unused = { id: 3, user_id: 'unused', approved: true, full_name: 'Unused Example' };
const input = {
  fixtures: [fixture],
  profiles: [owner, guest, unused],
  appearances: [{ match_id: 1, player_id: 2, evidence: 'verified substitute' }, {match_id: 1, player_id: 1, evidence: 'same participant'}],
  stats: [{ match_id: 1, player_id: 2, goals: 0, assists: 0, fantasy_points: 2 }, {match_id: 1, player_id: 3, goals: 0, assists: 0}],
  votes: [{ match_id: 1, player_id: 2 }],
};

test('verified appearances merge linked guest rows and omit unused squad members', () => {
  const results = buildSnapshots(input);
  assert.deepEqual(results.map(({ player_id }) => player_id), [1]);
  assert.equal(results[0].snapshot.appearances, 1);
  assert.equal(results[0].snapshot.matchShare, 100);
  assert.equal(results[0].snapshot.votes, 1);
  assert.equal(results[0].snapshot.goals, 0);
  const story = playerSlides(results[0].snapshot);
  assert.equal(story.summary.metrics[1].value, 0);
  assert.ok(story.slides.length >= 6);
});

test('missing stats remain unknown and incomplete lineups suppress participation percentage', () => {
  const [row] = buildSnapshots({ ...input, stats: [], fixtures: [{...fixture, lineup_verified: false}] });
  assert.equal(row.snapshot.goals, null);
  assert.equal(row.snapshot.matchShare, null);
  assert.deepEqual(playerSlides(row.snapshot).summary.metrics.map(({ label }) => label), ['Appearances']);
});

test('awarded or out-of-season fixtures and duplicate stat rows are rejected', () => {
  assert.throws(() => buildSnapshots({ ...input, fixtures: [{...fixture, result_type: 'walkover_win'}] }), /outside/);
  assert.throws(() => buildSnapshots({ ...input, stats: [...input.stats, { ...input.stats[0], player_id: 1 }] }), /Duplicate/);
});

test('the manager needs a verified appearance, and ambiguous accounts do not receive a snapshot', () => {
  assert.equal(buildSnapshots({ ...input, profiles: [{ ...owner, is_admin: true }, guest] }).length, 1);
  assert.equal(buildSnapshots({ ...input, profiles: [owner, { ...unused, user_id: owner.user_id }] }).length, 0);
});
