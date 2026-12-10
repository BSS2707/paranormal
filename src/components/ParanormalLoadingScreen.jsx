import React, { useEffect, useState } from 'react';
import './ParanormalLoadingScreen.css';

const LOCAL_GIF_SRC = '/loading-paranormal.gif';
const REMOTE_GIF_SRC =
  'https://i.pinimg.com/originals/77/80/4e/77804eda54e8db8f167ad38d95cf632f.gif';

export function ParanormalLoadingScreen() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [progress, setProgress] = useState(1);
  const [gifSrc, setGifSrc] = useState(LOCAL_GIF_SRC);
  const [gifFailed, setGifFailed] = useState(false);

  useEffect(() => {
    const duration = 2200;
    const start = performance.now();
    let rafId = null;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.max(1, Math.round((elapsed / duration) * 100)));
      setProgress(pct);

      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        setExiting(true);
        window.setTimeout(() => setVisible(false), 550);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  if (!visible) return null;

  const handleGifError = () => {
    if (gifSrc === LOCAL_GIF_SRC) {
      setGifSrc(REMOTE_GIF_SRC);
    } else {
      setGifFailed(true);
    }
  };

  return (
    <div
      className={`paranormal-loader-screen ${exiting ? 'is-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={`Loading Paranormal India ${progress}%`}
    >
      <div className="paranormal-loader-vignette" aria-hidden="true" />
      <div className="paranormal-loader-content">
        <div className="paranormal-loader-gif-wrap">
          {!gifFailed ? (
            <img
              src={gifSrc}
              alt="Paranormal India bat loading animation"
              className="paranormal-loader-gif"
              onError={handleGifError}
            />
          ) : (
            <div className="paranormal-loader-fallback" aria-hidden="true" />
          )}
        </div>

        <div className="paranormal-loader-progress-wrap">
          <div className="paranormal-loader-bar" aria-hidden="true">
            <div className="paranormal-loader-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="paranormal-loader-number">{progress}%</span>
        </div>
      </div>
    </div>
  );
}

export default ParanormalLoadingScreen;
