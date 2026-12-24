import * as THREE from 'three';
import { ARMOR_SUITS, createArmorTextureSuite, type ArmorTextureSuite, type SuitSpec } from './buildSuits';
import { loadGltfWithRetry } from './loadGltfWithRetry';
import { buildCombatRobots, type CombatRobotRef } from './buildRobots';
import type { ColliderBox } from './buildBedroom';

export const LAB_MIN_X = -6.2;
export const LAB_MAX_X = 6.2;
export const LAB_MIN_Z = 3.6;
export const LAB_MAX_Z = 13.0;
export const LAB_H = 4.2;

// Massive 160m diameter x 80m tall realistic Aerospace Combat Testing Dome!
// North tangent sits exactly at z = 93.0 - 80.0 = 13.0 (meets the twin blast doors seamlessly).
export const DOME_CENTER_X = 0;
export const DOME_CENTER_Z = 93.0;
export const DOME_RADIUS = 80.0;
export const BLAST_DOOR_Z = 13.0;
export const BLAST_DOOR_HALF_W = 3.2;

export interface PlatformBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

export interface SuitBayRef {
  spec: SuitSpec;
  suitGroup: THREE.Group;
  ringMat: THREE.MeshStandardMaterial;
  spotLight?: THREE.PointLight;
  equipped: boolean;
  chestWorldPos?: THREE.Vector3;
}

export interface CombatDroneRef {
  id: number;
  group: THREE.Group;
  hitTarget: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  ampX: number;
  ampY: number;
  ampZ: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  flashTimer: number;
  stunTimer: number;
  recoilOffset: THREE.Vector3;
}

export interface SciFiLabRefs {
  group: THREE.Group;
  texSuite: ArmorTextureSuite;
  colliders: ColliderBox[];
  platforms: PlatformBox[];
  interactables: THREE.Object3D[];
  suitBays: SuitBayRef[];
  drones: CombatDroneRef[];
  robots: CombatRobotRef[];
  holoRings: THREE.Object3D[];
  blastDoorLeft: THREE.Group;
  blastDoorRight: THREE.Group;
  blastDoorLedMat: THREE.MeshStandardMaterial;
  holoConsoleLight: THREE.PointLight;
  labLights: THREE.PointLight[];
  domeGroup: THREE.Group;
  domeMesh: THREE.Mesh;
  setSuitEquipped: (suitId: string | null) => void;
  updateHoverSuit: (elapsed: number) => void;
  setDomeLightsActive: (active: boolean) => void;
  setLabGeometryVisible: (visible: boolean) => void;
  resetDrones: () => void;
  dispose: () => void;
}

function createLabFloorTexture(maxAniso: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#161c25';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let py = 0; py < 4; py++) {
    for (let px = 0; px < 4; px++) {
      ctx.fillStyle = (px + py) % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(px * 128, py * 128, 128, 128);
    }
  }

  let seed = 19;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(rand() * size, rand() * size, 22, 1.5);
  }

  ctx.strokeStyle = '#0a0e13';
  ctx.lineWidth = 4;
  bctx.strokeStyle = '#1e1e1e';
  bctx.lineWidth = 4;
  for (let p = 0; p <= size; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, size);
    bctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, p);
    bctx.lineTo(size, p);
    bctx.stroke();
  }

  ctx.strokeStyle = 'rgba(84,218,255,0.22)';
  ctx.lineWidth = 1.6;
  for (let y = 0; y < size; y += 128) {
    for (let x = 0; x < size; x += 128) {
      ctx.strokeRect(x + 12, y + 12, 104, 104);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAniso);

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(4, 3);
  return { map, bump };
}

// Realistic poured industrial concrete slab texture with subtle aggregate & expansion joints
function createConcreteFloorTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;
  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  ctx.fillStyle = '#363b42';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, size, size);

  let seed = 409;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Subtle slab tint variations (realistic poured concrete bays)
  for (let py = 0; py < 4; py++) {
    for (let px = 0; px < 4; px++) {
      const shade = 50 + Math.floor(rand() * 14);
      ctx.fillStyle = `rgba(${shade},${shade + 3},${shade + 7},0.55)`;
      ctx.fillRect(px * 128, py * 128, 128, 128);
      const rg = 180 + Math.floor(rand() * 40);
      rctx.fillStyle = `rgb(${rg},${rg},${rg})`;
      rctx.fillRect(px * 128, py * 128, 128, 128);
    }
  }

  // Fine mineral aggregate & subtle wear blotches
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const lum = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
    ctx.fillStyle = lum;
    ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 3);
    bctx.fillStyle = rand() > 0.5 ? 'rgba(180,180,180,0.22)' : 'rgba(70,70,70,0.22)';
    bctx.fillRect(x, y, 2, 2);
  }

  // Subtle darkened scuff patches for lived-in testing bay feel
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 42;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, 'rgba(18,21,25,0.18)');
    grad.addColorStop(1, 'rgba(18,21,25,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Crisp concrete expansion joint seams
  ctx.strokeStyle = '#1e2228';
  ctx.lineWidth = 3;
  bctx.strokeStyle = '#202020';
  bctx.lineWidth = 4;
  for (let p = 0; p <= size; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, size);
    bctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, p);
    bctx.lineTo(size, p);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(20, 20);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAniso);

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(20, 20);

  const roughness = new THREE.CanvasTexture(r);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(20, 20);

  return { map, bump, roughness };
}

// Matte painted aerospace range markings overlay (transparent PNG-style canvas decal)
function createRangeMarkingsTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const scale = size / (DOME_RADIUS * 2);

  // Subtle matte white/gray concentric distance range circles (20m, 40m, 60m, 74m)
  [20, 40, 60, 74].forEach((rMeters, idx) => {
    ctx.strokeStyle = idx === 3 ? 'rgba(222, 180, 66, 0.55)' : 'rgba(224, 230, 238, 0.28)';
    ctx.lineWidth = idx === 3 ? 6 : 3;
    if (idx === 1) ctx.setLineDash([18, 12]);
    else ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, cy, rMeters * scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(225, 232, 240, 0.42)';
    ctx.font = 'bold 20px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${rMeters}M`, cx, cy - rMeters * scale + 24);
  });

  // Subtle painted North-South & East-West compass crosshairs
  ctx.strokeStyle = 'rgba(224, 230, 238, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 74 * scale);
  ctx.lineTo(cx, cy + 74 * scale);
  ctx.moveTo(cx - 74 * scale, cy);
  ctx.lineTo(cx + 74 * scale, cy);
  ctx.stroke();

  // Center aircraft/suit launch pad ring marking
  ctx.strokeStyle = 'rgba(222, 180, 66, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 8 * scale, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(225, 232, 240, 0.36)';
  ctx.font = 'bold 26px "IBM Plex Mono", monospace';
  ctx.fillText('TEST BAY 04', cx, cy + 12 * scale);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

// Architectural steel/acoustic panel texture for the giant dome interior shell
function createDomeShellTexture(maxAniso: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#2d343d';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 64) {
    for (let x = 0; x < size; x += 128) {
      const alt = ((x / 128 + y / 64) % 2) === 0;
      ctx.fillStyle = alt ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(x, y, 128, 64);
      ctx.strokeStyle = '#1b2026';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 128, 64);
      bctx.strokeStyle = '#282828';
      bctx.lineWidth = 3;
      bctx.strokeRect(x, y, 128, 64);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(14, 6);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAniso);

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(14, 6);
  return { map, bump };
}

function createHazardStripeTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#20262f';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#c98e29';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createPlaqueTexture(spec: SuitSpec, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 164;
  const ctx = c.getContext('2d')!;
  const hex = `#${spec.reactor.toString(16).padStart(6, '0')}`;

  ctx.fillStyle = '#0c121b';
  ctx.fillRect(0, 0, 512, 164);
  ctx.strokeStyle = hex;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 152);

  ctx.fillStyle = hex;
  ctx.font = 'bold 34px "IBM Plex Mono", monospace';
  ctx.fillText(spec.mark, 24, 44);

  ctx.fillStyle = '#f2f7fc';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(spec.name.toUpperCase(), 24, 76);

  ctx.fillStyle = '#bcd6ed';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillText(`[Q] ${spec.abilityName.toUpperCase()}`, 24, 108);

  ctx.fillStyle = '#97c4e8';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillText(`[X] ${spec.techniqueName.toUpperCase()}`, 24, 132);

  ctx.fillStyle = '#7ea3c4';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText(`[V] ${spec.overdriveName.toUpperCase()}`, 24, 152);

  ctx.fillStyle = hex;
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('[E] EQUIP', 486, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createSignTexture(text: string, sub: string, accent: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 140;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0b1119';
  ctx.fillRect(0, 0, 768, 140);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 756, 128);
  ctx.fillStyle = accent;
  ctx.font = '700 40px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, 384, 68);
  ctx.fillStyle = '#b9c6d6';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(sub, 384, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createBlastDoorTexture(isLeft: boolean, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#262f3b';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#121820';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 476);
  ctx.strokeStyle = '#3d495a';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, 448, 448);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect((i * 73) % 512, (i * 41) % 512, 60, 2);
  }

  ctx.fillStyle = '#d99a32';
  ctx.font = 'bold 46px "IBM Plex Mono", monospace';
  ctx.textAlign = isLeft ? 'right' : 'left';
  ctx.fillText(isLeft ? 'TEST' : 'BAY', isLeft ? 484 : 28, 224);
  ctx.fillStyle = '#dce6f2';
  ctx.font = 'bold 34px "IBM Plex Mono", monospace';
  ctx.fillText(isLeft ? 'HANGAR' : '160M', isLeft ? 484 : 28, 274);

  ctx.fillStyle = '#c98e29';
  const sx = isLeft ? 492 : 0;
  for (let y = 0; y < 512; y += 44) {
    ctx.fillRect(sx, y, 20, 22);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildSciFiLab(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean): SciFiLabRefs {
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const platforms: PlatformBox[] = [];
  const interactables: THREE.Object3D[] = [];
  const suitBays: SuitBayRef[] = [];
  const drones: CombatDroneRef[] = [];
  const holoRings: THREE.Object3D[] = [];
  const labLights: THREE.PointLight[] = [];
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const texSuite = createArmorTextureSuite(maxAniso);

  const labFloorTex = createLabFloorTexture(maxAniso);
  track(labFloorTex.map);
  track(labFloorTex.bump);
  const concreteTex = createConcreteFloorTexture(maxAniso);
  track(concreteTex.map);
  track(concreteTex.bump);
  track(concreteTex.roughness);
  const markingsTex = createRangeMarkingsTexture(maxAniso);
  track(markingsTex);
  const domeShellTex = createDomeShellTexture(maxAniso);
  track(domeShellTex.map);
  track(domeShellTex.bump);
  const hazardTex = createHazardStripeTexture(maxAniso);
  track(hazardTex);

  const labFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: labFloorTex.map,
      bumpMap: labFloorTex.bump,
      bumpScale: 0.016,
      roughness: 0.28,
      metalness: 0.65,
    })
  );
  const concreteFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      bumpMap: concreteTex.bump,
      bumpScale: 0.025,
      roughnessMap: concreteTex.roughness,
      roughness: 0.88,
      metalness: 0.08,
    })
  );
  const wallAlloyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x202733, roughness: 0.46, metalness: 0.58 })
  );
  const darkRibMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.36, metalness: 0.8 })
  );
  const structuralSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.44, metalness: 0.78 })
  );
  const concreteWallMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b4149, roughness: 0.86, metalness: 0.06 })
  );
  const brushedSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x9aa6b5, roughness: 0.22, metalness: 0.92 })
  );
  const cyanStripMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8ad6e8, emissive: 0x2692b3, emissiveIntensity: 0.3 })
  );
  const amberStripMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdcc4a0, emissive: 0xb8702c, emissiveIntensity: 0.26 })
  );
  const bayLightMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe3e8ee, emissive: 0xc2cdd8, emissiveIntensity: 0.5, roughness: 0.28 })
  );
  const blastDoorLedMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe09638, emissive: 0xb86418, emissiveIntensity: 0.48 })
  );
  const glassFinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa6e4ff,
      transparent: true,
      opacity: isSoftwareGl ? 0.08 : 0.05,
      roughness: 0.08,
      metalness: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 1. HALL OF ARMOR LAB SHELL (z: 3.6 -> 13.0, x: -6.2 -> +6.2, h: 4.2m)
  // =========================================================================
  const labW = LAB_MAX_X - LAB_MIN_X;
  const labD = LAB_MAX_Z - LAB_MIN_Z;
  const labMidZ = (LAB_MIN_Z + LAB_MAX_Z) / 2;

  const labFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(labW, labD)), labFloorMat);
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.position.set(0, 0.002, labMidZ);
  labFloor.receiveShadow = true;
  group.add(labFloor);

  const labCeiling = new THREE.Mesh(track(new THREE.PlaneGeometry(labW, labD)), darkRibMat);
  labCeiling.rotation.x = Math.PI / 2;
  labCeiling.position.set(0, LAB_H, labMidZ);
  group.add(labCeiling);

  const addNorthWallSeg = (w: number, h: number, cx: number, cy: number) => {
    const m = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), wallAlloyMat);
    m.position.set(cx, cy, LAB_MIN_Z + 0.015);
    group.add(m);
  };
  const lw = -2.22 - LAB_MIN_X;
  addNorthWallSeg(lw, LAB_H, LAB_MIN_X + lw / 2, LAB_H / 2);
  const rw = LAB_MAX_X - -1.28;
  addNorthWallSeg(rw, LAB_H, -1.28 + rw / 2, LAB_H / 2);
  addNorthWallSeg(0.94, LAB_H - 2.16, -1.75, 2.16 + (LAB_H - 2.16) / 2);

  const westLabWall = new THREE.Mesh(track(new THREE.PlaneGeometry(labD, LAB_H)), wallAlloyMat);
  westLabWall.rotation.y = Math.PI / 2;
  westLabWall.position.set(LAB_MIN_X, LAB_H / 2, labMidZ);
  group.add(westLabWall);

  const eastLabWall = new THREE.Mesh(track(new THREE.PlaneGeometry(labD, LAB_H)), wallAlloyMat);
  eastLabWall.rotation.y = -Math.PI / 2;
  eastLabWall.position.set(LAB_MAX_X, LAB_H / 2, labMidZ);
  group.add(eastLabWall);

  // =========================================================================
  // 2. HEAVY TWIN SLIDING BLAST DOORS -> 160M TESTING BAY DOME (z = 13.0)
  // =========================================================================
  const archH = 3.5;
  const addSouthSeg = (w: number, h: number, cx: number, cy: number) => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, 0.36)), darkRibMat);
    m.position.set(cx, cy, BLAST_DOOR_Z);
    group.add(m);
  };
  const sideW = LAB_MAX_X - BLAST_DOOR_HALF_W;
  addSouthSeg(sideW, LAB_H, -BLAST_DOOR_HALF_W - sideW / 2, LAB_H / 2);
  addSouthSeg(sideW, LAB_H, BLAST_DOOR_HALF_W + sideW / 2, LAB_H / 2);
  addSouthSeg(BLAST_DOOR_HALF_W * 2, LAB_H - archH, 0, archH + (LAB_H - archH) / 2);

  const topTrim = new THREE.Mesh(track(new THREE.BoxGeometry(BLAST_DOOR_HALF_W * 2 + 0.24, 0.09, 0.42)), blastDoorLedMat);
  topTrim.position.set(0, archH + 0.03, BLAST_DOOR_Z);
  group.add(topTrim);
  [-BLAST_DOOR_HALF_W, BLAST_DOOR_HALF_W].forEach((ax) => {
    const sideTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, archH, 0.42)), blastDoorLedMat);
    sideTrim.position.set(ax, archH / 2, BLAST_DOOR_Z);
    group.add(sideTrim);
  });

  const doorTexL = createBlastDoorTexture(true, maxAniso);
  track(doorTexL);
  const doorTexR = createBlastDoorTexture(false, maxAniso);
  track(doorTexR);

  const makeBlastLeaf = (isLeft: boolean) => {
    const g = new THREE.Group();
    const w = BLAST_DOOR_HALF_W + 0.05;
    const mat = track(
      new THREE.MeshStandardMaterial({
        map: isLeft ? doorTexL : doorTexR,
        roughness: 0.38,
        metalness: 0.78,
      })
    );
    const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(w, archH, 0.22)), mat);
    leaf.position.set(isLeft ? -w / 2 : w / 2, archH / 2, 0);
    leaf.userData.action = 'training-door';
    leaf.userData.label = 'Open / Seal Training Bay Blast Door';
    leaf.layers.enable(1);
    interactables.push(leaf);
    g.add(leaf);

    const bar = new THREE.Mesh(
      track(new THREE.BoxGeometry(w - 0.16, 0.22, 0.26)),
      track(new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.48 }))
    );
    bar.position.set(isLeft ? -w / 2 : w / 2, 0.14, 0);
    g.add(bar);

    const rib = new THREE.Mesh(track(new THREE.BoxGeometry(w - 0.2, 0.14, 0.28)), brushedSteelMat);
    rib.position.set(isLeft ? -w / 2 : w / 2, archH * 0.52, 0);
    g.add(rib);

    g.position.set(0, 0, BLAST_DOOR_Z);
    return g;
  };
  const blastDoorLeft = makeBlastLeaf(true);
  const blastDoorRight = makeBlastLeaf(false);
  group.add(blastDoorLeft, blastDoorRight);

  const addDoorConsole = (cx: number, cz: number, ry: number) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    cg.rotation.y = ry;
    const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 1.15, 0.34)), darkRibMat);
    ped.position.y = 0.575;
    cg.add(ped);
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.04, 0.24)), blastDoorLedMat);
    pad.position.set(0, 1.18, 0);
    pad.rotation.x = 0.42;
    pad.userData.action = 'training-door';
    pad.userData.label = 'Open / Seal Training Bay Blast Door';
    pad.layers.enable(1);
    interactables.push(pad);
    cg.add(pad);
    group.add(cg);
    colliders.push({ minX: cx - 0.28, maxX: cx + 0.28, minZ: cz - 0.24, maxZ: cz + 0.24 });
  };
  addDoorConsole(-3.85, 12.45, 0);
  addDoorConsole(3.85, 14.3, Math.PI);

  const trainSignTex = createSignTexture(
    'TEST BAY 04 // 160M DOME',
    'BLAST DOOR [E] · FLIGHT [F] · Q / X / V SUIT POWERS',
    '#d9b066',
    maxAniso
  );
  track(trainSignTex);
  const trainSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.2, 0.72)),
    track(new THREE.MeshBasicMaterial({ map: trainSignTex }))
  );
  trainSign.rotation.y = Math.PI;
  trainSign.position.set(0, archH + 0.44, BLAST_DOOR_Z - 0.22);
  group.add(trainSign);

  // Seamless concrete & steel blast tunnel (z: 13.0 -> 17.5) entering the 160m bay
  const corrFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 5.2)), concreteFloorMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(0, 0.002, 15.2);
  group.add(corrFloor);
  const corrCeil = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 5.2)), structuralSteelMat);
  corrCeil.rotation.x = Math.PI / 2;
  corrCeil.position.set(0, 4.2, 15.2);
  group.add(corrCeil);
  [-3.5, 3.5].forEach((cx) => {
    const cWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 4.2, 5.0)), concreteWallMat);
    cWall.position.set(cx, 2.1, 15.2);
    group.add(cWall);
  });

  // Glowing central runway strips in Lab
  [-0.9, 0.9].forEach((rx) => {
    const strip = new THREE.Mesh(track(new THREE.PlaneGeometry(0.055, labD - 0.6)), cyanStripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(rx, 0.006, labMidZ);
    group.add(strip);
  });

  for (let rz = 4.9; rz <= 12.2; rz += 2.35) {
    const rib = new THREE.Mesh(track(new THREE.BoxGeometry(labW, 0.24, 0.28)), darkRibMat);
    rib.position.set(0, LAB_H - 0.12, rz);
    group.add(rib);
  }

  const hallSignTex = createSignTexture(
    'STARK ARMOR BAY // IRON MAN',
    'CLICK OR [E] TO EQUIP IRON MAN · BLAST DOOR [E]',
    '#5ee6ff',
    maxAniso
  );
  track(hallSignTex);
  const hallSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.8, 0.66)),
    track(new THREE.MeshBasicMaterial({ map: hallSignTex }))
  );
  hallSign.position.set(-1.75, 2.75, LAB_MIN_Z + 0.05);
  group.add(hallSign);

  // Single clean neutral overhead key light for the Suit Room (low haze, crisp contrast)
  const holoConsoleLight = new THREE.PointLight(0xedf2f7, 0.75, 13.0, 2.0);
  holoConsoleLight.position.set(0, 3.65, 8.2);
  group.add(holoConsoleLight);
  labLights.push(holoConsoleLight);

  // =========================================================================
  // 3. CENTER HERO IRON MAN PEDESTAL (OPEN WALK-AROUND DISPLAY)
  // =========================================================================
  const hoverSuitUpdaters: ((elapsed: number) => void)[] = [];
  const bayCoords: [number, number, number][] = [
    [0, 8.5, Math.PI],
  ];

  ARMOR_SUITS.forEach((spec, idx) => {
    const [bx, bz, rotY] = bayCoords[idx];
    const bay = new THREE.Group();
    bay.position.set(bx, 0, bz);
    bay.rotation.y = rotY;

    // Stepped circular hero podium (open on all sides so players can walk straight around to the arena)
    const pedBase = new THREE.Mesh(track(new THREE.CylinderGeometry(1.18, 1.32, 0.08, 48)), darkRibMat);
    pedBase.position.y = 0.04;
    pedBase.receiveShadow = true;
    bay.add(pedBase);

    const pedMid = new THREE.Mesh(track(new THREE.CylinderGeometry(0.92, 1.04, 0.1, 48)), darkRibMat);
    pedMid.position.y = 0.13;
    pedMid.receiveShadow = true;
    bay.add(pedMid);

    const pedTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.76, 0.84, 0.08, 48)), brushedSteelMat);
    pedTop.position.y = 0.22;
    pedTop.receiveShadow = true;
    bay.add(pedTop);

    const ringMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: spec.reactor, emissiveIntensity: 0.95 })
    );
    const pedRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.78, 0.022, 12, 48)), ringMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.265;
    bay.add(pedRing);

    const outerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.14, 0.014, 10, 48)), ringMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.085;
    bay.add(outerRing);

    // Overhead floating light halo framing the hovering suit from above
    const haloRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.0, 0.024, 12, 48)), ringMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 3.05;
    bay.add(haloRing);

    const haloCap = new THREE.Mesh(track(new THREE.CylinderGeometry(1.03, 0.96, 0.08, 48)), darkRibMat);
    haloCap.position.y = 3.12;
    bay.add(haloCap);

    // Low angled front plaque so nothing blocks Iron Man's silhouette
    const plaqueTex = createPlaqueTexture(spec, maxAniso);
    track(plaqueTex);
    const plaque = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.06, 0.34)),
      track(new THREE.MeshBasicMaterial({ map: plaqueTex }))
    );
    plaque.position.set(0, 0.36, 1.08);
    plaque.rotation.x = -0.58;
    bay.add(plaque);

    const suitGroup = new THREE.Group();
    suitGroup.position.set(0, 0.62, 0.0);
    bay.add(suitGroup);

    // Glowing blue-white plasma thruster plumes on hands & boots (matching reference project)
    const plumeUniforms = { uTime: { value: 0 }, uPower: { value: 0.92 } };
    const plumeMat = track(
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uPower;
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            float axial = smoothstep(0.0, 0.88, vUv.y);
            float coreTip = pow(vUv.y, 1.8);
            vec3 viewDir = normalize(vViewPos);
            float fresnel = pow(abs(dot(normalize(vNormalView), viewDir)), 1.6);
            float machRing = 0.78 + 0.22 * sin(vUv.y * 34.0 + uTime * 52.0);
            float alpha = axial * fresnel * machRing * uPower;
            vec3 outerCol = vec3(0.18, 0.74, 1.0);
            vec3 coreCol = vec3(1.0, 0.98, 0.94);
            vec3 col = mix(outerCol, coreCol, coreTip * fresnel);
            gl_FragColor = vec4(col, alpha * 0.92);
          }
        `,
        uniforms: plumeUniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const bootPlumeGeo = track(new THREE.CylinderGeometry(0.028, 0.095, 0.68, 12, 1, true));
    bootPlumeGeo.translate(0, -0.34, 0);
    const handPlumeGeo = track(new THREE.CylinderGeometry(0.018, 0.052, 0.36, 10, 1, true));
    handPlumeGeo.translate(0, -0.18, 0);
    const coreGlowGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
    const coreGlowMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xdcf6ff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const makeDisplayPlume = (geo: THREE.BufferGeometry) => {
      const m = new THREE.Mesh(geo, plumeMat);
      m.add(new THREE.Mesh(coreGlowGeo, coreGlowMat));
      m.visible = false;
      suitGroup.add(m);
      return m;
    };
    const dispBootL = makeDisplayPlume(bootPlumeGeo);
    const dispBootR = makeDisplayPlume(bootPlumeGeo);
    const dispHandL = makeDisplayPlume(handPlumeGeo);
    const dispHandR = makeDisplayPlume(handPlumeGeo);
    const dispBones: {
      footL?: THREE.Object3D;
      ballL?: THREE.Object3D;
      footR?: THREE.Object3D;
      ballR?: THREE.Object3D;
      handL?: THREE.Object3D;
      midL?: THREE.Object3D;
      handR?: THREE.Object3D;
      midR?: THREE.Object3D;
      chest?: THREE.Object3D;
    } = {};
    const _dispSyncPos = new THREE.Vector3();
    const _dispSyncPosB = new THREE.Vector3();
    let dispModelReady = false;
    let displayMixer: THREE.AnimationMixer | null = null;
    let displayAction: THREE.AnimationAction | null = null;
    let displayFlyTime = 3.17;
    let dispChestOffsetY = 1.2;
    const chestWorldPos = new THREE.Vector3(bx, 1.82, bz);

    const cancelIronManLoad = loadGltfWithRetry(
      '/models/iron_man_fortnite.glb',
      (gltf) => {
        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const targetHeight = 1.98;
        const scale = targetHeight / Math.max(size.y, 0.01);
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        model.rotation.y = 0;

        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            // Skip shadow casting on high-poly display GLB so opening the bedroom door never stalls shadow passes
            mesh.castShadow = false;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              const sm = m as THREE.MeshStandardMaterial;
              if (!sm) return;
              if (typeof sm.envMapIntensity === 'number') sm.envMapIntensity = 1.38;
              [sm.map, sm.normalMap, sm.roughnessMap, sm.metalnessMap].forEach((t) => {
                if (t) t.anisotropy = Math.min(4, maxAniso);
              });
            });
          }
          const n = obj.name.toLowerCase();
          if (!dispBones.footL && /^foot_l/.test(n)) dispBones.footL = obj;
          else if (!dispBones.ballL && /^ball_l/.test(n) && !/end/.test(n)) dispBones.ballL = obj;
          else if (!dispBones.footR && /^foot_r/.test(n)) dispBones.footR = obj;
          else if (!dispBones.ballR && /^ball_r/.test(n) && !/end/.test(n)) dispBones.ballR = obj;
          else if (!dispBones.handL && /^hand_l/.test(n)) dispBones.handL = obj;
          else if (!dispBones.midL && /^middle_01_l/.test(n)) dispBones.midL = obj;
          else if (!dispBones.handR && /^hand_r/.test(n)) dispBones.handR = obj;
          else if (!dispBones.midR && /^middle_01_r/.test(n)) dispBones.midR = obj;
          else if (!dispBones.chest && /^spine_04/.test(n)) dispBones.chest = obj;
        });

        suitGroup.add(model);

        if (gltf.animations && gltf.animations.length > 0) {
          const poseClip =
            gltf.animations.find((a) => /Emote_HighTower_Tomato_ToSuit_CMM\.001$/i.test(a.name)) ??
            gltf.animations.find((a) => /ToSuit/i.test(a.name)) ??
            gltf.animations[0];
          displayMixer = new THREE.AnimationMixer(model);
          displayAction = displayMixer.clipAction(poseClip);
          displayFlyTime = Math.min(3.17, poseClip.duration);
          displayAction.play();
          displayAction.paused = true;
          displayAction.time = displayFlyTime;
          displayMixer.update(0.0001);
        }

        // Cache static bone-local plume & chest offsets ONCE (zero per-frame matrix/mixer overhead)
        suitGroup.updateMatrixWorld(true);
        const cacheMid = (
          p: THREE.Mesh,
          boneA: THREE.Object3D | undefined,
          boneB: THREE.Object3D | undefined,
          weightB: number,
          yOff: number
        ) => {
          if (!boneA) return;
          boneA.getWorldPosition(_dispSyncPos);
          if (boneB) {
            boneB.getWorldPosition(_dispSyncPosB);
            _dispSyncPos.lerp(_dispSyncPosB, weightB);
          }
          suitGroup.worldToLocal(_dispSyncPos);
          p.position.set(_dispSyncPos.x, _dispSyncPos.y + yOff, _dispSyncPos.z);
        };
        cacheMid(dispBootL, dispBones.footL, dispBones.ballL, 0.48, -0.055);
        cacheMid(dispBootR, dispBones.footR, dispBones.ballR, 0.48, -0.055);
        cacheMid(dispHandL, dispBones.handL, dispBones.midL, 0.52, -0.015);
        cacheMid(dispHandR, dispBones.handR, dispBones.midR, 0.52, -0.015);
        const chestLocalY = dispBones.chest
          ? suitGroup.worldToLocal(dispBones.chest.getWorldPosition(_dispSyncPos)).y
          : 1.2;
        dispChestOffsetY = chestLocalY;

        dispModelReady = true;
        dispBootL.visible = dispBootR.visible = dispHandL.visible = dispHandR.visible = true;

        disposables.push({
          dispose: () => {
            displayMixer?.stopAllAction();
            model.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
                mesh.geometry.dispose();
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                mats.forEach((m) => m?.dispose());
              }
            });
          },
        });
      },
      () => {
        // Ignore load failure silently; hitBox still allows equipping
      }
    );
    disposables.push({ dispose: cancelIronManLoad });

    hoverSuitUpdaters.push((elapsed: number) => {
      if (!dispModelReady || !suitGroup.visible) return;
      const hoverY = 0.62 + Math.sin(elapsed * 2.2) * 0.04;
      suitGroup.position.y = hoverY;
      suitGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.06;
      plumeUniforms.uTime.value = elapsed;
      chestWorldPos.set(bx, hoverY + dispChestOffsetY, bz);
      const flicker = 0.92 + Math.sin(elapsed * 42) * 0.08;
      dispBootL.scale.set(1.0, 1.05 * flicker, 1.0);
      dispBootR.scale.set(1.0, 1.05 * flicker, 1.0);
      dispHandL.scale.set(0.9, 0.85 * flicker, 0.9);
      dispHandR.scale.set(0.9, 0.85 * flicker, 0.9);
    });

    const hitBox = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.42, 2.38, 1.28)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitBox.position.set(0, 1.6, 0.0);
    hitBox.userData.action = `suit:${spec.id}`;
    hitBox.userData.label = `Equip ${spec.mark} — ${spec.abilityName}`;
    hitBox.layers.enable(1);
    bay.add(hitBox);
    interactables.push(hitBox);

    suitBays.push({ spec, suitGroup, ringMat, equipped: false, chestWorldPos });
    group.add(bay);
    // Compact circular-equivalent collider so players can walk smoothly around the center pedestal
    colliders.push({ minX: bx - 0.78, maxX: bx + 0.78, minZ: bz - 0.78, maxZ: bz + 0.78 });
  });

  // Armor bays are illuminated by the 2 shared overhead lab lights + RoomEnvironment PMREM

  // =========================================================================
  // 4. MASSIVE 160M REALISTIC AEROSPACE TESTING DOME (CLEAN & UNOBSTRUCTED)
  // =========================================================================
  const domeGroup = new THREE.Group();
  domeGroup.position.set(DOME_CENTER_X, 0, DOME_CENTER_Z);

  // Expansive poured reinforced concrete testing floor (160m diameter)
  const domeFloor = new THREE.Mesh(track(new THREE.CircleGeometry(DOME_RADIUS + 0.8, 96)), concreteFloorMat);
  domeFloor.rotation.x = -Math.PI / 2;
  domeFloor.position.y = 0.002;
  domeFloor.receiveShadow = true;
  domeGroup.add(domeFloor);

  // Crisp subtle matte painted aviation/test-bay markings decal (no neon glow!)
  const markingsMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(DOME_RADIUS * 2, DOME_RADIUS * 2)),
    track(
      new THREE.MeshBasicMaterial({
        map: markingsTex,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  markingsMesh.rotation.x = -Math.PI / 2;
  markingsMesh.position.y = 0.014;
  domeGroup.add(markingsMesh);

  // Vast vaulted architectural steel & acoustic concrete dome shell (160m wide × 80m tall!)
  const domeShellMat = track(
    new THREE.MeshStandardMaterial({
      map: domeShellTex.map,
      bumpMap: domeShellTex.bump,
      bumpScale: 0.04,
      roughness: 0.72,
      metalness: 0.32,
      side: THREE.BackSide,
    })
  );
  const domeMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(DOME_RADIUS, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)),
    domeShellMat
  );
  domeGroup.add(domeMesh);

  // Reinforced concrete perimeter dado apron ring wall (12m tall around the base for grounded realism)
  const apronMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x323840,
      roughness: 0.84,
      metalness: 0.14,
      side: THREE.BackSide,
    })
  );
  const apronWall = new THREE.Mesh(
    track(new THREE.CylinderGeometry(DOME_RADIUS - 0.65, DOME_RADIUS - 0.65, 11.5, 64, 1, true)),
    apronMat
  );
  apronWall.position.y = 5.75;
  domeGroup.add(apronWall);

  // Subtle painted safety yellow baseboard stripe around the perimeter wall
  const safetyBand = new THREE.Mesh(
    track(new THREE.CylinderGeometry(DOME_RADIUS - 0.72, DOME_RADIUS - 0.72, 0.48, 64, 1, true)),
    track(new THREE.MeshStandardMaterial({ color: 0xb89135, roughness: 0.7, side: THREE.BackSide }))
  );
  safetyBand.position.y = 0.9;
  domeGroup.add(safetyBand);

  // 12 REAL 3D Curved Structural Steel I-Beam Arch Ribs + Base Concrete Buttresses
  const archCount = 12;
  const archGeo = track(new THREE.TorusGeometry(DOME_RADIUS - 0.9, 0.85, 8, 40, Math.PI));
  for (let i = 0; i < archCount; i++) {
    // Skip blocking dead-north entrance doorway at 0 degrees
    const ang = (i / archCount) * Math.PI * 2;
    const rib = new THREE.Mesh(archGeo, structuralSteelMat);
    rib.rotation.y = ang;
    domeGroup.add(rib);

    // Base concrete/steel perimeter buttress column (skip right over blast doorway!)
    const bx = Math.cos(ang) * (DOME_RADIUS - 1.5);
    const bz = Math.sin(ang) * (DOME_RADIUS - 1.5);
    const distFromDoor = Math.hypot(bx, bz + DOME_RADIUS);
    if (distFromDoor > 8.5) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 15.0, 2.8)), structuralSteelMat);
      col.position.set(bx, 7.5, bz);
      col.lookAt(0, 7.5, 0);
      domeGroup.add(col);
    }
  }

  // Horizontal structural steel tension rings inside the dome (clean industrial engineering!)
  [22.0, 44.0, 62.0].forEach((h) => {
    const ringR = Math.sqrt(Math.max(1, DOME_RADIUS * DOME_RADIUS - h * h)) - 1.1;
    const tRing = new THREE.Mesh(track(new THREE.TorusGeometry(ringR, 0.68, 8, 64)), structuralSteelMat);
    tRing.rotation.x = Math.PI / 2;
    tRing.position.y = h;
    domeGroup.add(tRing);
  });

  // Recessed Overhead Industrial High-Bay LED Fixture Ring + Oculus Skylight Crown
  const oculusR = 16.0;
  const oculusY = Math.sqrt(DOME_RADIUS * DOME_RADIUS - oculusR * oculusR) - 0.6;
  const oculusRing = new THREE.Mesh(track(new THREE.TorusGeometry(oculusR, 1.15, 10, 48)), structuralSteelMat);
  oculusRing.rotation.x = Math.PI / 2;
  oculusRing.position.y = oculusY;
  domeGroup.add(oculusRing);

  const skylightDisc = new THREE.Mesh(
    track(new THREE.CircleGeometry(oculusR - 0.8, 48)),
    track(new THREE.MeshBasicMaterial({ color: 0x46586e }))
  );
  skylightDisc.rotation.x = Math.PI / 2;
  skylightDisc.position.y = oculusY + 0.35;
  domeGroup.add(skylightDisc);

  // Subtle recessed architectural LED light strips mounted along the mid tension ring (clean natural white)
  const bayLightCount = 12;
  const lightRingR = Math.sqrt(DOME_RADIUS * DOME_RADIUS - 22 * 22) - 1.9;
  for (let i = 0; i < bayLightCount; i++) {
    const a = (i / bayLightCount) * Math.PI * 2;
    const fx = Math.cos(a) * lightRingR;
    const fz = Math.sin(a) * lightRingR;
    const fixture = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.36, 1.2)), bayLightMat);
    fixture.position.set(fx, 21.8, fz);
    fixture.lookAt(0, 0, 0);
    domeGroup.add(fixture);
  }

  // Solid architectural Blast Doorway Entrance Housing & Upper Control Room Window (flush against north dome wall)
  const northHeader = new THREE.Mesh(track(new THREE.BoxGeometry(16.0, 7.2, 2.4)), concreteWallMat);
  northHeader.position.set(0, 7.8, -DOME_RADIUS + 1.0);
  domeGroup.add(northHeader);
  [-5.8, 5.8].forEach((cx) => {
    const cheek = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 4.2, 2.4)), concreteWallMat);
    cheek.position.set(cx, 2.1, -DOME_RADIUS + 1.0);
    domeGroup.add(cheek);
  });
  // Recessed dark tinted upper control-room observation window
  const obsWindow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(11.4, 2.4)),
    track(new THREE.MeshStandardMaterial({ color: 0x0d141d, roughness: 0.08, metalness: 0.55 }))
  );
  obsWindow.position.set(0, 7.2, -DOME_RADIUS + 2.22);
  domeGroup.add(obsWindow);

  // Single directional high-bay light for the 160m training dome (avoids heavy global PointLight loops in the suit room)
  const domeLights: { light: THREE.Light; baseIntensity: number }[] = [];
  const domeHighBayLight = new THREE.DirectionalLight(0xc8d8ea, 0.85);
  domeHighBayLight.position.set(14, 65, -20);
  domeHighBayLight.target.position.set(0, 0, 0);
  group.add(domeHighBayLight, domeHighBayLight.target);
  domeLights.push({ light: domeHighBayLight, baseIntensity: 0.85 });

  group.add(domeGroup);

  // =========================================================================
  // 5. 6 TOWERING WALKING COMBAT MECH ROBOTS (SPACED ACROSS 160M OPEN BAY)
  // =========================================================================
  const robotBuild = buildCombatRobots(
    group,
    [
      [-26.0, 58.0, 11.0, 0.34],
      [26.0, 58.0, 11.0, 0.32],
      [0.0, 86.0, 16.0, 0.36],
      [-36.0, 108.0, 13.0, 0.3],
      [36.0, 108.0, 13.0, 0.35],
      [0.0, 132.0, 15.0, 0.33],
    ],
    isSoftwareGl
  );
  const robots = robotBuild.robots;
  disposables.push(robotBuild);

  // =========================================================================
  // 6. 12 REALISTIC AERIAL COMBAT DRONES (LOW, MID & 42M HIGH ALTITUDE!)
  // =========================================================================
  const droneShellMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b4554, roughness: 0.24, metalness: 0.92 })
  );
  const droneTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.38, metalness: 0.85 })
  );
  const hpBgMat = track(new THREE.MeshBasicMaterial({ color: 0x10141a, side: THREE.DoubleSide }));
  const droneHitMat = track(new THREE.MeshBasicMaterial({ visible: false }));

  // Shared geometries across all 12 combat drones
  const droneHullGeo = track(new THREE.SphereGeometry(0.75, 16, 12));
  const droneRingGeo = track(new THREE.TorusGeometry(1.08, 0.075, 8, 24));
  const dronePodGeo = track(new THREE.CylinderGeometry(0.16, 0.22, 0.52, 10));
  const droneEyeGeo = track(new THREE.SphereGeometry(0.24, 10, 8));
  const droneEyeRearGeo = track(new THREE.SphereGeometry(0.2, 8, 6));
  const droneHpBgGeo = track(new THREE.PlaneGeometry(1.68, 0.16));
  const droneHpFillGeo = track(new THREE.PlaneGeometry(1.58, 0.11));
  const droneHitGeo = track(new THREE.SphereGeometry(1.4, 8, 6));

  const droneSeeds: [number, number, number, number, number, number][] = [
    [-22.0, 7.5, 52.0, 8.0, 1.4, 5.0],
    [0.0, 9.0, 62.0, 11.0, 1.6, 5.5],
    [22.0, 8.0, 52.0, 8.0, 1.4, 5.0],
    [-44.0, 18.0, 86.0, 9.5, 2.0, 6.5],
    [44.0, 18.5, 86.0, 9.5, 2.0, 6.5],
    [-22.0, 16.0, 114.0, 10.0, 2.0, 6.0],
    [22.0, 17.0, 114.0, 10.0, 2.0, 6.0],
    [-30.0, 30.0, 72.0, 11.0, 2.4, 6.5],
    [30.0, 32.0, 72.0, 11.0, 2.4, 6.5],
    [0.0, 42.0, 92.0, 14.0, 2.8, 8.0],
    [-18.0, 38.0, 120.0, 11.0, 2.2, 6.5],
    [18.0, 34.0, 126.0, 11.0, 2.2, 6.5],
  ];

  droneSeeds.forEach(([bx, by, bz, ax, ay, az], idx) => {
    const dg = new THREE.Group();
    dg.position.set(bx, by, bz);

    const hull = new THREE.Mesh(droneHullGeo, droneShellMat);
    hull.scale.set(1.25, 0.72, 1.12);
    dg.add(hull);

    const ringMesh = new THREE.Mesh(droneRingGeo, droneTrimMat);
    ringMesh.rotation.x = Math.PI / 2;
    dg.add(ringMesh);

    [-1.12, 1.12].forEach((tx) => {
      const pod = new THREE.Mesh(dronePodGeo, droneTrimMat);
      pod.position.set(tx, -0.02, 0);
      dg.add(pod);
    });

    const coreMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff4c29, emissiveIntensity: 3.0 })
    );
    const eye = new THREE.Mesh(droneEyeGeo, coreMat);
    eye.position.set(0, 0, -0.76);
    dg.add(eye);
    const eyeRear = new THREE.Mesh(droneEyeRearGeo, coreMat);
    eyeRear.position.set(0, 0, 0.76);
    dg.add(eyeRear);

    const hpBg = new THREE.Mesh(droneHpBgGeo, hpBgMat);
    hpBg.position.set(0, 1.28, 0);
    dg.add(hpBg);
    const hpFillMat = track(new THREE.MeshBasicMaterial({ color: 0xff5a36, side: THREE.DoubleSide }));
    const hpBarFill = new THREE.Mesh(droneHpFillGeo, hpFillMat);
    hpBarFill.position.set(0, 1.28, 0.008);
    dg.add(hpBarFill);

    const hitTarget = new THREE.Mesh(droneHitGeo, droneHitMat);
    dg.add(hitTarget);

    group.add(dg);
    drones.push({
      id: idx,
      group: dg,
      hitTarget,
      coreMat,
      ringMesh,
      hpBarFill,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      phase: idx * 0.95,
      speed: 0.48 + (idx % 4) * 0.12,
      ampX: ax,
      ampY: ay,
      ampZ: az,
      hp: 100,
      maxHp: 100,
      alive: true,
      flashTimer: 0,
      stunTimer: 0,
      recoilOffset: new THREE.Vector3(),
    });
  });

  const setSuitEquipped = (suitId: string | null) => {
    suitBays.forEach((bay) => {
      const isEquipped = bay.spec.id === suitId;
      bay.equipped = isEquipped;
      bay.suitGroup.visible = !isEquipped;
      if (bay.spotLight) bay.spotLight.intensity = isEquipped ? 0.85 : 2.8;
      bay.ringMat.emissiveIntensity = isEquipped ? 0.16 : 0.42;
      const hitObj = interactables.find((o) => o.userData.action === `suit:${bay.spec.id}`);
      if (hitObj) {
        hitObj.userData.label = isEquipped
          ? `Return ${bay.spec.mark} — ${bay.spec.name}`
          : `Equip ${bay.spec.mark} — ${bay.spec.abilityName}`;
      }
    });
  };

  const setDomeLightsActive = (active: boolean) => {
    domeLights.forEach(({ light, baseIntensity }) => {
      light.intensity = active ? baseIntensity : 0;
    });
  };

  let lastLabGeomVis = true;
  const setLabGeometryVisible = (visible: boolean) => {
    if (lastLabGeomVis === visible) return;
    lastLabGeomVis = visible;
    group.children.forEach((child) => {
      if (child === domeGroup || (child as THREE.Light).isLight) return;
      child.visible = visible;
    });
  };

  const resetDrones = () => {
    drones.forEach((dr) => {
      dr.alive = true;
      dr.hp = dr.maxHp;
      dr.flashTimer = 0;
      dr.stunTimer = 0;
      dr.recoilOffset.set(0, 0, 0);
      dr.group.visible = true;
      dr.hpBarFill.scale.x = 1;
      dr.hpBarFill.position.x = 0;
      dr.coreMat.emissive.setHex(0xff4c29);
      dr.coreMat.emissiveIntensity = 3.0;
    });
    robots.forEach((rb) => {
      rb.alive = true;
      rb.hp = rb.maxHp;
      rb.flashTimer = 0;
      rb.stunTimer = 0;
      rb.recoilOffset.set(0, 0, 0);
      rb.group.visible = true;
      rb.hpBarFill.scale.x = 1;
      rb.hpBarFill.position.x = 0;
      (rb.hpBarFill.material as THREE.MeshBasicMaterial).color.setHex(0x3cff6a);
      rb.eyeMat.emissive.setHex(0xff2a2a);
      rb.coreMat.emissive.setHex(0xff6229);
      rb.eyeMat.emissiveIntensity = 3.5;
      rb.coreMat.emissiveIntensity = 3.0;
    });
  };

  return {
    group,
    texSuite,
    colliders,
    platforms,
    interactables,
    suitBays,
    drones,
    robots,
    holoRings,
    blastDoorLeft,
    blastDoorRight,
    blastDoorLedMat,
    holoConsoleLight,
    labLights,
    domeGroup,
    domeMesh,
    setSuitEquipped,
    updateHoverSuit: (elapsed: number) => {
      hoverSuitUpdaters.forEach((fn) => fn(elapsed));
    },
    setDomeLightsActive,
    setLabGeometryVisible,
    resetDrones,
    dispose: () => {
      texSuite.dispose();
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
