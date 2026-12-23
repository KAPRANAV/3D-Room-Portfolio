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
  // Natural European white oak palette with subtle warm-to-neutral plank shift
  const tones = ['#7d6044', '#72563b', '#87694b', '#6d5137', '#7f6246', '#765a3f', '#694e35', '#836548'];

  aCtx.fillStyle = '#251a10';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dedede';
  rCtx.fillRect(0, 0, size, size);

  for (let row = 0; row < planksY; row++) {
    const y = row * plankH;
    const offset = Math.floor((rand() * size) / 2);
    const segments = [0, 0.46 + (rand() - 0.5) * 0.22, 1];
    for (let s = 0; s < segments.length - 1; s++) {
      const startX = (segments[s] * size + offset) % size;
      const w = (segments[s + 1] - segments[s]) * size;
      const drawPlank = (px: number, pw: number) => {
        const base = tones[Math.floor(rand() * tones.length)];
        aCtx.fillStyle = base;
        aCtx.fillRect(px + 2, y + 2, pw - 4, plankH - 4);

        // Subtle plank edge micro-bevel shading for physical seam separation
        const edgeGrad = aCtx.createLinearGradient(0, y + 2, 0, y + plankH - 2);
        edgeGrad.addColorStop(0, 'rgba(32,22,12,0.16)');
        edgeGrad.addColorStop(0.05, 'rgba(255,244,225,0.06)');
        edgeGrad.addColorStop(0.95, 'rgba(0,0,0,0)');
        edgeGrad.addColorStop(1, 'rgba(28,18,10,0.18)');
        aCtx.fillStyle = edgeGrad;
        aCtx.fillRect(px + 2, y + 2, pw - 4, plankH - 4);

        const roughVal = Math.floor(136 + rand() * 44);
        rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        rCtx.fillRect(px + 2, y + 2, pw - 4, plankH - 4);

        bCtx.fillStyle = '#c2c2c2';
        bCtx.fillRect(px + 2, y + 2, pw - 4, plankH - 4);

        // Fine oak grain lines & open pores
        for (let g = 0; g < 52; g++) {
          const gy = y + 3 + rand() * (plankH - 6);
          const alpha = 0.04 + rand() * 0.09;
          aCtx.strokeStyle = rand() > 0.42 ? `rgba(40,26,14,${alpha})` : `rgba(176,144,106,${alpha * 0.85})`;
          aCtx.lineWidth = 0.7 + rand() * 1.4;
          aCtx.beginPath();
          aCtx.moveTo(px + 2, gy);
          aCtx.bezierCurveTo(
            px + pw * 0.33,
            gy + (rand() - 0.5) * 7,
            px + pw * 0.66,
            gy + (rand() - 0.5) * 7,
            px + pw - 2,
            gy + (rand() - 0.5) * 3
          );
          aCtx.stroke();

          bCtx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(55,55,55,0.09)';
          bCtx.lineWidth = 0.9;
          bCtx.stroke();
        }
        // Subtle fine horizontal pores
        for (let p = 0; p < 28; p++) {
          const ppx = px + 4 + rand() * Math.max(2, pw - 14);
          const ppy = y + 4 + rand() * (plankH - 8);
          aCtx.fillStyle = 'rgba(34,22,12,0.14)';
          aCtx.fillRect(ppx, ppy, 5 + rand() * 10, 0.8);
          rCtx.fillStyle = 'rgba(210,210,210,0.45)';
          rCtx.fillRect(ppx, ppy, 5 + rand() * 10, 1);
        }
        // Occasional subtle knot
        if (rand() > 0.74) {
          const kx = px + pw * (0.2 + rand() * 0.6);
          const ky = y + plankH * (0.28 + rand() * 0.44);
          const grad = aCtx.createRadialGradient(kx, ky, 1, kx, ky, 11);
          grad.addColorStop(0, 'rgba(34,21,11,0.52)');
          grad.addColorStop(0.55, 'rgba(58,38,22,0.18)');
          grad.addColorStop(1, 'rgba(38,24,12,0)');
          aCtx.fillStyle = grad;
          aCtx.beginPath();
          aCtx.ellipse(kx, ky, 13, 6.5, (rand() - 0.5) * 0.2, 0, Math.PI * 2);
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

export function createWalnutTextures(maxAniso: number, repeatX = 1, repeatY = 1) {
  const size = 512;
  const [albedoC, aCtx] = createCanvas(size, size);
  const [bumpC, bCtx] = createCanvas(size, size);
  const [roughC, rCtx] = createCanvas(size, size);
  const rand = mulberry32(99);

  // Rich natural American black walnut base
  aCtx.fillStyle = '#533926';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, size, size);

  // Subtle vertical warm/cool wood density bands
  for (let b = 0; b < 24; b++) {
    const by = (b / 24) * size;
    const bh = 12 + rand() * 34;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(98,66,42,0.12)' : 'rgba(34,21,13,0.12)';
    aCtx.fillRect(0, by, size, bh);
  }

  // Cathedral grain fibers + open pore relief
  for (let i = 0; i < 240; i++) {
    const y = rand() * size;
    const dark = rand() > 0.36;
    const alpha = 0.06 + rand() * 0.14;
    const lw = 0.7 + rand() * 2.6;
    const c1 = (rand() - 0.5) * 18;
    const c2 = (rand() - 0.5) * 18;

    aCtx.strokeStyle = dark ? `rgba(28,17,10,${alpha})` : `rgba(128,90,58,${alpha * 0.85})`;
    aCtx.lineWidth = lw;
    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.bezierCurveTo(size * 0.33, y + c1, size * 0.66, y + c2, size, y);
    aCtx.stroke();

    bCtx.strokeStyle = dark ? 'rgba(55,55,55,0.22)' : 'rgba(185,185,185,0.14)';
    bCtx.lineWidth = Math.max(0.8, lw * 0.7);
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.bezierCurveTo(size * 0.33, y + c1, size * 0.66, y + c2, size, y);
    bCtx.stroke();

    const rv = dark ? 178 : 138;
    rCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.28)`;
    rCtx.lineWidth = Math.max(0.8, lw * 0.8);
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.bezierCurveTo(size * 0.33, y + c1, size * 0.66, y + c2, size, y);
    rCtx.stroke();
  }

  // Fine walnut pore flecks
  for (let p = 0; p < 900; p++) {
    const px = rand() * size;
    const py = rand() * size;
    const pw = 3 + rand() * 11;
    aCtx.fillStyle = 'rgba(26,15,9,0.2)';
    aCtx.fillRect(px, py, pw, 0.9);
    bCtx.fillStyle = 'rgba(40,40,40,0.32)';
    bCtx.fillRect(px, py, pw, 0.9);
  }

  return {
    map: finalizeTexture(albedoC, maxAniso, { isColor: true, repeatX, repeatY }),
    bumpMap: finalizeTexture(bumpC, maxAniso, { isColor: false, repeatX, repeatY }),
    roughnessMap: finalizeTexture(roughC, maxAniso, { isColor: false, repeatX, repeatY }),
  };
}

export function createWalnutTexture(maxAniso: number, repeatX = 1, repeatY = 1) {
  return createWalnutTextures(maxAniso, repeatX, repeatY).map;
}

export function createPlasterTextures(maxAniso: number, colorHex = '#d9d2c7') {
  const size = 512;
  const [albedoC, aCtx] = createCanvas(size, size);
  const [bumpC, bCtx] = createCanvas(size, size);
  const [roughC, rCtx] = createCanvas(size, size);
  const rand = mulberry32(1337);

  aCtx.fillStyle = colorHex;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, size, size);

  // Broad soft troweled tonal variation so walls never look flat
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 28 + rand() * 68;
    const grad = aCtx.createRadialGradient(x, y, 2, x, y, r);
    const light = rand() > 0.5;
    grad.addColorStop(0, light ? 'rgba(255,252,246,0.045)' : 'rgba(95,86,74,0.045)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = grad;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    const rv = light ? 210 : 240;
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.08)`;
    rCtx.beginPath();
    rCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine matte roller-stipple drywall grain
  for (let i = 0; i < 7500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 3.0;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,252,246,0.025)' : 'rgba(84,76,66,0.025)';
    aCtx.fillRect(x, y, r, r);

    const bv = Math.floor(110 + rand() * 38);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(albedoC, maxAniso, { isColor: true, repeatX: 2, repeatY: 1 }),
    bumpMap: finalizeTexture(bumpC, maxAniso, { isColor: false, repeatX: 2, repeatY: 1 }),
    roughnessMap: finalizeTexture(roughC, maxAniso, { isColor: false, repeatX: 2, repeatY: 1 }),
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

export function createFabricTextures(
  maxAniso: number,
  baseHex: string,
  lineHex: string,
  options?: { repeatX?: number; repeatY?: number; pitch?: number; seed?: number }
) {
  const size = 512;
  const [albedoC, aCtx] = createCanvas(size, size);
  const [bumpC, bCtx] = createCanvas(size, size);
  const [roughC, rCtx] = createCanvas(size, size);
  const rand = mulberry32(options?.seed ?? 303);
  const pitch = options?.pitch ?? 6;
  const rx = options?.repeatX ?? 4;
  const ry = options?.repeatY ?? 4;

  aCtx.fillStyle = baseHex;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e6e6e6';
  rCtx.fillRect(0, 0, size, size);

  // Subtle organic dye mottling so woven cloth looks natural, not flat
  for (let i = 0; i < 70; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 48;
    const g = aCtx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(255,255,255,0.038)' : 'rgba(0,0,0,0.04)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Alternating warp & weft yarn pattern
  for (let y = 0; y < size; y += pitch) {
    const rowJitter = (rand() - 0.5) * 0.06;
    aCtx.fillStyle = lineHex;
    aCtx.globalAlpha = 0.14 + rowJitter;
    aCtx.fillRect(0, y, size, Math.max(1.5, pitch * 0.42));
    bCtx.fillStyle = 'rgba(215,215,215,0.34)';
    bCtx.fillRect(0, y, size, Math.max(1.5, pitch * 0.42));
    rCtx.fillStyle = 'rgba(235,235,235,0.45)';
    rCtx.fillRect(0, y, size, Math.max(1.5, pitch * 0.42));
  }
  for (let x = 0; x < size; x += pitch) {
    const colJitter = (rand() - 0.5) * 0.06;
    aCtx.fillStyle = lineHex;
    aCtx.globalAlpha = 0.12 + colJitter;
    aCtx.fillRect(x, 0, Math.max(1.5, pitch * 0.4), size);
    bCtx.fillStyle = 'rgba(65,65,65,0.3)';
    bCtx.fillRect(x, 0, Math.max(1.5, pitch * 0.4), size);
  }
  aCtx.globalAlpha = 1;

  // Fine slub threads for tactile linen/cotton realism
  for (let s = 0; s < 320; s++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const len = 10 + rand() * 34;
    const horiz = rand() > 0.5;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    if (horiz) aCtx.fillRect(sx, sy, len, 1);
    else aCtx.fillRect(sx, sy, 1, len);
  }

  return {
    map: finalizeTexture(albedoC, maxAniso, { isColor: true, repeatX: rx, repeatY: ry }),
    bumpMap: finalizeTexture(bumpC, maxAniso, { isColor: false, repeatX: rx, repeatY: ry }),
    roughnessMap: finalizeTexture(roughC, maxAniso, { isColor: false, repeatX: rx, repeatY: ry }),
  };
}

export function createFabricTexture(maxAniso: number, baseHex: string, lineHex: string) {
  return createFabricTextures(maxAniso, baseHex, lineHex).map;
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

let cachedPortraitImg: HTMLImageElement | null = null;

export function preloadMonitorPortrait(onLoad: () => void) {
  if (cachedPortraitImg && cachedPortraitImg.complete && cachedPortraitImg.naturalWidth > 0) {
    onLoad();
    return;
  }
  const img = new Image();
  img.onload = () => {
    cachedPortraitImg = img;
    onLoad();
  };
  img.src = '/pranav-portrait.jpg';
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

  // Open miniature About Me window preview
  ctx.fillStyle = '#c4c2bd';
  ctx.fillRect(118, 36, 356, 214);
  // Subtle bevel edges
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(118, 36, 356, 2);
  ctx.fillRect(118, 36, 2, 214);
  ctx.fillStyle = '#555555';
  ctx.fillRect(118, 248, 356, 2);
  ctx.fillRect(472, 36, 2, 214);
  // Title bar
  ctx.fillStyle = '#14335e';
  ctx.fillRect(122, 40, 348, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('About Me — K A Pranav', 130, 55);
  // Window buttons
  ctx.fillStyle = '#c4c2bd';
  ctx.fillRect(450, 44, 16, 14);
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('×', 455, 55);
  // Body surface
  ctx.fillStyle = '#f8f7f4';
  ctx.fillRect(124, 66, 344, 178);
  // Portrait placeholder frame (overdrawn by loaded portrait image if available)
  ctx.fillStyle = '#dedbd4';
  ctx.fillRect(138, 82, 72, 76);
  ctx.strokeStyle = '#8b8882';
  ctx.strokeRect(138, 82, 72, 76);
  if (cachedPortraitImg && cachedPortraitImg.complete && cachedPortraitImg.naturalWidth > 0) {
    ctx.drawImage(cachedPortraitImg, 139, 83, 70, 74);
  }
  // About Me text lines
  ctx.fillStyle = '#17191d';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('K A Pranav', 224, 100);
  ctx.fillStyle = '#4e545e';
  ctx.font = '11px sans-serif';
  ctx.fillText('Developer · Designer · Builder', 224, 118);
  ctx.fillStyle = '#6c727d';
  ctx.font = '10px sans-serif';
  ctx.fillText('Kerala, India', 224, 134);
  // Divider
  ctx.fillStyle = '#d4d1c9';
  ctx.fillRect(138, 170, 316, 1);
  // Bio copy
  ctx.fillStyle = '#2d3138';
  ctx.font = '10.5px sans-serif';
  ctx.fillText('I build interactive web experiences, clean UI systems,', 138, 188);
  ctx.fillText('and 3D worlds right in the browser.', 138, 203);
  // Open button
  ctx.fillStyle = '#1c4478';
  ctx.fillRect(138, 214, 96, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10.5px sans-serif';
  ctx.fillText('Open Desktop', 150, 229);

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
