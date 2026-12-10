import React, { useState } from 'react';
import { FolderLock, FolderOpen, Radio, RotateCcw, ShieldAlert } from 'lucide-react';
import { EVIDENCE_CATEGORIES } from '../data/evidenceDatabase.js';
import { useEvidence } from '../context/EvidenceCollectionContext.jsx';
import { useHorror } from '../context/HorrorContext.jsx';
import { EvidenceCard } from './EvidenceCard.jsx';

export function EvidenceLocker() {
  const {
    allEvidence,
    collectedMap,
    collectedCount,
    totalCount,
    progressPct,
    unlockedCases,
    clearEvidence,
  } = useEvidence();
  const { setRadioOpen, setCctvMode } = useHorror();
  const [category, setCategory] = useState('ALL');

  const filtered =
    category === 'ALL'
      ? allEvidence
      : allEvidence.filter((item) => item.category === category);

  return (
    <section className="evidence-locker content-wrap" aria-label="The Evidence Archive">
      <div className="evidence-locker-header">
        <div>
          <span className="eyebrow">
            <i /> CLASSIFIED INVESTIGATION RECORDS
          </span>
          <h2>
            The Evidence <em>Archive.</em>
          </h2>
          <p className="evidence-lead">
            Discover fictional clues across India using Flashlight Mode 2.0, Spirit Radio frequencies,
            Haunted Photographs, and CCTV Tape Review.
          </p>
        </div>

        <div className="evidence-progress-box">
          <div className="evidence-progress-top">
            <span>ARCHIVE COMPLETION</span>
            <strong>
              {collectedCount} / {totalCount} ({progressPct}%)
            </strong>
          </div>
          <div className="evidence-progress-track">
            <div className="evidence-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="evidence-quick-tools">
            <button type="button" className="button button-outline" onClick={() => setRadioOpen(true)}>
              <Radio size={14} /> Open Spirit Radio
            </button>
            <button type="button" className="button button-outline" onClick={() => setCctvMode(true)}>
              Open CCTV 2.0
            </button>
            {collectedCount > 0 && (
              <button
                type="button"
                className="evidence-reset-btn"
                onClick={clearEvidence}
                title="Reset local evidence archive"
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="evidence-filter-row" role="tablist" aria-label="Evidence categories">
        <button
          type="button"
          role="tab"
          aria-selected={category === 'ALL'}
          className={`dock-pill ${category === 'ALL' ? 'is-active' : ''}`}
          onClick={() => setCategory('ALL')}
        >
          ALL RECORDS ({allEvidence.length})
        </button>
        {EVIDENCE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={category === cat}
            className={`dock-pill ${category === cat ? 'is-active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="evidence-grid">
        {filtered.map((item) => (
          <EvidenceCard key={item.id} item={item} collectedMeta={collectedMap[item.id]} />
        ))}
      </div>

      <div className="case-files-section">
        <span className="eyebrow">
          <i /> CONSOLIDATED DOSSIERS
        </span>
        <h3>
          Unlockable <em>Case Files.</em>
        </h3>
        <div className="case-files-grid">
          {unlockedCases.map((dossier) => (
            <article
              key={dossier.id}
              className={`case-file-card ${dossier.unlocked ? 'is-unlocked' : ''}`}
            >
              <div className="case-file-top">
                <span>{dossier.code}</span>
                {dossier.unlocked ? <FolderOpen size={15} /> : <FolderLock size={15} />}
              </div>
              <h4>{dossier.title}</h4>
              <p>
                {dossier.unlocked
                  ? dossier.summary
                  : `Collect ${dossier.totalCount - dossier.foundCount} more linked record(s) to unseal this dossier.`}
              </p>
              <div className="case-file-progress">
                {dossier.foundCount} / {dossier.totalCount} LINKED RECORDS
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="investigation-disclaimer">
        <ShieldAlert size={14} />
        <span>
          Fictional investigation archive for interactive storytelling. Real historical sites are
          distinct from fictional evidence entries.
        </span>
      </div>
    </section>
  );
}

export default EvidenceLocker;
