import React, { useState } from 'react';
import { Eye, Flame, Search, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { useEvidence } from '../context/EvidenceCollectionContext.jsx';
import { getPageVisitCount } from '../systems/anomalyMemory.js';

const LOCATION_CLUE_MAP = {
  'bhangarh-fort': {
    id: 'ev-bhangarh-inscription',
    note: 'Fictional clue: Geometric lintel marking detected in reconstructed plate.',
    x: '32%',
    y: '58%',
  },
  'kuldhara-village': {
    id: 'ev-kuldhara-threshold',
    note: 'Fictional clue: Elongated threshold shadow in altered reconstruction.',
    x: '68%',
    y: '62%',
  },
  'agrasen-ki-baoli': {
    id: 'ev-agrasen-reflection',
    note: 'Fictional clue: Inverted stepwell reflection anomaly.',
    x: '50%',
    y: '74%',
  },
  'fernhill-palace': {
    id: 'ev-fernhill-curtain',
    note: 'Fictional clue: Cold vertical silhouette behind corridor drapes.',
    x: '72%',
    y: '46%',
  },
};

export function HauntedPhotograph({ src, alt, caption, locationId }) {
  const { collectEvidence, isCollected } = useEvidence();
  const [sliderPos, setSliderPos] = useState(0);
  const [infrared, setInfrared] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [showOverlay, setShowOverlay] = useState(false);

  const clue = LOCATION_CLUE_MAP[locationId] || null;
  const revisitCount = getPageVisitCount(`/destinations/${locationId}`);
  const isRevisit = revisitCount > 1;
  const collected = clue ? isCollected(clue.id) : false;

  const handleInspectClue = () => {
    if (clue) {
      collectEvidence(clue.id);
    }
  };

  return (
    <figure className="haunted-photo-frame">
      <div className="hp-toolbar" role="group" aria-label="Photograph inspection controls">
        <button
          type="button"
          className={`hp-btn ${showOverlay ? 'is-active' : ''}`}
          onClick={() => {
            setShowOverlay((p) => !p);
            if (!showOverlay && sliderPos === 0) setSliderPos(55);
          }}
        >
          <Eye size={13} /> {showOverlay ? 'Hide Reconstruction' : 'Compare Altered'}
        </button>
        <button
          type="button"
          className={`hp-btn ${infrared ? 'is-active' : ''}`}
          onClick={() => setInfrared((p) => !p)}
        >
          <Flame size={13} /> Infrared
        </button>
        <button
          type="button"
          className="hp-btn"
          onClick={() => setZoom((z) => (z >= 2 ? 1 : Number((z + 0.5).toFixed(1))))}
          aria-label="Toggle image zoom"
        >
          {zoom > 1 ? <ZoomOut size={13} /> : <ZoomIn size={13} />} {zoom}x
        </button>
      </div>

      <div className={`hp-viewport ${infrared ? 'is-infrared' : ''}`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="hp-base-img"
          style={{ transform: `scale(${zoom})` }}
        />

        {/* Clearly labelled fictional altered / infrared reconstruction layer */}
        {(showOverlay || infrared) && (
          <div
            className="hp-altered-layer"
            style={{
              clipPath: showOverlay ? `inset(0 0 0 ${100 - sliderPos}%)` : 'inset(0 0 0 0)',
              transform: `scale(${zoom})`,
            }}
            aria-hidden="true"
          >
            <img src={src} alt="" className="hp-altered-img" />
            <div className={`hp-altered-shadow ${isRevisit ? 'is-revisit' : ''}`} />
            <div className="hp-altered-grain" />
          </div>
        )}

        {clue && (
          <button
            type="button"
            className={`hp-clue-hotspot ${collected ? 'is-collected' : ''}`}
            style={{ left: clue.x, top: clue.y }}
            data-flashlight-clue={clue.id}
            onClick={handleInspectClue}
            title={clue.note}
            aria-label={`Inspect fictional clue: ${clue.note}`}
          >
            <Search size={12} />
            <span>{collected ? 'LOGGED' : 'INSPECT'}</span>
          </button>
        )}

        {showOverlay && (
          <div
            className="hp-slider-divider"
            style={{ left: `${100 - sliderPos}%` }}
            aria-hidden="true"
          />
        )}
      </div>

      {showOverlay && (
        <div className="hp-slider-control">
          <span>ORIGINAL</span>
          <input
            type="range"
            min="0"
            max="100"
            value={sliderPos}
            onChange={(e) => setSliderPos(Number(e.target.value))}
            aria-label="Before and after reconstruction slider"
          />
          <span>FICTIONAL VARIANT</span>
        </div>
      )}

      <figcaption className="hp-caption">
        <span>{caption}</span>
        <span className="hp-reconstruction-tag">
          <Sparkles size={11} />{' '}
          {showOverlay || infrared
            ? 'FICTIONAL INTERACTIVE RECONSTRUCTION · ORIGINAL HISTORY UNALTERED'
            : isRevisit
              ? 'ARCHIVE REVISIT LOGGED · SUBTLE VARIANT AVAILABLE'
              : 'ORIGINAL ARCHIVE PLATE'}
        </span>
      </figcaption>
    </figure>
  );
}

export default HauntedPhotograph;
