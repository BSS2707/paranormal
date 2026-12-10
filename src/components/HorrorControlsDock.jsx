import React from 'react';
import {
  AlertTriangle,
  Archive,
  Camera,
  Flame,
  Flashlight,
  Radio,
  Sliders,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useHorror } from '../context/HorrorContext.jsx';
import { useEvidence } from '../context/EvidenceCollectionContext.jsx';
import { FlashlightSettings } from './FlashlightSettings.jsx';

const INTENSITIES = ['Normal', 'Haunted', 'Extreme'];

export function HorrorControlsDock() {
  const {
    horrorMode,
    toggleHorrorMode,
    intensity,
    setIntensity,
    flashlightMode,
    setFlashlightMode,
    cctvMode,
    setCctvMode,
    setRadioOpen,
    soundEnabled,
    toggleSound,
    volume,
    setVolume,
    muted,
    toggleMute,
    vhsEnabled,
    setVhsEnabled,
    fogEnabled,
    setFogEnabled,
    anomaliesEnabled,
    setAnomaliesEnabled,
    reducedMotionOverride,
    setReducedMotionOverride,
    activeAlert,
    controlsOpen,
    setControlsOpen,
  } = useHorror();

  const { collectedCount, totalCount } = useEvidence();

  return (
    <>
      {activeAlert && (
        <div className="paranormal-alert-banner" role="status" aria-live="polite">
          <AlertTriangle size={14} />
          <span>{activeAlert}</span>
        </div>
      )}

      <div className={`horror-dock-wrap ${controlsOpen ? 'is-open' : ''}`}>
        {controlsOpen && (
          <div className="horror-dock-panel" role="region" aria-label="Atmosphere & Horror Controls">
            <div className="dock-header">
              <span>INVESTIGATION CONSOLE</span>
              <button
                type="button"
                onClick={() => setControlsOpen(false)}
                aria-label="Close atmosphere controls"
              >
                <X size={14} />
              </button>
            </div>

            <div className="dock-row">
              <button
                type="button"
                className={`dock-toggle-btn ${horrorMode ? 'is-active' : ''}`}
                onClick={toggleHorrorMode}
              >
                <Flame size={14} />
                <span>Horror Mode: {horrorMode ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="dock-intensity-row" role="group" aria-label="Horror intensity">
              {INTENSITIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`dock-pill ${intensity === level ? 'is-active' : ''}`}
                  onClick={() => {
                    setIntensity(level);
                    if (!horrorMode && level !== 'Normal') toggleHorrorMode();
                  }}
                >
                  {level}
                </button>
              ))}
            </div>

            <div className="dock-grid-actions">
              <button
                type="button"
                className={`dock-toggle-btn ${flashlightMode ? 'is-active' : ''}`}
                onClick={() => setFlashlightMode((p) => !p)}
              >
                <Flashlight size={14} />
                <span>Flashlight</span>
              </button>

              <button
                type="button"
                className={`dock-toggle-btn ${cctvMode ? 'is-active' : ''}`}
                onClick={() => setCctvMode((p) => !p)}
              >
                <Camera size={14} />
                <span>CCTV 2.0</span>
              </button>

              <button
                type="button"
                className="dock-toggle-btn"
                onClick={() => {
                  setRadioOpen(true);
                  setControlsOpen(false);
                }}
              >
                <Radio size={14} />
                <span>Spirit Radio</span>
              </button>

              <Link
                to="/evidence"
                className="dock-toggle-btn"
                onClick={() => setControlsOpen(false)}
              >
                <Archive size={14} />
                <span>
                  Archive ({collectedCount}/{totalCount})
                </span>
              </Link>
            </div>

            <FlashlightSettings />

            <div className="dock-audio-box">
              <button
                type="button"
                className={`dock-toggle-btn ${soundEnabled ? 'is-active' : ''}`}
                onClick={toggleSound}
              >
                {soundEnabled && !muted ? <Volume2 size={14} /> : <VolumeX size={14} />}
                <span>Ambience: {soundEnabled ? 'ON' : 'OFF'}</span>
              </button>

              {soundEnabled && (
                <div className="dock-volume-controls">
                  <button
                    type="button"
                    className="dock-mute-btn"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  >
                    {muted ? 'UNMUTE' : 'MUTE'}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={muted ? 0 : volume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    aria-label="Ambience volume"
                  />
                </div>
              )}
            </div>

            <div className="dock-env-toggles">
              <label className="fs-checkbox-row">
                <input
                  type="checkbox"
                  checked={vhsEnabled}
                  onChange={(e) => setVhsEnabled(e.target.checked)}
                />
                <span>Analog VHS & grain</span>
              </label>
              <label className="fs-checkbox-row">
                <input
                  type="checkbox"
                  checked={fogEnabled}
                  onChange={(e) => setFogEnabled(e.target.checked)}
                />
                <span>Fog & dust particles</span>
              </label>
              <label className="fs-checkbox-row">
                <input
                  type="checkbox"
                  checked={anomaliesEnabled}
                  onChange={(e) => setAnomaliesEnabled(e.target.checked)}
                />
                <span>Observer anomalies</span>
              </label>
              <label className="fs-checkbox-row">
                <input
                  type="checkbox"
                  checked={reducedMotionOverride}
                  onChange={(e) => setReducedMotionOverride(e.target.checked)}
                />
                <span>Reduced motion</span>
              </label>
            </div>
          </div>
        )}

        <div className="horror-dock-fab-row">
          <button
            type="button"
            className={`horror-dock-mini-btn ${flashlightMode ? 'is-active' : ''}`}
            onClick={() => setFlashlightMode((p) => !p)}
            aria-label="Toggle Flashlight (Shortcut: F)"
            title="Toggle Flashlight (F)"
          >
            <Flashlight size={15} />
          </button>

          <button
            type="button"
            className={`horror-dock-fab ${horrorMode ? 'is-horror' : ''}`}
            onClick={() => setControlsOpen((p) => !p)}
            aria-expanded={controlsOpen}
            aria-label="Toggle Horror & Atmosphere Controls"
          >
            <Sliders size={15} />
            <span>{horrorMode ? `HORROR · ${intensity.toUpperCase()}` : 'INVESTIGATE'}</span>
          </button>
        </div>
      </div>
    </>
  );
}

export default HorrorControlsDock;
