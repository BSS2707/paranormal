import React, { useEffect, useMemo } from 'react';
import { useHorror } from '../context/HorrorContext.jsx';
import { getLocationHorrorPreset } from '../data/locationHorrorPresets.js';
import { horrorAudio } from '../utils/horrorAudio.js';

export function LocationHorrorScene({ location }) {
  const {
    horrorMode,
    intensity,
    setSoundPreset,
    soundEnabled,
    muted,
    fogEnabled,
    reducedMotionOverride,
  } = useHorror();

  const preset = useMemo(() => getLocationHorrorPreset(location), [location]);

  useEffect(() => {
    setSoundPreset(preset.sound);
    return () => setSoundPreset('drone');
  }, [preset.sound, setSoundPreset]);

  // Rare subterranean water drop audio for stepwell/mine presets
  useEffect(() => {
    if (!soundEnabled || muted || preset.sound !== 'underground') return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden && Math.random() < 0.45) {
        horrorAudio.playWaterDrop();
      }
    }, 9500);
    return () => window.clearInterval(timer);
  }, [soundEnabled, muted, preset.sound]);

  const has = (layer) => preset.layers.includes(layer);

  return (
    <div
      className={`location-horror-scene scene-${preset.scene} weather-${preset.weather} ${horrorMode ? 'is-horror' : ''} intensity-${intensity.toLowerCase()}`}
      style={{ '--scene-tint': preset.lightingTint }}
      aria-hidden="true"
    >
      <div className="lh-tint-layer" />

      {fogEnabled &&
        (has('fog') || has('coastal-fog') || has('forest-fog') || has('mountain-fog')) && (
          <div className="lh-fog-layer" />
        )}

      {!reducedMotionOverride && has('window-silhouette') && <div className="lh-window-silhouette" />}

      {!reducedMotionOverride &&
        (has('gate-shadow') ||
          has('door-shadow') ||
          has('corridor-shadow') ||
          has('curtain-shadow')) && <div className="lh-moving-shadow" />}

      {has('waves') && <div className="lh-ocean-waves" />}
      {has('footsteps') && (
        <div className="lh-sand-footsteps">
          <span />
          <span />
          <span />
          <span />
        </div>
      )}

      {(has('distant-silhouette') || has('tree-silhouettes') || has('path-shadow')) && (
        <div className="lh-distant-silhouette" />
      )}

      {fogEnabled && (has('desert-dust') || has('dust-motes')) && (
        <div className="lh-dust-particles">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ '--d': i }} />
          ))}
        </div>
      )}

      {!reducedMotionOverride && has('rain-streaks') && (
        <div className="lh-rain-layer" />
      )}

      {has('condensation') && <div className="lh-condensation-layer" />}

      {(has('beam-sweep') || has('mine-beam')) && <div className="lh-beam-sweep" />}
      {has('light-flicker') && <div className="lh-light-flicker" />}
      {has('water-reflection') && <div className="lh-water-reflection" />}
      {has('water-shadow') && <div className="lh-water-shadow" />}

      {has('bird-silhouettes') && (
        <div className="lh-bird-silhouettes">
          <span />
          <span />
          <span />
        </div>
      )}

      {has('film-grain') && <div className="lh-film-grain" />}
      {has('moonlight') && <div className="lh-moonlight-glow" />}
      {has('depth-vignette') && <div className="lh-depth-vignette" />}

      <div className="lh-scene-tag">
        <span className="lh-dot" />
        <span>{preset.label} · CINEMATIC ENVIRONMENT</span>
      </div>
    </div>
  );
}

export default LocationHorrorScene;
