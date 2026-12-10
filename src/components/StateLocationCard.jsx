import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Crosshair, MapPin } from 'lucide-react';
import { getEnrichedLocationDetails } from '../data/locationDetailsEnricher.js';

export function StateLocationCard({ place, rankNumber, onFocusMap }) {
  const rankLabel = String(rankNumber).padStart(2, '0');
  const enriched = getEnrichedLocationDetails(place);

  return (
    <article className={`state-loc-card ${place.isTop10 ? 'is-featured' : ''}`}>
      <div className="slc-media">
        <img
          src={place.image}
          alt={place.imageAlt || place.name}
          loading="lazy"
          decoding="async"
        />
        <div className="slc-media-shade" />
        <span className="slc-rank">{rankLabel}.</span>
        <span className={`slc-category ${place.isTop10 ? 'is-top10' : ''}`}>
          {place.isTop10 ? `FEATURED · #${place.rank}` : place.category}
        </span>
      </div>

      <div className="slc-body">
        <div className="slc-meta-row">
          <span className="slc-district">
            <MapPin size={11} /> {place.location}
          </span>
          <span className="slc-state-tag">{place.state}</span>
        </div>

        <h4>{place.name}</h4>

        <p className="slc-desc">
          <strong style={{ color: '#91a58c', fontWeight: 500 }}>Known for: </strong>
          {enriched?.whatPeopleKnow}
        </p>

        <p className="slc-desc">
          <strong style={{ color: '#d8d5ce', fontWeight: 500 }}>Folklore: </strong>
          {place.folklore || place.description}
        </p>

        <div className="slc-actions">
          {onFocusMap && (
            <button
              type="button"
              className="slc-focus-btn"
              onClick={() => onFocusMap(place)}
              title={`Center map on ${place.name}`}
            >
              <Crosshair size={13} /> Locate
            </button>
          )}
          <Link to={`/destinations/${place.id}`} className="slc-detail-link">
            <span>View Full Details</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default StateLocationCard;
