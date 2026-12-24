import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalize(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  isColor: boolean,
  rx = 1,
  ry = 1,
  clamp = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!clamp) tex.repeat.set(rx, ry);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/** Deeply fissured bark with vertical cracks, knots & subtle moss near grooves. */
export function createDetailedBarkPBR(maxAniso: number, warmTint = false): PBRMapSet {
  const size = 512;
  const ac = document.createElement('canvas');
  const bc = document.createElement('canvas');
  const rc = document.createElement('canvas');
  ac.width = bc.width = rc.width = size;
  ac.height = bc.height = rc.height = size;
  const actx = ac.getContext('2d')!;
  const bctx = bc.getContext('2d')!;
  const rctx = rc.getContext('2d')!;
  const rand = mulberry32(warmTint ? 717 : 313);

  actx.fillStyle = warmTint ? '#4b3629' : '#3a2d24';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#7c7c7c';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dcdcdc';
  rctx.fillRect(0, 0, size, size);

  // Vertical bark ridges and deep dark fissures
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 40 + rand() * 140;
    const w = 2 + rand() * 7;
    const isCrack = rand() > 0.48;
    const moss = !isCrack && rand() > 0.88;
    if (moss) {
      actx.fillStyle = 'rgba(72,92,48,0.28)';
      bctx.fillStyle = 'rgba(155,155,155,0.35)';
      rctx.fillStyle = 'rgba(245,245,245,0.5)';
    } else if (isCrack) {
      actx.fillStyle = `rgba(18,12,8,${0.32 + rand() * 0.35})`;
      bctx.fillStyle = `rgba(20,20,20,${0.55 + rand() * 0.3})`;
      rctx.fillStyle = 'rgba(250,250,250,0.45)';
    } else {
      actx.fillStyle = warmTint
        ? `rgba(116,86,66,${0.22 + rand() * 0.2})`
        : `rgba(92,76,62,${0.22 + rand() * 0.18})`;
      bctx.fillStyle = `rgba(218,218,218,${0.38 + rand() * 0.25})`;
      rctx.fillStyle = 'rgba(195,195,195,0.4)';
    }
    actx.beginPath();
    actx.ellipse(x, y, w * 0.6, h * 0.5, (rand() - 0.5) * 0.08, 0, Math.PI * 2);
    actx.fill();
    bctx.beginPath();
    bctx.ellipse(x, y, w * 0.55, h * 0.5, (rand() - 0.5) * 0.08, 0, Math.PI * 2);
    bctx.fill();
    rctx.fillRect(x - w * 0.5, y - h * 0.4, w, h * 0.8);
  }
  // Subtle horizontal sakura lenticels for authentic cherry bark
  if (warmTint) {
    for (let i = 0; i < 95; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = 14 + rand() * 34;
      actx.fillStyle = 'rgba(138,104,84,0.34)';
      actx.fillRect(x, y, w, 2);
      bctx.fillStyle = 'rgba(180,180,180,0.35)';
      bctx.fillRect(x, y, w, 2);
    }
  }
  // Natural knots
  for (let k = 0; k < 5; k++) {
    const kx = 40 + rand() * (size - 80);
    const ky = 40 + rand() * (size - 80);
    const g = actx.createRadialGradient(kx, ky, 2, kx, ky, 18);
    g.addColorStop(0, 'rgba(18,10,6,0.72)');
    g.addColorStop(0.6, 'rgba(54,36,24,0.35)');
    g.addColorStop(1, 'rgba(54,36,24,0)');
    actx.fillStyle = g;
    actx.beginPath();
    actx.ellipse(kx, ky, 18, 12, rand() * 0.4, 0, Math.PI * 2);
    actx.fill();
  }

  return {
    map: finalize(ac, maxAniso, true, 2, 3),
    bumpMap: finalize(bc, maxAniso, false, 2, 3),
    roughnessMap: finalize(rc, maxAniso, false, 2, 3),
  };
}

/** Alpha-tested botanical foliage card textures (zero spherical blobs!). */
export function createFoliageCardTexture(
  kind: 'sakura' | 'maple' | 'pine' | 'bamboo',
  maxAniso: number
): THREE.CanvasTexture {
  const size = kind === 'sakura' ? 512 : 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(kind === 'sakura' ? 11 : kind === 'maple' ? 22 : kind === 'pine' ? 33 : 44);
  const sc = size / 256;
  ctx.scale(sc, sc);

  // Delicate branching woody twig
  ctx.strokeStyle = kind === 'bamboo' ? '#4d6131' : '#3a2a1e';
  ctx.lineWidth = kind === 'sakura' ? 3.2 : 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 244);
  ctx.quadraticCurveTo(118, 152, 130, 32);
  ctx.stroke();

  if (kind === 'sakura') {
    // Secondary fine side twigs with cherry bark warmth
    ctx.strokeStyle = '#473026';
    ctx.lineWidth = 1.9;
    [
      [124, 186, 62, 138],
      [125, 166, 192, 122],
      [126, 118, 66, 78],
      [127, 102, 188, 66],
    ].forEach(([x0, y0, x1, y1]) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 8, x1, y1);
      ctx.stroke();
    });

    const drawBlossom = (cx: number, cy: number, r: number, depth: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rand() * Math.PI * 2);

      // Soft inner shadow behind blossom cluster for depth
      const petalBase = depth < 0.4 ? '#d98fa7' : depth < 0.75 ? '#f5c2d2' : '#ffe9f0';
      const petalEdge = depth < 0.4 ? '#f2b8cb' : depth < 0.75 ? '#fff0f5' : '#ffffff';
      const coreTint = depth < 0.4 ? '#a34062' : '#c94f75';

      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p / 5) * Math.PI * 2);
        const pg = ctx.createRadialGradient(0, -r * 0.16, r * 0.08, 0, -r * 0.55, r * 0.72);
        pg.addColorStop(0, coreTint);
        pg.addColorStop(0.28, petalBase);
        pg.addColorStop(1, petalEdge);
        ctx.fillStyle = pg;
        // Authentic notched sakura petal silhouette
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.08);
        ctx.bezierCurveTo(-r * 0.52, -r * 0.25, -r * 0.58, -r * 0.92, -r * 0.14, -r * 1.0);
        ctx.lineTo(0, -r * 0.84);
        ctx.lineTo(r * 0.14, -r * 1.0);
        ctx.bezierCurveTo(r * 0.58, -r * 0.92, r * 0.52, -r * 0.25, 0, -r * 0.08);
        ctx.fill();
        ctx.restore();
      }

      // Delicate golden stamen dots around warm center
      ctx.fillStyle = '#992d52';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd573';
      for (let st = 0; st < 6; st++) {
        const sa = (st / 6) * Math.PI * 2 + rand() * 0.3;
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * r * 0.24, Math.sin(sa) * r * 0.24, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    // Unopened deep-rose cherry buds along outer tips
    for (let b = 0; b < 14; b++) {
      const ang = rand() * Math.PI * 2;
      const dist = 62 + rand() * 44;
      const bx = 128 + Math.cos(ang) * dist;
      const by = 120 + Math.sin(ang) * dist * 0.9;
      ctx.fillStyle = '#c85a7e';
      ctx.beginPath();
      ctx.ellipse(bx, by, 3.2, 5.2, ang, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back-layer shaded blossoms -> mid-layer -> sunlit foreground blossoms
    for (let i = 0; i < 58; i++) {
      const depth = i / 58;
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.7) * (depth < 0.4 ? 76 : 94);
      const cx = 128 + Math.cos(ang) * dist;
      const cy = 120 + Math.sin(ang) * dist * 0.9;
      const r = 9.5 + rand() * 11.5;
      drawBlossom(cx, cy, r, depth);
    }
  } else if (kind === 'maple') {
    const colors = ['#9e2818', '#bf3e1f', '#d96b27', '#7f1f14', '#e38a34'];
    for (let i = 0; i < 38; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.72) * 88;
      const cx = 128 + Math.cos(ang) * dist;
      const cy = 124 + Math.sin(ang) * dist * 0.9;
      const s = 14 + rand() * 16;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rand() * Math.PI * 2);
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      // 5-lobed star maple leaf
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      for (let l = -2; l <= 2; l++) {
        const la = l * 0.56 - Math.PI / 2;
        const len = s * (1 - Math.abs(l) * 0.16);
        ctx.lineTo(Math.cos(la - 0.14) * len * 0.38, Math.sin(la - 0.14) * len * 0.38);
        ctx.lineTo(Math.cos(la) * len, Math.sin(la) * len);
        ctx.lineTo(Math.cos(la + 0.14) * len * 0.38, Math.sin(la + 0.14) * len * 0.38);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (kind === 'pine') {
    const colors = ['#1e3823', '#27492b', '#335933', '#162b1a'];
    for (let i = 0; i < 120; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.85) * 44;
      const cx = 128 + Math.cos(ang) * dist;
      const cy = 128 + Math.sin(ang) * dist;
      const nAng = Math.atan2(cy - 128, cx - 128) + (rand() - 0.5) * 0.65;
      const len = 36 + rand() * 44;
      ctx.strokeStyle = colors[Math.floor(rand() * colors.length)];
      ctx.lineWidth = 3.2 + rand() * 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(nAng) * len, cy + Math.sin(nAng) * len);
      ctx.stroke();
    }
  } else {
    // Slender lance-shaped bamboo leaves
    const colors = ['#385c2d', '#4c7538', '#2a4722', '#648543'];
    for (let i = 0; i < 24; i++) {
      const bx = 128 + (rand() - 0.5) * 56;
      const by = 80 + rand() * 110;
      const ang = (rand() - 0.5) * 2.2 - Math.PI / 2;
      const len = 46 + rand() * 42;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -10, len, 0);
      ctx.quadraticCurveTo(len * 0.45, 10, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  return finalize(c, maxAniso, true, 1, 1, true);
}

/** Weathered granite/basalt rock PBR with cracks, lichen & mossy flecks. */
export function createRockPBR(maxAniso: number): PBRMapSet {
  const size = 512;
  const ac = document.createElement('canvas');
  const bc = document.createElement('canvas');
  const rc = document.createElement('canvas');
  ac.width = bc.width = rc.width = size;
  ac.height = bc.height = rc.height = size;
  const actx = ac.getContext('2d')!;
  const bctx = bc.getContext('2d')!;
  const rctx = rc.getContext('2d')!;
  const rand = mulberry32(821);

  actx.fillStyle = '#5e6261';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d4d4d4';
  rctx.fillRect(0, 0, size, size);

  // Broad weathered stone patches (grey, warm brown-grey, lichen moss)
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 44;
    const t = rand();
    actx.fillStyle =
      t < 0.35
        ? 'rgba(72,74,72,0.34)'
        : t < 0.65
          ? 'rgba(116,112,102,0.28)'
          : t < 0.85
            ? 'rgba(92,82,68,0.26)'
            : 'rgba(74,94,54,0.26)';
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
    const bv = Math.floor(80 + rand() * 105);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.3)`;
    bctx.beginPath();
    bctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    bctx.fill();
    const rv = Math.floor(175 + rand() * 68);
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
    rctx.fillRect(x - r * 0.5, y - r * 0.5, r, r);
  }
  // Fine mineral pitting & speckle
  for (let i = 0; i < 5500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const bright = rand() > 0.5;
    actx.fillStyle = bright ? 'rgba(210,208,200,0.08)' : 'rgba(26,28,28,0.12)';
    actx.fillRect(x, y, 2, 2);
    bctx.fillStyle = bright ? 'rgba(235,235,235,0.28)' : 'rgba(25,25,25,0.3)';
    bctx.fillRect(x, y, 2, 2);
  }
  // Sharp fractured cracks
  for (let k = 0; k < 22; k++) {
    let x = rand() * size;
    let y = rand() * size;
    actx.strokeStyle = 'rgba(22,22,20,0.48)';
    bctx.strokeStyle = 'rgba(12,12,12,0.72)';
    actx.lineWidth = bctx.lineWidth = 1.4 + rand() * 1.4;
    actx.beginPath();
    bctx.beginPath();
    actx.moveTo(x, y);
    bctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rand() - 0.5) * 44;
      y += (rand() - 0.5) * 44;
      actx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    actx.stroke();
    bctx.stroke();
  }

  return {
    map: finalize(ac, maxAniso, true, 2, 2),
    bumpMap: finalize(bc, maxAniso, false, 2, 2),
    roughnessMap: finalize(rc, maxAniso, false, 2, 2),
  };
}

/** Realistic overlapping Japanese Kawara ceramic roof tile PBR. */
export function createKawaraTilePBR(maxAniso: number): PBRMapSet {
  const size = 512;
  const ac = document.createElement('canvas');
  const bc = document.createElement('canvas');
  const rc = document.createElement('canvas');
  ac.width = bc.width = rc.width = size;
  ac.height = bc.height = rc.height = size;
  const actx = ac.getContext('2d')!;
  const bctx = bc.getContext('2d')!;
  const rctx = rc.getContext('2d')!;
  const rand = mulberry32(412);

  actx.fillStyle = '#293038';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#888888';
  rctx.fillRect(0, 0, size, size);

  const cols = 16;
  const rows = 8;
  const tw = size / cols;
  const th = size / rows;
  for (let ry = 0; ry < rows; ry++) {
    for (let cx = 0; cx < cols; cx++) {
      const x = cx * tw;
      const y = ry * th;
      const shade = 38 + Math.floor(rand() * 18);
      const g = actx.createLinearGradient(x, 0, x + tw, 0);
      g.addColorStop(0, `rgb(${shade - 12},${shade - 10},${shade - 4})`);
      g.addColorStop(0.5, `rgb(${shade + 16},${shade + 19},${shade + 25})`);
      g.addColorStop(1, `rgb(${shade - 14},${shade - 12},${shade - 6})`);
      actx.fillStyle = g;
      actx.fillRect(x, y, tw, th);
      // Horizontal lip overlap shadow
      actx.fillStyle = 'rgba(0,0,0,0.42)';
      actx.fillRect(x, y + th - 5, tw, 5);
      // Subtle moss/weathering on random tiles
      if (rand() > 0.8) {
        actx.fillStyle = 'rgba(72,88,52,0.22)';
        actx.fillRect(x + 2, y + th - 14, tw - 4, 12);
      }

      const bg = bctx.createLinearGradient(x, 0, x + tw, 0);
      bg.addColorStop(0, '#222');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1, '#1c1c1c');
      bctx.fillStyle = bg;
      bctx.fillRect(x, y, tw, th);
      bctx.fillStyle = '#141414';
      bctx.fillRect(x, y + th - 5, tw, 5);

      const rv = 105 + Math.floor(rand() * 68);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, tw, th);
    }
  }

  return {
    map: finalize(ac, maxAniso, true, 3, 2),
    bumpMap: finalize(bc, maxAniso, false, 3, 2),
    roughnessMap: finalize(rc, maxAniso, false, 3, 2),
  };
}

/** Traditional woven tatami mat texture with dark cloth heri border. */
export function createTatamiTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b9a86c';
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(905);
  for (let y = 0; y < size; y += 2) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,246,204,0.14)' : 'rgba(110,94,50,0.14)';
    ctx.fillRect(0, y, size, 1.5);
  }
  // Traditional dark indigo/olive heri border trim
  ctx.fillStyle = '#263028';
  ctx.fillRect(0, 0, size, 10);
  ctx.fillRect(0, size - 10, size, 10);
  ctx.fillRect(0, 0, 6, size);
  ctx.fillRect(size - 6, 0, 6, size);
  return finalize(c, maxAniso, true, 2, 2);
}

/** Translucent warm washi shoji paper with wooden kumiko lattice. */
export function createShojiPaperTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff3d4';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle rice paper fibers
  const rand = mulberry32(303);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = 'rgba(220,196,154,0.22)';
    ctx.fillRect(rand() * 256, rand() * 256, 4 + rand() * 14, 1);
  }
  ctx.strokeStyle = '#3b281c';
  ctx.lineWidth = 6;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  return finalize(c, maxAniso, true, 1, 1, true);
}

/** Detailed Kohaku / Sanke / Yamabuki Koi fish scale textures. */
export function createKoiTexture(variant: 'kohaku' | 'sanke' | 'gold', maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(variant === 'kohaku' ? 10 : variant === 'sanke' ? 20 : 30);

  ctx.fillStyle = variant === 'gold' ? '#f5b83d' : '#f7f2ea';
  ctx.fillRect(0, 0, 256, 128);

  if (variant !== 'gold') {
    // Organic vermilion-orange hi patches
    ctx.fillStyle = '#e84a20';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(26 + i * 38 + (rand() - 0.5) * 14, 64 + (rand() - 0.5) * 34, 22 + rand() * 16, 18 + rand() * 14, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
    if (variant === 'sanke') {
      // Sumi black accent spots
      ctx.fillStyle = '#1b1d20';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.ellipse(rand() * 256, 20 + rand() * 88, 6 + rand() * 9, 5 + rand() * 7, rand(), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Subtle overlapping fish scales
  ctx.strokeStyle = variant === 'gold' ? 'rgba(180,120,20,0.28)' : 'rgba(60,40,30,0.14)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 128; y += 10) {
    for (let x = ((y / 10) % 2) * 6; x < 256; x += 12) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return finalize(c, maxAniso, true, 1, 1, true);
}

/** Alpha-masked delicate cherry blossom petal sprite. */
export function createPetalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);
  const g = ctx.createRadialGradient(32, 34, 2, 32, 32, 26);
  g.addColorStop(0, '#fff4f7');
  g.addColorStop(0.55, '#ffc2d6');
  g.addColorStop(1, '#f295b5');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(32, 56);
  ctx.bezierCurveTo(10, 44, 8, 16, 26, 10);
  ctx.lineTo(32, 18);
  ctx.lineTo(38, 10);
  ctx.bezierCurveTo(56, 16, 54, 44, 32, 56);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial mist wisp texture for pond & morning valley haze. */
export function createMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(242,246,250,0.52)');
  g.addColorStop(0.5, 'rgba(232,238,245,0.2)');
  g.addColorStop(1, 'rgba(232,238,245,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
