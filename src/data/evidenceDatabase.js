// Fictional investigation evidence records for Paranormal India.
// All records are explicitly framed as fictional interactive archive entries.

export const EVIDENCE_CATEGORIES = [
  'VISUAL EVIDENCE',
  'AUDIO EVIDENCE',
  'SURVEILLANCE EVIDENCE',
];

export const EVIDENCE_DATABASE = [
  {
    id: 'ev-bhangarh-inscription',
    caseRef: 'CASE-RJ-001',
    locationId: 'bhangarh-fort',
    locationName: 'Bhangarh Fort',
    category: 'VISUAL EVIDENCE',
    title: 'Wall Carving Near Johari Bazaar',
    discoveryHint: 'Inspect the Bhangarh Fort photograph with Flashlight Focus or Infrared.',
    description:
      'Faint geometric markings revealed under angled torchlight along the western stone lintel. Archival notes classify this as a fictional interactive clue.',
    status: 'ARCHIVED · UNVERIFIED',
    frequencyMhz: null,
  },
  {
    id: 'ev-kuldhara-threshold',
    caseRef: 'CASE-RJ-003',
    locationId: 'kuldhara-village',
    locationName: 'Kuldhara Village',
    category: 'VISUAL EVIDENCE',
    title: 'Altered Threshold Shadow',
    discoveryHint: 'Examine the Kuldhara Village haunted photograph slider or revisit the site.',
    description:
      'An elongated shadow angle inconsistent with the midday sun position in the reconstructed archive plate.',
    status: 'ANOMALOUS PLATE',
    frequencyMhz: null,
  },
  {
    id: 'ev-agrasen-reflection',
    caseRef: 'CASE-DL-007',
    locationId: 'agrasen-ki-baoli',
    locationName: 'Agrasen Ki Baoli',
    category: 'VISUAL EVIDENCE',
    title: 'Lower Stepwell Water Inversion',
    discoveryHint: 'Use Flashlight Mode on the Agrasen Ki Baoli archive view.',
    description:
      'Subsurface ripple distortion captured in the lowest tier reflection study.',
    status: 'ARCHIVED · UNVERIFIED',
    frequencyMhz: null,
  },
  {
    id: 'ev-fernhill-curtain',
    caseRef: 'CASE-TN-010',
    locationId: 'fernhill-palace',
    locationName: 'Fernhill Palace',
    category: 'VISUAL EVIDENCE',
    title: 'Upper Corridor Drapery Shift',
    discoveryHint: 'Inspect the Fernhill Palace photograph in Infrared mode.',
    description:
      'Thermal-contrast reconstruction shows a cold vertical silhouette behind the closed corridor drapes.',
    status: 'THERMAL VARIANT',
    frequencyMhz: null,
  },
  {
    id: 'ev-dumas-evp-894',
    caseRef: 'CASE-GJ-002',
    locationId: 'dumas-beach',
    locationName: 'Dumas Beach',
    category: 'AUDIO EVIDENCE',
    title: '89.4 MHz Coastal Whisper',
    discoveryHint: 'Tune the Spirit Radio scanner to 89.4 MHz.',
    description:
      'Low-amplitude rhythmic static carrying a synthetic voice fragment over Arabian Sea surf noise.',
    status: 'EVP TRANSMISSION',
    frequencyMhz: 89.4,
  },
  {
    id: 'ev-lambidehar-evp-942',
    caseRef: 'CASE-UK-005',
    locationId: 'lambi-dehar-mines',
    locationName: 'Lambi Dehar Mines',
    category: 'AUDIO EVIDENCE',
    title: '94.2 MHz Shaft Resonance',
    discoveryHint: 'Tune the Spirit Radio scanner to 94.2 MHz.',
    description:
      'Metallic percussive echoes followed by a brief breathing cadence inside Band-II static.',
    status: 'EVP TRANSMISSION',
    frequencyMhz: 94.2,
  },
  {
    id: 'ev-shaniwar-evp-987',
    caseRef: 'CASE-MH-006',
    locationId: 'shaniwar-wada',
    locationName: 'Shaniwar Wada',
    category: 'AUDIO EVIDENCE',
    title: '98.7 MHz Courtyard Echo',
    discoveryHint: 'Tune the Spirit Radio scanner to 98.7 MHz.',
    description:
      'Fictional shortwave capture simulating distant courtyard footsteps and muffled calls.',
    status: 'EVP TRANSMISSION',
    frequencyMhz: 98.7,
  },
  {
    id: 'ev-dowhill-evp-1035',
    caseRef: 'CASE-WB-004',
    locationId: 'dow-hill',
    locationName: 'Dow Hill',
    category: 'AUDIO EVIDENCE',
    title: '103.5 MHz Timberline Carrier',
    discoveryHint: 'Tune the Spirit Radio scanner to 103.5 MHz.',
    description:
      'High-altitude mist interference masking a brief modulated tone and pine-wind sweep.',
    status: 'EVP TRANSMISSION',
    frequencyMhz: 103.5,
  },
  {
    id: 'ev-cctv-cam01-perimeter',
    caseRef: 'CASE-SURV-01',
    locationId: 'bhangarh-fort',
    locationName: 'Bhangarh Fort',
    category: 'SURVEILLANCE EVIDENCE',
    title: 'CAM-01 Gatehouse Frame Tear',
    discoveryHint: 'Review CAM-01 in CCTV Tape Review 2.0 and scrub to the anomaly marker.',
    description:
      'Brief vertical tracking error coinciding with an unlogged silhouette near the outer bastion.',
    status: 'SURVEILLANCE LOG',
    frequencyMhz: null,
  },
  {
    id: 'ev-cctv-cam02-corridor',
    caseRef: 'CASE-SURV-02',
    locationId: 'shaniwar-wada',
    locationName: 'Shaniwar Wada',
    category: 'SURVEILLANCE EVIDENCE',
    title: 'CAM-02 Thermal Cold Spot',
    discoveryHint: 'Switch to CAM-02 in CCTV Tape Review 2.0.',
    description:
      'Localized thermal drop recorded along the inner colonnade during simulated night-watch.',
    status: 'SURVEILLANCE LOG',
    frequencyMhz: null,
  },
  {
    id: 'ev-cctv-cam03-ruins',
    caseRef: 'CASE-SURV-03',
    locationId: 'kuldhara-village',
    locationName: 'Kuldhara Village',
    category: 'SURVEILLANCE EVIDENCE',
    title: 'CAM-03 Eastern Ruins Movement',
    discoveryHint: 'Watch CAM-03 playback past the 60% timeline mark.',
    description:
      'Subtle lateral motion detected across the empty lane during simulated dust storm.',
    status: 'SURVEILLANCE LOG',
    frequencyMhz: null,
  },
  {
    id: 'ev-cctv-cam04-courtyard',
    caseRef: 'CASE-SURV-04',
    locationId: 'ramoji-film-city',
    locationName: 'Ramoji Film City',
    category: 'SURVEILLANCE EVIDENCE',
    title: 'CAM-04 Backstage Stagehand Log',
    discoveryHint: 'Inspect CAM-04 in CCTV Tape Review 2.0.',
    description:
      'Unscheduled lighting flicker and brief figure reflection in the darkened studio corridor.',
    status: 'SURVEILLANCE LOG',
    frequencyMhz: null,
  },
];

export const CASE_FILES = [
  {
    id: 'case-rajasthan-echoes',
    code: 'DOSSIER-01',
    title: 'Rajasthan Desert Ruins Dossier',
    requiredIds: ['ev-bhangarh-inscription', 'ev-kuldhara-threshold', 'ev-cctv-cam01-perimeter'],
    summary:
      'Fictional consolidated archive linking Bhangarh Fort and Kuldhara Village visual plates with CAM-01 perimeter surveillance logs.',
  },
  {
    id: 'case-evp-transmissions',
    code: 'DOSSIER-02',
    title: 'Shortwave EVP Band Analysis',
    requiredIds: ['ev-dumas-evp-894', 'ev-lambidehar-evp-942', 'ev-shaniwar-evp-987'],
    summary:
      'Compiled fictional radio carrier anomalies logged across coastal, subterranean, and historic palace frequencies.',
  },
  {
    id: 'case-nightwatch-tapes',
    code: 'DOSSIER-03',
    title: 'Night-Watch Surveillance Reels',
    requiredIds: ['ev-cctv-cam01-perimeter', 'ev-cctv-cam02-corridor', 'ev-cctv-cam03-ruins', 'ev-cctv-cam04-courtyard'],
    summary:
      'Complete four-camera simulated surveillance review across high-interest archive sites.',
  },
];
