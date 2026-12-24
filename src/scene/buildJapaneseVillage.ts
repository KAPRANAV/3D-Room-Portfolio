import * as THREE from 'three';
import { buildRealisticGrass } from './buildGrass';
import { createContactAOTexture, fbm2D } from './graphicsQuality';
import { villageWeatherState } from './buildWeatherSky';
import { createMistTexture, createPetalTexture, createRockPBR } from './village/villageTextures';
import { buildVillageFlora } from './village/villageFlora';
import { buildVillageWaterAndFish } from './village/villageWaterAndFish';
import { buildVillageArchitecture } from './village/villageArchitecture';

export interface JapaneseVillageOptions {
  grassNearCount?: number;
  grassMidCount?: number;
  aoEnabled?: boolean;
}

export interface JapaneseVillageRefs {
  group: THREE.Group;
  cottageWindowMats: THREE.MeshStandardMaterial[];
  pondMat: THREE.MeshStandardMaterial;
  villageSmoke: THREE.Mesh[];
  update: (
    dt: number,
    elapsed: number,
    inLabOrArena: boolean,
    sunLight?: THREE.DirectionalLight,
    hemiLight?: THREE.HemisphereLight,
    fog?: THREE.Fog | THREE.FogExp2 | null
  ) => void;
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
    Math.sin((x + z) * 0.065) * 0.28 +
    (fbm2D(x * 0.18 + 2.3, z * 0.18 - 1.4, 3) - 0.5) * 0.24;
  const slopeUp = Math.pow(Math.max(0, distOut - 8) * 0.036, 1.35) * 1.15;
  const pondDist = Math.hypot((x + 11.4) / 3.8, (z - 2.6) / 2.9);
  const pondDip = pondDist < 1.0 ? -(1 - pondDist * pondDist) * 0.48 : 0;
  const nearWallFlat = THREE.MathUtils.clamp((distOut - 0.8) / 4.5, 0, 1);
  return -0.25 + gentleRoll * nearWallFlat + slopeUp + pondDip;
}

function createMeadowPBR(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  const r = document.createElement('canvas');
  c.width = b.width = r.width = size;
  c.height = b.height = r.height = size;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;
  const rctx = r.getContext('2d')!;

  ctx.fillStyle = '#475c31';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dadada';
  rctx.fillRect(0, 0, size, size);

  const rand = mulberry32(733);
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 16 + rand() * 56;
    const tone = rand();
    ctx.fillStyle =
      tone < 0.3
        ? 'rgba(84,104,48,0.34)'
        : tone < 0.58
          ? 'rgba(54,72,34,0.34)'
          : tone < 0.82
            ? 'rgba(104,114,56,0.28)'
            : 'rgba(86,68,46,0.26)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const rv = tone > 0.82 ? 238 : 202 + Math.floor(rand() * 34);
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.36)`;
    rctx.beginPath();
    rctx.arc(x, y, rad, 0, Math.PI * 2);
    rctx.fill();
  }
  for (let i = 0; i < 2800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 6;
    const t = rand();
    ctx.strokeStyle =
      t > 0.55
        ? 'rgba(116,132,68,0.36)'
        : t > 0.25
          ? 'rgba(42,56,28,0.42)'
          : 'rgba(92,72,48,0.32)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3, y - len);
    ctx.stroke();

    bctx.fillStyle = rand() > 0.5 ? 'rgba(218,218,218,0.42)' : 'rgba(38,38,38,0.42)';
    bctx.fillRect(x, y, 2, 2);
  }

  const setup = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
    return tex;
  };
  return {
    map: setup(c, true),
    bumpMap: setup(b, false),
    roughnessMap: setup(r, false),
  };
}

function createFujiTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#f4f7fc');
  g.addColorStop(0.24, '#e9eff8');
  g.addColorStop(0.36, '#586278');
  g.addColorStop(0.58, '#465264');
  g.addColorStop(0.76, '#394f3c');
  g.addColorStop(1.0, '#2e4a2f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(2026);
  for (let x = 0; x < w; x += 4) {
    const snowEdge = 0.25 + Math.sin(x * 0.085) * 0.065 + Math.sin(x * 0.23) * 0.032 + (rand() - 0.5) * 0.04;
    const ey = snowEdge * h;
    const sg = ctx.createLinearGradient(x, 0, x, ey + 28);
    sg.addColorStop(0, 'rgba(255,255,255,0.95)');
    sg.addColorStop(0.75, 'rgba(232,240,252,0.88)');
    sg.addColorStop(1, 'rgba(205,218,238,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x, 0, 5, ey + 28);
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

function createStonePathTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#69645b';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(404);
  for (let i = 0; i < 65; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 10 + rand() * 18;
    ctx.fillStyle = rand() > 0.5 ? '#827e74' : '#56524a';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.2, r * 0.85, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(28,26,22,0.48)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  return tex;
}

export function buildJapaneseVillage(
  maxAniso: number,
  options: JapaneseVillageOptions = {}
): JapaneseVillageRefs {
  const { grassNearCount = 2800, grassMidCount = 2200, aoEnabled = true } = options;
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared soft contact AO texture for trees, boulders, sheep & cows
  const contactAoTex = aoEnabled ? track(createContactAOTexture(0.46)) : null;
  const contactAoMat = contactAoTex
    ? track(new THREE.MeshBasicMaterial({ map: contactAoTex, transparent: true, opacity: 0.72, depthWrite: false }))
    : null;
  const unitAoGeo = contactAoMat ? track(new THREE.PlaneGeometry(1, 1)) : null;
  unitAoGeo?.rotateX(-Math.PI / 2);

  // =========================================================================
  // 1. EXPANSIVE ROLLING VALLEY TERRAIN + SOIL/GRASS/SHORE/ROCK SPLATTING
  // =========================================================================
  const meadow = createMeadowPBR(maxAniso);
  track(meadow.map);
  track(meadow.bumpMap);
  track(meadow.roughnessMap);
  const meadowMat = track(
    new THREE.MeshStandardMaterial({
      map: meadow.map,
      bumpMap: meadow.bumpMap,
      bumpScale: 0.055,
      roughnessMap: meadow.roughnessMap,
      roughness: 0.96,
      metalness: 0,
      vertexColors: true,
    })
  );

  const terrainGeo = track(new THREE.PlaneGeometry(88, 96, 80, 80));
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const wx = tPos.getX(i) - 48.35;
    const wz = tPos.getZ(i) - 4.0;
    let wy = getGroundHeight(wx, wz);
    if ((wx > -8.0 && wz > 2.5) || Math.hypot(wx, wz - 93.0) < 84.0) {
      wy = Math.min(wy, -1.85);
    }
    tPos.setY(i, wy);
  }
  terrainGeo.computeVertexNormals();
  const tNorm = terrainGeo.attributes.normal as THREE.BufferAttribute;
  const splatCols = new Float32Array(tPos.count * 3);
  const cBase = new THREE.Color(0xb8c49e);
  const cDry = new THREE.Color(0xc4b892);
  const cSoil = new THREE.Color(0x9a8264);
  const cShore = new THREE.Color(0x7c715c);
  const cRock = new THREE.Color(0x7c8284);
  const cTmp = new THREE.Color();
  for (let i = 0; i < tPos.count; i++) {
    const wx = tPos.getX(i) - 48.35;
    const wz = tPos.getZ(i) - 4.0;
    const ny = tNorm.getY(i);
    const nPatch = fbm2D(wx * 0.14 + 5.1, wz * 0.14 - 3.2, 3);
    cTmp.copy(cBase).lerp(cDry, THREE.MathUtils.clamp((nPatch - 0.35) * 1.4, 0, 0.55));
    const pondD = Math.hypot((wx + 11.4) / 4.2, (wz - 2.6) / 3.2);
    if (pondD < 1.28) {
      cTmp.lerp(cShore, THREE.MathUtils.clamp((1.28 - pondD) / 0.5, 0, 0.85));
    }
    const pathZ = -0.35 + Math.sin(((wx + 5.6) / -0.95) * 0.36) * 1.85;
    if (wx < -5.0 && wx > -29.0) {
      const pd = Math.abs(wz - pathZ);
      if (pd < 1.35) cTmp.lerp(cSoil, (1 - pd / 1.35) * 0.6);
    }
    cTmp.lerp(cRock, THREE.MathUtils.clamp((0.94 - ny) * 6.0, 0, 0.72));
    splatCols[i * 3] = cTmp.r;
    splatCols[i * 3 + 1] = cTmp.g;
    splatCols[i * 3 + 2] = cTmp.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(splatCols, 3));
  const terrain = new THREE.Mesh(terrainGeo, meadowMat);
  terrain.position.set(-48.35, 0, -4.0);
  terrain.receiveShadow = true;
  group.add(terrain);

  // =========================================================================
  // 2. ICONIC 3D MT. FUJI + MISTY RINGS + CRAGGY FLANKING RIDGES
  // =========================================================================
  const fujiTex = track(createFujiTexture(maxAniso));
  const fujiMat = track(new THREE.MeshStandardMaterial({ map: fujiTex, roughness: 0.9, metalness: 0.02 }));
  const fujiPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    fujiPts.push(new THREE.Vector2(THREE.MathUtils.lerp(28, 3.0, Math.pow(t, 0.72)), t * 23.5));
  }
  const fujiMesh = new THREE.Mesh(track(new THREE.LatheGeometry(fujiPts, 48)), fujiMat);
  fujiMesh.position.set(-64, 0.2, -3.5);
  group.add(fujiMesh);

  const mistMat = track(
    new THREE.MeshBasicMaterial({ color: 0xf4eee6, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })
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

  const ridgeFarMat = track(new THREE.MeshStandardMaterial({ color: 0x455866, roughness: 0.96 }));
  const ridgeMidMat = track(new THREE.MeshStandardMaterial({ color: 0x3b583e, roughness: 0.94 }));
  const hillGeo = track(new THREE.ConeGeometry(16, 13, 30, 8));
  const hPos = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vy = hPos.getY(i);
    const vz = hPos.getZ(i);
    const t = THREE.MathUtils.clamp((vy + 6.5) / 13, 0, 1);
    const n = (fbm2D(vx * 0.14 + 2.1, vz * 0.14 - 3.4, 3) - 0.45) * 0.46 * (1 - t * 0.25);
    hPos.setXYZ(i, vx * (1 + n * 0.65), vy + n * 2.6, vz * (1 + n * 0.65));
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
    h.position.set(hx as number, (hy as number) + (sy as number) * 4.2, hz as number);
    h.scale.set(sx as number, sy as number, sz as number);
    group.add(h);
  });

  // =========================================================================
  // 3. WEATHERED PBR ROCKS & STONES, PATH, BRIDGE, FENCE & LANTERNS
  // =========================================================================
  const rockPbr = createRockPBR(maxAniso);
  track(rockPbr.map);
  track(rockPbr.bumpMap);
  track(rockPbr.roughnessMap);

  const rockMat = track(
    new THREE.MeshStandardMaterial({
      map: rockPbr.map,
      bumpMap: rockPbr.bumpMap,
      bumpScale: 0.055,
      roughnessMap: rockPbr.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  const displacedBoulderMat = track(
    new THREE.MeshStandardMaterial({
      map: rockPbr.map,
      bumpMap: rockPbr.bumpMap,
      bumpScale: 0.065,
      roughnessMap: rockPbr.roughnessMap,
      roughness: 0.94,
      metalness: 0.04,
      vertexColors: true,
    })
  );

  // Sculpted weathered boulder variants with moss-tinted upward ledges
  const createBoulderGeo = (seed: number, radius: number) => {
    const geo = track(new THREE.IcosahedronGeometry(radius, 3));
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const len = Math.hypot(vx, vy, vz) || 1;
      const nx = vx / len;
      const ny = vy / len;
      const nz = vz / len;
      const n = fbm2D(nx * 2.2 + seed * 3.1, nz * 2.2 + ny * 1.4 + seed * 2.7, 4);
      const disp = 0.72 + n * 0.48 + Math.sin(ny * 9.0 + seed) * 0.04;
      const flatBot = ny < -0.35 ? 0.66 : 1.0;
      pos.setXYZ(i, vx * disp, vy * disp * flatBot, vz * disp);
    }
    geo.computeVertexNormals();
    const norm = geo.attributes.normal as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const cStone = new THREE.Color(0xc8c8c4);
    const cDark = new THREE.Color(0x6c6e6d);
    const cMoss = new THREE.Color(0x6e854c);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const ny = norm.getY(i);
      const rLen = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)) / radius;
      tmp.copy(cDark).lerp(cStone, THREE.MathUtils.clamp((rLen - 0.68) * 2.2, 0, 1));
      tmp.lerp(cMoss, THREE.MathUtils.clamp((ny - 0.46) * 2.6, 0, 0.72));
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  };
  const boulderGeos = [createBoulderGeo(1.1, 0.34), createBoulderGeo(4.3, 0.38), createBoulderGeo(7.9, 0.3)];

  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const rx = -11.4 + Math.cos(ang) * 3.55;
    const rz = 2.6 + Math.sin(ang) * 2.55;
    const rk = new THREE.Mesh(boulderGeos[i % boulderGeos.length], displacedBoulderMat);
    rk.position.set(rx, getGroundHeight(rx, rz) + 0.04, rz);
    rk.scale.set(1.0 + (i % 3) * 0.3, 0.58 + (i % 2) * 0.16, 0.92 + (i % 2) * 0.28);
    rk.rotation.set(((i % 3) - 1) * 0.08, ang, ((i % 2) - 0.5) * 0.08);
    group.add(rk);
  }

  // Stone-paved Kyoto garden path
  const stoneTex = track(createStonePathTexture(maxAniso));
  const stonePathMat = track(
    new THREE.MeshStandardMaterial({
      map: stoneTex,
      bumpMap: rockPbr.bumpMap,
      bumpScale: 0.036,
      roughness: 0.78,
      envMapIntensity: 1.15,
    })
  );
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

  // Arched Red Japanese Footbridge (Taiko-bashi) over Koi pond
  const vermilionMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xb62b22,
      roughness: 0.34,
      metalness: 0.1,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    })
  );
  const darkTimberMat = track(new THREE.MeshStandardMaterial({ color: 0x2d2018, roughness: 0.84 }));
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(-11.4, -0.26, 2.6);
  bridgeGroup.rotation.y = 0.25;
  const bridgeRailPtsL: THREE.Vector3[] = [];
  const bridgeRailPtsR: THREE.Vector3[] = [];
  const giboshiMat = track(new THREE.MeshStandardMaterial({ color: 0xd4ad5c, roughness: 0.24, metalness: 0.92, envMapIntensity: 1.4 }));
  const giboshiGeo = track(new THREE.SphereGeometry(0.058, 10, 8));
  for (let i = 0; i < 9; i++) {
    const t = (i / 8) * 2 - 1;
    const bx = t * 1.95;
    const by = (1 - t * t) * 0.62 + 0.05;
    const plank = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.08, 1.05)), darkTimberMat);
    plank.position.set(bx, by, 0);
    plank.rotation.z = -t * 0.42;
    bridgeGroup.add(plank);
    [-0.5, 0.5].forEach((rz) => {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.44, 0.08)), vermilionMat);
      post.position.set(bx, by + 0.22, rz);
      bridgeGroup.add(post);
      if (i === 0 || i === 4 || i === 8) {
        const cap = new THREE.Mesh(giboshiGeo, giboshiMat);
        cap.scale.set(1, 1.25, 1);
        cap.position.set(bx, by + 0.47, rz);
        bridgeGroup.add(cap);
      }
    });
    bridgeRailPtsL.push(new THREE.Vector3(bx, by + 0.42, -0.5));
    bridgeRailPtsR.push(new THREE.Vector3(bx, by + 0.42, 0.5));
  }
  const railGeoL = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bridgeRailPtsL), 20, 0.036, 8, false));
  const railGeoR = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bridgeRailPtsR), 20, 0.036, 8, false));
  bridgeGroup.add(new THREE.Mesh(railGeoL, vermilionMat));
  bridgeGroup.add(new THREE.Mesh(railGeoR, vermilionMat));
  group.add(bridgeGroup);

  // Bamboo Garden Fence
  const bambooMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x768649,
      roughness: 0.42,
      clearcoat: 0.28,
      clearcoatRoughness: 0.32,
      envMapIntensity: 1.1,
    })
  );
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

  // Stone Lanterns (Tōrō) with warm glowing cores
  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffe4aa, emissive: 0xffae4a, emissiveIntensity: 1.45, roughness: 0.25 })
  );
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
  // 4. SUB-SYSTEMS: WATER/FISH, FLORA, ARCHITECTURE, ANIMALS, GRASS
  // =========================================================================
  const waterAndFish = buildVillageWaterAndFish(maxAniso);
  disposables.push(waterAndFish);
  group.add(waterAndFish.group);

  const flora = buildVillageFlora(maxAniso, getGroundHeight, unitAoGeo, contactAoMat);
  disposables.push(flora);
  group.add(flora.group);

  const architecture = buildVillageArchitecture(
    maxAniso,
    getGroundHeight,
    rockMat,
    vermilionMat,
    darkTimberMat,
    lanternGlowMat
  );
  disposables.push(architecture);
  group.add(architecture.group);

  const grassSystem = buildRealisticGrass({
    nearCount: grassNearCount,
    midCount: grassMidCount,
    getGroundHeight,
  });
  disposables.push(grassSystem);
  group.add(grassSystem.group);

  // Scattered Meadow Wildflowers (single InstancedMesh)
  const randGrass = mulberry32(808);
  const gDummy = new THREE.Object3D();
  const gColor = new THREE.Color();
  const flowerGeo = track(new THREE.SphereGeometry(0.048, 6, 4));
  const flowerMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const flowerCount = 80;
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerColors = [0xf6dc7a, 0xffc2d4, 0xfaf6f0, 0xf2ad66, 0xd4beff];
  let fi = 0;
  for (let i = 0; i < flowerCount * 2 && fi < flowerCount; i++) {
    const fx = -5.8 - randGrass() * 19.0;
    const fz = -9.5 + randGrass() * 17.0;
    if (Math.hypot((fx + 11.4) / 3.9, (fz - 2.6) / 2.9) < 1.05) continue;
    if (fx > -7.2 && fz > 2.4) continue;
    gDummy.position.set(fx, getGroundHeight(fx, fz) + 0.14 + randGrass() * 0.06, fz);
    gDummy.rotation.set(0, 0, 0);
    gDummy.scale.setScalar(0.75 + randGrass() * 0.55);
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
  // 5. NATURAL ENVIRONMENTAL PARTICLES (ALPHA PETALS + POND MIST WISPS)
  // =========================================================================
  const petalTex = track(createPetalTexture());
  const petalCount = 88;
  const petalGeo = track(new THREE.PlaneGeometry(0.11, 0.11));
  const petalMat = track(
    new THREE.MeshBasicMaterial({
      map: petalTex,
      transparent: true,
      alphaTest: 0.2,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalDummy = new THREE.Object3D();
  const petalState = Array.from({ length: petalCount }, (_, i) => ({
    x: -6.2 - ((i * 2.37) % 20),
    y: 0.5 + ((i * 1.13) % 4.6),
    z: -8.5 + ((i * 1.91) % 16),
    speedY: 0.26 + (i % 5) * 0.07,
    phase: i * 0.43,
  }));
  group.add(petalInst);

  // Soft water-surface mist wisps drifting gently over the Koi pond
  const mistTex = track(createMistTexture());
  const pondMistMat = track(
    new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const pondMistGeo = track(new THREE.PlaneGeometry(2.6, 2.2));
  pondMistGeo.rotateX(-Math.PI / 2);
  const pondWisps: { mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const wisp = new THREE.Mesh(pondMistGeo, pondMistMat);
    const bx = -11.4 + (i - 1.5) * 1.3;
    const bz = 2.6 + (i % 2 === 0 ? -0.6 : 0.6);
    wisp.position.set(bx, -0.22 + i * 0.03, bz);
    pondWisps.push({ mesh: wisp, baseX: bx, baseZ: bz, phase: i * 1.7 });
    group.add(wisp);
  }

  const update = (
    dt: number,
    elapsed: number,
    inLabOrArena: boolean,
    sunLight?: THREE.DirectionalLight,
    hemiLight?: THREE.HemisphereLight,
    fog?: THREE.Fog | THREE.FogExp2 | null
  ) => {
    if (inLabOrArena) return;

    const { rainIntensity, nightBlend, windStrength } = villageWeatherState;

    if (sunLight && hemiLight) {
      grassSystem.update(elapsed, sunLight, hemiLight, fog ?? null, windStrength);
    }
    flora.update(elapsed, windStrength);
    waterAndFish.update(elapsed, rainIntensity, windStrength);
    architecture.update(elapsed, nightBlend, rainIntensity, windStrength);

    // Wet sheen on stones & path during rain
    rockMat.roughness = THREE.MathUtils.lerp(0.92, 0.52, rainIntensity);
    stonePathMat.roughness = THREE.MathUtils.lerp(0.88, 0.44, rainIntensity);

    // Subtle mist over Koi pond (richer at night & during rain)
    pondMistMat.opacity = 0.14 + rainIntensity * 0.14 + nightBlend * 0.08;
    for (let i = 0; i < pondWisps.length; i++) {
      const pw = pondWisps[i];
      pw.mesh.position.x = pw.baseX + Math.sin(elapsed * 0.25 + pw.phase) * 0.65;
      pw.mesh.position.z = pw.baseZ + Math.cos(elapsed * 0.2 + pw.phase) * 0.45;
      pw.mesh.rotation.y = elapsed * 0.06 + pw.phase;
    }

    // Distant mountain mist drift
    for (let i = 0; i < mistRings.length; i++) {
      const mr = mistRings[i];
      mr.position.z = (mr.userData.baseZ as number) + Math.sin(elapsed * 0.14 + (mr.userData.phase as number)) * 2.2;
    }

    // Drifting alpha-masked cherry blossom petals responsive to live wind
    const windDriftX = (0.3 + Math.sin(elapsed * 0.85) * 0.2) * windStrength * dt;
    const windDriftZ = (0.48 + Math.cos(elapsed * 0.7) * 0.22) * windStrength * dt;
    for (let i = 0; i < petalCount; i++) {
      const p = petalState[i];
      p.y -= p.speedY * dt;
      p.x -= windDriftX + Math.sin(elapsed * 2.1 + p.phase) * 0.16 * dt;
      p.z += windDriftZ + Math.cos(elapsed * 1.7 + p.phase) * 0.2 * dt;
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
  };

  return {
    group,
    cottageWindowMats: architecture.cottageWindowMats,
    pondMat: waterAndFish.pondMat,
    villageSmoke: architecture.villageSmoke,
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
