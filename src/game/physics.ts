import type { BoxCollider3D, FloorZone, Vec3, WalkSurface } from './content/types';
import { clamp } from './rules';

/**
 * Evaluates a WalkSurface height at (x, z), returning null if (x, z) is outside bounds.
 */
export function sampleWalkSurface(surface: WalkSurface, x: number, z: number): number | null {
  if (x < surface.minX || x > surface.maxX || z < surface.minZ || z > surface.maxZ) {
    return null;
  }
  if (surface.kind === 'floor') {
    return surface.y ?? 0;
  }
  // Linear staircase ramp
  const axis = surface.slopeAxis ?? 'z';
  const coord = axis === 'x' ? x : z;
  const s0 = surface.startCoord ?? 0;
  const s1 = surface.endCoord ?? 1;
  const y0 = surface.startY ?? 0;
  const y1 = surface.endY ?? 0;
  const denom = s1 - s0;
  if (Math.abs(denom) < 1e-6) return y0;
  const t = clamp((coord - s0) / denom, 0, 1);
  return y0 + (y1 - y0) * t;
}

/**
 * Returns the highest walkable floor or stair surface reachable from the player's current foot height
 * (allows stepping up stairs / curbs up to `maxStepUp`, prevents snapping onto ceilings overhead!).
 */
export function getSupportHeight(
  x: number,
  z: number,
  currentY: number,
  surfaces: WalkSurface[],
  maxStepUp = 1.05,
): number {
  let bestY = 0; // Outdoor ground terrain sits cleanly at y = 0 everywhere
  for (let i = 0; i < surfaces.length; i++) {
    const sy = sampleWalkSurface(surfaces[i], x, z);
    if (sy === null) continue;
    if (sy <= currentY + maxStepUp && sy > bestY) {
      bestY = sy;
    }
  }
  return bestY;
}

/**
 * Resolves a vertical cylinder (player at x, y, z with radius r and height h)
 * against 3D wall/furniture AABB colliders and clamps within rectangular campus bounds.
 * Walls on upper floors do NOT block players walking underneath on lower floors!
 */
export function resolveWallCollisions3D(
  pos: Vec3,
  radius: number,
  playerHeight: number,
  colliders: BoxCollider3D[],
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
): Vec3 {
  let x = pos.x;
  const y = pos.y;
  let z = pos.z;

  const footY = y + 0.22; // Clear low thresholds so slab edges never snag shoes
  const headY = y + playerHeight;

  // Run 3 iterations so corners and railings resolve cleanly without diagonal clipping
  for (let iter = 0; iter < 3; iter++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      // Vertical overlap test — skip walls strictly above head or below feet
      if (headY <= c.minY || footY >= c.maxY) continue;

      const nearestX = clamp(x, c.minX, c.maxX);
      const nearestZ = clamp(z, c.minZ, c.maxZ);
      const dx = x - nearestX;
      const dz = z - nearestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          // Inside AABB: push toward nearest edge
          const left = x - c.minX;
          const right = c.maxX - x;
          const top = z - c.minZ;
          const bottom = c.maxZ - z;
          const minEdge = Math.min(left, right, top, bottom);
          if (minEdge === left) x = c.minX - radius;
          else if (minEdge === right) x = c.maxX + radius;
          else if (minEdge === top) z = c.minZ - radius;
          else z = c.maxZ + radius;
        }
      }
    }
  }

  x = clamp(x, bounds.minX + radius, bounds.maxX - radius);
  z = clamp(z, bounds.minZ + radius, bounds.maxZ - radius);

  return { x, y, z };
}

/**
 * Ray-AABB intersection (slab method) returning parametric t in [0, 1] or null.
 */
function intersectSegmentBox(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  c: BoxCollider3D,
): number | null {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;

  let tMin = 0;
  let tMax = 1;

  const checkAxis = (a: number, d: number, minB: number, maxB: number): boolean => {
    if (Math.abs(d) < 1e-7) {
      return a >= minB && a <= maxB;
    }
    let t1 = (minB - a) / d;
    let t2 = (maxB - a) / d;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!checkAxis(ax, dx, c.minX, c.maxX)) return null;
  if (!checkAxis(ay, dy, c.minY, c.maxY)) return null;
  if (!checkAxis(az, dz, c.minZ, c.maxZ)) return null;

  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

/**
 * Pulls camera forward along segment (anchor -> desired) when hitting any wall/ceiling collider
 * so the third-person camera stays usable inside narrow corridors, stairwells, and lecture halls.
 */
export function clipCameraAgainstWalls(
  anchor: Vec3,
  desired: Vec3,
  colliders: BoxCollider3D[],
  wallBuffer = 0.35,
): Vec3 {
  let closestT = 1;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.blocksCamera === false) continue;
    const hitT = intersectSegmentBox(
      anchor.x,
      anchor.y,
      anchor.z,
      desired.x,
      desired.y,
      desired.z,
      c,
    );
    if (hitT !== null && hitT < closestT) {
      closestT = hitT;
    }
  }

  if (closestT >= 1) return desired;

  const dx = desired.x - anchor.x;
  const dy = desired.y - anchor.y;
  const dz = desired.z - anchor.z;
  const totalDist = Math.hypot(dx, dy, dz);
  if (totalDist < 1e-4) return anchor;

  const safeDist = Math.max(1.15, totalDist * closestT - wallBuffer);
  const ratio = safeDist / totalDist;
  return {
    x: anchor.x + dx * ratio,
    y: anchor.y + dy * ratio,
    z: anchor.z + dz * ratio,
  };
}

/**
 * Returns the active interior FloorZone if the player is standing inside a building.
 */
export function detectFloorZone(pos: Vec3, zones: FloorZone[]): FloorZone | null {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (
      pos.x >= z.minX &&
      pos.x <= z.maxX &&
      pos.y >= z.minY &&
      pos.y <= z.maxY &&
      pos.z >= z.minZ &&
      pos.z <= z.maxZ
    ) {
      return z;
    }
  }
  return null;
}

/**
 * Checks whether an (x, z) coordinate lies inside a rectangular ground area trigger.
 */
export function isPointInRectXZ(
  x: number,
  z: number,
  rect: { minX: number; maxX: number; minZ: number; maxZ: number },
): boolean {
  return x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;
}

export interface VerticalMotionResult {
  y: number;
  velY: number;
  grounded: boolean;
  landed: boolean;
}

/**
 * Stable vertical floor/stair physics solver with anti-tunneling landing checks
 * and step-down hysteresis so walking down stairs never flickers airborne.
 */
export function resolveVerticalSupport(
  currentY: number,
  velY: number,
  grounded: boolean,
  supportY: number,
  dt: number,
  gravity = 18.0,
  snapDownTolerance = 0.56,
  groundEpsilon = 0.08,
): VerticalMotionResult {
  // Jumping upward or already airborne
  if (!grounded || velY > 0.01) {
    const nextVelY = Math.max(-24, velY - gravity * dt);
    const nextY = currentY + nextVelY * dt;

    // Anti-tunneling landing sweep: catch floor even if a frame spike pushed nextY below supportY
    if (nextVelY <= 0 && nextY <= supportY + groundEpsilon && currentY >= supportY - 0.85) {
      return {
        y: supportY,
        velY: 0,
        grounded: true,
        landed: !grounded && nextVelY < -2.2,
      };
    }

    // Hard safety net: never allow falling below outdoor ground (y = 0)
    if (nextY < 0) {
      return { y: 0, velY: 0, grounded: true, landed: !grounded };
    }

    return { y: nextY, velY: nextVelY, grounded: false, landed: false };
  }

  // Currently grounded: check if walking smoothly across a floor or down stairs
  const deltaY = currentY - supportY;
  if (deltaY > snapDownTolerance) {
    // Stepped off a real ledge — transition smoothly to gravity fall
    const nextVelY = -gravity * dt;
    return {
      y: Math.max(supportY, currentY + nextVelY * dt),
      velY: nextVelY,
      grounded: false,
      landed: false,
    };
  }

  // Smoothly stick onto floors and sloped stairs without jitter
  const blend = Math.min(1, dt * 26);
  const nextY = Math.abs(deltaY) < 0.015 ? supportY : currentY + (supportY - currentY) * blend;
  return {
    y: Math.max(0, nextY),
    velY: 0,
    grounded: true,
    landed: false,
  };
}
