import * as THREE from 'three';

export function createBoyCharacter() {
  const root = new THREE.Group();

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc99c7c, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x171418, roughness: 0.9 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x222938, roughness: 0.85 });
  const hoodMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.9 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1a1e29, roughness: 0.88 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2b2d35, roughness: 0.75 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x3b2720, roughness: 0.88 });
  const torchMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.7, roughness: 0.3 });

  // Hips (pelvis pivot at y = 0.72)
  const hips = new THREE.Group();
  hips.position.y = 0.72;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.19), jeansMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.21), jacketMat);
  chest.position.y = 0.22;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Hoodie collar + backpack
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 8, 16), hoodMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.44, 0.02);
  torso.add(collar);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.30, 0.13), packMat);
  backpack.position.set(0, 0.23, 0.15);
  backpack.castShadow = true;
  torso.add(backpack);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.48;
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), skinMat);
  head.position.y = 0.12;
  head.scale.set(0.95, 1.05, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.142, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.position.set(0, 0.135, 0.01);
  hairCap.rotation.x = 0.15;
  headGroup.add(hairCap);

  // Legs (left & right articulated thighs + shins + shoes)
  const buildLeg = (side) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.095, -0.02, 0);
    hips.add(hipJoint);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.13), jeansMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.y = -0.34;
    hipJoint.add(kneeJoint);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.32, 0.115), jeansMat);
    shin.position.y = -0.16;
    shin.castShadow = true;
    kneeJoint.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.08, 0.21), shoeMat);
    shoe.position.set(0, -0.32, -0.035);
    shoe.castShadow = true;
    kneeJoint.add(shoe);

    return { hipJoint, kneeJoint };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Arms
  const buildArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 0.40, 0);
    torso.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.25, 0.095), jacketMat);
    upperArm.position.y = -0.125;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.25;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.23, 0.085), jacketMat);
    forearm.position.y = -0.115;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), skinMat);
    hand.position.y = -0.24;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Flashlight attached to Boy's right hand
  const flashlightGroup = new THREE.Group();
  flashlightGroup.position.set(0, -0.24, -0.04);
  rightArm.elbow.add(flashlightGroup);

  const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.18, 10), torchMat);
  torchBody.rotation.x = Math.PI * 0.5;
  flashlightGroup.add(torchBody);

  const torchLensMat = new THREE.MeshBasicMaterial({ color: 0xfff3d1 });
  const torchLens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), torchLensMat);
  torchLens.position.z = -0.092;
  torchLens.rotation.y = Math.PI;
  flashlightGroup.add(torchLens);

  // Real 3D SpotLight + Target + subtle Volumetric Beam Cone
  const spotLight = new THREE.SpotLight(0xfff4dd, 28, 38, Math.PI * 0.26, 0.58, 1.05);
  spotLight.position.set(0, 0, -0.1);
  spotLight.castShadow = false; // Managed dynamically by GameEngine based on graphicsQuality
  spotLight.shadow.mapSize.set(512, 512);
  spotLight.shadow.camera.near = 0.2;
  spotLight.shadow.camera.far = 32;
  spotLight.shadow.bias = -0.0008;

  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, 0, -8);
  flashlightGroup.add(spotLight);
  flashlightGroup.add(spotTarget);
  spotLight.target = spotTarget;

  // Soft close fill light so the boy and immediate foreground remain clearly visible
  const fillLight = new THREE.PointLight(0xffedd0, 3.4, 9.0, 1.15);
  fillLight.position.set(0, 0.25, -0.35);
  flashlightGroup.add(fillLight);

  // Translucent volumetric beam cone
  const coneGeo = new THREE.ConeGeometry(1.75, 7.5, 18, 1, true);
  coneGeo.translate(0, -3.75, 0);
  coneGeo.rotateX(Math.PI * 0.5);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffefd0,
    transparent: true,
    opacity: 0.045,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beamCone = new THREE.Mesh(coneGeo, coneMat);
  beamCone.position.z = -0.1;
  flashlightGroup.add(beamCone);

  return {
    root,
    hips,
    torso,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    flashlightGroup,
    torchLensMat,
    spotLight,
    spotTarget,
    fillLight,
    beamCone,
    coneMat,
    walkCycle: 0,
    prevSin: 0,
  };
}

/**
 * Animates the articulated boy character and returns true on each footstep strike.
 */
export function animateBoy(rig, dt, { speed, isMoving, isSprinting, isCrouching, isJumping = false, pitch, flashlightOn, hurtTimer }) {
  let stepTriggered = false;
  const lerp = Math.min(1, dt * 12);

  // Target hip height & torso lean
  const targetHipY = isCrouching ? 0.54 : 0.72;
  const targetTorsoLean = isCrouching ? 0.34 : isJumping ? 0.14 : isSprinting && isMoving ? 0.24 : isMoving ? 0.08 : 0;

  if (isJumping) {
    rig.hips.position.y += (0.76 - rig.hips.position.y) * lerp;
    rig.leftLeg.hipJoint.rotation.x += (-0.45 - rig.leftLeg.hipJoint.rotation.x) * lerp;
    rig.rightLeg.hipJoint.rotation.x += (0.35 - rig.rightLeg.hipJoint.rotation.x) * lerp;
    rig.leftLeg.kneeJoint.rotation.x += (0.75 - rig.leftLeg.kneeJoint.rotation.x) * lerp;
    rig.rightLeg.kneeJoint.rotation.x += (0.45 - rig.rightLeg.kneeJoint.rotation.x) * lerp;
    rig.leftArm.shoulder.rotation.x += (-0.55 - rig.leftArm.shoulder.rotation.x) * lerp;
    rig.leftArm.elbow.rotation.x += (-0.4 - rig.leftArm.elbow.rotation.x) * lerp;
  } else if (isMoving) {
    const freq = isSprinting ? 13.5 : isCrouching ? 5.6 : 8.5;
    rig.walkCycle += dt * freq;

    const s = Math.sin(rig.walkCycle);
    const c = Math.cos(rig.walkCycle);

    // Trigger footstep audio on leg zero-crossings
    if ((rig.prevSin <= 0 && s > 0) || (rig.prevSin >= 0 && s < 0)) {
      stepTriggered = true;
    }
    rig.prevSin = s;

    const legAmp = isSprinting ? 0.78 : isCrouching ? 0.38 : 0.52;
    const kneeBend = isSprinting ? 0.75 : 0.42;

    rig.leftLeg.hipJoint.rotation.x = s * legAmp;
    rig.rightLeg.hipJoint.rotation.x = -s * legAmp;

    rig.leftLeg.kneeJoint.rotation.x = Math.max(0.05, -c * kneeBend + (isCrouching ? 0.55 : 0.2));
    rig.rightLeg.kneeJoint.rotation.x = Math.max(0.05, c * kneeBend + (isCrouching ? 0.55 : 0.2));

    // Left arm swings opposite to left leg
    const armAmp = isSprinting ? 0.72 : 0.38;
    rig.leftArm.shoulder.rotation.x = -s * armAmp;
    rig.leftArm.elbow.rotation.x = isSprinting ? -0.85 : -0.35;

    // Vertical stride bob & subtle torso twist
    const bob = Math.abs(c) * (isSprinting ? 0.055 : 0.028);
    rig.hips.position.y += (targetHipY + bob - rig.hips.position.y) * lerp;
    rig.torso.rotation.y += (-s * 0.07 - rig.torso.rotation.y) * lerp;
  } else {
    // Idle breathing
    rig.walkCycle += dt * 1.8;
    const breath = Math.sin(rig.walkCycle);
    rig.hips.position.y += (targetHipY + breath * 0.008 - rig.hips.position.y) * lerp;

    rig.leftLeg.hipJoint.rotation.x += ((isCrouching ? -0.35 : 0) - rig.leftLeg.hipJoint.rotation.x) * lerp;
    rig.rightLeg.hipJoint.rotation.x += ((isCrouching ? -0.35 : 0) - rig.rightLeg.hipJoint.rotation.x) * lerp;
    rig.leftLeg.kneeJoint.rotation.x += ((isCrouching ? 0.65 : 0.06) - rig.leftLeg.kneeJoint.rotation.x) * lerp;
    rig.rightLeg.kneeJoint.rotation.x += ((isCrouching ? 0.65 : 0.06) - rig.rightLeg.kneeJoint.rotation.x) * lerp;

    rig.leftArm.shoulder.rotation.x += (0.06 + breath * 0.02 - rig.leftArm.shoulder.rotation.x) * lerp;
    rig.leftArm.elbow.rotation.x += (-0.2 - rig.leftArm.elbow.rotation.x) * lerp;
    rig.torso.rotation.y += (0 - rig.torso.rotation.y) * lerp;
  }

  // Torso lean + hurt flinch
  const hurtRecoil = hurtTimer > 0 ? Math.sin(hurtTimer * 25) * 0.22 : 0;
  rig.torso.rotation.x += (targetTorsoLean - hurtRecoil - rig.torso.rotation.x) * lerp;

  // Head subtly follows pitch
  rig.headGroup.rotation.x += (THREE.MathUtils.clamp(pitch * 0.55, -0.45, 0.45) - rig.headGroup.rotation.x) * lerp;

  // Right arm aims flashlight forward in camera pitch direction
  const targetRightShoulderX = flashlightOn
    ? 1.15 - THREE.MathUtils.clamp(pitch, -0.65, 0.65)
    : isMoving
    ? Math.sin(rig.walkCycle) * 0.35
    : 0.08;
  const targetRightElbowX = flashlightOn ? -0.25 : -0.22;

  rig.rightArm.shoulder.rotation.x += (targetRightShoulderX - rig.rightArm.shoulder.rotation.x) * lerp;
  rig.rightArm.elbow.rotation.x += (targetRightElbowX - rig.rightArm.elbow.rotation.x) * lerp;

  // Aim flashlight target subtly with pitch
  rig.spotTarget.position.y = Math.sin(-pitch * 0.35) * 1.4;

  return stepTriggered;
}

export function createCreatureCharacter() {
  const root = new THREE.Group();

  const shadowMat = new THREE.MeshStandardMaterial({
    color: 0x07070a,
    roughness: 0.95,
    metalness: 0.05,
    emissive: 0x160512,
    emissiveIntensity: 0.35,
  });
  const shroudMat = new THREE.MeshStandardMaterial({
    color: 0x0c0b10,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1e38 });

  const body = new THREE.Group();
  root.add(body);

  // Tall tattered shroud lower body
  const lowerRobe = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.55, 10, 1, true), shroudMat);
  lowerRobe.position.y = 0.85;
  lowerRobe.castShadow = true;
  body.add(lowerRobe);

  const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.78, 8), shadowMat);
  upperTorso.position.y = 1.68;
  upperTorso.castShadow = true;
  body.add(upperTorso);

  // Hunched neck + void head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.08, -0.08);
  body.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), shadowMat);
  head.scale.set(0.86, 1.28, 0.95);
  head.position.y = 0.14;
  headGroup.add(head);

  // Twin glowing crimson eyes
  const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.062, 0.15, -0.155);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.062, 0.15, -0.155);
  headGroup.add(leftEye, rightEye);

  // Eerie red aura point light around creature head
  const auraLight = new THREE.PointLight(0xc1121f, 1.5, 7.5, 1.6);
  auraLight.position.set(0, 1.9, -0.2);
  body.add(auraLight);

  // Long spindly arms with claws
  const buildLongArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.28, 1.96, 0);
    body.add(arm);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.62, 6), shadowMat);
    upper.position.y = -0.31;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.y = -0.62;
    arm.add(forearm);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.64, 6), shadowMat);
    lower.position.y = -0.32;
    forearm.add(lower);

    return { arm, forearm };
  };

  const leftArm = buildLongArm(-1);
  const rightArm = buildLongArm(1);

  // Orbiting dark wisps
  const wisps = new THREE.Group();
  wisps.position.y = 1.3;
  const wispMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.35 });
  for (let i = 0; i < 6; i++) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), wispMat);
    const a = (i / 6) * Math.PI * 2;
    w.position.set(Math.cos(a) * 0.55, (i % 3) * 0.35 - 0.3, Math.sin(a) * 0.55);
    wisps.add(w);
  }
  body.add(wisps);

  return {
    root,
    body,
    headGroup,
    leftArm,
    rightArm,
    wisps,
    auraLight,
    eyeMat,
    animTime: 0,
  };
}

export function animateCreature(rig, dt, aiState, distToPlayer) {
  rig.animTime += dt * (aiState === 'CHASE' ? 5.8 : 2.2);
  const t = rig.animTime;

  // Hover & sway
  rig.body.position.y = Math.sin(t) * 0.08 + 0.06;
  rig.wisps.rotation.y += dt * (aiState === 'CHASE' ? 3.5 : 1.1);

  // Head eerie twitch when close or chasing
  const twitchFreq = aiState === 'CHASE' || distToPlayer < 10 ? 13 : 3;
  rig.headGroup.rotation.z = Math.sin(t * 1.7) * 0.16 + (Math.random() < 0.04 ? (Math.random() - 0.5) * 0.45 : 0);
  rig.headGroup.rotation.x = aiState === 'CHASE' ? -0.18 : 0.1 + Math.sin(t * 0.5) * 0.08;

  if (aiState === 'CHASE') {
    // Reaching outstretched arms
    rig.leftArm.arm.rotation.x = 1.25 + Math.sin(t * 1.4) * 0.25;
    rig.rightArm.arm.rotation.x = 1.25 - Math.sin(t * 1.4) * 0.25;
    rig.leftArm.forearm.rotation.x = -0.35;
    rig.rightArm.forearm.rotation.x = -0.35;
    rig.auraLight.intensity = 2.4 + Math.sin(t * twitchFreq) * 0.6;
  } else {
    rig.leftArm.arm.rotation.x = 0.25 + Math.sin(t * 0.9) * 0.15;
    rig.rightArm.arm.rotation.x = 0.25 - Math.sin(t * 0.9) * 0.15;
    rig.leftArm.forearm.rotation.x = -0.25;
    rig.rightArm.forearm.rotation.x = -0.25;
    rig.auraLight.intensity = 1.2 + Math.sin(t * 2) * 0.25;
  }
}
