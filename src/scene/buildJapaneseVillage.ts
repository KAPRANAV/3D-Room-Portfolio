import * as THREE from 'three';

export interface JapaneseVillageRefs {
  group: THREE.Group;
  cottageWindowMats: THREE.MeshStandardMaterial[];
  pondMat: THREE.MeshStandardMaterial;
  villageSmoke: THREE.Mesh[];
  update: (dt: number, elapsed: number, inLabOrArena: boolean) => void;
  dispose: () => void;
}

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

/** Deterministic valley ground height function shared by terrain, houses, trees, grass, and animals. */
function getGroundHeight(x: number, z: number): number {
  const distOut = Math.max(0, -6.2 - x);
  const gentleRoll =
    Math.sin(x * 0.11 + 0.4) * 0.42 +
    Math.cos(z * 0.12 - 0.3) * 0.36 +
    Math.sin((x + z) * 0.065) * 0.28;
  // Gentle upward slope toward the distant village & mountains
  const slopeUp = Math.pow(Math.max(0, distOut - 8) * 0.036, 1.35) * 1.15;
  // Keep foreground pasture near pond smooth and level
  const pondDist = Math.hypot((x + 11.4) / 3.8, (z - 2.6) / 2.9);
  const pondDip = pondDist < 1.0 ? -(1 - pondDist * pondDist) * 0.48 : 0;
  const nearWallFlat = THREE.MathUtils.clamp((distOut - 0.8) / 4.5, 0, 1);
  return -0.25 + (gentleRoll * nearWallFlat) + slopeUp + pondDip;
}

function createMeadowTexture(maxAniso: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#4f7a38';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  const rand = mulberry32(733);
  // Broad lush color patches (mossy green, sunlit clover, warm sage)
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 54;
    const tone = rand();
    ctx.fillStyle =
      tone < 0.35
        ? 'rgba(92,138,54,0.34)'
        : tone < 0.7
          ? 'rgba(62,102,42,0.32)'
          : 'rgba(116,148,66,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine grass blade stippling
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 7;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(128,170,74,0.45)' : 'rgba(42,70,28,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3, y - len);
    ctx.stroke();

    bctx.fillStyle = rand() > 0.5 ? 'rgba(210,210,210,0.4)' : 'rgba(45,45,45,0.4)';
    bctx.fillRect(x, y, 2, 3);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(4, Math.max(1, maxAniso));

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 16);
  bumpMap.anisotropy = Math.min(4, Math.max(1, maxAniso));

  return { map, bumpMap };
}

function createFujiTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Vertical gradient: forested foothills -> volcanic slate rock -> crisp snow cap
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#f4f7fc'); // Peak snow
  g.addColorStop(0.24, '#e9eff8');
  g.addColorStop(0.36, '#586278'); // Upper basalt scree
  g.addColorStop(0.58, '#465264');
  g.addColorStop(0.76, '#394f3c'); // Sub-alpine treeline
  g.addColorStop(1.0, '#2e4a2f'); // Deep cedar forest base
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(2026);
  // Realistic vertical volcanic gullies and jagged snow fingers down the slopes
  for (let x = 0; x < w; x += 4) {
    const snowEdge = 0.25 + Math.sin(x * 0.085) * 0.065 + Math.sin(x * 0.23) * 0.032 + (rand() - 0.5) * 0.04;
    const ey = snowEdge * h;
    const sg = ctx.createLinearGradient(x, 0, x, ey + 28);
    sg.addColorStop(0, 'rgba(255,255,255,0.95)');
    sg.addColorStop(0.75, 'rgba(232,240,252,0.88)');
    sg.addColorStop(1, 'rgba(205,218,238,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x, 0, 5, ey + 28);

    // Subtle ridge striations on the rocky cone
    ctx.fillStyle = rand() > 0.5 ? 'rgba(20,26,38,0.14)' : 'rgba(130,145,170,0.1)';
    ctx.fillRect(x, ey, 3, h - ey);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  return tex;
}

function createBarkTextures(maxAniso: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#3f2e24';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  const rand = mulberry32(911);
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 24 + rand() * 70;
    const w = 2 + rand() * 5;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? 'rgba(22,15,10,0.45)' : 'rgba(110,85,66,0.32)';
    ctx.fillRect(x, y, w, h);
    bctx.fillStyle = dark ? 'rgba(25,25,25,0.6)' : 'rgba(225,225,225,0.45)';
    bctx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(4, Math.max(1, maxAniso));

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 3);
  bumpMap.anisotropy = Math.min(4, Math.max(1, maxAniso));

  return { map, bumpMap };
}

function createFoliageTextures(
  palette: [string, string, string, string],
  seed: number,
  maxAniso: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, size, size);

  const rand = mulberry32(seed);
  for (let i = 0; i < 380; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 5 + rand() * 10;
    const ry = 3 + rand() * 7;
    const ang = rand() * Math.PI * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = palette[1 + Math.floor(rand() * 3)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    bctx.save();
    bctx.translate(x, y);
    bctx.rotate(ang);
    bctx.fillStyle = rand() > 0.4 ? 'rgba(230,230,230,0.45)' : 'rgba(35,35,35,0.4)';
    bctx.beginPath();
    bctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(4, Math.max(1, maxAniso));

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = Math.min(4, Math.max(1, maxAniso));

  return { map, bumpMap };
}

function createKawaraRoofTexture(maxAniso: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#2b323d';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 24) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, y, size, 3);
    bctx.fillStyle = '#303030';
    bctx.fillRect(0, y, size, 3);
  }
  for (let x = 0; x < size; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.24)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, size);

    const bg = bctx.createLinearGradient(x, 0, x + 16, 0);
    bg.addColorStop(0, '#404040');
    bg.addColorStop(0.5, '#d8d8d8');
    bg.addColorStop(1, '#383838');
    bctx.fillStyle = bg;
    bctx.fillRect(x, 0, 16, size);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(4, Math.max(1, maxAniso));

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  bumpMap.anisotropy = Math.min(4, Math.max(1, maxAniso));

  return { map, bumpMap };
}

function createShojiTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff0cc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#3b281c';
  ctx.lineWidth = 4;
  for (let x = 0; x <= 128; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  return tex;
}

function createWoolTextures(maxAniso: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;
  ctx.fillStyle = '#efe9de';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);
  const rand = mulberry32(612);
  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 11;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(255,252,244,0.58)' : 'rgba(204,193,174,0.52)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    bctx.fillStyle = rand() > 0.45 ? 'rgba(235,235,235,0.62)' : 'rgba(55,55,55,0.55)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bctx.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(4, Math.max(1, maxAniso));
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = Math.min(4, Math.max(1, maxAniso));
  return { map, bumpMap };
}

function createYakisugiTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b2b20';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(319);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = rand() > 0.5 ? '#483526' : '#302218';
    ctx.fillRect(x, 0, 15, 256);
    ctx.fillStyle = 'rgba(12,8,5,0.55)';
    ctx.fillRect(x + 15, 0, 1, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  return tex;
}

/** Multi-blade crossed grass tuft geometry with natural outward bend (1 draw call via InstancedMesh). */
function createGrassTuftGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const norm: number[] = [];
  const bladeCount = 3;
  for (let i = 0; i < bladeCount; i++) {
    const ang = (i / bladeCount) * Math.PI + (i % 2) * 0.22;
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const w = 0.048;
    const h = 0.34 + (i % 2) * 0.09;
    const lean = 0.1 + (i % 3) * 0.035;
    const nx = -dz;
    const nz = dx;
    // Lower quad (as 2 tris)
    const x0 = -dx * w, z0 = -dz * w;
    const x1 = dx * w, z1 = dz * w;
    const xm0 = -dx * w * 0.6 + nx * lean * 0.35, zm0 = -dz * w * 0.6 + nz * lean * 0.35, ym = h * 0.55;
    const xm1 = dx * w * 0.6 + nx * lean * 0.35, zm1 = dz * w * 0.6 + nz * lean * 0.35;
    const xt = nx * lean, zt = nz * lean, yt = h;
    pos.push(
      x0, 0, z0, x1, 0, z1, xm1, ym, zm1,
      x0, 0, z0, xm1, ym, zm1, xm0, ym, zm0,
      xm0, ym, zm0, xm1, ym, zm1, xt, yt, zt
    );
    for (let k = 0; k < 9; k++) norm.push(nx * 0.35, 0.9, nz * 0.35);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Graceful concave curved Japanese roof (sori flare) for machiya/pagoda. */
function createCurvedRoofGeometry(radius: number, height: number, radialSegs = 4): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, 5);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const t = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1); // 0 = apex, 1 = eave
    const flare = 1.0 + Math.pow(t, 2.2) * 0.22;
    const droop = -Math.sin(t * Math.PI) * height * 0.14;
    const cornerLift = (Math.abs(x) + Math.abs(z)) / (radius * 1.4) * Math.pow(t, 3.0) * height * 0.14;
    p.setXYZ(i, x * flare, y + droop + cornerLift, z * flare);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCowCoatTexture(baseColor: string, spotColor: string, seed: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 128);
  const rand = mulberry32(seed);
  ctx.fillStyle = spotColor;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.ellipse(
      rand() * 256,
      rand() * 128,
      14 + rand() * 34,
      10 + rand() * 24,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStonePathTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6c685f';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(404);
  for (let i = 0; i < 55; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 10 + rand() * 18;
    ctx.fillStyle = rand() > 0.5 ? '#848076' : '#59554d';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.2, r * 0.85, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,28,24,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  return tex;
}

export function buildJapaneseVillage(maxAniso: number): JapaneseVillageRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // =========================================================================
  // 1. EXPANSIVE ROLLING JAPANESE VALLEY TERRAIN (no visible void edge!)
  // =========================================================================
  const meadow = createMeadowTexture(maxAniso);
  track(meadow.map);
  track(meadow.bumpMap);
  const meadowMat = track(
    new THREE.MeshStandardMaterial({
      map: meadow.map,
      bumpMap: meadow.bumpMap,
      bumpScale: 0.04,
      roughness: 0.94,
      metalness: 0,
    })
  );

  // Covers x from -4.35 down to -92.35, z from -52 to +44 (stays strictly clear of bedroom wall at -4.2)
  const terrainGeo = track(new THREE.PlaneGeometry(88, 96, 56, 56));
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const wx = tPos.getX(i) - 48.35;
    const wz = tPos.getZ(i) - 4.0;
    let wy = getGroundHeight(wx, wz);
    // Dip terrain gently below the Sci-Fi Lab / Dome floor region so nothing clips inside
    if (wx > -6.6 && wz > 3.0) {
      wy = Math.min(wy, -0.55);
    }
    tPos.setY(i, wy);
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, meadowMat);
  terrain.position.set(-48.35, 0, -4.0);
  terrain.receiveShadow = true;
  group.add(terrain);

  // =========================================================================
  // 2. ICONIC 3D MT. FUJI-STYLE VOLCANIC MOUNTAIN + MISTY RIDGES
  //    (Dynamic GLSL Sky Dome stays intact behind these 3D mountains!)
  // =========================================================================
  const fujiTex = track(createFujiTexture(maxAniso));
  const fujiMat = track(
    new THREE.MeshStandardMaterial({
      map: fujiTex,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  // Curved concave Mt. Fuji profile via LatheGeometry
  const fujiPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20; // 0 = base, 1 = summit
    const r = THREE.MathUtils.lerp(28, 3.0, Math.pow(t, 0.72));
    const y = t * 23.5;
    fujiPts.push(new THREE.Vector2(r, y));
  }
  const fujiGeo = track(new THREE.LatheGeometry(fujiPts, 48));
  const fujiMesh = new THREE.Mesh(fujiGeo, fujiMat);
  fujiMesh.position.set(-64, 0.2, -3.5);
  group.add(fujiMesh);

  // Subtle layered mountain mist rings floating around Fuji's lower slopes
  const mistMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf4eee6,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const mistRings: THREE.Mesh[] = [];
  [
    { x: -56, y: 4.8, z: -2.0, sx: 22, sy: 2.2, sz: 18 },
    { x: -58, y: 8.2, z: 4.5, sx: 18, sy: 1.9, sz: 15 },
    { x: -52, y: 3.8, z: -12.0, sx: 20, sy: 2.0, sz: 14 },
  ].forEach((m, i) => {
    const mr = new THREE.Mesh(track(new THREE.CylinderGeometry(1, 1.15, 1, 24, 1, true)), mistMat);
    mr.position.set(m.x, m.y, m.z);
    mr.scale.set(m.sx, m.sy, m.sz);
    mr.userData.baseZ = m.z;
    mr.userData.phase = i * 2.1;
    mistRings.push(mr);
    group.add(mr);
  });

  // Flanking organic Japanese mountain ridges (vertex-perturbed for natural craggy silhouettes)
  const ridgeFarMat = track(new THREE.MeshStandardMaterial({ color: 0x455866, roughness: 0.96 }));
  const ridgeMidMat = track(new THREE.MeshStandardMaterial({ color: 0x3b583e, roughness: 0.94 }));
  const hillGeo = track(new THREE.ConeGeometry(16, 13, 24, 6));
  const hPos = hillGeo.attributes.position as THREE.BufferAttribute;
  const hRand = mulberry32(441);
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vy = hPos.getY(i);
    const vz = hPos.getZ(i);
    const t = THREE.MathUtils.clamp((vy + 6.5) / 13, 0, 1);
    const n = (Math.sin(vx * 0.35 + vz * 0.28) * 0.14 + (hRand() - 0.5) * 0.08) * (1 - t * 0.35);
    hPos.setXYZ(i, vx * (1 + n), vy + n * 1.4, vz * (1 + n));
  }
  hillGeo.computeVertexNormals();
  [
    [-46, 0.5, -24, 1.45, 0.95, 1.25, ridgeMidMat],
    [-54, 1.0, -34, 1.75, 1.2, 1.5, ridgeFarMat],
    [-48, 0.6, 18, 1.35, 0.88, 1.3, ridgeMidMat],
    [-58, 1.2, 26, 1.85, 1.15, 1.6, ridgeFarMat],
    [-42, 0.2, -16, 1.05, 0.62, 1.1, ridgeMidMat],
    [-44, 0.2, 12, 0.98, 0.56, 1.05, ridgeMidMat],
  ].forEach(([hx, hy, hz, sx, sy, sz, mat]) => {
    const h = new THREE.Mesh(hillGeo, mat as THREE.Material);
    h.position.set(hx as number, hy as number + (sy as number) * 4.2, hz as number);
    h.scale.set(sx as number, sy as number, sz as number);
    group.add(h);
  });

  // =========================================================================
  // 3. STONE-PAVED KYOTO VILLAGE PATH + REFLECTIVE KOI POND + BRIDGE
  // =========================================================================
  const stoneTex = track(createStonePathTexture(maxAniso));
  const stonePathMat = track(new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 }));
  const stoneStepGeo = track(new THREE.CylinderGeometry(0.7, 0.78, 0.09, 10));
  for (let i = 0; i < 24; i++) {
    const px = -5.6 - i * 0.95;
    const pz = -0.35 + Math.sin(i * 0.36) * 1.85;
    const step = new THREE.Mesh(stoneStepGeo, stonePathMat);
    step.scale.set(0.95, 1, 1.12);
    step.position.set(px, getGroundHeight(px, pz) + 0.03, pz);
    step.rotation.y = (i * 0.5) % Math.PI;
    group.add(step);
  }

  // Reflective Koi Pond
  const pondMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b7a98,
      roughness: 0.08,
      metalness: 0.62,
      emissive: 0x163242,
      emissiveIntensity: 0.34,
    })
  );
  const pond = new THREE.Mesh(track(new THREE.CircleGeometry(3.0, 28)), pondMat);
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(1.22, 0.88, 1);
  pond.position.set(-11.4, -0.32, 2.6);
  group.add(pond);

  // Lily pads + orange/white koi fish gently circling
  const lilyMat = track(new THREE.MeshStandardMaterial({ color: 0x3d7d3d, roughness: 0.7 }));
  const lilyGeo = track(new THREE.CircleGeometry(0.22, 12, 0.25, Math.PI * 1.82));
  lilyGeo.rotateX(-Math.PI / 2);
  [
    [-10.4, 2.1, 0.9],
    [-10.9, 3.2, 1.1],
    [-12.6, 2.8, 0.8],
    [-12.1, 1.9, 1.0],
    [-13.0, 3.5, 0.85],
  ].forEach(([lx, lz, ls], i) => {
    const pad = new THREE.Mesh(lilyGeo, lilyMat);
    pad.position.set(lx, -0.295, lz);
    pad.scale.setScalar(ls);
    pad.rotation.y = i * 1.4;
    group.add(pad);
  });

  const koiFish: { mesh: THREE.Mesh; phase: number; r: number }[] = [];
  const koiGeo = track(new THREE.CapsuleGeometry(0.045, 0.16, 4, 6));
  koiGeo.rotateZ(Math.PI / 2);
  [0xf26419, 0xfff3e6, 0xe84824].forEach((col, i) => {
    const km = new THREE.Mesh(koiGeo, track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })));
    group.add(km);
    koiFish.push({ mesh: km, phase: i * 2.1, r: 0.95 + i * 0.48 });
  });

  // Mossy river stones around pond edge
  const rockMat = track(new THREE.MeshStandardMaterial({ color: 0x5c6266, roughness: 0.9 }));
  const rockGeo = track(new THREE.DodecahedronGeometry(0.32, 1));
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const rx = -11.4 + Math.cos(ang) * 3.55;
    const rz = 2.6 + Math.sin(ang) * 2.55;
    const rk = new THREE.Mesh(rockGeo, rockMat);
    rk.position.set(rx, getGroundHeight(rx, rz) + 0.06, rz);
    rk.scale.set(1 + (i % 3) * 0.3, 0.62, 0.9 + (i % 2) * 0.3);
    rk.rotation.y = ang;
    group.add(rk);
  }

  // Arched Red Japanese Footbridge (Taiko-bashi) over pond
  const vermilionMat = track(new THREE.MeshStandardMaterial({ color: 0xb62b22, roughness: 0.45, metalness: 0.08 }));
  const darkTimberMat = track(new THREE.MeshStandardMaterial({ color: 0x2d2018, roughness: 0.84 }));
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(-11.4, -0.26, 2.6);
  bridgeGroup.rotation.y = 0.25;
  for (let i = 0; i < 9; i++) {
    const t = (i / 8) * 2 - 1;
    const bx = t * 1.95;
    const by = (1 - t * t) * 0.62 + 0.05;
    const plank = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.08, 1.05)), darkTimberMat);
    plank.position.set(bx, by, 0);
    plank.rotation.z = -t * 0.42;
    bridgeGroup.add(plank);
    [-0.5, 0.5].forEach((rz) => {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.42, 0.08)), vermilionMat);
      post.position.set(bx, by + 0.22, rz);
      bridgeGroup.add(post);
    });
  }
  group.add(bridgeGroup);

  // =========================================================================
  // 4. BAMBOO GARDEN FENCE + PASTURE FENCE + TORII GATE + STONE LANTERNS
  // =========================================================================
  const bambooMat = track(new THREE.MeshStandardMaterial({ color: 0x7c8c4e, roughness: 0.62 }));
  const bambooPostGeo = track(new THREE.CylinderGeometry(0.042, 0.048, 0.78, 8));
  const bambooRailGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 1.18, 8));
  bambooRailGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const fz = -5.2 + i * 1.12;
    const fx = -6.3 - Math.sin(i * 0.45) * 0.2;
    const gy = getGroundHeight(fx, fz);
    const post = new THREE.Mesh(bambooPostGeo, bambooMat);
    post.position.set(fx, gy + 0.36, fz);
    group.add(post);
    if (i < 9) {
      const midZ = fz + 0.56;
      [0.54, 0.3].forEach((ry) => {
        const rail = new THREE.Mesh(bambooRailGeo, bambooMat);
        rail.position.set(fx, gy + ry, midZ);
        group.add(rail);
      });
    }
  }

  // Vermilion Shinto Torii Gate framing the stone path
  const toriiGroup = new THREE.Group();
  const tx0 = -9.6;
  const tz0 = -0.35;
  toriiGroup.position.set(tx0, getGroundHeight(tx0, tz0), tz0);
  toriiGroup.rotation.y = Math.PI / 2;
  [-0.95, 0.95].forEach((px) => {
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 12)), rockMat);
    base.position.set(px, 0.13, 0);
    toriiGroup.add(base);
    const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 2.55, 12)), vermilionMat);
    pillar.position.set(px, 1.4, 0);
    toriiGroup.add(pillar);
  });
  const nuki = new THREE.Mesh(track(new THREE.BoxGeometry(2.55, 0.14, 0.14)), vermilionMat);
  nuki.position.set(0, 2.18, 0);
  toriiGroup.add(nuki);
  const kasagi = new THREE.Mesh(track(new THREE.BoxGeometry(3.25, 0.2, 0.26)), vermilionMat);
  kasagi.position.set(0, 2.68, 0);
  toriiGroup.add(kasagi);
  // Upward-curving myōjin torii wing tips
  [-1.78, 1.78].forEach((txTip) => {
    const tip = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.18, 0.25)), vermilionMat);
    tip.position.set(txTip, 2.74, 0);
    tip.rotation.z = txTip > 0 ? 0.28 : -0.28;
    toriiGroup.add(tip);
    const tipCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.075, 0.29)), darkTimberMat);
    tipCap.position.set(txTip, 2.83, 0);
    tipCap.rotation.z = txTip > 0 ? 0.28 : -0.28;
    toriiGroup.add(tipCap);
  });
  const kasagiCap = new THREE.Mesh(track(new THREE.BoxGeometry(3.28, 0.08, 0.3)), darkTimberMat);
  kasagiCap.position.set(0, 2.78, 0);
  toriiGroup.add(kasagiCap);
  // Central shrine plaque (gakuzuka)
  const plaque = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.44, 0.09)), darkTimberMat);
  plaque.position.set(0, 2.42, 0.02);
  toriiGroup.add(plaque);
  group.add(toriiGroup);

  // Glowing Stone Lanterns (Tōrō)
  const cottageWindowMats: THREE.MeshStandardMaterial[] = [];
  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe4aa,
      emissive: 0xffae4a,
      emissiveIntensity: 1.6,
      roughness: 0.25,
    })
  );
  cottageWindowMats.push(lanternGlowMat);

  const addStoneLantern = (lx: number, lz: number) => {
    const lg = new THREE.Group();
    lg.position.set(lx, getGroundHeight(lx, lz), lz);
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.12, 0.65, 8)), rockMat);
    post.position.y = 0.32;
    lg.add(post);
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.24, 0.24)), lanternGlowMat);
    box.position.y = 0.76;
    lg.add(box);
    const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.28, 0.2, 6)), rockMat);
    cap.position.y = 0.96;
    lg.add(cap);
    group.add(lg);
  };
  addStoneLantern(-7.7, 0.95);
  addStoneLantern(-8.6, -1.65);
  addStoneLantern(-12.9, 1.15);
  addStoneLantern(-16.0, -0.95);

  // =========================================================================
  // 5. TRADITIONAL JAPANESE VILLAGE HOUSES (Machiya / Kominka) + PAGODA
  // =========================================================================
  const kawaraTex = createKawaraRoofTexture(maxAniso);
  track(kawaraTex.map);
  track(kawaraTex.bumpMap);
  const kawaraMat = track(
    new THREE.MeshStandardMaterial({
      map: kawaraTex.map,
      bumpMap: kawaraTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.58,
      metalness: 0.16,
    })
  );
  const plasterMat = track(new THREE.MeshStandardMaterial({ color: 0xf0e7d6, roughness: 0.92 }));
  const yakisugiTex = track(createYakisugiTexture(maxAniso));
  const yakisugiMat = track(new THREE.MeshStandardMaterial({ map: yakisugiTex, roughness: 0.86 }));
  const norenIndigoMat = track(new THREE.MeshStandardMaterial({ color: 0x263854, roughness: 0.9, side: THREE.DoubleSide }));
  const norenCrimsonMat = track(new THREE.MeshStandardMaterial({ color: 0x8d2b24, roughness: 0.9, side: THREE.DoubleSide }));
  const chochinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffd2a8,
      emissive: 0xff6b2b,
      emissiveIntensity: 1.85,
      roughness: 0.4,
    })
  );
  cottageWindowMats.push(chochinMat);
  const houseRoofGeo = track(createCurvedRoofGeometry(2.62, 1.38, 4));
  const shojiTex = track(createShojiTexture(maxAniso));
  const villageSmoke: THREE.Mesh[] = [];

  const addJapaneseHouse = (cx: number, cz: number, rotY: number, scale: number) => {
    const hg = new THREE.Group();
    hg.position.set(cx, getGroundHeight(cx, cz) - 0.08, cz);
    hg.rotation.y = rotY;
    hg.scale.setScalar(scale);

    // Stacked river-stone foundation with stepped front entry stone
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(3.08, 0.46, 2.38)), rockMat);
    base.position.y = 0.23;
    hg.add(base);
    const entryStone = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.24, 0.48)), rockMat);
    entryStone.position.set(0, 0.12, 1.48);
    hg.add(entryStone);

    // Traditional wooden engawa veranda with corner deck posts
    const engawa = new THREE.Mesh(track(new THREE.BoxGeometry(3.06, 0.12, 0.52)), darkTimberMat);
    engawa.position.set(0, 0.48, 1.24);
    hg.add(engawa);
    [-1.42, 1.42].forEach((px) => {
      const vp = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 1.35, 0.09)), darkTimberMat);
      vp.position.set(px, 1.2, 1.42);
      hg.add(vp);
    });

    // Lower yakisugi charred-cedar siding + upper cream shikkui plaster
    const lowerBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.82, 0.68, 2.12)), yakisugiMat);
    lowerBody.position.y = 0.78;
    hg.add(lowerBody);
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.9, 2.1)), plasterMat);
    body.position.y = 1.54;
    hg.add(body);

    // Horizontal lintel beam & structural timber frame
    const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(2.96, 0.1, 2.24)), darkTimberMat);
    lintel.position.y = 1.96;
    hg.add(lintel);
    [
      [-1.41, -1.06],
      [1.41, -1.06],
      [-1.41, 1.06],
      [1.41, 1.06],
      [0, 1.06],
      [0, -1.06],
    ].forEach(([tx, tz]) => {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 1.6, 0.11)), darkTimberMat);
      post.position.set(tx, 1.2, tz);
      hg.add(post);
    });

    // Exposed wooden roof rafters (taruki) tucked beneath the front & back eaves
    for (let ri = -5; ri <= 5; ri++) {
      const rafter = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.06, 2.75)), darkTimberMat);
      rafter.position.set(ri * 0.28, 1.99, 0.06);
      hg.add(rafter);
    }

    // Curved upturned kawara tiled roof (sori) with ridge & end caps (onigawara)
    const roof = new THREE.Mesh(houseRoofGeo, kawaraMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.28, 1.0, 1.04);
    roof.position.y = 2.55;
    hg.add(roof);

    const ridge = new THREE.Mesh(track(new THREE.BoxGeometry(1.76, 0.2, 0.26)), darkTimberMat);
    ridge.position.y = 3.22;
    hg.add(ridge);
    [-0.92, 0.92].forEach((ox) => {
      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.34, 0.3)), rockMat);
      cap.position.set(ox, 3.28, 0);
      hg.add(cap);
    });

    // Traditional indigo/crimson noren split curtain above front doorway
    const nMat = Math.abs(Math.round(cx)) % 2 === 0 ? norenIndigoMat : norenCrimsonMat;
    [-0.24, 0.0, 0.24].forEach((nx) => {
      const panel = new THREE.Mesh(track(new THREE.PlaneGeometry(0.21, 0.42)), nMat);
      panel.position.set(nx, 1.66, 1.44);
      hg.add(panel);
    });

    // Hanging glowing red/amber paper chōchin lanterns beneath the front eaves
    [-1.12, 1.12].forEach((lx) => {
      const lantern = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), chochinMat);
      lantern.scale.set(0.84, 1.28, 0.84);
      lantern.position.set(lx, 1.72, 1.44);
      hg.add(lantern);
      const capTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 8)), darkTimberMat);
      capTop.position.set(lx, 1.86, 1.44);
      hg.add(capTop);
    });

    const shojiMat = track(
      new THREE.MeshStandardMaterial({
        map: shojiTex,
        emissive: 0xffb35c,
        emissiveMap: shojiTex,
        emissiveIntensity: 1.35,
        roughness: 0.35,
      })
    );
    cottageWindowMats.push(shojiMat);
    [
      [-0.72, 1.12, 1.06, 0, 0.85, 1.02],
      [0.72, 1.12, 1.06, 0, 0.85, 1.02],
      [1.41, 1.15, 0.0, Math.PI / 2, 0.95, 0.72],
      [-1.41, 1.15, 0.0, -Math.PI / 2, 0.95, 0.72],
    ].forEach(([wx, wy, wz, wr, ww, wh]) => {
      const sm = new THREE.Mesh(track(new THREE.PlaneGeometry(ww, wh)), shojiMat);
      sm.position.set(wx, wy, wz);
      sm.rotation.y = wr;
      hg.add(sm);
    });

    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.16 + s * 0.07, 7, 5)),
        track(new THREE.MeshBasicMaterial({ color: 0xe6e0d6, transparent: true, opacity: 0.24, depthWrite: false }))
      );
      puff.position.set(0.65, 3.2 + s * 0.42, -0.25);
      puff.userData.baseY = 3.2;
      puff.userData.phase = s * 0.33 + Math.abs(cx) * 0.1;
      villageSmoke.push(puff);
      hg.add(puff);
    }

    group.add(hg);
  };

  addJapaneseHouse(-14.6, -4.6, 1.25, 1.02);
  addJapaneseHouse(-18.2, 2.2, 1.72, 1.12);
  addJapaneseHouse(-22.5, -2.8, 1.38, 1.06);
  addJapaneseHouse(-24.8, 5.4, 2.05, 0.98);
  addJapaneseHouse(-19.5, -8.4, 1.02, 0.94);
  addJapaneseHouse(-27.8, -0.5, 1.62, 1.0);

  // 3-Tiered Vermilion Japanese Pagoda perched on the hillside
  const pagodaGroup = new THREE.Group();
  const pgX = -29.5;
  const pgZ = -6.2;
  pagodaGroup.position.set(pgX, getGroundHeight(pgX, pgZ) - 0.1, pgZ);
  const pagodaRoofBaseGeo = track(createCurvedRoofGeometry(1.98, 0.78, 4));
  for (let tier = 0; tier < 3; tier++) {
    const s = 1 - tier * 0.18;
    const ty = tier * 1.48;
    const core = new THREE.Mesh(track(new THREE.BoxGeometry(1.55 * s, 1.08, 1.55 * s)), vermilionMat);
    core.position.y = ty + 0.54;
    pagodaGroup.add(core);
    const balcony = new THREE.Mesh(track(new THREE.BoxGeometry(1.78 * s, 0.14, 1.78 * s)), darkTimberMat);
    balcony.position.y = ty + 0.18;
    pagodaGroup.add(balcony);
    const tierRoof = new THREE.Mesh(pagodaRoofBaseGeo, kawaraMat);
    tierRoof.rotation.y = Math.PI / 4;
    tierRoof.scale.setScalar(s);
    tierRoof.position.y = ty + 1.3;
    pagodaGroup.add(tierRoof);
  }
  const spire = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.07, 1.35, 8)),
    track(new THREE.MeshStandardMaterial({ color: 0xd4ac52, metalness: 0.85, roughness: 0.25 }))
  );
  spire.position.y = 5.1;
  pagodaGroup.add(spire);
  group.add(pagodaGroup);

  // =========================================================================
  // 6. LUSH TEXTURED JAPANESE TREES (Sakura, Pine/Cedar, Autumn Maple)
  // =========================================================================
  const barkTex = createBarkTextures(maxAniso);
  track(barkTex.map);
  track(barkTex.bumpMap);
  const barkMat = track(
    new THREE.MeshStandardMaterial({
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.92,
    })
  );

  const sakuraTex = createFoliageTextures(['#e89bb2', '#f7c5d4', '#ffdce7', '#d17894'], 101, maxAniso);
  const pineTex = createFoliageTextures(['#214228', '#2d5734', '#396b3e', '#1a3520'], 202, maxAniso);
  const mapleTex = createFoliageTextures(['#a83c24', '#c9562e', '#de7b35', '#7a2518'], 303, maxAniso);
  [sakuraTex, pineTex, mapleTex].forEach((t) => {
    track(t.map);
    track(t.bumpMap);
  });

  const sakuraMat = track(new THREE.MeshStandardMaterial({ map: sakuraTex.map, bumpMap: sakuraTex.bumpMap, bumpScale: 0.05, roughness: 0.85 }));
  const pineMat = track(new THREE.MeshStandardMaterial({ map: pineTex.map, bumpMap: pineTex.bumpMap, bumpScale: 0.05, roughness: 0.88 }));
  const mapleMat = track(new THREE.MeshStandardMaterial({ map: mapleTex.map, bumpMap: mapleTex.bumpMap, bumpScale: 0.05, roughness: 0.84 }));

  const clusterGeo = track(new THREE.IcosahedronGeometry(0.86, 1));
  const cPos = clusterGeo.attributes.position as THREE.BufferAttribute;
  const randCluster = mulberry32(555);
  for (let i = 0; i < cPos.count; i++) {
    const jitter = 0.86 + randCluster() * 0.28;
    cPos.setXYZ(i, cPos.getX(i) * jitter, cPos.getY(i) * jitter, cPos.getZ(i) * jitter);
  }
  clusterGeo.computeVertexNormals();

  const trunkGeo = track(new THREE.CylinderGeometry(0.09, 0.25, 1.7, 9));
  const rootFlareGeo = track(new THREE.CylinderGeometry(0.18, 0.34, 0.38, 7));
  const branchGeo = track(new THREE.CylinderGeometry(0.04, 0.09, 1.05, 7));

  const sakuraLightMat = track(new THREE.MeshStandardMaterial({ color: 0xffe4ec, map: sakuraTex.map, bumpMap: sakuraTex.bumpMap, bumpScale: 0.045, roughness: 0.84 }));
  const mapleGoldMat = track(new THREE.MeshStandardMaterial({ color: 0xffb35c, map: mapleTex.map, bumpMap: mapleTex.bumpMap, bumpScale: 0.045, roughness: 0.84 }));
  const pineLightMat = track(new THREE.MeshStandardMaterial({ color: 0x42704a, map: pineTex.map, bumpMap: pineTex.bumpMap, bumpScale: 0.045, roughness: 0.88 }));

  interface WindTree {
    canopy: THREE.Group;
    phase: number;
    stiffness: number;
  }
  const windTrees: WindTree[] = [];

  const treeSpots: [number, number, 'sakura' | 'pine' | 'maple'][] = [
    [-8.6, -3.4, 'sakura'],
    [-9.2, 2.2, 'pine'],
    [-11.2, -6.8, 'pine'],
    [-12.8, 6.8, 'sakura'],
    [-15.2, -1.2, 'sakura'],
    [-15.8, -7.2, 'pine'],
    [-17.4, 5.6, 'maple'],
    [-19.2, -5.2, 'sakura'],
    [-20.8, 4.2, 'pine'],
    [-21.5, -8.5, 'pine'],
    [-23.6, 0.6, 'maple'],
    [-25.4, -6.4, 'pine'],
    [-26.8, 2.8, 'sakura'],
    [-27.8, -2.8, 'maple'],
    [-28.5, 8.6, 'pine'],
    [-14.5, 8.6, 'sakura'],
    [-10.4, -5.4, 'maple'],
    [-31.2, -9.2, 'pine'],
    [-32.8, 1.2, 'sakura'],
    [-34.0, -4.5, 'pine'],
    [-35.2, 6.4, 'maple'],
    [-22.4, 9.2, 'sakura'],
    [-18.0, 9.8, 'pine'],
    [-16.2, -11.5, 'sakura'],
    [-26.4, -12.0, 'pine'],
  ];

  treeSpots.forEach(([tx, tz, kind], i) => {
    const tg = new THREE.Group();
    const s = 0.92 + (i % 4) * 0.16;
    tg.position.set(tx, getGroundHeight(tx, tz) - 0.08, tz);
    tg.rotation.y = i * 1.1;
    tg.scale.setScalar(s);

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.y = 0.82;
    trunk.rotation.z = ((i % 3) - 1) * 0.06;
    tg.add(trunk);
    const flare = new THREE.Mesh(rootFlareGeo, barkMat);
    flare.position.y = 0.14;
    tg.add(flare);

    const canopy = new THREE.Group();
    canopy.position.y = 1.42;
    tg.add(canopy);

    const fMat = kind === 'sakura' ? sakuraMat : kind === 'maple' ? mapleMat : pineMat;
    const fTopMat = kind === 'sakura' ? sakuraLightMat : kind === 'maple' ? mapleGoldMat : pineLightMat;

    if (kind === 'pine') {
      [
        [0, 0.36, 0, 1.45, 0.56, 1.42, fMat],
        [0.14, 0.88, -0.08, 1.22, 0.54, 1.18, fMat],
        [-0.1, 1.38, 0.1, 0.96, 0.52, 0.96, fTopMat],
        [0.06, 1.85, -0.05, 0.72, 0.5, 0.72, fTopMat],
        [0, 2.26, 0, 0.44, 0.46, 0.44, fTopMat],
      ].forEach(([cx, cy, cz, sx, sy, sz, m]) => {
        const cl = new THREE.Mesh(clusterGeo, m as THREE.Material);
        cl.position.set(cx as number, cy as number, cz as number);
        cl.scale.set(sx as number, sy as number, sz as number);
        canopy.add(cl);
      });
    } else {
      [0, 1.55, 3.15, 4.75].forEach((ba, bi) => {
        const br = new THREE.Mesh(branchGeo, barkMat);
        br.position.set(Math.cos(ba) * 0.32, 0.28, Math.sin(ba) * 0.32);
        br.rotation.z = -Math.cos(ba) * 0.58;
        br.rotation.x = Math.sin(ba) * 0.58;
        canopy.add(br);

        const cl = new THREE.Mesh(clusterGeo, bi % 2 === 0 ? fMat : fTopMat);
        cl.position.set(Math.cos(ba) * 0.72, 0.72 + (bi % 2) * 0.22, Math.sin(ba) * 0.72);
        cl.scale.set(0.86, 0.56, 0.84);
        canopy.add(cl);

        const sub = new THREE.Mesh(clusterGeo, fTopMat);
        sub.position.set(Math.cos(ba + 0.4) * 0.48, 0.98 + (bi % 2) * 0.12, Math.sin(ba + 0.4) * 0.48);
        sub.scale.set(0.62, 0.45, 0.62);
        canopy.add(sub);
      });
      const topCl = new THREE.Mesh(clusterGeo, fTopMat);
      topCl.position.set(0, 1.15, 0);
      topCl.scale.set(1.05, 0.62, 1.02);
      canopy.add(topCl);
    }

    windTrees.push({
      canopy,
      phase: i * 0.65,
      stiffness: kind === 'pine' ? 0.028 : 0.044,
    });
    group.add(tg);
  });

  // =========================================================================
  // 7. DENSE INSTANCED MULTI-BLADE GRASS TUFTS & WILDFLOWERS (1 draw call!)
  // =========================================================================
  const grassBladeGeo = track(createGrassTuftGeometry());
  const grassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7aa84d,
      roughness: 0.9,
      metalness: 0,
      side: THREE.DoubleSide,
    })
  );
  const grassCount = 540;
  const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassMat, grassCount);
  const randGrass = mulberry32(808);
  const gDummy = new THREE.Object3D();
  const gColor = new THREE.Color();
  let gi = 0;
  for (let i = 0; i < grassCount * 2 && gi < grassCount; i++) {
    const gx = -5.4 - randGrass() * 26.0;
    const gz = -13.0 + randGrass() * 23.0;
    // Skip pond & inside Lab
    if (Math.hypot((gx + 11.4) / 3.8, (gz - 2.6) / 2.8) < 1.05) continue;
    if (gx > -6.8 && gz > 2.6) continue;
    const gy = getGroundHeight(gx, gz);
    const sc = 0.7 + randGrass() * 0.85;
    gDummy.position.set(gx, gy - 0.02, gz);
    gDummy.rotation.set((randGrass() - 0.5) * 0.28, randGrass() * Math.PI * 2, (randGrass() - 0.5) * 0.28);
    gDummy.scale.set(0.8 + randGrass() * 0.7, sc, 0.8 + randGrass() * 0.7);
    gDummy.updateMatrix();
    grassInst.setMatrixAt(gi, gDummy.matrix);
    gColor.setHSL(0.24 + (randGrass() - 0.5) * 0.06, 0.42 + randGrass() * 0.15, 0.36 + randGrass() * 0.14);
    grassInst.setColorAt(gi, gColor);
    gi++;
  }
  grassInst.count = gi;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  group.add(grassInst);

  // Scattered Meadow Wildflowers (single InstancedMesh)
  const flowerGeo = track(new THREE.SphereGeometry(0.055, 6, 4));
  const flowerMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const flowerCount = 85;
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerColors = [0xffe066, 0xffb7c5, 0xffffff, 0xffa852, 0xd4b5ff];
  let fi = 0;
  for (let i = 0; i < flowerCount * 2 && fi < flowerCount; i++) {
    const fx = -5.8 - randGrass() * 19.0;
    const fz = -9.5 + randGrass() * 17.0;
    if (Math.hypot((fx + 11.4) / 3.9, (fz - 2.6) / 2.9) < 1.05) continue;
    if (fx > -6.8 && fz > 2.6) continue;
    gDummy.position.set(fx, getGroundHeight(fx, fz) + 0.18 + randGrass() * 0.1, fz);
    gDummy.rotation.set(0, 0, 0);
    gDummy.scale.setScalar(0.8 + randGrass() * 0.65);
    gDummy.updateMatrix();
    flowerInst.setMatrixAt(fi, gDummy.matrix);
    gColor.setHex(flowerColors[Math.floor(randGrass() * flowerColors.length)]);
    flowerInst.setColorAt(fi, gColor);
    fi++;
  }
  flowerInst.count = fi;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  group.add(flowerInst);

  // =========================================================================
  // 8. ANIMATED GRAZING SHEEP & COWS IN THE PASTURE
  // =========================================================================
  interface PastureAnimal {
    root: THREE.Group;
    headPivot: THREE.Group;
    tail?: THREE.Mesh;
    homeX: number;
    homeZ: number;
    radius: number;
    speed: number;
    phase: number;
    baseYaw: number;
  }
  const animals: PastureAnimal[] = [];

  const woolTex = createWoolTextures(maxAniso);
  track(woolTex.map);
  track(woolTex.bumpMap);
  const woolMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7f2e8,
      map: woolTex.map,
      bumpMap: woolTex.bumpMap,
      bumpScale: 0.045,
      roughness: 0.96,
    })
  );
  const woolCreamMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6dac6,
      map: woolTex.map,
      bumpMap: woolTex.bumpMap,
      bumpScale: 0.045,
      roughness: 0.96,
    })
  );
  const darkFaceMat = track(new THREE.MeshStandardMaterial({ color: 0x3a322d, roughness: 0.88 }));
  const sheepLegGeo = track(new THREE.CylinderGeometry(0.032, 0.026, 0.34, 6));
  const woolPuffGeo = track(new THREE.IcosahedronGeometry(0.24, 1));

  const addSheep = (hx: number, hz: number, phase: number, radius: number, cream = false) => {
    const sg = new THREE.Group();
    sg.position.set(hx, getGroundHeight(hx, hz), hz);
    const fm = cream ? woolCreamMat : woolMat;

    // Fluffy multi-puff fleece body
    const bodyCore = new THREE.Mesh(woolPuffGeo, fm);
    bodyCore.scale.set(1.55, 1.05, 1.0);
    bodyCore.position.set(0, 0.44, 0);
    sg.add(bodyCore);

    [
      [-0.18, 0.48, 0.1, 0.72],
      [0.14, 0.5, -0.1, 0.7],
      [0.02, 0.56, 0.04, 0.68],
      [-0.14, 0.4, -0.12, 0.65],
    ].forEach(([px, py, pz, ps]) => {
      const pf = new THREE.Mesh(woolPuffGeo, fm);
      pf.position.set(px, py, pz);
      pf.scale.setScalar(ps);
      sg.add(pf);
    });

    // Rounded organic sheep head pivot for natural grazing dip
    const headPivot = new THREE.Group();
    headPivot.position.set(0.32, 0.48, 0);
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 10, 8)), darkFaceMat);
    head.scale.set(1.22, 0.92, 0.85);
    head.position.set(0.11, -0.02, 0);
    headPivot.add(head);
    const muzzle = new THREE.Mesh(track(new THREE.SphereGeometry(0.068, 8, 6)), darkFaceMat);
    muzzle.position.set(0.22, -0.05, 0);
    headPivot.add(muzzle);
    const crown = new THREE.Mesh(track(new THREE.SphereGeometry(0.105, 8, 6)), fm);
    crown.scale.set(1.05, 0.78, 0.95);
    crown.position.set(0.05, 0.08, 0);
    headPivot.add(crown);
    [-0.1, 0.1].forEach((ez) => {
      const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 6, 5)), darkFaceMat);
      ear.scale.set(0.75, 0.45, 1.65);
      ear.position.set(0.04, 0.01, ez);
      ear.rotation.x = ez > 0 ? 0.42 : -0.42;
      headPivot.add(ear);
    });
    sg.add(headPivot);

    // Legs
    [
      [-0.18, 0.12],
      [-0.18, -0.12],
      [0.18, 0.12],
      [0.18, -0.12],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(sheepLegGeo, darkFaceMat);
      leg.position.set(lx, 0.17, lz);
      sg.add(leg);
    });

    // Little fluffy tail
    const tail = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 6, 5)), fm);
    tail.position.set(-0.37, 0.44, 0);
    sg.add(tail);

    const baseYaw = phase * 1.3;
    sg.rotation.y = baseYaw;
    group.add(sg);
    animals.push({
      root: sg,
      headPivot,
      tail,
      homeX: hx,
      homeZ: hz,
      radius,
      speed: 0.22 + (phase % 3) * 0.06,
      phase,
      baseYaw,
    });
  };

  // Flock of 7 grazing sheep clearly visible from the bedroom window!
  addSheep(-8.8, -1.8, 0.4, 0.55, false);
  addSheep(-9.9, -2.9, 1.5, 0.65, true);
  addSheep(-10.8, -1.4, 2.7, 0.48, false);
  addSheep(-12.2, -3.6, 3.8, 0.6, false);
  addSheep(-8.4, 1.0, 4.6, 0.42, true);
  addSheep(-14.6, -2.2, 5.2, 0.5, false);
  addSheep(-16.2, 0.4, 6.1, 0.55, true);

  // Cows with Holstein & Brown-and-White procedural coats
  const holsteinTex = track(createCowCoatTexture('#f5f3ee', '#222428', 111));
  const brownCowTex = track(createCowCoatTexture('#f4ede1', '#7d4a27', 222));
  const holsteinMat = track(new THREE.MeshStandardMaterial({ map: holsteinTex, roughness: 0.88 }));
  const brownCowMat = track(new THREE.MeshStandardMaterial({ map: brownCowTex, roughness: 0.88 }));
  const muzzleMat = track(new THREE.MeshStandardMaterial({ color: 0xe6b8b0, roughness: 0.72 }));
  const hornMat = track(new THREE.MeshStandardMaterial({ color: 0xe5d8b8, roughness: 0.6 }));
  const hoofMat = track(new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.85 }));
  const cowLegGeo = track(new THREE.CylinderGeometry(0.065, 0.052, 0.64, 7));

  const addCow = (hx: number, hz: number, phase: number, radius: number, brown = false) => {
    const cg = new THREE.Group();
    cg.position.set(hx, getGroundHeight(hx, hz), hz);
    const cm = brown ? brownCowMat : holsteinMat;

    // Sculpted anatomical cow barrel torso (capsule + rounded shoulders & hindquarters)
    const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.31, 0.72, 8, 14)), cm);
    torso.rotation.z = Math.PI / 2;
    torso.scale.set(1.0, 1.0, 0.94);
    torso.position.set(0, 0.9, 0);
    cg.add(torso);

    const belly = new THREE.Mesh(track(new THREE.SphereGeometry(0.31, 10, 8)), cm);
    belly.position.set(-0.02, 0.82, 0);
    belly.scale.set(1.45, 0.82, 0.92);
    cg.add(belly);

    // Sculpted head pivot with curved neck, rounded cheeks, soft pink muzzle & horns
    const headPivot = new THREE.Group();
    headPivot.position.set(0.58, 1.02, 0);
    const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.23, 0.42, 10)), cm);
    neck.position.set(0.12, -0.02, 0);
    neck.rotation.z = -0.82;
    headPivot.add(neck);
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 12, 10)), cm);
    head.scale.set(1.26, 0.92, 0.88);
    head.position.set(0.32, 0.06, 0);
    headPivot.add(head);
    const snout = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 10, 8)), muzzleMat);
    snout.scale.set(0.95, 0.78, 1.05);
    snout.position.set(0.52, -0.01, 0);
    headPivot.add(snout);
    [-0.095, 0.095].forEach((hzOff) => {
      const horn = new THREE.Mesh(track(new THREE.ConeGeometry(0.028, 0.16, 7)), hornMat);
      horn.position.set(0.28, 0.23, hzOff);
      horn.rotation.x = hzOff > 0 ? 0.62 : -0.62;
      horn.rotation.z = -0.25;
      headPivot.add(horn);
      const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 7, 6)), cm);
      ear.scale.set(0.7, 0.45, 1.6);
      ear.position.set(0.24, 0.13, hzOff * 2.0);
      headPivot.add(ear);
    });
    cg.add(headPivot);

    // 4 sturdy legs + hooves
    [
      [-0.4, 0.2],
      [-0.4, -0.2],
      [0.4, 0.2],
      [0.4, -0.2],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(cowLegGeo, cm);
      leg.position.set(lx, 0.32, lz);
      cg.add(leg);
      const hoof = new THREE.Mesh(track(new THREE.CylinderGeometry(0.056, 0.06, 0.09, 6)), hoofMat);
      hoof.position.set(lx, 0.045, lz);
      cg.add(hoof);
    });

    // Tail
    const tail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.015, 0.52, 5)), hoofMat);
    tail.position.set(-0.66, 0.72, 0);
    tail.rotation.z = 0.2;
    cg.add(tail);

    const baseYaw = phase * 0.9;
    cg.rotation.y = baseYaw;
    group.add(cg);
    animals.push({
      root: cg,
      headPivot,
      tail,
      homeX: hx,
      homeZ: hz,
      radius,
      speed: 0.14 + (phase % 2) * 0.05,
      phase,
      baseYaw,
    });
  };

  // 4 realistic grazing cows visible across the sunny meadow
  addCow(-12.6, -5.2, 0.8, 0.75, false);
  addCow(-15.8, -3.2, 2.2, 0.65, true);
  addCow(-17.8, -0.8, 3.6, 0.72, false);
  addCow(-14.0, 5.2, 5.0, 0.62, true);

  // =========================================================================
  // 9. DRIFTING SAKURA PETALS
  // =========================================================================
  const petalCount = 72;
  const petalGeo = track(new THREE.PlaneGeometry(0.08, 0.055));
  const petalMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffc7d8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.86,
    })
  );
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalDummy = new THREE.Object3D();
  const petalState = Array.from({ length: petalCount }, (_, i) => ({
    x: -6.2 - ((i * 2.37) % 20),
    y: 0.6 + ((i * 1.13) % 4.4),
    z: -8.5 + ((i * 1.91) % 16),
    speedY: 0.32 + (i % 5) * 0.08,
    phase: i * 0.43,
  }));
  group.add(petalInst);

  const update = (dt: number, elapsed: number, inLabOrArena: boolean) => {
    if (inLabOrArena) return;

    // Gentle breeze across all Japanese trees
    const globalGust = Math.sin(elapsed * 0.85) * 0.65 + Math.sin(elapsed * 1.9) * 0.35;
    for (let i = 0; i < windTrees.length; i++) {
      const wt = windTrees[i];
      const localSway = Math.sin(elapsed * 1.45 + wt.phase) * 0.5 + globalGust;
      wt.canopy.rotation.z = localSway * wt.stiffness;
      wt.canopy.rotation.x = Math.cos(elapsed * 1.15 + wt.phase) * wt.stiffness * 0.7;
    }

    // Grazing & slow meandering animation for sheep and cows
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      const t = elapsed * a.speed + a.phase;
      const nx = a.homeX + Math.cos(t) * a.radius;
      const nz = a.homeZ + Math.sin(t * 0.82) * a.radius * 0.75;
      a.root.position.set(nx, getGroundHeight(nx, nz), nz);
      a.root.rotation.y = Math.atan2(-Math.sin(t * 0.82) * 0.75, -Math.sin(t));
      // Periodic head dip to graze grass
      const graze = Math.max(0, Math.sin(elapsed * 0.9 + a.phase * 1.7));
      a.headPivot.rotation.z = -graze * 0.52;
      if (a.tail) {
        a.tail.rotation.x = Math.sin(elapsed * 3.8 + a.phase) * 0.22;
      }
    }

    // Circling koi fish in the pond
    for (let i = 0; i < koiFish.length; i++) {
      const k = koiFish[i];
      const ang = elapsed * 0.48 + k.phase;
      const kx = -11.4 + Math.cos(ang) * k.r;
      const kz = 2.6 + Math.sin(ang) * k.r * 0.72;
      k.mesh.position.set(kx, -0.305, kz);
      k.mesh.rotation.y = -ang + Math.PI / 2;
    }

    // Soft drifting mist rings around Mt. Fuji
    for (let i = 0; i < mistRings.length; i++) {
      const mr = mistRings[i];
      mr.position.z = (mr.userData.baseZ as number) + Math.sin(elapsed * 0.14 + (mr.userData.phase as number)) * 2.2;
    }

    // Drifting sakura petals
    const windDriftX = (0.35 + globalGust * 0.25) * dt;
    const windDriftZ = (0.55 + Math.cos(elapsed * 0.7) * 0.25) * dt;
    for (let i = 0; i < petalCount; i++) {
      const p = petalState[i];
      p.y -= p.speedY * dt;
      p.x -= windDriftX + Math.sin(elapsed * 2.2 + p.phase) * 0.18 * dt;
      p.z += windDriftZ + Math.cos(elapsed * 1.8 + p.phase) * 0.22 * dt;
      if (p.y < 0.05) {
        p.y = 4.5 + (i % 3) * 0.4;
        p.x = -6.2 - ((i * 2.37) % 20);
        p.z = -8.5 + ((i * 1.91) % 16);
      }
      petalDummy.position.set(p.x, p.y, p.z);
      petalDummy.rotation.set(elapsed * 1.8 + p.phase, elapsed * 1.3 + p.phase, elapsed * 2.1);
      petalDummy.updateMatrix();
      petalInst.setMatrixAt(i, petalDummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;

    pondMat.emissiveIntensity = 0.3 + Math.sin(elapsed * 1.8) * 0.06;
  };

  return {
    group,
    cottageWindowMats,
    pondMat,
    villageSmoke,
    update,
    dispose: () => {
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      });
    },
  };
}
