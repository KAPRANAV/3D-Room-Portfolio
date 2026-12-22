import * as THREE from 'three';

export interface JapaneseVillageRefs {
  group: THREE.Group;
  windowCanvas: HTMLCanvasElement;
  windowTex: THREE.CanvasTexture;
  cottageWindowMats: THREE.MeshStandardMaterial[];
  pondMat: THREE.MeshStandardMaterial;
  villageSmoke: THREE.Mesh[];
  update: (dt: number, elapsed: number, inDeepArena: boolean) => void;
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
  // Deep vertical bark furrows & ridges
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 24 + rand() * 75;
    const w = 2 + rand() * 5;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? 'rgba(22,15,10,0.45)' : 'rgba(110,85,66,0.32)';
    ctx.fillRect(x, y, w, h);
    bctx.fillStyle = dark ? 'rgba(25,25,25,0.6)' : 'rgba(225,225,225,0.45)';
    bctx.fillRect(x, y, w, h);
  }
  // Subtle moss patches
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = 'rgba(65,92,48,0.22)';
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 6 + rand() * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAniso);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 3);
  bumpMap.anisotropy = Math.max(1, maxAniso);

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
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 5 + rand() * 10;
    const ry = 3 + rand() * 7;
    const ang = rand() * Math.PI * 2;
    const col = palette[1 + Math.floor(rand() * 3)];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = col;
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
  map.anisotropy = Math.max(1, maxAniso);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = Math.max(1, maxAniso);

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

  ctx.fillStyle = '#2c333d';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Ribbed Japanese ceramic kawara roof tiles
  for (let y = 0; y < size; y += 24) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, y, size, 3);
    bctx.fillStyle = '#303030';
    bctx.fillRect(0, y, size, 3);
  }
  for (let x = 0; x < size; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.24)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.08)');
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
  map.anisotropy = Math.max(1, maxAniso);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  bumpMap.anisotropy = Math.max(1, maxAniso);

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
  tex.anisotropy = Math.max(1, maxAniso);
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
  for (let i = 0; i < 60; i++) {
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
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildJapaneseVillage(
  grassTex: THREE.CanvasTexture,
  drawBackdropFn: (canvas: HTMLCanvasElement, mood: 'sunset' | 'daylight' | 'night') => void,
  maxAniso: number
): JapaneseVillageRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Sky & Misty Mt. Fuji Backdrop
  const windowCanvas = document.createElement('canvas');
  windowCanvas.width = 1024;
  windowCanvas.height = 512;
  drawBackdropFn(windowCanvas, 'sunset');
  const windowTex = track(new THREE.CanvasTexture(windowCanvas));
  windowTex.colorSpace = THREE.SRGBColorSpace;
  const skyPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(58, 24)),
    track(new THREE.MeshBasicMaterial({ map: windowTex }))
  );
  skyPlane.rotation.y = Math.PI / 2;
  skyPlane.position.set(-34, 6.4, -0.2);
  group.add(skyPlane);

  // 2. Rolling Valley Terrain
  const meadowMat = track(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0 }));
  const terrainGeo = track(new THREE.PlaneGeometry(36, 44, 36, 36));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    const distFromWall = Math.max(0, 15.3 - lx);
    const hill =
      Math.sin(lx * 0.19 + 0.5) * 0.55 +
      Math.cos(lz * 0.16) * 0.45 +
      Math.max(0, distFromWall - 10) * 0.1;
    posAttr.setY(i, Math.max(-0.85, hill - 0.85));
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, meadowMat);
  terrain.position.set(-21.2, 0.35, -0.2);
  terrain.receiveShadow = true;
  group.add(terrain);

  // 3. Stone-Paved Kyoto Village Path
  const stoneTex = track(createStonePathTexture(maxAniso));
  const stonePathMat = track(new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 }));
  const stoneStepGeo = track(new THREE.CylinderGeometry(0.75, 0.82, 0.08, 10));
  for (let i = 0; i < 24; i++) {
    const px = -5.5 - i * 0.95;
    const pz = -0.4 + Math.sin(i * 0.36) * 1.9;
    const step = new THREE.Mesh(stoneStepGeo, stonePathMat);
    step.scale.set(0.95, 1, 1.15);
    step.position.set(px, -0.02 + Math.max(0, i - 11) * 0.04, pz);
    step.rotation.y = (i * 0.5) % Math.PI;
    group.add(step);
  }

  // 4. Reflective Koi Pond + Mossy River Rocks + Arched Red Taiko-bashi Bridge
  const pondMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b7694,
      roughness: 0.1,
      metalness: 0.58,
      emissive: 0x132b3a,
      emissiveIntensity: 0.35,
    })
  );
  const pond = new THREE.Mesh(track(new THREE.CircleGeometry(2.9, 32)), pondMat);
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(1.25, 0.88, 1);
  pond.position.set(-10.8, 0.03, 3.2);
  group.add(pond);

  const rockMat = track(new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.9 }));
  const rockGeo = track(new THREE.DodecahedronGeometry(0.32, 1));
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const rx = -10.8 + Math.cos(ang) * 3.45;
    const rz = 3.2 + Math.sin(ang) * 2.45;
    const rk = new THREE.Mesh(rockGeo, rockMat);
    rk.position.set(rx, 0.08, rz);
    rk.scale.set(1 + (i % 3) * 0.3, 0.6, 0.9 + (i % 2) * 0.3);
    rk.rotation.y = ang;
    group.add(rk);
  }

  // Arched Red Japanese Footbridge (Taiko-bashi) over the pond
  const vermilionMat = track(new THREE.MeshStandardMaterial({ color: 0xb62b22, roughness: 0.45, metalness: 0.08 }));
  const darkTimberMat = track(new THREE.MeshStandardMaterial({ color: 0x2d2018, roughness: 0.84 }));
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(-10.8, 0.06, 3.2);
  bridgeGroup.rotation.y = 0.25;
  for (let i = 0; i < 9; i++) {
    const t = (i / 8) * 2 - 1; // -1..1
    const bx = t * 1.9;
    const by = (1 - t * t) * 0.58 + 0.05;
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

  // 5. Bamboo Garden Fence (Takegaki) along foreground
  const bambooMat = track(new THREE.MeshStandardMaterial({ color: 0x7c8c4e, roughness: 0.62 }));
  const bambooPostGeo = track(new THREE.CylinderGeometry(0.045, 0.05, 0.82, 8));
  const bambooRailGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 1.18, 8));
  bambooRailGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 9; i++) {
    const fz = -4.2 + i * 1.12;
    const fx = -6.2 - Math.sin(i * 0.45) * 0.2;
    const post = new THREE.Mesh(bambooPostGeo, bambooMat);
    post.position.set(fx, 0.28, fz);
    group.add(post);
    if (i < 8) {
      const midZ = fz + 0.56;
      [0.48, 0.26].forEach((ry) => {
        const rail = new THREE.Mesh(bambooRailGeo, bambooMat);
        rail.position.set(fx, ry, midZ);
        group.add(rail);
      });
    }
  }

  // 6. Vermilion Shinto Torii Gate on the Village Path
  const toriiGroup = new THREE.Group();
  toriiGroup.position.set(-9.4, 0.0, -0.45);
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
  const kasagi = new THREE.Mesh(track(new THREE.BoxGeometry(3.05, 0.18, 0.24)), vermilionMat);
  kasagi.position.set(0, 2.66, 0);
  toriiGroup.add(kasagi);
  const kasagiCap = new THREE.Mesh(track(new THREE.BoxGeometry(3.18, 0.08, 0.28)), darkTimberMat);
  kasagiCap.position.set(0, 2.76, 0);
  toriiGroup.add(kasagiCap);
  group.add(toriiGroup);

  // 7. Stone Lanterns (Tōrō) along Path & Pond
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

  const addStoneLantern = (lx: number, ly: number, lz: number) => {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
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
  addStoneLantern(-7.6, 0.0, 0.95);
  addStoneLantern(-8.5, 0.0, -1.65);
  addStoneLantern(-12.6, 0.05, 1.45);

  // 8. Traditional Japanese Houses (Machiya / Kominka) with Kawara Roofs & Glowing Shoji Screens
  const kawaraTex = createKawaraRoofTexture(maxAniso);
  track(kawaraTex.map);
  track(kawaraTex.bumpMap);
  const kawaraMat = track(
    new THREE.MeshStandardMaterial({
      map: kawaraTex.map,
      bumpMap: kawaraTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.58,
      metalness: 0.18,
    })
  );
  const plasterMat = track(new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.92 }));
  const shojiTex = track(createShojiTexture(maxAniso));
  const villageSmoke: THREE.Mesh[] = [];

  const addJapaneseHouse = (cx: number, cy: number, cz: number, rotY: number, scale: number) => {
    const hg = new THREE.Group();
    hg.position.set(cx, cy, cz);
    hg.rotation.y = rotY;
    hg.scale.setScalar(scale);

    // Stone foundation
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 0.32, 2.3)), rockMat);
    base.position.y = 0.16;
    hg.add(base);

    // Plaster & dark-timber body
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 1.5, 2.1)), plasterMat);
    body.position.y = 1.07;
    hg.add(body);

    [
      [-1.41, -1.06],
      [1.41, -1.06],
      [-1.41, 1.06],
      [1.41, 1.06],
    ].forEach(([tx, tz]) => {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 1.52, 0.12)), darkTimberMat);
      post.position.set(tx, 1.07, tz);
      hg.add(post);
    });

    // Sweeping Japanese curved kawara roof with wide eaves
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(2.45, 1.15, 4)), kawaraMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.22, 1, 0.95);
    roof.position.y = 2.34;
    hg.add(roof);

    const ridge = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.16, 0.22)), darkTimberMat);
    ridge.position.y = 2.92;
    hg.add(ridge);

    // Glowing Shoji Screens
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
      [-0.72, 1.02, 1.06, 0, 0.85, 1.05],
      [0.72, 1.02, 1.06, 0, 0.85, 1.05],
      [1.41, 1.05, 0.0, Math.PI / 2, 0.95, 0.72],
      [-1.41, 1.05, 0.0, -Math.PI / 2, 0.95, 0.72],
    ].forEach(([wx, wy, wz, wr, ww, wh]) => {
      const sm = new THREE.Mesh(track(new THREE.PlaneGeometry(ww, wh)), shojiMat);
      sm.position.set(wx, wy, wz);
      sm.rotation.y = wr;
      hg.add(sm);
    });

    // Hearth smoke
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.16 + s * 0.07, 8, 6)),
        track(new THREE.MeshBasicMaterial({ color: 0xe6e0d6, transparent: true, opacity: 0.24, depthWrite: false }))
      );
      puff.position.set(0.65, 3.05 + s * 0.42, -0.25);
      puff.userData.baseY = 3.05;
      puff.userData.phase = s * 0.33 + Math.abs(cx) * 0.1;
      villageSmoke.push(puff);
      hg.add(puff);
    }

    group.add(hg);
  };

  addJapaneseHouse(-13.2, 0.0, -3.5, 1.25, 1.0);
  addJapaneseHouse(-16.2, 0.28, 1.4, 1.7, 1.12);
  addJapaneseHouse(-20.4, 0.62, -1.8, 1.4, 1.05);
  addJapaneseHouse(-22.2, 0.9, 4.6, 2.05, 0.96);
  addJapaneseHouse(-17.8, 0.45, -7.0, 1.05, 0.92);

  // 9. Distant 3-Tiered Japanese Pagoda on the Hillside
  const pagodaGroup = new THREE.Group();
  pagodaGroup.position.set(-24.8, 1.25, -4.4);
  for (let tier = 0; tier < 3; tier++) {
    const s = 1 - tier * 0.18;
    const ty = tier * 1.45;
    const core = new THREE.Mesh(track(new THREE.BoxGeometry(1.5 * s, 1.05, 1.5 * s)), vermilionMat);
    core.position.y = ty + 0.52;
    pagodaGroup.add(core);
    const tierRoof = new THREE.Mesh(track(new THREE.ConeGeometry(1.85 * s, 0.68, 4)), kawaraMat);
    tierRoof.rotation.y = Math.PI / 4;
    tierRoof.position.y = ty + 1.25;
    pagodaGroup.add(tierRoof);
  }
  const spire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.07, 1.2, 8)), track(new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 0.85, roughness: 0.25 })));
  spire.position.y = 4.95;
  pagodaGroup.add(spire);
  group.add(pagodaGroup);

  // 10. Real Textured Japanese Trees (Sakura Cherry Blossom, Cedar/Pine, Maple) with Wind Physics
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

  // Organic displaced foliage cluster geometry
  const clusterGeo = track(new THREE.IcosahedronGeometry(0.85, 2));
  const cPos = clusterGeo.attributes.position as THREE.BufferAttribute;
  const randCluster = mulberry32(555);
  for (let i = 0; i < cPos.count; i++) {
    const jitter = 0.86 + randCluster() * 0.28;
    cPos.setXYZ(i, cPos.getX(i) * jitter, cPos.getY(i) * jitter, cPos.getZ(i) * jitter);
  }
  clusterGeo.computeVertexNormals();

  const trunkGeo = track(new THREE.CylinderGeometry(0.11, 0.21, 1.55, 10));
  const branchGeo = track(new THREE.CylinderGeometry(0.05, 0.095, 0.95, 8));

  interface WindTree {
    canopy: THREE.Group;
    phase: number;
    stiffness: number;
  }
  const windTrees: WindTree[] = [];

  const treeSpots: [number, number, number, 'sakura' | 'pine' | 'maple'][] = [
    [-8.2, -0.05, -2.6, 'sakura'],
    [-8.8, -0.05, 1.8, 'pine'],
    [-10.2, -0.05, -5.8, 'pine'],
    [-11.8, 0.1, 6.2, 'sakura'],
    [-14.2, 0.25, -0.5, 'sakura'],
    [-14.6, 0.25, -5.8, 'pine'],
    [-16.4, 0.35, 4.8, 'maple'],
    [-17.2, 0.4, -3.8, 'sakura'],
    [-18.8, 0.55, 2.8, 'pine'],
    [-19.5, 0.6, -6.2, 'pine'],
    [-21.2, 0.8, 0.8, 'maple'],
    [-22.8, 0.95, -4.5, 'pine'],
    [-24.2, 1.05, 2.0, 'sakura'],
    [-24.8, 1.1, -1.2, 'maple'],
    [-25.5, 1.2, 7.2, 'pine'],
    [-13.5, 0.15, 7.8, 'sakura'],
    [-9.5, 0.0, -4.6, 'maple'],
    [-26.2, 1.25, -6.8, 'pine'],
    [-20.4, 0.7, 7.4, 'sakura'],
    [-16.8, 0.4, 8.2, 'pine'],
  ];

  treeSpots.forEach(([tx, ty, tz, kind], i) => {
    const tg = new THREE.Group();
    const s = 0.88 + (i % 4) * 0.15;
    tg.position.set(tx, ty, tz);
    tg.rotation.y = i * 1.1;
    tg.scale.setScalar(s);

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.y = 0.75;
    trunk.rotation.z = ((i % 3) - 1) * 0.06;
    tg.add(trunk);

    const canopy = new THREE.Group();
    canopy.position.y = 1.35;
    tg.add(canopy);

    const fMat = kind === 'sakura' ? sakuraMat : kind === 'maple' ? mapleMat : pineMat;

    if (kind === 'pine') {
      // Layered organic cedar/pine boughs
      [
        [0, 0.45, 0, 1.35, 0.62, 1.35],
        [0.12, 1.05, -0.08, 1.05, 0.58, 1.05],
        [-0.08, 1.6, 0.08, 0.78, 0.55, 0.78],
        [0, 2.08, 0, 0.48, 0.5, 0.48],
      ].forEach(([cx, cy, cz, sx, sy, sz]) => {
        const cl = new THREE.Mesh(clusterGeo, fMat);
        cl.position.set(cx, cy, cz);
        cl.scale.set(sx, sy, sz);
        canopy.add(cl);
      });
    } else {
      // Gnarled branches + wide multi-cluster sakura / maple canopy
      const bAngles = [0, 2.1, 4.2];
      bAngles.forEach((ba, bi) => {
        const br = new THREE.Mesh(branchGeo, barkMat);
        br.position.set(Math.cos(ba) * 0.28, 0.22, Math.sin(ba) * 0.28);
        br.rotation.z = -Math.cos(ba) * 0.55;
        br.rotation.x = Math.sin(ba) * 0.55;
        canopy.add(br);

        const cl = new THREE.Mesh(clusterGeo, fMat);
        cl.position.set(Math.cos(ba) * 0.62, 0.68 + (bi % 2) * 0.18, Math.sin(ba) * 0.62);
        cl.scale.set(0.95, 0.68, 0.95);
        canopy.add(cl);
      });
      const topCl = new THREE.Mesh(clusterGeo, fMat);
      topCl.position.set(0, 1.02, 0);
      topCl.scale.set(1.12, 0.76, 1.12);
      canopy.add(topCl);
    }

    windTrees.push({
      canopy,
      phase: i * 0.65,
      stiffness: kind === 'pine' ? 0.032 : 0.048,
    });
    group.add(tg);
  });

  // 11. Drifting Sakura Petals Physics
  const petalCount = 72;
  const petalGeo = track(new THREE.PlaneGeometry(0.08, 0.055));
  const petalMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffc7d8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    })
  );
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalDummy = new THREE.Object3D();
  const petalState = Array.from({ length: petalCount }, (_, i) => ({
    x: -6.5 - ((i * 2.37) % 18),
    y: 0.6 + ((i * 1.13) % 3.8),
    z: -6.5 + ((i * 1.91) % 14),
    speedY: 0.35 + (i % 5) * 0.08,
    phase: i * 0.43,
  }));
  group.add(petalInst);

  const update = (dt: number, elapsed: number, inDeepArena: boolean) => {
    if (inDeepArena) return;

    // Multi-frequency wind gust swaying every tree naturally
    const globalGust = Math.sin(elapsed * 0.85) * 0.65 + Math.sin(elapsed * 1.9) * 0.35;
    for (let i = 0; i < windTrees.length; i++) {
      const wt = windTrees[i];
      const localSway = Math.sin(elapsed * 1.45 + wt.phase) * 0.5 + globalGust;
      wt.canopy.rotation.z = localSway * wt.stiffness;
      wt.canopy.rotation.x = Math.cos(elapsed * 1.15 + wt.phase) * wt.stiffness * 0.7;
    }

    // Drifting sakura petals in the breeze
    const windDriftX = (0.35 + globalGust * 0.25) * dt;
    const windDriftZ = (0.55 + Math.cos(elapsed * 0.7) * 0.25) * dt;
    for (let i = 0; i < petalCount; i++) {
      const p = petalState[i];
      p.y -= p.speedY * dt;
      p.x -= windDriftX + Math.sin(elapsed * 2.2 + p.phase) * 0.18 * dt;
      p.z += windDriftZ + Math.cos(elapsed * 1.8 + p.phase) * 0.22 * dt;
      if (p.y < 0.05) {
        p.y = 3.9 + (i % 3) * 0.4;
        p.x = -6.5 - ((i * 2.37) % 18);
        p.z = -6.5 + ((i * 1.91) % 14);
      }
      petalDummy.position.set(p.x, p.y, p.z);
      petalDummy.rotation.set(elapsed * 1.8 + p.phase, elapsed * 1.3 + p.phase, elapsed * 2.1);
      petalDummy.updateMatrix();
      petalInst.setMatrixAt(i, petalDummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;

    // Subtle koi pond shimmer
    pondMat.emissiveIntensity = 0.3 + Math.sin(elapsed * 1.8) * 0.06;
  };

  return {
    group,
    windowCanvas,
    windowTex,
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
