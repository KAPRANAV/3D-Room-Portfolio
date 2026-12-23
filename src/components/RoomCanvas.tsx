import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  detectGraphicsQuality,
  getQualityProfile,
  type GraphicsQuality,
} from '../scene/graphicsQuality';
import {
  buildBedroomScene,
  DOOR_MAX_X,
  DOOR_MIN_X,
  ROOM_D,
  ROOM_H,
  ROOM_W,
  type BedroomSceneRefs,
  type InteractiveAction,
} from '../scene/buildBedroom';
import {
  BLAST_DOOR_HALF_W,
  BLAST_DOOR_Z,
  DOME_CENTER_X,
  DOME_CENTER_Z,
  DOME_RADIUS,
  LAB_H,
  LAB_MAX_X,
  LAB_MIN_X,
} from '../scene/buildSciFiLab';
import { buildFirstPersonHands, ARMOR_SUITS, type BeamStyle, type FirstPersonHandsRig, type SuitSpec } from '../scene/buildSuits';
import { buildSuitUpStage, type SuitUpStage } from '../scene/buildBoy';
import type { LightingMood } from '../scene/textures';
import type { WallpaperId } from '../data/portfolio';
import { soundEngine } from '../audio/soundEngine';

export interface HoverTarget {
  action: InteractiveAction;
  label: string;
}

export interface ProximityCallout {
  id: string;
  action: InteractiveAction;
  title: string;
  hint: string;
  x: number;
  y: number;
  side: 'left' | 'right';
}

export interface SuitTelemetry {
  score: number;
  hits: number;
  dronesAlive: number;
  totalDrones: number;
  robotsAlive: number;
  totalRobots: number;
  wave: number;
  flying: boolean;
  altitude: number;
  speed: number;
  beamActive: boolean;
  abilityReady: boolean;
  abilityCooldownPct: number; // 0 = ready, 1 = just used
  abilityActiveLabel: string | null;
  techniqueReady: boolean;
  techniqueCooldownPct: number;
  overdriveActive: boolean;
  overdriveReady: boolean;
  overdriveCooldownPct: number;
  boostNotice: string | null;
}

export type PlayerZone = 'bedroom' | 'lab' | 'arena';

interface RoomCanvasProps {
  isSeated: boolean;
  paused?: boolean;
  pcOn: boolean;
  wallpaper: WallpaperId;
  mood: LightingMood;
  roomLightOn: boolean;
  deskLampOn: boolean;
  nightLampOn: boolean;
  curtainsClosed: boolean;
  vinylPlaying: boolean;
  doorOpen: boolean;
  trainingDoorOpen: boolean;
  equippedSuitId: string | null;
  suitUpSuitId: string | null;
  skipSuitUpSignal: number;
  resetDronesSignal: number;
  specialSignal: number;
  techniqueSignal: number;
  overdriveSignal: number;
  flightSignal: number;
  teleportTarget: { zone: PlayerZone; seq: number } | null;
  onAction: (action: InteractiveAction) => void;
  onHoverChange: (target: HoverTarget | null) => void;
  onPointerLockChange: (locked: boolean) => void;
  onZoneChange: (zone: PlayerZone) => void;
  onTelemetryChange: (stats: SuitTelemetry) => void;
  onCalloutsChange?: (callouts: ProximityCallout[]) => void;
  onSuitUpComplete: (suitId: string) => void;
  onReady?: () => void;
  onLoadProgress?: (pct: number) => void;
  quality?: GraphicsQuality;
}

interface ShockRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  growSpeed: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface HomingMissile {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  targetKind: 'drone' | 'robot' | 'none';
  targetIdx: number;
  life: number;
  trailAccum: number;
  color: number;
}

interface LightningBolt {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface SolarPillar {
  group: THREE.Group;
  core: THREE.Mesh;
  sheath: THREE.Mesh;
  life: number;
  maxLife: number;
}

// Reusable volumetric continuous energy beam helper (3 nested cylinders + impact flare + light)
interface ContinuousBeam {
  group: THREE.Group;
  core: THREE.Mesh;
  sheath: THREE.Mesh;
  halo: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  sheathMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  impactSphere: THREE.Mesh;
  impactMat: THREE.MeshBasicMaterial;
  impactLight: THREE.PointLight;
  setVisible: (v: boolean) => void;
  update: (
    start: THREE.Vector3,
    end: THREE.Vector3,
    widthScale: number,
    colorHex: number,
    elapsed: number,
    style: BeamStyle
  ) => void;
  dispose: () => void;
}

function createContinuousBeam(parent: THREE.Object3D, withLight = true): ContinuousBeam {
  const group = new THREE.Group();
  const unitGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);
  unitGeo.translate(0, 0.5, 0);
  unitGeo.rotateX(Math.PI / 2);

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.98,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sheathMat = new THREE.MeshBasicMaterial({
    color: 0x5eeaff,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x5eeaff,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const core = new THREE.Mesh(unitGeo, coreMat);
  const sheath = new THREE.Mesh(unitGeo, sheathMat);
  const halo = new THREE.Mesh(unitGeo, haloMat);
  group.add(halo, sheath, core);

  const impactGeo = new THREE.SphereGeometry(0.24, 12, 10);
  const impactMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const impactSphere = new THREE.Mesh(impactGeo, impactMat);
  const impactLight = new THREE.PointLight(0x5eeaff, 0, 14.0, 2);
  group.add(impactSphere);
  // Keep impactLight on `parent` (always visible, toggled via intensity=0) so firing beams
  // NEVER changes NUM_POINT_LIGHTS or triggers a WebGL shader recompilation freeze!
  if (withLight) parent.add(impactLight);
  group.visible = false;
  parent.add(group);

  const setVisible = (v: boolean) => {
    group.visible = v;
    if (!v) impactLight.intensity = 0;
  };

  const update = (
    start: THREE.Vector3,
    end: THREE.Vector3,
    widthScale: number,
    colorHex: number,
    elapsed: number,
    style: BeamStyle
  ) => {
    group.visible = true;
    const len = Math.max(0.2, start.distanceTo(end));
    let pulseFreq = 52;
    let coreRatio = 0.022;
    let sheathRatio = 0.056;
    let haloRatio = 0.115;

    if (style === 'rail') {
      pulseFreq = 110;
      coreRatio = 0.015;
      sheathRatio = 0.032;
      haloRatio = 0.068;
    } else if (style === 'thermal') {
      pulseFreq = 34;
      coreRatio = 0.03;
      sheathRatio = 0.072;
      haloRatio = 0.15;
    } else if (style === 'disruptor') {
      pulseFreq = 82;
      coreRatio = 0.019;
      sheathRatio = 0.052;
      haloRatio = 0.132;
    } else if (style === 'kinetic') {
      pulseFreq = 95;
      coreRatio = 0.021;
      sheathRatio = 0.044;
      haloRatio = 0.095;
    }

    const pulse = 1 + Math.sin(elapsed * pulseFreq) * 0.16 + Math.cos(elapsed * (pulseFreq * 1.65)) * 0.09;
    const disruptWave = style === 'disruptor' ? 0.78 + Math.sin(elapsed * 26) * 0.35 : 1.0;

    core.position.copy(start);
    core.lookAt(end);
    core.scale.set(coreRatio * widthScale * pulse, coreRatio * widthScale * pulse, len);
    coreMat.color.setHex(style === 'thermal' ? 0xfff0c2 : 0xffffff);

    sheath.position.copy(start);
    sheath.lookAt(end);
    sheath.scale.set(
      sheathRatio * widthScale * pulse * disruptWave,
      sheathRatio * widthScale * pulse * disruptWave,
      len
    );
    sheathMat.color.setHex(colorHex);

    halo.position.copy(start);
    halo.lookAt(end);
    halo.scale.set(
      haloRatio * widthScale * (0.95 + Math.sin(elapsed * 37) * 0.2),
      haloRatio * widthScale,
      len
    );
    haloMat.color.setHex(colorHex);

    impactSphere.position.copy(end);
    impactSphere.scale.setScalar((0.8 + Math.sin(elapsed * 64) * 0.28) * widthScale);
    impactMat.color.setHex(style === 'thermal' ? 0xffd058 : colorHex);

    impactLight.position.copy(end);
    impactLight.color.setHex(colorHex);
    impactLight.intensity = 6.5 * Math.min(2.2, widthScale);
  };

  return {
    group,
    core,
    sheath,
    halo,
    coreMat,
    sheathMat,
    haloMat,
    impactSphere,
    impactMat,
    impactLight,
    setVisible,
    update,
    dispose: () => {
      unitGeo.dispose();
      impactGeo.dispose();
      coreMat.dispose();
      sheathMat.dispose();
      haloMat.dispose();
      impactMat.dispose();
      parent.remove(impactLight);
      parent.remove(group);
    },
  };
}

// Reusable math helpers outside render loop (zero GC)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _rollAxis = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _ndc = new THREE.Vector2();
const _colorTmp = new THREE.Color();
const _muzzleR = new THREE.Vector3();
const _doomAxis = new THREE.Vector3();
const _doomDeltaQ = new THREE.Quaternion();
const _doomParentQ = new THREE.Quaternion();
const _doomRootQ = new THREE.Quaternion();
const _muzzleL = new THREE.Vector3();
const _chestOrigin = new THREE.Vector3();
const _aimEnd = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _pushDir = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _targetWorld = new THREE.Vector3();
const _upAxis = new THREE.Vector3();
const _chestOffset = new THREE.Vector3(0, -0.26, 0);

export function RoomCanvas({
  isSeated,
  paused = false,
  pcOn,
  wallpaper,
  mood,
  roomLightOn,
  deskLampOn,
  nightLampOn,
  curtainsClosed,
  vinylPlaying,
  doorOpen,
  trainingDoorOpen,
  equippedSuitId,
  suitUpSuitId,
  skipSuitUpSignal,
  resetDronesSignal,
  specialSignal,
  techniqueSignal,
  overdriveSignal,
  flightSignal,
  teleportTarget,
  onAction,
  onHoverChange,
  onPointerLockChange,
  onZoneChange,
  onTelemetryChange,
  onCalloutsChange,
  onSuitUpComplete,
  onReady,
  onLoadProgress,
  quality,
}: RoomCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const refsRef = useRef<BedroomSceneRefs | null>(null);
  const handsRef = useRef<FirstPersonHandsRig | null>(null);
  const suitUpStageRef = useRef<SuitUpStage | null>(null);
  const teleportRef = useRef<{ zone: PlayerZone; seq: number } | null>(null);
  const resetSeqRef = useRef(0);
  const specialSeqRef = useRef(0);
  const techniqueSeqRef = useRef(0);
  const overdriveSeqRef = useRef(0);
  const flightSeqRef = useRef(0);

  const stateRef = useRef({
    isSeated,
    paused,
    pcOn,
    wallpaper,
    mood,
    roomLightOn,
    deskLampOn,
    nightLampOn,
    curtainsClosed,
    vinylPlaying,
    doorOpen,
    trainingDoorOpen,
    equippedSuitId,
    onAction,
    onHoverChange,
    onPointerLockChange,
    onZoneChange,
    onTelemetryChange,
    onCalloutsChange,
    onSuitUpComplete,
  });

  useEffect(() => {
    stateRef.current = {
      isSeated,
      paused,
      pcOn,
      wallpaper,
      mood,
      roomLightOn,
      deskLampOn,
      nightLampOn,
      curtainsClosed,
      vinylPlaying,
      doorOpen,
      trainingDoorOpen,
      equippedSuitId,
      onAction,
      onHoverChange,
      onPointerLockChange,
      onZoneChange,
      onTelemetryChange,
      onCalloutsChange,
      onSuitUpComplete,
    };
  });

  useEffect(() => {
    refsRef.current?.updateMood(mood, roomLightOn);
  }, [mood, roomLightOn]);

  useEffect(() => {
    refsRef.current?.updateLampStates(deskLampOn, nightLampOn, roomLightOn);
  }, [deskLampOn, nightLampOn, roomLightOn]);

  useEffect(() => {
    refsRef.current?.updatePcState(pcOn, wallpaper);
  }, [pcOn, wallpaper]);

  useEffect(() => {
    const refs = refsRef.current;
    const hands = handsRef.current;
    if (!refs || !hands) return;
    refs.lab.setSuitEquipped(equippedSuitId);
    if (equippedSuitId) {
      const spec = ARMOR_SUITS.find((s) => s.id === equippedSuitId);
      if (spec) {
        hands.applySuit(spec);
        hands.root.visible = !isSeated;
      }
    } else {
      hands.root.visible = false;
      hands.aegisShield.visible = false;
      hands.setStealthCloak(false);
      soundEngine.setBeamSound(false);
      soundEngine.setThrusterSound(false);
    }
  }, [equippedSuitId, isSeated]);

  useEffect(() => {
    resetSeqRef.current = resetDronesSignal;
  }, [resetDronesSignal]);

  useEffect(() => {
    specialSeqRef.current = specialSignal;
  }, [specialSignal]);

  useEffect(() => {
    techniqueSeqRef.current = techniqueSignal;
  }, [techniqueSignal]);

  useEffect(() => {
    overdriveSeqRef.current = overdriveSignal;
  }, [overdriveSignal]);

  useEffect(() => {
    flightSeqRef.current = flightSignal;
  }, [flightSignal]);

  useEffect(() => {
    if (teleportTarget) teleportRef.current = teleportTarget;
  }, [teleportTarget]);

  useEffect(() => {
    if (isSeated && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [isSeated]);

  useEffect(() => {
    const stage = suitUpStageRef.current;
    const hands = handsRef.current;
    if (!stage) return;
    if (suitUpSuitId) {
      const spec = ARMOR_SUITS.find((s) => s.id === suitUpSuitId);
      if (spec) {
        if (hands) hands.root.visible = false;
        stage.start(spec, (completedSpec) => {
          stateRef.current.onSuitUpComplete(completedSpec.id);
        });
      }
    } else {
      stage.cancel();
    }
  }, [suitUpSuitId]);

  useEffect(() => {
    if (skipSuitUpSignal > 0) {
      suitUpStageRef.current?.skip();
    }
  }, [skipSuitUpSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.06, 360);
    camera.rotation.order = 'YXZ';
    scene.add(camera);

    const qualityTier = quality ?? detectGraphicsQuality(isSoftwareGl);
    const qualityProfile = getQualityProfile(qualityTier, window.devicePixelRatio || 1);
    const maxPixelRatio = qualityProfile.maxPixelRatio;
    let currentPixelRatio = maxPixelRatio;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(currentPixelRatio);
    renderer.shadowMap.enabled = qualityProfile.shadowsEnabled;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Direct sharp rendering with native ACES Filmic tone mapping (no hazy bloom passes!)
    let contextLost = false;
    const renderFrame = () => {
      if (contextLost || disposed) return;
      renderer.render(scene, camera);
    };

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    let sceneCompiled = false;
    let assetsLoaded = false;
    let readyFired = false;
    const maybeReady = () => {
      if (!disposed && !readyFired && sceneCompiled && assetsLoaded) {
        readyFired = true;
        onLoadProgress?.(100);
        onReady?.();
      }
    };
    // Safety fallback so a stalled/offline remote asset can never freeze the loading screen forever.
    const readyFallbackTimer = window.setTimeout(() => {
      if (!disposed && !readyFired) {
        assetsLoaded = true;
        sceneCompiled = true;
        prewarmScene();
        maybeReady();
      }
    }, 8000);
    THREE.DefaultLoadingManager.onProgress = (_url, loaded, total) => {
      if (!disposed && total > 0) {
        onLoadProgress?.(Math.min(98, Math.round((loaded / total) * 100)));
      }
    };
    THREE.DefaultLoadingManager.onError = () => {
      if (!disposed && !readyFired) {
        assetsLoaded = true;
        maybeReady();
      }
    };
    let assetsCompiled = false;
    const prewarmScene = () => {
      if (disposed || isSoftwareGl || assetsCompiled) return;
      assetsCompiled = true;
      const labRef = refsRef.current?.lab;
      const villageRef = refsRef.current?.villageGroup;
      const handsRefCurr = handsRef.current;
      const stageCurr = suitUpStageRef.current;
      const prevLabVis = labRef?.group.visible ?? true;
      const prevDomeVis = labRef?.domeGroup.visible ?? true;
      const prevVillageVis = villageRef?.visible ?? true;
      const prevHandsVis = handsRefCurr?.root.visible ?? false;
      const prevRobotVis = labRef?.robots.map((r) => r.group.visible) ?? [];
      const prevDroneVis = labRef?.drones.map((d) => d.group.visible) ?? [];
      const prevFrustum: Array<{ obj: THREE.Object3D; fc: boolean }> = [];
      const prevStageChildren: Array<{ obj: THREE.Object3D; vis: boolean }> = [];
      const prevFxChildren: Array<{ obj: THREE.Object3D; vis: boolean }> = [];

      if (labRef) {
        labRef.group.visible = true;
        labRef.domeGroup.visible = true;
        labRef.setDomeLightsActive(true);
        labRef.robots.forEach((r) => {
          r.group.visible = r.alive;
        });
        labRef.drones.forEach((d) => {
          d.group.visible = d.alive;
        });
      }
      if (villageRef) villageRef.visible = true;
      if (handsRefCurr) handsRefCurr.root.visible = true;
      if (stageCurr) {
        stageCurr.root.children.forEach((c) => {
          prevStageChildren.push({ obj: c, vis: c.visible });
          c.visible = true;
        });
      }
      fxGroup.children.forEach((c) => {
        prevFxChildren.push({ obj: c, vis: c.visible });
        c.visible = true;
      });
      const prevStreakVis = speedStreaks.visible;
      speedStreaks.visible = true;

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.Points).isPoints) {
          prevFrustum.push({ obj, fc: obj.frustumCulled });
          obj.frustumCulled = false;
        }
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material;
          const mats = Array.isArray(mat) ? mat : [mat];
          mats.forEach((m) => {
            if (!m) return;
            const sm = m as THREE.MeshStandardMaterial;
            [sm.map, sm.normalMap, sm.roughnessMap, sm.metalnessMap, sm.emissiveMap, sm.aoMap].forEach((t) => {
              if (t) renderer.initTexture(t);
            });
          });
        }
      });
      // Pre-upload all armor suit panel maps so equipping any suit after Suit-Up never stalls on texture upload.
      if (refsRef.current) {
        const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        ARMOR_SUITS.forEach((s) => {
          const p = refsRef.current!.lab.texSuite.createPanelSet(s.primary, aniso);
          const sec = refsRef.current!.lab.texSuite.createPanelSet(s.secondary, aniso);
          renderer.initTexture(p.map);
          renderer.initTexture(p.bumpMap);
          renderer.initTexture(p.roughnessMap);
          renderer.initTexture(sec.map);
        });
      }
      // Compile AND execute warm-up renders (bedroom + lab/dome angle) so ANGLE/D3D11 finishes all lazy
      // shader linking & VBO uploads during load instead of hitching when doors first open.
      const prevCamPos = camera.position.clone();
      const prevCamQuat = camera.quaternion.clone();
      renderer.compile(scene, camera);
      renderer.render(scene, camera);
      camera.position.set(0, 1.85, 6.2);
      camera.lookAt(0, 1.8, 22);
      renderer.render(scene, camera);
      camera.position.copy(prevCamPos);
      camera.quaternion.copy(prevCamQuat);

      prevFrustum.forEach(({ obj, fc }) => {
        obj.frustumCulled = fc;
      });
      prevStageChildren.forEach(({ obj, vis }) => {
        obj.visible = vis;
      });
      prevFxChildren.forEach(({ obj, vis }) => {
        obj.visible = vis;
      });
      speedStreaks.visible = prevStreakVis;
      if (labRef) {
        labRef.group.visible = prevLabVis;
        labRef.domeGroup.visible = prevDomeVis;
        labRef.setDomeLightsActive(prevDomeVis);
        labRef.robots.forEach((r, i) => {
          r.group.visible = prevRobotVis[i] ?? false;
        });
        labRef.drones.forEach((d, i) => {
          d.group.visible = prevDroneVis[i] ?? false;
        });
      }
      if (villageRef) villageRef.visible = prevVillageVis;
      if (handsRefCurr) handsRefCurr.root.visible = prevHandsVis;
    };

    THREE.DefaultLoadingManager.onLoad = () => {
      prewarmScene();
      assetsLoaded = true;
      maybeReady();
    };

    const sceneRefs = buildBedroomScene(scene, renderer, isSoftwareGl, qualityProfile);
    refsRef.current = sceneRefs;

    const fpHands = buildFirstPersonHands(sceneRefs.lab.texSuite, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    camera.add(fpHands.root);
    // Attach muzzleLight directly to camera so toggling fpHands.root.visible never changes NUM_POINT_LIGHTS!
    camera.add(fpHands.muzzleLight);
    handsRef.current = fpHands;

    const suitUpStage = buildSuitUpStage(
      sceneRefs.lab.texSuite,
      Math.min(4, renderer.capabilities.getMaxAnisotropy()),
      isSoftwareGl
    );
    scene.add(suitUpStage.root);
    suitUpStageRef.current = suitUpStage;

    // Speed-streak air-stream particles attached to camera visor for exhilarating flight feel
    const streakCount = 48;
    const streakPosArr = new Float32Array(streakCount * 6);
    for (let i = 0; i < streakCount; i++) {
      const ang = (i / streakCount) * Math.PI * 2 + Math.random() * 0.4;
      const rad = 0.7 + Math.random() * 2.1;
      const z = -Math.random() * 14 - 1.2;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      streakPosArr[i * 6] = px;
      streakPosArr[i * 6 + 1] = py;
      streakPosArr[i * 6 + 2] = z;
      streakPosArr[i * 6 + 3] = px;
      streakPosArr[i * 6 + 4] = py;
      streakPosArr[i * 6 + 5] = z - 1.35;
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPosArr, 3));
    const streakMat = new THREE.LineBasicMaterial({
      color: 0xdaf4ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const speedStreaks = new THREE.LineSegments(streakGeo, streakMat);
    camera.add(speedStreaks);

    // Shared VFX group
    const fxGroup = new THREE.Group();
    scene.add(fxGroup);

    const beamRight = createContinuousBeam(fxGroup, true);
    const beamLeft = createContinuousBeam(fxGroup, false);
    const unibeam = createContinuousBeam(fxGroup, false);

    // Twin rotating helix coil lines spiraling down the MK-VII Helix Unibeam!
    const helixGeoA = new THREE.BufferGeometry();
    const helixGeoB = new THREE.BufferGeometry();
    const helixPts = 42;
    const helixPosA = new Float32Array(helixPts * 3);
    const helixPosB = new Float32Array(helixPts * 3);
    helixGeoA.setAttribute('position', new THREE.BufferAttribute(helixPosA, 3));
    helixGeoB.setAttribute('position', new THREE.BufferAttribute(helixPosB, 3));
    const helixMatA = new THREE.LineBasicMaterial({ color: 0x8ef3ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending });
    const helixMatB = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending });
    const helixLineA = new THREE.Line(helixGeoA, helixMatA);
    const helixLineB = new THREE.Line(helixGeoB, helixMatB);
    helixLineA.visible = false;
    helixLineB.visible = false;
    fxGroup.add(helixLineA, helixLineB);

    const ringGeo = new THREE.RingGeometry(0.22, 0.42, 32);
    const blastSphereGeo = new THREE.SphereGeometry(0.45, 18, 14);
    const sparkGeo = new THREE.BoxGeometry(0.065, 0.065, 0.2);
    const missileGeo = new THREE.CapsuleGeometry(0.075, 0.42, 4, 8);
    // Pre-warm spark & shock-ring additive materials/geometries inside fxGroup so the first beam shot never stalls
    const prewarmSparkMat = new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.01,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const prewarmSpark = new THREE.Mesh(sparkGeo, prewarmSparkMat);
    prewarmSpark.visible = false;
    fxGroup.add(prewarmSpark);
    const prewarmRingMat = new THREE.MeshBasicMaterial({
      color: 0x5eeaff,
      transparent: true,
      opacity: 0.01,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const prewarmRing = new THREE.Mesh(ringGeo, prewarmRingMat);
    prewarmRing.visible = false;
    fxGroup.add(prewarmRing);
    missileGeo.rotateX(Math.PI / 2);
    const pillarCoreGeo = new THREE.CylinderGeometry(0.65, 0.85, 76, 16, 1, true);
    const pillarSheathGeo = new THREE.CylinderGeometry(1.75, 2.4, 76, 18, 1, true);

    const shockRings: ShockRing[] = [];
    const sparks: SparkParticle[] = [];
    const sparkPool: SparkParticle[] = [];
    const MAX_SPARKS = 72;
    const beamTargets: THREE.Object3D[] = [];
    const missiles: HomingMissile[] = [];
    const lightningBolts: LightningBolt[] = [];
    const solarPillars: SolarPillar[] = [];
    const blastSpheres: { mesh: THREE.Mesh; life: number; maxLife: number; targetScale: number }[] = [];

    // Apply initial states
    sceneRefs.updateMood(stateRef.current.mood, stateRef.current.roomLightOn);
    sceneRefs.updateLampStates(
      stateRef.current.deskLampOn,
      stateRef.current.nightLampOn,
      stateRef.current.roomLightOn
    );
    sceneRefs.updatePcState(stateRef.current.pcOn, stateRef.current.wallpaper);
    sceneRefs.lab.setSuitEquipped(stateRef.current.equippedSuitId);
    scene.environmentIntensity = sceneRefs.bedroomEnvIntensity;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestAnimationFrame(() => {
      sceneCompiled = true;
      maybeReady();
    });

    // --- FIRST-PERSON PLAYER & FLIGHT STATE ---
    const EYE_HEIGHT = 1.62;
    const PLAYER_RADIUS = 0.28;
    const playerPos = new THREE.Vector3(-0.35, EYE_HEIGHT, 1.95);
    const playerVel = new THREE.Vector3(0, 0, 0);
    let yaw = 0.22;
    let pitch = -0.05;
    let bankRoll = 0;
    let currentFov = 60;
    let isGrounded = true;
    let isFlying = false;
    let lastSpaceTap = 0;
    let walkPhase = 0;
    let lastFootstepSin = 0;
    let currentZone: PlayerZone = 'bedroom';
    let lastTeleportHandled = 0;
    let lastResetHandled = 0;
    let lastSpecialHandled = 0;
    let lastTechniqueHandled = 0;
    let lastOverdriveHandled = 0;
    let lastFlightHandled = 0;

    // Aiming, Continuous Beam, Techniques, Overdrive & Special Abilities State
    let isFiringBeam = false;
    let aimBlendR = 0;
    let aimBlendL = 0;
    let sparkAccum = 0;
    let unibeamTimer = 0;
    let shieldTimer = 0;
    let cloakTimer = 0;
    let sonicDashTimer = 0;
    let lanceTimer = 0;
    let overdriveTimer = 0;
    let abilityCooldownLeft = 0;
    let techniqueCooldownLeft = 0;
    let overdriveCooldownLeft = 0;
    let activeAbilityLabel: string | null = null;
    let boostNotice: string | null = null;
    let boostNoticeTimer = 0;

    let score = 0;
    let hits = 0;
    let wave = 1;
    let waveClearPending = false;
    let lastTelemetryEmit = 0;

    const getActiveSuit = (): SuitSpec | null => {
      const id = stateRef.current.equippedSuitId;
      return id ? ARMOR_SUITS.find((s) => s.id === id) ?? null : null;
    };

    const showBoostNotice = (msg: string, dur = 1.8) => {
      boostNotice = msg;
      boostNoticeTimer = dur;
    };

    let lastTelemetrySig = '';
    const emitTelemetry = (force = false) => {
      const now = performance.now();
      if (!force && now - lastTelemetryEmit < 120) return;
      const suit = getActiveSuit();
      const dronesAlive = sceneRefs.lab.drones.filter((d) => d.alive).length;
      const robotsAlive = sceneRefs.lab.robots.filter((r) => r.alive).length;
      const cdPct = suit ? Math.max(0, Math.min(1, abilityCooldownLeft / suit.abilityCooldown)) : 0;
      const techCdPct = suit ? Math.max(0, Math.min(1, techniqueCooldownLeft / suit.techniqueCooldown)) : 0;
      const odCdPct = suit ? Math.max(0, Math.min(1, overdriveCooldownLeft / suit.overdriveCooldown)) : 0;
      const speed = Math.hypot(playerVel.x, playerVel.y, playerVel.z);
      const altitude = Math.max(0, +(playerPos.y - EYE_HEIGHT).toFixed(1));
      const speedRounded = +speed.toFixed(1);
      const beamActive = isFiringBeam || unibeamTimer > 0 || lanceTimer > 0;
      const abilityReady = abilityCooldownLeft <= 0.01;
      const techniqueReady = techniqueCooldownLeft <= 0.01;
      const overdriveActive = overdriveTimer > 0;
      const overdriveReady = overdriveCooldownLeft <= 0.01;

      const sig = `${score}|${hits}|${dronesAlive}|${robotsAlive}|${wave}|${isFlying ? 1 : 0}|${altitude}|${speedRounded}|${beamActive ? 1 : 0}|${abilityReady ? 1 : 0}|${Math.round(cdPct * 100)}|${activeAbilityLabel ?? ''}|${techniqueReady ? 1 : 0}|${Math.round(techCdPct * 100)}|${overdriveActive ? 1 : 0}|${overdriveReady ? 1 : 0}|${Math.round(odCdPct * 100)}|${boostNotice ?? ''}`;
      if (!force && sig === lastTelemetrySig) return;
      lastTelemetrySig = sig;
      lastTelemetryEmit = now;

      stateRef.current.onTelemetryChange({
        score,
        hits,
        dronesAlive,
        totalDrones: sceneRefs.lab.drones.length,
        robotsAlive,
        totalRobots: sceneRefs.lab.robots.length,
        wave,
        flying: isFlying,
        altitude,
        speed: speedRounded,
        beamActive,
        abilityReady,
        abilityCooldownPct: cdPct,
        abilityActiveLabel: activeAbilityLabel,
        techniqueReady,
        techniqueCooldownPct: techCdPct,
        overdriveActive,
        overdriveReady,
        overdriveCooldownPct: odCdPct,
        boostNotice,
      });
    };
    emitTelemetry(true);

    const seatCamPos = new THREE.Vector3(-0.2, 1.12, -2.32);
    const seatYaw = 0.0;
    const seatPitch = -0.02;

    camera.position.copy(playerPos);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');

    // --- BASKETBALL STATE ---
    const ballPos = sceneRefs.ballMesh.position;
    const ballVel = new THREE.Vector3(0, 0, 0);
    const ballR = sceneRefs.ballRadius;

    // --- INPUT STATE ---
    const keys: Record<string, boolean> = {};
    let isDragging = false;
    let dragMoved = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let isLocked = false;
    let lastHover: InteractiveAction | null = null;
    let lastRaycastTime = 0;

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    raycaster.far = 8.0;

    const beamRaycaster = new THREE.Raycaster();
    beamRaycaster.far = 200;

    const getFloorHeightAt = (x: number, z: number, curY: number): number => {
      let best = 0;
      for (const p of sceneRefs.lab.platforms) {
        if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
          if (curY - EYE_HEIGHT >= p.topY - 0.9 && p.topY > best) {
            best = p.topY;
          }
        }
      }
      return best;
    };

    const getCeilingHeightAt = (x: number, z: number): number => {
      if (z < ROOM_D / 2) return ROOM_H - 0.55;
      if (z < 17.6) return LAB_H - 0.55;
      const dx = x - DOME_CENTER_X;
      const dz = z - DOME_CENTER_Z;
      const rSq = dx * dx + dz * dz;
      const inside = Math.max(4, DOME_RADIUS * DOME_RADIUS - rSq);
      return Math.max(4.5, Math.sqrt(inside) - 2.6);
    };

    const checkColliderList = (x: number, z: number, y: number, r: number, list: typeof sceneRefs.colliders): boolean => {
      if (y - EYE_HEIGHT > 1.85 && z > 17.6) return false;
      for (const box of list) {
        const cx = Math.max(box.minX, Math.min(x, box.maxX));
        const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
        const dx = x - cx;
        const dz = z - cz;
        if (dx * dx + dz * dz < r * r) return true;
      }
      return false;
    };

    const checkCollision = (x: number, z: number, y: number, r: number): boolean => {
      const doorOpenNow = stateRef.current.doorOpen;
      const blastOpenNow = stateRef.current.trainingDoorOpen;
      const inDoorwayX = x > DOOR_MIN_X + r * 0.05 && x < DOOR_MAX_X - r * 0.05;
      const inBlastX = x > -BLAST_DOOR_HALF_W + r * 0.65 && x < BLAST_DOOR_HALF_W - r * 0.65;

      if (z < ROOM_D / 2) {
        const halfW = ROOM_W / 2 - r - 0.05;
        const minZ = -ROOM_D / 2 + r + 0.05;
        if (x < -halfW || x > halfW || z < minZ) return true;
        if (z > ROOM_D / 2 - r && !(doorOpenNow && inDoorwayX)) return true;
        return checkColliderList(x, z, y, r, sceneRefs.colliders);
      }

      if (z < BLAST_DOOR_Z) {
        if (x < LAB_MIN_X + r + 0.08 || x > LAB_MAX_X - r - 0.08) return true;
        if (z < ROOM_D / 2 + r && !(doorOpenNow && inDoorwayX)) return true;
        if (z > BLAST_DOOR_Z - r - 0.16 && !(blastOpenNow && inBlastX)) return true;
        return checkColliderList(x, z, y, r, sceneRefs.lab.colliders);
      }

      if (z < 17.6) {
        if (Math.abs(x) > BLAST_DOOR_HALF_W - r - 0.05) return true;
        if (z < BLAST_DOOR_Z + r + 0.16 && !(blastOpenNow && inBlastX)) return true;
        return false;
      }

      // Massive 160m Circular Aerospace Testing Dome!
      const dx = x - DOME_CENTER_X;
      const dz = z - DOME_CENTER_Z;
      const dist = Math.hypot(dx, dz);
      if (z < 19.2 && inBlastX) return false;
      if (dist > DOME_RADIUS - 2.6) return true;
      return checkColliderList(x, z, y, r, sceneRefs.lab.colliders);
    };

    const spawnShockRing = (pos: THREE.Vector3, lookDir: THREE.Vector3, colorHex: number, maxLife = 0.5, growSpeed = 20.0) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.position.copy(pos);
      mesh.lookAt(pos.x + lookDir.x, pos.y + lookDir.y, pos.z + lookDir.z);
      fxGroup.add(mesh);
      shockRings.push({ mesh, life: 0, maxLife, growSpeed });
    };

    const spawnSparks = (pos: THREE.Vector3, colorHex: number, count = 4, speed = 8.0) => {
      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX_SPARKS) break;
        let sp = sparkPool.pop();
        if (!sp) {
          const mat = new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xffe49e : colorHex,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const m = new THREE.Mesh(sparkGeo, mat);
          sp = { mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 0.35 };
        } else {
          const mat = sp.mesh.material as THREE.MeshBasicMaterial;
          mat.color.setHex(i % 2 === 0 ? 0xffe49e : colorHex);
          mat.opacity = 1;
          sp.mesh.visible = true;
        }
        sp.mesh.position.copy(pos);
        sp.vel.set(
          (Math.random() - 0.5) * speed * 1.6,
          Math.random() * speed * 0.9 + 1.0,
          (Math.random() - 0.5) * speed * 1.6
        );
        sp.mesh.lookAt(pos.x + sp.vel.x, pos.y + sp.vel.y, pos.z + sp.vel.z);
        sp.life = 0;
        sp.maxLife = 0.28 + Math.random() * 0.34;
        if (!sp.mesh.parent) fxGroup.add(sp.mesh);
        sparks.push(sp);
      }
    };

    const spawnBlastSphere = (pos: THREE.Vector3, colorHex: number, maxLife = 0.48, targetScale = 6.5) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(blastSphereGeo, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(0.35);
      fxGroup.add(mesh);
      blastSpheres.push({ mesh, life: 0, maxLife, targetScale });
    };

    const spawnLightningArc = (from: THREE.Vector3, to: THREE.Vector3, colorHex = 0x4df4ff) => {
      const segs = 12;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = new THREE.Vector3().lerpVectors(from, to, t);
        if (i > 0 && i < segs) {
          p.x += (Math.random() - 0.5) * 1.35;
          p.y += (Math.random() - 0.5) * 1.35;
          p.z += (Math.random() - 0.5) * 1.35;
        }
        pts.push(p);
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      fxGroup.add(line);
      lightningBolts.push({ line, life: 0, maxLife: 0.42 });
    };

    const spawnSolarPillar = (x: number, z: number) => {
      const pg = new THREE.Group();
      pg.position.set(x, 38.0, z);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xfff5cc,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const sheathMat = new THREE.MeshBasicMaterial({
        color: 0xffb833,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const core = new THREE.Mesh(pillarCoreGeo, coreMat);
      const sheath = new THREE.Mesh(pillarSheathGeo, sheathMat);
      pg.add(sheath, core);
      fxGroup.add(pg);
      solarPillars.push({ group: pg, core, sheath, life: 0, maxLife: 1.25 });
      spawnShockRing(new THREE.Vector3(x, 0.35, z), new THREE.Vector3(0, 1, 0), 0xffcc4a, 0.85, 36.0);
      spawnSparks(new THREE.Vector3(x, 2.2, z), 0xffb833, 22, 16.0);
    };

    const checkWaveClear = () => {
      if (
        !waveClearPending &&
        sceneRefs.lab.drones.every((d) => !d.alive) &&
        sceneRefs.lab.robots.every((r) => !r.alive)
      ) {
        waveClearPending = true;
        showBoostNotice(`WAVE ${wave} CLEARED! NEXT WAVE INBOUND`, 2.2);
        window.setTimeout(() => {
          if (disposed) return;
          wave += 1;
          sceneRefs.lab.resetDrones();
          waveClearPending = false;
          soundEngine.playNotify();
          emitTelemetry(true);
        }, 2200);
      }
    };

    const damageDrone = (dr: (typeof sceneRefs.lab.drones)[number], amount: number, colorHex: number, pushVec?: THREE.Vector3) => {
      if (!dr.alive) return;
      dr.hp = Math.max(0, dr.hp - amount);
      dr.flashTimer = 0.09;
      if (pushVec) {
        dr.recoilOffset.addScaledVector(pushVec, 0.32);
        dr.recoilOffset.clampLength(0, 1.8);
      }
      const frac = Math.max(0.01, dr.hp / dr.maxHp);
      dr.hpBarFill.scale.x = frac;
      dr.hpBarFill.position.x = -(1 - frac) * 0.79;

      if (dr.hp <= 0) {
        dr.alive = false;
        dr.group.visible = false;
        score += 150;
        hits += 1;
        soundEngine.playDroneExplode();
        spawnShockRing(dr.group.position, new THREE.Vector3(0, 1, 0), 0xffa43d, 0.52, 20.0);
        spawnShockRing(dr.group.position, _forward.clone().negate(), colorHex, 0.42, 16.0);
        spawnBlastSphere(dr.group.position, colorHex, 0.36, 4.2);
        spawnSparks(dr.group.position, colorHex, 24, 13.5);
        emitTelemetry(true);
        checkWaveClear();
      }
    };

    const damageRobot = (rb: (typeof sceneRefs.lab.robots)[number], amount: number, colorHex: number, pushVec?: THREE.Vector3) => {
      if (!rb.alive) return;
      rb.hp = Math.max(0, rb.hp - amount);
      rb.flashTimer = 0.1;
      if (pushVec) {
        rb.recoilOffset.x += pushVec.x * 0.25;
        rb.recoilOffset.z += pushVec.z * 0.25;
        rb.recoilOffset.clampLength(0, 1.25);
      }
      const frac = Math.max(0.01, rb.hp / rb.maxHp);
      rb.hpBarFill.scale.x = frac;
      rb.hpBarFill.position.x = -(1 - frac) * 1.06;
      const fillMat = rb.hpBarFill.material as THREE.MeshBasicMaterial;
      fillMat.color.setHex(frac > 0.55 ? 0x3cff6a : frac > 0.25 ? 0xffcc33 : 0xff3838);

      if (rb.hp <= 0) {
        rb.alive = false;
        rb.group.visible = false;
        score += 350;
        hits += 1;
        soundEngine.playDroneExplode();
        const blastPos = rb.group.position.clone().add(new THREE.Vector3(0, 2.6, 0));
        spawnShockRing(blastPos, new THREE.Vector3(0, 1, 0), 0xff7828, 0.72, 32.0);
        spawnShockRing(blastPos, _forward.clone().negate(), colorHex, 0.62, 26.0);
        spawnBlastSphere(blastPos, 0xff9238, 0.52, 7.2);
        spawnSparks(blastPos, 0xffa43d, 38, 17.5);
        showBoostNotice('MECH DESTROYED +350 PTS', 1.5);
        emitTelemetry(true);
        checkWaveClear();
      }
    };

    const triggerSpecialAbility = () => {
      const suit = getActiveSuit();
      if (!suit || abilityCooldownLeft > 0.05) return;
      abilityCooldownLeft = suit.abilityCooldown;
      activeAbilityLabel = suit.abilityName;
      showBoostNotice(suit.abilityName.toUpperCase(), 1.6);
      soundEngine.unlock();
      soundEngine.playSpecialAbility(suit.abilityId);

      camera.getWorldDirection(_forward);
      _right.crossVectors(_forward, _up).normalize();
      const origin = camera.position.clone().addScaledVector(_forward, 1.0);

      if (suit.abilityId === 'unibeam') {
        // MK-VII: Helix Unibeam Cannon (twin spiral glowing coils around giant chest beam + chest flare!)
        unibeamTimer = 2.0;
        spawnBlastSphere(origin, suit.reactor, 0.45, 3.8);
        spawnShockRing(origin, _forward, suit.reactor, 0.5, 22.0);
      } else if (suit.abilityId === 'shockwave') {
        // MK-II: Mach-3 Sonic Dash forward with trailing vapor cones + sonic blast sphere!
        sonicDashTimer = 0.56;
        if (!isFlying) isFlying = true;
        playerVel.copy(_forward).multiplyScalar(46.0);
        playerVel.y = Math.max(playerVel.y, 2.0);
        spawnBlastSphere(origin, 0xd8f6ff, 0.44, 5.5);
        [0.4, 2.0, 3.6, 5.2].forEach((d) => {
          spawnShockRing(camera.position.clone().addScaledVector(_forward, d), _forward, 0xd8f6ff, 0.58, 36.0);
        });
        sceneRefs.lab.drones.forEach((dr) => {
          if (!dr.alive) return;
          if (dr.group.position.distanceTo(camera.position) < 28) {
            _pushDir.copy(dr.group.position).sub(camera.position).normalize();
            damageDrone(dr, 140, suit.reactor, _pushDir.multiplyScalar(5));
          }
        });
        sceneRefs.lab.robots.forEach((rb) => {
          if (!rb.alive) return;
          const rPos = rb.group.position.clone().add(new THREE.Vector3(0, 2.4, 0));
          if (rPos.distanceTo(camera.position) < 28) {
            _pushDir.copy(rPos).sub(camera.position).normalize();
            damageRobot(rb, 140, suit.reactor, _pushDir.multiplyScalar(4));
          }
        });
      } else if (suit.abilityId === 'emp') {
        // MK-XV: Active Optical Ghost Cloak + Chain Lightning EMP arcs jumping across ALL enemies!
        cloakTimer = 5.0;
        fpHands.setStealthCloak(true);
        const chainTargets: { pos: THREE.Vector3; kind: 'drone' | 'robot'; idx: number; dist: number }[] = [];
        sceneRefs.lab.drones.forEach((d, idx) => {
          if (d.alive) chainTargets.push({ pos: d.group.position.clone(), kind: 'drone', idx, dist: d.group.position.distanceTo(camera.position) });
        });
        sceneRefs.lab.robots.forEach((r, idx) => {
          if (r.alive) {
            const p = r.group.position.clone().add(new THREE.Vector3(0, 2.8, 0));
            chainTargets.push({ pos: p, kind: 'robot', idx, dist: p.distanceTo(camera.position) });
          }
        });
        chainTargets.sort((a, b) => a.dist - b.dist);
        let prev = origin.clone();
        chainTargets.slice(0, 10).forEach((t) => {
          spawnLightningArc(prev, t.pos, 0x45f2ff);
          spawnLightningArc(prev, t.pos, 0xffffff);
          spawnBlastSphere(t.pos, 0x3ef2ff, 0.34, 3.4);
          prev = t.pos;
          if (t.kind === 'drone') {
            const dr = sceneRefs.lab.drones[t.idx];
            dr.stunTimer = 5.5;
            damageDrone(dr, 95, 0x3ef2ff);
          } else {
            const rb = sceneRefs.lab.robots[t.idx];
            rb.stunTimer = 5.5;
            damageRobot(rb, 95, 0x3ef2ff);
          }
        });
        spawnShockRing(camera.position, new THREE.Vector3(0, 1, 0), 0x3ef2ff, 0.85, 62.0);
      } else if (suit.abilityId === 'shield') {
        // MK-XXXIII: Aegis Hard-Light Hex Barrier + Twin Converging Dual-Palm Beams
        shieldTimer = 5.5;
        fpHands.aegisShield.visible = true;
        spawnShockRing(origin, _forward, suit.reactor, 0.55, 22.0);
      } else if (suit.abilityId === 'solar') {
        // MK-XXI: Orbital Solar Strike Pillars — 4 sky-to-ground thermal beams dropping from y=45m!
        const candidates: { x: number; z: number; kind: 'drone' | 'robot'; idx: number; dist: number }[] = [];
        sceneRefs.lab.robots.forEach((rb, idx) => {
          if (rb.alive) candidates.push({ x: rb.group.position.x, z: rb.group.position.z, kind: 'robot', idx, dist: rb.group.position.distanceTo(camera.position) });
        });
        sceneRefs.lab.drones.forEach((dr, idx) => {
          if (dr.alive) candidates.push({ x: dr.group.position.x, z: dr.group.position.z, kind: 'drone', idx, dist: dr.group.position.distanceTo(camera.position) });
        });
        candidates.sort((a, b) => a.dist - b.dist);
        const strikeCount = Math.min(4, candidates.length);
        if (strikeCount === 0) {
          // Demo strike dead ahead even if dome is cleared
          const px = camera.position.x + _forward.x * 16;
          const pz = camera.position.z + _forward.z * 16;
          spawnSolarPillar(px, pz);
        } else {
          for (let i = 0; i < strikeCount; i++) {
            const c = candidates[i];
            spawnSolarPillar(c.x, c.z);
            spawnBlastSphere(new THREE.Vector3(c.x, 1.6, c.z), 0xffcf58, 0.58, 8.2);
            spawnSparks(new THREE.Vector3(c.x, 1.6, c.z), 0xffb833, 22, 16.0);
            if (c.kind === 'robot') damageRobot(sceneRefs.lab.robots[c.idx], 220, 0xffcf5e);
            else damageDrone(sceneRefs.lab.drones[c.idx], 220, 0xffcf5e);
          }
        }
      } else if (suit.abilityId === 'barrage') {
        // MK-XLII: Smart Homing Swarm — 8 micro-missiles targeting BOTH robots & drones!
        const targets: { kind: 'drone' | 'robot'; idx: number }[] = [];
        sceneRefs.lab.robots.forEach((r, i) => {
          if (r.alive) targets.push({ kind: 'robot', idx: i });
        });
        sceneRefs.lab.drones.forEach((d, i) => {
          if (d.alive) targets.push({ kind: 'drone', idx: i });
        });
        for (let m = 0; m < 12; m++) {
          const mat = new THREE.MeshBasicMaterial({ color: suit.reactor });
          const mesh = new THREE.Mesh(missileGeo, mat);
          const ang = (m / 12) * Math.PI * 2;
          const sideOff = Math.cos(ang) * 0.55;
          mesh.position
            .copy(camera.position)
            .addScaledVector(_right, sideOff)
            .add(new THREE.Vector3(0, 0.22 + Math.sin(ang) * 0.25, 0))
            .addScaledVector(_forward, 0.65);
          const vel = _forward
            .clone()
            .multiplyScalar(12)
            .add(new THREE.Vector3(Math.cos(ang) * 8.5, 5.5 + Math.sin(ang) * 3.5, 0));
          const chosen = targets.length > 0 ? targets[m % targets.length] : null;
          fxGroup.add(mesh);
          missiles.push({
            mesh,
            vel,
            targetKind: chosen ? chosen.kind : 'none',
            targetIdx: chosen ? chosen.idx : -1,
            life: 0,
            trailAccum: 0,
            color: suit.reactor,
          });
        }
      }

      window.setTimeout(() => {
        if (!disposed && activeAbilityLabel === suit.abilityName) {
          activeAbilityLabel = null;
          emitTelemetry(true);
        }
      }, suit.abilityId === 'shield' ? 5500 : suit.abilityId === 'emp' ? 5000 : suit.abilityId === 'unibeam' ? 2000 : 1400);
      emitTelemetry(true);
    };

    const triggerTechnique = () => {
      const suit = getActiveSuit();
      if (!suit || techniqueCooldownLeft > 0.05) return;
      techniqueCooldownLeft = suit.techniqueCooldown;
      showBoostNotice(suit.techniqueName.toUpperCase(), 1.35);
      soundEngine.unlock();
      soundEngine.playTechnique(suit.techniqueId);

      camera.getWorldDirection(_forward);
      _right.crossVectors(_forward, _up).normalize();
      const origin = camera.position.clone().addScaledVector(_forward, 1.0);

      if (suit.techniqueId === 'micro-volley') {
        const targets: { kind: 'drone' | 'robot'; idx: number }[] = [];
        sceneRefs.lab.robots.forEach((r, i) => {
          if (r.alive) targets.push({ kind: 'robot', idx: i });
        });
        sceneRefs.lab.drones.forEach((d, i) => {
          if (d.alive) targets.push({ kind: 'drone', idx: i });
        });
        for (let m = 0; m < 6; m++) {
          const mat = new THREE.MeshBasicMaterial({ color: suit.reactor });
          const mesh = new THREE.Mesh(missileGeo, mat);
          const sideOff = (m % 2 === 0 ? -1 : 1) * (0.42 + Math.floor(m / 2) * 0.16);
          mesh.position.copy(camera.position).addScaledVector(_right, sideOff).add(new THREE.Vector3(0, 0.36, 0));
          const vel = _forward.clone().multiplyScalar(23).add(new THREE.Vector3(sideOff * 4.2, 3.2, 0));
          const chosen = targets.length > 0 ? targets[m % targets.length] : null;
          fxGroup.add(mesh);
          missiles.push({
            mesh,
            vel,
            targetKind: chosen ? chosen.kind : 'none',
            targetIdx: chosen ? chosen.idx : -1,
            life: 0,
            trailAccum: 0,
            color: suit.reactor,
          });
        }
      } else if (suit.techniqueId === 'airbrake-slam') {
        playerVel.set(0, 0, 0);
        spawnBlastSphere(camera.position, suit.reactor, 0.52, 9.5);
        spawnShockRing(camera.position, new THREE.Vector3(0, 1, 0), suit.reactor, 0.65, 58.0);
        spawnShockRing(camera.position, _forward, 0xffffff, 0.45, 38.0);
        spawnSparks(origin, suit.reactor, 32, 18.0);
        sceneRefs.lab.drones.forEach((dr) => {
          if (!dr.alive) return;
          if (dr.group.position.distanceTo(camera.position) < 38) {
            _pushDir.copy(dr.group.position).sub(camera.position).normalize();
            damageDrone(dr, 120, suit.reactor, _pushDir.multiplyScalar(5));
          }
        });
        sceneRefs.lab.robots.forEach((rb) => {
          if (!rb.alive) return;
          const rp = rb.group.position.clone().add(new THREE.Vector3(0, 2.5, 0));
          if (rp.distanceTo(camera.position) < 38) {
            _pushDir.copy(rp).sub(camera.position).normalize();
            damageRobot(rb, 130, suit.reactor, _pushDir.multiplyScalar(4));
          }
        });
      } else if (suit.techniqueId === 'phase-blink') {
        spawnShockRing(camera.position.clone(), _forward, 0x3ef2ff, 0.48, 22.0);
        spawnLightningArc(camera.position.clone(), camera.position.clone().addScaledVector(_forward, 6), 0x3ef2ff);
        const targetPos = playerPos.clone().addScaledVector(_forward, 24.0);
        if (targetPos.z >= 19.0) {
          const dx = targetPos.x - DOME_CENTER_X;
          const dz = targetPos.z - DOME_CENTER_Z;
          const dist = Math.hypot(dx, dz);
          if (dist > DOME_RADIUS - 4.0) {
            const k = (DOME_RADIUS - 4.0) / dist;
            targetPos.x = DOME_CENTER_X + dx * k;
            targetPos.z = DOME_CENTER_Z + dz * k;
          }
          targetPos.y = Math.max(EYE_HEIGHT, Math.min(getCeilingHeightAt(targetPos.x, targetPos.z), targetPos.y));
          playerPos.copy(targetPos);
        }
        spawnShockRing(playerPos.clone(), _forward, 0xffffff, 0.5, 24.0);
      } else if (suit.techniqueId === 'repulsor-wave') {
        [1.5, 3.8, 6.2].forEach((d) => {
          spawnShockRing(camera.position.clone().addScaledVector(_forward, d), _forward, 0x82d4ff, 0.58, 32.0);
        });
        sceneRefs.lab.drones.forEach((dr) => {
          if (!dr.alive) return;
          _toTarget.copy(dr.group.position).sub(camera.position);
          const dist = _toTarget.length();
          if (dist < 48 && _toTarget.normalize().dot(_forward) > 0.58) {
            damageDrone(dr, 105, 0x82d4ff, _forward.clone().multiplyScalar(6));
          }
        });
        sceneRefs.lab.robots.forEach((rb) => {
          if (!rb.alive) return;
          const rp = rb.group.position.clone().add(new THREE.Vector3(0, 2.5, 0));
          _toTarget.copy(rp).sub(camera.position);
          const dist = _toTarget.length();
          if (dist < 48 && _toTarget.normalize().dot(_forward) > 0.58) {
            damageRobot(rb, 130, 0x82d4ff, _forward.clone().multiplyScalar(5));
          }
        });
      } else if (suit.techniqueId === 'thermal-flare') {
        spawnBlastSphere(origin.clone().addScaledVector(_forward, 2.5), 0xffb833, 0.58, 11.0);
        spawnShockRing(origin, new THREE.Vector3(0, 1, 0), 0xffcb45, 0.68, 62.0);
        spawnSparks(origin.clone().addScaledVector(_forward, 3.5), 0xff9e2c, 42, 20.0);
        sceneRefs.lab.drones.forEach((dr) => {
          if (!dr.alive) return;
          if (dr.group.position.distanceTo(camera.position) < 38) {
            damageDrone(dr, 145, 0xffd058);
          }
        });
        sceneRefs.lab.robots.forEach((rb) => {
          if (!rb.alive) return;
          if (rb.group.position.distanceTo(camera.position) < 38) {
            damageRobot(rb, 155, 0xffd058);
          }
        });
      } else if (suit.techniqueId === 'overcharge-lance') {
        lanceTimer = 1.8;
        spawnBlastSphere(origin, suit.reactor, 0.35, 3.6);
        spawnShockRing(origin, _forward, suit.reactor, 0.48, 28.0);
      }
      emitTelemetry(true);
    };

    const triggerOverdrive = () => {
      const suit = getActiveSuit();
      if (!suit || overdriveCooldownLeft > 0.05) return;
      overdriveCooldownLeft = suit.overdriveCooldown;
      overdriveTimer = 6.0;
      abilityCooldownLeft = Math.max(0, abilityCooldownLeft - 3.0);
      techniqueCooldownLeft = 0;
      showBoostNotice(`${suit.overdriveName.toUpperCase()} — OVERDRIVE`, 2.0);
      soundEngine.unlock();
      soundEngine.playOverdrive();
      spawnShockRing(camera.position.clone(), new THREE.Vector3(0, 1, 0), suit.reactor, 0.72, 46.0);
      emitTelemetry(true);
    };

    const toggleFlight = () => {
      if (!getActiveSuit()) return;
      isFlying = !isFlying;
      if (isFlying && playerPos.y <= EYE_HEIGHT + 0.1) {
        playerVel.y = 6.5;
        isGrounded = false;
      }
      soundEngine.unlock();
      soundEngine.playSwitchClick();
      emitTelemetry(true);
    };

    const performRaycast = (clientX?: number, clientY?: number): HoverTarget | null => {
      if (stateRef.current.isSeated) return null;
      if (isLocked || clientX === undefined || clientY === undefined) {
        _ndc.set(0, 0);
      } else {
        const rect = renderer.domElement.getBoundingClientRect();
        _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      }
      raycaster.setFromCamera(_ndc, camera);
      const hitsList = raycaster.intersectObjects(sceneRefs.interactables, false);
      const inBedroom = playerPos.z < ROOM_D / 2;
      for (let i = 0; i < hitsList.length; i++) {
        const obj = hitsList[i].object;
        const action = obj.userData.action as InteractiveAction | undefined;
        const label = obj.userData.label as string | undefined;
        if (!action || !label) continue;
        // Prevent clicking through the bedroom wall or closed door onto lab suits / training gate
        if (inBedroom && (action.startsWith('suit:') || action === 'training-door')) continue;
        return { action, label };
      }
      return null;
    };

    const triggerTarget = (target: HoverTarget | null) => {
      if (!target) return;
      soundEngine.unlock();
      if (target.action === 'ball') {
        camera.getWorldDirection(_forward);
        ballVel.x += _forward.x * 3.8;
        ballVel.y += 2.35;
        ballVel.z += _forward.z * 3.8;
        soundEngine.playBounce(0.8);
      } else {
        stateRef.current.onAction(target.action);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.isSeated || stateRef.current.paused) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keys[e.code] = true;

      if (e.code === 'Space' && !e.repeat) {
        const now = performance.now();
        if (getActiveSuit() && now - lastSpaceTap < 310) {
          toggleFlight();
        } else if (isGrounded && !isFlying) {
          playerVel.y = 3.6;
          isGrounded = false;
          soundEngine.unlock();
        }
        lastSpaceTap = now;
      }
      if (e.code === 'KeyF' && !e.repeat) {
        toggleFlight();
      }
      if (e.code === 'KeyQ' && !e.repeat) {
        triggerSpecialAbility();
      }
      if (e.code === 'KeyX' && !e.repeat) {
        triggerTechnique();
      }
      if (e.code === 'KeyV' && !e.repeat) {
        triggerOverdrive();
      }
      if (e.code === 'KeyE' && !e.repeat) {
        const t = performRaycast();
        if (t) triggerTarget(t);
        else {
          const distDesk = Math.hypot(playerPos.x + 0.1, playerPos.z + 2.45);
          const distDoor = Math.hypot(playerPos.x + 1.75, playerPos.z - ROOM_D / 2);
          const distBlast = Math.hypot(playerPos.x, playerPos.z - BLAST_DOOR_Z);
          if (distBlast < 4.4) stateRef.current.onAction('training-door');
          else if (distDoor < 1.9) stateRef.current.onAction('door-toggle');
          else if (distDesk < 1.8) stateRef.current.onAction('pc-sit');
        }
      }
      if (e.code === 'KeyR') {
        sceneRefs.lab.resetDrones();
        waveClearPending = false;
        soundEngine.playNotify();
        emitTelemetry(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onContextMenu = (e: MouseEvent) => {
      if (getActiveSuit() && !stateRef.current.isSeated) {
        e.preventDefault();
        triggerSpecialAbility();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.isSeated || stateRef.current.paused) return;
      soundEngine.unlock();
      if (e.button === 0) {
        isDragging = true;
        dragMoved = false;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        if (getActiveSuit()) {
          const hover = performRaycast(isLocked ? undefined : e.clientX, isLocked ? undefined : e.clientY);
          if (!hover) {
            isFiringBeam = true;
            emitTelemetry(true);
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.isSeated || stateRef.current.paused) return;
      if (isLocked) {
        yaw -= e.movementX * 0.0022;
        pitch -= e.movementY * 0.0022;
        pitch = THREE.MathUtils.clamp(pitch, -1.25, 1.25);
      } else if (isDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
        yaw -= dx * 0.0042;
        pitch -= dy * 0.0038;
        pitch = THREE.MathUtils.clamp(pitch, -1.25, 1.25);
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      }

      const now = performance.now();
      if (now - lastRaycastTime > 65) {
        lastRaycastTime = now;
        const target = performRaycast(isLocked ? undefined : e.clientX, isLocked ? undefined : e.clientY);
        const nextAction = target?.action ?? null;
        if (nextAction !== lastHover) {
          lastHover = nextAction;
          renderer.domElement.style.cursor = target ? 'pointer' : getActiveSuit() ? 'crosshair' : 'grab';
          stateRef.current.onHoverChange(target);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (stateRef.current.isSeated || stateRef.current.paused) return;
      if (e.button === 0) {
        const wasClick = isDragging && !dragMoved;
        isDragging = false;
        isFiringBeam = false;
        if (wasClick) {
          const target = performRaycast(isLocked ? undefined : e.clientX, isLocked ? undefined : e.clientY);
          if (target) {
            triggerTarget(target);
          } else if (!isLocked && renderer.domElement.requestPointerLock) {
            try {
              const result = renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
              if (result && typeof result.catch === 'function') result.catch(() => {});
            } catch {
              // drag-to-look handles it smoothly
            }
          }
        }
      }
    };

    const onPointerLock = () => {
      isLocked = document.pointerLockElement === renderer.domElement;
      stateRef.current.onPointerLockChange(isLocked);
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      lastTime = performance.now();
      try {
        renderer.compile(scene, camera);
      } catch {
        // ignore transient compile error on restore
      }
    };

    const onBlur = () => {
      for (const k in keys) keys[k] = false;
      isDragging = false;
      isFiringBeam = false;
      soundEngine.setBeamSound(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerlockchange', onPointerLock);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let disposed = false;
    let avgFrameMs = 16.6;
    let perfSampleCount = 0;
    let lastClockUpdate = 0;
    let lastCalloutEmit = 0;
    let lastCalloutSig = '';
    let hadCallouts = false;
    let lastShowDome: boolean | null = null;
    let lastShowVillage: boolean | null = null;
    let lastBlastLedOpen: boolean | null = null;
    const _calloutTmp = new THREE.Vector3();
    const CALLOUT_ANCHORS: {
      id: string;
      action: InteractiveAction;
      title: string;
      hint: string;
      pos: THREE.Vector3;
      maxDist: number;
      zone?: 'bedroom' | 'lab';
    }[] = [
      {
        id: 'pc',
        action: 'pc-sit',
        title: 'Computer',
        hint: 'Open portfolio desktop',
        pos: new THREE.Vector3(-0.2, 1.1, -3.15),
        maxDist: 7.2,
        zone: 'bedroom',
      },
      {
        id: 'music',
        action: 'vinyl',
        title: 'Audio',
        hint: 'Play music or pick a song',
        pos: new THREE.Vector3(-3.68, 1.04, 2.49),
        maxDist: 7.2,
        zone: 'bedroom',
      },
      {
        id: 'door',
        action: 'door-toggle',
        title: 'Door',
        hint: 'Open armor lab',
        pos: new THREE.Vector3(-1.75, 1.25, 3.56),
        maxDist: 7.2,
        zone: 'bedroom',
      },
      {
        id: 'curtain',
        action: 'curtain-toggle',
        title: 'Curtains',
        hint: 'Open or close curtains',
        pos: new THREE.Vector3(-4.04, 1.55, -2.17),
        maxDist: 7.2,
        zone: 'bedroom',
      },
      {
        id: 'desk-lamp',
        action: 'desk-lamp',
        title: 'Desk Lamp',
        hint: 'Toggle light',
        pos: new THREE.Vector3(-0.88, 1.12, -2.88),
        maxDist: 4.8,
        zone: 'bedroom',
      },
      {
        id: 'night-lamp',
        action: 'night-lamp',
        title: 'Bedside Lamp',
        hint: 'Toggle light',
        pos: new THREE.Vector3(3.8, 0.88, -0.08),
        maxDist: 6.2,
        zone: 'bedroom',
      },
      {
        id: 'ceiling-light',
        action: 'ceiling-light',
        title: 'Light Switch',
        hint: 'Toggle room light',
        pos: new THREE.Vector3(-1.02, 1.28, ROOM_D / 2 - 0.04),
        maxDist: 4.6,
        zone: 'bedroom',
      },
      {
        id: 'training-door',
        action: 'training-door',
        title: 'Training Gate',
        hint: 'Open training dome',
        pos: new THREE.Vector3(0, 2.05, BLAST_DOOR_Z),
        maxDist: 10.5,
        zone: 'lab',
      },
      ...sceneRefs.lab.suitBays.map((bay) => {
        const bayPos = new THREE.Vector3();
        bay.suitGroup.getWorldPosition(bayPos);
        bayPos.y = 1.55;
        return {
          id: `suit-${bay.spec.id}`,
          action: `suit:${bay.spec.id}` as InteractiveAction,
          title: bay.spec.mark,
          hint: `Equip ${bay.spec.name}`,
          pos: bayPos,
          maxDist: 5.5,
          zone: 'lab' as const,
        };
      }),
    ];
    const tzOffsetMs = new Date().getTimezoneOffset() * 60000;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      if (document.hidden) {
        lastTime = performance.now();
        frameId = requestAnimationFrame(tick);
        return;
      }
      const now = performance.now();
      const rawDtMs = now - lastTime;
      const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
      lastTime = now;
      elapsed += dt;

      if (!isSoftwareGl && rawDtMs < 200) {
        avgFrameMs = avgFrameMs * 0.92 + rawDtMs * 0.08;
        perfSampleCount++;
        if (perfSampleCount >= 60) {
          perfSampleCount = 0;
          if (avgFrameMs > 30 && currentPixelRatio > 1.0) {
            currentPixelRatio = Math.max(1.0, +(currentPixelRatio - 0.15).toFixed(2));
            renderer.setPixelRatio(currentPixelRatio);
          }
        }
      }

      const s = stateRef.current;
      // While the user is seated inside the fullscreen Virtual Desktop / web browser,
      // skip expensive 3D WebGL scene rendering so CPU/GPU stay 100% responsive for browsing.
      if (s.isSeated) {
        soundEngine.setBeamSound(false);
        soundEngine.setThrusterSound(false);
        if (hadCallouts && s.onCalloutsChange) {
          hadCallouts = false;
          lastCalloutSig = '';
          s.onCalloutsChange([]);
        }
        frameId = window.setTimeout(() => {
          if (!disposed) tick();
        }, 120);
        return;
      }
      if (s.paused || contextLost) {
        soundEngine.setBeamSound(false);
        soundEngine.setThrusterSound(false);
        if (!contextLost) renderFrame();
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
        return;
      }
      const activeSuit = getActiveSuit();

      if (suitUpStage.isActive()) {
        fpHands.root.visible = false;
        suitUpStage.update(dt, camera);
        renderFrame();
        frameId = requestAnimationFrame(tick);
        return;
      }

      if (!activeSuit && isFlying) {
        isFlying = false;
        isFiringBeam = false;
        unibeamTimer = 0;
        shieldTimer = 0;
        cloakTimer = 0;
        fpHands.setStealthCloak(false);
        fpHands.aegisShield.visible = false;
      }

      // Sync external signals
      if (teleportRef.current && teleportRef.current.seq > lastTeleportHandled) {
        lastTeleportHandled = teleportRef.current.seq;
        const tz = teleportRef.current.zone;
        playerVel.set(0, 0, 0);
        if (tz === 'bedroom') {
          isFlying = false;
          playerPos.set(-0.35, EYE_HEIGHT, 1.95);
          yaw = 0.22;
          pitch = -0.04;
        } else if (tz === 'lab') {
          isFlying = false;
          playerPos.set(-1.5, EYE_HEIGHT, 5.2);
          yaw = Math.PI - 0.1;
          pitch = -0.02;
        } else {
          playerPos.set(0, EYE_HEIGHT + (isFlying ? 2.5 : 0), 21.0);
          yaw = Math.PI;
          pitch = 0.08;
        }
      }
      if (resetSeqRef.current > lastResetHandled) {
        lastResetHandled = resetSeqRef.current;
        sceneRefs.lab.resetDrones();
        waveClearPending = false;
        emitTelemetry(true);
      }
      if (specialSeqRef.current > lastSpecialHandled) {
        lastSpecialHandled = specialSeqRef.current;
        triggerSpecialAbility();
      }
      if (techniqueSeqRef.current > lastTechniqueHandled) {
        lastTechniqueHandled = techniqueSeqRef.current;
        triggerTechnique();
      }
      if (overdriveSeqRef.current > lastOverdriveHandled) {
        lastOverdriveHandled = overdriveSeqRef.current;
        triggerOverdrive();
      }
      if (flightSeqRef.current > lastFlightHandled) {
        lastFlightHandled = flightSeqRef.current;
        toggleFlight();
      }

      // Timers & cooldowns
      const cdRate = overdriveTimer > 0 ? 1.55 : 1.0;
      if (abilityCooldownLeft > 0) abilityCooldownLeft = Math.max(0, abilityCooldownLeft - dt * cdRate);
      if (techniqueCooldownLeft > 0) techniqueCooldownLeft = Math.max(0, techniqueCooldownLeft - dt * cdRate);
      if (overdriveCooldownLeft > 0) overdriveCooldownLeft = Math.max(0, overdriveCooldownLeft - dt);
      if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - dt);
      if (lanceTimer > 0) lanceTimer = Math.max(0, lanceTimer - dt);
      if (unibeamTimer > 0) unibeamTimer = Math.max(0, unibeamTimer - dt);
      if (sonicDashTimer > 0) sonicDashTimer = Math.max(0, sonicDashTimer - dt);
      if (shieldTimer > 0) {
        shieldTimer = Math.max(0, shieldTimer - dt);
        fpHands.aegisShield.visible = shieldTimer > 0 && !s.isSeated && !!activeSuit;
        if (shieldTimer <= 0) fpHands.aegisShield.visible = false;
      }
      if (cloakTimer > 0) {
        cloakTimer = Math.max(0, cloakTimer - dt);
        if (cloakTimer <= 0) fpHands.setStealthCloak(false);
      }
      if (boostNoticeTimer > 0) {
        boostNoticeTimer = Math.max(0, boostNoticeTimer - dt);
        if (boostNoticeTimer <= 0) {
          boostNotice = null;
          emitTelemetry(true);
        }
      }

      // Doors animation
      sceneRefs.doorPivot.rotation.y = THREE.MathUtils.damp(sceneRefs.doorPivot.rotation.y, s.doorOpen ? -1.62 : 0.0, 6.5, dt);
      sceneRefs.lab.blastDoorLeft.position.x = THREE.MathUtils.damp(
        sceneRefs.lab.blastDoorLeft.position.x,
        s.trainingDoorOpen ? -3.45 : 0.0,
        4.2,
        dt
      );
      sceneRefs.lab.blastDoorRight.position.x = THREE.MathUtils.damp(
        sceneRefs.lab.blastDoorRight.position.x,
        s.trainingDoorOpen ? 3.45 : 0.0,
        4.2,
        dt
      );
      if (lastBlastLedOpen !== s.trainingDoorOpen) {
        lastBlastLedOpen = s.trainingDoorOpen;
        sceneRefs.lab.blastDoorLedMat.color.setHex(s.trainingDoorOpen ? 0x5eeaff : 0xffaa44);
        sceneRefs.lab.blastDoorLedMat.emissive.setHex(s.trainingDoorOpen ? 0x3ed7ff : 0xff8c24);
      }

      // 1. Movement & Upgraded 3D Flight Physics (Dynamic FOV + Inertia + Dive/Climb Pitch!)
      let horizSpeed = 0;
      let totalSpeed = 0;
      let targetRoll = 0;
      if (!s.isSeated) {
        const inputFwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const inputStrafe = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        const boost = keys['ShiftLeft'] || keys['ShiftRight'];
        const cloakMult = cloakTimer > 0 ? 1.35 : 1.0;

        _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        _right.crossVectors(_forward, _up).normalize();
        _move.set(0, 0, 0);
        if (inputFwd !== 0 || inputStrafe !== 0) {
          _move.addScaledVector(_forward, inputFwd).addScaledVector(_right, inputStrafe).normalize();
        }

        const odSpeedMult = overdriveTimer > 0 ? 1.45 : 1.0;
        const baseSpeed = isFlying
          ? (activeSuit?.flightSpeed ?? 14.0) * (boost ? 1.75 : 1.0) * cloakMult * odSpeedMult
          : (activeSuit ? 4.2 : 2.75) * (boost ? 1.65 : 1.0) * cloakMult * odSpeedMult;

        if (sonicDashTimer <= 0) {
          playerVel.x = THREE.MathUtils.damp(playerVel.x, _move.x * baseSpeed, isFlying ? 3.8 : 11, dt);
          playerVel.z = THREE.MathUtils.damp(playerVel.z, _move.z * baseSpeed, isFlying ? 3.8 : 11, dt);
        } else {
          // Slight drag during Mach-3 Sonic Dash
          playerVel.x *= Math.exp(-1.5 * dt);
          playerVel.z *= Math.exp(-1.5 * dt);
        }

        if (isFlying) {
          const climb = (keys['Space'] ? 1 : 0) - (keys['KeyC'] || keys['ControlLeft'] ? 1 : 0);
          const pitchLift = inputFwd > 0 ? Math.sin(pitch) * baseSpeed * 0.72 : 0;
          const targetVy = climb * (boost ? 12.5 : 8.2) + pitchLift + Math.sin(elapsed * 2.4) * 0.14;
          if (sonicDashTimer <= 0) {
            playerVel.y = THREE.MathUtils.damp(playerVel.y, targetVy, 5.0, dt);
          }
          targetRoll = -inputStrafe * (boost ? 0.1 : 0.062);
          soundEngine.setThrusterSound(true, !!boost || sonicDashTimer > 0);
        } else {
          playerVel.y -= 9.8 * dt;
          soundEngine.setThrusterSound(false);
        }

        const nextX = playerPos.x + playerVel.x * dt;
        if (!checkCollision(nextX, playerPos.z, playerPos.y, PLAYER_RADIUS)) playerPos.x = nextX;
        else playerVel.x = 0;

        const nextZ = playerPos.z + playerVel.z * dt;
        if (!checkCollision(playerPos.x, nextZ, playerPos.y, PLAYER_RADIUS)) playerPos.z = nextZ;
        else playerVel.z = 0;

        playerPos.y += playerVel.y * dt;

        const groundY = getFloorHeightAt(playerPos.x, playerPos.z, playerPos.y) + EYE_HEIGHT;
        const ceilY = getCeilingHeightAt(playerPos.x, playerPos.z);
        if (playerPos.y <= groundY) {
          if (!isGrounded && playerVel.y < -2.2) soundEngine.playFootstep();
          playerPos.y = groundY;
          playerVel.y = 0;
          isGrounded = true;
        } else {
          isGrounded = false;
        }
        if (playerPos.y > ceilY) {
          playerPos.y = ceilY;
          playerVel.y = Math.min(0, playerVel.y);
        }

        horizSpeed = Math.hypot(playerVel.x, playerVel.z);
        totalSpeed = Math.hypot(playerVel.x, playerVel.y, playerVel.z);

        let bobY = 0;
        if (isGrounded && !isFlying && horizSpeed > 0.25) {
          walkPhase += dt * (4.8 + horizSpeed * 1.65);
          const sVal = Math.sin(walkPhase);
          bobY = Math.abs(sVal) * 0.032 * Math.min(1, horizSpeed / 2.2);
          if (lastFootstepSin > 0 && sVal <= 0) soundEngine.playFootstep();
          lastFootstepSin = sVal;
        } else {
          walkPhase = 0;
          lastFootstepSin = 0;
        }

        const nextZone: PlayerZone =
          playerPos.z >= BLAST_DOOR_Z ? 'arena' : playerPos.z >= ROOM_D / 2 ? 'lab' : 'bedroom';
        if (nextZone !== currentZone) {
          currentZone = nextZone;
          stateRef.current.onZoneChange(nextZone);
        }
        const desiredEnv = nextZone === 'bedroom' ? sceneRefs.bedroomEnvIntensity : 0.36;
        scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity, desiredEnv, 4.5, dt);

        if (playerPos.z < ROOM_D / 2) {
          const bdx = ballPos.x - playerPos.x;
          const bdz = ballPos.z - playerPos.z;
          const bDist = Math.hypot(bdx, bdz);
          if (bDist < PLAYER_RADIUS + ballR + 0.06 && ballPos.y < 0.7) {
            const nx = bdx / Math.max(0.001, bDist);
            const nz = bdz / Math.max(0.001, bDist);
            const push = Math.max(1.2, horizSpeed * 1.35);
            ballVel.x = nx * push + playerVel.x * 0.45;
            ballVel.z = nz * push + playerVel.z * 0.45;
            ballVel.y = Math.max(ballVel.y, 0.55);
            ballPos.x = playerPos.x + nx * (PLAYER_RADIUS + ballR + 0.07);
            ballPos.z = playerPos.z + nz * (PLAYER_RADIUS + ballR + 0.07);
            soundEngine.playBounce(Math.min(0.8, push / 4));
          }
        }

        // Dynamic Flight FOV Warp (60° -> 74°)
        const targetFov = isFlying ? THREE.MathUtils.clamp(60 + (totalSpeed - 8) * 0.55, 60, 74) : 60;
        if (Math.abs(targetFov - currentFov) > 0.04) {
          currentFov = THREE.MathUtils.damp(currentFov, targetFov, 5.5, dt);
          camera.fov = currentFov;
          camera.updateProjectionMatrix();
        }

        // Visor speed-streak air-stream particles rushing past camera during high-speed flight!
        const streakAlpha = isFlying ? THREE.MathUtils.clamp((totalSpeed - 9) / 18, 0, 0.58) : 0;
        streakMat.opacity = THREE.MathUtils.damp(streakMat.opacity, streakAlpha, 8, dt);
        if (streakMat.opacity > 0.02) {
          const posAttr = streakGeo.getAttribute('position') as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          const step = Math.max(12, totalSpeed * 1.8) * dt;
          for (let i = 0; i < streakCount; i++) {
            let z = arr[i * 6 + 2] + step;
            if (z > 0.5) z -= 15.5;
            arr[i * 6 + 2] = z;
            arr[i * 6 + 5] = z - (1.0 + Math.min(2.2, totalSpeed * 0.08));
          }
          posAttr.needsUpdate = true;
        }

        bankRoll = THREE.MathUtils.damp(bankRoll, targetRoll, 7, dt);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, playerPos.x, 10, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, playerPos.y + bobY, 10, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, playerPos.z, 10, dt);
        camera.rotation.y = THREE.MathUtils.damp(camera.rotation.y, yaw, 14, dt);
        camera.rotation.x = THREE.MathUtils.damp(camera.rotation.x, pitch, 14, dt);
        camera.rotation.z = bankRoll;
        sceneRefs.chairGroup.position.z = THREE.MathUtils.damp(sceneRefs.chairGroup.position.z, sceneRefs.chairBaseZ, 5, dt);
      } else {
        soundEngine.setThrusterSound(false);
        streakMat.opacity = 0;
        if (Math.abs(60 - currentFov) > 0.1) {
          currentFov = 60;
          camera.fov = 60;
          camera.updateProjectionMatrix();
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, seatCamPos.x, 6.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, seatCamPos.y, 6.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, seatCamPos.z, 6.5, dt);
        camera.rotation.y = THREE.MathUtils.damp(camera.rotation.y, seatYaw, 7.5, dt);
        camera.rotation.x = THREE.MathUtils.damp(camera.rotation.x, seatPitch, 7.5, dt);
        camera.rotation.z = 0;
        sceneRefs.chairGroup.position.z = THREE.MathUtils.damp(sceneRefs.chairGroup.position.z, sceneRefs.chairBaseZ - 0.14, 4.5, dt);
      }

      // 2. Sculpted First-Person Gauntlets + Continuous Beams + MK-VII Helix Unibeam + Lance Overcharge
      const firingNow = !s.isSeated && !!activeSuit && (isFiringBeam || lanceTimer > 0);
      const dualFire = firingNow && (shieldTimer > 0 || lanceTimer > 0);
      const beamActiveNow = firingNow || unibeamTimer > 0;

      if (activeSuit) {
        aimBlendR = THREE.MathUtils.damp(aimBlendR, firingNow ? 1 : 0, 14, dt);
        aimBlendL = THREE.MathUtils.damp(aimBlendL, dualFire ? 1 : 0, 14, dt);

        const swayX = Math.sin(elapsed * 2.0) * 0.005 + (horizSpeed > 0.25 && !isFlying ? Math.cos(walkPhase) * 0.01 : 0);
        const swayY = Math.cos(elapsed * 2.0) * 0.004 + (horizSpeed > 0.25 && !isFlying ? Math.abs(Math.sin(walkPhase)) * 0.012 : 0);

        const jitterR = firingNow ? Math.sin(elapsed * 78) * 0.004 : 0;
        fpHands.rightArm.position.set(
          THREE.MathUtils.lerp(0.28 + swayX, 0.2 + jitterR, aimBlendR),
          THREE.MathUtils.lerp(-0.22 + swayY, -0.14 + jitterR, aimBlendR),
          THREE.MathUtils.lerp(-0.34, -0.37, aimBlendR)
        );
        fpHands.rightArm.rotation.set(
          THREE.MathUtils.lerp(0.18, 0.0, aimBlendR),
          THREE.MathUtils.lerp(-0.38, -0.06, aimBlendR),
          THREE.MathUtils.lerp(0.32, 0.08, aimBlendR)
        );
        fpHands.rightWristPivot.rotation.x = THREE.MathUtils.lerp(-0.22, -1.48, aimBlendR);

        const jitterL = dualFire ? Math.cos(elapsed * 74) * 0.004 : 0;
        fpHands.leftArm.position.set(
          THREE.MathUtils.lerp(-0.28 + swayX, -0.2 + jitterL, aimBlendL),
          THREE.MathUtils.lerp(-0.22 + swayY, -0.14 + jitterL, aimBlendL),
          THREE.MathUtils.lerp(-0.34, -0.37, aimBlendL)
        );
        fpHands.leftArm.rotation.set(
          THREE.MathUtils.lerp(0.18, 0.0, aimBlendL),
          THREE.MathUtils.lerp(0.38, 0.06, aimBlendL),
          THREE.MathUtils.lerp(-0.32, -0.08, aimBlendL)
        );
        fpHands.leftWristPivot.rotation.x = THREE.MathUtils.lerp(-0.22, -1.48, aimBlendL);

        fpHands.rightRepulsorMat.emissiveIntensity = 2.8 + aimBlendR * 4.5;
        fpHands.leftRepulsorMat.emissiveIntensity = 2.8 + aimBlendL * 4.5;
        fpHands.muzzleLight.intensity = beamActiveNow ? 8.5 + Math.sin(elapsed * 65) * 2.0 : 0;
      }

      if (beamActiveNow && activeSuit) {
        soundEngine.setBeamSound(true, unibeamTimer > 0 ? 0.85 : 1.0, unibeamTimer > 0 || shieldTimer > 0);
        camera.updateMatrixWorld(true);
        camera.getWorldDirection(_forward);
        _right.crossVectors(_forward, _up).normalize();
        _rayOrigin.copy(camera.position);

        // Raycast dead straight along crosshair against BOTH alive drones AND alive robots!
        beamRaycaster.set(_rayOrigin, _forward);
        beamTargets.length = 0;
        for (let i = 0; i < sceneRefs.lab.drones.length; i++) {
          const d = sceneRefs.lab.drones[i];
          if (d.alive) beamTargets.push(d.hitTarget);
        }
        for (let i = 0; i < sceneRefs.lab.robots.length; i++) {
          const r = sceneRefs.lab.robots[i];
          if (r.alive) beamTargets.push(r.hitTarget);
        }
        const allHits = beamRaycaster.intersectObjects(beamTargets, false);

        let hitDrone: (typeof sceneRefs.lab.drones)[number] | null = null;
        let hitRobot: (typeof sceneRefs.lab.robots)[number] | null = null;

        if (allHits.length > 0) {
          _aimEnd.copy(allHits[0].point);
          hitDrone = sceneRefs.lab.drones.find((d) => d.hitTarget === allHits[0].object) ?? null;
          if (!hitDrone) {
            hitRobot = sceneRefs.lab.robots.find((r) => r.hitTarget === allHits[0].object) ?? null;
          }
        } else {
          // Analytic ray-sphere intersection with the 160m dome (zero triangle traversal, instant!)
          const ocX = _rayOrigin.x - DOME_CENTER_X;
          const ocY = _rayOrigin.y;
          const ocZ = _rayOrigin.z - DOME_CENTER_Z;
          const b = ocX * _forward.x + ocY * _forward.y + ocZ * _forward.z;
          const c = ocX * ocX + ocY * ocY + ocZ * ocZ - DOME_RADIUS * DOME_RADIUS;
          const disc = b * b - c;
          if (disc >= 0) {
            const tHit = -b + Math.sqrt(disc);
            if (tHit > 0 && tHit < 200) {
              _aimEnd.copy(_rayOrigin).addScaledVector(_forward, tHit);
            } else {
              _aimEnd.copy(_rayOrigin).addScaledVector(_forward, 145);
            }
          } else {
            _aimEnd.copy(_rayOrigin).addScaledVector(_forward, 145);
          }
        }

        const wScale = activeSuit.beamWidth * (shieldTimer > 0 ? 1.38 : 1.0) * (overdriveTimer > 0 ? 1.28 : 1.0);
        if (firingNow) {
          fpHands.rightMuzzlePos.getWorldPosition(_muzzleR);
          beamRight.update(_muzzleR, _aimEnd, wScale, activeSuit.reactor, elapsed, activeSuit.beamStyle);
        } else {
          beamRight.setVisible(false);
        }

        if (dualFire) {
          fpHands.leftMuzzlePos.getWorldPosition(_muzzleL);
          beamLeft.update(_muzzleL, _aimEnd, wScale, activeSuit.reactor, elapsed, activeSuit.beamStyle);
        } else {
          beamLeft.setVisible(false);
        }

        if (unibeamTimer > 0) {
          _chestOrigin.copy(camera.position).add(_chestOffset).addScaledVector(_forward, 0.42);
          unibeam.update(_chestOrigin, _aimEnd, 2.55, activeSuit.reactor, elapsed, activeSuit.beamStyle);
          // Animate twin-helix glowing coils spiraling down the MK-VII Unibeam!
          const beamLen = _chestOrigin.distanceTo(_aimEnd);
          _upAxis.crossVectors(_right, _forward).normalize();
          const aArr = helixGeoA.getAttribute('position') as THREE.BufferAttribute;
          const bArr = helixGeoB.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < helixPts; i++) {
            const frac = i / (helixPts - 1);
            const ang = frac * Math.PI * 10 - elapsed * 24;
            const rad = 0.28 + Math.sin(frac * Math.PI) * 0.22;
            const cx = _chestOrigin.x + _forward.x * beamLen * frac;
            const cy = _chestOrigin.y + _forward.y * beamLen * frac;
            const cz = _chestOrigin.z + _forward.z * beamLen * frac;
            const rx = Math.cos(ang) * rad;
            const ry = Math.sin(ang) * rad;
            aArr.setXYZ(i, cx + _right.x * rx + _upAxis.x * ry, cy + _right.y * rx + _upAxis.y * ry, cz + _right.z * rx + _upAxis.z * ry);
            bArr.setXYZ(i, cx - _right.x * rx - _upAxis.x * ry, cy - _right.y * rx - _upAxis.y * ry, cz - _right.z * rx - _upAxis.z * ry);
          }
          aArr.needsUpdate = true;
          bArr.needsUpdate = true;
          helixLineA.visible = true;
          helixLineB.visible = true;
        } else {
          unibeam.setVisible(false);
          helixLineA.visible = false;
          helixLineB.visible = false;
        }

        sparkAccum += dt;
        if (sparkAccum > 0.04) {
          sparkAccum = 0;
          spawnSparks(_aimEnd, activeSuit.reactor, hitDrone || hitRobot ? 4 : 1, hitDrone || hitRobot ? 8.5 : 4.2);
        }

        const dpsMult =
          ((shieldTimer > 0 ? 1.9 : 1.0) + (unibeamTimer > 0 ? 2.55 : 0.0) + (lanceTimer > 0 ? 1.6 : 0.0)) *
          (overdriveTimer > 0 ? 1.8 : 1.0);
        if (hitDrone) {
          damageDrone(hitDrone, activeSuit.beamDps * 62 * dpsMult * dt, activeSuit.reactor, _forward);
        } else if (hitRobot) {
          damageRobot(hitRobot, activeSuit.beamDps * 78 * dpsMult * dt, activeSuit.reactor, _forward);
        }
      } else {
        soundEngine.setBeamSound(false);
        fpHands.muzzleLight.intensity = 0;
        beamRight.setVisible(false);
        beamLeft.setVisible(false);
        unibeam.setVisible(false);
        helixLineA.visible = false;
        helixLineB.visible = false;
      }

      // 3. Smart Homing Micro-Missiles (targeting both Robots & Drones with vapor spark trails!)
      for (let i = missiles.length - 1; i >= 0; i--) {
        const m = missiles[i];
        m.life += dt;
        m.trailAccum += dt;
        let hasTarget = false;
        if (m.targetKind === 'drone') {
          const dr = sceneRefs.lab.drones[m.targetIdx];
          if (dr && dr.alive) {
            _targetWorld.copy(dr.group.position);
            hasTarget = true;
          }
        } else if (m.targetKind === 'robot') {
          const rb = sceneRefs.lab.robots[m.targetIdx];
          if (rb && rb.alive) {
            _targetWorld.copy(rb.group.position);
            _targetWorld.y += 2.5;
            hasTarget = true;
          }
        }

        if (hasTarget) {
          _toTarget.copy(_targetWorld).sub(m.mesh.position).normalize();
          m.vel.lerp(_toTarget.multiplyScalar(28.0), dt * 5.6);
        }
        m.mesh.position.addScaledVector(m.vel, dt);
        m.mesh.lookAt(m.mesh.position.x + m.vel.x, m.mesh.position.y + m.vel.y, m.mesh.position.z + m.vel.z);

        if (m.trailAccum > 0.045) {
          m.trailAccum = 0;
          spawnSparks(m.mesh.position, m.color, 1, 1.8);
        }

        let hit = false;
        if (hasTarget && m.mesh.position.distanceTo(_targetWorld) < (m.targetKind === 'robot' ? 2.1 : 1.35)) {
          hit = true;
          if (m.targetKind === 'drone') damageDrone(sceneRefs.lab.drones[m.targetIdx], 115, m.color, _toTarget);
          else damageRobot(sceneRefs.lab.robots[m.targetIdx], 135, m.color, _toTarget);
        }
        if (hit || m.life > 3.6) {
          fxGroup.remove(m.mesh);
          (m.mesh.material as THREE.Material).dispose();
          missiles.splice(i, 1);
        }
      }

      // 4. Lightning Bolts, Solar Strike Pillars, Shockwave Rings & Sparks
      for (let i = lightningBolts.length - 1; i >= 0; i--) {
        const b = lightningBolts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          fxGroup.remove(b.line);
          b.line.geometry.dispose();
          (b.line.material as THREE.Material).dispose();
          lightningBolts.splice(i, 1);
        } else {
          (b.line.material as THREE.LineBasicMaterial).opacity = 1 - b.life / b.maxLife;
        }
      }

      for (let i = solarPillars.length - 1; i >= 0; i--) {
        const p = solarPillars[i];
        p.life += dt;
        const t = p.life / p.maxLife;
        if (t >= 1) {
          fxGroup.remove(p.group);
          (p.core.material as THREE.Material).dispose();
          (p.sheath.material as THREE.Material).dispose();
          solarPillars.splice(i, 1);
        } else {
          const shrink = 1 - t * 0.65;
          p.core.scale.set(shrink, 1, shrink);
          p.sheath.scale.set(shrink * (1 + Math.sin(elapsed * 45) * 0.14), 1, shrink * (1 + Math.sin(elapsed * 45) * 0.14));
          (p.core.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.96;
          (p.sheath.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.52;
        }
      }

      for (let i = blastSpheres.length - 1; i >= 0; i--) {
        const bs = blastSpheres[i];
        bs.life += dt;
        const t = bs.life / bs.maxLife;
        if (t >= 1) {
          fxGroup.remove(bs.mesh);
          (bs.mesh.material as THREE.Material).dispose();
          blastSpheres.splice(i, 1);
        } else {
          const ease = 1 - Math.pow(1 - t, 3);
          bs.mesh.scale.setScalar(0.35 + ease * bs.targetScale);
          (bs.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.72;
        }
      }

      for (let i = shockRings.length - 1; i >= 0; i--) {
        const sr = shockRings[i];
        sr.life += dt;
        const t = sr.life / sr.maxLife;
        if (t >= 1) {
          fxGroup.remove(sr.mesh);
          (sr.mesh.material as THREE.Material).dispose();
          shockRings.splice(i, 1);
        } else {
          sr.mesh.scale.setScalar(1 + sr.life * sr.growSpeed);
          (sr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        const t = sp.life / sp.maxLife;
        if (t >= 1) {
          sp.mesh.visible = false;
          sparkPool.push(sp);
          sparks.splice(i, 1);
        } else {
          sp.vel.y -= 9.8 * dt;
          sp.mesh.position.addScaledVector(sp.vel, dt);
          (sp.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
        }
      }

      // 5. Lab Hologram, 6 Walking Combat Mech Robots & 12 Drones
      // Only show/update dome combat entities once the blast door opens or player nears the arena
      // so opening the bedroom door never stalls rendering 6 high-poly skinned meshes behind a closed gate.
      const showCombatEntities = s.trainingDoorOpen || playerPos.z >= BLAST_DOOR_Z - 1.2;
      if (playerPos.z >= 3.2 || s.doorOpen) {
        sceneRefs.lab.holoRings.forEach((ring, idx) => {
          ring.rotation.y += dt * (idx === 1 ? -0.9 : 0.65);
          ring.rotation.x += dt * (idx === 0 ? 0.35 : 0.18);
        });
      }

      sceneRefs.lab.robots.forEach((rb) => {
        const visible = rb.alive && showCombatEntities;
        if (rb.group.visible !== visible) rb.group.visible = visible;
        if (!visible) return;
        rb.recoilOffset.multiplyScalar(Math.exp(-5.0 * dt));
        // Always face health bar toward player camera
        rb.hpGroup.lookAt(camera.position.x, rb.hpGroup.position.y, camera.position.z);

        if (rb.stunTimer > 0) {
          rb.stunTimer -= dt;
          rb.eyeMat.emissive.setHex(0x3ef2ff);
          rb.coreMat.emissive.setHex(0x3ef2ff);
          rb.eyeMat.emissiveIntensity = 3.5;
          rb.coreMat.emissiveIntensity = 3.2;
        } else {
          const ang = elapsed * rb.speed + rb.phase;
          const rx = rb.centerX + Math.cos(ang) * rb.patrolRadius + rb.recoilOffset.x;
          const rz = rb.centerZ + Math.sin(ang) * rb.patrolRadius + rb.recoilOffset.z;
          rb.group.position.set(rx, 0, rz);
          rb.group.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));

          // Character-space quaternion walk cycle (only update world matrix once and skip when distant)
          if (rb.doomBones && playerPos.z >= 10.0) {
            const db = rb.doomBones;
            const wPhase = elapsed * 4.4 + rb.phase;
            const swing = Math.sin(wPhase);
            const cosW = Math.cos(wPhase);
            rb.group.updateWorldMatrix(true, false);
            _doomRootQ.setFromRotationMatrix(rb.group.matrixWorld);

            const swingChar = (
              b: THREE.Bone | undefined,
              axX: number,
              axY: number,
              axZ: number,
              angle: number
            ) => {
              if (!b || !b.parent) return;
              const rq = db.restQuat.get(b);
              if (!rq) return;
              b.parent.updateWorldMatrix(false, false);
              _doomParentQ.setFromRotationMatrix(b.parent.matrixWorld);
              _doomAxis.set(axX, axY, axZ).normalize().applyQuaternion(_doomRootQ).applyQuaternion(_doomParentQ.invert());
              _doomDeltaQ.setFromAxisAngle(_doomAxis, angle);
              b.quaternion.copy(_doomDeltaQ).multiply(rq);
            };

            if (db.hips && db.restHipsPos) {
              db.hips.position.y = db.restHipsPos.y + Math.abs(cosW) * 0.035;
              swingChar(db.hips, 0, 1, 0, -swing * 0.055);
            }
            swingChar(db.spine, 0, 1, 0, swing * 0.08);

            // Legs: +X swings forward, -X bends knee backward cleanly (measured, realistic stride)
            const lKnee = Math.max(0, -swing) * 0.46 + Math.max(0, cosW) * 0.08;
            const rKnee = Math.max(0, swing) * 0.46 + Math.max(0, -cosW) * 0.08;
            swingChar(db.leftUpLeg, 1, 0, 0, swing * 0.28);
            swingChar(db.rightUpLeg, 1, 0, 0, -swing * 0.28);
            swingChar(db.leftLeg, 1, 0, 0, -lKnee);
            swingChar(db.rightLeg, 1, 0, 0, -rKnee);
            swingChar(db.leftFoot, 1, 0, 0, swing * 0.1 + lKnee * 0.16);
            swingChar(db.rightFoot, 1, 0, 0, -swing * 0.1 + rKnee * 0.16);

            // Gentle natural shoulder swing while keeping Doom's authored forearm & hand pose intact
            swingChar(db.leftArm, 1, 0, 0, -swing * 0.22);
            swingChar(db.rightArm, 1, 0, 0, swing * 0.22);

            const toPlayerAngle = Math.atan2(playerPos.x - rx, playerPos.z - rz) - rb.group.rotation.y;
            const clampedYaw = Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(toPlayerAngle), Math.cos(toPlayerAngle))));
            swingChar(db.neck, 0, 1, 0, clampedYaw * 0.55);
          }

          if (rb.flashTimer > 0) {
            rb.flashTimer -= dt;
            rb.eyeMat.emissive.setHex(0xffffff);
            rb.coreMat.emissive.setHex(0xffffff);
            rb.eyeMat.emissiveIntensity = 6.0;
            rb.coreMat.emissiveIntensity = 6.0;
          } else {
            rb.eyeMat.emissive.setHex(rb.hp < 100 ? 0xff9429 : 0xff2a2a);
            rb.coreMat.emissive.setHex(rb.hp < 100 ? 0xffb338 : 0xff6229);
            rb.eyeMat.emissiveIntensity = 3.5;
            rb.coreMat.emissiveIntensity = 3.0;
          }
        }
      });

      sceneRefs.lab.drones.forEach((dr) => {
        const visible = dr.alive && showCombatEntities;
        if (dr.group.visible !== visible) dr.group.visible = visible;
        if (!visible) return;
        dr.recoilOffset.multiplyScalar(Math.exp(-5.0 * dt));
        if (dr.stunTimer > 0) {
          dr.stunTimer -= dt;
          dr.coreMat.emissive.setHex(0x3ef2ff);
          dr.coreMat.emissiveIntensity = 3.2;
          dr.ringMesh.rotation.z += dt * 0.6;
          dr.group.position.addScaledVector(dr.recoilOffset, dt * 3);
        } else {
          const t = elapsed * dr.speed + dr.phase;
          dr.group.position.set(
            dr.baseX + Math.sin(t) * dr.ampX + dr.recoilOffset.x,
            dr.baseY + Math.sin(t * 1.45) * dr.ampY + dr.recoilOffset.y,
            dr.baseZ + Math.cos(t * 0.72) * dr.ampZ + dr.recoilOffset.z
          );
          dr.ringMesh.rotation.z += dt * 4.0;
          if (dr.flashTimer > 0) {
            dr.flashTimer -= dt;
            dr.coreMat.emissive.setHex(0xffffff);
            dr.coreMat.emissiveIntensity = 5.5;
          } else {
            dr.coreMat.emissive.setHex(dr.hp < 50 ? 0xff9429 : 0xff4c29);
            dr.coreMat.emissiveIntensity = 2.9;
          }
        }
      });

      // 6. Basketball Physics (inside Bedroom)
      ballVel.y -= 9.81 * dt;
      ballPos.x += ballVel.x * dt;
      ballPos.y += ballVel.y * dt;
      ballPos.z += ballVel.z * dt;
      if (ballPos.y < ballR) {
        ballPos.y = ballR;
        if (Math.abs(ballVel.y) > 0.65) {
          soundEngine.playBounce(Math.min(1, Math.abs(ballVel.y) / 4.2));
          ballVel.y = -ballVel.y * 0.72;
        } else ballVel.y = 0;
        ballVel.x *= Math.exp(-1.55 * dt);
        ballVel.z *= Math.exp(-1.55 * dt);
      }
      const maxBx = ROOM_W / 2 - ballR - 0.05;
      const maxBz = ROOM_D / 2 - ballR - 0.05;
      if (ballPos.x < -maxBx) {
        ballPos.x = -maxBx;
        ballVel.x = Math.abs(ballVel.x) * 0.72;
      } else if (ballPos.x > maxBx) {
        ballPos.x = maxBx;
        ballVel.x = -Math.abs(ballVel.x) * 0.72;
      }
      if (ballPos.z < -maxBz) {
        ballPos.z = -maxBz;
        ballVel.z = Math.abs(ballVel.z) * 0.72;
      } else if (ballPos.z > maxBz) {
        ballPos.z = maxBz;
        ballVel.z = -Math.abs(ballVel.z) * 0.72;
      }
      for (const box of sceneRefs.colliders) {
        const cx = Math.max(box.minX, Math.min(ballPos.x, box.maxX));
        const cz = Math.max(box.minZ, Math.min(ballPos.z, box.maxZ));
        const dx = ballPos.x - cx;
        const dz = ballPos.z - cz;
        const dist = Math.hypot(dx, dz);
        if (dist < ballR && dist > 0.0001) {
          const nx = dx / dist;
          const nz = dz / dist;
          ballPos.x = cx + nx * ballR;
          ballPos.z = cz + nz * ballR;
          const dot = ballVel.x * nx + ballVel.z * nz;
          if (dot < 0) {
            ballVel.x -= 1.72 * dot * nx;
            ballVel.z -= 1.72 * dot * nz;
          }
        }
      }
      const bSpeed = Math.hypot(ballVel.x, ballVel.z);
      if (bSpeed > 0.02) {
        _rollAxis.set(ballVel.z / bSpeed, 0, -ballVel.x / bSpeed);
        _quat.setFromAxisAngle(_rollAxis, (bSpeed * dt) / ballR);
        sceneRefs.ballMesh.quaternion.premultiply(_quat);
      }

      // 7. Ambient Room Animations & Zone-Based Shadow/Diorama Culling
      // Add hysteresis around the doorway so stepping across z=3.6 never thrashes visibility/shadow maps.
      const showVillage = lastShowVillage === null
        ? playerPos.z <= 4.2
        : lastShowVillage
          ? playerPos.z <= 4.6
          : playerPos.z < 3.8;
      if (lastShowVillage !== showVillage) {
        lastShowVillage = showVillage;
        sceneRefs.villageGroup.visible = showVillage;
      }
      // NEVER toggle sunLight.castShadow at runtime (that changes NUM_DIR_LIGHT_SHADOWS and recompiles every PBR shader!).
      // Instead freeze shadow-map redraws outside the bedroom for zero recompiles AND zero shadow-pass cost.
      if (!isSoftwareGl) {
        const wantShadowUpdate = showVillage;
        if (renderer.shadowMap.autoUpdate !== wantShadowUpdate) {
          renderer.shadowMap.autoUpdate = wantShadowUpdate;
        }
      }
      // Keep domeGroup hidden behind the closed blast door so the Armor Lab stays fast.
      // Keep lab.group.visible = true (all lights live on lab.group) so toggling domeGroup never triggers shader recompilation!
      const showDome = showCombatEntities;
      if (lastShowDome !== showDome) {
        lastShowDome = showDome;
        sceneRefs.lab.domeGroup.visible = showDome;
        sceneRefs.lab.setDomeLightsActive(showDome);
      }
      sceneRefs.updateCurtains(dt, s.curtainsClosed);
      sceneRefs.updateVillage(dt, elapsed, !showVillage);

      if (showVillage) {
        sceneRefs.ceilingFan.rotation.y += dt * 1.15;
        if (s.pcOn) {
          sceneRefs.pcFans.forEach((f, idx) => {
            f.rotation.z += dt * (9.5 + (idx % 2) * 1.5);
          });
          const hue = (elapsed * 0.06) % 1;
          _colorTmp.setHSL(hue, 0.72, 0.62);
          sceneRefs.rgbMaterials.forEach((mat, i) => {
            if (i % 2 === 0) mat.emissive.copy(_colorTmp);
          });
        }
        if (s.vinylPlaying) {
          sceneRefs.vinylDisc.rotation.y -= dt * 2.2;
          sceneRefs.tonearmPivot.rotation.y = THREE.MathUtils.damp(sceneRefs.tonearmPivot.rotation.y, 0.28, 4, dt);
        } else {
          sceneRefs.tonearmPivot.rotation.y = THREE.MathUtils.damp(sceneRefs.tonearmPivot.rotation.y, -0.08, 4, dt);
        }
        sceneRefs.steamParticles.forEach((sm) => {
          const phase = (elapsed * 0.55 + (sm.userData.phase as number)) % 1;
          sm.position.y = 0.095 + phase * 0.16;
          sm.position.x = Math.sin(elapsed * 2 + phase * 5) * 0.014;
          (sm.material as THREE.MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.14;
          sm.scale.setScalar(0.75 + phase * 0.75);
        });
        sceneRefs.villageSmoke.forEach((puff) => {
          const phase = (elapsed * 0.22 + (puff.userData.phase as number)) % 1;
          puff.position.y = (puff.userData.baseY as number) + phase * 1.9;
          puff.position.x = 0.7 + Math.sin(elapsed * 0.8 + phase * 4) * 0.28 + phase * 0.5;
          puff.scale.setScalar(0.8 + phase * 1.45);
          (puff.material as THREE.MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.34;
        });
        sceneRefs.dustPoints.rotation.y = Math.sin(elapsed * 0.08) * 0.08;
        sceneRefs.dustPoints.position.y = Math.sin(elapsed * 0.25) * 0.06;

        if (now - lastClockUpdate > 100) {
          lastClockUpdate = now;
          const localSec = ((Date.now() - tzOffsetMs) / 1000) % 43200;
          const sec = localSec % 60;
          const min = (localSec / 60) % 60;
          const hr = localSec / 3600;
          sceneRefs.clockHands.second.rotation.z = -(sec / 60) * Math.PI * 2;
          sceneRefs.clockHands.minute.rotation.z = -(min / 60) * Math.PI * 2;
          sceneRefs.clockHands.hour.rotation.z = -(hr / 12) * Math.PI * 2;
        }
      }

      if (activeSuit || currentZone !== 'bedroom') emitTelemetry(false);

      // 8. 3D-projected proximity pointer callouts for nearby interactables
      const cb = stateRef.current.onCalloutsChange;
      if (cb && now - lastCalloutEmit > 45) {
        lastCalloutEmit = now;
        if (s.isSeated) {
          if (hadCallouts) {
            hadCallouts = false;
            cb([]);
          }
        } else {
          const vw = renderer.domElement.clientWidth || window.innerWidth;
          const vh = renderer.domElement.clientHeight || window.innerHeight;
          const candidates: { c: ProximityCallout; dist: number }[] = [];
          for (let i = 0; i < CALLOUT_ANCHORS.length; i++) {
            const a = CALLOUT_ANCHORS[i];
            if (a.zone === 'bedroom' && currentZone !== 'bedroom') continue;
            if (a.zone === 'lab' && currentZone !== 'lab') continue;
            if (a.id === 'door') {
              sceneRefs.doorPanel.getWorldPosition(a.pos);
              a.pos.y = 1.25;
            } else if (a.id === 'curtain') {
              if (s.curtainsClosed) {
                a.pos.set(-4.04, 1.55, -0.15);
              } else {
                const distL = Math.abs(playerPos.z - sceneRefs.leftCurtain.position.z);
                const distR = Math.abs(playerPos.z - sceneRefs.rightCurtain.position.z);
                const targetCurtainZ = distR < distL
                  ? sceneRefs.rightCurtain.position.z + 0.16
                  : sceneRefs.leftCurtain.position.z - 0.16;
                a.pos.set(-4.04, 1.55, targetCurtainZ);
              }
            }
            const dist = playerPos.distanceTo(a.pos);
            if (dist > a.maxDist) continue;
            _calloutTmp.copy(a.pos).project(camera);
            if (_calloutTmp.z >= 1 || _calloutTmp.z <= -1) continue;
            if (_calloutTmp.x < -0.9 || _calloutTmp.x > 0.9 || _calloutTmp.y < -0.86 || _calloutTmp.y > 0.86) {
              continue;
            }
            const sx = (_calloutTmp.x * 0.5 + 0.5) * vw;
            const sy = (-_calloutTmp.y * 0.5 + 0.5) * vh;
            let hint = a.hint;
            if (a.id === 'door') {
              hint = s.doorOpen ? 'Close armor lab door' : 'Open armor lab';
            } else if (a.id === 'curtain') {
              hint = s.curtainsClosed ? 'Open curtains' : 'Close curtains';
            } else if (a.id === 'training-door') {
              hint = s.trainingDoorOpen ? 'Close training dome' : 'Open training dome';
            } else if (a.id.startsWith('suit-')) {
              const suitId = a.id.slice(5);
              if (s.equippedSuitId === suitId) hint = 'Return suit to bay';
            }
            candidates.push({
              dist,
              c: {
                id: a.id,
                action: a.action,
                title: a.title,
                hint,
                x: Math.round(sx),
                y: Math.round(sy),
                side: sx > vw * 0.52 ? 'left' : 'right',
              },
            });
          }
          candidates.sort((p, q) => p.dist - q.dist);
          const next: ProximityCallout[] = [];
          for (let i = 0; i < candidates.length; i++) {
            const item = candidates[i].c;
            const overlaps = next.some(
              (other) => Math.abs(other.x - item.x) < 120 && Math.abs(other.y - item.y) < 58
            );
            if (overlaps) continue;
            next.push(item);
            if (next.length >= 4) break;
          }
          if (next.length > 0 || hadCallouts) {
            // Quantize coordinates to 2px grid so idle micro-jitter doesn't re-render App.tsx every 45ms.
            const sig = next
              .map((item) => `${item.id}:${item.hint}:${item.side}:${item.x >> 1}:${item.y >> 1}`)
              .join('|');
            if (sig !== lastCalloutSig) {
              lastCalloutSig = sig;
              hadCallouts = next.length > 0;
              cb(next);
            }
          }
        }
      }

      renderFrame();

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) tick();
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.clearTimeout(readyFallbackTimer);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      THREE.DefaultLoadingManager.onProgress = () => {};
      THREE.DefaultLoadingManager.onLoad = () => {};
      THREE.DefaultLoadingManager.onError = () => {};
      soundEngine.setBeamSound(false);
      soundEngine.setThrusterSound(false);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLock);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      shockRings.forEach((r) => (r.mesh.material as THREE.Material).dispose());
      sparks.forEach((s) => (s.mesh.material as THREE.Material).dispose());
      sparkPool.forEach((s) => (s.mesh.material as THREE.Material).dispose());
      missiles.forEach((m) => (m.mesh.material as THREE.Material).dispose());
      lightningBolts.forEach((b) => {
        b.line.geometry.dispose();
        (b.line.material as THREE.Material).dispose();
      });
      solarPillars.forEach((p) => {
        (p.core.material as THREE.Material).dispose();
        (p.sheath.material as THREE.Material).dispose();
      });
      streakGeo.dispose();
      streakMat.dispose();
      helixGeoA.dispose();
      helixGeoB.dispose();
      helixMatA.dispose();
      helixMatB.dispose();
      pillarCoreGeo.dispose();
      pillarSheathGeo.dispose();
      beamRight.dispose();
      beamLeft.dispose();
      unibeam.dispose();
      ringGeo.dispose();
      blastSphereGeo.dispose();
      sparkGeo.dispose();
      missileGeo.dispose();
      fpHands.dispose();
      camera.remove(fpHands.muzzleLight);
      suitUpStage.dispose();
      sceneRefs.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      refsRef.current = null;
      handsRef.current = null;
      suitUpStageRef.current = null;
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full absolute inset-0" />;
}
