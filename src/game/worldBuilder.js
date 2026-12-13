import * as THREE from 'three';
import {
  DOOR_SPECS,
  JOURNAL_NOTES,
  RUNE_SYMBOLS,
  TRUTH_FRAGMENTS,
  WALL_SPECS,
  WARDROBE_SPOTS,
} from './gameData.js';
import { getGameTextures } from './textures.js';

export function buildHauntedWorld(scene, graphicsQuality = 'high') {
  const tex = getGameTextures();
  const colliders = [];
  const interactables = [];
  const doors = {};
  const wardrobes = {};
  const pillars = [];
  const flickerLights = [];
  const houseLights = [];
  const pickups = [];

  const addBoxCollider = (cx, cz, w, d, tag = 'wall') => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const col = { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, tag };
    colliders.push(col);
    return col;
  };

  // --- LIGHTING ---
  const ambientLight = new THREE.AmbientLight(0x3a4668, 0.65);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0x6478a8, 0x1e1d28, 0.72);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight(0xa3bcf5, 1.65);
  moonLight.position.set(18, 28, 26);
  moonLight.castShadow = false; // Avoid full-compound shadow pass per frame for locked 60fps
  scene.add(moonLight);

  const lightningLight = new THREE.DirectionalLight(0xcfd8ff, 0);
  lightningLight.position.set(-14, 24, 20);
  scene.add(lightningLight);

  // --- FLOORS & CEILING ---
  const courtyardGeo = new THREE.PlaneGeometry(52, 26);
  const courtyardMat = new THREE.MeshLambertMaterial({
    map: tex.courtyardGround,
  });
  const courtyardFloor = new THREE.Mesh(courtyardGeo, courtyardMat);
  courtyardFloor.rotation.x = -Math.PI * 0.5;
  courtyardFloor.position.set(0, 0, 27);
  courtyardFloor.receiveShadow = true;
  scene.add(courtyardFloor);

  const indoorGeo = new THREE.PlaneGeometry(46, 58);
  const indoorMat = new THREE.MeshLambertMaterial({
    map: tex.woodFloor,
  });
  const indoorFloor = new THREE.Mesh(indoorGeo, indoorMat);
  indoorFloor.rotation.x = -Math.PI * 0.5;
  indoorFloor.position.set(0, 0.005, -15);
  indoorFloor.receiveShadow = true;
  scene.add(indoorFloor);

  // Mansion + Sanctum Ceiling (y = 4.65)
  const ceilingMat = new THREE.MeshLambertMaterial({
    color: 0x101116,
    side: THREE.DoubleSide,
  });
  const mansionCeiling = new THREE.Mesh(new THREE.PlaneGeometry(46, 30.5), ceilingMat);
  mansionCeiling.rotation.x = Math.PI * 0.5;
  mansionCeiling.position.set(0, 4.65, -1.1);
  scene.add(mansionCeiling);

  const sanctumCeiling = new THREE.Mesh(new THREE.PlaneGeometry(29, 27), ceilingMat);
  sanctumCeiling.rotation.x = Math.PI * 0.5;
  sanctumCeiling.position.set(0, 4.95, -29.2);
  scene.add(sanctumCeiling);

  // --- WALLS ---
  const plasterMat = new THREE.MeshLambertMaterial({
    map: tex.plasterWall,
  });
  const stoneMat = new THREE.MeshLambertMaterial({
    map: tex.stoneWall,
  });

  WALL_SPECS.forEach((w) => {
    const mat = w.material === 'stone' ? stoneMat : plasterMat;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h, w.d), mat);
    mesh.position.set(w.x, w.h * 0.5, w.z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    addBoxCollider(w.x, w.z, w.w, w.d, 'wall');
  });

  // Door lintels above doorways so frames look architectural
  const addLintel = (x, z, w, y = 3.65, h = 1.1, d = 0.85) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plasterMat);
    m.position.set(x, y, z);
    scene.add(m);
  };
  addLintel(0, 14, 3.6);
  addLintel(0, 0, 3.8);
  addLintel(-15, 0, 3.4);
  addLintel(15, 0, 3.4);
  addLintel(0, -16, 3.8);
  addLintel(-8, 7, 0.8, 3.65, 1.1, 3.4);
  addLintel(8, 7, 0.8, 3.65, 1.1, 3.4);
  addLintel(8, -8, 0.8, 3.65, 1.1, 3.4);

  // --- COURTYARD PROPS ---
  // Stone Well at (-7, 22)
  const wellGroup = new THREE.Group();
  wellGroup.position.set(-7, 0, 22);
  const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 1.05, 14), stoneMat);
  wellBase.position.y = 0.525;
  wellBase.castShadow = true;
  wellBase.receiveShadow = true;
  wellGroup.add(wellBase);
  const wellVoid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.2, 12),
    new THREE.MeshBasicMaterial({ color: 0x020204 })
  );
  wellVoid.position.y = 0.96;
  wellGroup.add(wellVoid);
  scene.add(wellGroup);
  addBoxCollider(-7, 22, 2.5, 2.5, 'prop');

  // Courtyard Shrine Pedestal at (8.5, 24)
  const shrineBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.6), stoneMat);
  shrineBase.position.set(8.5, 0.575, 24);
  shrineBase.castShadow = true;
  shrineBase.receiveShadow = true;
  scene.add(shrineBase);
  addBoxCollider(8.5, 24, 2.1, 1.6, 'prop');

  const zoneLights = [];
  const registerZoneLight = (light, x, z) => {
    zoneLights.push({ light, x, z });
  };

  const shrineCandle = new THREE.PointLight(0xff9f4d, 7.5, 16, 1.25);
  shrineCandle.position.set(8.5, 1.75, 23.6);
  scene.add(shrineCandle);
  flickerLights.push({ light: shrineCandle, baseIntensity: 7.5, seed: 1.1 });
  registerZoneLight(shrineCandle, 8.5, 23.6);

  // Courtyard Lantern Post near Front Door & Gate Lamp near Spawn
  const postMat = new THREE.MeshLambertMaterial({ color: 0x1a1c22 });
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.2, 8), postMat);
  lanternPost.position.set(-2.6, 1.6, 16.5);
  scene.add(lanternPost);
  const porchBulb = new THREE.PointLight(0xffd99c, 9.5, 20, 1.2);
  porchBulb.position.set(-2.6, 3.2, 16.5);
  scene.add(porchBulb);
  flickerLights.push({ light: porchBulb, baseIntensity: 9.5, seed: 2.7 });
  registerZoneLight(porchBulb, -2.6, 16.5);

  const gateLamp = new THREE.PointLight(0x9fb8ef, 6.5, 18, 1.2);
  gateLamp.position.set(0, 3.4, 30.5);
  scene.add(gateLamp);
  registerZoneLight(gateLamp, 0, 30.5);

  // Dead Trees in Courtyard
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.95 });
  [
    [-13.5, 27.5],
    [13.5, 27.0],
    [-13.0, 17.8],
    [13.5, 18.2],
  ].forEach(([tx, tz]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 4.8, 7), barkMat);
    trunk.position.set(tx, 2.4, tz);
    trunk.castShadow = true;
    scene.add(trunk);
    const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.4, 5), barkMat);
    branch1.position.set(tx + 0.55, 4.1, tz);
    branch1.rotation.z = -0.65;
    scene.add(branch1);
    const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 2.1, 5), barkMat);
    branch2.position.set(tx - 0.5, 3.8, tz + 0.25);
    branch2.rotation.z = 0.72;
    scene.add(branch2);
    addBoxCollider(tx, tz, 0.9, 0.9, 'tree');
  });

  // --- DOORS (Interactive hinged 3D doors) ---
  const doorMat = new THREE.MeshStandardMaterial({ map: tex.darkWood, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a94e, metalness: 0.8, roughness: 0.3 });

  DOOR_SPECS.forEach((d) => {
    const pivot = new THREE.Group();
    pivot.position.set(d.x - d.width * 0.5, 0, d.z);
    pivot.rotation.y = d.rotY;
    scene.add(pivot);

    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(d.width, 3.05, 0.18), doorMat);
    doorPanel.position.set(d.width * 0.5, 1.525, 0);
    doorPanel.castShadow = true;
    doorPanel.receiveShadow = true;
    pivot.add(doorPanel);

    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), brassMat);
    handle.position.set(d.width - 0.28, 1.28, 0.12);
    pivot.add(handle);

    const col = addBoxCollider(d.x, d.z, d.width, 0.55, `door_${d.id}`);

    const doorObj = {
      ...d,
      pivot,
      collider: col,
      isOpen: false,
      isLocked: Boolean(d.requiredKey),
      targetAngle: 0,
      currentAngle: 0,
    };
    doors[d.id] = doorObj;

    interactables.push({
      id: `door_${d.id}`,
      type: 'door',
      doorId: d.id,
      x: d.x,
      z: d.z,
      radius: 2.7,
      getPrompt: () => {
        if (doorObj.isLocked) return `[E] Unlock ${d.label} (${d.requiredKeyLabel})`;
        return doorObj.isOpen ? `[E] Close ${d.label}` : `[E] Open ${d.label}`;
      },
    });
  });

  // --- WARDROBES (Hiding Places) ---
  const wardrobeMat = new THREE.MeshStandardMaterial({ map: tex.darkWood, roughness: 0.85 });
  WARDROBE_SPOTS.forEach((w) => {
    const grp = new THREE.Group();
    grp.position.set(w.x, 0, w.z);
    grp.rotation.y = w.rotY;
    scene.add(grp);

    // Back & Side panels
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.4, 0.12), wardrobeMat);
    back.position.set(0, 1.2, -0.45);
    grp.add(back);
    const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.95), wardrobeMat);
    leftSide.position.set(-0.6, 1.2, 0);
    grp.add(leftSide);
    const rightSide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.95), wardrobeMat);
    rightSide.position.set(0.6, 1.2, 0);
    grp.add(rightSide);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.12, 1.0), wardrobeMat);
    top.position.set(0, 2.4, 0);
    grp.add(top);

    // Front louvered doors with slight gap for peeking out
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.25, 0.08), wardrobeMat);
    doorL.position.set(-0.29, 1.18, 0.45);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.25, 0.08), wardrobeMat);
    doorR.position.set(0.29, 1.18, 0.45);
    grp.add(doorL, doorR);

    addBoxCollider(w.x, w.z, 1.25, 1.05, 'wardrobe');

    const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), w.rotY);
    const exitPos = { x: w.x + forward.x * 1.45, z: w.z + forward.z * 1.45 };
    const hidePos = { x: w.x, z: w.z };

    wardrobes[w.id] = { ...w, grp, hidePos, exitPos, yaw: w.rotY };

    interactables.push({
      id: w.id,
      type: 'wardrobe',
      wardrobeId: w.id,
      x: exitPos.x,
      z: exitPos.z,
      radius: 2.1,
      getPrompt: () => `[E] Hide in Wardrobe (${w.room})`,
    });
  });

  // --- INTERIOR ARCHITECTURE & PROPS ---
  // Foyer Crimson Rug
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x3b0b12, roughness: 0.95 });
  const foyerRug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 10.5), rugMat);
  foyerRug.rotation.x = -Math.PI * 0.5;
  foyerRug.position.set(0, 0.015, 6.8);
  scene.add(foyerRug);

  // Foyer Side Table (holds Journal Note II)
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.85 });
  const foyerTable = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.82, 0.9), tableMat);
  foyerTable.position.set(4.5, 0.41, 11.5);
  foyerTable.castShadow = true;
  scene.add(foyerTable);
  addBoxCollider(4.5, 11.5, 1.4, 0.9, 'prop');

  // Foyer Fuse Box on East Wall (7.58, 1.45, 2.5)
  const fuseBoxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.72, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x363b42, metalness: 0.6, roughness: 0.4 })
  );
  fuseBoxMesh.position.set(7.56, 1.45, 2.5);
  scene.add(fuseBoxMesh);

  const fuseLedMat = new THREE.MeshBasicMaterial({ color: 0xc1121f });
  const fuseLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), fuseLedMat);
  fuseLed.position.set(7.46, 1.65, 2.5);
  scene.add(fuseLed);

  const fuseState = { restored: false, ledMat: fuseLedMat };
  interactables.push({
    id: 'fuse_box',
    type: 'fuse_box',
    x: 7.1,
    z: 2.5,
    radius: 2.2,
    getPrompt: () =>
      fuseState.restored ? 'Fuse Box (Power Restored)' : '[E] Flip Breaker Switch (Restore Power)',
  });

  // Dining Hall Long Table (-15, 0, 7)
  const diningTable = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 5.2), tableMat);
  diningTable.position.set(-15, 0.425, 7);
  diningTable.castShadow = true;
  diningTable.receiveShadow = true;
  scene.add(diningTable);
  addBoxCollider(-15, 7, 2.1, 5.2, 'prop');

  // West Study Library Desk & Bookshelves
  const studyDesk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.84, 1.1), tableMat);
  studyDesk.position.set(-19.5, 0.42, -4.0);
  scene.add(studyDesk);
  addBoxCollider(-19.5, -4.0, 1.8, 1.1, 'prop');

  [
    [-21.4, -9.0],
    [-21.4, -13.0],
    [-8.9, -6.5],
    [-8.9, -11.5],
  ].forEach(([bx, bz]) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.8, 2.6), wardrobeMat);
    shelf.position.set(bx, 1.4, bz);
    scene.add(shelf);
    addBoxCollider(bx, bz, 0.8, 2.6, 'prop');
  });

  // --- CHAPTER 3: 3 INTERACTIVE RITUAL RUNE PILLARS ---
  // Initial symbols intentionally scrambled: ['EYE', 'FLAME', 'MOON'] -> target: ['MOON', 'EYE', 'FLAME']
  const initialRunes = [1, 2, 0];
  const pillarCoords = [-18.5, -15.0, -11.5];
  pillarCoords.forEach((px, idx) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.15, 8), stoneMat);
    base.position.set(px, 0.575, -12.5);
    base.castShadow = true;
    scene.add(base);
    addBoxCollider(px, -12.5, 0.95, 0.95, 'pillar');

    const symIdx = initialRunes[idx];
    const runeMat = new THREE.MeshStandardMaterial({
      map: tex.runeTextures[RUNE_SYMBOLS[symIdx]],
      emissive: 0x3b1e68,
      emissiveIntensity: 0.6,
    });
    const runeCube = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), runeMat);
    runeCube.position.set(px, 1.55, -12.5);
    scene.add(runeCube);

    const pillarData = {
      index: idx,
      symbolIndex: symIdx,
      mesh: runeCube,
      material: runeMat,
      x: px,
      z: -12.5,
    };
    pillars.push(pillarData);

    interactables.push({
      id: `pillar_${idx}`,
      type: 'pillar',
      pillarIndex: idx,
      x: px,
      z: -12.5,
      radius: 2.2,
      getPrompt: () =>
        `[E] Rotate Pillar ${idx + 1} (Current: ${RUNE_SYMBOLS[pillarData.symbolIndex]})`,
    });
  });

  // Altar Pedestal in Study (holds Master Key, unlocks once pillars aligned)
  const studyAltar = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.6, 0.92, 10), stoneMat);
  studyAltar.position.set(-15.0, 0.46, -14.6);
  scene.add(studyAltar);
  addBoxCollider(-15.0, -14.6, 1.0, 1.0, 'prop');

  // --- SANCTUM CHAMBER (CHAPTER 5) ---
  // Ritual Floor Ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  const ritualRing = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.55, 42), ringMat);
  ritualRing.rotation.x = -Math.PI * 0.5;
  ritualRing.position.set(0, 0.02, -33);
  scene.add(ritualRing);

  // Cursed Mirror Altar at (0, 0, -34.5)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, 0, -34.8);
  scene.add(mirrorGroup);

  const mirrorPedestal = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.2), stoneMat);
  mirrorPedestal.position.y = 0.425;
  mirrorGroup.add(mirrorPedestal);

  const mirrorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.9, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1e1624, metalness: 0.5, roughness: 0.4 })
  );
  mirrorFrame.position.y = 2.25;
  mirrorGroup.add(mirrorFrame);

  const mirrorGlassMat = new THREE.MeshStandardMaterial({
    color: 0x160a24,
    emissive: 0x5b21b6,
    emissiveIntensity: 0.75,
    metalness: 0.9,
    roughness: 0.12,
  });
  const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 2.45), mirrorGlassMat);
  mirrorGlass.position.set(0, 2.25, 0.13);
  mirrorGroup.add(mirrorGlass);

  const mirrorLight = new THREE.PointLight(0xa78bfa, 10.5, 22, 1.2);
  mirrorLight.position.set(0, 2.6, -33.0);
  scene.add(mirrorLight);
  registerZoneLight(mirrorLight, 0, -33.0);

  const sanctumFillL = new THREE.PointLight(0x7c8db5, 5.5, 18, 1.25);
  sanctumFillL.position.set(-7.5, 4.1, -33.0);
  const sanctumFillR = new THREE.PointLight(0x7c8db5, 5.5, 18, 1.25);
  sanctumFillR.position.set(7.5, 4.1, -33.0);
  scene.add(sanctumFillL, sanctumFillR);
  registerZoneLight(sanctumFillL, -7.5, -33.0);
  registerZoneLight(sanctumFillR, 7.5, -33.0);
  addBoxCollider(0, -34.8, 2.6, 1.3, 'prop');

  interactables.push({
    id: 'cursed_mirror',
    type: 'cursed_mirror',
    x: 0,
    z: -33.2,
    radius: 3.1,
    getPrompt: () => '[E] Confront the Cursed Mirror Altar',
  });

  // North Forest Escape Gate at (0, 0, -42)
  const gateBars = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 3.4, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.75, roughness: 0.45 })
  );
  gateBars.position.set(0, 1.7, -42);
  scene.add(gateBars);
  addBoxCollider(0, -42, 3.8, 0.5, 'exit_gate');

  interactables.push({
    id: 'forest_exit_gate',
    type: 'forest_exit_gate',
    x: 0,
    z: -40.5,
    radius: 2.7,
    getPrompt: () => '[E] Force Open North Escape Gate (Escape into the Mist)',
  });

  // --- CEILING BULBS / HOUSE LIGHTS ---
  const bulbSpecs = [
    { x: 0, z: 7, color: 0xffd8a6, intensity: 8.5, dist: 20 }, // Foyer
    { x: -15, z: 7, color: 0xffcf96, intensity: 7.5, dist: 20 }, // Dining
    { x: -15, z: -8, color: 0xb79eff, intensity: 7.2, dist: 20 }, // Study
    { x: 0, z: -8, color: 0xffca92, intensity: 8.0, dist: 20 }, // Central Hall
    { x: 15, z: 7, color: 0xffca92, intensity: 7.2, dist: 20 }, // East South
    { x: 15, z: -8, color: 0xffca92, intensity: 7.2, dist: 20 }, // East North
  ];
  bulbSpecs.forEach((b, i) => {
    const pt = new THREE.PointLight(b.color, b.intensity, b.dist, 1.2);
    pt.position.set(b.x, 4.1, b.z);
    scene.add(pt);
    houseLights.push({ light: pt, baseColor: b.color, baseIntensity: b.intensity, seed: i * 1.9 });
    registerZoneLight(pt, b.x, b.z);
  });

  // --- COLLECTIBLE PICKUPS (Zero-PointLight glowing halos for lag-free GPU shading) ---
  const haloGeo = new THREE.RingGeometry(0.18, 0.30, 14);
  const spawnPickup = ({ id, kind, label, x, y = 0.75, z, color, noteId, fragmentId, locked = false }) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    let mesh;
    const mat = new THREE.MeshBasicMaterial({
      color,
    });

    if (kind === 'key') {
      mesh = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 16), mat);
    } else if (kind === 'battery') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 10), mat);
    } else if (kind === 'ammo') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 8), mat);
      mesh.rotation.z = Math.PI * 0.5;
    } else if (kind === 'bandage') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), mat);
    } else if (kind === 'fragment') {
      mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat);
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.34), mat);
    }
    group.add(mesh);

    const haloMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = -Math.PI * 0.5;
    halo.position.y = -0.22;
    group.add(halo);

    group.visible = !locked;
    scene.add(group);

    const item = {
      id,
      kind,
      label,
      x,
      baseY: y,
      z,
      group,
      mesh,
      noteId,
      fragmentId,
      collected: false,
      locked,
    };
    pickups.push(item);

    interactables.push({
      id: `pickup_${id}`,
      type: 'pickup',
      pickupId: id,
      x,
      z,
      radius: 2.0,
      getPrompt: () => `[E] Take ${label}`,
    });
  };

  // Keys
  spawnPickup({ id: 'brass_key', kind: 'key', label: 'Old Brass Key', x: 8.5, y: 1.32, z: 23.6, color: 0xf59e0b });
  spawnPickup({ id: 'silver_key', kind: 'key', label: 'Silver Study Key', x: -14.3, y: 1.05, z: 5.4, color: 0xe2e8f0 });
  spawnPickup({
    id: 'master_key',
    kind: 'key',
    label: 'Master Sanctum Key',
    x: -15.0,
    y: 1.15,
    z: -14.6,
    color: 0xc1121f,
    locked: true, // Revealed when Study Rune Puzzle is solved!
  });

  // Batteries
  spawnPickup({ id: 'bat_1', kind: 'battery', label: 'Battery Cell', x: -5.2, y: 0.45, z: 22.4, color: 0x38bdf8 });
  spawnPickup({ id: 'bat_2', kind: 'battery', label: 'Battery Cell', x: -5.2, y: 0.45, z: 11.8, color: 0x38bdf8 });
  spawnPickup({ id: 'bat_3', kind: 'battery', label: 'Battery Cell', x: 19.6, y: 0.45, z: 2.6, color: 0x38bdf8 });
  spawnPickup({ id: 'bat_4', kind: 'battery', label: 'Battery Cell', x: 11.0, y: 0.45, z: -28.0, color: 0x38bdf8 });

  // Ammunition for the one-shot firearm
  spawnPickup({ id: 'ammo_1', kind: 'ammo', label: 'Ammo Pack (+2)', x: 14.2, y: 0.48, z: 22.2, color: 0xf59e0b });
  spawnPickup({ id: 'ammo_2', kind: 'ammo', label: 'Ammo Pack (+2)', x: 5.2, y: 0.48, z: 8.8, color: 0xf59e0b });
  spawnPickup({ id: 'ammo_3', kind: 'ammo', label: 'Ammo Pack (+2)', x: 10.2, y: 0.48, z: -28.2, color: 0xf59e0b });

  // Bandages
  spawnPickup({ id: 'med_1', kind: 'bandage', label: 'First Aid Bandage', x: -20.2, y: 0.45, z: 11.5, color: 0xef4444 });
  spawnPickup({ id: 'med_2', kind: 'bandage', label: 'First Aid Bandage', x: 10.6, y: 0.45, z: -13.6, color: 0xef4444 });
  spawnPickup({ id: 'med_3', kind: 'bandage', label: 'First Aid Bandage', x: -11.0, y: 0.45, z: -28.0, color: 0xef4444 });

  // Journal Notes
  spawnPickup({ id: 'note_1', kind: 'note', label: JOURNAL_NOTES.note_1.title, x: 8.5, y: 1.25, z: 24.4, color: 0xfde68a, noteId: 'note_1' });
  spawnPickup({ id: 'note_2', kind: 'note', label: JOURNAL_NOTES.note_2.title, x: 4.5, y: 0.92, z: 11.5, color: 0xfde68a, noteId: 'note_2' });
  spawnPickup({ id: 'note_3', kind: 'note', label: JOURNAL_NOTES.note_3.title, x: -19.5, y: 0.95, z: -4.0, color: 0xfde68a, noteId: 'note_3' });
  spawnPickup({ id: 'note_4', kind: 'note', label: JOURNAL_NOTES.note_4.title, x: 14.5, y: 0.55, z: 10.5, color: 0xfde68a, noteId: 'note_4' });

  // Truth Fragments
  TRUTH_FRAGMENTS.forEach((f) => {
    spawnPickup({
      id: f.id,
      kind: 'fragment',
      label: `Truth Fragment: ${f.name}`,
      x: f.x,
      y: 0.9,
      z: f.z,
      color: 0xa855f7,
      fragmentId: f.id,
    });
  });

  // --- ATMOSPHERIC DUST / MIST PARTICLES ---
  const particleCount = graphicsQuality === 'low' ? 60 : graphicsQuality === 'medium' ? 110 : 170;
  const pGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 44;
    positions[i * 3 + 1] = 0.3 + Math.random() * 4.2;
    positions[i * 3 + 2] = -40 + Math.random() * 74;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xbac4df,
    size: 0.06,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(pGeo, pMat);
  scene.add(dustPoints);

  return {
    colliders,
    interactables,
    doors,
    wardrobes,
    pillars,
    pickups,
    flickerLights,
    houseLights,
    zoneLights,
    fuseState,
    ritualRing,
    mirrorLight,
    mirrorGlassMat,
    ambientLight,
    moonLight,
    lightningLight,
    dustPoints,
  };
}
