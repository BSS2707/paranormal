import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useHorror } from '../context/HorrorContext.jsx';
import { selectEligibleAnomaly } from '../systems/anomalyEvents.js';
import { readObserverMemory, recordAnomalyOccurrence, recordPageVisit } from '../systems/anomalyMemory.js';

const COOLDOWN_MS = {
  Normal: 95000,
  Haunted: 55000,
  Extreme: 34000,
};

export function useAnomalyDirector() {
  const { pathname } = useLocation();
  const { horrorMode, intensity, anomaliesEnabled, reducedMotionOverride } = useHorror();
  const [activeAnomaly, setActiveAnomaly] = useState(null);
  const [visitCount, setVisitCount] = useState(1);

  // Track page visits so locations/photos/Observer can subtly shift on revisits
  useEffect(() => {
    const count = recordPageVisit(pathname);
    setVisitCount(count);
  }, [pathname]);

  useEffect(() => {
    if (!anomaliesEnabled || reducedMotionOverride) {
      setActiveAnomaly(null);
      return undefined;
    }

    // Even outside Horror Mode, very rare subtle anomalies can occur on revisits
    const baseChance = horrorMode
      ? intensity === 'Extreme'
        ? 0.62
        : intensity === 'Haunted'
          ? 0.42
          : 0.22
      : 0.12;

    const cooldown = COOLDOWN_MS[intensity] || COOLDOWN_MS.Normal;

    const checkAndTrigger = () => {
      if (document.hidden) return;
      const mem = readObserverMemory();
      if (Date.now() - mem.lastAnomalyAt < cooldown) return;
      if (Math.random() > baseChance) return;

      const selected = selectEligibleAnomaly(pathname, horrorMode ? intensity : 'Normal', mem.recentEventIds);
      if (!selected) return;

      const updatedMem = recordAnomalyOccurrence(selected.id);
      setActiveAnomaly({
        ...selected,
        shiftIndex: updatedMem.silhouetteShift,
        visitCount,
      });

      window.setTimeout(() => {
        setActiveAnomaly((curr) => (curr?.id === selected.id ? null : curr));
      }, selected.durationMs);
    };

    // Wait quietly before first check so the visitor is settled
    const initialDelay = horrorMode ? 9000 : 18000;
    const initialTimer = window.setTimeout(checkAndTrigger, initialDelay);
    const intervalTimer = window.setInterval(checkAndTrigger, 22000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalTimer);
    };
  }, [pathname, horrorMode, intensity, anomaliesEnabled, reducedMotionOverride, visitCount]);

  return { activeAnomaly, visitCount };
}
