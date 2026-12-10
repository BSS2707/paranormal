import React from 'react';
import { useAnomalyDirector } from '../hooks/useAnomalyDirector.js';

export function AnomalyDirector() {
  const { activeAnomaly } = useAnomalyDirector();

  if (!activeAnomaly) return null;

  return (
    <div
      className={`observer-anomaly-layer type-${activeAnomaly.type} pos-${activeAnomaly.position} shift-${activeAnomaly.shiftIndex || 0}`}
      aria-hidden="true"
    >
      {activeAnomaly.type === 'signal' ? (
        <div className="observer-signal-tear" />
      ) : (
        <div className="observer-silhouette-figure">
          <svg viewBox="0 0 120 280" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="60" cy="34" rx="14" ry="18" fill="currentColor" />
            <path
              d="M36 74C36 58 46 52 60 52C74 52 84 58 84 74L92 162L78 164L74 268H46L42 164L28 162L36 74Z"
              fill="currentColor"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

export default AnomalyDirector;
