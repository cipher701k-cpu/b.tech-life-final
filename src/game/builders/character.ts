import * as THREE from 'three';

export interface ArticulatedCharacter {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  bowlGroup?: THREE.Group;
  coinsMesh?: THREE.InstancedMesh;
  contactShadow: THREE.Mesh;
}

export interface CharacterOptions {
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  hasBackpack?: boolean;
  hasSunglasses?: boolean;
  isGraduate?: boolean;
  isSeatedBeggar?: boolean;
  holdsBowl?: boolean;
  shadowTexture: THREE.Texture;
}

/**
 * Builds a composite multi-part 3D character pivoted cleanly at ground center (y = 0).
 */
export function buildCharacter(opts: CharacterOptions): ArticulatedCharacter {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Soft radial contact shadow grounded slightly above y = 0
  const shadowMat = new THREE.MeshBasicMaterial({
    map: opts.shadowTexture,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(opts.isSeatedBeggar ? 0.85 : 0.62, 20), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  group.add(contactShadow);

  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skinColor, roughness: 0.68, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: opts.shirtColor, roughness: 0.82, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor, roughness: 0.86, metalness: 0.0 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf1ece4, roughness: 0.55, metalness: 0.05 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.9 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.78 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x2f2119, roughness: 0.45, metalness: 0.15 });

  // Legs
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  const legGeo = new THREE.BoxGeometry(0.2, 0.7, 0.22);
  const shoeGeo = new THREE.BoxGeometry(0.22, 0.12, 0.34);
  const soleGeo = new THREE.BoxGeometry(0.23, 0.04, 0.35);

  const makeLeg = (target: THREE.Group, x: number) => {
    target.position.set(x, opts.isSeatedBeggar ? 0.16 : 0.76, 0);
    const thigh = new THREE.Mesh(legGeo, pantsMat);
    thigh.position.y = -0.34;
    thigh.castShadow = true;
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.7, 0.05);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.74, 0.05);
    target.add(thigh, shoe, sole);
    bodyPivot.add(target);
  };

  makeLeg(leftLeg, -0.14);
  makeLeg(rightLeg, 0.14);

  // Torso
  const torsoY = opts.isSeatedBeggar ? 0.5 : 1.08;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.28), shirtMat);
  torso.position.y = torsoY;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Belt / waist detail
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.3), beltMat);
  belt.position.y = torsoY - 0.28;
  bodyPivot.add(belt);

  // Shirt collar accent
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 0.22),
    new THREE.MeshStandardMaterial({ color: opts.isGraduate ? 0xf5c542 : 0xede7dd, roughness: 0.7 }),
  );
  collar.position.set(0, torsoY + 0.31, 0.04);
  bodyPivot.add(collar);

  // Optional Engineering Student Backpack
  if (opts.hasBackpack) {
    const packMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.74 });
    const pocketMat = new THREE.MeshStandardMaterial({ color: 0xd96b38, roughness: 0.68 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.2), packMat);
    pack.position.set(0, torsoY + 0.02, -0.22);
    pack.castShadow = true;
    const frontPocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.06), pocketMat);
    frontPocket.position.set(0, torsoY - 0.08, -0.33);
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.32), packMat);
    strapL.position.set(-0.15, torsoY + 0.06, 0);
    const strapR = strapL.clone();
    strapR.position.x = 0.15;
    bodyPivot.add(pack, frontPocket, strapL, strapR);
  }

  // Optional Graduation Gown trim (for 4 Years Later scene!)
  if (opts.isGraduate) {
    const gownMat = new THREE.MeshStandardMaterial({ color: 0x1e2029, roughness: 0.88 });
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.68, 12), gownMat);
    robe.position.y = torsoY - 0.06;
    robe.castShadow = true;
    const stole = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.5, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xdba53a, roughness: 0.5, metalness: 0.25 }),
    );
    stole.position.set(0, torsoY + 0.05, 0.03);
    bodyPivot.add(robe, stole);
  }

  // Arms
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const sleeveGeo = new THREE.BoxGeometry(0.15, 0.28, 0.16);
  const forearmGeo = new THREE.BoxGeometry(0.12, 0.34, 0.13);
  const handGeo = new THREE.SphereGeometry(0.07, 10, 8);

  const makeArm = (target: THREE.Group, x: number) => {
    target.position.set(x, torsoY + 0.24, 0);
    const sleeve = new THREE.Mesh(sleeveGeo, opts.isGraduate ? new THREE.MeshStandardMaterial({ color: 0x1e2029, roughness: 0.88 }) : shirtMat);
    sleeve.position.y = -0.12;
    sleeve.castShadow = true;
    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.y = -0.4;
    forearm.castShadow = true;
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.58;
    target.add(sleeve, forearm, hand);
    bodyPivot.add(target);
  };

  makeArm(leftArm, -0.33);
  makeArm(rightArm, 0.33);

  // Head
  const head = new THREE.Group();
  head.position.set(0, torsoY + 0.42, 0);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 10), skinMat);
  neck.position.y = -0.02;
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), skinMat);
  cranium.position.y = 0.18;
  cranium.castShadow = true;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.34), hairMat);
  hair.position.set(0, 0.32, -0.01);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.12), hairMat);
  hairBack.position.set(0, 0.2, -0.12);

  head.add(neck, cranium, hair, hairBack);

  // Eyes / Sunglasses
  if (opts.hasSunglasses) {
    const shadeMat = new THREE.MeshPhysicalMaterial({
      color: 0x11151d,
      roughness: 0.12,
      metalness: 0.8,
      clearcoat: 1,
    });
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.03), shadeMat);
    lensL.position.set(-0.075, 0.2, 0.165);
    const lensR = lensL.clone();
    lensR.position.x = 0.075;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.025), shadeMat);
    bridge.position.set(0, 0.21, 0.165);
    head.add(lensL, lensR, bridge);
  } else {
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1614 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), eyeMat);
    eyeL.position.set(-0.07, 0.2, 0.162);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    head.add(eyeL, eyeR);
  }

  // Optional Graduation Mortarboard Cap (tilted comedically for the beggar!)
  if (opts.isGraduate) {
    const capGroup = new THREE.Group();
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1a1d26, roughness: 0.82 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2bf49, roughness: 0.35, metalness: 0.7 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.1, 12), capMat);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.46), capMat);
    board.position.y = 0.06;
    board.castShadow = true;
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), goldMat);
    button.position.y = 0.085;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 0.18, 8), goldMat);
    tassel.position.set(0.18, -0.02, 0.08);
    capGroup.add(crown, board, button, tassel);
    capGroup.position.set(0.03, 0.415, -0.02);
    capGroup.rotation.z = -0.15;
    capGroup.rotation.x = -0.06;
    head.add(capGroup);
  }

  bodyPivot.add(head);

  let bowlGroup: THREE.Group | undefined;
  let coinsMesh: THREE.InstancedMesh | undefined;

  const needsBowl = Boolean(opts.isSeatedBeggar || opts.holdsBowl);

  if (opts.isSeatedBeggar) {
    // Cross-legged seated posture
    leftLeg.rotation.x = -Math.PI * 0.46;
    leftLeg.rotation.z = -0.45;
    rightLeg.rotation.x = -Math.PI * 0.46;
    rightLeg.rotation.z = 0.45;

    // Arms reaching forward holding steel begging bowl
    leftArm.rotation.x = -Math.PI * 0.42;
    leftArm.rotation.z = 0.24;
    rightArm.rotation.x = -Math.PI * 0.42;
    rightArm.rotation.z = -0.24;

    // Slightly drooping hopeful head pose
    head.rotation.x = 0.16;
  } else if (opts.holdsBowl) {
    // Standing B.Tech graduate cradling the OUTER rim of the begging bowl with both hands
    leftArm.rotation.set(-1.3, 0, 0.03);
    rightArm.rotation.set(-1.3, 0, -0.03);
    head.rotation.x = 0.08;
  }

  if (needsBowl) {
    // Metallic LatheGeometry steel begging bowl (katori)
    bowlGroup = new THREE.Group();
    const bowlPoints = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.15, 0.0),
      new THREE.Vector2(0.23, 0.075),
      new THREE.Vector2(0.27, 0.19),
      new THREE.Vector2(0.29, 0.21),
      new THREE.Vector2(0.265, 0.21),
      new THREE.Vector2(0.22, 0.085),
      new THREE.Vector2(0.135, 0.025),
      new THREE.Vector2(0.001, 0.025),
    ];
    const bowlGeo = new THREE.LatheGeometry(bowlPoints, 24);
    const bowlMat = new THREE.MeshStandardMaterial({
      color: 0xd9e2ec,
      metalness: 0.9,
      roughness: 0.2,
    });
    const bowlMesh = new THREE.Mesh(bowlGeo, bowlMat);
    bowlMesh.castShadow = true;
    bowlGroup.add(bowlMesh);

    // Subtle dark inner rim ring so the bowl silhouette reads sharply from behind & above
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.277, 0.012, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.94, roughness: 0.15 }),
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.21;
    bowlGroup.add(rimRing);

    // Pre-allocated instanced coins resting inside the bowl
    const coinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.012, 12);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      metalness: 0.9,
      roughness: 0.24,
    });
    coinsMesh = new THREE.InstancedMesh(coinGeo, coinMat, 40);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 40; i++) {
      const ang = i * 2.39996;
      const rad = Math.min(0.16, 0.027 * Math.sqrt(i));
      const layer = Math.floor(i / 14);
      dummy.position.set(Math.cos(ang) * rad, 0.04 + layer * 0.015, Math.sin(ang) * rad);
      dummy.rotation.set(0.1 * ((i % 3) - 1), i * 0.6, 0.08 * ((i % 2) * 2 - 1));
      dummy.scale.setScalar(i < 4 ? 1 : 0); // Start with 4 sad coins inside
      dummy.updateMatrix();
      coinsMesh.setMatrixAt(i, dummy.matrix);
    }
    coinsMesh.instanceMatrix.needsUpdate = true;
    coinsMesh.computeBoundingSphere();
    bowlGroup.add(coinsMesh);

    if (opts.isSeatedBeggar) {
      bowlGroup.position.set(0, 0.42, 0.56);
    } else {
      // Positioned squarely between standing hands at (x=+-0.19, y=torsoY+0.10, z=0.55)
      bowlGroup.position.set(0, torsoY - 0.05, 0.55);
    }
    bodyPivot.add(bowlGroup);
  }

  return {
    group,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    bowlGroup,
    coinsMesh,
    contactShadow,
  };
}

/**
 * Distance-synced walk/idle animation for grounded characters.
 */
export function updateCharacterGait(
  char: ArticulatedCharacter,
  walkPhase: number,
  speedNorm: number,
  elapsed: number,
  holdsBowl = false,
  bowlShake = 0,
): void {
  const swing = Math.sin(walkPhase) * 0.58 * speedNorm;
  const bounce = Math.abs(Math.sin(walkPhase)) * 0.065 * speedNorm;

  char.leftLeg.rotation.x = swing;
  char.rightLeg.rotation.x = -swing;

  if (holdsBowl) {
    // Keep both arms cradling the outer rim of the begging bowl with natural walk sway + shake feedback
    const carrySway = Math.sin(walkPhase) * 0.04 * speedNorm;
    const armShake = bowlShake * 2.1;
    char.leftArm.rotation.set(-1.3 + carrySway + armShake, 0, 0.03);
    char.rightArm.rotation.set(-1.3 + carrySway + armShake, 0, -0.03);
    if (char.bowlGroup) {
      char.bowlGroup.position.y = 1.03 + Math.abs(bowlShake) * 0.1 + carrySway * 0.15;
      char.bowlGroup.rotation.z = bowlShake;
      char.bowlGroup.rotation.x = carrySway * 0.28;
    }
    char.head.rotation.y = Math.sin(elapsed * 0.9) * 0.1 * (1 - speedNorm * 0.7);
    char.head.rotation.x = 0.08 + Math.sin(elapsed * 1.4) * 0.03;
  } else {
    char.leftArm.rotation.x = -swing * 0.78;
    char.rightArm.rotation.x = swing * 0.78;
  }

  // Idle breathing when standing still
  const idleBob = (1 - speedNorm) * Math.sin(elapsed * 2.4) * 0.016;
  char.bodyPivot.position.y = bounce + idleBob;
  // Subtle forward lean while moving/sprinting (gentler when carefully carrying the bowl)
  char.bodyPivot.rotation.x = speedNorm * (holdsBowl ? 0.045 : 0.085);
}
