import * as THREE from 'three';
import {
  AI_WAYPOINTS,
  CHAPTERS,
  GUN_AMMO_PER_PICKUP,
  JOURNAL_NOTES,
  MAX_GUN_AMMO,
  RUNE_SYMBOLS,
  TARGET_RUNE_SEQUENCE,
  TRUTH_FRAGMENTS,
  getObjectiveRouteTarget,
  saveGameProgress,
} from './gameData.js';
import { gameAudio } from './gameAudio.js';
import { getGameTextures } from './textures.js';
import {
  animateBoy,
  animateCreature,
  createBoyCharacter,
  createCreatureCharacter,
} from './characterBuilder.js';
import { buildHauntedWorld } from './worldBuilder.js';

export class HorrorGameEngine {
  constructor(container, options = {}) {
    this.container = container;
    this.callbacks = {
      onHudUpdate: options.onHudUpdate || (() => {}),
      onSubtitle: options.onSubtitle || (() => {}),
      onChapterBanner: options.onChapterBanner || (() => {}),
      onNoteOpen: options.onNoteOpen || (() => {}),
      onMirrorChoice: options.onMirrorChoice || (() => {}),
      onGameOver: options.onGameOver || (() => {}),
      onEnding: options.onEnding || (() => {}),
      onPauseRequest: options.onPauseRequest || (() => {}),
      onPointerLockChange: options.onPointerLockChange || (() => {}),
    };

    this.settings = { ...options.settings };
    this.paused = true;
    this.ended = false;
    this.disposed = false;

    // Core Three.js objects
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06070b);
    this.scene.fog = new THREE.FogExp2(0x080a10, 0.036);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(this.settings.fov || 66, w / h, 0.1, 110);

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.settings.graphicsQuality === 'high',
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = (this.settings.brightness || 1.15) * 1.2;
    container.appendChild(this.renderer.domElement);
    this._tmpCamTarget = new THREE.Vector3();

    // Build World & Characters
    this.world = buildHauntedWorld(this.scene, this.settings.graphicsQuality);
    this.boy = createBoyCharacter();
    this.scene.add(this.boy.root);

    this.creature = createCreatureCharacter();
    this.scene.add(this.creature.root);

    // Runtime Game State
    this.state = {
      chapter: 1,
      health: 100,
      stamina: 100,
      battery: 88,
      flashlightOn: true,
      isCrouching: false,
      isHiding: false,
      hidingWardrobeId: null,
      keys: [],
      bandages: 1,
      notes: [],
      fragments: [],
      fuseRestored: false,
      puzzleSolved: false,
      pillarSymbols: [1, 2, 0],
      openDoors: [],
      collectedPickups: [],
      hitsTaken: 0,
      playTimeSec: 0,
      gunAmmo: 1,
    };

    // Player Transform & Camera
    this.playerPos = new THREE.Vector3(0, 0, 29.5);
    this.playerYaw = 0;
    this.verticalVel = 0;
    this.isGrounded = true;
    this.camYaw = 0;
    this.camPitch = 0.14;
    this.hurtTimer = 0;
    this.invulnTimer = 0;

    // Creature AI State
    this.creaturePos = new THREE.Vector3(0, 0, -8);
    this.creatureYaw = 0;
    this.aiState = 'DORMANT'; // 'DORMANT' | 'PATROL' | 'INVESTIGATE' | 'CHASE' | 'SEARCH'
    this.aiTarget = new THREE.Vector3(0, 0, -8);
    this.aiPatrolIndex = 0;
    this.aiSearchTimer = 0;
    this.ghostStunTimer = 0;
    this.stunnedAiState = 'PATROL';
    this.spottedWhileEntering = false;
    this.apparitionTimer = 0;

    // Atmospheric timers
    this.lightningTimer = 7;
    this.lightningFlash = 0;
    this.hudSyncTimer = 0;
    this.elapsed = 0;

    // Input Tracking
    this.keysDown = new Set();
    this.mobileInput = { x: 0, y: 0, sprint: false };
    this.pointerLocked = false;
    this.mouseDragging = false;
    this.lastMouse = { x: 0, y: 0 };

    this.applySettings(this.settings);
    this.bindEvents();

    // Load initial state or chapter
    if (options.initialSave) {
      this.restoreFromSave(options.initialSave);
    } else {
      this.startChapter(options.startChapter || 1, false);
    }

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  applySettings(next) {
    this.settings = { ...this.settings, ...next };
    const q = this.settings.graphicsQuality || 'medium';
    const dpr =
      q === 'low'
        ? 1
        : q === 'medium'
        ? Math.min(1.25, window.devicePixelRatio)
        : Math.min(1.6, window.devicePixelRatio);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = q === 'high';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMappingExposure = (this.settings.brightness || 1.15) * 1.2;
    if (this.boy?.spotLight) {
      this.boy.spotLight.castShadow = q === 'high';
    }

    if (this.camera) {
      this.camera.fov = this.settings.fov || 66;
      this.camera.updateProjectionMatrix();
    }

    if (this.world?.dustPoints) {
      this.world.dustPoints.visible = q !== 'low';
    }

    gameAudio.applySettings({
      masterVolume: this.settings.masterVolume,
      ambienceVolume: this.settings.ambienceVolume,
      sfxVolume: this.settings.sfxVolume,
      muted: this.settings.muted,
    });
  }

  setPaused(paused) {
    this.paused = paused;
    if (paused && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    if (!paused) {
      gameAudio.startAmbience();
    }
  }

  setMobileInput(x, y, sprint = false) {
    this.mobileInput = { x, y, sprint };
  }

  setMobileLook(dx, dy) {
    if (this.paused || this.ended) return;
    const sensitivity = 0.004 * (this.settings.mouseSensitivity || 1);
    const ySign = this.settings.invertY ? -1 : 1;
    this.camYaw -= dx * sensitivity;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sensitivity * ySign, -0.55, 0.72);
  }

  requestPointerLock() {
    if (this.paused || this.ended) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // fallback drag works automatically
    }
  }

  startChapter(chapterNum, saveCheckpoint = true) {
    const ch = CHAPTERS.find((c) => c.id === chapterNum) || CHAPTERS[0];
    this.state.chapter = ch.id;
    this.playerPos.set(ch.spawn.x, 0, ch.spawn.z);
    this.playerYaw = ch.spawn.yaw || 0;
    this.camYaw = ch.spawn.yaw || 0;
    this.camPitch = 0.12;
    this.state.isHiding = false;
    this.state.hidingWardrobeId = null;

    // Ensure doors / keys match chapter progression if jumping directly
    if (chapterNum >= 2) {
      this.giveKey('brass_key', true);
      this.setDoorState('front_door', true, true);
    }
    if (chapterNum >= 3) {
      this.state.fuseRestored = true;
      this.world.fuseState.restored = true;
      this.world.fuseState.ledMat.color.setHex(0x22c55e);
    }
    if (chapterNum >= 4) {
      this.giveKey('silver_key', true);
      this.setDoorState('study_door', true, true);
      this.solvePuzzle(true);
      this.giveKey('master_key', true);
    }
    if (chapterNum >= 5) {
      this.setDoorState('sanctum_door', true, true);
    }

    this.configureChapterAtmosphere(ch);
    this.configureChapterAI(ch.id);

    this.callbacks.onChapterBanner(ch);
    if (saveCheckpoint) {
      this.saveCheckpoint();
    }
    this.pushHud(true);
  }

  configureChapterAtmosphere(ch) {
    this.scene.fog.color.setHex(ch.fogColor);
    this.scene.fog.density = ch.fogDensity;
    this.world.ambientLight.intensity = ch.ambientIntensity;

    const isChase = ch.id === 4;
    const isBlackout = ch.id === 2 && !this.state.fuseRestored;

    this.world.houseLights.forEach((h) => {
      if (isChase) {
        h.light.color.setHex(0xdc2626);
        h.light.intensity = h.baseIntensity * 1.15;
      } else if (isBlackout) {
        h.light.intensity = 1.1;
      } else {
        h.light.color.setHex(h.baseColor);
        h.light.intensity = h.baseIntensity;
      }
    });
  }

  configureChapterAI(chapterId) {
    if (chapterId === 1) {
      this.aiState = 'DORMANT';
      this.creature.root.visible = false;
      this.creaturePos.set(0, 0, 3);
    } else if (chapterId === 2) {
      this.creature.root.visible = true;
      this.creaturePos.set(0, 0, -4.5);
      this.aiState = this.state.fuseRestored ? 'PATROL' : 'INVESTIGATE';
      this.aiTarget.set(0, 0, 2);
    } else if (chapterId === 3) {
      this.creature.root.visible = true;
      this.creaturePos.set(15, 0, -8);
      this.aiState = 'PATROL';
    } else if (chapterId === 4) {
      this.creature.root.visible = true;
      this.creaturePos.set(-8, 0, 7);
      this.aiState = 'CHASE';
    } else if (chapterId === 5) {
      this.creature.root.visible = true;
      this.creaturePos.set(8.5, 0, -35);
      this.aiState = 'PATROL';
    }
    this.creature.root.position.copy(this.creaturePos);
  }

  saveCheckpoint() {
    return saveGameProgress({
      chapter: this.state.chapter,
      health: this.state.health,
      stamina: this.state.stamina,
      battery: this.state.battery,
      flashlightOn: this.state.flashlightOn,
      keys: this.state.keys,
      bandages: this.state.bandages,
      notes: this.state.notes,
      fragments: this.state.fragments,
      fuseRestored: this.state.fuseRestored,
      puzzleSolved: this.state.puzzleSolved,
      pillarSymbols: this.state.pillarSymbols,
      openDoors: this.state.openDoors,
      collectedPickups: this.state.collectedPickups,
      hitsTaken: this.state.hitsTaken,
      gunAmmo: this.state.gunAmmo,
      playTimeSec: Math.round(this.state.playTimeSec),
      playerPos: { x: this.playerPos.x, z: this.playerPos.z, yaw: this.camYaw },
    });
  }

  restoreFromSave(save) {
    this.state = {
      ...this.state,
      ...save,
      isHiding: false,
      hidingWardrobeId: null,
      isCrouching: false,
    };

    // Restore pickups
    const collectedSet = new Set(save.collectedPickups || []);
    this.world.pickups.forEach((p) => {
      if (collectedSet.has(p.id)) {
        p.collected = true;
        p.group.visible = false;
      }
    });

    // Restore doors
    (save.openDoors || []).forEach((doorId) => {
      this.setDoorState(doorId, true, true);
    });

    // Restore fuse
    if (this.state.fuseRestored) {
      this.world.fuseState.restored = true;
      this.world.fuseState.ledMat.color.setHex(0x22c55e);
    }

    // Restore pillars
    if (Array.isArray(save.pillarSymbols)) {
      const tex = getGameTextures();
      this.world.pillars.forEach((pil, idx) => {
        const sym = save.pillarSymbols[idx] ?? pil.symbolIndex;
        pil.symbolIndex = sym;
        pil.material.map = tex.runeTextures[RUNE_SYMBOLS[sym]];
        pil.material.needsUpdate = true;
      });
    }
    if (this.state.puzzleSolved) {
      this.solvePuzzle(true);
    }

    if (save.playerPos) {
      this.playerPos.set(save.playerPos.x, 0, save.playerPos.z);
      this.camYaw = save.playerPos.yaw || 0;
      this.playerYaw = this.camYaw;
    } else {
      const ch = CHAPTERS.find((c) => c.id === this.state.chapter) || CHAPTERS[0];
      this.playerPos.set(ch.spawn.x, 0, ch.spawn.z);
    }

    const ch = CHAPTERS.find((c) => c.id === this.state.chapter) || CHAPTERS[0];
    this.configureChapterAtmosphere(ch);
    this.configureChapterAI(ch.id);
    this.callbacks.onChapterBanner(ch);
    this.pushHud(true);
  }

  giveKey(keyId, silent = false) {
    if (!this.state.keys.includes(keyId)) {
      this.state.keys.push(keyId);
    }
    const pickup = this.world.pickups.find((p) => p.id === keyId);
    if (pickup && !pickup.collected) {
      pickup.collected = true;
      pickup.group.visible = false;
      if (!this.state.collectedPickups.includes(keyId)) {
        this.state.collectedPickups.push(keyId);
      }
    }
    if (!silent) {
      gameAudio.playPickup('key');
    }
  }

  setDoorState(doorId, open, instant = false) {
    const d = this.world.doors[doorId];
    if (!d) return;
    d.isLocked = false;
    d.isOpen = open;
    d.targetAngle = open ? Math.PI * 0.52 : 0;
    if (instant) {
      d.currentAngle = d.targetAngle;
      d.pivot.rotation.y = d.rotY + d.currentAngle;
    }
    if (open && !this.state.openDoors.includes(doorId)) {
      this.state.openDoors.push(doorId);
    }
  }

  solvePuzzle(silent = false) {
    this.state.puzzleSolved = true;
    const master = this.world.pickups.find((p) => p.id === 'master_key');
    if (master && !master.collected) {
      master.locked = false;
      master.group.visible = true;
    }
    this.world.pillars.forEach((p) => {
      p.material.emissive.setHex(0x8b5cf6);
      p.material.emissiveIntensity = 1.25;
    });
    if (!silent) {
      gameAudio.playPuzzleTick(true);
      this.callbacks.onSubtitle('The altar seal shatters—the Master Sanctum Key appears behind the pillars!');
    }
  }

  toggleFlashlight() {
    if (this.state.battery <= 0) {
      this.state.flashlightOn = false;
      this.callbacks.onSubtitle('Flashlight battery is depleted. Search for a Battery Cell.');
      gameAudio.playFlashlightClick(false);
      this.pushHud(true);
      return;
    }
    this.state.flashlightOn = !this.state.flashlightOn;
    gameAudio.playFlashlightClick(this.state.flashlightOn);
    this.pushHud(true);
  }

  useBandage() {
    if (this.state.bandages <= 0) {
      this.callbacks.onSubtitle('No bandages remaining.');
      return;
    }
    if (this.state.health >= 100) {
      this.callbacks.onSubtitle('Health is already full.');
      return;
    }
    this.state.bandages -= 1;
    this.state.health = Math.min(100, this.state.health + 45);
    gameAudio.playPickup('bandage');
    this.callbacks.onSubtitle('Wrapped wound with First Aid Bandage (+45 HP).');
    this.pushHud(true);
  }

  shootGun() {
    if (this.paused || this.ended) return;
    if (this.state.gunAmmo <= 0) {
      this.callbacks.onSubtitle('The firearm is empty. You had one shot.');
      return;
    }

    this.state.gunAmmo = 0;
    this.camera.updateMatrixWorld(true);
    this.creature.root.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hit = this.creature.root.visible && raycaster
      .intersectObject(this.creature.root, true)
      .some((intersection) => intersection.distance <= 28);

    if (hit) {
      this.ghostStunTimer = 10;
      this.stunnedAiState = this.aiState;
      this.aiState = 'STUNNED';
      this.callbacks.onSubtitle('Direct hit! The ghost is stunned for 10 seconds.');
    } else {
      this.callbacks.onSubtitle('The shot missed. Your only round is spent.');
    }
    this.saveCheckpoint();
    this.pushHud(true);
  }

  interact() {
    if (this.paused || this.ended) return;

    // Exit hiding place if currently hiding
    if (this.state.isHiding) {
      const w = this.world.wardrobes[this.state.hidingWardrobeId];
      this.state.isHiding = false;
      this.state.hidingWardrobeId = null;
      if (w) {
        this.playerPos.set(w.exitPos.x, 0, w.exitPos.z);
        this.camYaw = Math.atan2(-Math.sin(w.yaw), -Math.cos(w.yaw));
      }
      gameAudio.playDoor('open');
      this.pushHud(true);
      return;
    }

    const nearest = this.findNearestInteractable();
    if (!nearest) return;

    if (nearest.type === 'pickup') {
      const p = this.world.pickups.find((it) => it.id === nearest.pickupId);
      if (!p || p.collected || p.locked) return;
      if (p.kind === 'ammo' && this.state.gunAmmo >= MAX_GUN_AMMO) {
        this.callbacks.onSubtitle('Ammo is already full.');
        return;
      }
      p.collected = true;
      p.group.visible = false;
      this.state.collectedPickups.push(p.id);

      if (p.kind === 'key') {
        this.giveKey(p.id);
        this.callbacks.onSubtitle(`Picked up ${p.label}.`);
        if (p.id === 'master_key' && this.state.chapter < 4) {
          this.advanceToChapter(4, 'The Haveli shudders—the Shadow is hunting you! Run to the Central Hallway Sanctum Door!');
        }
      } else if (p.kind === 'battery') {
        this.state.battery = Math.min(100, this.state.battery + 45);
        gameAudio.playPickup('battery');
        this.callbacks.onSubtitle('Battery Cell collected (+45% Torch Power).');
      } else if (p.kind === 'ammo') {
        const ammoAdded = Math.min(GUN_AMMO_PER_PICKUP, MAX_GUN_AMMO - this.state.gunAmmo);
        this.state.gunAmmo += ammoAdded;
        gameAudio.playPickup('ammo');
        this.callbacks.onSubtitle(`Ammo collected (+${ammoAdded}). ${this.state.gunAmmo} shot${this.state.gunAmmo === 1 ? '' : 's'} remaining.`);
      } else if (p.kind === 'bandage') {
        this.state.bandages += 1;
        gameAudio.playPickup('bandage');
        this.callbacks.onSubtitle('First Aid Bandage collected (Press H to heal).');
      } else if (p.kind === 'note') {
        if (!this.state.notes.includes(p.noteId)) {
          this.state.notes.push(p.noteId);
        }
        gameAudio.playPickup('note');
        this.setPaused(true);
        this.callbacks.onNoteOpen(JOURNAL_NOTES[p.noteId]);
      } else if (p.kind === 'fragment') {
        if (!this.state.fragments.includes(p.fragmentId)) {
          this.state.fragments.push(p.fragmentId);
        }
        gameAudio.playPickup('fragment');
        const frag = TRUTH_FRAGMENTS.find((f) => f.id === p.fragmentId);
        this.callbacks.onSubtitle(`Truth Fragment uncovered (${this.state.fragments.length}/4): ${frag?.name || ''}`);
      }
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'door') {
      const d = this.world.doors[nearest.doorId];
      if (!d) return;
      if (d.isLocked) {
        if (this.state.keys.includes(d.requiredKey)) {
          this.setDoorState(d.id, true);
          gameAudio.playDoor('unlock');
          this.callbacks.onSubtitle(`Unlocked ${d.label}.`);
          if (d.unlockChapter && this.state.chapter < d.unlockChapter) {
            this.advanceToChapter(
              d.unlockChapter,
              d.unlockChapter === 2
                ? 'A dark figure flickers across the Foyer before the lights trip out...'
                : 'You descend into the Mirror Sanctum beneath the house.'
            );
          }
        } else {
          gameAudio.playDoor('locked');
          this.callbacks.onSubtitle(`${d.label} is locked. Requires: ${d.requiredKeyLabel}.`);
        }
      } else {
        this.setDoorState(d.id, !d.isOpen);
        gameAudio.playDoor('open');
      }
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'wardrobe') {
      const w = this.world.wardrobes[nearest.wardrobeId];
      if (!w) return;
      this.state.isHiding = true;
      this.state.hidingWardrobeId = w.id;
      this.state.isCrouching = false;
      this.playerPos.set(w.hidePos.x, 0, w.hidePos.z);
      this.camYaw = w.yaw + Math.PI; // looking out from wardrobe
      this.camPitch = 0.02;

      const distToCreature = this.creaturePos.distanceTo(this.playerPos);
      this.spottedWhileEntering = this.aiState === 'CHASE' && distToCreature < 4.5;
      if (!this.spottedWhileEntering && this.aiState === 'CHASE') {
        this.aiState = 'SEARCH';
        this.aiSearchTimer = 5.0;
        this.aiTarget.set(w.exitPos.x, 0, w.exitPos.z);
      }
      gameAudio.playDoor('open');
      this.callbacks.onSubtitle('Hidden inside wardrobe. Stay silent—press [E] to exit.');
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'fuse_box') {
      if (this.state.fuseRestored) {
        this.callbacks.onSubtitle('Corridor power is already restored.');
        return;
      }
      this.state.fuseRestored = true;
      this.world.fuseState.restored = true;
      this.world.fuseState.ledMat.color.setHex(0x22c55e);
      gameAudio.playPuzzleTick(true);
      this.advanceToChapter(3, 'Emergency power restored! Search the West Wing Dining Hall for the Silver Study Key.');
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'pillar') {
      if (this.state.puzzleSolved) {
        this.callbacks.onSubtitle('The three pillars are already aligned.');
        return;
      }
      const pil = this.world.pillars[nearest.pillarIndex];
      pil.symbolIndex = (pil.symbolIndex + 1) % RUNE_SYMBOLS.length;
      this.state.pillarSymbols[nearest.pillarIndex] = pil.symbolIndex;
      const tex = getGameTextures();
      pil.material.map = tex.runeTextures[RUNE_SYMBOLS[pil.symbolIndex]];
      pil.material.needsUpdate = true;
      pil.mesh.rotation.y += Math.PI * 0.5;
      gameAudio.playPuzzleTick(false);

      const matches = this.world.pillars.every(
        (p, idx) => RUNE_SYMBOLS[p.symbolIndex] === TARGET_RUNE_SEQUENCE[idx]
      );
      if (matches) {
        this.solvePuzzle(false);
      } else {
        this.callbacks.onSubtitle(
          `Pillar ${nearest.pillarIndex + 1} set to ${RUNE_SYMBOLS[pil.symbolIndex]}.`
        );
      }
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'cursed_mirror') {
      this.setPaused(true);
      this.callbacks.onMirrorChoice({
        fragmentsCount: this.state.fragments.length,
      });
      return;
    }

    if (nearest.type === 'forest_exit_gate') {
      this.triggerEnding('alone-in-mist');
    }
  }

  advanceToChapter(nextChapter, subtitle) {
    const ch = CHAPTERS.find((c) => c.id === nextChapter);
    if (!ch) return;
    this.state.chapter = ch.id;
    this.configureChapterAtmosphere(ch);
    this.configureChapterAI(ch.id);
    if (nextChapter === 2 || nextChapter === 4) {
      gameAudio.playThunder();
      this.lightningFlash = 1.0;
    }
    this.saveCheckpoint();
    this.callbacks.onChapterBanner(ch);
    if (subtitle) this.callbacks.onSubtitle(subtitle);
    this.pushHud(true);
  }

  triggerEnding(endingId) {
    this.ended = true;
    this.setPaused(true);
    this.callbacks.onEnding(endingId, {
      playTimeSec: Math.round(this.state.playTimeSec),
      hitsTaken: this.state.hitsTaken,
      fragmentsCount: this.state.fragments.length,
      notesCount: this.state.notes.length,
    });
  }

  findNearestInteractable() {
    let best = null;
    let bestDist = Infinity;
    for (const item of this.world.interactables) {
      if (item.type === 'pickup') {
        const p = this.world.pickups.find((x) => x.id === item.pickupId);
        if (!p || p.collected || p.locked) continue;
      }
      const d = Math.hypot(item.x - this.playerPos.x, item.z - this.playerPos.z);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  isColliderActive(col) {
    if (col.tag && col.tag.startsWith('door_')) {
      const doorId = col.tag.slice(5);
      const d = this.world.doors[doorId];
      if (d && d.isOpen) return false;
    }
    return true;
  }

  resolveMovement(pos, dx, dz, radius = 0.36) {
    let nx = pos.x + dx;
    let nz = pos.z;

    for (const col of this.world.colliders) {
      if (!this.isColliderActive(col)) continue;
      if (
        nx + radius > col.minX &&
        nx - radius < col.maxX &&
        nz + radius > col.minZ &&
        nz - radius < col.maxZ
      ) {
        if (dx > 0) nx = col.minX - radius;
        else if (dx < 0) nx = col.maxX + radius;
      }
    }

    nz = pos.z + dz;
    for (const col of this.world.colliders) {
      if (!this.isColliderActive(col)) continue;
      if (
        nx + radius > col.minX &&
        nx - radius < col.maxX &&
        nz + radius > col.minZ &&
        nz - radius < col.maxZ
      ) {
        if (dz > 0) nz = col.minZ - radius;
        else if (dz < 0) nz = col.maxZ + radius;
      }
    }

    pos.x = THREE.MathUtils.clamp(nx, -22, 22);
    pos.z = THREE.MathUtils.clamp(nz, -41.5, 33);
  }

  hasLineOfSight(ax, az, bx, bz) {
    const steps = 14;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = ax + (bx - ax) * t;
      const sz = az + (bz - az) * t;
      for (const col of this.world.colliders) {
        if (!this.isColliderActive(col)) continue;
        if (col.tag === 'prop' || col.tag === 'tree') continue;
        if (sx >= col.minX && sx <= col.maxX && sz >= col.minZ && sz <= col.maxZ) {
          return false;
        }
      }
    }
    return true;
  }

  findNextWaypointToward(ax, az, tx, tz) {
    const nearestNode = (px, pz) => {
      let best = AI_WAYPOINTS[0];
      let bestD = Infinity;
      for (const wp of AI_WAYPOINTS) {
        const d = Math.hypot(wp.x - px, wp.z - pz);
        if (d < bestD) {
          bestD = d;
          best = wp;
        }
      }
      return best;
    };

    const start = nearestNode(ax, az);
    const goal = nearestNode(tx, tz);
    if (start.id === goal.id) return { x: tx, z: tz };

    const queue = [[start.id]];
    const visited = new Set([start.id]);
    const byId = Object.fromEntries(AI_WAYPOINTS.map((w) => [w.id, w]));

    while (queue.length > 0) {
      const path = queue.shift();
      const curr = path[path.length - 1];
      if (curr === goal.id) {
        const nextId = path[1] || curr;
        return byId[nextId];
      }
      for (const nb of byId[curr].neighbors) {
        if (!visited.has(nb)) {
          visited.add(nb);
          queue.push([...path, nb]);
        }
      }
    }
    return goal;
  }

  updateCreatureAI(dt) {
    if (this.ghostStunTimer > 0) {
      this.ghostStunTimer = Math.max(0, this.ghostStunTimer - dt);
      if (this.ghostStunTimer === 0) this.aiState = this.stunnedAiState;
      return;
    }
    if (this.aiState === 'DORMANT') {
      // Trigger apparition once player walks past courtyard gate or into foyer
      if (this.playerPos.z < 14) {
        this.configureChapterAI(2);
      }
      return;
    }

    const dist = this.creaturePos.distanceTo(this.playerPos);
    const los = !this.state.isHiding && this.hasLineOfSight(this.creaturePos.x, this.creaturePos.z, this.playerPos.x, this.playerPos.z);

    // Detection range based on noise & flashlight
    const detectRange = this.state.isCrouching
      ? 6.0
      : this.state.flashlightOn
      ? 14.5
      : 10.5;

    if (this.state.chapter === 4) {
      this.aiState = this.state.isHiding && !this.spottedWhileEntering ? 'SEARCH' : 'CHASE';
    } else if (this.state.isHiding) {
      if (this.spottedWhileEntering) {
        this.aiState = 'CHASE';
      } else if (this.aiState === 'CHASE') {
        this.aiState = 'SEARCH';
        this.aiSearchTimer = 4.5;
      }
    } else if (los && dist < detectRange) {
      this.aiState = 'CHASE';
      this.aiTarget.copy(this.playerPos);
    } else if (this.aiState === 'CHASE' && (!los || dist > 18)) {
      this.aiState = 'SEARCH';
      this.aiSearchTimer = 4.0;
    }

    let moveTarget = this.aiTarget;
    let speed = 2.05;

    if (this.aiState === 'PATROL') {
      const patrolList =
        this.state.chapter === 5
          ? [
              { x: -10, z: -36 },
              { x: 10, z: -36 },
              { x: 10, z: -27 },
              { x: -10, z: -27 },
            ]
          : AI_WAYPOINTS.filter((w) => !w.id.startsWith('sanctum'));

      const wp = patrolList[this.aiPatrolIndex % patrolList.length];
      moveTarget = wp;
      speed = 1.95;
      if (Math.hypot(wp.x - this.creaturePos.x, wp.z - this.creaturePos.z) < 1.2) {
        this.aiPatrolIndex = (this.aiPatrolIndex + 1) % patrolList.length;
      }
    } else if (this.aiState === 'INVESTIGATE') {
      speed = 2.35;
      if (Math.hypot(this.aiTarget.x - this.creaturePos.x, this.aiTarget.z - this.creaturePos.z) < 1.2) {
        this.aiState = 'PATROL';
      }
    } else if (this.aiState === 'SEARCH') {
      speed = 2.2;
      this.aiSearchTimer -= dt;
      if (this.aiSearchTimer <= 0) {
        this.aiState = 'PATROL';
      }
    } else if (this.aiState === 'CHASE') {
      this.aiTarget.copy(this.playerPos);
      moveTarget = this.playerPos;
      speed = this.state.chapter === 4 ? 4.15 : 3.55;
    }

    // Navigate around walls via waypoint graph if LOS to moveTarget is blocked
    let steerTarget = moveTarget;
    if (!this.hasLineOfSight(this.creaturePos.x, this.creaturePos.z, moveTarget.x, moveTarget.z)) {
      steerTarget = this.findNextWaypointToward(
        this.creaturePos.x,
        this.creaturePos.z,
        moveTarget.x,
        moveTarget.z
      );
    }

    const vx = steerTarget.x - this.creaturePos.x;
    const vz = steerTarget.z - this.creaturePos.z;
    const vLen = Math.hypot(vx, vz);
    if (vLen > 0.1) {
      const step = Math.min(vLen, speed * dt);
      this.resolveMovement(this.creaturePos, (vx / vLen) * step, (vz / vLen) * step, 0.35);
      const targetYaw = Math.atan2(-vx, -vz);
      let diff = targetYaw - this.creatureYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.creatureYaw += diff * Math.min(1, dt * 7);
    }

    this.creature.root.position.copy(this.creaturePos);
    this.creature.root.rotation.y = this.creatureYaw;
    animateCreature(this.creature, dt, this.aiState, dist);

    // Heartbeat proximity audio
    if (dist < 16) {
      const prox = Math.max(0, 1 - dist / 16);
      gameAudio.playHeartbeat(prox);
    }

    // Attack player if close
    if (
      dist < 1.42 &&
      this.invulnTimer <= 0 &&
      (!this.state.isHiding || this.spottedWhileEntering)
    ) {
      this.damagePlayer(34);
    }
  }

  damagePlayer(amount) {
    if (this.ended) return;
    this.state.health = Math.max(0, this.state.health - amount);
    this.state.hitsTaken += 1;
    this.hurtTimer = 0.45;
    this.invulnTimer = 1.8;
    gameAudio.playDamage();
    gameAudio.playJumpscare();

    if (this.state.isHiding) {
      this.state.isHiding = false;
      this.state.hidingWardrobeId = null;
    }

    // Knockback slightly away from creature
    const kx = this.playerPos.x - this.creaturePos.x;
    const kz = this.playerPos.z - this.creaturePos.z;
    const kl = Math.hypot(kx, kz) || 1;
    this.resolveMovement(this.playerPos, (kx / kl) * 1.35, (kz / kl) * 1.35, 0.36);

    if (this.state.health <= 0) {
      this.ended = true;
      this.setPaused(true);
      if (this.state.chapter === 5) {
        this.callbacks.onEnding('claimed-by-dark', {
          playTimeSec: Math.round(this.state.playTimeSec),
          hitsTaken: this.state.hitsTaken,
          fragmentsCount: this.state.fragments.length,
          notesCount: this.state.notes.length,
        });
      } else {
        this.callbacks.onGameOver();
      }
    }
    this.pushHud(true);
  }

  loop = (now) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    if (!this.paused && !this.ended) {
      this.update(dt);
    }

    this.renderer.render(this.scene, this.camera);
  };

  update(dt) {
    this.state.playTimeSec += dt;
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    // --- MOVEMENT INPUT ---
    let moveF = 0;
    let moveR = 0;
    if (!this.state.isHiding) {
      if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) moveF += 1;
      if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) moveF -= 1;
      if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) moveR += 1;
      if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) moveR -= 1;
      moveF += this.mobileInput.y;
      moveR += this.mobileInput.x;
    }

    const isMoving = moveF !== 0 || moveR !== 0;
    const fastKeyHeld =
      this.keysDown.has('ShiftLeft') ||
      this.keysDown.has('ShiftRight') ||
      this.keysDown.has('ControlLeft') ||
      this.keysDown.has('ControlRight') ||
      this.mobileInput.sprint;
    const wantsSprint =
      fastKeyHeld &&
      isMoving &&
      !this.state.isCrouching &&
      this.state.stamina > 2;

    if (wantsSprint) {
      this.state.stamina = Math.max(0, this.state.stamina - 18 * dt);
    } else {
      this.state.stamina = Math.min(100, this.state.stamina + 20 * dt);
    }

    const speed = wantsSprint ? 7.4 : this.state.isCrouching ? 2.4 : 4.4;

    if (isMoving) {
      const len = Math.hypot(moveF, moveR);
      const nf = moveF / len;
      const nr = moveR / len;

      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const wx = forwardX * nf + rightX * nr;
      const wz = forwardZ * nf + rightZ * nr;

      this.resolveMovement(this.playerPos, wx * speed * dt, wz * speed * dt, 0.36);

      // Boy faces movement direction (or camera aim when flashlight is on)
      const targetYaw = this.state.flashlightOn
        ? this.camYaw
        : Math.atan2(-wx, -wz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 11);

      // Sprinting makes noise that draws the creature
      if (wantsSprint && this.aiState === 'PATROL') {
        const d = this.creaturePos.distanceTo(this.playerPos);
        if (d < 16) {
          this.aiState = 'INVESTIGATE';
          this.aiTarget.copy(this.playerPos);
        }
      }
    } else if (this.state.flashlightOn && !this.state.isHiding) {
      let diff = this.camYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 8);
    }

    // --- VERTICAL JUMP PHYSICS ---
    if (!this.isGrounded || this.verticalVel > 0) {
      this.verticalVel -= 18.5 * dt;
      this.playerPos.y += this.verticalVel * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.verticalVel = 0;
        this.isGrounded = true;
        if (!this.state.isHiding) {
          gameAudio.playFootstep(this.playerPos.z > 14 ? 'gravel' : 'wood', true, false);
        }
      }
    }

    this.boy.root.position.copy(this.playerPos);
    this.boy.root.rotation.y = this.playerYaw;
    this.boy.root.visible = !this.state.isHiding;

    // --- FLASHLIGHT & BATTERY ---
    if (this.state.flashlightOn && !this.state.isHiding) {
      this.state.battery = Math.max(0, this.state.battery - 1.25 * dt);
      if (this.state.battery <= 0) {
        this.state.flashlightOn = false;
        gameAudio.playFlashlightClick(false);
        this.callbacks.onSubtitle('Flashlight battery died!');
      }
    }

    let torchMul = this.state.flashlightOn && !this.state.isHiding ? 1 : 0;
    if (torchMul > 0 && this.state.battery < 18 && !this.settings.reduceFlicker) {
      torchMul = Math.random() < 0.09 ? 0.15 : 0.75 + Math.sin(this.elapsed * 22) * 0.2;
    }
    this.boy.spotLight.intensity = 28 * torchMul;
    this.boy.fillLight.intensity = 3.2 * torchMul + 0.85;
    this.boy.coneMat.opacity = 0.055 * torchMul;
    this.boy.torchLensMat.color.setHex(torchMul > 0.1 ? 0xfff3d1 : 0x222226);

    // --- CHARACTER ANIMATION & FOOTSTEPS ---
    const stepped = animateBoy(this.boy, dt, {
      speed,
      isMoving,
      isSprinting: wantsSprint,
      isCrouching: this.state.isCrouching,
      isJumping: !this.isGrounded,
      pitch: this.camPitch,
      flashlightOn: this.state.flashlightOn,
      hurtTimer: this.hurtTimer,
    });
    if (stepped && this.isGrounded && !this.state.isHiding) {
      const surface = this.playerPos.z > 14 ? 'gravel' : 'wood';
      gameAudio.playFootstep(surface, wantsSprint, this.state.isCrouching);
    }

    // --- SMOOTH THIRD-PERSON CAMERA WITH WALL COLLISION ---
    this.updateCamera(dt);

    // --- DOORS SMOOTH ANIMATION ---
    Object.values(this.world.doors).forEach((d) => {
      if (Math.abs(d.currentAngle - d.targetAngle) > 0.005) {
        d.currentAngle += (d.targetAngle - d.currentAngle) * Math.min(1, dt * 8);
        d.pivot.rotation.y = d.rotY + d.currentAngle;
      }
    });

    // --- PICKUPS FLOAT & ROTATE ---
    this.world.pickups.forEach((p, idx) => {
      if (!p.collected && p.group.visible) {
        p.group.position.y = p.baseY + Math.sin(this.elapsed * 2.4 + idx) * 0.07;
        p.mesh.rotation.y += dt * 1.4;
      }
    });

    // --- DISTANCE-CULL ZONE LIGHTS (Keep max 2-3 nearest lights active in shader) ---
    if (this.world.zoneLights) {
      for (let i = 0; i < this.world.zoneLights.length; i++) {
        const zl = this.world.zoneLights[i];
        const dx = zl.x - this.playerPos.x;
        const dz = zl.z - this.playerPos.z;
        zl.light.visible = dx * dx + dz * dz < 484; // 22m radius
      }
    }

    // --- FLICKERING BULBS & LIGHTNING ---
    if (!this.settings.reduceFlicker) {
      this.world.flickerLights.forEach((f) => {
        if (!f.light.visible) return;
        const wave = Math.sin(this.elapsed * 7 + f.seed) * Math.cos(this.elapsed * 13 + f.seed);
        const drop = Math.random() < 0.025 ? 0.35 : 1;
        f.light.intensity = f.baseIntensity * (0.85 + wave * 0.15) * drop;
      });
    }

    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = 14 + Math.random() * 18;
      if (!this.settings.reduceFlicker) {
        this.lightningFlash = 1.0;
        gameAudio.playThunder();
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
      this.world.lightningLight.intensity = this.lightningFlash * 3.8;
    } else {
      this.world.lightningLight.intensity = 0;
    }

    // --- DUST MOTES DRIFT ---
    if (this.world.dustPoints.visible) {
      this.world.dustPoints.rotation.y += dt * 0.02;
    }

    // --- CREATURE AI ---
    this.updateCreatureAI(dt);

    // --- THROTTLED HUD SYNC ---
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.12) {
      this.hudSyncTimer = 0;
      this.pushHud(false);
    }
  }

  updateCamera(dt) {
    if (this.state.isHiding) {
      const lookX = this.playerPos.x - Math.sin(this.camYaw) * 4;
      const lookZ = this.playerPos.z - Math.cos(this.camYaw) * 4;
      this.camera.position.set(this.playerPos.x, 1.42, this.playerPos.z);
      this.camera.lookAt(lookX, 1.38 + Math.sin(this.camPitch) * 2.2, lookZ);
      return;
    }

    const isWide = this.settings.cameraMode === 'wide';
    const baseDist = isWide ? 3.8 : 2.55;
    const rightOffset = isWide ? 0.25 : 0.54;
    const pivotHeight = this.state.isCrouching ? 1.15 : isWide ? 1.75 : 1.52;

    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);

    const anchorX = this.playerPos.x + cosY * rightOffset;
    const anchorY = pivotHeight + this.playerPos.y * 0.85;
    const anchorZ = this.playerPos.z - sinY * rightOffset;

    const horizDist = Math.cos(this.camPitch) * baseDist;
    const vertOffset = Math.sin(this.camPitch) * baseDist;

    let camX = anchorX + sinY * horizDist;
    let camY = THREE.MathUtils.clamp(anchorY + vertOffset, 0.45, 4.15);
    let camZ = anchorZ + cosY * horizDist;

    // Step along ray from player head to desired camera position to prevent clipping through walls
    const steps = 12;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = anchorX + (camX - anchorX) * t;
      const sz = anchorZ + (camZ - anchorZ) * t;
      let hit = false;
      for (const col of this.world.colliders) {
        if (!this.isColliderActive(col)) continue;
        if (col.tag === 'prop' || col.tag === 'tree') continue;
        if (sx >= col.minX - 0.18 && sx <= col.maxX + 0.18 && sz >= col.minZ - 0.18 && sz <= col.maxZ + 0.18) {
          hit = true;
          break;
        }
      }
      if (hit) {
        const safeT = Math.max(0.22, (i - 1) / steps);
        camX = anchorX + (camX - anchorX) * safeT;
        camZ = anchorZ + (camZ - anchorZ) * safeT;
        break;
      }
    }

    this._tmpCamTarget.set(camX, camY, camZ);
    this.camera.position.lerp(this._tmpCamTarget, Math.min(1, dt * 18));
    const lookAheadX = anchorX - sinY * 6;
    const lookAheadY = anchorY - Math.sin(this.camPitch) * 3.2;
    const lookAheadZ = anchorZ - cosY * 6;
    this.camera.lookAt(lookAheadX, lookAheadY, lookAheadZ);
  }

  pushHud(force = false) {
    const nearest = this.state.isHiding
      ? { getPrompt: () => '[E] Exit Wardrobe' }
      : this.findNearestInteractable();
    const creatureDist =
      this.aiState === 'DORMANT' ? 99 : this.creaturePos.distanceTo(this.playerPos);

    this.callbacks.onHudUpdate({
      chapter: this.state.chapter,
      health: Math.round(this.state.health),
      stamina: Math.round(this.state.stamina),
      battery: Math.round(this.state.battery),
      flashlightOn: this.state.flashlightOn,
      isCrouching: this.state.isCrouching,
      isHiding: this.state.isHiding,
      keys: [...this.state.keys],
      bandages: this.state.bandages,
      notesCount: this.state.notes.length,
      fragmentsCount: this.state.fragments.length,
      fuseRestored: this.state.fuseRestored,
      puzzleSolved: this.state.puzzleSolved,
      aiState: this.aiState,
      gunAmmo: this.state.gunAmmo,
      ghostStunned: this.ghostStunTimer > 0,
      ghostStunTimer: this.ghostStunTimer,
      creatureProximity: Math.max(0, Math.min(1, 1 - creatureDist / 16)),
      prompt: nearest ? nearest.getPrompt() : '',
      hurtFlash: this.hurtTimer > 0,
      pointerLocked: this.pointerLocked,
      playerPosition: { x: this.playerPos.x, z: this.playerPos.z },
      routeTarget: getObjectiveRouteTarget(this.state),
      force,
    });
  }

  // --- EVENT HANDLERS ---
  onKeyDown = (e) => {
    if (e.code === 'Escape') {
      if (!this.ended) {
        this.callbacks.onPauseRequest();
      }
      return;
    }
    if (e.ctrlKey && (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD')) {
      e.preventDefault();
    }
    this.keysDown.add(e.code);
    if (this.paused || this.ended) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (this.isGrounded && !this.state.isHiding) {
        this.verticalVel = 6.4;
        this.isGrounded = false;
        this.state.isCrouching = false;
        this.state.stamina = Math.max(0, this.state.stamina - 6);
        gameAudio.playFootstep(this.playerPos.z > 14 ? 'gravel' : 'wood', true, false);
        this.pushHud(true);
      }
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      this.toggleFlashlight();
    } else if (e.code === 'KeyE') {
      e.preventDefault();
      this.interact();
    } else if (e.code === 'KeyC') {
      this.state.isCrouching = !this.state.isCrouching;
      this.pushHud(true);
    } else if (e.code === 'KeyH') {
      this.useBandage();
    } else if (e.code === 'KeyG') {
      this.shootGun();
    } else if (e.code === 'KeyV') {
      const nextMode = this.settings.cameraMode === 'shoulder' ? 'wide' : 'shoulder';
      this.applySettings({ cameraMode: nextMode });
      this.callbacks.onSubtitle(`Camera view: ${nextMode === 'wide' ? 'Wide Third-Person' : 'Over-the-Shoulder'}`);
    }
  };

  onKeyUp = (e) => {
    this.keysDown.delete(e.code);
  };

  onMouseMove = (e) => {
    if (this.paused || this.ended) return;
    if (!this.pointerLocked && !this.mouseDragging) return;

    const dx = this.pointerLocked ? e.movementX : e.clientX - this.lastMouse.x;
    const dy = this.pointerLocked ? e.movementY : e.clientY - this.lastMouse.y;
    this.lastMouse = { x: e.clientX, y: e.clientY };

    const sens = 0.0024 * (this.settings.mouseSensitivity || 1);
    const ySign = this.settings.invertY ? -1 : 1;

    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens * ySign, -0.55, 0.72);
  };

  onMouseDown = (e) => {
    if (this.paused || this.ended) return;
    if (e.target === this.renderer.domElement) {
      this.mouseDragging = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      if (!this.pointerLocked) {
        this.requestPointerLock();
      }
    }
  };

  onMouseUp = () => {
    this.mouseDragging = false;
  };

  onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (this.pointerLocked) {
      navigator.keyboard?.lock?.(['KeyW', 'Space']).catch(() => {});
    } else {
      navigator.keyboard?.unlock?.();
    }
    this.callbacks.onPointerLockChange(this.pointerLocked);
  };

  onResize = () => {
    if (!this.container || this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('resize', this.onResize);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('resize', this.onResize);

    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    gameAudio.stopAmbience();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
