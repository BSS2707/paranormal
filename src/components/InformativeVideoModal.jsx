import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Film, X } from 'lucide-react';
import { useHorror } from '../context/HorrorContext.jsx';

// Verified place-wise Hindi / regional documentary YouTube video IDs (not Top-10 compilations)
const LOCATION_YOUTUBE_IDS = {
  'bhangarh-fort': 'baVgH8YuUuE',
  'kuldhara-village': [
    { id: 'ms03Zeqy7yA', label: 'Kuldhara Documentary' },
    { id: 'TiJKbO6Nbkc', label: 'Reality of Kuldhara Village | Horror Story Explained' },
  ],
  'shaniwar-wada': 'iZx3nBF8q5U',
  'agrasen-ki-baoli': 'DnJkUUv8bc0',
  'dow-hill': 'eYjsdYEkw_g',
  'jatinga-village': 'u-HGL6K9ZPQ',
  'lambi-dehar-mines': '77ZNCkbmed4',
  'dumas-beach': [
    { id: 'KltcfLBiubA', label: 'The Horror story of Dumas Beach..' },
    { id: 'HdrxRZxEhgA', label: 'Dumas Beach Documentary II' },
  ],
  'ramoji-film-city': 'wezzEMtU-J4',
  'fernhill-palace': 'OWYBNS1FEX0',
  'gp-block-meerut': 'Zj1Uitlmj7E',
  'mukesh-mills': 'pr9mabCtE9g',
  'begunkodor-railway-station': 'KOXBSB73Nn0',
  'gata-loops-shrine': 'jT8tNqnmi-s',
  'savoy-hotel-mussoorie': 'lBVseKvriyk',
  'feroz-shah-kotla': 'qCQmqaUE-PU',
};

export function InformativeVideoModal() {
  const { videoTarget, setVideoTarget } = useHorror();
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [videoTarget]);

  useEffect(() => {
    if (!videoTarget) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setVideoTarget(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [videoTarget, setVideoTarget]);

  if (!videoTarget) return null;

  const entry = LOCATION_YOUTUBE_IDS[videoTarget.id] || null;
  const videoList = Array.isArray(entry)
    ? entry
    : entry
    ? [{ id: entry, label: `${videoTarget.name} Documentary` }]
    : [];
  const activeVideo = videoList[selectedIndex] || videoList[0] || null;
  const videoId = activeVideo?.id || null;
  const ytHindiSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${videoTarget.name} ${videoTarget.state} haunted story documentary in Hindi`
  )}`;

  return (
    <div
      className="video-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Hindi documentary player: ${videoTarget.name}`}
    >
      <div className="video-modal-unit">
        <div className="video-modal-header">
          <span className="video-modal-title">
            <Film size={15} />
            <span>HINDI DOCUMENTARY · {videoTarget.name.toUpperCase()}</span>
          </span>
          <button
            type="button"
            className="video-modal-close"
            onClick={() => setVideoTarget(null)}
            aria-label="Close video player"
          >
            <X size={15} /> CLOSE
          </button>
        </div>

        <div className="video-stage">
          {videoId ? (
            <iframe
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
              title={`${videoTarget.name} Hindi Documentary Video`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '28px',
                textAlign: 'center',
                gap: '14px',
                backgroundImage: `linear-gradient(rgba(5,5,5,0.82), rgba(5,5,5,0.92)), url("${videoTarget.image}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '24px', color: '#ffffff' }}>
                {videoTarget.name} — Hindi Documentary
              </h3>
              <p style={{ margin: 0, maxWidth: '460px', color: '#d8d5ce', fontSize: '14px' }}>
                Open place-wise Hindi documentary videos specifically for {videoTarget.name} ({videoTarget.state}) on YouTube.
              </p>
              <a
                href={ytHindiSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="button button-primary"
              >
                Watch {videoTarget.name} Hindi Videos on YouTube <ArrowUpRight size={15} />
              </a>
            </div>
          )}
        </div>

        <div className="video-controls-bar" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: '#91a58c' }}>
            {videoTarget.location} · {videoTarget.state}
          </span>
          {videoList.length > 1 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {videoList.map((vid, idx) => (
                <button
                  key={vid.id}
                  type="button"
                  className={`video-ctrl-btn ${idx === selectedIndex ? 'is-primary' : ''}`}
                  onClick={() => setSelectedIndex(idx)}
                >
                  {vid.label}
                </button>
              ))}
            </div>
          )}
          <a
            href={ytHindiSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="video-ctrl-btn"
          >
            Watch {videoTarget.name} in Hindi on YouTube <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </div>
  );
}

export default InformativeVideoModal;
