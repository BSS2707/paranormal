import React from 'react';
import { FLASHLIGHT_MODES, useHorror } from '../context/HorrorContext.jsx';

export function FlashlightSettings() {
  const {
    flashlightMode,
    setFlashlightMode,
    flashlightType,
    setFlashlightType,
    flashlightRadius,
    setFlashlightRadius,
    flashlightBrightness,
    setFlashlightBrightness,
    batterySimulation,
    setBatterySimulation,
  } = useHorror();

  return (
    <div className="flashlight-settings-box" role="group" aria-label="Flashlight 2.0 Settings">
      <div className="fs-head">
        <span>FLASHLIGHT 2.0</span>
        <button
          type="button"
          className={`fs-quick-toggle ${flashlightMode ? 'is-active' : ''}`}
          onClick={() => setFlashlightMode((p) => !p)}
        >
          {flashlightMode ? 'ACTIVE' : 'OFF (F)'}
        </button>
      </div>

      <div className="fs-modes-grid">
        {FLASHLIGHT_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`dock-pill ${flashlightType === m.id ? 'is-active' : ''}`}
            onClick={() => {
              setFlashlightType(m.id);
              if (!flashlightMode) setFlashlightMode(true);
            }}
            title={m.desc}
          >
            {m.label}
          </button>
        ))}
      </div>

      <label className="fs-slider-row">
        <span>Beam Radius ({flashlightRadius}px)</span>
        <input
          type="range"
          min="140"
          max="360"
          step="10"
          value={flashlightRadius}
          onChange={(e) => setFlashlightRadius(Number(e.target.value))}
          aria-label="Flashlight beam radius"
        />
      </label>

      <label className="fs-slider-row">
        <span>Brightness ({Math.round(flashlightBrightness * 100)}%)</span>
        <input
          type="range"
          min="0.55"
          max="1"
          step="0.05"
          value={flashlightBrightness}
          onChange={(e) => setFlashlightBrightness(Number(e.target.value))}
          aria-label="Flashlight brightness"
        />
      </label>

      <label className="fs-checkbox-row">
        <input
          type="checkbox"
          checked={batterySimulation}
          onChange={(e) => setBatterySimulation(e.target.checked)}
        />
        <span>Battery drain simulation</span>
      </label>
    </div>
  );
}

export default FlashlightSettings;
