import React, { useEffect, useRef } from 'react';
import { Battery, BatteryCharging, Flashlight, X } from 'lucide-react';
import { FLASHLIGHT_MODES, useHorror } from '../context/HorrorContext.jsx';

const MODE_CONFIG = {
  wide: { radiusMult: 1.28, softness: 0.72, warmth: 'rgba(255, 240, 210, 0.08)', darkness: 0.94 },
  focus: { radiusMult: 0.72, softness: 0.42, warmth: 'rgba(255, 248, 228, 0.14)', darkness: 0.97 },
  unstable: { radiusMult: 0.95, softness: 0.58, warmth: 'rgba(240, 232, 214, 0.09)', darkness: 0.96 },
  emergency: { radiusMult: 0.65, softness: 0.52, warmth: 'rgba(193, 35, 45, 0.12)', darkness: 0.98 },
};

export function CursorFlashlight() {
  const {
    flashlightMode,
    setFlashlightMode,
    flashlightType,
    setFlashlightType,
    flashlightRadius,
    flashlightBrightness,
    batteryLevel,
    batterySimulation,
    rechargeBattery,
    intensity,
    reducedMotionOverride,
  } = useHorror();

  const overlayRef = useRef(null);
  const dustRef = useRef(null);
  const posRef = useRef({
    targetX: typeof window !== 'undefined' ? window.innerWidth / 2 : 500,
    targetY: typeof window !== 'undefined' ? window.innerHeight / 2 : 400,
    currentX: typeof window !== 'undefined' ? window.innerWidth / 2 : 500,
    currentY: typeof window !== 'undefined' ? window.innerHeight / 2 : 400,
  });

  useEffect(() => {
    if (!flashlightMode) return undefined;
    const el = overlayRef.current;
    const dustEl = dustRef.current;
    if (!el) return undefined;

    let rafId = null;
    let lastTime = performance.now();
    let flickerSeed = 0;

    const cfg = MODE_CONFIG[flashlightType] || MODE_CONFIG.wide;
    const batteryFactor = batterySimulation ? Math.max(0.35, batteryLevel / 100) : 1;
    const baseRadius = Math.round(flashlightRadius * cfg.radiusMult * (0.7 + batteryFactor * 0.3));

    const onPointerMove = (e) => {
      posRef.current.targetX = e.clientX;
      posRef.current.targetY = e.clientY;
    };

    const onTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        posRef.current.targetX = e.touches[0].clientX;
        posRef.current.targetY = e.touches[0].clientY;
      }
    };

    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const step = e.shiftKey ? 44 : 22;
      let moved = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        posRef.current.targetY = Math.max(0, posRef.current.targetY - step);
        moved = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        posRef.current.targetY = Math.min(window.innerHeight, posRef.current.targetY + step);
        moved = true;
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        posRef.current.targetX = Math.max(0, posRef.current.targetX - step);
        moved = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        posRef.current.targetX = Math.min(window.innerWidth, posRef.current.targetX + step);
        moved = true;
      } else if (e.key === 'Escape') {
        setFlashlightMode(false);
      }
      if (moved && e.key.startsWith('Arrow')) {
        e.preventDefault();
      }
    };

    const revealCluesInBeam = (x, y, radius) => {
      const clues = document.querySelectorAll('[data-flashlight-clue]');
      if (!clues.length) return;
      clues.forEach((node) => {
        const rect = node.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dist = Math.hypot(cx - x, cy - y);
        const inside = dist <= radius * 0.85;
        node.classList.toggle('is-illuminated', inside);
        if (inside && !node.dataset.clueDiscovered) {
          node.dataset.clueDiscovered = '1';
          window.dispatchEvent(
            new CustomEvent('paranormal:clue-illuminated', {
              detail: { clueId: node.dataset.flashlightClue },
            })
          );
        }
      });
    };

    const tick = (now) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min((now - lastTime) / 16.667, 3);
      lastTime = now;

      const lerp = reducedMotionOverride ? 1 : Math.min(1, 0.24 * dt);
      posRef.current.currentX += (posRef.current.targetX - posRef.current.currentX) * lerp;
      posRef.current.currentY += (posRef.current.targetY - posRef.current.currentY) * lerp;

      let flickerAlpha = 1;
      let radiusJitter = 0;

      if (!reducedMotionOverride) {
        flickerSeed += 0.09 * dt;
        const shouldFlicker =
          flashlightType === 'unstable' ||
          flashlightType === 'emergency' ||
          intensity === 'Extreme' ||
          (batterySimulation && batteryLevel < 22);

        if (shouldFlicker) {
          const wave = Math.sin(flickerSeed * 2.7) * Math.cos(flickerSeed * 4.3);
          const spike = Math.random() < (flashlightType === 'emergency' ? 0.045 : 0.018) ? 0.42 : 1;
          flickerAlpha = Math.max(0.55, (0.94 + wave * 0.06) * spike);
          radiusJitter = wave * 6;
        }
      }

      const finalX = posRef.current.currentX;
      const finalY = posRef.current.currentY;
      const finalRadius = Math.max(85, baseRadius + radiusJitter);
      const effectiveDarkness = Math.min(
        0.99,
        cfg.darkness + (1 - flashlightBrightness) * 0.25 + (1 - flickerAlpha) * 0.15
      );

      el.style.setProperty('--flash-x', `${finalX.toFixed(1)}px`);
      el.style.setProperty('--flash-y', `${finalY.toFixed(1)}px`);
      el.style.setProperty('--flash-radius', `${finalRadius.toFixed(1)}px`);
      el.style.setProperty('--flash-core-stop', `${Math.round(cfg.softness * 45)}%`);
      el.style.setProperty('--flash-mid-stop', `${Math.round(cfg.softness * 85)}%`);
      el.style.setProperty('--flash-darkness', effectiveDarkness.toFixed(3));
      el.style.setProperty('--flash-warmth', cfg.warmth);

      if (dustEl) {
        dustEl.style.setProperty('--flash-x', `${finalX.toFixed(1)}px`);
        dustEl.style.setProperty('--flash-y', `${finalY.toFixed(1)}px`);
        dustEl.style.setProperty('--flash-radius', `${finalRadius.toFixed(1)}px`);
      }

      revealCluesInBeam(finalX, finalY, finalRadius);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchstart', onTouchMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
      if (rafId) cancelAnimationFrame(rafId);
      document.querySelectorAll('[data-flashlight-clue].is-illuminated').forEach((node) => {
        node.classList.remove('is-illuminated');
      });
    };
  }, [
    flashlightMode,
    flashlightType,
    flashlightRadius,
    flashlightBrightness,
    batteryLevel,
    batterySimulation,
    intensity,
    reducedMotionOverride,
    setFlashlightMode,
  ]);

  if (!flashlightMode) return null;

  return (
    <>
      <div
        ref={overlayRef}
        className={`cursor-flashlight-overlay mode-${flashlightType}`}
        aria-hidden="true"
      />
      {!reducedMotionOverride && (
        <div ref={dustRef} className="flashlight-dust-layer" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} style={{ '--dust-i': i }} />
          ))}
        </div>
      )}
      <div className="flashlight-hud-bar" role="region" aria-label="Field Flashlight Status">
        <span className="flashlight-hud-label">
          <Flashlight size={13} />
          <span>FIELD TORCH</span>
        </span>
        <div className="flashlight-hud-modes" role="group" aria-label="Flashlight beam mode">
          {FLASHLIGHT_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`flashlight-mode-chip ${flashlightType === m.id ? 'is-active' : ''}`}
              onClick={() => setFlashlightType(m.id)}
              title={m.desc}
            >
              {m.label.replace(' Beam', '').replace(' Torch', '')}
            </button>
          ))}
        </div>
        {batterySimulation && (
          <button
            type="button"
            className={`flashlight-battery ${batteryLevel < 25 ? 'is-low' : ''}`}
            onClick={rechargeBattery}
            title="Click to swap field cell battery"
            aria-label={`Battery ${Math.round(batteryLevel)} percent. Click to recharge.`}
          >
            {batteryLevel < 25 ? <BatteryCharging size={13} /> : <Battery size={13} />}
            <span>{Math.round(batteryLevel)}%</span>
          </button>
        )}
        <button
          type="button"
          className="flashlight-hud-close"
          onClick={() => setFlashlightMode(false)}
          aria-label="Turn off flashlight (Shortcut: F or Escape)"
        >
          <X size={13} />
        </button>
      </div>
    </>
  );
}

export default CursorFlashlight;
