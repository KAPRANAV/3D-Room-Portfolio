import * as THREE from 'three';
import {
  createClockFaceTexture,
  createFabricTextures,
  createOakFloorTextures,
  createPlasterTextures,
  createPosterTexture,
  createRugTexture,
  createWalnutTextures,
  drawPrimaryMonitorScreen,
  drawVerticalMonitorScreen,
  preloadMonitorPortrait,
  type LightingMood,
} from './textures';
import type { WallpaperId } from '../data/portfolio';
import { buildSciFiLab, type SciFiLabRefs } from './buildSciFiLab';
import { buildWeatherSky } from './buildWeatherSky';
import { buildJapaneseVillage } from './buildJapaneseVillage';
import {
  createContactAOTexture,
  createCornerAOTexture,
  getQualityProfile,
  type QualityProfile,
} from './graphicsQuality';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height?: number;
}

export type InteractiveAction =
  | 'pc-sit'
  | 'pc-power'
  | 'desk-lamp'
  | 'night-lamp'
  | 'ceiling-light'
  | 'curtain-toggle'
  | 'vinyl'
  | 'ball'
  | 'door-toggle'
  | 'training-door'
  | `suit:${string}`;

export const DOOR_MIN_X = -2.22;
export const DOOR_MAX_X = -1.28;
export const DOOR_H = 2.16;

export interface BedroomSceneRefs {
  colliders: ColliderBox[];
  interactables: THREE.Object3D[];
  doorPivot: THREE.Group;
  doorPanel: THREE.Mesh;
  leftCurtain: THREE.Group;
  rightCurtain: THREE.Group;
  lab: SciFiLabRefs;
  pcFans: THREE.Object3D[];
  ceilingFan: THREE.Group;
  chairGroup: THREE.Group;
  chairBaseZ: number;
  ballMesh: THREE.Group;
  ballRadius: number;
  vinylDisc: THREE.Mesh;
  tonearmPivot: THREE.Group;
  steamParticles: THREE.Mesh[];
  villageGroup: THREE.Group;
  villageSmoke: THREE.Mesh[];
  updateVillage: (dt: number, elapsed: number, inLabOrArena: boolean) => void;
  updateCurtains: (dt: number, closed: boolean) => void;
  dustPoints: THREE.Points;
  clockHands: { hour: THREE.Object3D; minute: THREE.Object3D; second: THREE.Object3D };
  rgbMaterials: THREE.MeshStandardMaterial[];
  powerLedMat: THREE.MeshStandardMaterial;
  screenLight: THREE.PointLight;
  deskLampLight: THREE.PointLight;
  deskLampBulbMat: THREE.MeshStandardMaterial;
  nightLampLight: THREE.PointLight;
  nightLampBulbMat: THREE.MeshStandardMaterial;
  ceilingLight: THREE.PointLight;
  ceilingDiscMats: THREE.MeshStandardMaterial[];
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  primaryScreenCanvas: HTMLCanvasElement;
  primaryScreenTex: THREE.CanvasTexture;
  primaryScreenMat: THREE.MeshStandardMaterial;
  secondaryScreenCanvas: HTMLCanvasElement;
  secondaryScreenTex: THREE.CanvasTexture;
  secondaryScreenMat: THREE.MeshStandardMaterial;
  pcFrontGlassMat: THREE.MeshPhysicalMaterial;
  bedroomEnvIntensity: number;
  updateMood: (mood: LightingMood, roomLightOn: boolean) => void;
  updatePcState: (pcOn: boolean, wallpaper: WallpaperId) => void;
  updateLampStates: (deskOn: boolean, nightOn: boolean, ceilingOn: boolean) => void;
  dispose: () => void;
}

// Spacious master bedroom dimensions
export const ROOM_W = 8.4;
export const ROOM_D = 7.2;
export const ROOM_H = 3.2;

function tagInteractable(obj: THREE.Object3D, action: InteractiveAction, label: string) {
  obj.userData.action = action;
  obj.userData.label = label;
  obj.layers.enable(1);
}

/** Subdivided soft-edged box for realistic cushions, mattresses, and padded surfaces. */
function createSoftBoxGeometry(
  w: number,
  h: number,
  d: number,
  sx = 10,
  sy = 4,
  sz = 10,
  edgeRound = 0.045
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;
    const corner = Math.max(0, nx * nx + nz * nz - 1);
    const crown = Math.max(0, 1 - nx * nx * 0.65 - nz * nz * 0.65);
    if (ny > 0) y += crown * edgeRound * 0.55;
    const edgePull = 1 - Math.min(1, (Math.abs(ny) * Math.abs(ny)) * 0.25) * 0.06;
    const radialShrink = 1 - Math.min(0.12, corner * 0.045);
    x *= edgePull * radialShrink;
    z *= edgePull * radialShrink;
    if (Math.abs(ny) > 0.72) {
      const bevel = (Math.pow(Math.abs(nx), 4) + Math.pow(Math.abs(nz), 4)) * edgeRound * 0.42;
      y -= Math.sign(ny) * Math.min(hh * 0.35, bevel);
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted plump pillow with pinched seams, subtle corner ears, and gentle resting indent. */
function createPuffedPillowGeometry(len: number, h: number, wid: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(len, h, wid, 14, 6, 16);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hl = len / 2;
  const hh = h / 2;
  const hw = wid / 2;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hl;
    const ny = y / hh;
    const nz = z / hw;
    const radial = Math.min(1, Math.hypot(nx * 0.96, nz * 0.96));
    const puff = Math.cos(radial * Math.PI * 0.49);
    // Gentle center depression so pillow looks soft & lived-in
    const indent = Math.exp(-(nx * nx * 5.0 + nz * nz * 4.5)) * 0.022;
    const seamPinch = Math.pow(Math.max(Math.abs(nx), Math.abs(nz)), 3);
    y = Math.sign(ny) * (Math.abs(y) * (0.28 + puff * 0.98) + (ny > 0 ? -indent : 0));
    y *= 1 - seamPinch * 0.32;
    // Slight corner flare
    const ear = Math.pow(Math.abs(nx * nz), 2) * 0.025;
    x += Math.sign(x) * ear;
    z += Math.sign(z) * ear;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted padded duvet/comforter with natural side drape and diagonal cloth folds. */
function createDrapedDuvetGeometry(len: number, h: number, wid: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(len, h, wid, 22, 5, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hl = len / 2;
  const hw = wid / 2;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hl; // -1 foot .. +1 head
    const nz = z / hw; // -1 .. +1 sides
    const absZ = Math.abs(nz);
    const sideDrape = absZ > 0.72 ? Math.pow((absZ - 0.72) / 0.28, 1.55) * 0.145 : 0;
    const footDrape = nx < -0.78 ? Math.pow((-nx - 0.78) / 0.22, 1.5) * 0.085 : 0;
    // Organic diagonal cloth ripples (higher on top surface)
    const topMask = y > 0 ? 1 : 0.25;
    const fold =
      (Math.sin(nx * 5.2 + nz * 2.8) * 0.014 +
        Math.sin(nx * 10.5 - nz * 4.4) * 0.006 +
        Math.cos(nz * 6.8 + nx * 1.4) * 0.009) *
      topMask;
    // Subtle lofted puff across center + gentle roll at head cuff
    const puff = Math.cos(Math.min(1, absZ) * Math.PI * 0.42) * 0.032 * topMask;
    const cuff = nx > 0.78 && y > 0 ? Math.sin(((nx - 0.78) / 0.22) * Math.PI) * 0.028 : 0;
    y = y + puff + cuff + fold - sideDrape - footDrape;
    // Flare side overhangs slightly outward as they drape down
    z += Math.sign(nz) * sideDrape * 0.18;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted knit throw blanket draped smoothly over the foot of the duvet. */
function createDrapedThrowGeometry(len: number, h: number, wid: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(len, h, wid, 14, 4, 22);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hl = len / 2;
  const hw = wid / 2;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hl;
    const nz = z / hw;
    const absZ = Math.abs(nz);
    const sideDrape = absZ > 0.7 ? Math.pow((absZ - 0.7) / 0.3, 1.45) * 0.175 : 0;
    const wave =
      Math.sin(nz * 7.5 + nx * 2.1) * 0.008 +
      Math.cos(nx * 4.8 - nz * 3.6) * 0.007;
    y = y + wave - sideDrape;
    // Subtle organic edge wander so it doesn't look ruler-straight
    x += Math.sin(nz * 5.2) * 0.014;
    z += Math.sign(nz) * sideDrape * 0.16;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBasketballTexture(maxAniso: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c55b26';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = 'rgba(72,26,8,0.22)';
  for (let y = 0; y < 256; y += 6) {
    for (let x = 0; x < 512; x += 6) {
      ctx.fillRect(x + ((y / 6) % 2) * 3, y, 2, 2);
    }
  }
  ctx.strokeStyle = '#1b1410';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(384, 0);
  ctx.lineTo(384, 256);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 84, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(384, 128, 84, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createGrassTexture(maxAniso: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e7540';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 101;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(116,158,76,0.28)' : 'rgba(42,70,32,0.25)';
    ctx.fillRect(x, y, 2 + rand() * 4, 3 + rand() * 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildBedroomScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  quality?: QualityProfile
): BedroomSceneRefs {
  const q = quality ?? getQualityProfile(isSoftwareGl ? 'low' : 'medium', window.devicePixelRatio || 1);
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const colliders: ColliderBox[] = [];
  const interactables: THREE.Object3D[] = [];
  const pcFans: THREE.Object3D[] = [];
  const rgbMaterials: THREE.MeshStandardMaterial[] = [];
  const steamParticles: THREE.Mesh[] = [];
  const disposables: { dispose: () => void }[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Shared procedural textures & materials ---
  const oakTex = createOakFloorTextures(maxAniso);
  oakTex.map.repeat.set(4, 4);
  oakTex.bumpMap.repeat.set(4, 4);
  oakTex.roughnessMap.repeat.set(4, 4);
  track(oakTex.map);
  track(oakTex.bumpMap);
  track(oakTex.roughnessMap);

  const plasterTex = createPlasterTextures(maxAniso, '#dbd4c7');
  plasterTex.map.repeat.set(3, 1);
  plasterTex.bumpMap.repeat.set(3, 1);
  plasterTex.roughnessMap.repeat.set(3, 1);
  track(plasterTex.map);
  track(plasterTex.bumpMap);
  track(plasterTex.roughnessMap);

  const walnutSet = createWalnutTextures(maxAniso, 1.6, 1.0);
  track(walnutSet.map);
  track(walnutSet.bumpMap);
  track(walnutSet.roughnessMap);

  const rugTex = createRugTexture(maxAniso);
  track(rugTex);

  const linenSet = createFabricTextures(maxAniso, '#e6e0d5', '#c5bcb0', { repeatX: 4, repeatY: 4, pitch: 6, seed: 301 });
  track(linenSet.map);
  track(linenSet.bumpMap);
  track(linenSet.roughnessMap);

  const duvetSet = createFabricTextures(maxAniso, '#354b5e', '#223240', { repeatX: 5, repeatY: 5, pitch: 6, seed: 302 });
  track(duvetSet.map);
  track(duvetSet.bumpMap);
  track(duvetSet.roughnessMap);

  const throwSet = createFabricTextures(maxAniso, '#b79878', '#83684d', { repeatX: 6, repeatY: 3, pitch: 9, seed: 303 });
  track(throwSet.map);
  track(throwSet.bumpMap);
  track(throwSet.roughnessMap);

  const matteBlackMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.62, metalness: 0.22, envMapIntensity: 0.9 })
  );
  const gunmetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.29, metalness: 0.88, envMapIntensity: 1.25 })
  );
  const brushedAluminumMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc6cbd2, roughness: 0.2, metalness: 0.95, envMapIntensity: 1.6 })
  );
  const brushedBrassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcfa75c, roughness: 0.23, metalness: 0.92, envMapIntensity: 1.55 })
  );
  const walnutMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          map: walnutSet.map,
          bumpMap: walnutSet.bumpMap,
          bumpScale: 0.006,
          roughnessMap: walnutSet.roughnessMap,
          roughness: 0.44,
          metalness: 0.03,
          clearcoat: 0.32,
          clearcoatRoughness: 0.28,
          envMapIntensity: 1.12,
        })
      : new THREE.MeshStandardMaterial({
          map: walnutSet.map,
          bumpMap: walnutSet.bumpMap,
          bumpScale: 0.006,
          roughnessMap: walnutSet.roughnessMap,
          roughness: 0.5,
          metalness: 0.03,
        })
  );
  const darkWalnutMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          map: walnutSet.map,
          bumpMap: walnutSet.bumpMap,
          bumpScale: 0.006,
          roughnessMap: walnutSet.roughnessMap,
          color: 0x8b6c54,
          roughness: 0.48,
          metalness: 0.03,
          clearcoat: 0.26,
          clearcoatRoughness: 0.34,
          envMapIntensity: 1.1,
        })
      : new THREE.MeshStandardMaterial({
          map: walnutSet.map,
          bumpMap: walnutSet.bumpMap,
          bumpScale: 0.006,
          roughnessMap: walnutSet.roughnessMap,
          color: 0x8b6c54,
          roughness: 0.54,
          metalness: 0.03,
        })
  );
  const trimWhiteMat = track(new THREE.MeshStandardMaterial({ color: 0xe4dfd6, roughness: 0.56, metalness: 0 }));
  const plasterMat = track(
    new THREE.MeshStandardMaterial({
      map: plasterTex.map,
      bumpMap: plasterTex.bumpMap,
      bumpScale: 0.007,
      roughnessMap: plasterTex.roughnessMap,
      roughness: 0.94,
      metalness: 0,
    })
  );
  const ceilingMat = track(new THREE.MeshStandardMaterial({ color: 0xece8e1, roughness: 0.94, metalness: 0 }));
  const terracottaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb56444,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.6,
    })
  );
  const foliageMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          color: 0x3b6e3f,
          roughness: 0.42,
          metalness: 0,
          clearcoat: 0.22,
          clearcoatRoughness: 0.42,
          envMapIntensity: 0.9,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x3b6e3f,
          roughness: 0.56,
          metalness: 0,
          side: THREE.DoubleSide,
        })
  );
  const foliageDarkMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          color: 0x2b532f,
          roughness: 0.48,
          metalness: 0,
          clearcoat: 0.16,
          clearcoatRoughness: 0.48,
          envMapIntensity: 0.8,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x2b532f,
          roughness: 0.62,
          metalness: 0,
          side: THREE.DoubleSide,
        })
  );

  // --- ROOM SHELL (8.4m x 7.2m x 3.2m) ---
  const floorMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          map: oakTex.map,
          bumpMap: oakTex.bumpMap,
          bumpScale: 0.016,
          roughnessMap: oakTex.roughnessMap,
          roughness: 0.54,
          metalness: 0.04,
          clearcoat: 0.28,
          clearcoatRoughness: 0.36,
          envMapIntensity: 0.98,
        })
      : new THREE.MeshStandardMaterial({
          map: oakTex.map,
          bumpMap: oakTex.bumpMap,
          bumpScale: 0.014,
          roughnessMap: oakTex.roughnessMap,
          roughness: 0.6,
          metalness: 0.04,
        })
  );
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(track(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM_H;
  scene.add(ceiling);

  // North wall (behind desk)
  const northWall = new THREE.Mesh(track(new THREE.PlaneGeometry(ROOM_W, ROOM_H)), plasterMat);
  northWall.position.set(0, ROOM_H / 2, -ROOM_D / 2);
  northWall.receiveShadow = true;
  scene.add(northWall);

  // South wall segmented around real doorway opening (x: DOOR_MIN_X..-1.28, y: 0..DOOR_H)
  const addSouthWallSeg = (w: number, h: number, cx: number, cy: number) => {
    const m = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), plasterMat);
    m.rotation.y = Math.PI;
    m.position.set(cx, cy, ROOM_D / 2);
    m.receiveShadow = true;
    scene.add(m);
  };
  const swLeft = DOOR_MIN_X - -ROOM_W / 2;
  addSouthWallSeg(swLeft, ROOM_H, -ROOM_W / 2 + swLeft / 2, ROOM_H / 2);
  const swRight = ROOM_W / 2 - DOOR_MAX_X;
  addSouthWallSeg(swRight, ROOM_H, DOOR_MAX_X + swRight / 2, ROOM_H / 2);
  addSouthWallSeg(DOOR_MAX_X - DOOR_MIN_X, ROOM_H - DOOR_H, (DOOR_MIN_X + DOOR_MAX_X) / 2, DOOR_H + (ROOM_H - DOOR_H) / 2);

  // East wall (bed headboard)
  const eastWall = new THREE.Mesh(track(new THREE.PlaneGeometry(ROOM_D, ROOM_H)), plasterMat);
  eastWall.rotation.y = -Math.PI / 2;
  eastWall.position.set(ROOM_W / 2, ROOM_H / 2, 0);
  eastWall.receiveShadow = true;
  scene.add(eastWall);

  // West wall around large panoramic window (x = -4.2)
  // Window opening: z from -1.85 to +1.55 (width 3.4m), y from 0.78 to 2.48 (height 1.7m)
  const winMinZ = -1.85;
  const winMaxZ = 1.55;
  const winMinY = 0.78;
  const winMaxY = 2.48;
  const winW = winMaxZ - winMinZ;
  const winH = winMaxY - winMinY;
  const winMidZ = (winMinZ + winMaxZ) / 2;
  const winMidY = (winMinY + winMaxY) / 2;

  const westBottom = new THREE.Mesh(track(new THREE.PlaneGeometry(ROOM_D, winMinY)), plasterMat);
  westBottom.rotation.y = Math.PI / 2;
  westBottom.position.set(-ROOM_W / 2, winMinY / 2, 0);
  westBottom.receiveShadow = true;
  scene.add(westBottom);

  const westTop = new THREE.Mesh(track(new THREE.PlaneGeometry(ROOM_D, ROOM_H - winMaxY)), plasterMat);
  westTop.rotation.y = Math.PI / 2;
  westTop.position.set(-ROOM_W / 2, winMaxY + (ROOM_H - winMaxY) / 2, 0);
  westTop.receiveShadow = true;
  scene.add(westTop);

  const northSpan = winMinZ - -ROOM_D / 2;
  const westNorth = new THREE.Mesh(track(new THREE.PlaneGeometry(northSpan, winH)), plasterMat);
  westNorth.rotation.y = Math.PI / 2;
  westNorth.position.set(-ROOM_W / 2, winMidY, -ROOM_D / 2 + northSpan / 2);
  westNorth.receiveShadow = true;
  scene.add(westNorth);

  const southSpan = ROOM_D / 2 - winMaxZ;
  const westSouth = new THREE.Mesh(track(new THREE.PlaneGeometry(southSpan, winH)), plasterMat);
  westSouth.rotation.y = Math.PI / 2;
  westSouth.position.set(-ROOM_W / 2, winMidY, winMaxZ + southSpan / 2);
  westSouth.receiveShadow = true;
  scene.add(westSouth);

  // Baseboards & Crown molding
  const addMolding = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), trimWhiteMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  addMolding(ROOM_W, 0.12, 0.03, 0, 0.06, -ROOM_D / 2 + 0.015);
  // Split South baseboard around doorway opening
  addMolding(swLeft, 0.12, 0.03, -ROOM_W / 2 + swLeft / 2, 0.06, ROOM_D / 2 - 0.015);
  addMolding(swRight, 0.12, 0.03, DOOR_MAX_X + swRight / 2, 0.06, ROOM_D / 2 - 0.015);
  addMolding(0.03, 0.12, ROOM_D, -ROOM_W / 2 + 0.015, 0.06, 0);
  addMolding(0.03, 0.12, ROOM_D, ROOM_W / 2 - 0.015, 0.06, 0);
  addMolding(ROOM_W, 0.08, 0.04, 0, ROOM_H - 0.04, -ROOM_D / 2 + 0.02);
  addMolding(ROOM_W, 0.08, 0.04, 0, ROOM_H - 0.04, ROOM_D / 2 - 0.02);
  addMolding(0.04, 0.08, ROOM_D, -ROOM_W / 2 + 0.02, ROOM_H - 0.04, 0);
  addMolding(0.04, 0.08, ROOM_D, ROOM_W / 2 - 0.02, ROOM_H - 0.04, 0);

  // --- ACOUSTIC WALNUT SLAT FEATURE WALL BEHIND DESK ---
  const slatBacking = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.4, 3.06, 0.02)),
    track(new THREE.MeshStandardMaterial({ color: 0x1e1d1b, roughness: 0.95 }))
  );
  slatBacking.position.set(-0.1, 1.58, -ROOM_D / 2 + 0.012);
  slatBacking.receiveShadow = true;
  scene.add(slatBacking);

  const slatGeo = track(new THREE.BoxGeometry(0.04, 3.06, 0.026));
  const slatCount = 40;
  const slatInst = new THREE.InstancedMesh(slatGeo, walnutMat, slatCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    const sx = -1.75 + i * (3.3 / (slatCount - 1));
    dummy.position.set(sx, 1.58, -ROOM_D / 2 + 0.034);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slatInst.setMatrixAt(i, dummy.matrix);
  }
  slatInst.instanceMatrix.needsUpdate = true;
  slatInst.computeBoundingSphere();
  slatInst.receiveShadow = true;
  slatInst.castShadow = !isSoftwareGl;
  scene.add(slatInst);

  // --- PANORAMIC WINDOW FRAME & CURTAINS ---
  const windowGroup = new THREE.Group();
  const sill = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.045, winW + 0.24)), walnutMat);
  sill.position.set(-ROOM_W / 2 + 0.06, winMinY - 0.015, winMidZ);
  sill.castShadow = true;
  sill.receiveShadow = true;
  windowGroup.add(sill);

  const frameBars: [number, number, number, number, number, number][] = [
    [0.16, 0.065, winW + 0.08, -ROOM_W / 2 - 0.02, winMaxY - 0.01, winMidZ], // top
    [0.16, 0.065, winW + 0.08, -ROOM_W / 2 - 0.02, winMinY + 0.02, winMidZ], // bottom
    [0.16, winH + 0.04, 0.07, -ROOM_W / 2 - 0.02, winMidY, winMinZ], // north jamb
    [0.16, winH + 0.04, 0.07, -ROOM_W / 2 - 0.02, winMidY, winMaxZ], // south jamb
    [0.055, winH, 0.045, -ROOM_W / 2 - 0.01, winMidY, winMidZ - 0.65], // left mullion
    [0.055, winH, 0.045, -ROOM_W / 2 - 0.01, winMidY, winMidZ + 0.65], // right mullion
    [0.045, 0.035, winW, -ROOM_W / 2 - 0.01, winMidY + 0.22, winMidZ], // horizontal transom
  ];
  frameBars.forEach(([w, h, d, x, y, z]) => {
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), matteBlackMat);
    bar.position.set(x, y, z);
    bar.castShadow = true;
    windowGroup.add(bar);
  });

  const winGlass = new THREE.Mesh(
    track(new THREE.PlaneGeometry(winW - 0.04, winH - 0.04)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4faff,
        transparent: true,
        opacity: isSoftwareGl ? 0.08 : 0.11,
        roughness: 0.04,
        metalness: 0.02,
        ior: 1.5,
        reflectivity: 0.9,
        clearcoat: q.useClearcoat ? 1.0 : 0,
        depthWrite: false,
      })
    )
  );
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(-ROOM_W / 2 - 0.02, winMidY, winMidZ);
  windowGroup.add(winGlass);

  // Brass rod + linen curtains framing the wide view
  const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, winW + 0.85, 12)), brushedBrassMat);
  rod.rotation.x = Math.PI / 2;
  rod.position.set(-ROOM_W / 2 + 0.16, winMaxY + 0.24, winMidZ);
  windowGroup.add(rod);

  const curtainMat = track(
    new THREE.MeshStandardMaterial({
      map: linenSet.map,
      bumpMap: linenSet.bumpMap,
      bumpScale: 0.008,
      roughnessMap: linenSet.roughnessMap,
      roughness: 0.94,
      metalness: 0,
      side: THREE.DoubleSide,
    })
  );
  const buildCurtainSide = (zAnchor: number, side: -1 | 1) => {
    const cg = new THREE.Group();
    cg.position.set(-ROOM_W / 2 + 0.16, 1.38, zAnchor);
    for (let i = 0; i < 6; i++) {
      const fold = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.058, 2.72, 10)), curtainMat);
      fold.position.set((i % 2) * 0.032, 0, side * (i * 0.065));
      fold.castShadow = !isSoftwareGl;
      cg.add(fold);
    }
    const hit = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.18, 2.7, 0.55)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hit.position.set(0.04, 0, side * 0.18);
    tagInteractable(hit, 'curtain-toggle', 'Close / Open Curtains');
    cg.add(hit);
    interactables.push(hit);
    windowGroup.add(cg);
    return cg;
  };
  const leftCurtain = buildCurtainSide(winMinZ - 0.16, -1);
  const rightCurtain = buildCurtainSide(winMaxZ + 0.16, 1);
  let curtainBlend = 0;
  scene.add(windowGroup);

  // =========================================================================
  // --- JAPANESE MOUNTAIN VILLAGE & DYNAMIC SKY / WEATHER OUTSIDE WINDOW ---
  const villageGroup = new THREE.Group();
  const weatherSky = buildWeatherSky();
  disposables.push(weatherSky);
  villageGroup.add(weatherSky.group);

  const japaneseVillage = buildJapaneseVillage(maxAniso, {
    grassNearCount: q.grassNearCount,
    grassMidCount: q.grassMidCount,
    aoEnabled: q.aoEnabled,
  });
  disposables.push(japaneseVillage);
  villageGroup.add(japaneseVillage.group);
  const villageSmoke = japaneseVillage.villageSmoke;

  scene.add(villageGroup);

  // Subtle wall-floor baseboard corner AO & furniture contact AO (halo-free depth)
  if (q.aoEnabled) {
    const contactAoTex = track(createContactAOTexture(0.42));
    const addContactAO = (x: number, y: number, z: number, sx: number, sz: number, opacity = 0.65) => {
      const m = new THREE.Mesh(
        track(new THREE.PlaneGeometry(sx, sz)),
        track(new THREE.MeshBasicMaterial({ map: contactAoTex, transparent: true, opacity, depthWrite: false }))
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      scene.add(m);
    };
    addContactAO(-0.1, 0.003, -3.02, 2.75, 1.35, 0.62); // Desk
    addContactAO(3.05, 0.003, 1.25, 2.65, 2.25, 0.7);   // Bed
    addContactAO(3.8, 0.003, -0.08, 0.85, 0.85, 0.56);  // Nightstand
    addContactAO(2.95, 0.003, -2.2, 1.15, 1.15, 0.54);  // Reading chair
    addContactAO(-3.7, 0.003, 2.45, 0.82, 1.38, 0.58);  // Bookshelf
    addContactAO(-3.4, 0.003, -2.9, 0.82, 0.82, 0.52);  // Monstera planter
    addContactAO(-0.2, 0.009, -2.14, 0.78, 0.78, 0.44); // Desk chair casters
    // Subtle desk-surface prop contact AO
    addContactAO(-0.2, 0.754, -3.36, 0.24, 0.24, 0.48);  // Monitor stand
    addContactAO(0.72, 0.754, -3.04, 0.44, 0.62, 0.52);  // PC tower
    addContactAO(0.35, 0.754, -3.2, 0.26, 0.26, 0.42);   // Speaker
    addContactAO(0.28, 0.754, -2.8, 0.14, 0.14, 0.38);   // Coffee mug
    addContactAO(-1.04, 0.754, -2.88, 0.24, 0.24, 0.42); // Desk lamp base
    addContactAO(-0.24, 0.756, -2.86, 0.42, 0.22, 0.32); // Keyboard
    addContactAO(0.1, 0.756, -2.86, 0.12, 0.18, 0.32);   // Mouse
    addContactAO(3.8, 0.573, -0.08, 0.28, 0.28, 0.38);   // Bedside lamp base

    const cornerAoTex = track(createCornerAOTexture(0.22));
    const cornerAoMat = track(
      new THREE.MeshBasicMaterial({ map: cornerAoTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    const addCornerStrip = (w: number, x: number, z: number, rotY: number) => {
      const strip = new THREE.Mesh(track(new THREE.PlaneGeometry(w, 0.22)), cornerAoMat);
      strip.position.set(x, 0.11, z);
      strip.rotation.y = rotY;
      scene.add(strip);
    };
    addCornerStrip(ROOM_W, 0, -ROOM_D / 2 + 0.032, 0);
    addCornerStrip(ROOM_D, ROOM_W / 2 - 0.032, 0, -Math.PI / 2);
    addCornerStrip(ROOM_D, -ROOM_W / 2 + 0.032, 0, Math.PI / 2);
  }

  // --- LARGE WOVEN AREA RUG ---
  const rug = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.8, 0.015, 3.6)),
    track(
      new THREE.MeshStandardMaterial({
        map: rugTex,
        roughness: 0.96,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    )
  );
  rug.position.set(0.25, 0.008, 0.3);
  rug.receiveShadow = true;
  scene.add(rug);

  // --- HINGED OPENABLE BEDROOM DOOR → SCI-FI LAB (SOUTH WALL) ---
  const doorW = DOOR_MAX_X - DOOR_MIN_X;
  const doorMidX = (DOOR_MIN_X + DOOR_MAX_X) / 2;
  const doorFrameGroup = new THREE.Group();
  // Hollow 3-piece door jamb trim so doorway is genuinely openable
  const leftJamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.075, DOOR_H + 0.06, 0.12)), trimWhiteMat);
  leftJamb.position.set(DOOR_MIN_X - 0.035, (DOOR_H + 0.06) / 2, ROOM_D / 2 - 0.01);
  doorFrameGroup.add(leftJamb);
  const rightJamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.075, DOOR_H + 0.06, 0.12)), trimWhiteMat);
  rightJamb.position.set(DOOR_MAX_X + 0.035, (DOOR_H + 0.06) / 2, ROOM_D / 2 - 0.01);
  doorFrameGroup.add(rightJamb);
  const topJamb = new THREE.Mesh(track(new THREE.BoxGeometry(doorW + 0.15, 0.075, 0.12)), trimWhiteMat);
  topJamb.position.set(doorMidX, DOOR_H + 0.035, ROOM_D / 2 - 0.01);
  doorFrameGroup.add(topJamb);

  // Understated engraved door plaque above bedroom doorway
  const labLedCanvas = document.createElement('canvas');
  labLedCanvas.width = 256;
  labLedCanvas.height = 48;
  const lctx = labLedCanvas.getContext('2d')!;
  lctx.fillStyle = '#1b1d20';
  lctx.fillRect(0, 0, 256, 48);
  lctx.strokeStyle = '#9b8764';
  lctx.lineWidth = 2;
  lctx.strokeRect(4, 4, 248, 40);
  lctx.fillStyle = '#e5dccb';
  lctx.font = '600 20px "IBM Plex Mono", monospace';
  lctx.textAlign = 'center';
  lctx.fillText('ARMOR LAB ▸', 128, 31);
  const labSignTex = track(new THREE.CanvasTexture(labLedCanvas));
  labSignTex.colorSpace = THREE.SRGBColorSpace;
  const labDoorSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.62, 0.12)),
    track(new THREE.MeshBasicMaterial({ map: labSignTex }))
  );
  labDoorSign.rotation.y = Math.PI;
  labDoorSign.position.set(doorMidX, DOOR_H + 0.16, ROOM_D / 2 - 0.03);
  tagInteractable(labDoorSign, 'door-toggle', 'Open / Close Armor Lab Door');
  interactables.push(labDoorSign);
  doorFrameGroup.add(labDoorSign);
  scene.add(doorFrameGroup);

  // Swinging Door Pivot hinged on West jamb (x = DOOR_MIN_X, z = ROOM_D / 2)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(DOOR_MIN_X, 0, ROOM_D / 2);

  const doorPanel = new THREE.Mesh(track(new THREE.BoxGeometry(doorW, DOOR_H, 0.048)), walnutMat);
  doorPanel.position.set(doorW / 2, DOOR_H / 2, 0);
  doorPanel.castShadow = !isSoftwareGl;
  doorPanel.receiveShadow = true;
  tagInteractable(doorPanel, 'door-toggle', 'Open / Close Armor Lab Door');
  interactables.push(doorPanel);
  doorPivot.add(doorPanel);

  // Recessed raised architectural molding panels on door face
  [0.64, 1.54].forEach((py) => {
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(doorW - 0.24, 0.62, 0.062)), darkWalnutMat);
    trim.position.set(doorW / 2, py, 0);
    doorPivot.add(trim);
  });

  // Metallic hinges along left jamb
  [0.36, 1.08, 1.82].forEach((hy) => {
    const hinge = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.075, 10)), brushedBrassMat);
    hinge.position.set(0.008, hy, 0.025);
    doorPivot.add(hinge);
  });

  // Brass lever handles & escutcheons on BOTH sides (bedroom & lab)
  [-1, 1].forEach((side) => {
    const esc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 16)), brushedBrassMat);
    esc.rotation.x = Math.PI / 2;
    esc.position.set(doorW - 0.12, 1.02, side * 0.032);
    doorPivot.add(esc);
    const lvr = new THREE.Mesh(track(new THREE.BoxGeometry(0.125, 0.02, 0.024)), brushedBrassMat);
    lvr.position.set(doorW - 0.16, 1.02, side * 0.056);
    tagInteractable(lvr, 'door-toggle', 'Open / Close Armor Lab Door');
    interactables.push(lvr);
    doorPivot.add(lvr);
  });

  scene.add(doorPivot);

  const switchPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.095, 0.14, 0.014)), trimWhiteMat);
  switchPlate.position.set(-1.02, 1.28, ROOM_D / 2 - 0.016);
  const switchPaddle = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.056, 0.016)), trimWhiteMat);
  switchPaddle.position.set(0, 0, -0.008);
  switchPaddle.rotation.x = 0.18;
  switchPlate.add(switchPaddle);
  tagInteractable(switchPlate, 'ceiling-light', 'Toggle Room Ceiling Light');
  interactables.push(switchPlate);
  scene.add(switchPlate);

  // --- CEILING FAN & RECESSED LIGHTS ---
  const ceilingDiscMats: THREE.MeshStandardMaterial[] = [];
  [
    [-2.4, -1.8],
    [2.4, -1.8],
    [-2.4, 1.8],
    [2.4, 1.8],
  ].forEach(([rx, rz]) => {
    const bezel = new THREE.Mesh(track(new THREE.TorusGeometry(0.074, 0.012, 8, 20)), gunmetalMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(rx, ROOM_H - 0.006, rz);
    scene.add(bezel);
    const discMat = track(
      new THREE.MeshStandardMaterial({ color: 0xfff5e4, emissive: 0xffd7a3, emissiveIntensity: 0.7, roughness: 0.4 })
    );
    ceilingDiscMats.push(discMat);
    const disc = new THREE.Mesh(track(new THREE.CircleGeometry(0.068, 18)), discMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(rx, ROOM_H - 0.008, rz);
    scene.add(disc);
  });

  const ceilingFan = new THREE.Group();
  ceilingFan.position.set(0.0, ROOM_H - 0.28, 0.1);
  const fanStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 12)), matteBlackMat);
  fanStem.position.y = 0.14;
  ceilingFan.add(fanStem);
  const fanHub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.125, 0.125, 0.08, 20)), matteBlackMat);
  ceilingFan.add(fanHub);
  const fanLightCap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.08, 0.026, 20)),
    track(new THREE.MeshStandardMaterial({ color: 0xfff2dc, emissive: 0xffcf94, emissiveIntensity: 0.55 }))
  );
  fanLightCap.position.y = -0.045;
  ceilingFan.add(fanLightCap);
  ceilingDiscMats.push(fanLightCap.material as THREE.MeshStandardMaterial);
  const bladeGeo = track(new THREE.BoxGeometry(0.72, 0.015, 0.15));
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    const blade = new THREE.Mesh(bladeGeo, darkWalnutMat);
    blade.position.x = 0.44;
    blade.rotation.x = 0.14;
    pivot.add(blade);
    ceilingFan.add(pivot);
  }
  scene.add(ceilingFan);

  // --- HERO COMPUTER DESK (NORTH WALL: z = -3.02) ---
  const deskZ = -3.02;
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-0.1, 0, deskZ);
  const deskW = 2.24;
  const deskD = 0.82;
  const deskTopY = 0.75;

  // Beveled walnut desktop slab to catch grazing light highlights
  const deskShape = new THREE.Shape();
  const hw = deskW / 2 - 0.014;
  const hd = deskD / 2 - 0.014;
  deskShape.moveTo(-hw, -hd);
  deskShape.lineTo(hw, -hd);
  deskShape.lineTo(hw, hd);
  deskShape.lineTo(-hw, hd);
  deskShape.closePath();
  const tabletopGeo = track(
    new THREE.ExtrudeGeometry(deskShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.014,
      bevelSegments: isSoftwareGl ? 1 : 3,
      curveSegments: 8,
    })
  );
  tabletopGeo.rotateX(Math.PI / 2);
  const tabletop = new THREE.Mesh(tabletopGeo, walnutMat);
  tabletop.position.y = deskTopY - 0.007;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  deskGroup.add(tabletop);

  [-0.94, 0.94].forEach((lx) => {
    const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.058, deskTopY - 0.07, 0.064)), matteBlackMat);
    col.position.set(lx, (deskTopY - 0.046) / 2, 0);
    col.castShadow = true;
    deskGroup.add(col);
    const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.078, 0.032, 0.68)), matteBlackMat);
    foot.position.set(lx, 0.016, 0);
    foot.castShadow = true;
    deskGroup.add(foot);
  });
  const crossbar = new THREE.Mesh(track(new THREE.BoxGeometry(1.86, 0.042, 0.042)), matteBlackMat);
  crossbar.position.set(0, 0.66, -0.22);
  deskGroup.add(crossbar);

  const deskMat = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.02, 0.006, 0.44)),
    track(new THREE.MeshStandardMaterial({ color: 0x202328, roughness: 0.92, metalness: 0 }))
  );
  deskMat.position.set(-0.1, deskTopY + 0.003, 0.13);
  deskMat.receiveShadow = true;
  deskGroup.add(deskMat);

  // Primary 32" Monitor
  const monitorArmBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.025, 0.11)), gunmetalMat);
  monitorArmBase.position.set(-0.1, deskTopY + 0.012, -0.34);
  deskGroup.add(monitorArmBase);
  const armPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 12)), matteBlackMat);
  armPole.position.set(-0.1, deskTopY + 0.22, -0.34);
  deskGroup.add(armPole);

  const primaryMonitor = new THREE.Group();
  primaryMonitor.position.set(-0.1, deskTopY + 0.35, -0.15);
  const monBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.46, 0.028)), matteBlackMat);
  monBody.castShadow = true;
  primaryMonitor.add(monBody);

  const primaryScreenCanvas = document.createElement('canvas');
  primaryScreenCanvas.width = 512;
  primaryScreenCanvas.height = 300;
  drawPrimaryMonitorScreen(primaryScreenCanvas, true, 'teal');
  const primaryScreenTex = track(new THREE.CanvasTexture(primaryScreenCanvas));
  primaryScreenTex.colorSpace = THREE.SRGBColorSpace;
  primaryScreenTex.anisotropy = Math.max(1, maxAniso);
  let lastPcOn = true;
  let lastWallpaper: WallpaperId = 'teal';
  preloadMonitorPortrait(() => {
    if (lastPcOn) {
      drawPrimaryMonitorScreen(primaryScreenCanvas, lastPcOn, lastWallpaper);
      primaryScreenTex.needsUpdate = true;
    }
  });

  const primaryScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: primaryScreenTex,
      emissiveMap: primaryScreenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      roughness: 0.16,
      metalness: 0.1,
    })
  );
  const primaryScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.768, 0.428)), primaryScreenMat);
  primaryScreen.position.z = 0.015;
  tagInteractable(primaryScreen, 'pc-sit', 'Sit down & use Gaming PC');
  interactables.push(primaryScreen);
  primaryMonitor.add(primaryScreen);
  // Subtle raised monitor bezel edges + rear VESA mount bracket
  const pBezelTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.016, 0.006)), matteBlackMat);
  pBezelTop.position.set(0, 0.222, 0.016);
  const pBezelBot = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.022, 0.006)), matteBlackMat);
  pBezelBot.position.set(0, -0.219, 0.016);
  const pBezelL = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, 0.46, 0.006)), matteBlackMat);
  pBezelL.position.set(-0.392, 0, 0.016);
  const pBezelR = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, 0.46, 0.006)), matteBlackMat);
  pBezelR.position.set(0.392, 0, 0.016);
  const vesaArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.045, 0.19)), gunmetalMat);
  vesaArm.position.set(0, 0.0, -0.105);
  primaryMonitor.add(pBezelTop, pBezelBot, pBezelL, pBezelR, vesaArm);
  deskGroup.add(primaryMonitor);

  // Secondary vertical coding monitor
  const sideMonitor = new THREE.Group();
  sideMonitor.position.set(-0.72, deskTopY + 0.36, -0.05);
  sideMonitor.rotation.y = 0.36;
  const sideBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.58, 0.024)), matteBlackMat);
  sideBody.castShadow = true;
  sideMonitor.add(sideBody);

  const secondaryScreenCanvas = document.createElement('canvas');
  secondaryScreenCanvas.width = 320;
  secondaryScreenCanvas.height = 512;
  drawVerticalMonitorScreen(secondaryScreenCanvas, true);
  const secondaryScreenTex = track(new THREE.CanvasTexture(secondaryScreenCanvas));
  secondaryScreenTex.colorSpace = THREE.SRGBColorSpace;
  secondaryScreenTex.anisotropy = Math.max(1, maxAniso);

  const secondaryScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: secondaryScreenTex,
      emissiveMap: secondaryScreenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.08,
    })
  );
  const secondaryScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.335, 0.55)), secondaryScreenMat);
  secondaryScreen.position.z = 0.013;
  tagInteractable(secondaryScreen, 'pc-sit', 'Sit down & use Gaming PC');
  interactables.push(secondaryScreen);
  sideMonitor.add(secondaryScreen);
  const sBezelTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.014, 0.005)), matteBlackMat);
  sBezelTop.position.set(0, 0.283, 0.014);
  const sBezelBot = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.016, 0.005)), matteBlackMat);
  sBezelBot.position.set(0, -0.282, 0.014);
  const sBezelL = new THREE.Mesh(track(new THREE.BoxGeometry(0.014, 0.58, 0.005)), matteBlackMat);
  sBezelL.position.set(-0.173, 0, 0.014);
  const sBezelR = new THREE.Mesh(track(new THREE.BoxGeometry(0.014, 0.58, 0.005)), matteBlackMat);
  sBezelR.position.set(0.173, 0, 0.014);
  sideMonitor.add(sBezelTop, sBezelBot, sBezelL, sBezelR);
  deskGroup.add(sideMonitor);

  // Gaming PC Tower (Right side of desk)
  const pcGroup = new THREE.Group();
  pcGroup.position.set(0.82, deskTopY, -0.02);
  pcGroup.rotation.y = -0.14;
  const pcBaseY = 0.024;
  const caseH = 0.48;
  const caseW = 0.22;
  const caseD = 0.46;

  const rightPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, caseH, caseD)), gunmetalMat);
  rightPanel.position.set(caseW / 2 - 0.008, pcBaseY + caseH / 2, 0);
  rightPanel.castShadow = true;
  pcGroup.add(rightPanel);
  const topPanel = new THREE.Mesh(track(new THREE.BoxGeometry(caseW, 0.022, caseD)), gunmetalMat);
  topPanel.position.set(0, pcBaseY + caseH - 0.011, 0);
  pcGroup.add(topPanel);
  const botPanel = new THREE.Mesh(track(new THREE.BoxGeometry(caseW, 0.022, caseD)), matteBlackMat);
  botPanel.position.set(0, pcBaseY + 0.011, 0);
  pcGroup.add(botPanel);
  // 4 grounded rubber + brushed-aluminum chassis feet
  const pcFootGeo = track(new THREE.CylinderGeometry(0.02, 0.018, pcBaseY, 12));
  const pcFootRimGeo = track(new THREE.CylinderGeometry(0.021, 0.021, 0.005, 12));
  [
    [-caseW / 2 + 0.032, -caseD / 2 + 0.04],
    [caseW / 2 - 0.032, -caseD / 2 + 0.04],
    [-caseW / 2 + 0.032, caseD / 2 - 0.04],
    [caseW / 2 - 0.032, caseD / 2 - 0.04],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(pcFootGeo, matteBlackMat);
    foot.position.set(fx, pcBaseY * 0.5, fz);
    const rim = new THREE.Mesh(pcFootRimGeo, brushedAluminumMat);
    rim.position.set(fx, 0.006, fz);
    pcGroup.add(foot, rim);
  });
  const rearPanel = new THREE.Mesh(track(new THREE.BoxGeometry(caseW, caseH, 0.018)), gunmetalMat);
  rearPanel.position.set(0, pcBaseY + caseH / 2, -caseD / 2 + 0.009);
  pcGroup.add(rearPanel);
  const frontBezel = new THREE.Mesh(track(new THREE.BoxGeometry(caseW, caseH, 0.022)), matteBlackMat);
  frontBezel.position.set(0, pcBaseY + caseH / 2, caseD / 2 - 0.011);
  pcGroup.add(frontBezel);
  // Brushed aluminum vertical front accent trim
  const frontTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.008, caseH - 0.02, 0.006)), brushedAluminumMat);
  frontTrim.position.set(-caseW / 2 + 0.006, pcBaseY + caseH / 2, caseD / 2 + 0.001);
  pcGroup.add(frontTrim);
  const psuShroud = new THREE.Mesh(track(new THREE.BoxGeometry(caseW - 0.03, 0.1, caseD - 0.05)), matteBlackMat);
  psuShroud.position.set(0.004, pcBaseY + 0.072, 0);
  pcGroup.add(psuShroud);

  const mobo = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.012, 0.29, 0.24)),
    track(new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.45, metalness: 0.35 }))
  );
  mobo.position.set(0.068, pcBaseY + 0.275, -0.055);
  pcGroup.add(mobo);

  const aioMat = track(
    new THREE.MeshStandardMaterial({ color: 0x4ca3be, emissive: 0x2a7d96, emissiveIntensity: 0.36, roughness: 0.28 })
  );
  rgbMaterials.push(aioMat);
  const cpuRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.022, 0.0045, 8, 20)), aioMat);
  cpuRing.rotation.y = Math.PI / 2;
  cpuRing.position.set(0.032, pcBaseY + 0.31, -0.04);
  pcGroup.add(cpuRing);

  const ramMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb8865e, emissive: 0x8c5e3a, emissiveIntensity: 0.28, roughness: 0.32 })
  );
  rgbMaterials.push(ramMat);
  for (let i = 0; i < 4; i++) {
    const stick = new THREE.Mesh(track(new THREE.BoxGeometry(0.026, 0.11, 0.008)), ramMat);
    stick.position.set(0.05, pcBaseY + 0.31, 0.015 + i * 0.014);
    pcGroup.add(stick);
  }
  const gpuBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.115, 0.056, 0.28)), gunmetalMat);
  gpuBody.position.set(0.012, pcBaseY + 0.205, -0.035);
  pcGroup.add(gpuBody);
  const gpuStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.006, 0.012, 0.23)), aioMat);
  gpuStrip.position.set(-0.047, pcBaseY + 0.205, -0.035);
  pcGroup.add(gpuStrip);
  // Subtle braided GPU power cable routed down to the PSU shroud
  const gpuCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.03, pcBaseY + 0.195, 0.035),
    new THREE.Vector3(-0.052, pcBaseY + 0.165, 0.042),
    new THREE.Vector3(-0.04, pcBaseY + 0.115, 0.032),
  ]);
  pcGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(gpuCableCurve, 12, 0.007, 6, false)), matteBlackMat));

  const makeFan = (radius: number, colorHex: number) => {
    const fg = new THREE.Group();
    const ringMat = track(
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.32, roughness: 0.32 })
    );
    rgbMaterials.push(ringMat);
    fg.add(new THREE.Mesh(track(new THREE.TorusGeometry(radius, 0.0065, 8, 22)), ringMat));
    const rotor = new THREE.Group();
    for (let b = 0; b < 7; b++) {
      const blade = new THREE.Mesh(track(new THREE.BoxGeometry(radius * 0.85, 0.018, 0.004)), matteBlackMat);
      const ang = (b / 7) * Math.PI * 2;
      blade.position.set(Math.cos(ang) * radius * 0.48, Math.sin(ang) * radius * 0.48, 0);
      blade.rotation.z = ang;
      blade.rotation.x = 0.4;
      rotor.add(blade);
    }
    fg.add(rotor);
    pcFans.push(rotor);
    return fg;
  };
  [0.145, 0.265, 0.385].forEach((fy) => {
    const f = makeFan(0.052, 0x4cc9f0);
    f.position.set(0, pcBaseY + fy, caseD / 2 - 0.032);
    pcGroup.add(f);
  });
  const rearFan = makeFan(0.048, 0xf4a261);
  rearFan.position.set(-0.01, pcBaseY + 0.34, -caseD / 2 + 0.028);
  pcGroup.add(rearFan);
  [-0.08, 0.06].forEach((fz) => {
    const tf = makeFan(0.048, 0x4cc9f0);
    tf.rotation.x = Math.PI / 2;
    tf.position.set(-0.01, pcBaseY + caseH - 0.03, fz);
    pcGroup.add(tf);
  });

  const pcFrontGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbe9f4,
      transparent: true,
      opacity: isSoftwareGl ? 0.26 : 0.16,
      roughness: 0.05,
      metalness: 0.1,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  const sideGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(caseD - 0.03, caseH - 0.03)), pcFrontGlassMat);
  sideGlass.rotation.y = -Math.PI / 2;
  sideGlass.position.set(-caseW / 2 - 0.002, pcBaseY + caseH / 2, 0);
  sideGlass.renderOrder = 3;
  pcGroup.add(sideGlass);
  // Crisp dark ceramic border framing the tempered glass side panel
  [
    [0.014, caseH - 0.02, -caseD / 2 + 0.014, caseH / 2],
    [0.014, caseH - 0.02, caseD / 2 - 0.014, caseH / 2],
    [caseD - 0.02, 0.014, 0, caseH - 0.016],
    [caseD - 0.02, 0.014, 0, 0.016],
  ].forEach(([gw, gh, gz, gy]) => {
    const border = new THREE.Mesh(track(new THREE.BoxGeometry(0.004, gh, gw)), matteBlackMat);
    border.position.set(-caseW / 2 - 0.003, pcBaseY + gy, gz);
    pcGroup.add(border);
  });

  const powerLedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5ae6a0, emissive: 0x3ad189, emissiveIntensity: 0.85 })
  );
  const powerBtn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 16)), powerLedMat);
  powerBtn.position.set(-0.05, pcBaseY + caseH + 0.004, caseD / 2 - 0.045);
  tagInteractable(powerBtn, 'pc-power', 'Power On / Off Gaming PC');
  interactables.push(powerBtn);
  pcGroup.add(powerBtn);
  deskGroup.add(pcGroup);

  // Mechanical Keyboard (Instanced keycaps)
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.14, deskTopY + 0.006, 0.16);
  const kbBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.325, 0.018, 0.118)), brushedAluminumMat);
  kbBase.position.y = 0.009;
  kbBase.rotation.x = 0.07;
  kbGroup.add(kbBase);
  const keyGeo = track(new THREE.BoxGeometry(0.0155, 0.011, 0.0155));
  const keyMat = track(new THREE.MeshStandardMaterial({ color: 0xedeae4, roughness: 0.62, metalness: 0.04 }));
  const keyInst = new THREE.InstancedMesh(keyGeo, keyMat, 70);
  const keyColor = new THREE.Color();
  let ki = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 14; c++) {
      dummy.position.set(-0.142 + c * 0.0218, 0.022 + (4 - r) * 0.0014, -0.04 + r * 0.02);
      dummy.rotation.set(0.07, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      keyInst.setMatrixAt(ki, dummy.matrix);
      keyColor.setHex(r === 0 && c === 0 ? 0xc85c3c : r === 2 && c === 13 ? 0x3a647a : r === 4 || c === 0 || c === 13 ? 0x4b515c : 0xe8e3da);
      keyInst.setColorAt(ki, keyColor);
      ki++;
    }
  }
  keyInst.instanceMatrix.needsUpdate = true;
  if (keyInst.instanceColor) keyInst.instanceColor.needsUpdate = true;
  keyInst.computeBoundingSphere();
  kbGroup.add(keyInst);
  deskGroup.add(kbGroup);

  // Mouse
  const mouseShell = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.028, 0.052, 8, 14)), matteBlackMat);
  mouseShell.rotation.x = Math.PI / 2;
  mouseShell.scale.set(1, 1, 0.58);
  mouseShell.position.set(0.2, deskTopY + 0.021, 0.16);
  deskGroup.add(mouseShell);

  // Studio bookshelf monitor speaker (walnut cabinet + acoustic baffle + recessed woofer & tweeter)
  const sp = new THREE.Group();
  sp.position.set(0.45, deskTopY, -0.18);
  sp.rotation.y = -0.25;
  const spCab = new THREE.Mesh(track(createSoftBoxGeometry(0.148, 0.242, 0.172, 4, 4, 4, 0.008)), darkWalnutMat);
  spCab.position.y = 0.129;
  spCab.castShadow = true;
  spCab.receiveShadow = true;
  sp.add(spCab);
  // 4 rubber isolation feet grounded cleanly on desk
  const spFootGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 10));
  [
    [-0.052, -0.06],
    [0.052, -0.06],
    [-0.052, 0.06],
    [0.052, 0.06],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(spFootGeo, matteBlackMat);
    foot.position.set(fx, 0.005, fz);
    sp.add(foot);
  });
  // Recessed matte black front acoustic baffle
  const spBaffle = new THREE.Mesh(track(new THREE.BoxGeometry(0.132, 0.224, 0.008)), matteBlackMat);
  spBaffle.position.set(0, 0.129, 0.085);
  sp.add(spBaffle);
  // Woofer surround + Kevlar cone + dust cap + brass bezel ring
  const wRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.047, 0.0055, 10, 26)), brushedBrassMat);
  wRing.position.set(0, 0.092, 0.089);
  sp.add(wRing);
  const wSurround = new THREE.Mesh(track(new THREE.TorusGeometry(0.04, 0.005, 8, 24)), matteBlackMat);
  wSurround.position.set(0, 0.092, 0.089);
  sp.add(wSurround);
  const wCone = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.039, 0.018, 24, 1, true)),
    track(new THREE.MeshStandardMaterial({ color: 0xc2a152, roughness: 0.62, metalness: 0.15, side: THREE.DoubleSide }))
  );
  wCone.rotation.x = -Math.PI / 2;
  wCone.position.set(0, 0.092, 0.082);
  sp.add(wCone);
  const wCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.012, 14, 10)), matteBlackMat);
  wCap.scale.set(1, 1, 0.55);
  wCap.position.set(0, 0.092, 0.08);
  sp.add(wCap);
  // Silk-dome tweeter + waveguide ring
  const twRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.022, 0.0035, 8, 20)), gunmetalMat);
  twRing.position.set(0, 0.184, 0.089);
  sp.add(twRing);
  const twDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.016, 14, 10)),
    track(new THREE.MeshStandardMaterial({ color: 0x191b1f, roughness: 0.28, metalness: 0.25 }))
  );
  twDome.scale.set(1, 1, 0.5);
  twDome.position.set(0, 0.184, 0.088);
  sp.add(twDome);
  // Subtle amber power LED indicator
  const spLed = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.0032, 10)),
    track(new THREE.MeshStandardMaterial({ color: 0xffd089, emissive: 0xffb347, emissiveIntensity: 1.4 }))
  );
  spLed.position.set(0.044, 0.032, 0.09);
  sp.add(spLed);
  deskGroup.add(sp);

  // Articulated Desk Lamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.94, deskTopY, 0.14);
  const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.094, 0.024, 24)), matteBlackMat);
  lampBase.position.y = 0.012;
  lampGroup.add(lampBase);
  const lampBaseCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.028, 0.028, 16)), brushedBrassMat);
  lampBaseCollar.position.y = 0.032;
  lampGroup.add(lampBaseCollar);
  const lampArm1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0075, 0.009, 0.26, 12)), brushedBrassMat);
  lampArm1.position.set(-0.028, 0.16, 0);
  lampArm1.rotation.z = 0.22;
  lampGroup.add(lampArm1);
  // Connected elbow joint & upper reach arm so shade is physically supported
  const lampElbow = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 12, 10)), gunmetalMat);
  lampElbow.position.set(-0.056, 0.285, 0);
  lampGroup.add(lampElbow);
  const lampArm2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0065, 0.0075, 0.24, 12)), brushedBrassMat);
  lampArm2.position.set(0.048, 0.345, 0);
  lampArm2.rotation.z = -1.06;
  lampGroup.add(lampArm2);
  const lampShade = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.082, 0.125, 24, 1, true)),
    track(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.48, metalness: 0.18, side: THREE.DoubleSide }))
  );
  lampShade.position.set(0.16, 0.38, 0);
  lampShade.rotation.z = 0.25;
  lampGroup.add(lampShade);
  const deskLampBulbMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfff3db, emissive: 0xffc67d, emissiveIntensity: 1.1 })
  );
  const deskBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.024, 12, 10)), deskLampBulbMat);
  deskBulb.position.set(0.17, 0.35, 0);
  lampGroup.add(deskBulb);
  const deskLampLight = new THREE.PointLight(0xffc97f, 2.2, 3.0, 2);
  deskLampLight.position.set(0.2, 0.32, 0.02);
  lampGroup.add(deskLampLight);
  tagInteractable(lampShade, 'desk-lamp', 'Toggle Desk Lamp');
  tagInteractable(lampBase, 'desk-lamp', 'Toggle Desk Lamp');
  interactables.push(lampShade, lampBase);
  deskGroup.add(lampGroup);

  // Coffee Mug with steam wisps
  const mugGroup = new THREE.Group();
  mugGroup.position.set(0.38, deskTopY, 0.22);
  const mugBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.036, 0.032, 0.088, 20)),
    track(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.22, metalness: 0.02 }))
  );
  mugBody.position.y = 0.044;
  mugGroup.add(mugBody);
  const mugHandle = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.022, 0.0055, 8, 16, Math.PI)),
    track(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.22, metalness: 0.02 }))
  );
  mugHandle.position.set(0.034, 0.045, 0);
  mugHandle.rotation.z = -Math.PI / 2;
  mugGroup.add(mugHandle);
  const coffeeDisc = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.031, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0x24150c, roughness: 0.14, metalness: 0.04 }))
  );
  coffeeDisc.rotation.x = -Math.PI / 2;
  coffeeDisc.position.y = 0.082;
  mugGroup.add(coffeeDisc);
  const steamGeo = track(new THREE.SphereGeometry(0.015, 6, 6));
  for (let s = 0; s < 4; s++) {
    const sm = new THREE.Mesh(
      steamGeo,
      track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, depthWrite: false }))
    );
    sm.position.set(0, 0.12 + s * 0.045, 0);
    sm.userData.phase = s * 0.7;
    steamParticles.push(sm);
    mugGroup.add(sm);
  }
  deskGroup.add(mugGroup);

  // Kept unattached to deskGroup to reduce global PointLight shader count (deskLampLight lights the desk area)
  const screenLight = new THREE.PointLight(0x76b8e0, 1.15, 2.2, 2);
  screenLight.position.set(-0.1, deskTopY + 0.38, 0.26);

  scene.add(deskGroup);
  colliders.push({ minX: -1.26, maxX: 1.06, minZ: deskZ - 0.44, maxZ: deskZ + 0.44 });

  // Floating Walnut Shelves above desk
  [
    [1.82, 1.25, -0.34],
    [2.22, 0.96, 0.26],
  ].forEach(([sy, sw, sx]) => {
    const sh = new THREE.Mesh(track(new THREE.BoxGeometry(sw, 0.036, 0.22)), walnutMat);
    sh.position.set(sx, sy, -ROOM_D / 2 + 0.13);
    sh.castShadow = true;
    sh.receiveShadow = true;
    scene.add(sh);
    // Subtle matte black wall mounting brackets beneath each shelf
    [-sw * 0.34, sw * 0.34].forEach((bx) => {
      const bracketV = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.095, 0.014)), matteBlackMat);
      bracketV.position.set(sx + bx, sy - 0.062, -ROOM_D / 2 + 0.032);
      const bracketH = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.014, 0.16)), matteBlackMat);
      bracketH.position.set(sx + bx, sy - 0.025, -ROOM_D / 2 + 0.108);
      scene.add(bracketV, bracketH);
    });
  });

  // --- ERGONOMIC CHAIR ---
  const chairBaseZ = -2.14;
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-0.2, 0, chairBaseZ);
  chairGroup.rotation.y = Math.PI + 0.18;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.038, 0.026, 0.31)), brushedAluminumMat);
    arm.position.set(Math.sin(a) * 0.155, 0.078, Math.cos(a) * 0.155);
    arm.rotation.y = a;
    chairGroup.add(arm);
    const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 14)), matteBlackMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(a) * 0.295, 0.026, Math.cos(a) * 0.295);
    const casterFork = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, 0.042, 0.024)), gunmetalMat);
    casterFork.position.set(Math.sin(a) * 0.295, 0.056, Math.cos(a) * 0.295);
    casterFork.rotation.y = a;
    chairGroup.add(wheel, casterFork);
  }
  const gasLift = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.03, 0.36, 14)), gunmetalMat);
  gasLift.position.y = 0.26;
  chairGroup.add(gasLift);
  const tiltHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.055, 0.22)), gunmetalMat);
  tiltHousing.position.set(0, 0.41, 0);
  const tiltLever = new THREE.Mesh(track(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 8)), brushedAluminumMat);
  tiltLever.rotation.z = Math.PI / 2;
  tiltLever.position.set(0.14, 0.405, 0.03);
  chairGroup.add(tiltHousing, tiltLever);
  const chairFabric = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          color: 0x2a2f38,
          roughness: 0.88,
          sheen: 0.58,
          sheenRoughness: 0.72,
          sheenColor: new THREE.Color(0x5a6375),
        })
      : new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.86 })
  );
  const chairTrim = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          color: 0x9c553b,
          roughness: 0.46,
          clearcoat: 0.22,
          clearcoatRoughness: 0.42,
        })
      : new THREE.MeshStandardMaterial({ color: 0x9c553b, roughness: 0.62 })
  );
  const seatCushion = new THREE.Mesh(track(createSoftBoxGeometry(0.5, 0.08, 0.48, 8, 4, 8, 0.03)), chairFabric);
  seatCushion.position.set(0, 0.46, 0);
  seatCushion.castShadow = true;
  seatCushion.receiveShadow = true;
  chairGroup.add(seatCushion);
  const backrest = new THREE.Mesh(track(createSoftBoxGeometry(0.47, 0.64, 0.075, 8, 8, 3, 0.025)), chairFabric);
  backrest.position.set(0, 0.81, -0.22);
  backrest.rotation.x = -0.1;
  backrest.castShadow = true;
  backrest.receiveShadow = true;
  chairGroup.add(backrest);
  // Chair armrests with support posts and soft caps
  [-0.275, 0.275].forEach((ax) => {
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.026, 0.21, 0.04)), gunmetalMat);
    post.position.set(ax, 0.56, -0.02);
    const pad = new THREE.Mesh(track(createSoftBoxGeometry(0.072, 0.028, 0.25, 4, 2, 6, 0.01)), matteBlackMat);
    pad.position.set(ax, 0.67, 0.01);
    chairGroup.add(post, pad);
  });
  const lumbar = new THREE.Mesh(track(createSoftBoxGeometry(0.32, 0.135, 0.068, 6, 4, 3, 0.024)), chairTrim);
  lumbar.position.set(0, 0.62, -0.17);
  lumbar.castShadow = true;
  chairGroup.add(lumbar);
  const headrest = new THREE.Mesh(track(createSoftBoxGeometry(0.25, 0.12, 0.072, 6, 4, 3, 0.024)), chairTrim);
  headrest.position.set(0, 1.2, -0.26);
  headrest.rotation.x = 0.14;
  headrest.castShadow = true;
  chairGroup.add(headrest);
  tagInteractable(backrest, 'pc-sit', 'Sit down & use Gaming PC');
  tagInteractable(seatCushion, 'pc-sit', 'Sit down & use Gaming PC');
  interactables.push(backrest, seatCushion);
  scene.add(chairGroup);

  // --- PLATFORM KING BED (EAST WALL: x = 3.05, z = 1.25) ---
  const bedGroup = new THREE.Group();
  bedGroup.position.set(3.05, 0, 1.25);
  const bedLen = 2.15;
  const bedWid = 1.78;
  // Grounded tapered walnut legs with subtle brass foot caps
  [
    [-bedLen / 2 + 0.14, -bedWid / 2 + 0.14],
    [bedLen / 2 - 0.14, -bedWid / 2 + 0.14],
    [-bedLen / 2 + 0.14, bedWid / 2 - 0.14],
    [bedLen / 2 - 0.14, bedWid / 2 - 0.14],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.026, 0.17, 12)), darkWalnutMat);
    leg.position.set(lx, 0.085, lz);
    leg.castShadow = true;
    bedGroup.add(leg);
    const ferrule = new THREE.Mesh(track(new THREE.CylinderGeometry(0.027, 0.025, 0.022, 12)), brushedBrassMat);
    ferrule.position.set(lx, 0.011, lz);
    bedGroup.add(ferrule);
  });
  // Solid walnut platform frame with subtle top bevel rail
  const frameBase = new THREE.Mesh(track(new THREE.BoxGeometry(bedLen, 0.17, bedWid)), walnutMat);
  frameBase.position.y = 0.245;
  frameBase.castShadow = true;
  frameBase.receiveShadow = true;
  bedGroup.add(frameBase);
  const frameLip = new THREE.Mesh(track(new THREE.BoxGeometry(bedLen + 0.024, 0.026, bedWid + 0.024)), darkWalnutMat);
  frameLip.position.y = 0.325;
  frameLip.castShadow = true;
  frameLip.receiveShadow = true;
  bedGroup.add(frameLip);
  // Paneled walnut headboard with top cap rail & upholstered center panel
  const headboard = new THREE.Mesh(track(new THREE.BoxGeometry(0.068, 0.96, bedWid + 0.1)), walnutMat);
  headboard.position.set(bedLen / 2 + 0.025, 0.72, 0);
  headboard.castShadow = true;
  headboard.receiveShadow = true;
  bedGroup.add(headboard);
  const hbCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.088, 0.032, bedWid + 0.13)), darkWalnutMat);
  hbCap.position.set(bedLen / 2 + 0.025, 1.21, 0);
  bedGroup.add(hbCap);
  const hbPadMat = track(
    new THREE.MeshStandardMaterial({
      map: linenSet.map,
      bumpMap: linenSet.bumpMap,
      bumpScale: 0.008,
      roughnessMap: linenSet.roughnessMap,
      color: 0xc2b9ab,
      roughness: 0.92,
    })
  );
  const hbPad = new THREE.Mesh(track(createSoftBoxGeometry(0.055, 0.56, bedWid - 0.16, 2, 6, 12, 0.025)), hbPadMat);
  hbPad.position.set(bedLen / 2 - 0.012, 0.85, 0);
  hbPad.receiveShadow = true;
  bedGroup.add(hbPad);
  // Soft rounded mattress with linen sheet PBR
  const linenMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          map: linenSet.map,
          bumpMap: linenSet.bumpMap,
          bumpScale: 0.008,
          roughnessMap: linenSet.roughnessMap,
          roughness: 0.93,
          sheen: 0.38,
          sheenRoughness: 0.82,
          sheenColor: new THREE.Color(0xf8f3e8),
        })
      : new THREE.MeshStandardMaterial({
          map: linenSet.map,
          bumpMap: linenSet.bumpMap,
          bumpScale: 0.008,
          roughnessMap: linenSet.roughnessMap,
          roughness: 0.93,
        })
  );
  const mattress = new THREE.Mesh(
    track(createSoftBoxGeometry(bedLen - 0.08, 0.22, bedWid - 0.08, 12, 4, 12, 0.032)),
    linenMat
  );
  mattress.position.set(0, 0.43, 0);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  bedGroup.add(mattress);
  // Draped padded duvet with natural side overhangs and diagonal cloth folds
  const duvet = new THREE.Mesh(
    track(createDrapedDuvetGeometry(1.52, 0.11, bedWid + 0.14)),
    track(
      q.useClearcoat
        ? new THREE.MeshPhysicalMaterial({
            map: duvetSet.map,
            bumpMap: duvetSet.bumpMap,
            bumpScale: 0.01,
            roughnessMap: duvetSet.roughnessMap,
            roughness: 0.92,
            sheen: 0.48,
            sheenRoughness: 0.78,
            sheenColor: new THREE.Color(0x6e8da8),
          })
        : new THREE.MeshStandardMaterial({
            map: duvetSet.map,
            bumpMap: duvetSet.bumpMap,
            bumpScale: 0.01,
            roughnessMap: duvetSet.roughnessMap,
            roughness: 0.92,
          })
    )
  );
  duvet.position.set(-0.33, 0.525, 0);
  duvet.castShadow = true;
  duvet.receiveShadow = true;
  bedGroup.add(duvet);
  // Folded textured knit throw blanket draped smoothly over foot of duvet
  const throwBlanket = new THREE.Mesh(
    track(createDrapedThrowGeometry(0.46, 0.068, bedWid + 0.22)),
    track(
      q.useClearcoat
        ? new THREE.MeshPhysicalMaterial({
            map: throwSet.map,
            bumpMap: throwSet.bumpMap,
            bumpScale: 0.014,
            roughnessMap: throwSet.roughnessMap,
            roughness: 0.95,
            sheen: 0.54,
            sheenRoughness: 0.76,
            sheenColor: new THREE.Color(0xdcc3a6),
          })
        : new THREE.MeshStandardMaterial({
            map: throwSet.map,
            bumpMap: throwSet.bumpMap,
            bumpScale: 0.014,
            roughnessMap: throwSet.roughnessMap,
            roughness: 0.95,
          })
    )
  );
  throwBlanket.position.set(-0.78, 0.585, 0);
  throwBlanket.castShadow = true;
  throwBlanket.receiveShadow = true;
  bedGroup.add(throwBlanket);
  // Two plump sculpted sleeping pillows angled softly against the headboard
  const pillowGeo = track(createPuffedPillowGeometry(0.44, 0.155, 0.68));
  [-0.44, 0.44].forEach((pz, idx) => {
    const p = new THREE.Mesh(pillowGeo, linenMat);
    p.position.set(0.68, 0.6, pz);
    p.rotation.set(idx === 0 ? 0.03 : -0.025, idx === 0 ? -0.04 : 0.05, -0.24);
    p.castShadow = true;
    p.receiveShadow = true;
    bedGroup.add(p);
  });
  scene.add(bedGroup);
  colliders.push({ minX: 1.92, maxX: 4.2, minZ: 0.3, maxZ: 2.2 });

  // Nightstand beside headboard (with tapered legs, recessed drawer gap & brass pull)
  const nsGroup = new THREE.Group();
  nsGroup.position.set(3.8, 0, -0.08);
  [
    [-0.19, -0.19],
    [0.19, -0.19],
    [-0.19, 0.19],
    [0.19, 0.19],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.014, 0.14, 10)), darkWalnutMat);
    leg.position.set(lx, 0.07, lz);
    leg.castShadow = true;
    nsGroup.add(leg);
    const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.014, 0.018, 10)), brushedBrassMat);
    cap.position.set(lx, 0.009, lz);
    nsGroup.add(cap);
  });
  const nsBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.43, 0.5)), walnutMat);
  nsBody.position.y = 0.355;
  nsBody.castShadow = true;
  nsBody.receiveShadow = true;
  nsGroup.add(nsBody);
  const nsDrawerFront = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.145, 0.43)), darkWalnutMat);
  nsDrawerFront.position.set(-0.252, 0.46, 0);
  nsGroup.add(nsDrawerFront);
  const nsPull = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, 0.014, 0.11)), brushedBrassMat);
  nsPull.position.set(-0.268, 0.46, 0);
  nsGroup.add(nsPull);
  const nsDrawerBot = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.165, 0.43)), darkWalnutMat);
  nsDrawerBot.position.set(-0.252, 0.275, 0);
  nsGroup.add(nsDrawerBot);
  const nsPullBot = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, 0.014, 0.11)), brushedBrassMat);
  nsPullBot.position.set(-0.268, 0.275, 0);
  nsGroup.add(nsPullBot);
  const nsLampBase = new THREE.Mesh(
    track(new THREE.LatheGeometry([new THREE.Vector2(0.01, 0), new THREE.Vector2(0.08, 0), new THREE.Vector2(0.11, 0.11), new THREE.Vector2(0.045, 0.22)], 18)),
    track(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.45 }))
  );
  nsLampBase.position.y = 0.57;
  nsGroup.add(nsLampBase);
  const nightLampBulbMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffe9c2, emissive: 0xffba6b, emissiveIntensity: 0.9, roughness: 0.85 })
  );
  const nsShade = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.15, 0.21, 20)), nightLampBulbMat);
  nsShade.position.y = 0.88;
  nsGroup.add(nsShade);
  const nightLampLight = new THREE.PointLight(0xffb462, 1.8, 2.6, 2);
  nightLampLight.position.set(-0.08, 0.88, 0);
  nsGroup.add(nightLampLight);
  tagInteractable(nsShade, 'night-lamp', 'Toggle Bedside Lamp');
  tagInteractable(nsLampBase, 'night-lamp', 'Toggle Bedside Lamp');
  interactables.push(nsShade, nsLampBase);
  scene.add(nsGroup);
  colliders.push({ minX: 3.48, maxX: 4.18, minZ: -0.38, maxZ: 0.22 });

  // Cozy Lounge Reading Armchair (North-East corner)
  const armChair = new THREE.Group();
  armChair.position.set(2.95, 0, -2.2);
  armChair.rotation.y = -0.68;
  const acMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          color: 0x8d6952,
          bumpMap: throwSet.bumpMap,
          bumpScale: 0.01,
          roughness: 0.9,
          sheen: 0.72,
          sheenRoughness: 0.82,
          sheenColor: new THREE.Color(0xcfa88d),
        })
      : new THREE.MeshStandardMaterial({
          color: 0x8d6952,
          bumpMap: throwSet.bumpMap,
          bumpScale: 0.008,
          roughness: 0.88,
        })
  );
  const acSeat = new THREE.Mesh(track(createSoftBoxGeometry(0.76, 0.21, 0.72, 10, 4, 10, 0.045)), acMat);
  acSeat.position.y = 0.34;
  acSeat.castShadow = true;
  acSeat.receiveShadow = true;
  armChair.add(acSeat);
  const acBack = new THREE.Mesh(track(createSoftBoxGeometry(0.76, 0.56, 0.19, 10, 8, 4, 0.045)), acMat);
  acBack.position.set(0, 0.64, -0.28);
  acBack.rotation.x = -0.14;
  acBack.castShadow = true;
  acBack.receiveShadow = true;
  armChair.add(acBack);
  // Plush cream linen lumbar throw pillow
  const acPillowMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          color: 0xe6dccb,
          bumpMap: throwSet.bumpMap,
          bumpScale: 0.008,
          roughness: 0.92,
          sheen: 0.68,
          sheenRoughness: 0.86,
          sheenColor: new THREE.Color(0xfbf5ea),
        })
      : new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.92 })
  );
  const acPillow = new THREE.Mesh(track(createSoftBoxGeometry(0.42, 0.24, 0.11, 8, 6, 4, 0.038)), acPillowMat);
  acPillow.position.set(0.03, 0.53, -0.13);
  acPillow.rotation.set(-0.28, -0.06, 0.04);
  acPillow.castShadow = true;
  armChair.add(acPillow);
  [-0.34, 0.34].forEach((ax) => {
    const ar = new THREE.Mesh(track(createSoftBoxGeometry(0.115, 0.32, 0.64, 4, 4, 8, 0.025)), acMat);
    ar.position.set(ax, 0.51, -0.02);
    ar.castShadow = true;
    armChair.add(ar);
  });
  [
    [-0.28, -0.26],
    [0.28, -0.26],
    [-0.28, 0.26],
    [0.28, 0.26],
  ].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.017, 0.24, 10)), darkWalnutMat);
    l.position.set(lx, 0.12, lz);
    l.castShadow = true;
    armChair.add(l);
    const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.016, 0.02, 10)), brushedBrassMat);
    cap.position.set(lx, 0.01, lz);
    armChair.add(cap);
  });
  scene.add(armChair);
  colliders.push({ minX: 2.48, maxX: 3.45, minZ: -2.65, maxZ: -1.72 });

  // --- BOOKSHELF & INTERACTIVE MUSIC PLAYER / TURNTABLE (SOUTH-WEST) ---
  const bsGroup = new THREE.Group();
  bsGroup.position.set(-3.7, 0, 2.45);
  bsGroup.rotation.y = Math.PI / 2;
  [-0.48, 0.48].forEach((sx) => {
    const side = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 1.96, 0.36)), walnutMat);
    side.position.set(sx, 0.98, 0);
    side.castShadow = true;
    bsGroup.add(side);
  });
  [0.08, 0.52, 0.94, 1.42, 1.94].forEach((sy) => {
    const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(0.99, 0.03, 0.36)), walnutMat);
    shelf.position.set(0, sy, 0);
    bsGroup.add(shelf);
  });
  const bsPalette = [0x3c5263, 0xb05b3e, 0xd8c39b, 0x4c664a, 0x674e6c, 0x2f353d, 0x8f7a62];
  [0.1, 0.54, 1.44].forEach((sy, rIdx) => {
    for (let i = 0; i < 11; i++) {
      const bw = 0.036 + ((i * 7 + rIdx) % 3) * 0.012;
      const bh = 0.22 + ((i * 5 + rIdx) % 4) * 0.032;
      const book = new THREE.Mesh(
        track(new THREE.BoxGeometry(bw, bh, 0.22)),
        track(new THREE.MeshStandardMaterial({ color: bsPalette[(i + rIdx * 2) % bsPalette.length], roughness: 0.85 }))
      );
      book.position.set(-0.39 + i * 0.07, sy + bh / 2, 0);
      bsGroup.add(book);
    }
  });
  // Bookshelf recessed back panel & top crown lip
  const bsBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.96, 1.9, 0.016)), darkWalnutMat);
  bsBack.position.set(0, 0.99, -0.172);
  bsBack.receiveShadow = true;
  bsGroup.add(bsBack);
  const bsTopLip = new THREE.Mesh(track(new THREE.BoxGeometry(1.04, 0.024, 0.39)), darkWalnutMat);
  bsTopLip.position.set(0, 1.965, 0.01);
  bsGroup.add(bsTopLip);
  const ttPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.05, 0.32)), darkWalnutMat);
  ttPlinth.position.set(0, 0.985, 0.02);
  ttPlinth.castShadow = true;
  bsGroup.add(ttPlinth);
  [
    [-0.2, -0.12],
    [0.2, -0.12],
    [-0.2, 0.12],
    [0.2, 0.12],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.016, 0.012, 10)), matteBlackMat);
    foot.position.set(fx, 0.958, 0.02 + fz);
    bsGroup.add(foot);
  });
  const ttPlatter = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.138, 0.138, 0.01, 28)),
    brushedAluminumMat
  );
  ttPlatter.position.set(-0.04, 1.012, 0.02);
  bsGroup.add(ttPlatter);
  const vinylDisc = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.13, 0.13, 0.008, 28)),
    track(new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.22, metalness: 0.25 }))
  );
  vinylDisc.position.set(-0.04, 1.021, 0.02);
  const vinylLabel = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.044, 0.044, 0.009, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0xc26142, roughness: 0.65 }))
  );
  vinylDisc.add(vinylLabel);
  bsGroup.add(vinylDisc);
  const tonearmBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.028, 0.018, 16)), gunmetalMat);
  tonearmBase.position.set(0.15, 1.018, -0.06);
  bsGroup.add(tonearmBase);
  const tonearmPivot = new THREE.Group();
  tonearmPivot.position.set(0.15, 1.028, -0.06);
  const counterweight = new THREE.Mesh(track(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 12)), brushedAluminumMat);
  counterweight.rotation.x = Math.PI / 2;
  counterweight.position.set(0, 0.008, -0.025);
  tonearmPivot.add(counterweight);
  const tonearm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.004, 0.004, 0.19, 8)), brushedAluminumMat);
  tonearm.rotation.x = Math.PI / 2;
  tonearm.position.set(0, 0.008, 0.08);
  tonearmPivot.add(tonearm);
  const headshell = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, 0.008, 0.024)), matteBlackMat);
  headshell.position.set(0, 0.005, 0.175);
  tonearmPivot.add(headshell);
  bsGroup.add(tonearmPivot);
  tagInteractable(ttPlinth, 'vinyl', 'Open Music Player & Pick Local Song');
  tagInteractable(vinylDisc, 'vinyl', 'Open Music Player & Pick Local Song');
  interactables.push(ttPlinth, vinylDisc);
  scene.add(bsGroup);
  colliders.push({ minX: -4.15, maxX: -3.38, minZ: 1.88, maxZ: 3.05 });

  // --- REALISTIC POTTED MONSTERA DELICIOSA PLANT (NORTH-WEST CORNER) ---
  const createMonsteraLeafTex = () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);

    // Heart-shaped Monstera leaf silhouette
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(128, 18);
    ctx.bezierCurveTo(190, 28, 224, 92, 206, 162);
    ctx.bezierCurveTo(190, 212, 148, 238, 128, 244);
    ctx.bezierCurveTo(108, 238, 66, 212, 50, 162);
    ctx.bezierCurveTo(32, 92, 66, 28, 128, 18);
    ctx.closePath();

    const lg = ctx.createLinearGradient(128, 18, 128, 244);
    lg.addColorStop(0, '#3a7d44');
    lg.addColorStop(0.55, '#296334');
    lg.addColorStop(1, '#1d4a26');
    ctx.fillStyle = lg;
    ctx.fill();

    // Cut out authentic Monstera fenestrations (leaf splits)
    ctx.globalCompositeOperation = 'destination-out';
    [
      [-1, 78, 36, 9, -0.25],
      [-1, 118, 44, 10, -0.2],
      [-1, 158, 38, 9, -0.14],
      [1, 84, 36, 9, 0.25],
      [1, 124, 44, 10, 0.2],
      [1, 164, 34, 8, 0.14],
    ].forEach(([side, cy, rw, rh, rot]) => {
      ctx.save();
      ctx.translate(128 + side * 66, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();

    // Midrib & lateral veins
    ctx.strokeStyle = 'rgba(130, 195, 115, 0.48)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 32);
    ctx.lineTo(128, 232);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    [65, 100, 140, 180].forEach((vy) => {
      ctx.beginPath();
      ctx.moveTo(128, vy);
      ctx.quadraticCurveTo(95, vy + 8, 68, vy + 20);
      ctx.moveTo(128, vy);
      ctx.quadraticCurveTo(161, vy + 8, 188, vy + 20);
      ctx.stroke();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, maxAniso);
    return tex;
  };

  const plantGroup = new THREE.Group();
  plantGroup.position.set(-3.4, 0, -2.9);
  const saucer = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.21, 0.04, 20)), terracottaMat);
  saucer.position.y = 0.02;
  plantGroup.add(saucer);
  const planter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.19, 0.44, 24)), terracottaMat);
  planter.position.y = 0.24;
  planter.castShadow = true;
  plantGroup.add(planter);
  const planterRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.255, 0.024, 10, 28)), terracottaMat);
  planterRim.rotation.x = Math.PI / 2;
  planterRim.position.y = 0.455;
  plantGroup.add(planterRim);
  const soil = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.242, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.42)),
    track(new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.96 }))
  );
  soil.scale.set(1, 0.22, 1);
  soil.position.y = 0.41;
  plantGroup.add(soil);

  const monsteraTex = track(createMonsteraLeafTex());
  const monsteraMat = track(
    q.useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          map: monsteraTex,
          alphaTest: 0.42,
          roughness: 0.32,
          metalness: 0.02,
          clearcoat: 0.35,
          clearcoatRoughness: 0.28,
          sheen: 0.24,
          sheenColor: new THREE.Color(0x5fa662),
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          map: monsteraTex,
          alphaTest: 0.42,
          roughness: 0.36,
          metalness: 0.04,
          side: THREE.DoubleSide,
        })
  );
  // Gently arched leaf blade geometry
  const leafBladeGeo = track(new THREE.PlaneGeometry(0.42, 0.46, 4, 4));
  const lPos = leafBladeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lPos.count; i++) {
    const lx = lPos.getX(i);
    const ly = lPos.getY(i);
    const archT = Math.max(0, (ly + 0.23) / 0.46);
    const archZ = -Math.pow(archT, 1.8) * 0.09 - Math.abs(lx) * 0.06;
    lPos.setZ(i, archZ);
  }
  leafBladeGeo.computeVertexNormals();

  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.25;
    const h = 0.48 + (i % 3) * 0.22;
    const reach = 0.24 + (i % 3) * 0.11;
    const tipX = Math.cos(a) * reach;
    const tipY = 0.44 + h;
    const tipZ = Math.sin(a) * reach;

    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.05, 0.43, Math.sin(a) * 0.05),
      new THREE.Vector3(tipX * 0.45, 0.44 + h * 0.72, tipZ * 0.45),
      new THREE.Vector3(tipX, tipY, tipZ),
    ]);
    const stem = new THREE.Mesh(track(new THREE.TubeGeometry(stemCurve, 8, 0.011, 6, false)), foliageDarkMat);
    plantGroup.add(stem);

    const leafPivot = new THREE.Group();
    leafPivot.position.set(tipX, tipY, tipZ);
    leafPivot.rotation.y = -a + Math.PI / 2;
    leafPivot.rotation.x = 0.95 + (i % 2) * 0.18;
    const leaf = new THREE.Mesh(leafBladeGeo, monsteraMat);
    leaf.position.y = 0.16;
    leaf.scale.setScalar(0.82 + (i % 3) * 0.14);
    leaf.castShadow = !isSoftwareGl;
    leafPivot.add(leaf);
    plantGroup.add(leafPivot);
  }
  scene.add(plantGroup);
  colliders.push({ minX: -3.82, maxX: -2.98, minZ: -3.32, maxZ: -2.48 });

  // --- FRAMED WALL ART POSTERS & REAL-TIME ANALOG CLOCK ---
  const addPoster = (variant: 'bauhaus' | 'mountain' | 'crt' | 'portrait', x: number, y: number, z: number, rotY: number) => {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    fg.rotation.y = rotY;
    // Recessed 4-piece walnut frame instead of a flat solid block
    const backBoard = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.98, 0.014)), darkWalnutMat);
    backBoard.position.z = -0.004;
    fg.add(backBoard);
    const frameTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.036, 0.038)), walnutMat);
    frameTop.position.set(0, 0.498, 0.006);
    const frameBot = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.036, 0.038)), walnutMat);
    frameBot.position.set(0, -0.498, 0.006);
    const frameL = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.96, 0.038)), walnutMat);
    frameL.position.set(-0.372, 0, 0.006);
    const frameR = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.96, 0.038)), walnutMat);
    frameR.position.set(0.372, 0, 0.006);
    fg.add(frameTop, frameBot, frameL, frameR);

    if (variant === 'portrait') {
      // Warm off-white gallery mat board framing the square portrait photo cleanly
      const matBoard = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.708, 0.96)),
        track(new THREE.MeshStandardMaterial({ color: 0xefeae1, roughness: 0.85 }))
      );
      matBoard.position.z = 0.006;
      fg.add(matBoard);

      const texLoader = new THREE.TextureLoader();
      const photoTex = track(texLoader.load('/pranav-portrait.jpg'));
      photoTex.colorSpace = THREE.SRGBColorSpace;
      photoTex.anisotropy = Math.max(1, maxAniso);
      const photoMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.58, 0.62)),
        track(new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.45, metalness: 0.02 }))
      );
      photoMesh.position.set(0, 0.03, 0.009);
      fg.add(photoMesh);
    } else {
      const artTex = createPosterTexture(maxAniso, variant);
      track(artTex);
      const art = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.68, 0.94)),
        track(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.62 }))
      );
      art.position.z = 0.008;
      fg.add(art);
    }
    scene.add(fg);
  };
  addPoster('mountain', ROOM_W / 2 - 0.025, 1.92, 1.25, -Math.PI / 2);
  addPoster('portrait', 2.45, 1.9, -ROOM_D / 2 + 0.025, 0);
  addPoster('crt', 0.65, 1.85, ROOM_D / 2 - 0.025, Math.PI);

  const clockGroup = new THREE.Group();
  clockGroup.position.set(-2.3, 1.98, -ROOM_D / 2 + 0.03);
  const clockTex = createClockFaceTexture(maxAniso);
  track(clockTex);
  const clockBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 0.042, 28)), matteBlackMat);
  clockBody.rotation.x = Math.PI / 2;
  clockGroup.add(clockBody);
  const clockRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.214, 0.011, 10, 32)), brushedBrassMat);
  clockRim.position.z = 0.022;
  clockGroup.add(clockRim);
  const clockFace = new THREE.Mesh(track(new THREE.CircleGeometry(0.205, 28)), track(new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.72 })));
  clockFace.position.z = 0.022;
  clockGroup.add(clockFace);
  const clockPin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 12)), brushedBrassMat);
  clockPin.rotation.x = Math.PI / 2;
  clockPin.position.z = 0.031;
  clockGroup.add(clockPin);
  const makeHand = (len: number, width: number, color: number, zOff: number) => {
    const pivot = new THREE.Group();
    pivot.position.z = zOff;
    const h = new THREE.Mesh(track(new THREE.BoxGeometry(width, len, 0.004)), track(new THREE.MeshStandardMaterial({ color })));
    h.position.y = len / 2 - 0.01;
    pivot.add(h);
    clockGroup.add(pivot);
    return pivot;
  };
  const hourHand = makeHand(0.11, 0.013, 0x1a1a1a, 0.027);
  const minuteHand = makeHand(0.155, 0.009, 0x1a1a1a, 0.03);
  const secondHand = makeHand(0.17, 0.004, 0xb84732, 0.033);
  scene.add(clockGroup);

  // --- INTERACTIVE PHYSICS BASKETBALL ---
  const ballRadius = 0.13;
  const ballGroup = new THREE.Group();
  ballGroup.position.set(0.45, ballRadius, 0.9);
  const ballTex = createBasketballTexture(maxAniso);
  track(ballTex);
  const ballMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(ballRadius, 24, 18)),
    track(new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.78, metalness: 0.02 }))
  );
  ballMesh.castShadow = true;
  ballMesh.receiveShadow = true;
  tagInteractable(ballMesh, 'ball', 'Kick / Bounce Basketball');
  interactables.push(ballMesh);
  ballGroup.add(ballMesh);
  scene.add(ballGroup);

  // --- FLOATING DUST MOTES ---
  const motePos = new Float32Array(110 * 3);
  for (let i = 0; i < 110; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 7.2;
    motePos[i * 3 + 1] = 0.4 + Math.random() * 2.4;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = track(
    new THREE.PointsMaterial({ color: 0xffe4b8, size: 0.018, transparent: true, opacity: 0.12, depthWrite: false })
  );
  const dustPoints = new THREE.Points(moteGeo, moteMat);
  scene.add(dustPoints);

  // --- LIGHTING RIG ---
  const hemiLight = new THREE.HemisphereLight(0xc2d5ed, 0x73563a, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffcb8c, 2.35);
  sunLight.position.set(-10.5, 4.4, 2.0);
  sunLight.target.position.set(1.2, 0.4, 0.0);
  scene.add(sunLight.target);
  if (q.shadowsEnabled) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
    sunLight.shadow.camera.near = 1.0;
    sunLight.shadow.camera.far = 26.0;
    sunLight.shadow.camera.left = -6.5;
    sunLight.shadow.camera.right = 6.5;
    sunLight.shadow.camera.top = 5.5;
    sunLight.shadow.camera.bottom = -3.5;
    sunLight.shadow.bias = -0.00035;
    sunLight.shadow.normalBias = 0.018;
    sunLight.shadow.radius = 3.4;
  }
  scene.add(sunLight);

  // Redundant cool rimLight zeroed out so natural daylight + practical lamps lead cleanly
  const rimLight = new THREE.DirectionalLight(0x9cb8db, 0);
  rimLight.position.set(4.5, 3.0, 3.0);

  const ceilingLight = new THREE.PointLight(0xfff1dc, 1.65, 11.5, 1.6);
  ceilingLight.position.set(0, ROOM_H - 0.4, 0.1);
  scene.add(ceilingLight);

  // --- CONNECTED SCI-FI ARMOR LAB & COMBAT TRAINING ROOM (BEYOND SOUTH DOOR) ---
  const lab = buildSciFiLab(renderer, isSoftwareGl);
  scene.add(lab.group);
  interactables.push(...lab.interactables);

  // Track current lighting states together so turning off lights makes the bedroom genuinely DARK
  let curMood: LightingMood = 'sunset';
  let curCeilingOn = true;
  let curDeskOn = true;
  let curNightOn = true;

  const refsObj: BedroomSceneRefs = {
    colliders,
    interactables,
    doorPivot,
    doorPanel,
    leftCurtain,
    rightCurtain,
    lab,
    pcFans,
    ceilingFan,
    chairGroup,
    chairBaseZ,
    ballMesh: ballGroup,
    ballRadius,
    vinylDisc,
    tonearmPivot,
    steamParticles,
    villageGroup,
    villageSmoke,
    updateVillage: (dt: number, elapsed: number, inLabOrArena: boolean) => {
      const allLightsOff = !curCeilingOn && !curDeskOn && !curNightOn;
      const partialDim = !curCeilingOn && (curDeskOn || curNightOn);
      weatherSky.update(
        dt,
        elapsed,
        scene,
        sunLight,
        hemiLight,
        rimLight,
        moteMat,
        allLightsOff,
        partialDim,
        inLabOrArena
      );
      japaneseVillage.update(dt, elapsed, inLabOrArena, sunLight, hemiLight, scene.fog);
      if (!inLabOrArena) {
        const curtainScale = curtainBlend > 0.05 ? 1 - curtainBlend * 0.92 : 1;
        const hemiCurtainScale = curtainBlend > 0.05 ? 1 - curtainBlend * 0.68 : 1;
        sunLight.intensity *= 0.78 * curtainScale;
        hemiLight.intensity *= 0.52 * hemiCurtainScale;
        moteMat.opacity *= 0.75 * curtainScale;
      }
    },
    updateCurtains: (dt: number, closed: boolean) => {
      const target = closed ? 1 : 0;
      if (Math.abs(curtainBlend - target) < 0.0005) {
        if (curtainBlend === target) return;
        curtainBlend = target;
      } else {
        curtainBlend = THREE.MathUtils.damp(curtainBlend, target, 5.5, dt);
      }
      const scaleZ = THREE.MathUtils.lerp(1.0, 5.1, curtainBlend);
      leftCurtain.scale.z = scaleZ;
      rightCurtain.scale.z = scaleZ;
      leftCurtain.position.z = THREE.MathUtils.lerp(winMinZ - 0.16, winMidZ - 0.02, curtainBlend);
      rightCurtain.position.z = THREE.MathUtils.lerp(winMaxZ + 0.16, winMidZ + 0.02, curtainBlend);
    },
    dustPoints,
    clockHands: { hour: hourHand, minute: minuteHand, second: secondHand },
    rgbMaterials,
    powerLedMat,
    screenLight,
    deskLampLight,
    deskLampBulbMat,
    nightLampLight,
    nightLampBulbMat,
    ceilingLight,
    ceilingDiscMats,
    sunLight,
    hemiLight,
    rimLight,
    primaryScreenCanvas,
    primaryScreenTex,
    primaryScreenMat,
    secondaryScreenCanvas,
    secondaryScreenTex,
    secondaryScreenMat,
    pcFrontGlassMat,
    bedroomEnvIntensity: 0.58,
    updateMood: (mood, roomLightOn) => {
      curMood = mood;
      curCeilingOn = roomLightOn;
      applyLighting();
    },
    updatePcState: (pcOn, wallpaper) => {
      lastPcOn = pcOn;
      lastWallpaper = wallpaper;
      drawPrimaryMonitorScreen(primaryScreenCanvas, pcOn, wallpaper);
      primaryScreenTex.needsUpdate = true;
      drawVerticalMonitorScreen(secondaryScreenCanvas, pcOn);
      secondaryScreenTex.needsUpdate = true;
      primaryScreenMat.emissiveIntensity = pcOn ? 0.92 : 0;
      secondaryScreenMat.emissiveIntensity = pcOn ? 0.78 : 0;
      screenLight.intensity = pcOn ? 0.95 : 0;
      powerLedMat.emissive.setHex(pcOn ? 0x3ad189 : 0xd99b26);
      powerLedMat.color.setHex(pcOn ? 0x5ae6a0 : 0xd99b26);
      rgbMaterials.forEach((m) => {
        m.emissiveIntensity = pcOn ? 0.26 : 0.0;
      });
    },
    updateLampStates: (deskOn, nightOn, ceilingOn) => {
      curDeskOn = deskOn;
      curNightOn = nightOn;
      curCeilingOn = ceilingOn;
      applyLighting();
    },
    dispose: () => {
      lab.dispose();
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      });
    },
  };

  function applyLighting() {
    const allLightsOff = !curCeilingOn && !curDeskOn && !curNightOn;
    const partialDim = !curCeilingOn && (curDeskOn || curNightOn);

    deskLampLight.intensity = curDeskOn ? 2.2 : 0;
    deskLampBulbMat.emissiveIntensity = curDeskOn ? 1.85 : 0;
    nightLampLight.intensity = curNightOn ? 1.8 : 0;
    nightLampBulbMat.emissiveIntensity = curNightOn ? 1.55 : 0;

    if (!(scene.fog instanceof THREE.FogExp2)) {
      scene.fog = new THREE.FogExp2(0x9b5a3d, 0.00018);
    }
    ceilingLight.intensity = curCeilingOn ? 1.65 : 0;
    // Scale room ambient reflections proportionally to the active light capacity:
    // Ceiling light fills the room; small lamps only provide faint localized bounce.
    refsObj.bedroomEnvIntensity = curCeilingOn
      ? 0.56
      : curDeskOn && curNightOn
        ? 0.24
        : partialDim
          ? 0.16
          : 0.04;
    if (allLightsOff) {
      refsObj.bedroomEnvIntensity = 0.04;
    }

    ceilingDiscMats.forEach((m) => {
      m.emissiveIntensity = curCeilingOn ? 0.85 : 0.0;
    });
  }

  applyLighting();
  refsObj.updatePcState(true, 'teal');

  return refsObj;
}
