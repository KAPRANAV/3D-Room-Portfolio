import * as THREE from 'three';
import type { WallpaperId } from '../data/portfolio';

export type LightingMood = 'sunset' | 'daylight' | 'night';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  options?: { isColor?: boolean; repeatX?: number; repeatY?: number }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (options?.repeatX && options?.repeatY) {
    tex.repeat.set(options.repeatX, options.repeatY);
  }
  tex.colorSpace = options?.isColor === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

// Seeded pseudo-random for deterministic organic textures
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createOakFloorTextures(maxAniso: number) {
  const size = 1024;
  const [albedoC, aCtx] = createCanvas(size, size);
  const [bumpC, bCtx] = createCanvas(size, size);
  const [roughC, rCtx] = createCanvas(size, size);
  const rand = mulberry32(42);

  const planksY = 8;
  const plankH = size / planksY;
  const tones = ['#7d5c3e', '#6f5036', '#896645', '#75563b', '#826142', '#684a31'];

  aCtx.fillStyle = '#2d2015';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d0d0d0';
  rCtx.fillRect(0, 0, size, size);

  for (let row = 0; row < planksY; row++) {
    const y = row * plankH;
    const offset = Math.floor((rand() * size) / 2);
    const segments = [0, 0.5 + (rand() - 0.5) * 0.2, 1];
    for (let s = 0; s < segments.length - 1; s++) {
      const startX = (segments[s] * size + offset) % size;
      const w = (segments[s + 1] - segments[s]) * size;
      const drawPlank = (px: number, pw: number) => {
        const base = tones[Math.floor(rand() * tones.length)];
        aCtx.fillStyle = base;
        aCtx.fillRect(px + 2, y + 2, pw - 4, plankH - 4);

        const roughVal = Math.floor(110 + rand() * 55);
        rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        rCtx.fillRect(px + 2, y + 2, pw - 4, plankH - 4);

        bCtx.fillStyle = '#c8c8c8';
        bCtx.fillRect(px + 2, y + 2, pw - 4, plankH - 4);

        // Organic wood grain lines
        for (let g = 0; g < 34; g++) {
          const gy = y + 3 + rand() * (plankH - 6);
          const alpha = 0.05 + rand() * 0.1;
          aCtx.strokeStyle = rand() > 0.45 ? `rgba(42,26,14,${alpha})` : `rgba(176,138,98,${alpha})`;
          aCtx.lineWidth = 0.8 + rand() * 1.8;
          aCtx.beginPath();
          aCtx.moveTo(px + 2, gy);
          aCtx.bezierCurveTo(
            px + pw * 0.33,
            gy + (rand() - 0.5) * 6,
            px + pw * 0.66,
            gy + (rand() - 0.5) * 6,
            px + pw - 2,
            gy + (rand() - 0.5) * 3
          );
          aCtx.stroke();

          bCtx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(60,60,60,0.08)';
          bCtx.lineWidth = 1;
          bCtx.stroke();
        }
        // Subtle knot
        if (rand() > 0.68) {
          const kx = px + pw * (0.2 + rand() * 0.6);
          const ky = y + plankH * (0.28 + rand() * 0.44);
          const grad = aCtx.createRadialGradient(kx, ky, 1, kx, ky, 12);
          grad.addColorStop(0, 'rgba(38,24,12,0.55)');
          grad.addColorStop(1, 'rgba(38,24,12,0)');
          aCtx.fillStyle = grad;
          aCtx.beginPath();
          aCtx.ellipse(kx, ky, 14, 7, 0, 0, Math.PI * 2);
          aCtx.fill();
        }
      };

      if (startX + w > size) {
        drawPlank(startX, size - startX);
        drawPlank(0, startX + w - size);
      } else {
        drawPlank(startX, w);
      }
    }
  }

  return {
    map: finalizeTexture(albedoC, maxAniso, { isColor: true, repeatX: 3, repeatY: 3 }),
    bumpMap: finalizeTexture(bumpC, maxAniso, { isColor: false, repeatX: 3, repeatY: 3 }),
    roughnessMap: finalizeTexture(roughC, maxAniso, { isColor: false, repeatX: 3, repeatY: 3 }),
  };
}

export function createWalnutTexture(maxAniso: number, repeatX = 1, repeatY = 1) {
  const [c, ctx] = createCanvas(512, 512);
  const rand = mulberry32(99);
  ctx.fillStyle = '#4e3524';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    const y = rand() * 512;
    ctx.strokeStyle = rand() > 0.4 ? `rgba(34,20,12,${0.08 + rand() * 0.14})` : `rgba(116,80,52,${0.08 + rand() * 0.12})`;
    ctx.lineWidth = 1 + rand() * 3.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (rand() - 0.5) * 14, 340, y + (rand() - 0.5) * 14, 512, y);
    ctx.stroke();
  }
  return finalizeTexture(c, maxAniso, { isColor: true, repeatX, repeatY });
}

export function createPlasterTextures(maxAniso: number, colorHex = '#d9d2c7') {
  const size = 512;
  const [albedoC, aCtx] = createCanvas(size, size);
  const [bumpC, bCtx] = createCanvas(size, size);
  const rand = mulberry32(1337);

  aCtx.fillStyle = colorHex;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 5;
    const bright = rand() > 0.5;
    aCtx.fillStyle = bright ? 'rgba(255,252,246,0.03)' : 'rgba(90,82,72,0.03)';
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    const bv = Math.floor(105 + rand() * 48);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(albedoC, maxAniso, { isColor: true, repeatX: 2, repeatY: 1 }),
    bumpMap: finalizeTexture(bumpC, maxAniso, { isColor: false, repeatX: 2, repeatY: 1 }),
  };
}

export function createRugTexture(maxAniso: number) {
  const [c, ctx] = createCanvas(1024, 768);
  const rand = mulberry32(2026);
  // Warm woven cream-oat base
  ctx.fillStyle = '#cfc4b2';
  ctx.fillRect(0, 0, 1024, 768);

  // Subtle woven fibers
  for (let y = 0; y < 768; y += 3) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,244,0.22)' : 'rgba(110,98,82,0.12)';
    ctx.fillRect(0, y, 1024, 1.5);
  }
  for (let x = 0; x < 1024; x += 4) {
    ctx.fillStyle = 'rgba(120,108,92,0.08)';
    ctx.fillRect(x, 0, 1, 768);
  }

  // Mid-century geometric border & diamond motif
  ctx.strokeStyle = '#38464f';
  ctx.lineWidth = 10;
  ctx.strokeRect(46, 46, 932, 676);

  ctx.strokeStyle = '#9c5c43';
  ctx.lineWidth = 4;
  ctx.strokeRect(72, 72, 880, 624);

  // Minimalist diagonal lines & arcs
  ctx.strokeStyle = '#38464f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(180, 384);
  ctx.lineTo(512, 160);
  ctx.lineTo(844, 384);
  ctx.lineTo(512, 608);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#756654';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(310, 384);
  ctx.lineTo(512, 240);
  ctx.lineTo(714, 384);
  ctx.lineTo(512, 528);
  ctx.closePath();
  ctx.stroke();

  const tex = finalizeTexture(c, maxAniso, { isColor: true });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createFabricTexture(maxAniso: number, baseHex: string, lineHex: string) {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = lineHex;
  for (let i = 0; i < 256; i += 6) {
    ctx.globalAlpha = 0.14;
    ctx.fillRect(i, 0, 2, 256);
    ctx.fillRect(0, i, 256, 2);
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, maxAniso, { isColor: true, repeatX: 4, repeatY: 4 });
}

export function createPosterTexture(maxAniso: number, variant: 'bauhaus' | 'mountain' | 'crt') {
  const [c, ctx] = createCanvas(512, 700);
  if (variant === 'bauhaus') {
    ctx.fillStyle = '#ece5d6';
    ctx.fillRect(0, 0, 512, 700);
    ctx.fillStyle = '#20323e';
    ctx.beginPath();
    ctx.arc(256, 270, 150, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#b9583c';
    ctx.beginPath();
    ctx.arc(256, 390, 115, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d3a348';
    ctx.fillRect(106, 270, 150, 90);
    ctx.fillStyle = '#1f2328';
    ctx.font = '600 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FORM & LIGHT', 256, 585);
    ctx.font = '400 14px sans-serif';
    ctx.fillStyle = '#5c5850';
    ctx.fillText('ARCHITECTURAL STUDIES · 2026', 256, 616);
  } else if (variant === 'mountain') {
    const g = ctx.createLinearGradient(0, 0, 0, 700);
    g.addColorStop(0, '#d89b6a');
    g.addColorStop(0.45, '#e8c499');
    g.addColorStop(1, '#314452');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 700);
    ctx.fillStyle = '#f8e6c8';
    ctx.beginPath();
    ctx.arc(340, 210, 56, 0, Math.PI * 2);
    ctx.fill();
    // Layered mountain ridges
    ctx.fillStyle = '#526573';
    ctx.beginPath();
    ctx.moveTo(0, 440);
    ctx.lineTo(130, 310);
    ctx.lineTo(250, 390);
    ctx.lineTo(380, 280);
    ctx.lineTo(512, 410);
    ctx.lineTo(512, 700);
    ctx.lineTo(0, 700);
    ctx.fill();

    ctx.fillStyle = '#283845';
    ctx.beginPath();
    ctx.moveTo(0, 500);
    ctx.lineTo(190, 360);
    ctx.lineTo(340, 470);
    ctx.lineTo(445, 395);
    ctx.lineTo(512, 465);
    ctx.lineTo(512, 700);
    ctx.lineTo(0, 700);
    ctx.fill();

    ctx.fillStyle = '#ece3d5';
    ctx.font = '600 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('KERALA', 256, 610);
    ctx.font = '400 13px sans-serif';
    ctx.fillText('8.5241° N · 76.9366° E', 256, 638);
  } else {
    ctx.fillStyle = '#18242e';
    ctx.fillRect(0, 0, 512, 700);
    ctx.strokeStyle = 'rgba(130,190,210,0.22)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 700);
      ctx.stroke();
    }
    for (let j = 0; j < 700; j += 32) {
      ctx.beginPath();
      ctx.moveTo(0, j);
      ctx.lineTo(512, j);
      ctx.stroke();
    }
    // Stylized retro monitor blueprint
    ctx.strokeStyle = '#d7e7ed';
    ctx.lineWidth = 3;
    ctx.strokeRect(118, 175, 276, 220);
    ctx.strokeRect(142, 200, 228, 152);
    ctx.strokeRect(190, 395, 132, 28);
    ctx.strokeRect(154, 423, 204, 14);
    ctx.fillStyle = '#7ec4cf';
    ctx.font = '500 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WORKSTATION 1998', 256, 280);
    ctx.fillStyle = '#d7e7ed';
    ctx.font = '400 13px monospace';
    ctx.fillText('DISPLAY UNIT · REV A', 256, 560);
    ctx.fillText('1024 × 768 · 60 HZ', 256, 586);
  }
  const tex = finalizeTexture(c, maxAniso, { isColor: true });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createClockFaceTexture(maxAniso: number) {
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#f2ede2';
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#24221f';
  ctx.lineWidth = 10;
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const isHour = i % 5 === 0;
    const r1 = isHour ? 205 : 224;
    const r2 = 236;
    ctx.strokeStyle = isHour ? '#1e1c1a' : '#6c6860';
    ctx.lineWidth = isHour ? 6 : 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.sin(a) * r1, 256 - Math.cos(a) * r1);
    ctx.lineTo(256 + Math.sin(a) * r2, 256 - Math.cos(a) * r2);
    ctx.stroke();
  }
  const tex = finalizeTexture(c, maxAniso, { isColor: true });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function drawWindowBackdrop(canvas: HTMLCanvasElement, mood: LightingMood) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (mood === 'sunset') {
    grad.addColorStop(0, '#364d7a');
    grad.addColorStop(0.38, '#8d657c');
    grad.addColorStop(0.7, '#e29864');
    grad.addColorStop(1, '#f4c686');
  } else if (mood === 'daylight') {
    grad.addColorStop(0, '#4f88c2');
    grad.addColorStop(0.55, '#9bc4e6');
    grad.addColorStop(1, '#e1eef7');
  } else {
    grad.addColorStop(0, '#091124');
    grad.addColorStop(0.55, '#13213d');
    grad.addColorStop(1, '#1d2d4a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (mood === 'night') {
    const rand = mulberry32(77);
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = `rgba(235,244,255,${0.35 + rand() * 0.65})`;
      const s = 1 + rand() * 2;
      ctx.fillRect(rand() * w, rand() * h * 0.62, s, s);
    }
    ctx.fillStyle = '#e8edf7';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.24, 34, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'sunset') {
    const sunG = ctx.createRadialGradient(w * 0.48, h * 0.68, 12, w * 0.48, h * 0.68, 180);
    sunG.addColorStop(0, 'rgba(255,246,214,0.95)');
    sunG.addColorStop(0.35, 'rgba(255,196,120,0.45)');
    sunG.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Soft daylight clouds
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    [
      [180, 150, 95, 28],
      [250, 140, 75, 26],
      [620, 190, 120, 32],
      [700, 180, 80, 24],
    ].forEach(([cx, cy, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Distant snow-capped Mt. Fuji silhouette & misty Japanese mountain ridges
  const drawFuji = (bodyCol: string, snowCol: string) => {
    const cx = w * 0.52;
    const base = h * 0.72;
    const peakY = h * 0.28;
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(cx - 260, base);
    ctx.quadraticCurveTo(cx - 95, base - 70, cx - 32, peakY);
    ctx.lineTo(cx + 32, peakY);
    ctx.quadraticCurveTo(cx + 95, base - 70, cx + 260, base);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = snowCol;
    ctx.beginPath();
    ctx.moveTo(cx - 32, peakY);
    ctx.lineTo(cx + 32, peakY);
    ctx.lineTo(cx + 68, peakY + 52);
    ctx.lineTo(cx + 38, peakY + 42);
    ctx.lineTo(cx + 12, peakY + 60);
    ctx.lineTo(cx - 14, peakY + 44);
    ctx.lineTo(cx - 42, peakY + 58);
    ctx.lineTo(cx - 68, peakY + 48);
    ctx.closePath();
    ctx.fill();
  };

  const drawRidge = (baseY: number, amp: number, freq: number, phase: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      const y =
        baseY +
        Math.sin(x * freq + phase) * amp +
        Math.sin(x * freq * 2.3 + phase * 1.7) * (amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };

  if (mood === 'night') {
    drawFuji('#1a2a47', '#b5c8e6');
    drawRidge(h * 0.65, 30, 0.0055, 0.4, '#15243b');
    drawRidge(h * 0.74, 22, 0.0075, 1.8, '#0f1b2b');
  } else if (mood === 'sunset') {
    drawFuji('#6b5268', '#f6dfd4');
    drawRidge(h * 0.63, 32, 0.0055, 0.4, '#7d5a6a');
    drawRidge(h * 0.74, 22, 0.0075, 1.8, '#4a453f');
  } else {
    drawFuji('#6b91b0', '#f4f8fc');
    drawRidge(h * 0.63, 32, 0.0055, 0.4, '#7ba3bd');
    drawRidge(h * 0.75, 22, 0.0075, 1.8, '#4f7a53');
  }
}

export function drawPrimaryMonitorScreen(
  canvas: HTMLCanvasElement,
  pcOn: boolean,
  wallpaper: WallpaperId
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (!pcOn) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#090c11');
    g.addColorStop(0.5, '#0e131a');
    g.addColorStop(1, '#06080b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Faint diagonal screen glass sheen
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.48, 0);
    ctx.lineTo(w * 0.16, h);
    ctx.lineTo(0, h);
    ctx.fill();
    return;
  }

  // Wallpaper background matching user selection!
  if (wallpaper === 'teal') {
    ctx.fillStyle = '#008080';
    ctx.fillRect(0, 0, w, h);
  } else if (wallpaper === 'bliss') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#2e74c8');
    sky.addColorStop(1, '#9fd0f5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4e9c38';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.quadraticCurveTo(w * 0.35, h * 0.48, w * 0.72, h * 0.66);
    ctx.quadraticCurveTo(w * 0.9, h * 0.74, w, h * 0.6);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
  } else if (wallpaper === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#241b35');
    g.addColorStop(0.55, '#9d4c4c');
    g.addColorStop(1, '#e89e52');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,215,155,0.3)';
    for (let i = 0; i < 12; i++) {
      const y = h * 0.6 + i * 16;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (wallpaper === 'starfield') {
    ctx.fillStyle = '#0a0f1f';
    ctx.fillRect(0, 0, w, h);
    const rand = mulberry32(12);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
  } else if (wallpaper === 'blueprint') {
    ctx.fillStyle = '#183b66';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#07140b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#33d15e';
    ctx.font = '14px monospace';
    for (let x = 10; x < w; x += 24) {
      ctx.fillText('1010110', x, (x * 7) % (h - 60) + 20);
    }
  }

  // Retro Desktop icons
  const icons = [
    ['About', '#e3c574'],
    ['Projects', '#5fa8d3'],
    ['Skills', '#9ec1a3'],
    ['Contact', '#e29578'],
    ['Explorer', '#f2d388'],
  ];
  icons.forEach(([label, color], i) => {
    const ix = 26;
    const iy = 24 + i * 54;
    ctx.fillStyle = color;
    ctx.fillRect(ix, iy, 28, 22);
    ctx.strokeStyle = '#111';
    ctx.strokeRect(ix, iy, 28, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px sans-serif';
    ctx.fillText(label, ix - 4, iy + 36);
  });

  // Open miniature portfolio window preview
  ctx.fillStyle = '#c0c0c0';
  ctx.fillRect(140, 48, 300, 190);
  ctx.fillStyle = '#000080';
  ctx.fillRect(144, 52, 292, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('K A Pranav — Portfolio', 152, 67);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(146, 78, 288, 152);
  ctx.fillStyle = '#141a24';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('K A Pranav', 164, 114);
  ctx.fillStyle = '#4c5664';
  ctx.font = '12px sans-serif';
  ctx.fillText('Full Stack Developer', 164, 136);
  ctx.fillStyle = '#008080';
  ctx.fillRect(164, 156, 108, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('Click to Open PC', 174, 174);

  // Retro taskbar at bottom
  ctx.fillStyle = '#c0c0c0';
  ctx.fillRect(0, h - 28, w, 28);
  ctx.fillStyle = '#dfdfdf';
  ctx.fillRect(0, h - 28, w, 2);
  ctx.fillStyle = '#b4b4b4';
  ctx.fillRect(4, h - 24, 58, 20);
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('Start', 20, h - 10);
}

export function drawVerticalMonitorScreen(canvas: HTMLCanvasElement, pcOn: boolean) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (!pcOn) {
    ctx.fillStyle = '#090c10';
    ctx.fillRect(0, 0, w, h);
    return;
  }

  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1e232e';
  ctx.fillRect(0, 0, w, 28);
  ctx.fillStyle = '#9aa5b5';
  ctx.font = '11px monospace';
  ctx.fillText('portfolio.ts  —  Pranav', 14, 18);

  const lines: [string, string][] = [
    ['#c678dd', 'import * as THREE from "three";'],
    ['#c678dd', 'import { initRoom } from "./room";'],
    ['#5c6370', ''],
    ['#e5c07b', 'export function startPortfolio() {'],
    ['#61afef', '  const renderer = createRenderer();'],
    ['#98c379', '  const light = "golden-hour";'],
    ['#e06c75', '  const pc = buildGamingRig({'],
    ['#d19a66', '    gpu: "RTX 4090",'],
    ['#d19a66', '    ram: "64GB DDR5",'],
    ['#d19a66', '    os: "Workstation 98",'],
    ['#e06c75', '  });'],
    ['#5c6370', ''],
    ['#61afef', '  pc.onPower(() => {'],
    ['#98c379', '    playChime("startup");'],
    ['#98c379', '    bootDesktop();'],
    ['#61afef', '  });'],
    ['#e5c07b', '}'],
  ];

  ctx.font = '12px monospace';
  lines.forEach(([color, txt], idx) => {
    const y = 54 + idx * 21;
    ctx.fillStyle = '#4b5563';
    ctx.fillText(String(idx + 1).padStart(2, ' '), 8, y);
    ctx.fillStyle = color;
    ctx.fillText(txt, 34, y);
  });

  // Mini bottom terminal pane
  ctx.fillStyle = '#0c0e13';
  ctx.fillRect(0, h - 125, w, 125);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, h - 125, w, 1);
  ctx.fillStyle = '#73c991';
  ctx.font = '11px monospace';
  ctx.fillText('> npm run build', 12, h - 96);
  ctx.fillStyle = '#9aa5b5';
  ctx.fillText('vite v8 · built in 420ms', 12, h - 74);
  ctx.fillText('0 warnings · 60 FPS target', 12, h - 54);
  ctx.fillStyle = '#73c991';
  ctx.fillText('> ready_', 12, h - 30);
}
