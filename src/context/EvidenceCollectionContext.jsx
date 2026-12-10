import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CASE_FILES, EVIDENCE_DATABASE } from '../data/evidenceDatabase.js';
import { useHorror } from './HorrorContext.jsx';

const EvidenceCollectionContext = createContext(null);
const STORAGE_KEY = 'paranormal-india-evidence-v1';

export function EvidenceCollectionProvider({ children }) {
  const { triggerAlert } = useHorror();
  const [collectedMap, setCollectedMap] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(collectedMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [collectedMap]);

  const collectEvidence = useCallback(
    (evidenceId) => {
      const item = EVIDENCE_DATABASE.find((e) => e.id === evidenceId);
      if (!item) return false;

      let newlyCollected = false;
      setCollectedMap((prev) => {
        if (prev[evidenceId]) return prev;
        newlyCollected = true;
        return {
          ...prev,
          [evidenceId]: {
            discoveredAt: new Date().toISOString(),
          },
        };
      });

      if (newlyCollected) {
        triggerAlert(`EVIDENCE LOGGED: ${item.caseRef}`);
      }
      return newlyCollected;
    },
    [triggerAlert]
  );

  // Automatically collect visual clues when Flashlight 2.0 illuminates [data-flashlight-clue]
  useEffect(() => {
    const onClueIlluminated = (e) => {
      const clueId = e.detail?.clueId;
      if (clueId) {
        collectEvidence(clueId);
      }
    };
    window.addEventListener('paranormal:clue-illuminated', onClueIlluminated);
    return () => window.removeEventListener('paranormal:clue-illuminated', onClueIlluminated);
  }, [collectEvidence]);

  const clearEvidence = useCallback(() => {
    setCollectedMap({});
  }, []);

  const collectedIds = useMemo(() => Object.keys(collectedMap), [collectedMap]);

  const unlockedCases = useMemo(() => {
    return CASE_FILES.map((c) => {
      const foundCount = c.requiredIds.filter((id) => Boolean(collectedMap[id])).length;
      return {
        ...c,
        foundCount,
        totalCount: c.requiredIds.length,
        unlocked: foundCount === c.requiredIds.length,
      };
    });
  }, [collectedMap]);

  const value = {
    allEvidence: EVIDENCE_DATABASE,
    collectedMap,
    collectedIds,
    collectedCount: collectedIds.length,
    totalCount: EVIDENCE_DATABASE.length,
    progressPct: Math.round((collectedIds.length / EVIDENCE_DATABASE.length) * 100),
    unlockedCases,
    collectEvidence,
    clearEvidence,
    isCollected: (id) => Boolean(collectedMap[id]),
  };

  return (
    <EvidenceCollectionContext.Provider value={value}>
      {children}
    </EvidenceCollectionContext.Provider>
  );
}

export function useEvidence() {
  const ctx = useContext(EvidenceCollectionContext);
  if (!ctx) {
    throw new Error('useEvidence must be used within an EvidenceCollectionProvider');
  }
  return ctx;
}
