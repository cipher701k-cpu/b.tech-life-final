import * as THREE from 'three';
import { DEFAULT_ENDING, MARKET_STALLS } from '../content';
import {
  createAwningTexture,
  createCardboardSignTexture,
  createCobbleTexture,
  createSignTexture,
} from '../textures';
import type { BoxCollider3D, WalkSurface } from '../content/types';
import type { ArticulatedCharacter } from './character';

export interface MarketWorldAssets {
  root: THREE.Group;
  beggar?: ArticulatedCharacter;
  colliders: BoxCollider3D[];
  surfaces: WalkSurface[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  playerSpawn: { x: number; y: number; z: number };
  bowlWorldTarget: { x: number; y: number; z: number };
  flyingCoins: THREE.Mesh[];
  disposables: Array<{ dispose: () => void }>;
}

function buildAutoRickshaw(disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshPhysicalMaterial({ color: 0x1e6b46, roughness: 0.34, clearcoat: 0.5 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf0be32, roughness: 0.42 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0x22201d, roughness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x89c2d9, roughness: 0.12, metalness: 0.2, clearcoat: 0.9 });
  disposables.push(greenMat, yellowMat, canvasMat, tireMat, glassMat);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.55, 2.65), greenMat);
  chassis.position.set(0, 0.52, 0);
  chassis.castShadow = true;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.8), yellowMat);
  nose.position.set(0, 0.68, 1.02);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.08), glassMat);
  windshield.position.set(0, 1.32, 0.9);
  windshield.rotation.x = -0.2;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 2.45), canvasMat);
  roof.position.set(0, 1.72, -0.05);
  roof.castShadow = true;

  // 3 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.16, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const frontW = new THREE.Mesh(wheelGeo, tireMat);
  frontW.position.set(0, 0.28, 1.15);
  const rearL = frontW.clone();
  rearL.position.set(-0.68, 0.28, -0.82);
  const rearR = frontW.clone();
  rearR.position.set(0.68, 0.28, -0.82);

  // Side support pillars
  const pillarGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.92, 6);
  [[-0.64, 0.82], [0.64, 0.82], [-0.64, -1.18], [0.64, -1.18]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(pillarGeo, yellowMat);
    p.position.set(px, 1.25, pz);
    g.add(p);
  });

  // Glowing headlight
  const lightMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
  );
  lightMesh.position.set(0, 0.66, 1.43);

  g.add(chassis, nose, windshield, roof, frontW, rearL, rearR, lightMesh);
  return g;
}

/**
 * Builds the dusky-evening street market for the "4 Years Later..." ending scene.
 */
export function buildMarketWorld(
  anisotropy: number,
  _shadowTexture: THREE.Texture,
): MarketWorldAssets {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: BoxCollider3D[] = [];
  const surfaces: WalkSurface[] = [];
  const bounds = { minX: -18.5, maxX: 18.5, minZ: -1.9, maxZ: 9.8 };

  // Cobblestone bazaar street ground
  const cobbleTex = createCobbleTexture(anisotropy);
  const streetMat = new THREE.MeshStandardMaterial({ map: cobbleTex, color: 0xb0a498, roughness: 0.94 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 120), streetMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  disposables.push(cobbleTex, streetMat);

  // Raised sidewalk along north storefronts (with smooth WalkSurface support)
  const sidewalkH = 0.12;
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x73685e, roughness: 0.9 });
  const curbLipMat = new THREE.MeshStandardMaterial({ color: 0x164e8a, roughness: 0.78 });
  const curb = new THREE.Mesh(new THREE.BoxGeometry(54, sidewalkH, 5.2), sidewalkMat);
  curb.position.set(0, sidewalkH / 2, -1.6);
  curb.receiveShadow = true;
  const curbLip = new THREE.Mesh(new THREE.BoxGeometry(54, sidewalkH + 0.01, 0.22), curbLipMat);
  curbLip.position.set(0, (sidewalkH + 0.01) / 2, 1.02);
  root.add(curb, curbLip);
  disposables.push(sidewalkMat, curbLipMat);

  surfaces.push({
    id: 'market_north_sidewalk',
    kind: 'floor',
    minX: -27,
    maxX: 27,
    minZ: -4.2,
    maxZ: 1.24,
    y: sidewalkH,
  });

  // Opposite south curb edge for framing
  const southCurb = new THREE.Mesh(new THREE.BoxGeometry(54, sidewalkH, 4.0), sidewalkMat);
  southCurb.position.set(0, sidewalkH / 2, 11.4);
  southCurb.receiveShadow = true;
  const southLip = new THREE.Mesh(new THREE.BoxGeometry(54, sidewalkH + 0.01, 0.22), curbLipMat);
  southLip.position.set(0, (sidewalkH + 0.01) / 2, 9.42);
  root.add(southCurb, southLip);
  surfaces.push({
    id: 'market_south_sidewalk',
    kind: 'floor',
    minX: -27,
    maxX: 27,
    minZ: 9.25,
    maxZ: 13.5,
    y: sidewalkH,
  });

  // Background bazaar building facades framing the street in rich moody evening tones
  const facadeColors = [0x8f5d47, 0x465a66, 0x7a483b, 0x8c7050, 0x5d4c49];
  for (let i = -3; i <= 3; i++) {
    const fMat = new THREE.MeshStandardMaterial({
      color: facadeColors[Math.abs(i * 3) % facadeColors.length],
      roughness: 0.9,
    });
    const winLitMat = new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: 0xffa036,
      emissiveIntensity: 0.85,
    });
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.85 });
    disposables.push(fMat, winLitMat, shutterMat);

    const bw = 7.4;
    const bh = 9 + (Math.abs(i * 2) % 3) * 2.2;
    const building = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 5.5), fMat);
    building.position.set(i * 7.6, bh / 2, -6.8);
    building.receiveShadow = true;
    root.add(building);

    // Warm lit upstairs windows with shutters
    for (let wx = -2; wx <= 2; wx += 2) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.62, 0.12), shutterMat);
      frame.position.set(i * 7.6 + wx, 5.6, -4.04);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.36), winLitMat);
      win.position.set(i * 7.6 + wx, 5.6, -3.96);
      root.add(frame, win);
    }

    // Opposite row behind the camera for depth
    const backBuilding = new THREE.Mesh(new THREE.BoxGeometry(bw, bh - 1, 5.5), fMat);
    backBuilding.position.set(i * 7.6, (bh - 1) / 2, 16.5);
    root.add(backBuilding);
  }

  // Colorful striped awning stalls (spread slightly wider so center hero breathes cleanly)
  for (const s of MARKET_STALLS) {
    const stall = new THREE.Group();
    const xPos = s.position.x + (s.position.x > 0 && s.position.x < 7 ? 1.3 : s.position.x < 0 && s.position.x > -7 ? -1.1 : 0);
    stall.position.set(xPos, s.position.y, s.position.z);
    stall.rotation.y = s.rotationY;

    const counterMat = new THREE.MeshStandardMaterial({ color: s.counterColor, roughness: 0.88 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c2420, roughness: 0.72 });
    const awnTex = createAwningTexture(s.awningColorA, s.awningColorB, anisotropy);
    const awnMat = new THREE.MeshStandardMaterial({ map: awnTex, color: 0xd9cbb8, roughness: 0.8, side: THREE.DoubleSide });
    const signTex = createSignTexture(
      s.signText,
      undefined,
      '#1e1814',
      '#faf0dd',
      `#${s.awningColorA.toString(16).padStart(6, '0')}`,
      anisotropy,
      384,
      96,
    );
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 });
    disposables.push(counterMat, poleMat, awnTex, awnMat, signTex, signMat);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 1.6), counterMat);
    counter.position.y = 0.575;
    counter.castShadow = true;
    counter.receiveShadow = true;
    stall.add(counter);

    // Colorful goods crates on counter
    for (let gIdx = -1; gIdx <= 1; gIdx++) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.34, 0.75),
        new THREE.MeshStandardMaterial({
          color: gIdx === 0 ? 0xb56d22 : gIdx < 0 ? 0x3b6331 : 0x992e28,
          roughness: 0.85,
        }),
      );
      crate.position.set(gIdx * 1.25, 1.32, 0.1);
      stall.add(crate);
    }

    [[-2.0, -0.65], [2.0, -0.65], [-2.0, 0.65], [2.0, 0.65]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.12), poleMat);
      post.position.set(px, 1.4, pz);
      stall.add(post);
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 2.6), awnMat);
    roof.position.set(0, 2.8, 0.25);
    roof.rotation.x = 0.2;
    stall.add(roof);

    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.72, 0.14), signMat);
    sign.position.set(0, 3.25, 0.95);
    stall.add(sign);

    root.add(stall);

    // Solid collider matching the stall counter footprint
    colliders.push({
      id: `market_stall_${s.id}`,
      minX: xPos - 2.35,
      maxX: xPos + 2.35,
      minY: 0,
      maxY: 3.4,
      minZ: s.position.z - 0.9,
      maxZ: s.position.z + 0.9,
    });
  }

  // North & south building row colliders
  colliders.push(
    { id: 'market_north_buildings', minX: -30, maxX: 30, minY: 0, maxY: 14, minZ: -9.6, maxZ: -3.95 },
    { id: 'market_south_buildings', minX: -30, maxX: 30, minY: 0, maxY: 14, minZ: 13.4, maxZ: 19.5 },
  );

  // Subtle street dustbins (cohesive blue-and-white campus neighborhood feel)
  const binBlue = new THREE.MeshStandardMaterial({ color: 0x164e8a, roughness: 0.62 });
  const binRim = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
  disposables.push(binBlue, binRim);
  [[-14.2, 0.25], [14.2, 0.25]].forEach(([bx, bz], idx) => {
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.72, 12), binBlue);
    bin.position.set(bx, sidewalkH + 0.36, bz);
    bin.castShadow = true;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), binRim);
    lid.position.set(bx, sidewalkH + 0.74, bz);
    root.add(bin, lid);
    colliders.push({
      id: `market_bin_${idx}`,
      minX: bx - 0.32,
      maxX: bx + 0.32,
      minY: 0,
      maxY: 1.0,
      minZ: bz - 0.32,
      maxZ: bz + 0.32,
    });
  });

  // Hanging Market Road Signpost (board mounted cleanly in front of pole)
  const streetSignTex = createSignTexture(
    'MAIN MARKET RD',
    'EVENING BAZAAR · FREE WIFI',
    '#164e8a',
    '#f8fafc',
    '#93c5fd',
    anisotropy,
    384,
    112,
  );
  const streetSignMat = new THREE.MeshStandardMaterial({ map: streetSignTex, roughness: 0.45 });
  const poleDark = new THREE.MeshStandardMaterial({ color: 0x0f2744, roughness: 0.65, metalness: 0.3 });
  const postX = -2.85;
  const postZ = -0.05;
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.6, 8), poleDark);
  signPost.position.set(postX, 1.8, postZ);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.58, 0.08), streetSignMat);
  signBoard.position.set(postX, 3.32, postZ + 0.12);
  root.add(signPost, signBoard);
  disposables.push(streetSignTex, streetSignMat, poleDark);
  colliders.push({
    id: 'market_sign_post',
    minX: postX - 0.18,
    maxX: postX + 0.18,
    minY: 0,
    maxY: 3.6,
    minZ: postZ - 0.18,
    maxZ: postZ + 0.24,
  });

  // Storefront rolling shutter & humorous signboard behind the graduate's spot
  const shutterBodyMat = new THREE.MeshStandardMaterial({ color: 0x243b55, roughness: 0.72, metalness: 0.35 });
  const shutterSlats = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.75, 0.14), shutterBodyMat);
  shutterSlats.position.set(0, 1.48, -3.98);
  const centerShopTex = createSignTexture(
    'PLACEMENT CELL ANNEX',
    'OFF-CAMPUS · CLOSED TODAY',
    '#0f2744',
    '#f8fafc',
    '#60a5fa',
    anisotropy,
    512,
    120,
  );
  const centerShopMat = new THREE.MeshStandardMaterial({ map: centerShopTex, roughness: 0.5 });
  const centerShopSign = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.85, 0.16), centerShopMat);
  centerShopSign.position.set(0, 3.25, -3.92);
  root.add(shutterSlats, centerShopSign);
  disposables.push(shutterBodyMat, centerShopTex, centerShopMat);

  // Hanging festive bazaar string bulbs across the street (warm glowing accents)
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd97d });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1c1714 });
  disposables.push(bulbMat, wireMat);

  [-6.5, 0, 6.5].forEach((sx) => {
    const wire = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 14.5), wireMat);
    wire.position.set(sx, 4.9, 4.0);
    root.add(wire);
    for (let z = -2.2; z <= 10.2; z += 1.6) {
      const sag = Math.sin(((z + 2.2) / 12.4) * Math.PI) * 0.45;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), bulbMat);
      bulb.position.set(sx, 4.8 - sag, z);
      root.add(bulb);
    }
  });

  // Gentle balanced evening pools (strictly <= 3 unshadowed PointLights)
  const warmLightCenter = new THREE.PointLight(0xffb45c, 5.5, 16, 1.6);
  warmLightCenter.position.set(0, 3.8, 1.4);
  const warmLightLeft = new THREE.PointLight(0xff9c4a, 3.5, 14, 1.6);
  warmLightLeft.position.set(-7, 3.8, 1.5);
  const warmLightRight = new THREE.PointLight(0xffc275, 3.5, 14, 1.6);
  warmLightRight.position.set(7, 3.8, 1.5);
  root.add(warmLightCenter, warmLightLeft, warmLightRight);

  // Iconic parked yellow-green Auto Rickshaw clearly framed along the east curb
  const auto = buildAutoRickshaw(disposables);
  const autoX = 5.4;
  const autoZ = 2.05;
  auto.position.set(autoX, 0, autoZ);
  auto.rotation.y = -Math.PI / 2 + 0.14;
  root.add(auto);
  colliders.push({
    id: 'market_auto_rickshaw',
    minX: autoX - 1.42,
    maxX: autoX + 1.42,
    minY: 0,
    maxY: 2.0,
    minZ: autoZ - 0.88,
    maxZ: autoZ + 0.88,
  });

  // Worn burlap mat marking the graduate's home spot on the sidewalk
  const matTexMat = new THREE.MeshStandardMaterial({ color: 0x6e4e34, roughness: 0.96 });
  const sitMat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.04, 1.85), matTexMat);
  sitMat.position.set(0, sidewalkH + 0.02, -0.35);
  sitMat.receiveShadow = true;
  root.add(sitMat);
  disposables.push(matTexMat);

  // Leaning Cardboard Begging Sign ("B.TECH (HONS.) / PLEASE GIVE ₹10 / CAN FIX WI-FI")
  const cardTex = createCardboardSignTexture(
    DEFAULT_ENDING.signLine1,
    DEFAULT_ENDING.signLine2,
    DEFAULT_ENDING.signLine3,
    anisotropy,
  );
  const cardMat = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.92 });
  const cardboard = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.02, 0.06), cardMat);
  cardboard.position.set(-1.82, sidewalkH + 0.5, -0.68);
  cardboard.rotation.y = 0.4;
  cardboard.rotation.x = -0.18;
  cardboard.castShadow = true;
  root.add(cardboard);
  disposables.push(cardTex, cardMat);
  colliders.push({
    id: 'market_cardboard_sign',
    minX: -2.38,
    maxX: -1.26,
    minY: 0,
    maxY: 1.2,
    minZ: -1.02,
    maxZ: -0.35,
  });

  // Rolled degree certificate tied with red ribbon lying beside the mat
  const scrollMat = new THREE.MeshStandardMaterial({ color: 0xebe0c6, roughness: 0.8 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xa62121, roughness: 0.5 });
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.58, 12), scrollMat);
  scroll.rotation.z = Math.PI / 2;
  scroll.rotation.y = 0.35;
  scroll.position.set(1.05, sidewalkH + 0.06, -0.45);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.08, 12), ribbonMat);
  ribbon.rotation.z = Math.PI / 2;
  ribbon.rotation.y = 0.35;
  ribbon.position.set(1.05, sidewalkH + 0.06, -0.45);
  root.add(scroll, ribbon);
  disposables.push(scrollMat, ribbonMat);

  // Pooled animated tossed coins
  const coinGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.014, 12);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.92, roughness: 0.22 });
  disposables.push(coinGeo, coinMat);
  const flyingCoins: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(coinGeo, coinMat);
    c.visible = false;
    root.add(c);
    flyingCoins.push(c);
  }

  return {
    root,
    colliders,
    surfaces,
    bounds,
    playerSpawn: { x: 0, y: sidewalkH, z: -0.1 },
    bowlWorldTarget: { x: 0, y: 1.15, z: 0.45 },
    flyingCoins,
    disposables,
  };
}
