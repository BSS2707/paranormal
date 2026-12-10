// Session-aware memory for The Observer, alternate photo/CCTV states, and cooldowns.

const SESSION_KEY = 'paranormal-observer-memory-v1';
const VISIT_KEY = 'paranormal-location-visits-v1';

const DEFAULT_MEMORY = {
  lastAnomalyAt: 0,
  recentEventIds: [],
  totalObserved: 0,
  silhouetteShift: 0,
};

export function readObserverMemory() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { ...DEFAULT_MEMORY };
    return { ...DEFAULT_MEMORY, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_MEMORY };
  }
}

export function recordAnomalyOccurrence(eventId) {
  const mem = readObserverMemory();
  const next = {
    lastAnomalyAt: Date.now(),
    recentEventIds: [eventId, ...mem.recentEventIds].slice(0, 3),
    totalObserved: mem.totalObserved + 1,
    silhouetteShift: (mem.silhouetteShift + 1) % 4,
  };
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function recordPageVisit(path) {
  try {
    const raw = localStorage.getItem(VISIT_KEY);
    const visits = raw ? JSON.parse(raw) : {};
    visits[path] = (visits[path] || 0) + 1;
    localStorage.setItem(VISIT_KEY, JSON.stringify(visits));
    return visits[path];
  } catch {
    return 1;
  }
}

export function getPageVisitCount(path) {
  try {
    const raw = localStorage.getItem(VISIT_KEY);
    if (!raw) return 0;
    const visits = JSON.parse(raw);
    return visits[path] || 0;
  } catch {
    return 0;
  }
}
