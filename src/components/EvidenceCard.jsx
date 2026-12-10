import React from 'react';
import { Camera, Eye, Lock, Radio, CheckCircle2, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

const CATEGORY_ICON = {
  'VISUAL EVIDENCE': Eye,
  'AUDIO EVIDENCE': Radio,
  'SURVEILLANCE EVIDENCE': Camera,
};

export function EvidenceCard({ item, collectedMeta }) {
  const Icon = CATEGORY_ICON[item.category] || Eye;
  const isUnlocked = Boolean(collectedMeta);

  return (
    <article className={`evidence-card ${isUnlocked ? 'is-unlocked' : 'is-locked'}`}>
      <div className="evidence-card-top">
        <span className="evidence-case-ref">{item.caseRef}</span>
        <span className="evidence-cat-badge">
          <Icon size={12} />
          <span>{item.category}</span>
        </span>
      </div>

      <h3>{isUnlocked ? item.title : 'CLASSIFIED RECORD'}</h3>

      <p className="evidence-desc">
        {isUnlocked ? item.description : `HINT: ${item.discoveryHint}`}
      </p>

      <div className="evidence-card-meta">
        <Link to={`/destinations/${item.locationId}`} className="evidence-loc-link">
          <MapPin size={12} />
          <span>{item.locationName}</span>
        </Link>
        <span className={`evidence-status ${isUnlocked ? 'is-ok' : ''}`}>
          {isUnlocked ? (
            <>
              <CheckCircle2 size={12} /> {item.status}
            </>
          ) : (
            <>
              <Lock size={12} /> SEALED
            </>
          )}
        </span>
      </div>

      {isUnlocked && collectedMeta?.discoveredAt && (
        <div className="evidence-timestamp">
          LOGGED: {new Date(collectedMeta.discoveredAt).toLocaleString('en-IN')}
        </div>
      )}
    </article>
  );
}

export default EvidenceCard;
