import * as THREE from 'three';

const cache = new Map();

function makeCanvas(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getGameTextures() {
  if (cache.size > 0) {
    return Object.fromEntries(cache.entries());
  }

  // 1. Aged dark wooden floorboards
  const woodFloor = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#241a14';
    ctx.fillRect(0, 0, w, h);
    const planks = 6;
    const pw = w / planks;
    for (let i = 0; i < planks; i++) {
      const shade = 26 + ((i * 19) % 14);
      ctx.fillStyle = `rgb(${shade + 10}, ${shade}, ${Math.max(8, shade - 8)})`;
      ctx.fillRect(i * pw + 1, 0, pw - 2, h);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(i * pw, 0, 2, h);
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = `rgba(12, 7, 4, ${0.08 + Math.random() * 0.14})`;
        ctx.fillRect(i * pw + Math.random() * (pw - 4), Math.random() * h, 2, 18 + Math.random() * 40);
      }
      const jointY = ((i * 73) % (h - 30)) + 15;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(i * pw, jointY, pw, 2);
    }
  });
  woodFloor.repeat.set(10, 10);

  // 2. Courtyard cobblestone / damp earth
  const courtyardGround = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#15181c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 190; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 6 + Math.random() * 14;
      const v = 22 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.7, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = 'rgba(20, 32, 22, 0.25)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  courtyardGround.repeat.set(12, 12);

  // 3. Weathered cracked haveli plaster wall
  const plasterWall = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2b2a2d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      const shade = 30 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade + 2}, 0.25)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 14 + Math.random() * 24, 14 + Math.random() * 24);
    }
    // Damp grime along bottom & subtle cracks
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(0,0,0,0.3)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(6,8,10,0.65)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(10, 10, 12, 0.55)';
    ctx.lineWidth = 1.5;
    for (let c = 0; c < 5; c++) {
      ctx.beginPath();
      let cx = Math.random() * w;
      let cy = Math.random() * h;
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (Math.random() - 0.5) * 36;
        cy += Math.random() * 26;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  });
  plasterWall.repeat.set(2, 1);

  // 4. Stone ruin / Sanctum brick
  const stoneWall = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#181a20';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const cols = 4;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 26 + Math.floor(Math.random() * 18);
        ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 5})`;
        ctx.fillRect(c * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
  });
  stoneWall.repeat.set(3, 1.5);

  // 5. Carved dark wood (Doors & Wardrobes)
  const darkWood = makeCanvas(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2d1c13';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#140b06';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 12, w - 20, h / 2 - 20);
    ctx.strokeRect(10, h / 2 + 8, w - 20, h / 2 - 20);
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(Math.random() * w, 0, 2, h);
    }
  });

  // 6. Rune symbol textures for Chapter 3 Pillars
  const runeTextures = {};
  ['MOON', 'EYE', 'FLAME', 'SKULL'].forEach((symbol) => {
    const tex = makeCanvas(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#120e1a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#c1121f';
      ctx.shadowBlur = 12;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      ctx.strokeStyle = '#e8e8ec';
      ctx.fillStyle = '#8b5cf6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (symbol === 'MOON') {
        ctx.arc(64, 64, 30, 0.35 * Math.PI, 1.65 * Math.PI, false);
        ctx.arc(76, 64, 24, 1.55 * Math.PI, 0.45 * Math.PI, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (symbol === 'EYE') {
        ctx.moveTo(22, 64);
        ctx.quadraticCurveTo(64, 28, 106, 64);
        ctx.quadraticCurveTo(64, 100, 22, 64);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(64, 64, 13, 0, Math.PI * 2);
        ctx.fillStyle = '#c1121f';
        ctx.fill();
      } else if (symbol === 'FLAME') {
        ctx.moveTo(64, 22);
        ctx.bezierCurveTo(92, 54, 92, 92, 64, 104);
        ctx.bezierCurveTo(36, 92, 36, 54, 64, 22);
        ctx.fillStyle = '#c1121f';
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.arc(64, 54, 22, Math.PI, 0, false);
        ctx.lineTo(80, 92);
        ctx.lineTo(48, 92);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = '#e8e8ec';
        ctx.fillRect(52, 48, 8, 8);
        ctx.fillRect(68, 48, 8, 8);
      }
    });
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    runeTextures[symbol] = tex;
  });

  cache.set('woodFloor', woodFloor);
  cache.set('courtyardGround', courtyardGround);
  cache.set('plasterWall', plasterWall);
  cache.set('stoneWall', stoneWall);
  cache.set('darkWood', darkWood);
  cache.set('runeTextures', runeTextures);

  return Object.fromEntries(cache.entries());
}
