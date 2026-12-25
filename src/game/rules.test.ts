import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStatDelta,
  computeBegOutcome,
  computeMovementVector,
  getActiveMission,
  isWithinRadius,
  shortestAngleDelta,
  worldToMinimap,
} from './rules';
import { INITIAL_PLAYER_STATS, MISSION_TASKS } from './content/missions';
import { DEFAULT_ENDING } from './content/market';

test('applyStatDelta clamps attendance, cgpa, stress, and prevents negative rupees', () => {
  const updated = applyStatDelta(INITIAL_PLAYER_STATS, {
    attendance: 90,
    cgpa: 5,
    stress: -200,
    rupees: -500,
    backlogs: 2,
  });
  assert.equal(updated.attendance, 100);
  assert.equal(updated.cgpa, 10);
  assert.equal(updated.stress, 0);
  assert.equal(updated.rupees, 0);
  assert.equal(updated.backlogs, 2);
});

test('getActiveMission progresses through all 4 academic years sequentially', () => {
  assert.equal(getActiveMission(MISSION_TASKS, [])?.id, 'enter_college');
  const ids = MISSION_TASKS.map((m) => m.id);
  for (let i = 0; i < ids.length; i++) {
    const active = getActiveMission(MISSION_TASKS, ids.slice(0, i));
    assert.equal(active?.id, ids[i]);
  }
  assert.equal(getActiveMission(MISSION_TASKS, ids), null);
});

test('computeMovementVector rotates input properly with camera yaw', () => {
  const forwardZero = computeMovementVector(0, 1, 0);
  assert.ok(Math.abs(forwardZero.x) < 1e-5);
  assert.ok(Math.abs(forwardZero.z + 1) < 1e-5);

  const rightQuarter = computeMovementVector(1, 0, Math.PI / 2);
  assert.ok(Math.abs(rightQuarter.x) < 1e-5);
  assert.ok(Math.abs(rightQuarter.z + 1) < 1e-5);
});

test('isWithinRadius and shortestAngleDelta handle boundary cases', () => {
  assert.equal(isWithinRadius(0, 0, 3, 4, 5), true);
  assert.equal(isWithinRadius(0, 0, 3, 4, 4.9), false);

  const diff = shortestAngleDelta(Math.PI * 0.9, -Math.PI * 0.9);
  assert.ok(Math.abs(diff - Math.PI * 0.2) < 1e-5);
});

test('computeBegOutcome returns empty quote on low roll and rupee reward otherwise', () => {
  const miss = computeBegOutcome(
    0.1,
    DEFAULT_ENDING.baseCoinRange,
    DEFAULT_ENDING.donorQuotes,
    DEFAULT_ENDING.emptyQuotes,
  );
  assert.equal(miss.earned, 0);
  assert.ok(miss.quote.length > 0);

  const hit = computeBegOutcome(
    0.8,
    DEFAULT_ENDING.baseCoinRange,
    DEFAULT_ENDING.donorQuotes,
    DEFAULT_ENDING.emptyQuotes,
  );
  assert.ok(hit.earned >= 5 && hit.earned <= 25);
  assert.ok(hit.quote.length > 0);
});

test('worldToMinimap clamps distant mission waypoints to radar edge', () => {
  const edge = worldToMinimap(100, 0, 0, 0, 30, 160);
  assert.equal(edge.clamped, true);
  assert.ok(edge.x > 140 && edge.x <= 151);
});
