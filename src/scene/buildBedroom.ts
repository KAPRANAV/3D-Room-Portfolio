import * as THREE from 'three';
import {
  createClockFaceTexture,
  createFabricTexture,
  createOakFloorTextures,
  createPlasterTextures,
  createPosterTexture,
  createRugTexture,
  createWalnutTexture,
  drawPrimaryMonitorScreen,
  drawVerticalMonitorScreen,
  type LightingMood,
} from './textures';
import type { WallpaperId } from '../data/portfolio';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildSciFiLab, type SciFiLabRefs } from './buildSciFiLab';
import { buildWeatherSky } from './buildWeatherSky';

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
  isSoftwareGl: boolean
): BedroomSceneRefs {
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

  const plasterTex = createPlasterTextures(maxAniso, '#dcd5c9');
  plasterTex.map.repeat.set(3, 1);
  plasterTex.bumpMap.repeat.set(3, 1);
  track(plasterTex.map);
  track(plasterTex.bumpMap);

  const walnutTex = createWalnutTexture(maxAniso, 1.8, 1);
  track(walnutTex);

  const rugTex = createRugTexture(maxAniso);
  track(rugTex);

  const linenTex = createFabricTexture(maxAniso, '#e8e2d8', '#c8c0b4');
  track(linenTex);

  const duvetTex = createFabricTexture(maxAniso, '#364d61', '#223342');
  track(duvetTex);

  const throwTex = createFabricTexture(maxAniso, '#b99c7f', '#8c7258');
  track(throwTex);

  const matteBlackMat = track(new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.55, metalness: 0.25 }));
  const gunmetalMat = track(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.34, metalness: 0.85 }));
  const brushedAluminumMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xc2c6cc, roughness: 0.24, metalness: 0.92, anisotropy: 0.65 })
  );
  const brushedBrassMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xc9a35b, roughness: 0.26, metalness: 0.92, anisotropy: 0.5 })
  );
  const walnutMat = track(new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.44, metalness: 0.04 }));
  const darkWalnutMat = track(new THREE.MeshStandardMaterial({ map: walnutTex, color: 0x8d6e56, roughness: 0.48, metalness: 0.04 }));
  const trimWhiteMat = track(new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.62, metalness: 0 }));
  const plasterMat = track(
    new THREE.MeshStandardMaterial({
      map: plasterTex.map,
      bumpMap: plasterTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.92,
      metalness: 0,
    })
  );
  const ceilingMat = track(new THREE.MeshStandardMaterial({ color: 0xece8e1, roughness: 0.94, metalness: 0 }));
  const terracottaMat = track(new THREE.MeshStandardMaterial({ color: 0xb16244, roughness: 0.84, metalness: 0 }));
  const foliageMat = track(new THREE.MeshStandardMaterial({ color: 0x3f6440, roughness: 0.66, metalness: 0, side: THREE.DoubleSide }));
  const foliageDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x2f4d31, roughness: 0.72, metalness: 0, side: THREE.DoubleSide }));

  // --- ROOM SHELL (8.4m x 7.2m x 3.2m) ---
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: oakTex.map,
      bumpMap: oakTex.bumpMap,
      bumpScale: 0.012,
      roughnessMap: oakTex.roughnessMap,
      roughness: 0.68,
      metalness: 0.03,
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
        color: 0xffffff,
        transparent: true,
        opacity: 0.06,
        roughness: 0.04,
        metalness: 0.05,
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
    new THREE.MeshStandardMaterial({ map: linenTex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide })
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
  // --- 3D PINE FOREST & REAL DYNAMIC SKY / WEATHER OUTSIDE THE WINDOW ---
  const villageGroup = new THREE.Group();
  const villageSmoke: THREE.Mesh[] = [];
  const weatherSky = buildWeatherSky();
  disposables.push(weatherSky);
  villageGroup.add(weatherSky.group);

  const forestLoader = new GLTFLoader();
  forestLoader.setMeshoptDecoder(MeshoptDecoder);
  MeshoptDecoder.ready.then(() => {
    forestLoader.load(
      '/models/pine_forest_at_sunset.glb',
    (gltf) => {
      const forest = gltf.scene;
      forest.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(forest);
      const rawSize = new THREE.Vector3();
      const rawCenter = new THREE.Vector3();
      rawBox.getSize(rawSize);
      rawBox.getCenter(rawCenter);

      // Realistic forest scale (~0.52x -> 7-9m tall pines) seated on ground level right outside the window
      const scale = 0.52;
      const offsetX = -16.5 - rawCenter.x * scale;
      const offsetY = -0.35;
      const offsetZ = -3.0 - rawCenter.z * scale;
      const rootTransform = new THREE.Matrix4()
        .makeTranslation(offsetX, offsetY, offsetZ)
        .scale(new THREE.Vector3(scale, scale, scale));

      // Optimize: keep terrain grounded right outside window, cull trees out of rooms, and merge by material
      const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
      const tmpBox = new THREE.Box3();
      const tmpSize = new THREE.Vector3();
      const tmpCenter = new THREE.Vector3();

      const filterTerrainTriangles = (geo: THREE.BufferGeometry): THREE.BufferGeometry | null => {
        const pos = geo.attributes.position as THREE.BufferAttribute;
        const norm = geo.attributes.normal as THREE.BufferAttribute | undefined;
        const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
        const keepPos: number[] = [];
        const keepNorm: number[] = [];
        const keepUv: number[] = [];

        for (let i = 0; i + 2 < pos.count; i += 3) {
          const x0 = pos.getX(i), z0 = pos.getZ(i);
          const x1 = pos.getX(i + 1), z1 = pos.getZ(i + 1);
          const x2 = pos.getX(i + 2), z2 = pos.getZ(i + 2);
          const maxX = Math.max(x0, x1, x2);
          const minX = Math.min(x0, x1, x2);
          const maxZ = Math.max(z0, z1, z2);
          const minZ = Math.min(z0, z1, z2);

          // Exclude bedroom, Armor Lab, Training Dome, and far-off triangles (keep >=1m clear of house wall)
          if (maxX > -5.2) continue;
          if (maxZ > 12.5) continue;
          if (maxX > -7.5 && maxZ > 2.5) continue;
          if (minX < -72 || minZ < -42) continue;

          for (let k = 0; k < 3; k++) {
            const idx = i + k;
            keepPos.push(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
            if (norm) keepNorm.push(norm.getX(idx), norm.getY(idx), norm.getZ(idx));
            if (uv) keepUv.push(uv.getX(idx), uv.getY(idx));
          }
        }
        if (keepPos.length === 0) return null;
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.Float32BufferAttribute(keepPos, 3));
        if (keepNorm.length > 0) out.setAttribute('normal', new THREE.Float32BufferAttribute(keepNorm, 3));
        if (keepUv.length > 0) out.setAttribute('uv', new THREE.Float32BufferAttribute(keepUv, 2));
        return out;
      };

      const toFloat32Attr = (
        attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
        itemSize: number
      ): THREE.Float32BufferAttribute => {
        const count = attr.count;
        const arr = new Float32Array(count * itemSize);
        for (let i = 0; i < count; i++) {
          arr[i * itemSize] = attr.getX(i);
          if (itemSize >= 2) arr[i * itemSize + 1] = attr.getY(i);
          if (itemSize >= 3) arr[i * itemSize + 2] = attr.getZ(i);
          if (itemSize >= 4) arr[i * itemSize + 3] = attr.getW(i);
        }
        return new THREE.Float32BufferAttribute(arr, itemSize);
      };

      forest.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return;
        const m = obj as THREE.Mesh;
        const mat = Array.isArray(m.material) ? m.material[0] : m.material;
        if (!mat || !m.geometry) return;

        const worldMat = new THREE.Matrix4().multiplyMatrices(rootTransform, m.matrixWorld);
        m.geometry.computeBoundingBox();
        if (!m.geometry.boundingBox) return;
        tmpBox.copy(m.geometry.boundingBox).applyMatrix4(worldMat);
        if (
          Number.isNaN(tmpBox.min.x) ||
          Number.isNaN(tmpBox.min.y) ||
          Number.isNaN(tmpBox.min.z) ||
          Number.isNaN(tmpBox.max.x)
        ) {
          return;
        }
        tmpBox.getSize(tmpSize);
        tmpBox.getCenter(tmpCenter);

        const isLargeTerrain = tmpSize.x > 16 || tmpSize.z > 16;

        if (!isLargeTerrain) {
          // Keep all plants/trees/bushes well clear of house (x <= -8.2), Armor Lab, and Training Dome
          if (tmpBox.max.x > -8.2) return;
          if (tmpBox.max.z > 12.5) return;
          if (tmpBox.max.x > -9.0 && tmpBox.max.z > 2.0) return;
          if (tmpBox.min.x < -72 || Math.abs(tmpCenter.z) > 40) return;
        }

        const g = m.geometry.clone();
        const keep = new Set(['position', 'normal', 'uv']);
        for (const attr of Object.keys(g.attributes)) {
          if (!keep.has(attr)) g.deleteAttribute(attr);
        }
        if (g.attributes.position) g.setAttribute('position', toFloat32Attr(g.attributes.position, 3));
        if (g.attributes.normal) g.setAttribute('normal', toFloat32Attr(g.attributes.normal, 3));
        if (g.attributes.uv) g.setAttribute('uv', toFloat32Attr(g.attributes.uv, 2));
        g.applyMatrix4(worldMat);
        const nonIdx = g.index ? g.toNonIndexed() : g;
        if (g !== nonIdx) g.dispose();

        let finalGeo: THREE.BufferGeometry | null = nonIdx;
        if (isLargeTerrain) {
          finalGeo = filterTerrainTriangles(nonIdx);
          nonIdx.dispose();
          if (!finalGeo) return;
        }
        finalGeo.computeBoundingSphere();
        if (!finalGeo.boundingSphere || Number.isNaN(finalGeo.boundingSphere.radius)) {
          finalGeo.dispose();
          return;
        }

        const list = buckets.get(mat) ?? [];
        list.push(finalGeo);
        buckets.set(mat, list);
      });

      const texAniso = Math.min(4, maxAniso);
      buckets.forEach((geos, mat) => {
        const merged = mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        if (!merged) return;

        const stdMat = mat as THREE.MeshStandardMaterial;
        if (stdMat.transparent) {
          stdMat.alphaTest = 0.38;
          stdMat.transparent = false;
          stdMat.side = THREE.DoubleSide;
        }
        [stdMat.map, stdMat.normalMap, stdMat.roughnessMap].forEach((t) => {
          if (t) {
            t.anisotropy = texAniso;
            t.generateMipmaps = true;
          }
        });

        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = false;
        mesh.receiveShadow = !isSoftwareGl;
        mesh.frustumCulled = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        villageGroup.add(mesh);

        disposables.push(merged, mat);
      });
    },
    undefined,
    () => {
      // ignore if model fails to load
    }
    );
  });

  scene.add(villageGroup);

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

  // Subtle glowing cyan "ARMOR LAB" status strip above door
  const labLedCanvas = document.createElement('canvas');
  labLedCanvas.width = 256;
  labLedCanvas.height = 48;
  const lctx = labLedCanvas.getContext('2d')!;
  lctx.fillStyle = '#0c1520';
  lctx.fillRect(0, 0, 256, 48);
  lctx.strokeStyle = '#4adfff';
  lctx.lineWidth = 3;
  lctx.strokeRect(3, 3, 250, 42);
  lctx.fillStyle = '#79ebff';
  lctx.font = 'bold 21px "IBM Plex Mono", monospace';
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

  const switchPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.095, 0.14, 0.02)), trimWhiteMat);
  switchPlate.position.set(-1.02, 1.28, ROOM_D / 2 - 0.02);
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

  const tabletop = new THREE.Mesh(track(new THREE.BoxGeometry(deskW, 0.046, deskD)), walnutMat);
  tabletop.position.y = deskTopY - 0.023;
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
  const rearPanel = new THREE.Mesh(track(new THREE.BoxGeometry(caseW, caseH, 0.018)), gunmetalMat);
  rearPanel.position.set(0, pcBaseY + caseH / 2, -caseD / 2 + 0.009);
  pcGroup.add(rearPanel);
  const frontBezel = new THREE.Mesh(track(new THREE.BoxGeometry(caseW, caseH, 0.022)), matteBlackMat);
  frontBezel.position.set(0, pcBaseY + caseH / 2, caseD / 2 - 0.011);
  pcGroup.add(frontBezel);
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
    new THREE.MeshStandardMaterial({ color: 0x56c8e8, emissive: 0x2cb4dc, emissiveIntensity: 1.6, roughness: 0.2 })
  );
  rgbMaterials.push(aioMat);
  const cpuRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.022, 0.0045, 8, 20)), aioMat);
  cpuRing.rotation.y = Math.PI / 2;
  cpuRing.position.set(0.032, pcBaseY + 0.31, -0.04);
  pcGroup.add(cpuRing);

  const ramMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf4a261, emissive: 0xe88642, emissiveIntensity: 1.4, roughness: 0.25 })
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

  const makeFan = (radius: number, colorHex: number) => {
    const fg = new THREE.Group();
    const ringMat = track(
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.35, roughness: 0.25 })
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

  const powerLedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5ae6a0, emissive: 0x3ad189, emissiveIntensity: 1.8 })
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
  const keyMat = track(new THREE.MeshStandardMaterial({ color: 0xedeae4, roughness: 0.55, metalness: 0.05 }));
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

  // Studio bookshelf speaker
  const sp = new THREE.Group();
  sp.position.set(0.45, deskTopY, -0.18);
  sp.rotation.y = -0.25;
  sp.add(new THREE.Mesh(track(new THREE.BoxGeometry(0.145, 0.24, 0.17)), darkWalnutMat));
  sp.children[0].position.y = 0.12;
  const wRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.044, 0.005, 8, 22)), brushedBrassMat);
  wRing.position.set(0, 0.082, 0.088);
  sp.add(wRing);
  const wCone = new THREE.Mesh(track(new THREE.CircleGeometry(0.042, 20)), track(new THREE.MeshStandardMaterial({ color: 0xc9a65b, roughness: 0.72 })));
  wCone.position.set(0, 0.082, 0.088);
  sp.add(wCone);
  deskGroup.add(sp);

  // Articulated Desk Lamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.94, deskTopY, 0.14);
  const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.092, 0.022, 20)), matteBlackMat);
  lampBase.position.y = 0.011;
  lampGroup.add(lampBase);
  const lampArm1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.009, 0.34, 10)), brushedBrassMat);
  lampArm1.position.set(-0.02, 0.17, 0);
  lampArm1.rotation.z = 0.18;
  lampGroup.add(lampArm1);
  const lampShade = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.082, 0.125, 20, 1, true)),
    track(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.48, side: THREE.DoubleSide }))
  );
  lampShade.position.set(0.16, 0.38, 0);
  lampShade.rotation.z = 0.25;
  lampGroup.add(lampShade);
  const deskLampBulbMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfff3db, emissive: 0xffc67d, emissiveIntensity: 2.2 })
  );
  const deskBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.024, 12, 10)), deskLampBulbMat);
  deskBulb.position.set(0.17, 0.35, 0);
  lampGroup.add(deskBulb);
  const deskLampLight = new THREE.PointLight(0xffcb86, 2.3, 4.4, 2);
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
    track(new THREE.CylinderGeometry(0.036, 0.033, 0.088, 16)),
    track(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.25 }))
  );
  mugBody.position.y = 0.044;
  mugGroup.add(mugBody);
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

  const screenLight = new THREE.PointLight(0x76b8e0, 1.15, 3.8, 2);
  screenLight.position.set(-0.1, deskTopY + 0.38, 0.26);
  deskGroup.add(screenLight);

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
    scene.add(sh);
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
    const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 12)), matteBlackMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(a) * 0.295, 0.026, Math.cos(a) * 0.295);
    chairGroup.add(wheel);
  }
  const gasLift = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.03, 0.36, 14)), gunmetalMat);
  gasLift.position.y = 0.26;
  chairGroup.add(gasLift);
  const chairFabric = track(new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.86 }));
  const chairTrim = track(new THREE.MeshStandardMaterial({ color: 0x9c553b, roughness: 0.72 }));
  const seatCushion = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.075, 0.48)), chairFabric);
  seatCushion.position.set(0, 0.46, 0);
  seatCushion.castShadow = true;
  chairGroup.add(seatCushion);
  const backrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.47, 0.64, 0.07)), chairFabric);
  backrest.position.set(0, 0.81, -0.22);
  backrest.rotation.x = -0.1;
  backrest.castShadow = true;
  chairGroup.add(backrest);
  const lumbar = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.14, 0.06)), chairTrim);
  lumbar.position.set(0, 0.62, -0.17);
  chairGroup.add(lumbar);
  const headrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.12, 0.065)), chairTrim);
  headrest.position.set(0, 1.2, -0.26);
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
  const frameBase = new THREE.Mesh(track(new THREE.BoxGeometry(bedLen, 0.18, bedWid)), walnutMat);
  frameBase.position.y = 0.24;
  frameBase.castShadow = true;
  frameBase.receiveShadow = true;
  bedGroup.add(frameBase);
  const headboard = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.92, bedWid + 0.08)), walnutMat);
  headboard.position.set(bedLen / 2 + 0.025, 0.72, 0);
  headboard.castShadow = true;
  bedGroup.add(headboard);
  const mattress = new THREE.Mesh(
    track(new THREE.BoxGeometry(bedLen - 0.08, 0.22, bedWid - 0.08)),
    track(new THREE.MeshStandardMaterial({ map: linenTex, roughness: 0.92 }))
  );
  mattress.position.set(0, 0.43, 0);
  mattress.receiveShadow = true;
  bedGroup.add(mattress);
  const duvet = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.48, 0.115, bedWid + 0.02)),
    track(new THREE.MeshStandardMaterial({ map: duvetTex, roughness: 0.9 }))
  );
  duvet.position.set(-0.32, 0.52, 0);
  duvet.castShadow = true;
  bedGroup.add(duvet);
  const throwBlanket = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.48, 0.13, bedWid + 0.05)),
    track(new THREE.MeshStandardMaterial({ map: throwTex, roughness: 0.95 }))
  );
  throwBlanket.position.set(-0.8, 0.535, 0);
  bedGroup.add(throwBlanket);
  [-0.44, 0.44].forEach((pz) => {
    const p = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.13, 0.64)), track(new THREE.MeshStandardMaterial({ map: linenTex, roughness: 0.9 })));
    p.position.set(0.68, 0.595, pz);
    p.rotation.z = -0.18;
    bedGroup.add(p);
  });
  scene.add(bedGroup);
  colliders.push({ minX: 1.92, maxX: 4.2, minZ: 0.3, maxZ: 2.2 });

  // Nightstand beside headboard
  const nsGroup = new THREE.Group();
  nsGroup.position.set(3.8, 0, -0.08);
  const nsBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.46, 0.5)), walnutMat);
  nsBody.position.y = 0.34;
  nsBody.castShadow = true;
  nsGroup.add(nsBody);
  const nsLampBase = new THREE.Mesh(
    track(new THREE.LatheGeometry([new THREE.Vector2(0.01, 0), new THREE.Vector2(0.08, 0), new THREE.Vector2(0.11, 0.11), new THREE.Vector2(0.045, 0.22)], 18)),
    track(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.45 }))
  );
  nsLampBase.position.y = 0.57;
  nsGroup.add(nsLampBase);
  const nightLampBulbMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffe9c2, emissive: 0xffba6b, emissiveIntensity: 1.5, roughness: 0.85 })
  );
  const nsShade = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.15, 0.21, 20)), nightLampBulbMat);
  nsShade.position.y = 0.88;
  nsGroup.add(nsShade);
  const nightLampLight = new THREE.PointLight(0xffb86c, 2.2, 5.2, 2);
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
  const acMat = track(new THREE.MeshStandardMaterial({ color: 0x8f6b53, roughness: 0.88 }));
  const acSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.22, 0.72)), acMat);
  acSeat.position.y = 0.34;
  acSeat.castShadow = true;
  armChair.add(acSeat);
  const acBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.56, 0.18)), acMat);
  acBack.position.set(0, 0.64, -0.28);
  acBack.rotation.x = -0.14;
  acBack.castShadow = true;
  armChair.add(acBack);
  [-0.34, 0.34].forEach((ax) => {
    const ar = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.34, 0.64)), acMat);
    ar.position.set(ax, 0.52, -0.02);
    armChair.add(ar);
  });
  [
    [-0.28, -0.26],
    [0.28, -0.26],
    [-0.28, 0.26],
    [0.28, 0.26],
  ].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.018, 0.24, 10)), darkWalnutMat);
    l.position.set(lx, 0.12, lz);
    armChair.add(l);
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
  const ttPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.05, 0.32)), darkWalnutMat);
  ttPlinth.position.set(0, 0.98, 0.02);
  bsGroup.add(ttPlinth);
  const vinylDisc = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.13, 0.13, 0.008, 28)),
    track(new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.22, metalness: 0.25 }))
  );
  vinylDisc.position.set(-0.04, 1.01, 0.02);
  const vinylLabel = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.044, 0.044, 0.009, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0xc26142, roughness: 0.65 }))
  );
  vinylDisc.add(vinylLabel);
  bsGroup.add(vinylDisc);
  const tonearmPivot = new THREE.Group();
  tonearmPivot.position.set(0.15, 1.018, -0.06);
  const tonearm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.004, 0.004, 0.19, 8)), brushedAluminumMat);
  tonearm.rotation.x = Math.PI / 2;
  tonearm.position.set(0, 0.01, 0.08);
  tonearmPivot.add(tonearm);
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
  const planter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.19, 0.44, 22)), terracottaMat);
  planter.position.y = 0.24;
  planter.castShadow = true;
  plantGroup.add(planter);
  const soil = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.24, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0x291d14, roughness: 0.98 }))
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.44;
  plantGroup.add(soil);

  const monsteraTex = track(createMonsteraLeafTex());
  const monsteraMat = track(
    new THREE.MeshStandardMaterial({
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
    const archZ = -Math.pow((ly + 0.23) / 0.46, 1.8) * 0.09 - Math.abs(lx) * 0.06;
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
  const addPoster = (variant: 'bauhaus' | 'mountain' | 'crt', x: number, y: number, z: number, rotY: number) => {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    fg.rotation.y = rotY;
    fg.add(new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.02, 0.036)), darkWalnutMat));
    const artTex = createPosterTexture(maxAniso, variant);
    track(artTex);
    const art = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.94)), track(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.58 })));
    art.position.z = 0.019;
    fg.add(art);
    scene.add(fg);
  };
  addPoster('mountain', ROOM_W / 2 - 0.025, 1.92, 1.25, -Math.PI / 2);
  addPoster('bauhaus', 2.45, 1.9, -ROOM_D / 2 + 0.025, 0);
  addPoster('crt', 0.65, 1.85, ROOM_D / 2 - 0.025, Math.PI);

  const clockGroup = new THREE.Group();
  clockGroup.position.set(-2.3, 1.98, -ROOM_D / 2 + 0.03);
  const clockTex = createClockFaceTexture(maxAniso);
  track(clockTex);
  const clockBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 0.042, 28)), matteBlackMat);
  clockBody.rotation.x = Math.PI / 2;
  clockGroup.add(clockBody);
  const clockFace = new THREE.Mesh(track(new THREE.CircleGeometry(0.205, 28)), track(new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.7 })));
  clockFace.position.z = 0.022;
  clockGroup.add(clockFace);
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
    new THREE.PointsMaterial({ color: 0xffe4b8, size: 0.024, transparent: true, opacity: 0.42, depthWrite: false })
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
  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1.0;
    sunLight.shadow.camera.far = 26.0;
    sunLight.shadow.camera.left = -6.5;
    sunLight.shadow.camera.right = 6.5;
    sunLight.shadow.camera.top = 5.5;
    sunLight.shadow.camera.bottom = -3.5;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    sunLight.shadow.radius = 2;
  }
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x9cb8db, 0.52);
  rimLight.position.set(4.5, 3.0, 3.0);
  scene.add(rimLight);

  const ceilingLight = new THREE.PointLight(0xfff1dc, 1.5, 11.5, 1.4);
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
      if (!inLabOrArena && curtainBlend > 0.05) {
        sunLight.intensity *= 1 - curtainBlend * 0.72;
        moteMat.opacity *= 1 - curtainBlend * 0.75;
      }
    },
    updateCurtains: (dt: number, closed: boolean) => {
      curtainBlend = THREE.MathUtils.damp(curtainBlend, closed ? 1 : 0, 5.5, dt);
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
    bedroomEnvIntensity: 0.72,
    updateMood: (mood, roomLightOn) => {
      curMood = mood;
      curCeilingOn = roomLightOn;
      applyLighting();
    },
    updatePcState: (pcOn, wallpaper) => {
      drawPrimaryMonitorScreen(primaryScreenCanvas, pcOn, wallpaper);
      primaryScreenTex.needsUpdate = true;
      drawVerticalMonitorScreen(secondaryScreenCanvas, pcOn);
      secondaryScreenTex.needsUpdate = true;
      primaryScreenMat.emissiveIntensity = pcOn ? 0.85 : 0;
      secondaryScreenMat.emissiveIntensity = pcOn ? 0.72 : 0;
      screenLight.intensity = pcOn ? 1.35 : 0;
      powerLedMat.emissive.setHex(pcOn ? 0x3ad189 : 0xd99b26);
      powerLedMat.color.setHex(pcOn ? 0x5ae6a0 : 0xd99b26);
      rgbMaterials.forEach((m) => {
        m.emissiveIntensity = pcOn ? 1.5 : 0.0;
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

    deskLampLight.intensity = curDeskOn ? 2.4 : 0;
    deskLampBulbMat.emissiveIntensity = curDeskOn ? 2.2 : 0;
    nightLampLight.intensity = curNightOn ? 2.3 : 0;
    nightLampBulbMat.emissiveIntensity = curNightOn ? 1.55 : 0;

    scene.fog = new THREE.FogExp2(0x9b5a3d, 0.01);
    ceilingLight.intensity = curCeilingOn ? 1.45 : 0;
    refsObj.bedroomEnvIntensity = allLightsOff ? 0.06 : partialDim ? 0.3 : 0.75;

    ceilingDiscMats.forEach((m) => {
      m.emissiveIntensity = curCeilingOn ? 0.65 : 0.0;
    });
  }

  applyLighting();
  refsObj.updatePcState(true, 'teal');

  return refsObj;
}
