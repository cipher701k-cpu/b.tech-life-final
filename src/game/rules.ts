import type {
  MissionTaskDefinition,
  PlayerStats,
  Vec2,
} from './content/types';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function applyStatDelta(
  stats: PlayerStats,
  delta?: Partial<PlayerStats>,
): PlayerStats {
  if (!delta) return { ...stats };
  return {
    attendance: Math.round(clamp(stats.attendance + (delta.attendance ?? 0), 0, 100)),
    cgpa: Number(clamp(stats.cgpa + (delta.cgpa ?? 0), 0, 10).toFixed(1)),
    stress: Math.round(clamp(stats.stress + (delta.stress ?? 0), 0, 100)),
    stamina: Math.round(clamp(stats.stamina + (delta.stamina ?? 0), 0, 100)),
    rupees: Math.max(0, Math.round(stats.rupees + (delta.rupees ?? 0))),
    backlogs: Math.max(0, Math.round(stats.backlogs + (delta.backlogs ?? 0))),
  };
}

export function getSortedMissions(
  missions: MissionTaskDefinition[],
): MissionTaskDefinition[] {
  return [...missions].sort((a, b) => a.order - b.order);
}

export function getActiveMission(
  missions: MissionTaskDefinition[],
  completedIds: string[],
): MissionTaskDefinition | null {
  const sorted = getSortedMissions(missions);
  return sorted.find((m) => !completedIds.includes(m.id)) ?? null;
}

export function isWithinRadius(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  radius: number,
): boolean {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz <= radius * radius;
}

export function distance2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}

/**
 * Computes camera-relative ground movement vector (x, z) from WASD/arrow input and camera yaw.
 * cameraYaw = 0 means camera looks toward -Z (forward = (0, -1), right = (1, 0)).
 */
export function computeMovementVector(
  inputX: number,
  inputZ: number,
  cameraYaw: number,
): Vec2 {
  const mag = Math.hypot(inputX, inputZ);
  if (mag < 1e-5) return { x: 0, z: 0 };

  const nx = inputX / mag;
  const nz = inputZ / mag;

  const sinY = Math.sin(cameraYaw);
  const cosY = Math.cos(cameraYaw);

  const forwardX = -sinY;
  const forwardZ = -cosY;
  const rightX = cosY;
  const rightZ = -sinY;

  return {
    x: rightX * nx + forwardX * nz,
    z: rightZ * nx + forwardZ * nz,
  };
}

/**
 * Wraps angle difference to [-PI, PI] for shortest-path character rotation.
 */
export function shortestAngleDelta(current: number, target: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Calculates a begging payout using deterministic roll (0..1) so unit tests stay predictable.
 */
export function computeBegOutcome(
  roll: number,
  range: [number, number],
  donorQuotes: string[],
  emptyQuotes: string[],
): { earned: number; quote: string } {
  const r = clamp(roll, 0, 0.9999);
  if (r < 0.24) {
    const idx = Math.floor((r / 0.24) * emptyQuotes.length) % emptyQuotes.length;
    return { earned: 0, quote: emptyQuotes[idx] ?? '“Maybe next time.”' };
  }
  const normalized = (r - 0.24) / 0.76;
  const rawCoin = range[0] + normalized * (range[1] - range[0]);
  const rounded = Math.max(range[0], Math.round(rawCoin / 5) * 5);
  const idx = Math.floor(normalized * donorQuotes.length) % donorQuotes.length;
  return { earned: rounded, quote: donorQuotes[idx] ?? '“Take ₹10.”' };
}

/**
 * Projects a world coordinate (wx, wz) relative to player (px, pz) into minimap pixel coordinates.
 */
export function worldToMinimap(
  wx: number,
  wz: number,
  px: number,
  pz: number,
  mapRadiusWorld: number,
  canvasSize: number,
): { x: number; y: number; clamped: boolean } {
  const half = canvasSize * 0.5;
  const scale = (half - 10) / mapRadiusWorld;
  let dx = (wx - px) * scale;
  let dy = (wz - pz) * scale;
  const dist = Math.hypot(dx, dy);
  const maxD = half - 10;
  let clamped = false;
  if (dist > maxD) {
    dx = (dx / dist) * maxD;
    dy = (dy / dist) * maxD;
    clamped = true;
  }
  return { x: half + dx, y: half + dy, clamped };
}
