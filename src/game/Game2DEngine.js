import {
  AI_WAYPOINTS,
  CHAPTERS,
  DOOR_SPECS,
  GUN_AMMO_PER_PICKUP,
  JOURNAL_NOTES,
  MAX_GUN_AMMO,
  RUNE_SYMBOLS,
  TARGET_RUNE_SEQUENCE,
  TRUTH_FRAGMENTS,
  WALL_SPECS,
  WARDROBE_SPOTS,
  getObjectiveRouteTarget,
  saveGameProgress,
} from './gameData.js';
import { gameAudio } from './gameAudio.js';

const PX_PER_METER = 34;

export class HorrorGame2DEngine {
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
    };

    this.settings = { ...options.settings };
    this.paused = true;
    this.ended = false;
    this.disposed = false;

    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
    container.appendChild(this.canvas);

    // Build static colliders, doors, wardrobes, pillars, pickups
    this.colliders = WALL_SPECS.map((w) => ({
      minX: w.x - w.w * 0.5,
      maxX: w.x + w.w * 0.5,
      minZ: w.z - w.d * 0.5,
      maxZ: w.z + w.d * 0.5,
      w: w.w,
      d: w.d,
      x: w.x,
      z: w.z,
      material: w.material,
      tag: 'wall',
    }));

    // Static prop colliders matching worldBuilder
    [
      { x: -7, z: 22, w: 2.5, d: 2.5, tag: 'prop' },
      { x: 8.5, z: 24, w: 2.1, d: 1.6, tag: 'prop' },
      { x: 4.5, z: 11.5, w: 1.4, d: 0.9, tag: 'prop' },
      { x: -15, z: 7, w: 2.1, d: 5.2, tag: 'prop' },
      { x: -19.5, z: -4.0, w: 1.8, d: 1.1, tag: 'prop' },
      { x: -15.0, z: -14.6, w: 1.0, d: 1.0, tag: 'prop' },
      { x: 0, z: -34.8, w: 2.6, d: 1.3, tag: 'prop' },
      { x: 0, z: -42, w: 3.8, d: 0.5, tag: 'exit_gate' },
    ].forEach((p) =>
      this.colliders.push({
        minX: p.x - p.w * 0.5,
        maxX: p.x + p.w * 0.5,
        minZ: p.z - p.d * 0.5,
        maxZ: p.z + p.d * 0.5,
        ...p,
      })
    );

    this.doors = {};
    this.interactables = [];
    DOOR_SPECS.forEach((d) => {
      const col = {
        minX: d.x - d.width * 0.5,
        maxX: d.x + d.width * 0.5,
        minZ: d.z - 0.28,
        maxZ: d.z + 0.28,
        x: d.x,
        z: d.z,
        w: d.width,
        d: 0.56,
        tag: `door_${d.id}`,
      };
      this.colliders.push(col);
      const doorObj = {
        ...d,
        isOpen: false,
        isLocked: Boolean(d.requiredKey),
        openAnim: 0,
      };
      this.doors[d.id] = doorObj;
      this.interactables.push({
        id: `door_${d.id}`,
        type: 'door',
        doorId: d.id,
        x: d.x,
        z: d.z,
        radius: 2.6,
        getPrompt: () => {
          if (doorObj.isLocked) return `[E] Unlock ${d.label} (${d.requiredKeyLabel})`;
          return doorObj.isOpen ? `[E] Close ${d.label}` : `[E] Open ${d.label}`;
        },
      });
    });

    this.wardrobes = {};
    WARDROBE_SPOTS.forEach((w) => {
      this.colliders.push({
        minX: w.x - 0.62,
        maxX: w.x + 0.62,
        minZ: w.z - 0.52,
        maxZ: w.z + 0.52,
        x: w.x,
        z: w.z,
        w: 1.24,
        d: 1.04,
        tag: 'wardrobe',
      });
      const fx = Math.sin(w.rotY);
      const fz = Math.cos(w.rotY);
      const exitPos = { x: w.x + fx * 1.45, z: w.z + fz * 1.45 };
      this.wardrobes[w.id] = { ...w, hidePos: { x: w.x, z: w.z }, exitPos };
      this.interactables.push({
        id: w.id,
        type: 'wardrobe',
        wardrobeId: w.id,
        x: exitPos.x,
        z: exitPos.z,
        radius: 2.1,
        getPrompt: () => `[E] Hide in Wardrobe (${w.room})`,
      });
    });

    // Fuse Box
    this.interactables.push({
      id: 'fuse_box',
      type: 'fuse_box',
      x: 7.1,
      z: 2.5,
      radius: 2.2,
      getPrompt: () =>
        this.state.fuseRestored ? 'Fuse Box (Power Restored)' : '[E] Flip Breaker Switch (Restore Power)',
    });

    // Ritual Pillars
    this.pillars = [-18.5, -15.0, -11.5].map((px, idx) => {
      const pil = { index: idx, symbolIndex: [1, 2, 0][idx], x: px, z: -12.5 };
      this.colliders.push({
        minX: px - 0.48,
        maxX: px + 0.48,
        minZ: -12.98,
        maxZ: -12.02,
        x: px,
        z: -12.5,
        w: 0.96,
        d: 0.96,
        tag: 'pillar',
      });
      this.interactables.push({
        id: `pillar_${idx}`,
        type: 'pillar',
        pillarIndex: idx,
        x: px,
        z: -12.5,
        radius: 2.2,
        getPrompt: () => `[E] Rotate Pillar ${idx + 1} (${RUNE_SYMBOLS[pil.symbolIndex]})`,
      });
      return pil;
    });

    // Mirror & North Exit Gate
    this.interactables.push({
      id: 'cursed_mirror',
      type: 'cursed_mirror',
      x: 0,
      z: -33.2,
      radius: 3.1,
      getPrompt: () => '[E] Confront the Cursed Mirror Altar',
    });
    this.interactables.push({
      id: 'forest_exit_gate',
      type: 'forest_exit_gate',
      x: 0,
      z: -40.5,
      radius: 2.7,
      getPrompt: () => '[E] Force Open North Escape Gate (Escape into the Mist)',
    });

    // Pickups
    this.pickups = [
      { id: 'brass_key', kind: 'key', label: 'Old Brass Key', x: 8.5, z: 23.6, color: '#f59e0b' },
      { id: 'silver_key', kind: 'key', label: 'Silver Study Key', x: -14.3, z: 5.4, color: '#e2e8f0' },
      { id: 'master_key', kind: 'key', label: 'Master Sanctum Key', x: -15.0, z: -14.6, color: '#c1121f', locked: true },
      { id: 'bat_1', kind: 'battery', label: 'Battery Cell', x: -5.2, z: 22.4, color: '#38bdf8' },
      { id: 'bat_2', kind: 'battery', label: 'Battery Cell', x: -5.2, z: 11.8, color: '#38bdf8' },
      { id: 'bat_3', kind: 'battery', label: 'Battery Cell', x: 19.6, z: 2.6, color: '#38bdf8' },
      { id: 'bat_4', kind: 'battery', label: 'Battery Cell', x: 11.0, z: -28.0, color: '#38bdf8' },
      { id: 'ammo_1', kind: 'ammo', label: 'Ammo Pack (+2)', x: 14.2, z: 22.2, color: '#f59e0b' },
      { id: 'ammo_2', kind: 'ammo', label: 'Ammo Pack (+2)', x: 5.2, z: 8.8, color: '#f59e0b' },
      { id: 'ammo_3', kind: 'ammo', label: 'Ammo Pack (+2)', x: 10.2, z: -28.2, color: '#f59e0b' },
      { id: 'med_1', kind: 'bandage', label: 'First Aid Bandage', x: -20.2, z: 11.5, color: '#ef4444' },
      { id: 'med_2', kind: 'bandage', label: 'First Aid Bandage', x: 10.6, z: -13.6, color: '#ef4444' },
      { id: 'med_3', kind: 'bandage', label: 'First Aid Bandage', x: -11.0, z: -28.0, color: '#ef4444' },
      { id: 'note_1', kind: 'note', label: JOURNAL_NOTES.note_1.title, x: 8.5, z: 24.4, color: '#fde68a', noteId: 'note_1' },
      { id: 'note_2', kind: 'note', label: JOURNAL_NOTES.note_2.title, x: 4.5, z: 11.5, color: '#fde68a', noteId: 'note_2' },
      { id: 'note_3', kind: 'note', label: JOURNAL_NOTES.note_3.title, x: -19.5, z: -4.0, color: '#fde68a', noteId: 'note_3' },
      { id: 'note_4', kind: 'note', label: JOURNAL_NOTES.note_4.title, x: 14.5, z: 10.5, color: '#fde68a', noteId: 'note_4' },
      ...TRUTH_FRAGMENTS.map((f) => ({
        id: f.id,
        kind: 'fragment',
        label: `Truth Fragment: ${f.name}`,
        x: f.x,
        z: f.z,
        color: '#a855f7',
        fragmentId: f.id,
      })),
    ].map((p) => ({ ...p, collected: false, locked: Boolean(p.locked) }));

    this.pickups.forEach((p) => {
      this.interactables.push({
        id: `pickup_${p.id}`,
        type: 'pickup',
        pickupId: p.id,
        x: p.x,
        z: p.z,
        radius: 2.0,
        getPrompt: () => `[E] Take ${p.label}`,
      });
    });

    // Game State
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

    this.playerPos = { x: 0, z: 29.5 };
    this.playerAngle = -Math.PI * 0.5; // Facing North (-Z)
    this.jumpZ = 0;
    this.jumpVel = 0;
    this.isGrounded = true;
    this.camPos = { x: 0, z: 29.5 };
    this.walkPhase = 0;
    this.prevSin = 0;
    this.hurtTimer = 0;
    this.invulnTimer = 0;

    // Creature AI
    this.creaturePos = { x: 0, z: -4.5 };
    this.creatureAngle = Math.PI * 0.5;
    this.aiState = 'DORMANT';
    this.aiTarget = { x: 0, z: 2 };
    this.aiPatrolIndex = 0;
    this.aiSearchTimer = 0;
    this.ghostStunTimer = 0;
    this.stunnedAiState = 'PATROL';
    this.spottedWhileEntering = false;

    this.lightningTimer = 8;
    this.lightningFlash = 0;
    this.hudSyncTimer = 0;
    this.elapsed = 0;

    this.keysDown = new Set();
    this.mobileInput = { x: 0, y: 0, sprint: false };
    this.mouseScreen = { x: 0, y: 0 };
    this.mouseMoved = false;

    this.onResize();
    this.bindEvents();
    this.applySettings(this.settings);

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
    gameAudio.applySettings({
      masterVolume: this.settings.masterVolume,
      ambienceVolume: this.settings.ambienceVolume,
      sfxVolume: this.settings.sfxVolume,
      muted: this.settings.muted,
    });
  }

  setPaused(paused) {
    this.paused = paused;
    if (!paused) gameAudio.startAmbience();
  }

  requestPointerLock() {
    // 2D mode uses free mouse cursor aim
  }

  setMobileInput(x, y, sprint = false) {
    this.mobileInput = { x, y, sprint };
  }

  setMobileLook(dx, dy) {
    this.mouseScreen.x = Math.max(0, Math.min(this.canvas.width, this.mouseScreen.x + dx));
    this.mouseScreen.y = Math.max(0, Math.min(this.canvas.height, this.mouseScreen.y + dy));
    this.mouseMoved = true;
  }

  startChapter(chapterNum, saveCheckpoint = true) {
    const ch = CHAPTERS.find((c) => c.id === chapterNum) || CHAPTERS[0];
    this.state.chapter = ch.id;
    this.playerPos = { x: ch.spawn.x, z: ch.spawn.z };
    this.camPos = { ...this.playerPos };
    this.state.isHiding = false;
    this.state.hidingWardrobeId = null;

    if (chapterNum >= 2) {
      this.giveKey('brass_key', true);
      this.setDoorState('front_door', true);
    }
    if (chapterNum >= 3) {
      this.state.fuseRestored = true;
    }
    if (chapterNum >= 4) {
      this.giveKey('silver_key', true);
      this.setDoorState('study_door', true);
      this.solvePuzzle(true);
      this.giveKey('master_key', true);
    }
    if (chapterNum >= 5) {
      this.setDoorState('sanctum_door', true);
    }

    this.configureChapterAI(ch.id);
    this.callbacks.onChapterBanner(ch);
    if (saveCheckpoint) this.saveCheckpoint();
    this.pushHud(true);
  }

  configureChapterAI(chapterId) {
    if (chapterId === 1) {
      this.aiState = 'DORMANT';
      this.creaturePos = { x: 0, z: 3 };
    } else if (chapterId === 2) {
      this.creaturePos = { x: 0, z: -4.5 };
      this.aiState = this.state.fuseRestored ? 'PATROL' : 'INVESTIGATE';
      this.aiTarget = { x: 0, z: 2 };
    } else if (chapterId === 3) {
      this.creaturePos = { x: 15, z: -8 };
      this.aiState = 'PATROL';
    } else if (chapterId === 4) {
      this.creaturePos = { x: -8, z: 7 };
      this.aiState = 'CHASE';
    } else if (chapterId === 5) {
      this.creaturePos = { x: 8.5, z: -35 };
      this.aiState = 'PATROL';
    }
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
      playerPos: { x: this.playerPos.x, z: this.playerPos.z, yaw: 0 },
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
    const collected = new Set(save.collectedPickups || []);
    this.pickups.forEach((p) => {
      if (collected.has(p.id)) p.collected = true;
    });
    (save.openDoors || []).forEach((id) => this.setDoorState(id, true));
    if (Array.isArray(save.pillarSymbols)) {
      this.pillars.forEach((pil, idx) => {
        pil.symbolIndex = save.pillarSymbols[idx] ?? pil.symbolIndex;
      });
    }
    if (this.state.puzzleSolved) this.solvePuzzle(true);
    if (save.playerPos) {
      this.playerPos = { x: save.playerPos.x, z: save.playerPos.z };
      this.camPos = { ...this.playerPos };
    }
    const ch = CHAPTERS.find((c) => c.id === this.state.chapter) || CHAPTERS[0];
    this.configureChapterAI(ch.id);
    this.callbacks.onChapterBanner(ch);
    this.pushHud(true);
  }

  giveKey(keyId, silent = false) {
    if (!this.state.keys.includes(keyId)) this.state.keys.push(keyId);
    const p = this.pickups.find((it) => it.id === keyId);
    if (p && !p.collected) {
      p.collected = true;
      if (!this.state.collectedPickups.includes(keyId)) this.state.collectedPickups.push(keyId);
    }
    if (!silent) gameAudio.playPickup('key');
  }

  setDoorState(doorId, open) {
    const d = this.doors[doorId];
    if (!d) return;
    d.isLocked = false;
    d.isOpen = open;
    if (open && !this.state.openDoors.includes(doorId)) this.state.openDoors.push(doorId);
  }

  solvePuzzle(silent = false) {
    this.state.puzzleSolved = true;
    const master = this.pickups.find((p) => p.id === 'master_key');
    if (master && !master.collected) master.locked = false;
    if (!silent) {
      gameAudio.playPuzzleTick(true);
      this.callbacks.onSubtitle('The altar seal shatters—the Master Sanctum Key appears behind the pillars!');
    }
  }

  toggleFlashlight() {
    if (this.state.battery <= 0) {
      this.state.flashlightOn = false;
      gameAudio.playFlashlightClick(false);
      this.callbacks.onSubtitle('Flashlight battery is depleted.');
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
    const dx = this.creaturePos.x - this.playerPos.x;
    const dz = this.creaturePos.z - this.playerPos.z;
    const distance = Math.hypot(dx, dz);
    const targetAngle = Math.atan2(dz, dx);
    const angleDelta = Math.atan2(
      Math.sin(targetAngle - this.playerAngle),
      Math.cos(targetAngle - this.playerAngle)
    );
    const hit = this.aiState !== 'DORMANT' &&
      distance <= 24 &&
      Math.abs(angleDelta) <= 0.13 &&
      this.hasLineOfSight(this.playerPos.x, this.playerPos.z, this.creaturePos.x, this.creaturePos.z);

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

    if (this.state.isHiding) {
      const w = this.wardrobes[this.state.hidingWardrobeId];
      this.state.isHiding = false;
      this.state.hidingWardrobeId = null;
      if (w) this.playerPos = { ...w.exitPos };
      gameAudio.playDoor('open');
      this.pushHud(true);
      return;
    }

    const nearest = this.findNearestInteractable();
    if (!nearest) return;

    if (nearest.type === 'pickup') {
      const p = this.pickups.find((x) => x.id === nearest.pickupId);
      if (!p || p.collected || p.locked) return;
      if (p.kind === 'ammo' && this.state.gunAmmo >= MAX_GUN_AMMO) {
        this.callbacks.onSubtitle('Ammo is already full.');
        return;
      }
      p.collected = true;
      this.state.collectedPickups.push(p.id);
      if (p.kind === 'key') {
        this.giveKey(p.id);
        this.callbacks.onSubtitle(`Picked up ${p.label}.`);
        if (p.id === 'master_key' && this.state.chapter < 4) {
          this.advanceToChapter(4, 'The Haveli shudders—the Shadow is hunting you! Run to the Sanctum Door!');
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
        if (!this.state.notes.includes(p.noteId)) this.state.notes.push(p.noteId);
        gameAudio.playPickup('note');
        this.setPaused(true);
        this.callbacks.onNoteOpen(JOURNAL_NOTES[p.noteId]);
      } else if (p.kind === 'fragment') {
        if (!this.state.fragments.includes(p.fragmentId)) this.state.fragments.push(p.fragmentId);
        gameAudio.playPickup('fragment');
        const frag = TRUTH_FRAGMENTS.find((f) => f.id === p.fragmentId);
        this.callbacks.onSubtitle(`Truth Fragment uncovered (${this.state.fragments.length}/4): ${frag?.name || ''}`);
      }
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'door') {
      const d = this.doors[nearest.doorId];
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
                ? 'A tall silhouette darts across the Foyer before the breaker trips...'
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
      const w = this.wardrobes[nearest.wardrobeId];
      if (!w) return;
      this.state.isHiding = true;
      this.state.hidingWardrobeId = w.id;
      this.state.isCrouching = false;
      this.playerPos = { ...w.hidePos };
      const dist = Math.hypot(this.creaturePos.x - this.playerPos.x, this.creaturePos.z - this.playerPos.z);
      this.spottedWhileEntering = this.aiState === 'CHASE' && dist < 4.5;
      if (!this.spottedWhileEntering && this.aiState === 'CHASE') {
        this.aiState = 'SEARCH';
        this.aiSearchTimer = 5.0;
        this.aiTarget = { ...w.exitPos };
      }
      gameAudio.playDoor('open');
      this.callbacks.onSubtitle('Hidden inside wardrobe. Stay quiet—press [E] to exit.');
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'fuse_box') {
      if (this.state.fuseRestored) {
        this.callbacks.onSubtitle('Corridor power is already restored.');
        return;
      }
      this.state.fuseRestored = true;
      gameAudio.playPuzzleTick(true);
      this.advanceToChapter(3, 'Power restored! Search the West Dining Hall for the Silver Study Key.');
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'pillar') {
      if (this.state.puzzleSolved) {
        this.callbacks.onSubtitle('The three pillars are already aligned.');
        return;
      }
      const pil = this.pillars[nearest.pillarIndex];
      pil.symbolIndex = (pil.symbolIndex + 1) % RUNE_SYMBOLS.length;
      this.state.pillarSymbols[nearest.pillarIndex] = pil.symbolIndex;
      gameAudio.playPuzzleTick(false);
      if (this.pillars.every((p, idx) => RUNE_SYMBOLS[p.symbolIndex] === TARGET_RUNE_SEQUENCE[idx])) {
        this.solvePuzzle(false);
      } else {
        this.callbacks.onSubtitle(`Pillar ${nearest.pillarIndex + 1} set to ${RUNE_SYMBOLS[pil.symbolIndex]}.`);
      }
      this.pushHud(true);
      return;
    }

    if (nearest.type === 'cursed_mirror') {
      this.setPaused(true);
      this.callbacks.onMirrorChoice({ fragmentsCount: this.state.fragments.length });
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
    let bestD = Infinity;
    for (const item of this.interactables) {
      if (item.type === 'pickup') {
        const p = this.pickups.find((x) => x.id === item.pickupId);
        if (!p || p.collected || p.locked) continue;
      }
      const d = Math.hypot(item.x - this.playerPos.x, item.z - this.playerPos.z);
      if (d <= item.radius && d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  }

  isColliderActive(col) {
    if (col.tag && col.tag.startsWith('door_')) {
      const d = this.doors[col.tag.slice(5)];
      if (d && d.isOpen) return false;
    }
    return true;
  }

  resolveMovement(pos, dx, dz, radius = 0.36) {
    let nx = pos.x + dx;
    let nz = pos.z;
    for (const col of this.colliders) {
      if (!this.isColliderActive(col)) continue;
      if (nx + radius > col.minX && nx - radius < col.maxX && nz + radius > col.minZ && nz - radius < col.maxZ) {
        if (dx > 0) nx = col.minX - radius;
        else if (dx < 0) nx = col.maxX + radius;
      }
    }
    nz = pos.z + dz;
    for (const col of this.colliders) {
      if (!this.isColliderActive(col)) continue;
      if (nx + radius > col.minX && nx - radius < col.maxX && nz + radius > col.minZ && nz - radius < col.maxZ) {
        if (dz > 0) nz = col.minZ - radius;
        else if (dz < 0) nz = col.maxZ + radius;
      }
    }
    pos.x = Math.max(-22, Math.min(22, nx));
    pos.z = Math.max(-41.5, Math.min(33, nz));
  }

  hasLineOfSight(ax, az, bx, bz) {
    const steps = 14;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = ax + (bx - ax) * t;
      const sz = az + (bz - az) * t;
      for (const col of this.colliders) {
        if (!this.isColliderActive(col) || col.tag === 'prop') continue;
        if (sx >= col.minX && sx <= col.maxX && sz >= col.minZ && sz <= col.maxZ) return false;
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
      if (curr === goal.id) return byId[path[1] || curr];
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
      if (this.playerPos.z < 14) this.configureChapterAI(2);
      return;
    }

    const dist = Math.hypot(this.creaturePos.x - this.playerPos.x, this.creaturePos.z - this.playerPos.z);
    const los = !this.state.isHiding && this.hasLineOfSight(this.creaturePos.x, this.creaturePos.z, this.playerPos.x, this.playerPos.z);
    const detectRange = this.state.isCrouching ? 6.0 : this.state.flashlightOn ? 14.5 : 10.5;

    if (this.state.chapter === 4) {
      this.aiState = this.state.isHiding && !this.spottedWhileEntering ? 'SEARCH' : 'CHASE';
    } else if (this.state.isHiding) {
      if (this.spottedWhileEntering) this.aiState = 'CHASE';
      else if (this.aiState === 'CHASE') {
        this.aiState = 'SEARCH';
        this.aiSearchTimer = 4.5;
      }
    } else if (los && dist < detectRange) {
      this.aiState = 'CHASE';
      this.aiTarget = { ...this.playerPos };
    } else if (this.aiState === 'CHASE' && (!los || dist > 18)) {
      this.aiState = 'SEARCH';
      this.aiSearchTimer = 4.0;
    }

    let moveTarget = this.aiTarget;
    let speed = 2.05;
    if (this.aiState === 'PATROL') {
      const list =
        this.state.chapter === 5
          ? [
              { x: -10, z: -36 },
              { x: 10, z: -36 },
              { x: 10, z: -27 },
              { x: -10, z: -27 },
            ]
          : AI_WAYPOINTS.filter((w) => !w.id.startsWith('sanctum'));
      const wp = list[this.aiPatrolIndex % list.length];
      moveTarget = wp;
      speed = 1.95;
      if (Math.hypot(wp.x - this.creaturePos.x, wp.z - this.creaturePos.z) < 1.2) {
        this.aiPatrolIndex = (this.aiPatrolIndex + 1) % list.length;
      }
    } else if (this.aiState === 'INVESTIGATE') {
      speed = 2.35;
      if (Math.hypot(this.aiTarget.x - this.creaturePos.x, this.aiTarget.z - this.creaturePos.z) < 1.2) {
        this.aiState = 'PATROL';
      }
    } else if (this.aiState === 'SEARCH') {
      speed = 2.2;
      this.aiSearchTimer -= dt;
      if (this.aiSearchTimer <= 0) this.aiState = 'PATROL';
    } else if (this.aiState === 'CHASE') {
      this.aiTarget = { ...this.playerPos };
      moveTarget = this.playerPos;
      speed = this.state.chapter === 4 ? 4.1 : 3.5;
    }

    let steer = moveTarget;
    if (!this.hasLineOfSight(this.creaturePos.x, this.creaturePos.z, moveTarget.x, moveTarget.z)) {
      steer = this.findNextWaypointToward(this.creaturePos.x, this.creaturePos.z, moveTarget.x, moveTarget.z);
    }
    const vx = steer.x - this.creaturePos.x;
    const vz = steer.z - this.creaturePos.z;
    const vLen = Math.hypot(vx, vz);
    if (vLen > 0.1) {
      const step = Math.min(vLen, speed * dt);
      this.resolveMovement(this.creaturePos, (vx / vLen) * step, (vz / vLen) * step, 0.35);
      this.creatureAngle = Math.atan2(vz, vx);
    }

    if (dist < 16) gameAudio.playHeartbeat(Math.max(0, 1 - dist / 16));

    if (dist < 1.42 && this.invulnTimer <= 0 && (!this.state.isHiding || this.spottedWhileEntering)) {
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
    if (!this.paused && !this.ended) this.update(dt);
    this.render();
  };

  update(dt) {
    this.state.playTimeSec += dt;
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    let mx = 0;
    let mz = 0;
    if (!this.state.isHiding) {
      if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) mz -= 1;
      if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) mz += 1;
      if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) mx += 1;
      if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) mx -= 1;
      mx += this.mobileInput.x;
      mz -= this.mobileInput.y;
    }

    const isMoving = mx !== 0 || mz !== 0;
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

    if (wantsSprint) this.state.stamina = Math.max(0, this.state.stamina - 18 * dt);
    else this.state.stamina = Math.min(100, this.state.stamina + 20 * dt);

    const speed = wantsSprint ? 7.4 : this.state.isCrouching ? 2.4 : 4.4;
    if (isMoving) {
      const len = Math.hypot(mx, mz);
      this.resolveMovement(this.playerPos, (mx / len) * speed * dt, (mz / len) * speed * dt, 0.36);

      const freq = wantsSprint ? 13.5 : this.state.isCrouching ? 5.6 : 8.5;
      this.walkPhase += dt * freq;
      const s = Math.sin(this.walkPhase);
      if (this.isGrounded && ((this.prevSin <= 0 && s > 0) || (this.prevSin >= 0 && s < 0))) {
        gameAudio.playFootstep(this.playerPos.z > 14 ? 'gravel' : 'wood', wantsSprint, this.state.isCrouching);
      }
      this.prevSin = s;

      if (wantsSprint && this.aiState === 'PATROL') {
        const d = Math.hypot(this.creaturePos.x - this.playerPos.x, this.creaturePos.z - this.playerPos.z);
        if (d < 16) {
          this.aiState = 'INVESTIGATE';
          this.aiTarget = { ...this.playerPos };
        }
      }
    }

    // 2D Jump Physics
    if (!this.isGrounded || this.jumpVel > 0) {
      this.jumpVel -= 18.5 * dt;
      this.jumpZ += this.jumpVel * dt;
      if (this.jumpZ <= 0) {
        this.jumpZ = 0;
        this.jumpVel = 0;
        this.isGrounded = true;
        if (!this.state.isHiding) {
          gameAudio.playFootstep(this.playerPos.z > 14 ? 'gravel' : 'wood', true, false);
        }
      }
    }

    // Aim flashlight toward mouse cursor on screen
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const pxScreenX = cw * 0.5 + (this.playerPos.x - this.camPos.x) * PX_PER_METER;
    const pxScreenY = ch * 0.5 + (this.playerPos.z - this.camPos.z) * PX_PER_METER;
    this.playerAngle = Math.atan2(this.mouseScreen.y - pxScreenY, this.mouseScreen.x - pxScreenX);

    // Smooth camera follow
    this.camPos.x += (this.playerPos.x - this.camPos.x) * Math.min(1, dt * 8);
    this.camPos.z += (this.playerPos.z - this.camPos.z) * Math.min(1, dt * 8);

    // Flashlight drain
    if (this.state.flashlightOn && !this.state.isHiding) {
      this.state.battery = Math.max(0, this.state.battery - 1.25 * dt);
      if (this.state.battery <= 0) {
        this.state.flashlightOn = false;
        gameAudio.playFlashlightClick(false);
        this.callbacks.onSubtitle('Flashlight battery died!');
      }
    }

    // Door animation
    Object.values(this.doors).forEach((d) => {
      const target = d.isOpen ? 1 : 0;
      d.openAnim += (target - d.openAnim) * Math.min(1, dt * 8);
    });

    // Lightning
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = 14 + Math.random() * 18;
      if (!this.settings.reduceFlicker) {
        this.lightningFlash = 1.0;
        gameAudio.playThunder();
      }
    }
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);

    this.updateCreatureAI(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHud(false);
    }
  }

  render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background void
    ctx.fillStyle = this.state.chapter === 4 ? '#110508' : '#07090e';
    ctx.fillRect(0, 0, w, h);

    const shakeX = this.hurtTimer > 0 ? (Math.random() - 0.5) * 10 : 0;
    const shakeY = this.hurtTimer > 0 ? (Math.random() - 0.5) * 10 : 0;
    const ox = w * 0.5 - this.camPos.x * PX_PER_METER + shakeX;
    const oy = h * 0.5 - this.camPos.z * PX_PER_METER + shakeY;

    ctx.save();
    ctx.translate(ox, oy);

    // Floors
    // Courtyard (z: 14..34)
    ctx.fillStyle = '#151920';
    ctx.fillRect(-19 * PX_PER_METER, 14 * PX_PER_METER, 38 * PX_PER_METER, 20 * PX_PER_METER);
    // Mansion floor (z: -16..14)
    ctx.fillStyle = '#241a14';
    ctx.fillRect(-22.5 * PX_PER_METER, -16 * PX_PER_METER, 45 * PX_PER_METER, 30 * PX_PER_METER);
    // Floor plank grid
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1;
    for (let x = -22; x <= 22; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * PX_PER_METER, -16 * PX_PER_METER);
      ctx.lineTo(x * PX_PER_METER, 14 * PX_PER_METER);
      ctx.stroke();
    }
    // Sanctum floor (z: -42..-16)
    ctx.fillStyle = '#14121b';
    ctx.fillRect(-14.2 * PX_PER_METER, -42 * PX_PER_METER, 28.4 * PX_PER_METER, 26 * PX_PER_METER);

    // Foyer rug
    ctx.fillStyle = '#470d16';
    ctx.fillRect(-1.8 * PX_PER_METER, 1.5 * PX_PER_METER, 3.6 * PX_PER_METER, 10.5 * PX_PER_METER);

    // Sanctum Ritual Circle & Mirror
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -33 * PX_PER_METER, 3.4 * PX_PER_METER, 0, Math.PI * 2);
    ctx.stroke();

    // Colliders (walls & props)
    this.colliders.forEach((col) => {
      if (col.tag && col.tag.startsWith('door_')) return;
      ctx.fillStyle =
        col.tag === 'wardrobe'
          ? '#3d2417'
          : col.tag === 'prop'
          ? '#2f2018'
          : col.tag === 'pillar'
          ? '#3b2c4e'
          : col.tag === 'exit_gate'
          ? '#334155'
          : col.material === 'stone'
          ? '#20242d'
          : '#2d2b30';
      ctx.fillRect(
        col.minX * PX_PER_METER,
        col.minZ * PX_PER_METER,
        col.w * PX_PER_METER,
        col.d * PX_PER_METER
      );
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.strokeRect(
        col.minX * PX_PER_METER,
        col.minZ * PX_PER_METER,
        col.w * PX_PER_METER,
        col.d * PX_PER_METER
      );
    });

    // Doors
    Object.values(this.doors).forEach((d) => {
      ctx.save();
      ctx.translate((d.x - d.width * 0.5) * PX_PER_METER, d.z * PX_PER_METER);
      ctx.rotate(-d.openAnim * Math.PI * 0.48);
      ctx.fillStyle = d.isLocked ? '#7f1d1d' : '#5c3824';
      ctx.fillRect(0, -5, d.width * PX_PER_METER, 10);
      ctx.restore();
    });

    // Fuse Box indicator on East Foyer Wall
    ctx.fillStyle = this.state.fuseRestored ? '#22c55e' : '#ef4444';
    ctx.beginPath();
    ctx.arc(7.55 * PX_PER_METER, 2.5 * PX_PER_METER, 7, 0, Math.PI * 2);
    ctx.fill();

    // Ritual Pillars Rune Labels
    this.pillars.forEach((p) => {
      ctx.fillStyle = this.state.puzzleSolved ? '#a855f7' : '#e8e8ec';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(RUNE_SYMBOLS[p.symbolIndex], p.x * PX_PER_METER, p.z * PX_PER_METER - 20);
    });

    // Pickups (fast translucent glow rings instead of expensive canvas shadowBlur)
    this.pickups.forEach((p) => {
      if (p.collected || p.locked) return;
      const px = p.x * PX_PER_METER;
      const pz = p.z * PX_PER_METER;
      const pulse = 6 + Math.sin(this.elapsed * 4) * 1.8;
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, pz, pulse + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(px, pz, pulse, 0, Math.PI * 2);
      ctx.fill();
    });

    // Creature ("The Shadow")
    if (this.aiState !== 'DORMANT') {
      const cx = this.creaturePos.x * PX_PER_METER;
      const cz = this.creaturePos.z * PX_PER_METER;
      ctx.save();
      ctx.translate(cx, cz);
      ctx.rotate(this.creatureAngle);
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
      grad.addColorStop(0, 'rgba(10, 8, 16, 0.96)');
      grad.addColorStop(0.6, 'rgba(193, 18, 31, 0.35)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#07060b';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Glowing crimson eyes
      ctx.fillStyle = '#ff1e38';
      ctx.beginPath();
      ctx.arc(8, -5, 2.5, 0, Math.PI * 2);
      ctx.arc(8, 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Boy Character
    if (!this.state.isHiding) {
      const px = this.playerPos.x * PX_PER_METER;
      const pz = this.playerPos.z * PX_PER_METER;
      if (this.jumpZ > 0.02) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(px, pz + 4, 12, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const jumpScale = 1 + this.jumpZ * 0.28;
      ctx.save();
      ctx.translate(px, pz - this.jumpZ * 12);
      ctx.scale(jumpScale, jumpScale);
      ctx.rotate(this.playerAngle);

      // Backpack
      ctx.fillStyle = '#4a3126';
      ctx.fillRect(-13, -8, 6, 16);
      // Shoulders / hoodie
      ctx.fillStyle = '#273247';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#d4a686';
      ctx.beginPath();
      ctx.arc(2, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      // Hair
      ctx.fillStyle = '#171418';
      ctx.beginPath();
      ctx.arc(-1, 0, 7.2, Math.PI * 0.45, Math.PI * 1.55);
      ctx.fill();
      // Flashlight in hand
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(9, 4, 9, 4);
      ctx.restore();
    }

    ctx.restore();

    // --- 2D DYNAMIC DARKNESS & FLASHLIGHT CONE OVERLAY (Half-res for 4x speed) ---
    const lctx = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const scaleX = lw / w;
    const scaleY = lh / h;
    lctx.clearRect(0, 0, lw, lh);

    const brightnessBoost = Math.max(0.65, Math.min(1.8, this.settings.brightness || 1.15));
    const baseDark =
      this.lightningFlash > 0.25
        ? 0.25
        : this.state.chapter === 2 && !this.state.fuseRestored
        ? 0.82
        : 0.72;
    const darknessAlpha = Math.max(0.32, Math.min(0.92, baseDark / brightnessBoost));
    lctx.fillStyle = `rgba(4, 5, 10, ${darknessAlpha})`;
    lctx.fillRect(0, 0, lw, lh);

    lctx.globalCompositeOperation = 'destination-out';
    const pxS = w * 0.5 + (this.playerPos.x - this.camPos.x) * PX_PER_METER;
    const pyS = h * 0.5 + (this.playerPos.z - this.camPos.z) * PX_PER_METER;
    const pxL = pxS * scaleX;
    const pyL = pyS * scaleY;

    // Soft ambient radius around the Boy
    const closeR = 155 * scaleX;
    const closeGlow = lctx.createRadialGradient(pxL, pyL, 12, pxL, pyL, closeR);
    closeGlow.addColorStop(0, 'rgba(0,0,0,0.92)');
    closeGlow.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = closeGlow;
    lctx.beginPath();
    lctx.arc(pxL, pyL, closeR, 0, Math.PI * 2);
    lctx.fill();

    // Flashlight beam cone
    if (this.state.flashlightOn && !this.state.isHiding) {
      let beamAlpha = 0.98;
      if (this.state.battery < 18 && !this.settings.reduceFlicker && Math.random() < 0.09) {
        beamAlpha = 0.3;
      }
      const range = 460 * scaleX;
      const spread = 0.48;
      const coneGrad = lctx.createRadialGradient(pxL, pyL, 8, pxL, pyL, range);
      coneGrad.addColorStop(0, `rgba(0,0,0,${beamAlpha})`);
      coneGrad.addColorStop(0.7, `rgba(0,0,0,${beamAlpha * 0.55})`);
      coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = coneGrad;
      lctx.beginPath();
      lctx.moveTo(pxL, pyL);
      lctx.arc(pxL, pyL, range, this.playerAngle - spread, this.playerAngle + spread);
      lctx.closePath();
      lctx.fill();
    }
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.lightCanvas, 0, 0, w, h);

    // Subtle warm tint on flashlight cone
    if (this.state.flashlightOn && !this.state.isHiding) {
      ctx.save();
      const warm = ctx.createRadialGradient(pxS, pyS, 10, pxS, pyS, 360);
      warm.addColorStop(0, 'rgba(255, 240, 205, 0.14)');
      warm.addColorStop(1, 'rgba(255, 240, 205, 0)');
      ctx.fillStyle = warm;
      ctx.beginPath();
      ctx.moveTo(pxS, pyS);
      ctx.arc(pxS, pyS, 360, this.playerAngle - 0.4, this.playerAngle + 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  pushHud(force = false) {
    const nearest = this.state.isHiding
      ? { getPrompt: () => '[E] Exit Wardrobe' }
      : this.findNearestInteractable();
    const creatureDist =
      this.aiState === 'DORMANT'
        ? 99
        : Math.hypot(this.creaturePos.x - this.playerPos.x, this.creaturePos.z - this.playerPos.z);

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
      pointerLocked: true, // 2D mode never prompts for pointer lock
      playerPosition: { x: this.playerPos.x, z: this.playerPos.z },
      routeTarget: getObjectiveRouteTarget(this.state),
      force,
    });
  }

  onKeyDown = (e) => {
    if (e.code === 'Escape') {
      if (!this.ended) this.callbacks.onPauseRequest();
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
        this.jumpVel = 6.4;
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
    }
  };

  onKeyUp = (e) => {
    this.keysDown.delete(e.code);
  };

  onMouseMove = (e) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreen = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    this.mouseMoved = true;
  };

  onResize = () => {
    if (!this.container || this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.canvas.width = w;
    this.canvas.height = h;
    this.lightCanvas.width = Math.max(240, Math.floor(w * 0.5));
    this.lightCanvas.height = Math.max(160, Math.floor(h * 0.5));
    if (!this.mouseMoved) {
      this.mouseScreen = { x: w * 0.5, y: h * 0.22 };
    }
  };

  bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('resize', this.onResize);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('resize', this.onResize);
    gameAudio.stopAmbience();
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }
}
