// Location-specific environmental horror presets for Paranormal India.
// Preserves and extends the original LOCATION_PRESETS architecture.

export const LOCATION_HORROR_PRESETS = {
  'bhangarh-fort': {
    scene: 'bhangarh',
    sound: 'wind',
    weather: 'wind',
    lightingTint: 'rgba(117, 29, 36, 0.08)',
    label: 'FORT RUINS · PALACE SHADOWS',
    layers: ['fog', 'window-silhouette', 'gate-shadow', 'camera-zoom'],
  },
  'dumas-beach': {
    scene: 'dumas',
    sound: 'beach',
    weather: 'mist',
    lightingTint: 'rgba(18, 30, 44, 0.16)',
    label: 'COASTAL MIST · ARABIAN SEA',
    layers: ['waves', 'coastal-fog', 'footsteps', 'distant-silhouette', 'moonlight'],
  },
  'kuldhara-village': {
    scene: 'kuldhara',
    sound: 'wind',
    weather: 'dust',
    lightingTint: 'rgba(60, 44, 24, 0.12)',
    label: 'DESERT RUINS · ABANDONED LANES',
    layers: ['desert-dust', 'door-shadow', 'distant-silhouette', 'camera-drift'],
  },
  'dow-hill': {
    scene: 'dowhill',
    sound: 'forest',
    weather: 'mist',
    lightingTint: 'rgba(20, 32, 26, 0.14)',
    label: 'MISTY FOREST · TIMBER TRAIL',
    layers: ['forest-fog', 'tree-silhouettes', 'beam-sweep', 'path-shadow'],
  },
  'lambi-dehar-mines': {
    scene: 'lambidehar',
    sound: 'underground',
    weather: 'dust',
    lightingTint: 'rgba(12, 14, 18, 0.28)',
    label: 'UNDERGROUND SHAFT · ECHOING DARK',
    layers: ['mine-beam', 'dust-motes', 'light-flicker', 'depth-vignette'],
  },
  'shaniwar-wada': {
    scene: 'shaniwar',
    sound: 'palace',
    weather: 'clear',
    lightingTint: 'rgba(90, 26, 20, 0.12)',
    label: 'PALACE CORRIDORS · FLICKERING TORCHLIGHT',
    layers: ['corridor-shadow', 'light-flicker', 'fog', 'camera-zoom'],
  },
  'agrasen-ki-baoli': {
    scene: 'agrasen',
    sound: 'underground',
    weather: 'mist',
    lightingTint: 'rgba(10, 20, 24, 0.24)',
    label: 'STEPWELL DESCENT · WATER REFLECTION',
    layers: ['water-reflection', 'stair-descent', 'water-shadow', 'dimming-light', 'condensation'],
  },
  'jatinga-village': {
    scene: 'jatinga',
    sound: 'rain',
    weather: 'rain',
    lightingTint: 'rgba(18, 24, 34, 0.18)',
    label: 'MOUNTAIN MIST · NIGHT SKY',
    layers: ['mountain-fog', 'moonlight', 'bird-silhouettes', 'rain-streaks'],
  },
  'ramoji-film-city': {
    scene: 'ramoji',
    sound: 'drone',
    weather: 'clear',
    lightingTint: 'rgba(28, 24, 32, 0.16)',
    label: 'ABANDONED SET · BACKSTAGE STATIC',
    layers: ['film-grain', 'light-flicker', 'corridor-shadow'],
  },
  'fernhill-palace': {
    scene: 'fernhill',
    sound: 'rain',
    weather: 'rain',
    lightingTint: 'rgba(22, 26, 22, 0.16)',
    label: 'COLONIAL CORRIDOR · CURTAIN SHADOWS',
    layers: ['curtain-shadow', 'fog', 'distant-silhouette', 'light-flicker', 'condensation'],
  },
};

export function getLocationHorrorPreset(location) {
  if (location?.id && LOCATION_HORROR_PRESETS[location.id]) {
    return LOCATION_HORROR_PRESETS[location.id];
  }

  const cat = (location?.category || '').toLowerCase();
  if (cat.includes('fort') || cat.includes('ruin') || cat.includes('historical')) {
    return {
      scene: 'bhangarh',
      sound: 'wind',
      weather: 'wind',
      lightingTint: 'rgba(117, 29, 36, 0.08)',
      label: 'HISTORIC RUINS · ATMOSPHERIC MIST',
      layers: ['fog', 'gate-shadow', 'camera-zoom'],
    };
  }
  if (cat.includes('beach') || cat.includes('coast')) {
    return {
      scene: 'dumas',
      sound: 'beach',
      weather: 'mist',
      lightingTint: 'rgba(18, 30, 44, 0.14)',
      label: 'COASTAL HORIZON · NIGHT TIDE',
      layers: ['waves', 'coastal-fog', 'moonlight'],
    };
  }
  if (cat.includes('village')) {
    return {
      scene: 'kuldhara',
      sound: 'wind',
      weather: 'dust',
      lightingTint: 'rgba(60, 44, 24, 0.12)',
      label: 'ABANDONED SETTLEMENT · DUST & SHADOW',
      layers: ['desert-dust', 'door-shadow', 'camera-drift'],
    };
  }
  if (cat.includes('forest')) {
    return {
      scene: 'dowhill',
      sound: 'forest',
      weather: 'mist',
      lightingTint: 'rgba(20, 32, 26, 0.14)',
      label: 'WOODLAND TRAIL · DRIFTING FOG',
      layers: ['forest-fog', 'tree-silhouettes', 'beam-sweep'],
    };
  }
  if (cat.includes('stepwell') || cat.includes('mine')) {
    return {
      scene: 'agrasen',
      sound: 'underground',
      weather: 'mist',
      lightingTint: 'rgba(10, 20, 24, 0.22)',
      label: 'SUBTERRANEAN ECHO · DIMMING LIGHT',
      layers: ['dust-motes', 'light-flicker', 'depth-vignette', 'condensation'],
    };
  }
  return {
    scene: 'fernhill',
    sound: 'drone',
    weather: 'clear',
    lightingTint: 'rgba(16, 16, 16, 0.14)',
    label: 'CINEMATIC FIELD OVERLAY · FOLKLORE ARCHIVE',
    layers: ['fog', 'film-grain', 'distant-silhouette'],
  };
}
