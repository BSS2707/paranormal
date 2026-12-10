import React, { useEffect, useState } from 'react';
import { Radio, ShieldAlert, X } from 'lucide-react';
import { useHorror } from '../context/HorrorContext.jsx';

const SCAN_STAGES = [
  { pct: 18, text: 'SCANNING LOCATION...' },
  { pct: 46, text: 'ANALYZING ENVIRONMENT...' },
  { pct: 74, text: 'UNKNOWN SIGNAL' },
  { pct: 100, text: 'PARANORMAL ACTIVITY: UNCONFIRMED' },
];

export function ParanormalInvestigationModal() {
  const { investigationTarget, setInvestigationTarget, triggerAlert, setRadioOpen } = useHorror();
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    if (!investigationTarget) return undefined;
    setStageIndex(0);

    const t1 = window.setTimeout(() => setStageIndex(1), 1100);
    const t2 = window.setTimeout(() => {
      setStageIndex(2);
      triggerAlert('UNKNOWN SIGNAL');
    }, 2400);
    const t3 = window.setTimeout(() => setStageIndex(3), 3800);

    const onKey = (e) => {
      if (e.key === 'Escape') setInvestigationTarget(null);
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('keydown', onKey);
    };
  }, [investigationTarget, setInvestigationTarget, triggerAlert]);

  if (!investigationTarget) return null;

  const currentStage = SCAN_STAGES[stageIndex];

  return (
    <div
      className="investigation-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Paranormal Investigation: ${investigationTarget.name}`}
    >
      <div className="investigation-modal">
        <div className="investigation-header">
          <div className="investigation-title-row">
            <Radio size={16} className="investigation-pulse-icon" />
            <span>PARANORMAL INVESTIGATION · FIELD SCANNER</span>
          </div>
          <button
            type="button"
            className="investigation-close"
            onClick={() => setInvestigationTarget(null)}
            aria-label="Close investigation"
          >
            <X size={16} />
          </button>
        </div>

        <div className="investigation-body">
          <div className="investigation-radar" aria-hidden="true">
            <div className="radar-ring ring-1" />
            <div className="radar-ring ring-2" />
            <div className="radar-ring ring-3" />
            <div className="radar-sweep" />
            {stageIndex >= 2 && <span className="radar-blip" />}
          </div>

          <div className="investigation-readout">
            <span className="eyebrow">
              <i /> {investigationTarget.location}
            </span>
            <h3>{investigationTarget.name}</h3>
            <p className="investigation-status-text">{currentStage.text}</p>

            <div className="investigation-progress-track">
              <div
                className="investigation-progress-fill"
                style={{ width: `${currentStage.pct}%` }}
              />
            </div>

            <div className="investigation-metrics">
              <div>
                <span>COORDINATES</span>
                <b>
                  {investigationTarget.coordinates[0].toFixed(2)}° N,{' '}
                  {investigationTarget.coordinates[1].toFixed(2)}° E
                </b>
              </div>
              <div>
                <span>CATEGORY</span>
                <b>{investigationTarget.category}</b>
              </div>
              <div>
                <span>SIGNAL STATUS</span>
                <b>{stageIndex >= 2 ? 'ANOMALOUS ECHO' : 'CALIBRATING'}</b>
              </div>
            </div>

            <div style={{ marginTop: 14, marginBottom: 14 }}>
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setInvestigationTarget(null);
                  setRadioOpen(true);
                }}
              >
                <Radio size={14} /> Open Spirit Radio Scanner
              </button>
            </div>

            <div className="investigation-disclaimer">
              <ShieldAlert size={14} />
              <span>
                Fictional interactive simulation inspired by local folklore. Not a real paranormal
                detection tool.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ParanormalInvestigationModal;
