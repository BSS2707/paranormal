import React, { useEffect, useRef } from 'react';

const BAT_COUNT_DESKTOP = 8;
const BAT_COUNT_MOBILE = 4;

function createBatState(index, width, height) {
  const depth = 0.32 + Math.random() * 0.72; // 0.32 (far) to 1.04 (near)
  const fromLeft = Math.random() > 0.5;
  const x = fromLeft ? -80 - Math.random() * 200 : width + 80 + Math.random() * 200;
  const y = height * (0.1 + Math.random() * 0.75);
  const speed = (1.1 + Math.random() * 1.3) * (0.65 + depth * 0.55);

  return {
    id: index,
    x,
    y,
    vx: fromLeft ? speed : -speed,
    vy: (Math.random() - 0.5) * 0.8,
    depth,
    baseSpeed: speed,
    angle: 0,
    flapPhase: Math.random() * Math.PI * 2,
    flapSpeed: 0.24 + Math.random() * 0.14,
    isGliding: false,
    stateTimer: 40 + Math.floor(Math.random() * 110),
    wanderAngle: Math.random() * Math.PI * 2,
    turnTimer: 30 + Math.floor(Math.random() * 90),
  };
}

export function FlyingBatsBackground() {
  const containerRef = useRef(null);
  const batRefs = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const isMobile = window.matchMedia('(max-width: 700px)').matches;
    const count = isMobile ? BAT_COUNT_MOBILE : BAT_COUNT_DESKTOP;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const bats = Array.from({ length: count }, (_, i) => createBatState(i, width, height));

    const onResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
    };
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = null;
    let lastTime = performance.now();

    const tick = (now) => {
      if (document.hidden || document.body.classList.contains('reduced-motion-active')) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      // Normalize to 60fps equivalent step so 120Hz/144Hz monitors behave identically
      const dt = Math.min((now - lastTime) / 16.667, 3);
      lastTime = now;

      for (let i = 0; i < bats.length; i++) {
        const b = bats[i];
        const el = batRefs.current[i];
        if (!el) continue;

        b.stateTimer -= dt;
        if (b.stateTimer <= 0) {
          b.isGliding = !b.isGliding;
          b.stateTimer = b.isGliding
            ? 28 + Math.floor(Math.random() * 45)
            : 55 + Math.floor(Math.random() * 120);
        }

        b.turnTimer -= dt;
        if (b.turnTimer <= 0) {
          b.turnTimer = 25 + Math.floor(Math.random() * 75);
          b.wanderAngle += (Math.random() - 0.5) * 1.9;
          b.vy += (Math.random() - 0.5) * 1.4;
        }

        b.wanderAngle += (Math.random() - 0.5) * 0.12 * dt;
        const targetVx = Math.cos(b.wanderAngle) * b.baseSpeed;
        const targetVy = Math.sin(b.wanderAngle) * (b.baseSpeed * 0.55);

        b.vx += (targetVx - b.vx) * 0.025 * dt;
        b.vy += (targetVy - b.vy) * 0.03 * dt;

        if (b.vy > 2.2) b.vy = 2.2;
        if (b.vy < -2.2) b.vy = -2.2;

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.y < height * 0.06) b.vy += 0.12 * dt;
        if (b.y > height * 0.88) b.vy -= 0.12 * dt;

        if (b.x > width + 140) {
          b.x = -120;
          b.y = height * (0.1 + Math.random() * 0.75);
        } else if (b.x < -140) {
          b.x = width + 120;
          b.y = height * (0.1 + Math.random() * 0.75);
        }

        const facing = b.vx >= 0 ? 1 : -1;
        const bank = Math.max(-24, Math.min(24, b.vy * 11));

        let wingScaleY = 0.65;
        let wingRotate = 0;
        if (b.isGliding) {
          wingScaleY = 0.52;
          wingRotate = -6;
        } else {
          b.flapPhase += b.flapSpeed * dt;
          const s = Math.sin(b.flapPhase);
          wingScaleY = 0.25 + (s + 1) * 0.38;
          wingRotate = s * 20;
        }

        el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) scaleX(${facing}) rotate(${bank.toFixed(1)}deg) scale(${b.depth.toFixed(2)})`;

        const leftWing = el.querySelector('.bat-wing-left');
        const rightWing = el.querySelector('.bat-wing-right');
        if (leftWing && rightWing) {
          leftWing.style.transform = `scaleY(${wingScaleY.toFixed(2)}) rotate(${(-wingRotate).toFixed(1)}deg)`;
          rightWing.style.transform = `scaleY(${wingScaleY.toFixed(2)}) rotate(${wingRotate.toFixed(1)}deg)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches;
  const count = isMobile ? BAT_COUNT_MOBILE : BAT_COUNT_DESKTOP;

  return (
    <div ref={containerRef} className="flying-bats-layer" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          ref={(el) => {
            batRefs.current[i] = el;
          }}
          className="flying-bat"
          style={{
            opacity: 0.35 + (i % 4) * 0.12,
            filter: `blur(${i % 3 === 0 ? '1.1px' : i % 3 === 1 ? '0.4px' : '0px'}) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.85))`,
          }}
        >
          <svg
            className="bat-svg"
            viewBox="0 0 120 52"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M58.2 21.5L56.5 15.5L58.8 18.6L60 18.2L61.2 18.6L63.5 15.5L61.8 21.5C62.6 24.2 62.3 29.8 60 33.5C57.7 29.8 57.4 24.2 58.2 21.5Z"
              fill="#050608"
            />
            <g className="bat-wing-left" style={{ transformOrigin: '58px 23px' }}>
              <path
                d="M58.5 22.5C50 13 35 6 16 9C11 10 5 13 2 16C9 18 14 22 17 27C23 23 29 24 33 29C39 24 46 25 50 30C53 26 56 25 58.5 26.5Z"
                fill="#06070A"
              />
            </g>
            <g className="bat-wing-right" style={{ transformOrigin: '62px 23px' }}>
              <path
                d="M61.5 22.5C70 13 85 6 104 9C109 10 115 13 118 16C111 18 106 22 103 27C97 23 91 24 87 29C81 24 74 25 70 30C67 26 64 25 61.5 26.5Z"
                fill="#06070A"
              />
            </g>
          </svg>
        </div>
      ))}
    </div>
  );
}

export default FlyingBatsBackground;
