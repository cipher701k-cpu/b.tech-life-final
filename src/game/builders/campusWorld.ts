import * as THREE from 'three';
import {
  CAMPUS_CONFIG,
  CAMPUS_PROPS,
  CAMPUS_ROADS,
  CAMPUS_TREES,
  MISSION_TASKS,
} from '../content';
import type { BoxCollider3D, WalkSurface } from '../content/types';
import {
  createAsphaltTexture,
  createAwningTexture,
  createGrassTexture,
  createNoticeBoardTexture,
  createSignTexture,
} from '../textures';
import {
  buildWalkableAcademicBlock,
  buildWalkableLectureHall,
} from './interiors';

export interface MissionBeaconVisual {
  missionId: string;
  group: THREE.Group;
  ring: THREE.Mesh;
  diamond: THREE.Mesh;
  beam: THREE.Mesh;
}

export interface CampusWorldAssets {
  root: THREE.Group;
  beacons: Map<string, MissionBeaconVisual>;
  colliders: BoxCollider3D[];
  surfaces: WalkSurface[];
  disposables: Array<{ dispose: () => void }>;
}

function buildMainGate(
  anisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  colliders: BoxCollider3D[],
): THREE.Group {
  const gate = new THREE.Group();
  const gx = CAMPUS_CONFIG.gatePosition.x;
  const gz = CAMPUS_CONFIG.gatePosition.z;
  gate.position.set(gx, 0, gz);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const primaryBlueMat = new THREE.MeshStandardMaterial({ color: 0x164e8a, roughness: 0.68 });
  const darkBlueMat = new THREE.MeshStandardMaterial({ color: 0x0f2744, roughness: 0.45, metalness: 0.55 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.38, metalness: 0.72 });
  disposables.push(stoneMat, primaryBlueMat, darkBlueMat, ironMat);

  const texLoader = new THREE.TextureLoader();
  const logoTex = texLoader.load(CAMPUS_CONFIG.logoSrc);
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.anisotropy = anisotropy;
  const logoMat = new THREE.MeshBasicMaterial({ map: logoTex });
  disposables.push(logoTex, logoMat);

  // Two monumental gate pillars with real collision boxes & college logo plaques
  const pillarGeo = new THREE.BoxGeometry(1.5, 8.2, 1.5);
  const capGeo = new THREE.BoxGeometry(1.9, 0.42, 1.9);
  const plaqueFrameGeo = new THREE.BoxGeometry(1.26, 1.26, 0.08);
  const plaqueFaceGeo = new THREE.PlaneGeometry(1.12, 1.12);
  disposables.push(pillarGeo, capGeo, plaqueFrameGeo, plaqueFaceGeo);

  [-4.65, 4.65].forEach((px, idx) => {
    const pillar = new THREE.Mesh(pillarGeo, stoneMat);
    pillar.position.set(px, 4.1, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const cap = new THREE.Mesh(capGeo, primaryBlueMat);
    cap.position.set(px, 8.38, 0);

    const frameFront = new THREE.Mesh(plaqueFrameGeo, primaryBlueMat);
    frameFront.position.set(px, 3.0, 0.76);
    const logoFront = new THREE.Mesh(plaqueFaceGeo, logoMat);
    logoFront.position.set(px, 3.0, 0.81);

    const frameBack = new THREE.Mesh(plaqueFrameGeo, primaryBlueMat);
    frameBack.position.set(px, 3.0, -0.76);
    const logoBack = new THREE.Mesh(plaqueFaceGeo, logoMat);
    logoBack.position.set(px, 3.0, -0.81);
    logoBack.rotation.y = Math.PI;

    gate.add(pillar, cap, frameFront, logoFront, frameBack, logoBack);
    colliders.push({
      id: `gate_pillar_${idx}`,
      minX: gx + px - 0.75,
      maxX: gx + px + 0.75,
      minY: 0,
      maxY: 8.2,
      minZ: gz - 0.75,
      maxZ: gz + 0.75,
    });
  });

  // Overhead banner beam spanning the boulevard (matched to exact 1493x640 = 2.333 aspect ratio)
  const beam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 3.95, 1.48), primaryBlueMat);
  beam.position.set(0, 6.9, 0);
  beam.castShadow = true;
  gate.add(beam);

  const bannerTex = texLoader.load(CAMPUS_CONFIG.bannerSrc);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  bannerTex.anisotropy = anisotropy;
  const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex });
  const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(8.55, 3.66), bannerMat);
  bannerFront.position.set(0, 6.9, 0.77);
  const bannerBack = bannerFront.clone();
  bannerBack.position.z = -0.77;
  bannerBack.rotation.y = Math.PI;
  gate.add(bannerFront, bannerBack);
  disposables.push(bannerTex, bannerMat);

  // Flanking boundary walls with blue top coping & collision
  const wingGeo = new THREE.BoxGeometry(18, 1.25, 0.6);
  const copingGeo = new THREE.BoxGeometry(18.1, 0.14, 0.72);
  [-14.1, 14.1].forEach((wx, idx) => {
    const wing = new THREE.Mesh(wingGeo, stoneMat);
    wing.position.set(wx, 0.625, 0);
    wing.receiveShadow = true;
    const coping = new THREE.Mesh(copingGeo, primaryBlueMat);
    coping.position.set(wx, 1.28, 0);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 0.14), darkBlueMat);
    rail.position.set(wx, 1.85, 0);
    gate.add(wing, coping, rail);
    colliders.push({
      id: `gate_wall_${idx}`,
      minX: gx + wx - 9,
      maxX: gx + wx + 9,
      minY: 0,
      maxY: 2.0,
      minZ: gz - 0.35,
      maxZ: gz + 0.35,
    });
  });

  return gate;
}

function buildPalmTree(scale: number, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6e513b, roughness: 0.92 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x563e2c, roughness: 0.95 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x3b6e32, roughness: 0.74, side: THREE.DoubleSide });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x4f3a22, roughness: 0.85 });
  disposables.push(trunkMat, ringMat, frondMat, coconutMat);

  const h = 6.2 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.32 * scale, h, 8), trunkMat);
  trunk.position.y = h / 2;
  trunk.rotation.z = 0.04;
  trunk.castShadow = true;
  g.add(trunk);

  for (let r = 1; r <= 6; r++) {
    const t = r / 7;
    const rad = (0.32 - 0.14 * t) * scale;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.08, rad * 1.02, 0.14 * scale, 8), ringMat);
    band.position.set(-0.01 * t * h, t * h, 0);
    g.add(band);
  }

  const crown = new THREE.Group();
  crown.position.set(-0.12 * scale, h, 0);

  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.17 * scale, 8, 6), coconutMat);
    nut.position.set(Math.cos(a) * 0.22 * scale, -0.18 * scale, Math.sin(a) * 0.22 * scale);
    crown.add(nut);
  }

  const seg1Geo = new THREE.BoxGeometry(0.5 * scale, 0.06 * scale, 1.35 * scale);
  const seg2Geo = new THREE.BoxGeometry(0.38 * scale, 0.05 * scale, 1.15 * scale);
  const seg3Geo = new THREE.ConeGeometry(0.22 * scale, 0.9 * scale, 4);
  seg3Geo.rotateX(Math.PI / 2);
  disposables.push(seg1Geo, seg2Geo, seg3Geo);

  for (let i = 0; i < 9; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 9) * Math.PI * 2 + (i % 2) * 0.1;
    pivot.rotation.x = -0.18 + (i % 3) * 0.16;

    const s1 = new THREE.Mesh(seg1Geo, frondMat);
    s1.position.set(0, 0.05 * scale, 0.65 * scale);
    s1.castShadow = true;

    const bend = new THREE.Group();
    bend.position.set(0, 0.05 * scale, 1.25 * scale);
    bend.rotation.x = 0.48;
    const s2 = new THREE.Mesh(seg2Geo, frondMat);
    s2.position.set(0, 0, 0.55 * scale);
    s2.castShadow = true;

    const tip = new THREE.Mesh(seg3Geo, frondMat);
    tip.position.set(0, -0.14 * scale, 1.4 * scale);
    tip.rotation.x = 0.36;
    bend.add(s2, tip);

    pivot.add(s1, bend);
    crown.add(pivot);
  }
  g.add(crown);
  return g;
}

function buildShadeTree(scale: number, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4232, roughness: 0.92 });
  const leafPalette = [0x466e34, 0x547d3d, 0xb85239];
  const leafColor = leafPalette[Math.floor(Math.random() * leafPalette.length)];
  const canopyMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.82 });
  disposables.push(trunkMat, canopyMat);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.42 * scale, 3.0 * scale, 8), trunkMat);
  trunk.position.y = 1.5 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const offsets = [
    [0, 3.6, 0, 1.7],
    [-1.05, 3.1, 0.55, 1.2],
    [1.05, 3.2, -0.5, 1.25],
    [0.2, 3.0, 0.95, 1.05],
    [-0.45, 3.1, -0.85, 1.1],
  ];
  offsets.forEach(([ox, oy, oz, r]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 0), canopyMat);
    puff.position.set(ox * scale, oy * scale, oz * scale);
    puff.castShadow = true;
    g.add(puff);
  });
  return g;
}

function buildScooter(color: number, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.35, clearcoat: 0.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e1e20, roughness: 0.88 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2c2420, roughness: 0.78 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xbac0c8, roughness: 0.25, metalness: 0.85 });
  disposables.push(bodyMat, tireMat, seatMat, metalMat);

  const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.14, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rearW = new THREE.Mesh(wheelGeo, tireMat);
  rearW.position.set(0, 0.26, -0.52);
  const frontW = rearW.clone();
  frontW.position.z = 0.56;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.95), bodyMat);
  deck.position.set(0, 0.38, 0);
  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.64), bodyMat);
  rearBody.position.set(0, 0.58, -0.35);
  rearBody.castShadow = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.62), seatMat);
  seat.position.set(0, 0.8, -0.3);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.22), bodyMat);
  stem.position.set(0, 0.74, 0.44);
  stem.rotation.x = -0.18;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.08, 0.38);

  g.add(rearW, frontW, deck, rearBody, seat, stem, bar);
  return g;
}

function buildChaiStall(anisotropy: number, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.24, metalness: 0.88 });
  const awningTex = createAwningTexture(0xc94f35, 0xf6ead4, anisotropy);
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.76, side: THREE.DoubleSide });
  const signTex = createSignTexture('CHAI TAPRI', 'CUTTING ₹10 · MAGGI ₹35', '#211915', '#f9efd8', '#e5a03c', anisotropy);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 });
  disposables.push(woodMat, steelMat, awningTex, awningMat, signTex, signMat);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.05, 1.5), woodMat);
  counter.position.y = 0.525;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  [[-1.65, -0.6], [1.65, -0.6], [-1.65, 0.6], [1.65, 0.6]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), woodMat);
    post.position.set(px, 1.3, pz);
    g.add(post);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.1, 2.2), awningMat);
  roof.position.set(0, 2.62, 0.1);
  roof.rotation.x = 0.18;
  g.add(roof);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.72, 0.12), signMat);
  sign.position.set(0, 2.95, 0.88);
  g.add(sign);

  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.34, 12), steelMat);
  kettle.position.set(0.6, 1.22, 0.1);
  const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.35), steelMat);
  glasses.position.set(-0.6, 1.14, 0.2);
  g.add(kettle, glasses);

  return g;
}

export function buildCampusWorld(anisotropy: number): CampusWorldAssets {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: BoxCollider3D[] = [];
  const surfaces: WalkSurface[] = [];

  // 1. Expansive terrain grass extending into horizon fog
  const grassTex = createGrassTexture(anisotropy);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  disposables.push(grassTex, grassMat);

  // 2. Data-driven campus roads (Main Road -> Junction -> Forward Expansion + Right Road to Lecture Hall)
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf4eee2 });
  disposables.push(stripeMat);

  for (const r of CAMPUS_ROADS) {
    const w = r.orientation === 'ns' ? r.width : r.length;
    const d = r.orientation === 'ns' ? r.length : r.width;
    const repX = Math.max(1, Math.round(w / 6));
    const repY = Math.max(1, Math.round(d / 6));
    const segTex = createAsphaltTexture(anisotropy, repX, repY);
    const segMat = new THREE.MeshStandardMaterial({ map: segTex, roughness: 0.88 });
    disposables.push(segTex, segMat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), segMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(r.center.x, r.orientation === 'ns' ? 0.02 : 0.025, r.center.z);
    mesh.receiveShadow = true;
    root.add(mesh);

    if (r.hasCenterLine) {
      const count = Math.floor(r.length / 4.2);
      for (let i = 0; i < count; i++) {
        const offset = -r.length / 2 + 2.2 + i * 4.2;
        const dash = new THREE.Mesh(
          new THREE.PlaneGeometry(
            r.orientation === 'ns' ? 0.24 : 2.0,
            r.orientation === 'ns' ? 2.0 : 0.24,
          ),
          stripeMat,
        );
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(
          r.orientation === 'ns' ? r.center.x : r.center.x + offset,
          0.036,
          r.orientation === 'ns' ? r.center.z + offset : r.center.z,
        );
        root.add(dash);
      }
    }
  }

  // Concrete connector apron between Main Road & Academic Block entrance
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.86 });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.4), apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(-4.0, 0.032, 8.0);
  apron.receiveShadow = true;
  root.add(apron);
  disposables.push(apronMat);

  // 3. Main College Gate
  root.add(buildMainGate(anisotropy, disposables, colliders));

  // 4. TRUE WALKABLE 3-FLOOR ACADEMIC BLOCK (LEFT of main road)
  const academic = buildWalkableAcademicBlock(anisotropy);
  root.add(academic.group);
  colliders.push(...academic.colliders);
  surfaces.push(...academic.surfaces);
  disposables.push(...academic.disposables);

  // 5. TRUE WALKABLE LECTURE HALL (end of right-turning road)
  const lectureHall = buildWalkableLectureHall(anisotropy);
  root.add(lectureHall.group);
  colliders.push(...lectureHall.colliders);
  surfaces.push(...lectureHall.surfaces);
  disposables.push(...lectureHall.disposables);

  // 6. Campus Props (Signposts, Barriers, Benches, Lamps, Scooters, Chai Stall)
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7b5236, roughness: 0.82 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.42, metalness: 0.7 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xffd07b,
    emissiveIntensity: 0.8,
  });
  disposables.push(woodMat, darkMetal, bulbMat);

  for (const p of CAMPUS_PROPS) {
    let obj: THREE.Group;
    if (p.kind === 'chai_stall') {
      obj = buildChaiStall(anisotropy, disposables);
      colliders.push({
        id: p.id,
        minX: p.position.x - 1.0,
        maxX: p.position.x + 1.0,
        minY: 0,
        maxY: 1.5,
        minZ: p.position.z - 1.9,
        maxZ: p.position.z + 1.9,
      });
    } else if (p.kind === 'scooter') {
      obj = buildScooter(p.color ?? 0xc93b3b, disposables);
    } else if (p.kind === 'signpost') {
      obj = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 8), darkMetal);
      post.position.y = 1.5;
      const signTex = createSignTexture(
        p.label ?? 'LECTURE HALL →',
        p.sublabel,
        '#0F2744',
        '#F8FAFC',
        '#60A5FA',
        anisotropy,
        420,
        120,
      );
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.48 });
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 0.12), signMat);
      panel.position.y = 2.6;
      obj.add(post, panel);
      disposables.push(signTex, signMat);
    } else if (p.kind === 'barrier') {
      obj = new THREE.Group();
      [-2.4, 2.4].forEach((bx) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 0.24), darkMetal);
        post.position.set(bx, 0.75, 0);
        obj.add(post);
      });
      const signTex = createSignTexture(
        p.label ?? 'PHASE 2 EXPANSION',
        p.sublabel,
        '#0F2744',
        '#DBEAFE',
        '#2563EB',
        anisotropy,
        480,
        120,
      );
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 0.14), signMat);
      bar.position.y = 1.15;
      obj.add(bar);
      disposables.push(signTex, signMat);
      colliders.push({
        id: p.id,
        minX: p.position.x - 2.6,
        maxX: p.position.x + 2.6,
        minY: 0,
        maxY: 1.8,
        minZ: p.position.z - 0.3,
        maxZ: p.position.z + 0.3,
      });
    } else if (p.kind === 'notice_board') {
      obj = new THREE.Group();
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.12), darkMetal);
      postL.position.set(-1.3, 1.25, 0);
      const postR = postL.clone();
      postR.position.x = 1.3;
      const boardTex = createNoticeBoardTexture(anisotropy);
      const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.72 });
      disposables.push(boardTex, boardMat);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 0.12), boardMat);
      panel.position.set(0, 1.85, 0);
      obj.add(postL, postR, panel);
    } else if (p.kind === 'lamp') {
      obj = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.6, 8), darkMetal);
      pole.position.y = 2.3;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), darkMetal);
      arm.position.set(0.28, 4.55, 0);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bulbMat);
      globe.position.set(0.54, 4.44, 0);
      obj.add(pole, arm, globe);
    } else {
      obj = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.56), woodMat);
      seat.position.y = 0.48;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.08), woodMat);
      back.position.set(0, 0.78, -0.24);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.5), darkMetal);
      legL.position.set(-0.85, 0.24, 0);
      const legR = legL.clone();
      legR.position.x = 0.85;
      obj.add(seat, back, legL, legR);
    }
    obj.position.set(p.position.x, p.position.y, p.position.z);
    obj.rotation.y = p.rotationY ?? 0;
    root.add(obj);
  }

  // 7. Trees framing campus perimeter & roads
  for (const t of CAMPUS_TREES) {
    const tree = t.kind === 'palm'
      ? buildPalmTree(t.scale, disposables)
      : buildShadeTree(t.scale, disposables);
    tree.position.set(t.x, 0, t.z);
    tree.rotation.y = (t.x * 1.3 + t.z * 0.7) % (Math.PI * 2);
    root.add(tree);
  }

  // 8. Distant horizon hills
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x677554, roughness: 0.98 });
  disposables.push(hillMat);
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const dist = 96 + (i % 3) * 12;
    const h = 9 + (i % 4) * 4;
    const mound = new THREE.Mesh(new THREE.ConeGeometry(28, h, 8), hillMat);
    mound.position.set(Math.cos(ang) * dist + 14, h * 0.35 - 1, Math.sin(ang) * dist);
    mound.scale.set(1.8, 1, 1.3);
    root.add(mound);
  }

  // 9. Mission Beacons positioned accurately on their exact floor Y!
  const beacons = new Map<string, MissionBeaconVisual>();
  for (const m of MISSION_TASKS) {
    const g = new THREE.Group();
    g.position.set(m.location.x, m.location.y + 0.08, m.location.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: m.markerColor,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.35, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;

    const beamMat = new THREE.MeshBasicMaterial({
      color: m.markerColor,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.1, 3.0, 16, 1, true), beamMat);
    beam.position.y = 1.5;

    const diamondMat = new THREE.MeshStandardMaterial({
      color: m.markerColor,
      emissive: m.markerColor,
      emissiveIntensity: 0.72,
      roughness: 0.25,
    });
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), diamondMat);
    diamond.position.y = 1.9;

    disposables.push(ringMat, beamMat, diamondMat);
    g.add(ring, beam, diamond);
    root.add(g);

    beacons.set(m.id, { missionId: m.id, group: g, ring, diamond, beam });
  }

  return { root, beacons, colliders, surfaces, disposables };
}
