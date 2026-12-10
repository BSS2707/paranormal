// Catalog of rare, subtle "The Observer" anomalies.
// Never uses jump-scares or navigation-blocking popups.

export const ANOMALY_EVENTS = [
  {
    id: 'obs-bg-silhouette-left',
    type: 'silhouette',
    position: 'left',
    minIntensity: 'Normal',
    probability: 0.24,
    durationMs: 6500,
    routes: ['/', '/destinations', '/stories'],
    caption: 'ARCHIVAL DISTORTION · EDGE FRAME',
  },
  {
    id: 'obs-bg-silhouette-right',
    type: 'silhouette',
    position: 'right',
    minIntensity: 'Normal',
    probability: 0.22,
    durationMs: 5800,
    routes: ['/', '/destinations', '/india-map'],
    caption: 'PERIPHERAL SHADOW · UNEXPLAINED',
  },
  {
    id: 'obs-ruin-watcher',
    type: 'watcher',
    position: 'far-right',
    minIntensity: 'Haunted',
    probability: 0.26,
    durationMs: 7200,
    routes: ['/destinations/'],
    caption: 'DISTANT FIGURE · ARCHIVAL LOG',
  },
  {
    id: 'obs-signal-drift',
    type: 'signal',
    position: 'full',
    minIntensity: 'Haunted',
    probability: 0.2,
    durationMs: 2600,
    routes: ['*'],
    caption: 'SIGNAL INTERRUPTION · FRAME DRIFT',
  },
  {
    id: 'obs-mirror-reflection',
    type: 'reflection',
    position: 'bottom-left',
    minIntensity: 'Extreme',
    probability: 0.28,
    durationMs: 6800,
    routes: ['/destinations/', '/stories/'],
    caption: 'DELAYED REFLECTION · UNVERIFIED',
  },
];

const INTENSITY_RANK = { Normal: 1, Haunted: 2, Extreme: 3 };

export function selectEligibleAnomaly(pathname, intensity, recentIds = []) {
  const rank = INTENSITY_RANK[intensity] || 1;

  const eligible = ANOMALY_EVENTS.filter((ev) => {
    if (rank < (INTENSITY_RANK[ev.minIntensity] || 1)) return false;
    if (recentIds.includes(ev.id)) return false;
    const routeMatch =
      ev.routes.includes('*') ||
      ev.routes.some((r) => (r.endsWith('/') ? pathname.startsWith(r) : pathname === r));
    return routeMatch;
  });

  if (!eligible.length) return null;

  const totalWeight = eligible.reduce((sum, ev) => sum + ev.probability, 0);
  let roll = Math.random() * totalWeight;
  for (const ev of eligible) {
    roll -= ev.probability;
    if (roll <= 0) return ev;
  }
  return eligible[0];
}
