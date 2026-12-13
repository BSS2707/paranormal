export const SAVE_STORAGE_KEY = 'pranormal-boy-save-v1';
export const SETTINGS_STORAGE_KEY = 'pranormal-boy-settings-v1';

export const MAX_GUN_AMMO = 6;
export const GUN_AMMO_PER_PICKUP = 2;

export const DEFAULT_SETTINGS = {
  graphicsQuality: 'medium', // 'low' | 'medium' | 'high'
  masterVolume: 0.75,
  ambienceVolume: 0.65,
  sfxVolume: 0.85,
  muted: false,
  mouseSensitivity: 1.0,
  invertY: false,
  cameraMode: 'shoulder', // 'shoulder' | 'wide'
  fov: 66,
  brightness: 1.15,
  reduceFlicker: false,
  showHints: true,
};

export const CHAPTERS = [
  {
    id: 1,
    code: 'CHAPTER I',
    title: 'The Beginning',
    subtitle: 'Explore the mysterious location',
    description:
      'You awaken outside the abandoned Haveli gates with a dying torch. Find a way inside before the night closes in.',
    objective: 'Search the courtyard shrine for the Old Brass Key and unlock the Mansion Front Door.',
    fogDensity: 0.018,
    fogColor: 0x0c101b,
    ambientIntensity: 0.65,
    spawn: { x: 0, y: 0, z: 29.5, yaw: 0 },
  },
  {
    id: 2,
    code: 'CHAPTER II',
    title: 'The Shadow',
    subtitle: 'Discover that something is following you',
    description:
      'A tall silhouette watches from the dark foyer before the main breaker trips. Something knows you are here.',
    objective: 'Restore power at the Foyer Fuse Box (East wall) and hide in a wardrobe if the Shadow approaches.',
    fogDensity: 0.025,
    fogColor: 0x0a0d16,
    ambientIntensity: 0.48,
    spawn: { x: 0, y: 0, z: 11.2, yaw: 0 },
  },
  {
    id: 3,
    code: 'CHAPTER III',
    title: 'The Haunted House',
    subtitle: 'Find keys and solve puzzles',
    description:
      'Search the Dining Hall for the Silver Study Key, uncover the rune sequence, and align the three ritual pillars.',
    objective: 'Unlock the West Study, align the 3 Ritual Pillars (Moon · Eye · Flame), and claim the Master Sanctum Key.',
    fogDensity: 0.024,
    fogColor: 0x0c0b15,
    ambientIntensity: 0.56,
    spawn: { x: -4.5, y: 0, z: 7.0, yaw: Math.PI * 0.5 },
  },
  {
    id: 4,
    code: 'CHAPTER IV',
    title: 'The Chase',
    subtitle: 'Escape the paranormal creature',
    description:
      'The Haveli locks down in crimson dread. The Shadow has broken free—run to the Central Hallway and unlock the Sanctum Door!',
    objective: 'Sprint to the North Central Hallway and unlock the Sanctum Door with the Master Key.',
    fogDensity: 0.022,
    fogColor: 0x1a080d,
    ambientIntensity: 0.58,
    spawn: { x: -15.0, y: 0, z: -8.0, yaw: -Math.PI * 0.5 },
  },
  {
    id: 5,
    code: 'CHAPTER V',
    title: 'The Truth',
    subtitle: 'Discover the mystery behind everything',
    description:
      'Beneath the house lies the Mirror Sanctum. Face the truth of who—or what—has been following you all along.',
    objective: 'Approach the Cursed Mirror Altar (collect 3+ Truth Fragments to purify it, or escape through the North Gate).',
    fogDensity: 0.02,
    fogColor: 0x100b1c,
    ambientIntensity: 0.6,
    spawn: { x: 0, y: 0, z: -20.5, yaw: 0 },
  },
];

export const RUNE_SYMBOLS = ['MOON', 'EYE', 'FLAME', 'SKULL'];
export const TARGET_RUNE_SEQUENCE = ['MOON', 'EYE', 'FLAME'];

export const JOURNAL_NOTES = {
  note_1: {
    id: 'note_1',
    title: 'Torn Warning — Courtyard Shrine',
    chapter: 'Chapter I',
    body: 'Whoever enters the Haveli after dusk does not walk alone. Your footsteps echo one beat too late. Keep your torch low when the air turns cold, and never ignore a closed wooden wardrobe—it is the only blind spot the Shadow respects.',
  },
  note_2: {
    id: 'note_2',
    title: 'Caretaker Log — Entrance Foyer',
    chapter: 'Chapter II',
    body: 'The breaker on the east foyer wall keeps tripping whenever it passes through the hall. I saw a boy standing by the staircase tonight—no older than twelve—but his shadow stretched twenty feet tall across the ceiling.',
  },
  note_3: {
    id: 'note_3',
    title: 'Ritual Cipher — Library Desk',
    chapter: 'Chapter III',
    body: 'The three stone pillars in the Study seal the Descent beneath the house. Speak their order in silence from left to right: First the pale MOON above the roof, second the watching EYE in the dark, third the purifying FLAME that breaks the glass.',
  },
  note_4: {
    id: 'note_4',
    title: 'Unfinished Letter — East Gallery',
    chapter: 'Chapter IV',
    body: 'Aarav never left the Mirror Sanctum in 1998. His younger brother went looking for him decades later, drawn back by the same voice calling his name. If you hold at least three fragments of the truth, do not run—shatter the mirror\'s curse.',
  },
};

export const TRUTH_FRAGMENTS = [
  { id: 'frag_1', name: 'Torn Childhood Photo', x: -20.2, z: 2.2, room: 'Dining Hall' },
  { id: 'frag_2', name: 'Engraved Silver Locket', x: -9.8, z: -3.2, room: 'West Study' },
  { id: 'frag_3', name: 'Caretaker\'s Confession', x: 19.6, z: -13.6, room: 'East Gallery' },
  { id: 'frag_4', name: 'Mirror Shard of Aarav', x: -11.2, z: -38.5, room: 'Mirror Sanctum' },
];

export const ENDINGS = {
  'cycle-broken': {
    id: 'cycle-broken',
    badge: 'TRUE ENDING · ENDING I OF III',
    title: 'The Cycle Broken',
    subtitle: 'You uncovered the truth and freed the trapped spirit.',
    epilogue:
      'Holding the fragments of memory, you step up to the Cursed Mirror Altar and strike its blackened glass. A blinding violet-white pulse shatters the seal. The towering Shadow collapses into the silhouette of your lost brother—no longer twisted by grief—who looks back once in quiet relief before dissolving into dawn mist. As morning light breaks over the courtyard ruins, you walk out of the Haveli alone, finally free.',
  },
  'alone-in-mist': {
    id: 'alone-in-mist',
    badge: 'SURVIVOR ENDING · ENDING II OF III',
    title: 'Alone in the Mist',
    subtitle: 'You escaped alive, leaving the mystery unresolved.',
    epilogue:
      'You force open the rusted North Forest Gate and sprint blindly into the freezing trees without looking back. Your lungs burn as the Haveli disappears behind the fog—yet even miles down the empty road, the whisper of your own name lingers one step behind your heels. You survived the night, but the house is still waiting.',
  },
  'claimed-by-dark': {
    id: 'claimed-by-dark',
    badge: 'DARK ENDING · ENDING III OF III',
    title: 'Claimed by the Dark',
    subtitle: 'The Shadow claimed another vessel inside the glass.',
    epilogue:
      'Your flashlight flickers out as the freezing cold wraps around your chest. Before the mirror, your reflection stops mimicking your breathing—it smiles, steps forward, and pulls you into the obsidian glass. Tomorrow night, another wanderer will see a small boy\'s silhouette watching from the courtyard gate.',
  },
};

// Static AABB wall definitions: { x, z, w, d, h, label, material }
export const WALL_SPECS = [
  // Courtyard outer boundary
  { x: 0, z: 33.5, w: 37, d: 1, h: 3.4, material: 'stone' },
  { x: -18.5, z: 23.5, w: 1, d: 20, h: 3.4, material: 'stone' },
  { x: 18.5, z: 23.5, w: 1, d: 20, h: 3.4, material: 'stone' },

  // Mansion South Exterior Facade (z = 14) with Front Door gap at x: -1.7..1.7
  { x: -12.35, z: 14, w: 21.3, d: 0.9, h: 4.8, material: 'plaster' },
  { x: 12.35, z: 14, w: 21.3, d: 0.9, h: 4.8, material: 'plaster' },

  // Mansion Outer West & East Walls (x = -22.5, x = 22.5, z = -16..14)
  { x: -22.5, z: -1, w: 1, d: 31, h: 4.8, material: 'plaster' },
  { x: 22.5, z: -1, w: 1, d: 31, h: 4.8, material: 'plaster' },

  // Foyer West Wall (x = -8, z = 0..14) with doorway gap z: 5.4..8.6
  { x: -8, z: 2.7, w: 0.7, d: 5.4, h: 4.6, material: 'plaster' },
  { x: -8, z: 11.3, w: 0.7, d: 5.4, h: 4.6, material: 'plaster' },

  // Foyer East Wall (x = 8, z = 0..14) with doorway gap z: 5.4..8.6
  { x: 8, z: 2.7, w: 0.7, d: 5.4, h: 4.6, material: 'plaster' },
  { x: 8, z: 11.3, w: 0.7, d: 5.4, h: 4.6, material: 'plaster' },

  // Foyer North Wall (z = 0, x = -8..8) with doorway gap x: -1.8..1.8
  { x: -4.9, z: 0, w: 6.2, d: 0.7, h: 4.6, material: 'plaster' },
  { x: 4.9, z: 0, w: 6.2, d: 0.7, h: 4.6, material: 'plaster' },

  // Central Hallway West Wall (x = -8, z = -16..0) - solid separation from Study so Silver Key is required!
  { x: -8, z: -8, w: 0.7, d: 16, h: 4.6, material: 'plaster' },

  // Central Hallway East Wall (x = 8, z = -16..0) with doorway gap z: -9.6..-6.4
  { x: 8, z: -3.2, w: 0.7, d: 6.4, h: 4.6, material: 'plaster' },
  { x: 8, z: -12.8, w: 0.7, d: 6.4, h: 4.6, material: 'plaster' },

  // West Wing Partition (z = 0, x = -22..-8) with Study Door gap x: -16.6..-13.4
  { x: -19.3, z: 0, w: 5.4, d: 0.7, h: 4.6, material: 'plaster' },
  { x: -10.7, z: 0, w: 5.4, d: 0.7, h: 4.6, material: 'plaster' },

  // East Wing Partition (z = 0, x = 8..22) with doorway gap x: 13.4..16.6
  { x: 10.7, z: 0, w: 5.4, d: 0.7, h: 4.6, material: 'plaster' },
  { x: 19.3, z: 0, w: 5.4, d: 0.7, h: 4.6, material: 'plaster' },

  // Mansion North Exterior Wall (z = -16, x = -22.5..22.5) with Sanctum Door gap x: -1.8..1.8
  { x: -12.15, z: -16, w: 20.7, d: 0.9, h: 4.8, material: 'plaster' },
  { x: 12.15, z: -16, w: 20.7, d: 0.9, h: 4.8, material: 'plaster' },

  // Descent Corridor Walls (x = -3.2 and +3.2, z = -24..-16)
  { x: -3.2, z: -20, w: 0.8, d: 8.2, h: 4.6, material: 'stone' },
  { x: 3.2, z: -20, w: 0.8, d: 8.2, h: 4.6, material: 'stone' },

  // Sanctum South Wall (z = -24, x = -14..14) with corridor gap x: -3.2..3.2
  { x: -8.6, z: -24, w: 10.8, d: 0.9, h: 5.0, material: 'stone' },
  { x: 8.6, z: -24, w: 10.8, d: 0.9, h: 5.0, material: 'stone' },

  // Sanctum West & East Walls (x = -14, x = 14, z = -42..-24)
  { x: -14.2, z: -33, w: 1, d: 18.8, h: 5.0, material: 'stone' },
  { x: 14.2, z: -33, w: 1, d: 18.8, h: 5.0, material: 'stone' },

  // Sanctum North Wall (z = -42, x = -14..14) with Forest Exit Gate gap x: -2.0..2.0
  { x: -8.1, z: -42, w: 12.2, d: 1, h: 5.0, material: 'stone' },
  { x: 8.1, z: -42, w: 12.2, d: 1, h: 5.0, material: 'stone' },
];

export const WARDROBE_SPOTS = [
  { id: 'wardrobe_foyer', x: -6.9, z: 2.2, rotY: Math.PI * 0.5, room: 'Entrance Foyer' },
  { id: 'wardrobe_dining', x: -21.0, z: 7.0, rotY: Math.PI * 0.5, room: 'Dining Hall' },
  { id: 'wardrobe_east_south', x: 21.0, z: 10.2, rotY: -Math.PI * 0.5, room: 'Servant Quarters' },
  { id: 'wardrobe_east_north', x: 21.0, z: -11.8, rotY: -Math.PI * 0.5, room: 'East Gallery' },
];

export const DOOR_SPECS = [
  {
    id: 'front_door',
    label: 'Mansion Front Door',
    x: 0,
    z: 14,
    width: 3.3,
    rotY: 0,
    requiredKey: 'brass_key',
    requiredKeyLabel: 'Old Brass Key',
    unlockChapter: 2,
  },
  {
    id: 'study_door',
    label: 'West Study Door',
    x: -15,
    z: 0,
    width: 3.1,
    rotY: 0,
    requiredKey: 'silver_key',
    requiredKeyLabel: 'Silver Study Key',
  },
  {
    id: 'sanctum_door',
    label: 'Sanctum Descent Door',
    x: 0,
    z: -16,
    width: 3.4,
    rotY: 0,
    requiredKey: 'master_key',
    requiredKeyLabel: 'Master Sanctum Key',
    unlockChapter: 5,
  },
];

// Waypoint graph for smart creature pathfinding inside the compound
export const AI_WAYPOINTS = [
  { id: 'foyer_center', x: 0, z: 7, neighbors: ['foyer_west', 'foyer_east', 'hall_center'] },
  { id: 'foyer_west', x: -5.5, z: 7, neighbors: ['foyer_center', 'dining_east'] },
  { id: 'foyer_east', x: 5.5, z: 7, neighbors: ['foyer_center', 'east_south'] },
  { id: 'hall_center', x: 0, z: -8, neighbors: ['foyer_center', 'hall_east', 'sanctum_entry'] },
  { id: 'hall_east', x: 6.0, z: -8, neighbors: ['hall_center', 'east_north'] },
  { id: 'dining_east', x: -10.5, z: 7, neighbors: ['foyer_west', 'dining_north', 'dining_west'] },
  { id: 'dining_west', x: -18.5, z: 7, neighbors: ['dining_east', 'dining_north'] },
  { id: 'dining_north', x: -15.0, z: 1.8, neighbors: ['dining_east', 'dining_west', 'study_entry'] },
  { id: 'study_entry', x: -15.0, z: -2.2, neighbors: ['dining_north', 'study_center'] },
  { id: 'study_center', x: -15.0, z: -8.5, neighbors: ['study_entry'] },
  { id: 'east_south', x: 15.0, z: 7, neighbors: ['foyer_east', 'east_pass'] },
  { id: 'east_pass', x: 15.0, z: 0, neighbors: ['east_south', 'east_north'] },
  { id: 'east_north', x: 15.0, z: -8, neighbors: ['east_pass', 'hall_east'] },
  { id: 'sanctum_entry', x: 0, z: -18.5, neighbors: ['hall_center', 'sanctum_center'] },
  { id: 'sanctum_center', x: 0, z: -28.0, neighbors: ['sanctum_entry'] },
];

export function getObjectiveRouteTarget(state) {
  if (state.chapter === 1) {
    return state.keys.includes('brass_key')
      ? { x: 0, z: 14, label: 'Mansion Front Door' }
      : { x: 8.5, z: 23.6, label: 'Old Brass Key' };
  }
  if (state.chapter === 2) {
    return state.fuseRestored
      ? { x: -14.3, z: 5.4, label: 'Silver Study Key' }
      : { x: 7.5, z: 2.5, label: 'Foyer Fuse Box' };
  }
  if (state.chapter === 3) {
    if (!state.keys.includes('silver_key')) {
      return { x: -14.3, z: 5.4, label: 'Silver Study Key' };
    }
    if (!state.puzzleSolved) {
      const pillarX = [-18.5, -15, -11.5];
      const pillarIndex = (state.pillarSymbols || []).findIndex(
        (symbolIndex, index) => symbolIndex !== [0, 1, 2][index]
      );
      const index = pillarIndex < 0 ? 0 : pillarIndex;
      return { x: pillarX[index], z: -12.5, label: `Ritual Pillar ${index + 1}` };
    }
    return { x: -15, z: -14.6, label: 'Master Sanctum Key' };
  }
  if (state.chapter === 4) {
    return { x: 0, z: -16, label: 'Sanctum Descent Door' };
  }
  if ((state.fragments || []).length >= 3) {
    return { x: 0, z: -33.2, label: 'Cursed Mirror Altar' };
  }
  const nextFragment = TRUTH_FRAGMENTS.find((fragment) => !(state.fragments || []).includes(fragment.id));
  return nextFragment
    ? { x: nextFragment.x, z: nextFragment.z, label: nextFragment.name }
    : { x: 0, z: -40.5, label: 'North Escape Gate' };
}

export function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveGameProgress(data) {
  try {
    localStorage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({
        ...data,
        savedAt: new Date().toISOString(),
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function clearSavedProgress() {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function loadGameSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveGameSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
