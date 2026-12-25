import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clipCameraAgainstWalls,
  detectFloorZone,
  getSupportHeight,
  isPointInRectXZ,
  resolveVerticalSupport,
  resolveWallCollisions3D,
  sampleWalkSurface,
} from './physics';
import {
  BUILDING_FLOOR_ZONES,
  CAMPUS_CONFIG,
  LECTURE_HALL_AUDIO_ZONE,
} from './content/campus';
import type { BoxCollider3D, WalkSurface } from './content/types';

test('staircase ramp interpolates smoothly from ground (0) to floor 1 (3.8)', () => {
  const stair: WalkSurface = {
    id: 'flight_1',
    minX: -19,
    maxX: -15.6,
    minZ: 4.5,
    maxZ: 13.5,
    kind: 'stair',
    slopeAxis: 'z',
    startCoord: 13.5,
    endCoord: 4.5,
    startY: 0,
    endY: 3.8,
  };
  assert.equal(sampleWalkSurface(stair, -17, 13.5), 0);
  assert.equal(sampleWalkSurface(stair, -17, 4.5), 3.8);
  const mid = sampleWalkSurface(stair, -17, 9.0);
  assert.ok(mid !== null && Math.abs(mid - 1.9) < 1e-4);
  assert.equal(sampleWalkSurface(stair, -5, 9.0), null);
});

test('getSupportHeight ignores overhead ceiling slab when walking underneath', () => {
  const surfaces: WalkSurface[] = [
    { id: 'f1', minX: -12, maxX: -5, minZ: -1, maxZ: 17, kind: 'floor', y: 3.8 },
    { id: 'f2', minX: -12, maxX: -5, minZ: -1, maxZ: 17, kind: 'floor', y: 7.6 },
  ];
  assert.equal(getSupportHeight(-8, 8, 0.0, surfaces), 0);
  assert.equal(getSupportHeight(-8, 8, 3.8, surfaces), 3.8);
  assert.equal(getSupportHeight(-8, 8, 7.6, surfaces), 7.6);
});

test('3D wall collider blocks player on same floor but allows walking beneath upper-floor wall', () => {
  const upperWall: BoxCollider3D = {
    id: 'upper_only',
    minX: -10,
    maxX: -9.6,
    minY: 3.8,
    maxY: 7.6,
    minZ: 0,
    maxZ: 10,
  };
  // Ground floor player passes underneath cleanly
  const groundRes = resolveWallCollisions3D(
    { x: -9.8, y: 0, z: 5 },
    0.42,
    1.75,
    [upperWall],
    CAMPUS_CONFIG.bounds,
  );
  assert.equal(groundRes.x, -9.8);

  // First floor player gets pushed outside wall
  const floor1Res = resolveWallCollisions3D(
    { x: -9.75, y: 3.8, z: 5 },
    0.42,
    1.75,
    [upperWall],
    CAMPUS_CONFIG.bounds,
  );
  assert.ok(floor1Res.x >= -9.6 + 0.41);
});

test('clipCameraAgainstWalls pulls interior camera in front of solid wall', () => {
  const wall: BoxCollider3D = {
    id: 'w',
    minX: -5.2,
    maxX: -4.8,
    minY: 0,
    maxY: 11,
    minZ: 0,
    maxZ: 16,
    blocksCamera: true,
  };
  const clipped = clipCameraAgainstWalls(
    { x: -8, y: 1.6, z: 8 },
    { x: -1, y: 3.2, z: 8 },
    [wall],
  );
  assert.ok(clipped.x < -5.2, `Expected camera clipped inside (< -5.2), got ${clipped.x}`);
});

test('detectFloorZone identifies Academic Block floors and Lecture Hall correctly', () => {
  assert.equal(detectFloorZone({ x: 0, y: 0, z: 10 }, BUILDING_FLOOR_ZONES), null);
  assert.equal(
    detectFloorZone({ x: -8, y: 0, z: 8 }, BUILDING_FLOOR_ZONES)?.floorLabel,
    'Ground Floor · Lobby & Submissions',
  );
  assert.equal(
    detectFloorZone({ x: -8, y: 3.8, z: 8 }, BUILDING_FLOOR_ZONES)?.floorLabel,
    '1st Floor · Seminar Hall',
  );
  assert.equal(
    detectFloorZone({ x: -8, y: 7.6, z: 8 }, BUILDING_FLOOR_ZONES)?.floorLabel,
    '2nd Floor · Computer Lab & Smart Class',
  );
  assert.equal(
    detectFloorZone({ x: 48, y: 0, z: -11 }, BUILDING_FLOOR_ZONES)?.buildingName,
    'Lecture Hall',
  );
});

test('isPointInRectXZ matches Lecture Hall audio zone at entrance and interior only', () => {
  assert.equal(isPointInRectXZ(0, 10, LECTURE_HALL_AUDIO_ZONE), false);
  assert.equal(isPointInRectXZ(28, -11, LECTURE_HALL_AUDIO_ZONE), false);
  assert.equal(isPointInRectXZ(38.5, -11, LECTURE_HALL_AUDIO_ZONE), true);
  assert.equal(isPointInRectXZ(49.0, -11, LECTURE_HALL_AUDIO_ZONE), true);
  assert.equal(isPointInRectXZ(60.0, -11, LECTURE_HALL_AUDIO_ZONE), false);
});

test('resolveVerticalSupport stays grounded walking down stairs (step-down hysteresis)', () => {
  const res = resolveVerticalSupport(3.8, 0, true, 3.55, 0.016);
  assert.equal(res.grounded, true);
  assert.equal(res.velY, 0);
  assert.ok(res.y < 3.8 && res.y >= 3.55);
});

test('resolveVerticalSupport detaches cleanly when stepping off a real ledge', () => {
  const res = resolveVerticalSupport(3.8, 0, true, 0.0, 0.016);
  assert.equal(res.grounded, false);
  assert.ok(res.velY < 0);
  assert.ok(res.y < 3.8);
});

test('resolveVerticalSupport catches falling player before tunneling through floor slab', () => {
  const res = resolveVerticalSupport(3.85, -14, false, 3.8, 0.03);
  assert.equal(res.grounded, true);
  assert.equal(res.y, 3.8);
  assert.equal(res.velY, 0);
  assert.equal(res.landed, true);
});

test('resolveVerticalSupport enforces hard y >= 0 safety floor', () => {
  const res = resolveVerticalSupport(0.02, -18, false, 0, 0.05);
  assert.equal(res.grounded, true);
  assert.equal(res.y, 0);
  assert.equal(res.velY, 0);
});
