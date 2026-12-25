import * as THREE from 'three';
import {
  ACADEMIC_BLOCK_SPEC,
  CAMPUS_CONFIG,
  FLOOR_HEIGHT,
  LECTURE_HALL_SPEC,
  WALL_THICKNESS,
} from '../content/campus';
import type { BoxCollider3D, WalkSurface } from '../content/types';
import {
  createConcreteTexture,
  createFloorTileTexture,
  createPlasterWallTexture,
  createSignTexture,
} from '../textures';

export interface WalkableBuildingResult {
  group: THREE.Group;
  colliders: BoxCollider3D[];
  surfaces: WalkSurface[];
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Blue-and-white modern Indian engineering college architectural palette.
 */
const PALETTE = {
  primaryBlue: 0x164e8a,
  secondaryBlue: 0x2563eb,
  lightBlue: 0xdbeafe,
  mainWhite: 0xf8fafc,
  concreteWhite: 0xe5e7eb,
  darkBlue: 0x0f2744,
  windowGlass: 0x8daec8,
  woodWarm: 0x7c5a3c,
  woodSeat: 0x62442c,
};

/**
 * Shared architectural builder helpers ensuring visuals and 3D collision boxes stay 100% synced.
 */
class BuildingBuilder {
  public group = new THREE.Group();
  public colliders: BoxCollider3D[] = [];
  public surfaces: WalkSurface[] = [];
  public disposables: Array<{ dispose: () => void }> = [];

  public addWall(
    id: string,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    material: THREE.Material,
    collide = true,
    blocksCamera = true,
  ): void {
    const w = maxX - minX;
    const h = maxY - minY;
    const d = maxZ - minZ;
    if (w <= 0.01 || h <= 0.01 || d <= 0.01) return;

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(minX + w / 2, minY + h / 2, minZ + d / 2);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.disposables.push(mesh.geometry);

    if (collide) {
      this.colliders.push({ id, minX, maxX, minY, maxY, minZ, maxZ, blocksCamera });
    }
  }

  public addFloorSlab(
    id: string,
    minX: number,
    maxX: number,
    topY: number,
    minZ: number,
    maxZ: number,
    thickness: number,
    material: THREE.Material,
    walkable = true,
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), material);
    mesh.position.set(minX + w / 2, topY - thickness / 2, minZ + d / 2);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.disposables.push(mesh.geometry);

    if (walkable) {
      this.surfaces.push({ id, minX, maxX, minZ, maxZ, kind: 'floor', y: topY });
    }
  }

  /**
   * Builds a multi-step 3D staircase with concrete riser steps, blue edge nosing,
   * sturdy metal handrails, solid under-support, and a generous overlapping ramp WalkSurface
   * so climbing up/down between floors is seamless and impossible to fall through.
   */
  public addStairFlight(
    id: string,
    minX: number,
    maxX: number,
    startZ: number,
    endZ: number,
    startY: number,
    endY: number,
    stepMat: THREE.Material,
    nosingMat: THREE.Material,
    railMat: THREE.Material,
    steps = 18,
  ): void {
    const w = maxX - minX;
    const cx = minX + w / 2;
    const dz = endZ - startZ;
    const dy = endY - startY;

    const stepDepth = Math.abs(dz) / steps;
    const stepRise = dy / steps;
    const stepGeo = new THREE.BoxGeometry(w, stepRise * 1.35, stepDepth * 1.2);
    const noseGeo = new THREE.BoxGeometry(w, 0.04, 0.08);
    this.disposables.push(stepGeo, noseGeo);

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const z = startZ + dz * t;
      const topY = startY + dy * ((i + 1) / steps);
      const stepMesh = new THREE.Mesh(stepGeo, stepMat);
      stepMesh.position.set(cx, topY - stepRise * 0.67, z);
      stepMesh.receiveShadow = true;
      this.group.add(stepMesh);

      const nosing = new THREE.Mesh(noseGeo, nosingMat);
      const edgeDir = dz < 0 ? 1 : -1;
      nosing.position.set(cx, topY - 0.01, z + edgeDir * stepDepth * 0.48);
      this.group.add(nosing);
    }

    // Sloped handrails along both outer edges
    const runLen = Math.hypot(dz, dy);
    const angleX = Math.atan2(dy, Math.abs(dz)) * (dz < 0 ? 1 : -1);
    const railGeo = new THREE.BoxGeometry(0.08, 0.08, runLen);
    const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.96, 6);
    this.disposables.push(railGeo, postGeo);

    [minX + 0.1, maxX - 0.1].forEach((rx) => {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(rx, (startY + endY) / 2 + 0.94, (startZ + endZ) / 2);
      rail.rotation.x = angleX;
      this.group.add(rail);

      [0, 0.33, 0.66, 1].forEach((pt) => {
        const post = new THREE.Mesh(postGeo, railMat);
        post.position.set(rx, startY + dy * pt + 0.48, startZ + dz * pt);
        this.group.add(post);
      });
    });

    // Overlap ramp slightly beyond top/bottom edge so slabs hand off seamlessly
    this.surfaces.push({
      id,
      minX: minX - 0.08,
      maxX: maxX + 0.08,
      minZ: Math.min(startZ, endZ) - 0.42,
      maxZ: Math.max(startZ, endZ) + 0.42,
      kind: 'stair',
      slopeAxis: 'z',
      startCoord: startZ,
      endCoord: endZ,
      startY,
      endY,
    });
  }

  public addWindowBand(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    glassMat: THREE.Material,
    frameMat: THREE.Material,
  ): void {
    const frameW = w > d ? w + 0.22 : w + 0.06;
    const frameD = d >= w ? d + 0.22 : d + 0.06;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(frameW, h + 0.2, frameD), frameMat);
    frame.position.set(cx, cy, cz);
    const win = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
    win.position.set(cx + (d > w ? (cx < 0 ? -0.02 : 0.02) : 0), cy, cz + (w > d ? 0.02 : 0));
    this.group.add(frame, win);
    this.disposables.push(frame.geometry, win.geometry);
  }

  public addCeilingLight(x: number, y: number, z: number, lightMat: THREE.Material, length = 2.6): void {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(length, 0.08, 0.24), lightMat);
    tube.position.set(x, y - 0.08, z);
    this.group.add(tube);
    this.disposables.push(tube.geometry);
  }

  public addDustbin(x: number, y: number, z: number, bodyMat: THREE.Material, rimMat: THREE.Material): void {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.56, 10), bodyMat);
    body.position.set(x, y + 0.28, z);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 10), rimMat);
    rim.position.set(x, y + 0.56, z);
    this.group.add(body, rim);
    this.disposables.push(body.geometry, rim.geometry);
  }
}

/**
 * Builds the 3-Floor Walkable ACADEMIC BLOCK on the LEFT side of the main road
 * in the polished Blue & White architectural theme with gap-free stairwells & safety railings.
 */
export function buildWalkableAcademicBlock(anisotropy: number): WalkableBuildingResult {
  const b = new BuildingBuilder();
  const s = ACADEMIC_BLOCK_SPEC;
  const t = WALL_THICKNESS;
  const totalH = s.floors * s.floorHeight;

  const plasterTex = createPlasterWallTexture(anisotropy, '#F8FAFC', 3, 2);
  const floorTileTex = createFloorTileTexture(anisotropy, '#EDF2F7', '#C3D2E3', '#DCE6F2', 5, 5);
  const hallTileTex = createFloorTileTexture(anisotropy, '#E6EEF8', '#B7CBE2', '#D4E1F0', 5, 5);
  const concreteTex = createConcreteTexture(anisotropy, '#D8E0EA', 2, 2);

  const extWallMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0xffffff, roughness: 0.88 });
  const intWallMat = new THREE.MeshStandardMaterial({ color: PALETTE.mainWhite, roughness: 0.9 });
  const primaryBlueMat = new THREE.MeshStandardMaterial({ color: PALETTE.primaryBlue, roughness: 0.68 });
  const secondaryBlueMat = new THREE.MeshStandardMaterial({ color: PALETTE.secondaryBlue, roughness: 0.62 });
  const darkBlueMat = new THREE.MeshStandardMaterial({ color: PALETTE.darkBlue, roughness: 0.5, metalness: 0.45 });
  const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.86 });
  const floorGroundMat = new THREE.MeshStandardMaterial({ map: floorTileTex, roughness: 0.84 });
  const floorHallMat = new THREE.MeshStandardMaterial({ map: hallTileTex, roughness: 0.82 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: PALETTE.mainWhite, roughness: 0.95 });
  const railMat = new THREE.MeshStandardMaterial({ color: PALETTE.darkBlue, roughness: 0.38, metalness: 0.7 });
  const woodMat = new THREE.MeshStandardMaterial({ color: PALETTE.woodWarm, roughness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.windowGlass,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const screenGlowMat = new THREE.MeshStandardMaterial({
    color: 0x0f2744,
    emissive: 0x2563eb,
    emissiveIntensity: 0.48,
    roughness: 0.28,
  });
  const ceilLightMat = new THREE.MeshBasicMaterial({ color: 0xf6f9ff });

  b.disposables.push(
    plasterTex,
    floorTileTex,
    hallTileTex,
    concreteTex,
    extWallMat,
    intWallMat,
    primaryBlueMat,
    secondaryBlueMat,
    darkBlueMat,
    concreteMat,
    floorGroundMat,
    floorHallMat,
    ceilingMat,
    railMat,
    woodMat,
    glassMat,
    screenGlowMat,
    ceilLightMat,
  );

  // ---- FLOOR SLABS (TRUE OPENINGS FOR STAIRWELL ATRIUM, ZERO GAPS!) ----
  b.addFloorSlab('acad_f0_slab', s.minX, s.maxX, 0.04, s.minZ, s.maxZ, 0.14, floorGroundMat, true);

  // Floor 1 (y = 3.8): Seminar Hall + North landing spanning full stairwell width
  b.addFloorSlab('acad_f1_room', s.dividerX, s.maxX, 3.8, s.minZ, s.maxZ, 0.24, floorHallMat, true);
  b.addFloorSlab('acad_f1_land', s.minX, s.dividerX, 3.8, s.minZ, s.stairEndZ + 0.15, 0.24, floorGroundMat, true);

  // Floor 2 (y = 7.6): Computer Lab + South landing spanning full stairwell width
  b.addFloorSlab('acad_f2_room', s.dividerX, s.maxX, 7.6, s.minZ, s.maxZ, 0.24, floorHallMat, true);
  b.addFloorSlab('acad_f2_land', s.minX, s.dividerX, 7.6, s.stairStartZ - 0.15, s.maxZ, 0.24, floorGroundMat, true);

  // Clean white interior ceiling underside + Blue parapet exterior roof trim
  b.addFloorSlab('acad_roof_ceiling', s.minX, s.maxX, totalH, s.minZ, s.maxZ, 0.12, ceilingMat, false);
  b.addFloorSlab('acad_roof', s.minX - 0.4, s.maxX + 0.4, totalH + 0.34, s.minZ - 0.4, s.maxZ + 0.4, 0.28, primaryBlueMat, false);
  b.addWall('acad_parapet_e', s.maxX, s.maxX + 0.34, totalH + 0.34, totalH + 0.95, s.minZ, s.maxZ, extWallMat, false, false);
  b.addWall('acad_parapet_w', s.minX - 0.34, s.minX, totalH + 0.34, totalH + 0.95, s.minZ, s.maxZ, extWallMat, false, false);
  b.addWall('acad_parapet_n', s.minX, s.maxX, totalH + 0.34, totalH + 0.95, s.minZ - 0.34, s.minZ, extWallMat, false, false);
  b.addWall('acad_parapet_s', s.minX, s.maxX, totalH + 0.34, totalH + 0.95, s.maxZ, s.maxZ + 0.34, extWallMat, false, false);

  // ---- EXTERIOR PERIMETER WALLS ----
  b.addWall('acad_wall_w', s.minX, s.minX + t, 0, totalH, s.minZ, s.maxZ, extWallMat);
  b.addWall('acad_wall_n', s.minX, s.maxX, 0, totalH, s.minZ, s.minZ + t, extWallMat);
  b.addWall('acad_wall_s', s.minX, s.maxX, 0, totalH, s.maxZ - t, s.maxZ, extWallMat);

  // East wall (+X facing main road) WITH GROUND FLOOR OPEN ENTRANCE DOORWAY
  const doorMinZ = s.exteriorDoorCenterZ - s.doorWidth / 2;
  const doorMaxZ = s.exteriorDoorCenterZ + s.doorWidth / 2;
  b.addWall('acad_wall_e_s', s.maxX - t, s.maxX, 0, s.floorHeight, doorMaxZ, s.maxZ, extWallMat);
  b.addWall('acad_wall_e_n', s.maxX - t, s.maxX, 0, s.floorHeight, s.minZ, doorMinZ, extWallMat);
  b.addWall('acad_wall_e_lintel', s.maxX - t, s.maxX, s.doorHeight, s.floorHeight, doorMinZ, doorMaxZ, extWallMat);
  b.addWall('acad_wall_e_upper', s.maxX - t, s.maxX, s.floorHeight, totalH, s.minZ, s.maxZ, extWallMat);

  // Crisp blue architectural horizontal floor bands, vertical pilasters & base plinth
  [3.8, 7.6].forEach((fy) => {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(s.maxX - s.minX + 0.45, 0.28, s.maxZ - s.minZ + 0.45),
      primaryBlueMat,
    );
    band.position.set((s.minX + s.maxX) / 2, fy, (s.minZ + s.maxZ) / 2);
    b.group.add(band);
  });
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(s.maxX - s.minX + 0.3, 0.34, s.maxZ - s.minZ + 0.3),
    darkBlueMat,
  );
  plinth.position.set((s.minX + s.maxX) / 2, 0.17, (s.minZ + s.maxZ) / 2);
  b.group.add(plinth);

  // Vertical blue corner fins for modern Indian campus look
  [s.minZ + 0.1, s.maxZ - 0.1].forEach((cz) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, totalH + 0.2, 0.52), primaryBlueMat);
    fin.position.set(s.maxX + 0.08, totalH / 2, cz);
    b.group.add(fin);
  });

  // Framed blue-gray windows across all 3 floors
  for (let f = 0; f < 3; f++) {
    const wy = f * s.floorHeight + 2.0;
    [2.0, 14.0].forEach((wz) => {
      b.addWindowBand(s.maxX + 0.06, wy, wz, 0.1, 1.45, 2.5, glassMat, darkBlueMat);
    });
    if (f > 0) {
      b.addWindowBand(s.maxX + 0.06, wy, 8.0, 0.1, 1.45, 2.9, glassMat, darkBlueMat);
    }
    // Tall stairwell glass curtain window on West facade
    b.addWindowBand(s.minX - 0.06, wy, 9.0, 0.1, 2.2, 4.4, glassMat, darkBlueMat);
    // South & North accent windows
    [-8.5, -15.5].forEach((wx) => {
      b.addWindowBand(wx, wy, s.maxZ + 0.06, 2.4, 1.35, 0.1, glassMat, darkBlueMat);
    });
  }

  // Interior blue skirting baseboards along main room walls for visual floor clarity
  [0.04, 3.8, 7.6].forEach((fy) => {
    const skirtN = new THREE.Mesh(new THREE.BoxGeometry(s.maxX - s.dividerX, 0.16, 0.06), primaryBlueMat);
    skirtN.position.set((s.maxX + s.dividerX) / 2, fy + 0.08, s.minZ + t + 0.03);
    const skirtS = skirtN.clone();
    skirtS.position.z = s.maxZ - t - 0.03;
    b.group.add(skirtN, skirtS);
  });

  // Entrance Portico Canopy & crisp Blue/White building sign facing the main road (+X)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 5.6), primaryBlueMat);
  canopy.position.set(s.maxX + 1.15, 3.45, s.exteriorDoorCenterZ);
  b.group.add(canopy);
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 5.68), secondaryBlueMat);
  canopyTrim.position.set(s.maxX + 2.34, 3.55, s.exteriorDoorCenterZ);
  b.group.add(canopyTrim);

  const postGeo = new THREE.CylinderGeometry(0.12, 0.14, 3.45, 10);
  [s.exteriorDoorCenterZ - 2.3, s.exteriorDoorCenterZ + 2.3].forEach((pz) => {
    const post = new THREE.Mesh(postGeo, darkBlueMat);
    post.position.set(s.maxX + 2.08, 1.72, pz);
    b.group.add(post);
  });

  const signTex = createSignTexture(
    'ACADEMIC BLOCK',
    'GF LOBBY · 1F SEMINAR · 2F COMPUTER LAB',
    '#0F2744',
    '#F8FAFC',
    '#60A5FA',
    anisotropy,
    640,
    150,
  );
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 });
  const signMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 6.2), signMat);
  signMesh.position.set(s.maxX + 1.98, 4.3, s.exteriorDoorCenterZ);
  b.group.add(signMesh);
  b.disposables.push(signTex, signMat);

  // ---- INTERIOR DIVIDER WALLS (with WIDE OPEN DOORWAYS on every floor!) ----
  // Floor 0: Open lobby archway to stairwell so new players spot the stairs right away
  b.addWall('acad_div_f0_pillar', s.dividerX - 0.16, s.dividerX + 0.16, 0, 3.8, s.minZ, 1.2, intWallMat);
  // Floor 1 (Seminar Hall): Open doorway z: 0.4..4.3 connecting straight to Floor 1 Landing
  b.addWall('acad_div_f1_s', s.dividerX - 0.16, s.dividerX + 0.16, 3.8, 7.6, 4.3, s.maxZ, intWallMat);
  b.addWall('acad_div_f1_n', s.dividerX - 0.16, s.dividerX + 0.16, 3.8, 7.6, s.minZ, 0.4, intWallMat);
  // Floor 2 (Computer Lab): Open doorway z: 13.6..16.6 connecting straight to Floor 2 Landing
  b.addWall('acad_div_f2_n', s.dividerX - 0.16, s.dividerX + 0.16, 7.6, 11.4, s.minZ, 13.6, intWallMat);

  // ---- GAP-FREE 3D STAIRCASE FLIGHTS & SOLID SAFETY GUARDRAILS ----
  // Seamless side-by-side flights sharing divider line at x = -15.5 (ZERO GAP to fall through!)
  const midX = -15.5;
  b.addStairFlight(
    'acad_stair_1',
    s.minX + t,
    midX,
    s.stairStartZ,
    s.stairEndZ,
    0.04,
    3.8,
    concreteMat,
    primaryBlueMat,
    railMat,
    18,
  );
  b.addStairFlight(
    'acad_stair_2',
    midX,
    s.dividerX - 0.18,
    s.stairEndZ,
    s.stairStartZ,
    3.8,
    7.6,
    concreteMat,
    primaryBlueMat,
    railMat,
    18,
  );

  // Solid vertical center stair barrier between Flight 1 & Flight 2 (prevents slipping sideways between flights!)
  b.addWall('acad_stair_mid_guard', midX - 0.08, midX + 0.08, 0.04, 8.75, s.stairEndZ, s.stairStartZ, primaryBlueMat, true, false);
  // Solid safety railing along North edge of Floor 2 landing above Flight 1 (prevents 7.6m fall!)
  b.addWall('acad_f2_north_rail', s.minX + t, midX, 7.6, 8.65, s.stairStartZ - 0.16, s.stairStartZ + 0.04, railMat, true, false);
  // Subtle blue safety railing on Ground Floor under Flight 2 side for clean visual containment
  b.addWall('acad_f0_side_rail', midX, s.dividerX - 0.18, 0.04, 0.98, s.stairEndZ - 0.1, s.stairEndZ + 0.1, railMat, false, false);

  // Balanced interior lighting (strictly <= 2 PointLights inside Academic Block)
  const atriumLight = new THREE.PointLight(0xeef4ff, 4.8, 22, 1.5);
  atriumLight.position.set(-14.5, 9.8, 8.5);
  const f1Light = new THREE.PointLight(0xf3f7ff, 4.6, 20, 1.5);
  f1Light.position.set(-8.2, 6.8, 8.0);
  b.group.add(atriumLight, f1Light);

  // ---- GROUND FLOOR INTERIOR: Lobby, Reception & Assignment Desk ----
  b.addCeilingLight(-8.2, 3.62, 5.0, ceilLightMat);
  b.addCeilingLight(-8.2, 3.62, 11.5, ceilLightMat);

  b.addWall('acad_reception_desk', -10.4, -6.6, 0.04, 1.15, 2.2, 3.2, primaryBlueMat, true, false);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.08, 1.12), intWallMat);
  deskTop.position.set(-8.5, 1.18, 2.7);
  b.group.add(deskTop);

  const deskSignTex = createSignTexture('ASSIGNMENTS', 'SUBMIT HERE', '#0F2744', '#F8FAFC', '#60A5FA', anisotropy, 384, 110);
  const deskSignMat = new THREE.MeshStandardMaterial({ map: deskSignTex, roughness: 0.45 });
  const deskSign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.68, 0.1), deskSignMat);
  deskSign.position.set(-8.5, 2.25, 2.3);
  b.group.add(deskSign);
  b.disposables.push(deskSignTex, deskSignMat);

  // Lobby waiting bench & dustbin
  b.addWall('acad_lobby_bench', -7.2, -5.8, 0.04, 0.55, 12.2, 14.8, woodMat, true, false);
  b.addDustbin(-5.9, 0.04, 11.0, primaryBlueMat, darkBlueMat);

  // Directional floor plaque pointing to stairs
  const stairSignTex = createSignTexture('STAIRS UP ↑', '1F SEMINAR · 2F LAB', '#0F2744', '#F8FAFC', '#60A5FA', anisotropy, 384, 104);
  const stairSignMat = new THREE.MeshStandardMaterial({ map: stairSignTex, roughness: 0.48 });
  const stairSign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 2.8), stairSignMat);
  stairSign.position.set(-11.4, 2.7, 13.0);
  b.group.add(stairSign);
  b.disposables.push(stairSignTex, stairSignMat);

  // Framed College Crest Logo on West Lobby Wall (preserved cleanly from earlier customization!)
  const crestTex = new THREE.TextureLoader().load(CAMPUS_CONFIG.logoSrc);
  crestTex.colorSpace = THREE.SRGBColorSpace;
  crestTex.anisotropy = anisotropy;
  const crestFrameMat = new THREE.MeshStandardMaterial({ color: PALETTE.primaryBlue, roughness: 0.6 });
  const crestMat = new THREE.MeshBasicMaterial({ map: crestTex });
  const crestFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.95, 1.95), crestFrameMat);
  crestFrame.position.set(s.minX + t + 0.04, 1.95, 2.2);
  const crestFace = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), crestMat);
  crestFace.position.set(s.minX + t + 0.1, 1.95, 2.2);
  crestFace.rotation.y = Math.PI / 2;
  b.group.add(crestFrame, crestFace);
  b.disposables.push(crestTex, crestFrameMat, crestMat);

  // ---- FIRST FLOOR INTERIOR: Seminar Hall ----
  b.addCeilingLight(-8.2, 7.42, 5.0, ceilLightMat);
  b.addCeilingLight(-8.2, 7.42, 11.5, ceilLightMat);

  const stage = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 3.0), primaryBlueMat);
  stage.position.set(-8.2, 3.98, 1.0);
  b.group.add(stage);

  const semTex = createSignTexture('SEMINAR HALL', 'INNOVATION & PLACEMENTS', '#0F2744', '#F8FAFC', '#60A5FA', anisotropy, 512, 240);
  const semMat = new THREE.MeshStandardMaterial({ map: semTex, emissive: 0x164e8a, emissiveIntensity: 0.35, roughness: 0.32 });
  const semScreen = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.0, 0.12), semMat);
  semScreen.position.set(-8.2, 5.7, -0.52);
  b.group.add(semScreen);
  b.disposables.push(semTex, semMat);

  const podium = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, 0.6), woodMat);
  podium.position.set(-6.4, 4.68, 1.4);
  b.group.add(podium);

  // Split auditorium seating rows with real solid low colliders (spacious central aisle!)
  [6.6, 8.8, 11.0, 13.2].forEach((rz, rowIdx) => {
    [-9.85, -6.55].forEach((rx, sideIdx) => {
      b.addWall(`sem_seat_${rowIdx}_${sideIdx}`, rx - 0.78, rx + 0.78, 3.8, 4.35, rz - 0.25, rz + 0.25, primaryBlueMat, true, false);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 0.1), woodMat);
      back.position.set(rx, 4.5, rz + 0.22);
      b.group.add(back);
    });
  });

  // ---- TOP FLOOR (2nd Floor) INTERIOR: Computer Lab & Smart Classroom ----
  b.addCeilingLight(-8.2, 11.18, 4.5, ceilLightMat);
  b.addCeilingLight(-8.2, 11.18, 11.0, ceilLightMat);

  const smartTex = createSignTexture('SMART CLASSROOM', 'COMPUTER LAB · CSE DEPT', '#0F2744', '#E0F2FE', '#38BDF8', anisotropy, 512, 220);
  const smartMat = new THREE.MeshStandardMaterial({ map: smartTex, emissive: 0x1e40af, emissiveIntensity: 0.38, roughness: 0.28 });
  const smartBoard = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.9, 0.12), smartMat);
  smartBoard.position.set(-8.2, 9.4, -0.52);
  b.group.add(smartBoard);
  b.disposables.push(smartTex, smartMat);

  // Computer Lab twin workstation rows with solid desk colliders + glowing monitors
  [5.2, 8.2, 11.2].forEach((dz, idx) => {
    b.addWall(`lab_desk_${idx}`, -10.5, -5.9, 7.6, 8.38, dz - 0.42, dz + 0.42, intWallMat, true, false);
    const deskEdge = new THREE.Mesh(new THREE.BoxGeometry(4.66, 0.08, 0.88), primaryBlueMat);
    deskEdge.position.set(-8.2, 8.4, dz);
    b.group.add(deskEdge);

    [-9.6, -8.2, -6.8].forEach((mx) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), darkBlueMat);
      stand.position.set(mx, 8.54, dz - 0.15);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.06), screenGlowMat);
      mon.position.set(mx, 8.78, dz - 0.15);
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.18), darkBlueMat);
      kb.position.set(mx, 8.46, dz + 0.18);
      b.group.add(stand, mon, kb);
    });
  });

  b.addDustbin(-5.8, 7.6, 14.8, primaryBlueMat, darkBlueMat);

  return {
    group: b.group,
    colliders: b.colliders,
    surfaces: b.surfaces,
    disposables: b.disposables,
  };
}

/**
 * Builds the WALKABLE LECTURE HALL at the end of the right-side campus road
 * in the matching Blue & White architectural theme with solid seating colliders.
 */
export function buildWalkableLectureHall(anisotropy: number): WalkableBuildingResult {
  const b = new BuildingBuilder();
  const s = LECTURE_HALL_SPEC;
  const t = WALL_THICKNESS;

  const plasterTex = createPlasterWallTexture(anisotropy, '#F8FAFC', 3, 1);
  const floorTileTex = createFloorTileTexture(anisotropy, '#EDF2F7', '#C3D2E3', '#DCE6F2', 6, 5);

  const extWallMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0xffffff, roughness: 0.88 });
  const primaryBlueMat = new THREE.MeshStandardMaterial({ color: PALETTE.primaryBlue, roughness: 0.68 });
  const secondaryBlueMat = new THREE.MeshStandardMaterial({ color: PALETTE.secondaryBlue, roughness: 0.62 });
  const darkBlueMat = new THREE.MeshStandardMaterial({ color: PALETTE.darkBlue, roughness: 0.5, metalness: 0.45 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTileTex, roughness: 0.84 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: PALETTE.mainWhite, roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ color: PALETTE.woodWarm, roughness: 0.8 });
  const seatMat = new THREE.MeshStandardMaterial({ color: PALETTE.woodSeat, roughness: 0.82 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x163d32, roughness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.windowGlass,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const ceilLightMat = new THREE.MeshBasicMaterial({ color: 0xf6f9ff });

  b.disposables.push(
    plasterTex,
    floorTileTex,
    extWallMat,
    primaryBlueMat,
    secondaryBlueMat,
    darkBlueMat,
    floorMat,
    ceilingMat,
    woodMat,
    seatMat,
    boardMat,
    glassMat,
    ceilLightMat,
  );

  // Floor slab (y = 0.04), white ceiling underside, and blue roof fascia
  b.addFloorSlab('lh_floor', s.minX, s.maxX, 0.04, s.minZ, s.maxZ, 0.14, floorMat, true);
  b.addFloorSlab('lh_ceiling', s.minX, s.maxX, s.height, s.minZ, s.maxZ, 0.1, ceilingMat, false);
  b.addFloorSlab('lh_roof', s.minX - 0.35, s.maxX + 0.35, s.height + 0.3, s.minZ - 0.35, s.maxZ + 0.35, 0.24, primaryBlueMat, false);

  // Solid East, North, South exterior walls
  b.addWall('lh_wall_e', s.maxX - t, s.maxX, 0, s.height, s.minZ, s.maxZ, extWallMat);
  b.addWall('lh_wall_n', s.minX, s.maxX, 0, s.height, s.minZ, s.minZ + t, extWallMat);
  b.addWall('lh_wall_s', s.minX, s.maxX, 0, s.height, s.maxZ - t, s.maxZ, extWallMat);

  // West wall (-X facing road) WITH WIDE OPEN ENTRANCE DOORWAY
  const doorMinZ = s.doorCenterZ - s.doorWidth / 2;
  const doorMaxZ = s.doorCenterZ + s.doorWidth / 2;
  b.addWall('lh_wall_w_n', s.minX, s.minX + t, 0, s.height, s.minZ, doorMinZ, extWallMat);
  b.addWall('lh_wall_w_s', s.minX, s.minX + t, 0, s.height, doorMaxZ, s.maxZ, extWallMat);
  b.addWall('lh_wall_w_lintel', s.minX, s.minX + t, s.doorHeight, s.height, doorMinZ, doorMaxZ, extWallMat);

  // Dark blue exterior base plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(s.maxX - s.minX + 0.25, 0.32, s.maxZ - s.minZ + 0.25),
    darkBlueMat,
  );
  plinth.position.set((s.minX + s.maxX) / 2, 0.16, (s.minZ + s.maxZ) / 2);
  b.group.add(plinth);

  // Framed blue-gray windows on north & south walls
  [45.5, 50.0, 54.0].forEach((wx) => {
    b.addWindowBand(wx, 2.7, s.minZ - 0.06, 2.5, 1.5, 0.1, glassMat, darkBlueMat);
    b.addWindowBand(wx, 2.7, s.maxZ + 0.06, 2.5, 1.5, 0.1, glassMat, darkBlueMat);
  });

  // Entrance Portico & Sign facing West down the right-turning road
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 5.8), primaryBlueMat);
  canopy.position.set(s.minX - 1.15, 3.45, s.doorCenterZ);
  b.group.add(canopy);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 5.88), secondaryBlueMat);
  trim.position.set(s.minX - 2.3, 3.55, s.doorCenterZ);
  b.group.add(trim);

  const postGeo = new THREE.CylinderGeometry(0.12, 0.14, 3.45, 10);
  [s.doorCenterZ - 2.5, s.doorCenterZ + 2.5].forEach((pz) => {
    const post = new THREE.Mesh(postGeo, darkBlueMat);
    post.position.set(s.minX - 2.1, 1.72, pz);
    b.group.add(post);
  });

  const signTex = createSignTexture(
    'LECTURE HALL',
    'AUDITORIUM & FINAL VIVA',
    '#0F2744',
    '#F8FAFC',
    '#60A5FA',
    anisotropy,
    560,
    140,
  );
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 5.6), signMat);
  signBoard.position.set(s.minX - 2.0, 4.35, s.doorCenterZ);
  b.group.add(signBoard);
  b.disposables.push(signTex, signMat);

  // Ceiling lighting & single balanced fill PointLight
  [45.5, 50.5, 54.5].forEach((lx) => {
    b.addCeilingLight(lx, s.height - 0.08, -11.0, ceilLightMat, 3.2);
  });
  const hallLight = new THREE.PointLight(0xf3f7ff, 5.8, 22, 1.4);
  hallLight.position.set(49.5, 4.35, -11.0);
  b.group.add(hallLight);

  // Teacher's Desk & Podium facing the student rows
  b.addWall('lh_podium', 53.8, 54.8, 0.04, 1.05, -12.6, -9.4, primaryBlueMat, true, false);
  const podTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 3.32), woodMat);
  podTop.position.set(54.3, 1.08, -11.0);
  b.group.add(podTop);

  // Large Green Blackboard + Overhead Projector Screen on East Wall
  const blackboard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 6.8), boardMat);
  blackboard.position.set(s.maxX - 0.44, 2.25, -11.0);
  b.group.add(blackboard);

  const projScreenTex = createSignTexture(
    'SLIDE 42 / 92',
    'ENGINEERING MECHANICS · ATTENDANCE 75%',
    '#F8FAFC',
    '#0F2744',
    '#164E8A',
    anisotropy,
    512,
    220,
  );
  const projScreenMat = new THREE.MeshStandardMaterial({ map: projScreenTex, roughness: 0.55 });
  const projScreen = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 4.2), projScreenMat);
  projScreen.position.set(s.maxX - 0.52, 2.65, -11.0);
  b.group.add(projScreen);
  b.disposables.push(projScreenTex, projScreenMat);

  // Ceiling-mounted projector box
  const projPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6), darkBlueMat);
  projPole.position.set(50.2, s.height - 0.5, -11.0);
  const projBody = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.24, 0.5), darkBlueMat);
  projBody.position.set(50.2, s.height - 0.96, -11.0);
  b.group.add(projPole, projBody);

  // 4 rows of student benches & desks split across a spacious 2.6m central aisle WITH solid low colliders!
  const rowXs = [44.2, 46.5, 48.8, 51.1];
  rowXs.forEach((rx, rIdx) => {
    [-14.8, -7.2].forEach((cz, sIdx) => {
      b.addWall(`lh_bench_${rIdx}_${sIdx}`, rx - 0.5, rx + 0.68, 0.04, 0.82, cz - 1.9, cz + 1.9, woodMat, true, false);
      const seatTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 3.8), seatMat);
      seatTop.position.set(rx - 0.28, 0.86, cz);
      b.group.add(seatTop);
    });
  });

  b.addDustbin(42.2, 0.04, -5.2, primaryBlueMat, darkBlueMat);

  return {
    group: b.group,
    colliders: b.colliders,
    surfaces: b.surfaces,
    disposables: b.disposables,
  };
}
