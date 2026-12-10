import React, { useEffect, useRef, useState } from 'react';
import { Camera, Pause, Play, RotateCw } from 'lucide-react';
import { useHorror } from '../context/HorrorContext.jsx';

export function CCTV360Viewer({ image, locationName }) {
  const { setCctvMode } = useHorror();
  const [angle, setAngle] = useState(120); // 0 to 360 degrees
  const [autoPan, setAutoPan] = useState(true);
  const dragRef = useRef({ active: false, startX: 0, startAngle: 120 });

  useEffect(() => {
    if (!autoPan) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      setAngle((prev) => (prev + 0.6) % 360);
    }, 50);
    return () => window.clearInterval(timer);
  }, [autoPan]);

  const onPointerDown = (e) => {
    setAutoPan(false);
    dragRef.current = { active: true, startX: e.clientX, startAngle: angle };
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.active) return;
    const delta = e.clientX - dragRef.current.startX;
    setAngle((dragRef.current.startAngle - delta * 0.35 + 360) % 360);
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  // Map 0..360° to horizontal background-position percentage
  const bgPosPct = ((angle / 360) * 100).toFixed(1);

  return (
    <div className="cctv-360-box" role="region" aria-label={`360 degree CCTV simulation for ${locationName}`}>
      <div className="cctv-360-topbar">
        <span className="cctv-360-rec">
          <span className="cctv-rec-dot" />
          <span>360° CCTV VIEW · {locationName?.toUpperCase()}</span>
        </span>
        <span>HDG {String(Math.round(angle)).padStart(3, '0')}°</span>
      </div>

      <div
        className="cctv-360-viewport"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          className="cctv-360-pano"
          style={{
            backgroundImage: `url("${image}")`,
            backgroundPosition: `${bgPosPct}% center`,
          }}
        />
        <div className="cctv-360-scanlines" aria-hidden="true" />
        <div className="cctv-360-crosshair" aria-hidden="true">
          <span>[ DRAG 360° · SIMULATED NIGHT FEED ]</span>
        </div>
      </div>

      <div className="cctv-360-controls">
        <button
          type="button"
          className="cctv-360-btn"
          onClick={() => setAutoPan((p) => !p)}
          aria-label={autoPan ? 'Pause 360 auto pan' : 'Play 360 auto pan'}
        >
          {autoPan ? <Pause size={11} /> : <Play size={11} />}
        </button>

        <input
          type="range"
          min="0"
          max="360"
          value={Math.round(angle)}
          onChange={(e) => {
            setAutoPan(false);
            setAngle(Number(e.target.value));
          }}
          aria-label="360 degree CCTV rotation angle"
        />

        <button
          type="button"
          className="cctv-360-btn"
          onClick={() => setAngle(0)}
          title="Reset 360 heading"
          aria-label="Reset 360 heading"
        >
          <RotateCw size={11} />
        </button>

        <button
          type="button"
          className="cctv-360-btn"
          onClick={() => setCctvMode(true)}
        >
          <Camera size={11} /> FULL CCTV
        </button>
      </div>
    </div>
  );
}

export default CCTV360Viewer;
