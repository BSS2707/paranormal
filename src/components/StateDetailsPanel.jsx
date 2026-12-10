import React, { useMemo, useState } from 'react';
import { ArrowLeft, Compass, Search, X } from 'lucide-react';
import { StateLocationCard } from './StateLocationCard.jsx';

export function StateDetailsPanel({
  stateName,
  stateMeta,
  places,
  onClose,
  onFocusPlace,
}) {
  const [panelQuery, setPanelQuery] = useState('');

  // Sort: Featured Top 10 first (by rank), then other documented locations
  const sortedTopPlaces = useMemo(() => {
    const q = panelQuery.trim().toLowerCase();
    const filtered = places.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });

    return [...filtered]
      .sort((a, b) => {
        if (a.isTop10 && !b.isTop10) return -1;
        if (!a.isTop10 && b.isTop10) return 1;
        if (a.isTop10 && b.isTop10) return (a.rank || 99) - (b.rank || 99);
        return a.name.localeCompare(b.name);
      })
      .slice(0, 10);
  }, [places, panelQuery]);

  if (!stateName) return null;

  return (
    <aside
      className="state-details-panel"
      role="region"
      aria-label={`${stateName} Top Haunted Places`}
    >
      <div className="sdp-drag-handle" aria-hidden="true" />

      <div className="sdp-header">
        <button
          type="button"
          className="sdp-back-btn"
          onClick={onClose}
          aria-label="Back to full India map"
        >
          <ArrowLeft size={14} /> Back to India
        </button>
        <button
          type="button"
          className="sdp-close-btn"
          onClick={onClose}
          aria-label="Close state panel"
        >
          <X size={15} />
        </button>
      </div>

      <div className="sdp-title-block">
        <div className="sdp-eyebrow-row">
          <span>STATE SELECTED: {stateName.toUpperCase()}</span>
          {stateMeta?.region && <span>{stateMeta.region.toUpperCase()}</span>}
        </div>
        <h3>
          {stateName.toUpperCase()} — TOP {Math.min(10, Math.max(places.length, 1))} HAUNTED PLACES
        </h3>
        <div className="sdp-count-line">
          <span>DOCUMENTED LOCATIONS: <b>{places.length}</b></span>
          {places.length < 10 && places.length > 0 && (
            <span className="sdp-verified-note">Showing all {places.length} verified archive entries</span>
          )}
        </div>
      </div>

      <div className="sdp-search-wrap">
        <Search size={14} />
        <input
          type="text"
          value={panelQuery}
          onChange={(e) => setPanelQuery(e.target.value)}
          placeholder={`Filter places in ${stateName}...`}
          aria-label={`Search locations in ${stateName}`}
        />
        {panelQuery && (
          <button
            type="button"
            onClick={() => setPanelQuery('')}
            aria-label="Clear state search"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="sdp-cards-scroll">
        {sortedTopPlaces.length > 0 ? (
          sortedTopPlaces.map((place, idx) => (
            <StateLocationCard
              key={place.id}
              place={place}
              rankNumber={idx + 1}
              onFocusMap={onFocusPlace}
            />
          ))
        ) : (
          <div className="sdp-empty">
            <Compass size={26} />
            <h4>No matching entries</h4>
            <p>
              {places.length === 0
                ? `No verified paranormal folklore records are currently archived for ${stateName}.`
                : 'Try clearing your filter query.'}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

export default StateDetailsPanel;
