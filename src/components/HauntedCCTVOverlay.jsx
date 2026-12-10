import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { useHorror } from '../context/HorrorContext.jsx';
import { useEvidence } from '../context/EvidenceCollectionContext.jsx';
import { CCTVPlayback } from './CCTVPlayback.jsx';

const CAMERAS = [
  {
    id: 'CAM-01',
    label: 'MAIN PERIMETER · BHANGARH',
    filter: 'cam-night',
    evidenceId: 'ev-cctv-cam01-perimeter',
    anomalyAt: 14,
    anomalyLabel: 'Gatehouse frame tear',
  },
  {
    id: 'CAM-02',
    label: 'INNER CORRIDOR · SHANIWAR',
    filter: 'cam-thermal',
    evidenceId: 'ev-cctv-cam02-corridor',
    anomalyAt: 22,
    anomalyLabel: 'Thermal cold spot',
  },
  {
    id: 'CAM-03',
    label: 'EASTERN RUINS · KULDHARA',
    filter: 'cam-static',
    evidenceId: 'ev-cctv-cam03-ruins',
    anomalyAt: 28,
    anomalyLabel: 'Lateral shadow movement',
  },
  {
    id: 'CAM-04',
    label: 'STUDIO COURTYARD · RAMOJI',
    filter: 'cam-night',
    evidenceId: 'ev-cctv-cam04-courtyard',
    anomalyAt: 34,
    anomalyLabel: 'Backstage reflection',
  },
];

const TAPE_DURATION = 45;
const PLAYBACK_RATES = [1, 0.5, 0.25];

export function HauntedCCTVOverlay() {
  const { cctvMode, setCctvMode } = useHorror();
  const { collectEvidence, isCollected } = useEvidence();
  const [activeCam, setActiveCam] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(6);
  const [rateIndex, setRateIndex] = useState(0);
  const [viewCount, setViewCount] = useState(0);
  const [pan360Mode, setPan360Mode] = useState(false);
  const [panAngle, setPanAngle] = useState(0);
  const [tiltAngle, setTiltAngle] = useState(0);
  const [autoSweep, setAutoSweep] = useState(true);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, startPan: 0, startTilt: 0 });
  const [timestamp, setTimestamp] = useState(() => new Date().toLocaleTimeString('en-GB'));

  useEffect(() => {
    if (cctvMode) {
      setViewCount((c) => c + 1);
    }
  }, [cctvMode]);

  useEffect(() => {
    if (!cctvMode) return undefined;
    const timer = window.setInterval(() => {
      setTimestamp(new Date().toLocaleTimeString('en-GB'));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cctvMode]);

  // Auto-pan 360 degree sweep when 360 mode is enabled and user is not dragging
  useEffect(() => {
    if (!cctvMode || !pan360Mode || !autoSweep) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      setPanAngle((a) => (a + 0.8) % 360);
    }, 50);
    return () => window.clearInterval(timer);
  }, [cctvMode, pan360Mode, autoSweep]);

  const startDrag = (clientX, clientY) => {
    if (!pan360Mode) return;
    setAutoSweep(false);
    dragRef.current = {
      active: true,
      startX: clientX,
      startY: clientY,
      startPan: panAngle,
      startTilt: tiltAngle,
    };
  };

  const moveDrag = (clientX, clientY) => {
    if (!pan360Mode || !dragRef.current.active) return;
    const dx = clientX - dragRef.current.startX;
    const dy = clientY - dragRef.current.startY;
    setPanAngle((dragRef.current.startPan - dx * 0.35 + 360) % 360);
    setTiltAngle(Math.max(-18, Math.min(18, dragRef.current.startTilt + dy * 0.12)));
  };

  const endDrag = () => {
    dragRef.current.active = false;
  };

  // Tape playback advancement
  useEffect(() => {
    if (!cctvMode || !playing) return undefined;
    const rate = PLAYBACK_RATES[rateIndex];
    const timer = window.setInterval(() => {
      setCurrentTime((t) => (t + 0.5 * rate >= TAPE_DURATION ? 0 : t + 0.5 * rate));
    }, 500);
    return () => window.clearInterval(timer);
  }, [cctvMode, playing, rateIndex]);

  // Unlock Surveillance Evidence when tape reaches camera's anomaly window
  const cam = CAMERAS[activeCam];
  const nearAnomaly = Math.abs(currentTime - cam.anomalyAt) <= 2.5;

  useEffect(() => {
    if (cctvMode && nearAnomaly) {
      collectEvidence(cam.evidenceId);
    }
  }, [cctvMode, nearAnomaly, cam.evidenceId, collectEvidence]);

  useEffect(() => {
    if (!cctvMode) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setCctvMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cctvMode, setCctvMode]);

  if (!cctvMode) return null;

  const isAlternateVariant = viewCount > 1 || nearAnomaly;

  return (
    <div
      className={`haunted-cctv-overlay ${cam.filter} ${nearAnomaly ? 'is-anomaly-active' : ''} ${pan360Mode ? 'is-360-active' : ''}`}
      style={
        pan360Mode
          ? {
              transform: `perspective(1100px) rotateY(${Math.sin((panAngle * Math.PI) / 180) * 10}deg) rotateX(${tiltAngle.toFixed(1)}deg)`,
            }
          : undefined
      }
      onPointerDown={(e) => {
        if (e.target.closest('button, input')) return;
        startDrag(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => moveDrag(e.clientX, e.clientY)}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
      onTouchStart={(e) => {
        if (e.target.closest('button, input')) return;
        if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchMove={(e) => {
        if (e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={endDrag}
      role="region"
      aria-label="Simulated CCTV Tape Review 2.0"
    >
      {pan360Mode && (
        <div
          className="cctv-360-reticle-grid"
          style={{
            backgroundPosition: `${((panAngle / 360) * 400).toFixed(1)}px ${((tiltAngle + 18) * 4).toFixed(1)}px`,
          }}
          aria-hidden="true"
        />
      )}
      <div className="cctv-scanlines" aria-hidden="true" />
      <div className="cctv-static" aria-hidden="true" />
      <div className={`cctv-shadow-pass ${isAlternateVariant ? 'is-variant' : ''}`} aria-hidden="true" />

      <div className="cctv-hud-top">
        <div className="cctv-rec">
          <span className="cctv-rec-dot" />
          <span>
            {playing ? 'PLAY' : 'PAUSE'} · {cam.id} · {cam.label}
          </span>
          {nearAnomaly && <span className="cctv-anomaly-tag">ANOMALY DETECTED</span>}
        </div>
        <div className="cctv-meta">
          <span>
            {timestamp} IST · TAPE #{viewCount} {pan360Mode ? `· 360° HDG ${Math.round(panAngle)}°` : ''}
          </span>
          <button
            type="button"
            className={`cctv-cam-btn ${pan360Mode ? 'is-active' : ''}`}
            onClick={() => {
              setPan360Mode((p) => !p);
              setAutoSweep(true);
            }}
            aria-label="Toggle 360 degree CCTV sweep"
          >
            360° VIEW
          </button>
          <button
            type="button"
            className="cctv-close-btn"
            onClick={() => setCctvMode(false)}
            aria-label="Exit CCTV Mode"
          >
            <X size={14} /> EXIT CCTV
          </button>
        </div>
      </div>

      <div className="cctv-hud-bottom">
        <div className="cctv-bottom-row">
          <div className="cctv-cam-switcher">
            {CAMERAS.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                className={`cctv-cam-btn ${activeCam === idx ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveCam(idx);
                  setCurrentTime(4);
                }}
              >
                <Camera size={12} /> {c.id} {isCollected(c.evidenceId) ? '✓' : ''}
              </button>
            ))}
          </div>

          <CCTVPlayback
            playing={playing}
            onTogglePlay={() => setPlaying((p) => !p)}
            currentTime={currentTime}
            duration={TAPE_DURATION}
            onSeek={(val) => setCurrentTime(val)}
            playbackRate={PLAYBACK_RATES[rateIndex]}
            onChangeRate={() => setRateIndex((i) => (i + 1) % PLAYBACK_RATES.length)}
            anomalyMarkers={[{ time: cam.anomalyAt, label: cam.anomalyLabel }]}
          />
        </div>
        <span className="cctv-disclaimer">
          FICTIONAL SURVEILLANCE TAPE SIMULATION · NO WEBCAM ACCESS · SCRUB TO RED MARKERS TO LOG EVIDENCE
        </span>
      </div>
    </div>
  );
}

export default HauntedCCTVOverlay;
