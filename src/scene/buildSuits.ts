import * as THREE from 'three';

export type AbilityId = 'unibeam' | 'shockwave' | 'emp' | 'shield' | 'solar' | 'barrage';
export type TechniqueId =
  | 'micro-volley'
  | 'airbrake-slam'
  | 'phase-blink'
  | 'repulsor-wave'
  | 'thermal-flare'
  | 'overcharge-lance';
export type BeamStyle = 'repulsor' | 'kinetic' | 'rail' | 'twin' | 'thermal' | 'disruptor';

export interface SuitSpec {
  id: string;
  mark: string;
  name: string;
  subtitle: string;
  primary: string;
  secondary: string;
  accent: number;
  reactor: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  // Unique suit technologies, skills, powers & tactical techniques
  abilityId: AbilityId;
  abilityName: string;
  abilityDesc: string;
  techniqueId: TechniqueId;
  techniqueName: string;
  techniqueDesc: string;
  techniqueCooldown: number;
  overdriveName: string;
  overdriveCooldown: number;
  techSkills: [string, string];
  beamStyle: BeamStyle;
  abilityCooldown: number;
  flightSpeed: number;
  beamDps: number;
  beamWidth: number;
}

export const ARMOR_SUITS: SuitSpec[] = [
  {
    id: 'mark-vii',
    mark: 'MK-VII',
    name: 'Crimson Sovereign',
    subtitle: 'Heavy Assault Repulsor Armor',
    primary: '#91161d',
    secondary: '#d5a746',
    accent: 0x262c35,
    reactor: 0x5eeaff,
    metalness: 0.94,
    roughness: 0.2,
    clearcoat: 1.0,
    abilityId: 'unibeam',
    abilityName: 'Helix Unibeam Cannon',
    abilityDesc: 'Spiral-charged chest super-beam incinerates robots & drones',
    techniqueId: 'micro-volley',
    techniqueName: 'Shoulder Micro-Volley',
    techniqueDesc: 'Fires 4 fast shoulder-pod missiles straight at locked targets',
    techniqueCooldown: 4.0,
    overdriveName: 'Tri-Core Surge',
    overdriveCooldown: 14.0,
    techSkills: ['Tri-Core Arc Matrix', 'Shoulder Micro-Pods'],
    beamStyle: 'repulsor',
    abilityCooldown: 7.0,
    flightSpeed: 15.0,
    beamDps: 2.35,
    beamWidth: 1.08,
  },
  {
    id: 'mark-ii',
    mark: 'MK-II',
    name: 'Titanium Chrome',
    subtitle: 'Mach-3 High-Altitude Interceptor',
    primary: '#cbd1da',
    secondary: '#434d59',
    accent: 0x1d232b,
    reactor: 0x9beaff,
    metalness: 0.98,
    roughness: 0.13,
    clearcoat: 1.0,
    abilityId: 'shockwave',
    abilityName: 'Mach-3 Sonic Dash',
    abilityDesc: 'Supersonic burst forward with vapor cones shattering nearby mechs',
    techniqueId: 'airbrake-slam',
    techniqueName: 'Kinetic Airbrake Slam',
    techniqueDesc: 'Instant high-G stop releasing a radial concussion shockwave',
    techniqueCooldown: 3.8,
    overdriveName: 'Afterburner Overdrive',
    overdriveCooldown: 13.0,
    techSkills: ['Kinetic Airframe', 'Afterburner Thrusters'],
    beamStyle: 'kinetic',
    abilityCooldown: 5.5,
    flightSpeed: 21.0,
    beamDps: 1.95,
    beamWidth: 0.94,
  },
  {
    id: 'stealth-ops',
    mark: 'MK-XV',
    name: 'Stealth Obsidian',
    subtitle: 'Low-Observable Ghost Frame',
    primary: '#1c222a',
    secondary: '#6b788a',
    accent: 0x0f1318,
    reactor: 0x3bf4ff,
    metalness: 0.85,
    roughness: 0.27,
    clearcoat: 0.8,
    abilityId: 'emp',
    abilityName: 'Ghost Cloak + Chain EMP',
    abilityDesc: 'Optical camo cloak + arcing lightning jumping across all robots',
    techniqueId: 'phase-blink',
    techniqueName: 'Phase Blink Dash',
    techniqueDesc: 'Instant 24m tactical teleport dash with optical afterimage',
    techniqueCooldown: 3.5,
    overdriveName: 'Zero-Trace Overdrive',
    overdriveCooldown: 14.0,
    techSkills: ['Active Optical Camo', 'Precision Rail Optic'],
    beamStyle: 'rail',
    abilityCooldown: 7.5,
    flightSpeed: 18.0,
    beamDps: 2.25,
    beamWidth: 0.72,
  },
  {
    id: 'centurion',
    mark: 'MK-XXXIII',
    name: 'Cobalt Centurion',
    subtitle: 'Enhanced Energy Shield Unit',
    primary: '#163f78',
    secondary: '#cfd8e4',
    accent: 0x1a2330,
    reactor: 0x82d4ff,
    metalness: 0.94,
    roughness: 0.19,
    clearcoat: 1.0,
    abilityId: 'shield',
    abilityName: 'Aegis Dome + Twin Beams',
    abilityDesc: 'Hard-light hex barrier + dual-palm converging energy beams',
    techniqueId: 'repulsor-wave',
    techniqueName: 'Repulsor Force Wave',
    techniqueDesc: 'Directional shockwave cone knocking back & damaging forward targets',
    techniqueCooldown: 4.2,
    overdriveName: 'Citadel Capacitor',
    overdriveCooldown: 14.5,
    techSkills: ['Hard-Light Lattice', 'Twin Capacitor Bus'],
    beamStyle: 'twin',
    abilityCooldown: 8.5,
    flightSpeed: 14.5,
    beamDps: 2.55,
    beamWidth: 1.18,
  },
  {
    id: 'midas',
    mark: 'MK-XXI',
    name: 'Midas Striker',
    subtitle: 'Orbital Thermal Alloy',
    primary: '#c59436',
    secondary: '#262c34',
    accent: 0x16191f,
    reactor: 0xffd058,
    metalness: 0.96,
    roughness: 0.16,
    clearcoat: 1.0,
    abilityId: 'solar',
    abilityName: 'Orbital Solar Pillars',
    abilityDesc: 'Calls down 4 sky-to-ground thermal beams vaporizing enemy mechs',
    techniqueId: 'thermal-flare',
    techniqueName: 'Thermal Airburst Flare',
    techniqueDesc: 'Superheated radial flare blast igniting nearby mechs & drones',
    techniqueCooldown: 4.5,
    overdriveName: 'Solar Fusion Surge',
    overdriveCooldown: 14.0,
    techSkills: ['Solar Plasma Core', 'Orbital Target Uplink'],
    beamStyle: 'thermal',
    abilityCooldown: 7.5,
    flightSpeed: 16.5,
    beamDps: 2.65,
    beamWidth: 1.28,
  },
  {
    id: 'viper',
    mark: 'MK-XLII',
    name: 'Viper Emerald',
    subtitle: 'Autonomous Swarm Interceptor',
    primary: '#145c44',
    secondary: '#caa95e',
    accent: 0x18211e,
    reactor: 0x4affbd,
    metalness: 0.93,
    roughness: 0.2,
    clearcoat: 0.98,
    abilityId: 'barrage',
    abilityName: 'Smart Homing Swarm',
    abilityDesc: 'Launches 8 auto-tracking micro-missiles with glowing vapor trails',
    techniqueId: 'overcharge-lance',
    techniqueName: 'Twin Plasma Lance',
    techniqueDesc: 'High-velocity piercing plasma burst cutting through armor plates',
    techniqueCooldown: 3.6,
    overdriveName: 'Swarm Reactor Sync',
    overdriveCooldown: 13.5,
    techSkills: ['Swarm Targeting AI', 'Quad-Vent Boosters'],
    beamStyle: 'disruptor',
    abilityCooldown: 6.2,
    flightSpeed: 19.5,
    beamDps: 2.05,
    beamWidth: 0.96,
  },
];

export interface ArmorTextureSuite {
  createPanelSet: (baseHex: string, maxAniso: number) => {
    map: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  };
  carbonMap: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  dispose: () => void;
}

export function createArmorTextureSuite(maxAniso: number): ArmorTextureSuite {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // High-contrast hex carbon-fiber weave
  const cc = document.createElement('canvas');
  cc.width = 512;
  cc.height = 512;
  const cctx = cc.getContext('2d')!;
  const cb = document.createElement('canvas');
  cb.width = 512;
  cb.height = 512;
  const cbctx = cb.getContext('2d')!;

  cctx.fillStyle = '#13171d';
  cctx.fillRect(0, 0, 512, 512);
  cbctx.fillStyle = '#363636';
  cbctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 512; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      cctx.fillStyle = alt ? '#272e38' : '#101419';
      cctx.fillRect(x, y, 7, 3);
      cctx.fillStyle = alt ? '#13171d' : '#2c3440';
      cctx.fillRect(x, y + 4, 7, 3);

      cbctx.fillStyle = alt ? '#c8c8c8' : '#242424';
      cbctx.fillRect(x, y, 7, 3);
      cbctx.fillStyle = alt ? '#262626' : '#c0c0c0';
      cbctx.fillRect(x, y + 4, 7, 3);
    }
  }
  const carbonMap = track(new THREE.CanvasTexture(cc));
  carbonMap.wrapS = carbonMap.wrapT = THREE.RepeatWrapping;
  carbonMap.repeat.set(3, 3);
  carbonMap.colorSpace = THREE.SRGBColorSpace;
  carbonMap.anisotropy = Math.max(1, maxAniso);

  const carbonBump = track(new THREE.CanvasTexture(cb));
  carbonBump.wrapS = carbonBump.wrapT = THREE.RepeatWrapping;
  carbonBump.repeat.set(3, 3);

  // Machined CNC panel seams + micro-scratches + rivets
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  bctx.fillStyle = '#a4a4a4';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#404040';
  rctx.fillRect(0, 0, size, size);

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 2800; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const w = 28 + rand() * 170;
    const lum = 148 + Math.floor(rand() * 30);
    bctx.fillStyle = `rgba(${lum},${lum},${lum},0.17)`;
    bctx.fillRect(x, y, w, 1);

    const rl = 48 + Math.floor(rand() * 34);
    rctx.fillStyle = `rgba(${rl},${rl},${rl},0.22)`;
    rctx.fillRect(x, y, w, 1.4);
  }

  for (let i = 0; i < 58; i++) {
    const x1 = rand() * size;
    const y1 = rand() * size;
    const ang = rand() * Math.PI * 2;
    const len = 8 + rand() * 32;
    bctx.strokeStyle = 'rgba(36,36,36,0.48)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.moveTo(x1, y1);
    bctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    bctx.stroke();

    rctx.strokeStyle = 'rgba(18,18,18,0.52)';
    rctx.lineWidth = 1.2;
    rctx.beginPath();
    rctx.moveTo(x1, y1);
    rctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    rctx.stroke();
  }

  const seamLines: [number, number, number, number][] = [
    [0, 128, 512, 128],
    [0, 256, 512, 256],
    [0, 384, 512, 384],
    [128, 0, 128, 512],
    [256, 0, 256, 512],
    [384, 0, 384, 512],
    [0, 128, 128, 256],
    [384, 256, 512, 128],
    [128, 384, 256, 256],
    [256, 256, 384, 384],
    [0, 384, 128, 256],
    [384, 384, 512, 256],
  ];
  const drawSeam = (ctx: CanvasRenderingContext2D, color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    seamLines.forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
  };
  drawSeam(bctx, '#161616', 4.5);
  drawSeam(bctx, 'rgba(255,255,255,0.3)', 1.5);
  drawSeam(rctx, '#d8d8d8', 5.5);
  drawSeam(rctx, '#181818', 1.6);

  // Subtle recessed cooling grille lines in panel corners
  for (let i = 0; i < 4; i++) {
    bctx.fillStyle = '#202020';
    bctx.fillRect(24, 24 + i * 7, 36, 3);
    bctx.fillRect(452, 430 + i * 7, 36, 3);
  }

  for (let y = 144; y < 512; y += 128) {
    for (let x = 144; x < 512; x += 128) {
      [
        [0, 0],
        [96, 0],
        [0, 96],
        [96, 96],
      ].forEach(([ox, oy]) => {
        bctx.fillStyle = '#2c2c2c';
        bctx.beginPath();
        bctx.arc(x + ox, y + oy, 3.2, 0, Math.PI * 2);
        bctx.fill();
        rctx.fillStyle = '#a0a0a0';
        rctx.beginPath();
        rctx.arc(x + ox, y + oy, 3.6, 0, Math.PI * 2);
        rctx.fill();
      });
    }
  }

  const sharedBump = track(new THREE.CanvasTexture(bumpCanvas));
  sharedBump.wrapS = sharedBump.wrapT = THREE.RepeatWrapping;
  const sharedRough = track(new THREE.CanvasTexture(roughCanvas));
  sharedRough.wrapS = sharedRough.wrapT = THREE.RepeatWrapping;

  const panelSetCache = new Map<string, { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture }>();
  const createPanelSet = (baseHex: string, aniso: number) => {
    const cacheKey = `${baseHex}:${Math.max(1, aniso)}`;
    const cached = panelSetCache.get(cacheKey);
    if (cached) return cached;

    const mc = document.createElement('canvas');
    mc.width = size;
    mc.height = size;
    const mctx = mc.getContext('2d')!;
    mctx.fillStyle = baseHex;
    mctx.fillRect(0, 0, size, size);

    const panelShade = ['rgba(255,255,255,0.06)', 'rgba(0,0,0,0.075)', 'rgba(255,255,255,0.025)', 'rgba(0,0,0,0.04)'];
    for (let py = 0; py < 4; py++) {
      for (let px = 0; px < 4; px++) {
        mctx.fillStyle = panelShade[(px + py * 2) % panelShade.length];
        mctx.fillRect(px * 128, py * 128, 128, 128);
      }
    }
    for (let i = 0; i < 1600; i++) {
      const y = rand() * size;
      const x = rand() * size;
      const w = 18 + rand() * 130;
      mctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.065)';
      mctx.fillRect(x, y, w, 1);
    }
    drawSeam(mctx, 'rgba(0,0,0,0.56)', 4.2);
    mctx.save();
    mctx.translate(1.5, 1.5);
    drawSeam(mctx, 'rgba(255,255,255,0.18)', 1.3);
    mctx.restore();

    const map = track(new THREE.CanvasTexture(mc));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.max(1, aniso);
    const result = { map, bumpMap: sharedBump, roughnessMap: sharedRough };
    panelSetCache.set(cacheKey, result);
    return result;
  };

  return {
    createPanelSet,
    carbonMap,
    carbonBump,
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

function makeRoundedShape(pts: [number, number][]): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  return s;
}

export interface SuitArmorParts {
  undersuit: THREE.Group;
  torso: THREE.Group;
  pelvis: THREE.Group;
  helmet: THREE.Group;
  faceplate: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftGauntlet: THREE.Group;
  rightGauntlet: THREE.Group;
  leftThigh: THREE.Group;
  rightThigh: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftBoot: THREE.Group;
  rightBoot: THREE.Group;
}

// Sculpted multi-plate display armor suit with UNIQUE silhouette gear & tech per suit!
export function buildArmoredSuit(
  spec: SuitSpec,
  texSuite: ArmorTextureSuite,
  maxAniso: number,
  isSoftwareGl: boolean
): {
  group: THREE.Group;
  parts: SuitArmorParts;
  reactorMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  palmMats: THREE.MeshStandardMaterial[];
  dispose: () => void;
} {
  const group = new THREE.Group();
  const undersuitGroup = new THREE.Group();
  const torsoGroup = new THREE.Group();
  const pelvisGroup = new THREE.Group();
  group.add(undersuitGroup, torsoGroup, pelvisGroup);
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const pSet = texSuite.createPanelSet(spec.primary, maxAniso);
  const sSet = texSuite.createPanelSet(spec.secondary, maxAniso);

  // Use glossy MeshStandardMaterial instead of clearcoat MeshPhysicalMaterial so all 6 lab suits render smoothly through the open door.
  const primaryMat = track(
    new THREE.MeshStandardMaterial({
      map: pSet.map,
      bumpMap: pSet.bumpMap,
      bumpScale: 0.015,
      roughnessMap: pSet.roughnessMap,
      roughness: Math.max(0.14, spec.roughness - 0.04),
      metalness: spec.metalness,
      envMapIntensity: 1.25,
    })
  );
  const secondaryMat = track(
    new THREE.MeshStandardMaterial({
      map: sSet.map,
      bumpMap: sSet.bumpMap,
      bumpScale: 0.012,
      roughnessMap: sSet.roughnessMap,
      roughness: Math.max(0.12, spec.roughness - 0.06),
      metalness: Math.min(0.98, spec.metalness + 0.02),
      envMapIntensity: 1.3,
    })
  );
  const darkCarbonMat = track(
    new THREE.MeshStandardMaterial({
      map: texSuite.carbonMap,
      bumpMap: texSuite.carbonBump,
      bumpScale: 0.012,
      color: spec.accent,
      roughness: 0.52,
      metalness: 0.45,
    })
  );
  const chromePistonMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc2cbd6, roughness: 0.16, metalness: 0.96 })
  );
  const gunmetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.3, metalness: 0.92 })
  );
  const reactorMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: spec.reactor, emissiveIntensity: 3.6, roughness: 0.08 })
  );
  const eyeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: spec.reactor, emissiveIntensity: 3.2, roughness: 0.08 })
  );

  const palmMats: THREE.MeshStandardMaterial[] = [];
  const seg = isSoftwareGl ? 12 : 20;
  const latheSeg = isSoftwareGl ? 14 : 26;
  const extrudeOpt = (depth: number, bevel = 0.012): THREE.ExtrudeGeometryOptions => ({
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: isSoftwareGl ? 2 : 3,
    curveSegments: isSoftwareGl ? 6 : 12,
  });

  // 1. Carbon undersuit core + exposed ribbed neck tendons
  const corePts = [
    new THREE.Vector2(0.01, 0.9),
    new THREE.Vector2(0.135, 0.94),
    new THREE.Vector2(0.125, 1.08),
    new THREE.Vector2(0.145, 1.24),
    new THREE.Vector2(0.195, 1.42),
    new THREE.Vector2(0.165, 1.54),
    new THREE.Vector2(0.072, 1.59),
    new THREE.Vector2(0.064, 1.66),
  ];
  const coreMesh = new THREE.Mesh(track(new THREE.LatheGeometry(corePts, latheSeg)), darkCarbonMat);
  coreMesh.scale.set(1.06, 1.0, 0.72);
  coreMesh.castShadow = !isSoftwareGl;
  undersuitGroup.add(coreMesh);

  [-0.048, 0.048].forEach((nx) => {
    const cable = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.014, 0.14, 8)), chromePistonMat);
    cable.position.set(nx, 1.59, 0.032);
    cable.rotation.z = nx * -2.2;
    undersuitGroup.add(cable);
  });

  // 2. Sculpted Chest Cuirass & Ribbed Side Vents
  const chestShape = makeRoundedShape([
    [-0.195, 0.115],
    [-0.115, 0.175],
    [0.0, 0.135],
    [0.115, 0.175],
    [0.195, 0.115],
    [0.22, 0.0],
    [0.155, -0.145],
    [0.0, -0.195],
    [-0.155, -0.145],
    [-0.22, 0.0],
  ]);
  const chestPlate = new THREE.Mesh(track(new THREE.ExtrudeGeometry(chestShape, extrudeOpt(0.098, 0.02))), primaryMat);
  chestPlate.position.set(0, 1.37, 0.045);
  chestPlate.scale.set(1.04, 1.02, 1.0);
  chestPlate.castShadow = !isSoftwareGl;
  torsoGroup.add(chestPlate);

  [-1, 1].forEach((side) => {
    const pec = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(
        makeRoundedShape([
          [0, 0.078],
          [side * 0.145, 0.092],
          [side * 0.195, 0.015],
          [side * 0.148, -0.075],
          [side * 0.02, -0.092],
        ]),
        extrudeOpt(0.036, 0.013)
      )),
      primaryMat
    );
    pec.position.set(side * 0.018, 1.385, 0.134);
    pec.rotation.y = side * -0.18;
    pec.rotation.x = -0.08;
    torsoGroup.add(pec);

    const collarFin = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(
        makeRoundedShape([
          [0, 0],
          [side * 0.125, 0.032],
          [side * 0.145, 0.062],
          [side * 0.01, 0.035],
        ]),
        extrudeOpt(0.072, 0.008)
      )),
      secondaryMat
    );
    collarFin.position.set(side * 0.055, 1.505, 0.045);
    torsoGroup.add(collarFin);

    // Ribbed illuminated cooling vents on collarbone & waist
    const vent = new THREE.Mesh(track(new THREE.BoxGeometry(0.048, 0.011, 0.02)), reactorMat);
    vent.position.set(side * 0.132, 1.5, 0.126);
    vent.rotation.z = side * -0.22;
    torsoGroup.add(vent);

    const waistVent = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.08, 0.016)), reactorMat);
    waistVent.position.set(side * 0.148, 1.15, 0.088);
    waistVent.rotation.y = side * 0.55;
    torsoGroup.add(waistVent);

    const rib = new THREE.Mesh(track(new THREE.CylinderGeometry(0.056, 0.046, 0.19, 12)), secondaryMat);
    rib.position.set(side * 0.165, 1.24, 0.015);
    rib.scale.set(0.75, 1, 1.25);
    rib.rotation.z = side * 0.12;
    torsoGroup.add(rib);

    // Rear flight stabilizer wing pod + thruster nozzle
    const backPod = new THREE.Mesh(track(new THREE.BoxGeometry(0.125, 0.31, 0.075)), primaryMat);
    backPod.position.set(side * 0.095, 1.38, -0.132);
    backPod.rotation.y = side * 0.24;
    backPod.rotation.z = side * -0.07;
    torsoGroup.add(backPod);
    const jetNoz = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.036, 0.06, 12)), gunmetalMat);
    jetNoz.position.set(side * 0.1, 1.22, -0.16);
    jetNoz.rotation.x = 0.28;
    torsoGroup.add(jetNoz);
  });

  // Arc Reactor — shape varies by suit! (Hex for Centurion, Triangle-ish bezel for Midas, Classic Ring for others)
  const reactorGroup = new THREE.Group();
  reactorGroup.position.set(0, 1.375, 0.178);
  reactorGroup.rotation.x = -0.08;
  const rSides = spec.id === 'centurion' ? 6 : spec.id === 'stealth-ops' ? 3 : 26;
  reactorGroup.add(new THREE.Mesh(track(new THREE.TorusGeometry(0.056, 0.013, 10, rSides)), secondaryMat));
  const innerTrim = new THREE.Mesh(track(new THREE.TorusGeometry(0.039, 0.006, 8, 22)), gunmetalMat);
  innerTrim.position.z = 0.004;
  reactorGroup.add(innerTrim);
  const coreDisc = new THREE.Mesh(track(new THREE.CircleGeometry(0.036, rSides)), reactorMat);
  coreDisc.position.z = 0.006;
  reactorGroup.add(coreDisc);
  const innerRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.023, 0.004, 8, 20)), gunmetalMat);
  innerRing.position.z = 0.009;
  reactorGroup.add(innerRing);
  torsoGroup.add(reactorGroup);

  // UNIQUE SILHOUETTE HARDWARE PER SUIT!
  if (spec.id === 'mark-vii') {
    // Twin shoulder micro-missile rotary pods
    [-1, 1].forEach((side) => {
      const pod = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.09, 0.12)), secondaryMat);
      pod.position.set(side * 0.21, 1.6, -0.02);
      pod.rotation.z = side * -0.18;
      torsoGroup.add(pod);
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8)), reactorMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(side * 0.21, 1.6, 0.045);
      torsoGroup.add(cap);
    });
  } else if (spec.id === 'midas' || spec.id === 'viper') {
    // Swept aerospace dorsal wing-blades for high-altitude flight silhouette
    [-1, 1].forEach((side) => {
      const blade = new THREE.Mesh(
        track(new THREE.ExtrudeGeometry(
          makeRoundedShape([
            [0, 0],
            [side * 0.26, 0.22],
            [side * 0.34, 0.08],
            [side * 0.08, -0.16],
          ]),
          extrudeOpt(0.018, 0.005)
        )),
        spec.id === 'midas' ? secondaryMat : primaryMat
      );
      blade.position.set(side * 0.12, 1.44, -0.17);
      blade.rotation.y = side * -0.45;
      torsoGroup.add(blade);
    });
  } else if (spec.id === 'centurion') {
    // Reinforced Aegis shoulder emitter pylons
    [-1, 1].forEach((side) => {
      const pylon = new THREE.Mesh(track(new THREE.BoxGeometry(0.075, 0.16, 0.16)), secondaryMat);
      pylon.position.set(side * 0.295, 1.56, 0.0);
      pylon.rotation.z = side * -0.26;
      torsoGroup.add(pylon);
      const glow = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.032, 0.11)), reactorMat);
      glow.position.set(side * 0.305, 1.61, 0.02);
      torsoGroup.add(glow);
    });
  } else if (spec.id === 'stealth-ops') {
    // Faceted stealth radar-deflecting shoulder fins
    [-1, 1].forEach((side) => {
      const sFin = new THREE.Mesh(track(new THREE.ConeGeometry(0.09, 0.28, 4)), primaryMat);
      sFin.position.set(side * 0.25, 1.58, -0.05);
      sFin.rotation.z = side * -0.65;
      sFin.rotation.x = -0.35;
      torsoGroup.add(sFin);
    });
  }

  for (let i = 0; i < 4; i++) {
    const abW = 0.148 - i * 0.014;
    const ab = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(
        makeRoundedShape([
          [-abW, 0.026],
          [0, 0.014],
          [abW, 0.026],
          [abW * 0.85, -0.022],
          [0, -0.035],
          [-abW * 0.85, -0.022],
        ]),
        extrudeOpt(0.056, 0.008)
      )),
      i % 2 === 0 ? secondaryMat : primaryMat
    );
    ab.position.set(0, 1.215 - i * 0.064, 0.072 - i * 0.005);
    torsoGroup.add(ab);
  }

  for (let i = 0; i < 5; i++) {
    const vert = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.044, 0.05)), secondaryMat);
    vert.position.set(0, 1.44 - i * 0.088, -0.148 + i * 0.005);
    torsoGroup.add(vert);
  }

  const collarRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.09, 0.016, 10, 22)), secondaryMat);
  collarRing.rotation.x = Math.PI / 2 + 0.12;
  collarRing.position.set(0, 1.565, 0.0);
  torsoGroup.add(collarRing);

  // 3. Sculpted Helmet & Faceplate (separated for hinged suit-up animation)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.71, 0.015);
  const craniumPts = [
    new THREE.Vector2(0.01, -0.11),
    new THREE.Vector2(0.075, -0.095),
    new THREE.Vector2(0.105, -0.03),
    new THREE.Vector2(0.112, 0.04),
    new THREE.Vector2(0.096, 0.105),
    new THREE.Vector2(0.056, 0.142),
    new THREE.Vector2(0.005, 0.15),
  ];
  const cranium = new THREE.Mesh(track(new THREE.LatheGeometry(craniumPts, latheSeg)), primaryMat);
  cranium.scale.set(0.92, 1.0, 1.12);
  cranium.castShadow = !isSoftwareGl;
  headGroup.add(cranium);

  const faceplateGroup = new THREE.Group();
  const faceplate = new THREE.Mesh(
    track(new THREE.ExtrudeGeometry(
      makeRoundedShape([
        [-0.068, 0.095],
        [0.0, 0.108],
        [0.068, 0.095],
        [0.082, 0.018],
        [0.062, -0.078],
        [0.032, -0.11],
        [-0.032, -0.11],
        [-0.062, -0.078],
        [-0.082, 0.018],
      ]),
      extrudeOpt(0.036, 0.011)
    )),
    secondaryMat
  );
  faceplate.position.set(0, -0.005, 0.086);
  faceplate.rotation.x = 0.06;
  faceplateGroup.add(faceplate);

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(track(new THREE.BoxGeometry(0.044, spec.id === 'stealth-ops' ? 0.008 : 0.012, 0.014)), eyeMat);
    eye.position.set(side * 0.036, 0.03, 0.13);
    eye.rotation.z = side * 0.16;
    eye.rotation.y = side * -0.18;
    faceplateGroup.add(eye);
    const brow = new THREE.Mesh(track(new THREE.BoxGeometry(0.052, 0.014, 0.024)), primaryMat);
    brow.position.set(side * 0.037, 0.044, 0.125);
    brow.rotation.z = side * 0.2;
    faceplateGroup.add(brow);
    const ear = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.034, 0.028, 16)), secondaryMat);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(side * 0.102, 0.008, 0.0);
    headGroup.add(ear);
  });
  const mouthSlit = new THREE.Mesh(track(new THREE.BoxGeometry(0.058, 0.009, 0.012)), darkCarbonMat);
  mouthSlit.position.set(0, -0.064, 0.127);
  faceplateGroup.add(mouthSlit);
  const crest = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.032, 0.168)), secondaryMat);
  crest.position.set(0, 0.132, -0.005);
  crest.rotation.x = 0.08;
  headGroup.add(crest);
  headGroup.add(faceplateGroup);
  group.add(headGroup);

  // 4. Pelvis
  const pelvis = new THREE.Mesh(
    track(new THREE.ExtrudeGeometry(
      makeRoundedShape([
        [-0.145, 0.065],
        [0.145, 0.065],
        [0.095, -0.095],
        [0.0, -0.132],
        [-0.095, -0.095],
      ]),
      extrudeOpt(0.14, 0.015)
    )),
    primaryMat
  );
  pelvis.position.set(0, 0.92, -0.06);
  pelvisGroup.add(pelvis);

  // 5. Arms with bicep trim rings & elbow hydraulics
  const armShParts: THREE.Group[] = [];
  const armGauntletParts: THREE.Group[] = [];
  [-1, 1].forEach((side) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.275, 1.46, 0.0);
    armGroup.rotation.z = side * -0.12;

    const shoulderPart = new THREE.Group();
    shoulderPart.add(new THREE.Mesh(track(new THREE.SphereGeometry(0.068, seg, 12)), darkCarbonMat));

    const pauldron = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.118, seg, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      primaryMat
    );
    pauldron.position.set(side * 0.015, 0.03, 0);
    pauldron.scale.set(1.02, 0.95, 1.12);
    pauldron.rotation.z = side * -0.35;
    pauldron.castShadow = !isSoftwareGl;
    shoulderPart.add(pauldron);

    const pauldronTrim = new THREE.Mesh(track(new THREE.TorusGeometry(0.109, 0.012, 8, 20)), secondaryMat);
    pauldronTrim.position.set(side * 0.034, -0.01, 0);
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.rotation.y = side * -0.35;
    shoulderPart.add(pauldronTrim);

    const bicepPts = [
      new THREE.Vector2(0.048, -0.25),
      new THREE.Vector2(0.062, -0.14),
      new THREE.Vector2(0.068, -0.04),
      new THREE.Vector2(0.056, 0.01),
    ];
    const bicep = new THREE.Mesh(track(new THREE.LatheGeometry(bicepPts, latheSeg)), secondaryMat);
    bicep.position.set(side * 0.018, -0.06, 0);
    bicep.scale.set(0.95, 1, 1.08);
    shoulderPart.add(bicep);

    const elbow = new THREE.Mesh(track(new THREE.CylinderGeometry(0.046, 0.046, 0.09, 14)), gunmetalMat);
    elbow.rotation.z = Math.PI / 2;
    elbow.position.set(side * 0.02, -0.32, 0.005);
    shoulderPart.add(elbow);
    armGroup.add(shoulderPart);
    armShParts.push(shoulderPart);

    const forearmGroup = new THREE.Group();
    forearmGroup.position.set(side * 0.02, -0.32, 0.005);
    forearmGroup.rotation.x = -0.22;

    const gaunPts = [
      new THREE.Vector2(0.044, -0.27),
      new THREE.Vector2(0.059, -0.14),
      new THREE.Vector2(0.068, -0.02),
      new THREE.Vector2(0.053, 0.02),
    ];
    const gauntlet = new THREE.Mesh(track(new THREE.LatheGeometry(gaunPts, latheSeg)), primaryMat);
    gauntlet.scale.set(0.94, 1, 1.1);
    forearmGroup.add(gauntlet);

    const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.22, 0.038)), secondaryMat);
    fin.position.set(side * 0.054, -0.11, -0.012);
    forearmGroup.add(fin);

    // Twin wrist micro-missile tubes on Viper Emerald
    if (spec.id === 'viper') {
      const mPod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8)), chromePistonMat);
      mPod.position.set(side * 0.062, -0.08, 0.028);
      forearmGroup.add(mPod);
    }

    const wrist = new THREE.Mesh(track(new THREE.TorusGeometry(0.046, 0.009, 8, 16)), secondaryMat);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.y = -0.265;
    forearmGroup.add(wrist);

    const palm = new THREE.Mesh(track(new THREE.BoxGeometry(0.058, 0.088, 0.042)), primaryMat);
    palm.position.set(0, -0.315, 0.008);
    forearmGroup.add(palm);

    const pMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: spec.reactor, emissiveIntensity: 2.5 }));
    palmMats.push(pMat);
    const pEmitter = new THREE.Mesh(track(new THREE.CircleGeometry(0.016, 14)), pMat);
    pEmitter.rotation.y = side * -Math.PI / 2;
    pEmitter.position.set(side * -0.031, -0.318, 0.012);
    forearmGroup.add(pEmitter);

    for (let f = 0; f < 4; f++) {
      const fMesh = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0085, 0.048, 4, 8)), secondaryMat);
      fMesh.position.set(side * -0.012, -0.38, -0.018 + f * 0.017);
      fMesh.rotation.z = side * 0.22;
      forearmGroup.add(fMesh);
    }
    armGroup.add(forearmGroup);
    armGauntletParts.push(forearmGroup);
    group.add(armGroup);
  });

  // 6. Legs with Ankle Hydraulic Pistons & Boot Thrusters
  const legThighParts: THREE.Group[] = [];
  const legShinParts: THREE.Group[] = [];
  const legBootParts: THREE.Group[] = [];
  [-1, 1].forEach((side) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.118, 0.86, 0);
    legGroup.rotation.z = side * -0.035;

    const thighGroup = new THREE.Group();
    thighGroup.add(new THREE.Mesh(track(new THREE.SphereGeometry(0.072, seg, 12)), darkCarbonMat));

    const hipGuard = new THREE.Mesh(track(new THREE.BoxGeometry(0.046, 0.16, 0.145)), secondaryMat);
    hipGuard.position.set(side * 0.088, 0.01, 0);
    hipGuard.rotation.z = side * -0.14;
    thighGroup.add(hipGuard);

    const thighPts = [
      new THREE.Vector2(0.064, -0.38),
      new THREE.Vector2(0.08, -0.22),
      new THREE.Vector2(0.095, -0.06),
      new THREE.Vector2(0.082, 0.02),
    ];
    const thigh = new THREE.Mesh(track(new THREE.LatheGeometry(thighPts, latheSeg)), primaryMat);
    thigh.scale.set(0.95, 1, 1.08);
    thighGroup.add(thigh);

    const thighPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.086, 0.28, 0.038)), secondaryMat);
    thighPlate.position.set(0, -0.17, 0.088);
    thighPlate.rotation.x = 0.08;
    thighGroup.add(thighPlate);
    legGroup.add(thighGroup);
    legThighParts.push(thighGroup);

    const shinGroup = new THREE.Group();
    const knee = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(
        makeRoundedShape([
          [-0.048, 0.062],
          [0.048, 0.062],
          [0.058, 0.0],
          [0.034, -0.068],
          [-0.034, -0.068],
          [-0.058, 0.0],
        ]),
        extrudeOpt(0.038, 0.01)
      )),
      secondaryMat
    );
    knee.position.set(0, -0.4, 0.066);
    shinGroup.add(knee);

    const calfPts = [
      new THREE.Vector2(0.056, -0.78),
      new THREE.Vector2(0.072, -0.62),
      new THREE.Vector2(0.084, -0.48),
      new THREE.Vector2(0.068, -0.41),
    ];
    const calf = new THREE.Mesh(track(new THREE.LatheGeometry(calfPts, latheSeg)), primaryMat);
    calf.scale.set(0.94, 1, 1.12);
    shinGroup.add(calf);

    const calfFin = new THREE.Mesh(track(new THREE.BoxGeometry(0.044, 0.26, 0.05)), secondaryMat);
    calfFin.position.set(0, -0.57, -0.082);
    calfFin.rotation.x = -0.1;
    shinGroup.add(calfFin);
    legGroup.add(shinGroup);
    legShinParts.push(shinGroup);

    const bootGroup = new THREE.Group();
    // Chrome ankle hydraulic pistons
    [-0.042, 0.042].forEach((px) => {
      const piston = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8)), chromePistonMat);
      piston.position.set(px, -0.74, -0.056);
      piston.rotation.x = 0.24;
      bootGroup.add(piston);
    });

    const bootBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.118, 0.072, 0.25)), primaryMat);
    bootBase.position.set(0, -0.824, 0.045);
    bootGroup.add(bootBase);

    const toeCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.058, 12, 10)), secondaryMat);
    toeCap.scale.set(1.0, 0.62, 1.25);
    toeCap.position.set(0, -0.824, 0.145);
    bootGroup.add(toeCap);

    const sole = new THREE.Mesh(track(new THREE.BoxGeometry(0.128, 0.022, 0.285)), darkCarbonMat);
    sole.position.set(0, -0.849, 0.052);
    bootGroup.add(sole);
    legGroup.add(bootGroup);
    legBootParts.push(bootGroup);

    group.add(legGroup);
  });

  return {
    group,
    parts: {
      undersuit: undersuitGroup,
      torso: torsoGroup,
      pelvis: pelvisGroup,
      helmet: headGroup,
      faceplate: faceplateGroup,
      leftShoulder: armShParts[0],
      rightShoulder: armShParts[1],
      leftGauntlet: armGauntletParts[0],
      rightGauntlet: armGauntletParts[1],
      leftThigh: legThighParts[0],
      rightThigh: legThighParts[1],
      leftShin: legShinParts[0],
      rightShin: legShinParts[1],
      leftBoot: legBootParts[0],
      rightBoot: legBootParts[1],
    },
    reactorMat,
    eyeMat,
    palmMats,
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

export interface FirstPersonHandsRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftWristPivot: THREE.Group;
  rightWristPivot: THREE.Group;
  leftRepulsorMat: THREE.MeshStandardMaterial;
  rightRepulsorMat: THREE.MeshStandardMaterial;
  leftMuzzlePos: THREE.Object3D;
  rightMuzzlePos: THREE.Object3D;
  aegisShield: THREE.Mesh;
  muzzleLight: THREE.PointLight;
  setStealthCloak: (cloaked: boolean) => void;
  applySuit: (spec: SuitSpec) => void;
  dispose: () => void;
}

export function buildFirstPersonHands(
  texSuite: ArmorTextureSuite,
  maxAniso: number
): FirstPersonHandsRig {
  const root = new THREE.Group();
  root.visible = false;
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const pSet = texSuite.createPanelSet(ARMOR_SUITS[0].primary, maxAniso);
  const sSet = texSuite.createPanelSet(ARMOR_SUITS[0].secondary, maxAniso);
  const texCache = new Map<string, THREE.CanvasTexture>();
  const getMap = (hex: string): THREE.CanvasTexture => {
    const existing = texCache.get(hex);
    if (existing) return existing;
    const set = texSuite.createPanelSet(hex, maxAniso);
    texCache.set(hex, set.map);
    return set.map;
  };
  texCache.set(ARMOR_SUITS[0].primary, pSet.map);
  texCache.set(ARMOR_SUITS[0].secondary, sSet.map);
  // Pre-cache all suit colors up front so finishing Suit-Up never stalls generating CanvasTextures.
  ARMOR_SUITS.forEach((s) => {
    getMap(s.primary);
    getMap(s.secondary);
  });

  const primaryMat = track(
    new THREE.MeshStandardMaterial({
      map: pSet.map,
      bumpMap: pSet.bumpMap,
      bumpScale: 0.014,
      roughnessMap: pSet.roughnessMap,
      roughness: 0.16,
      metalness: 0.93,
      envMapIntensity: 1.25,
      transparent: true,
      opacity: 1.0,
    })
  );
  const secondaryMat = track(
    new THREE.MeshStandardMaterial({
      map: sSet.map,
      bumpMap: sSet.bumpMap,
      bumpScale: 0.012,
      roughnessMap: sSet.roughnessMap,
      roughness: 0.14,
      metalness: 0.96,
      envMapIntensity: 1.3,
      transparent: true,
      opacity: 1.0,
    })
  );
  const carbonMat = track(
    new THREE.MeshStandardMaterial({
      map: texSuite.carbonMap,
      bumpMap: texSuite.carbonBump,
      bumpScale: 0.012,
      color: 0x262d37,
      roughness: 0.56,
      metalness: 0.35,
      transparent: true,
      opacity: 1.0,
    })
  );
  const chromePistonMat = track(
    new THREE.MeshStandardMaterial({ color: 0xbac4d0, roughness: 0.16, metalness: 0.96, transparent: true, opacity: 1.0 })
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.35, metalness: 0.88, transparent: true, opacity: 1.0 })
  );

  const bevelOpt = (depth: number, b = 0.0045): THREE.ExtrudeGeometryOptions => ({
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b * 0.85,
    bevelSegments: 2,
    curveSegments: 6,
  });

  const makeGauntlet = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.28, -0.22, -0.34);

    const sleevePts = [
      new THREE.Vector2(0.036, -0.02),
      new THREE.Vector2(0.044, 0.09),
      new THREE.Vector2(0.054, 0.22),
      new THREE.Vector2(0.058, 0.32),
    ];
    const sleeve = new THREE.Mesh(track(new THREE.LatheGeometry(sleevePts, 20)), carbonMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.scale.set(1.06, 1.0, 0.86);
    arm.add(sleeve);

    const topArmor = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(
        makeRoundedShape([
          [-0.04, 0],
          [0.04, 0],
          [0.055, 0.16],
          [0.06, 0.29],
          [-0.06, 0.29],
          [-0.055, 0.16],
        ]),
        bevelOpt(0.022, 0.006)
      )),
      primaryMat
    );
    topArmor.rotation.x = Math.PI / 2;
    topArmor.position.set(0, 0.042, 0.0);
    arm.add(topArmor);

    const spine = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(
        makeRoundedShape([
          [-0.022, 0.02],
          [0.022, 0.02],
          [0.03, 0.26],
          [0.0, 0.29],
          [-0.03, 0.26],
        ]),
        bevelOpt(0.015, 0.004)
      )),
      secondaryMat
    );
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, 0.056, 0.0);
    arm.add(spine);

    [-1, 1].forEach((s) => {
      const sideBracer = new THREE.Mesh(
        track(new THREE.ExtrudeGeometry(
          makeRoundedShape([
            [-0.014, 0.01],
            [0.014, 0.01],
            [0.022, 0.26],
            [-0.018, 0.26],
          ]),
          bevelOpt(0.042, 0.005)
        )),
        s === side ? primaryMat : secondaryMat
      );
      sideBracer.rotation.x = Math.PI / 2;
      sideBracer.rotation.y = s * 0.2;
      sideBracer.position.set(s * 0.046, 0.022, 0.0);
      arm.add(sideBracer);

      const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0042, 0.0042, 0.14, 10)), chromePistonMat);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(s * 0.038, -0.022, 0.065);
      arm.add(rod);
    });

    const stripMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x5eeaff, emissiveIntensity: 2.6 }));
    const wristVent = new THREE.Mesh(track(new THREE.BoxGeometry(0.038, 0.005, 0.012)), stripMat);
    wristVent.position.set(0, 0.059, 0.025);
    arm.add(wristVent);

    const wristPivot = new THREE.Group();
    wristPivot.position.set(0, 0.0, -0.01);

    const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.036, 0.0075, 10, 22)), secondaryMat);
    cuff.scale.set(1.12, 0.85, 1.0);
    wristPivot.add(cuff);

    const palmShape = makeRoundedShape([
      [-0.032, 0.0],
      [0.032, 0.0],
      [0.044, 0.042],
      [0.042, 0.088],
      [-0.042, 0.088],
      [-0.044, 0.042],
    ]);
    const palmCore = new THREE.Mesh(track(new THREE.ExtrudeGeometry(palmShape, bevelOpt(0.018, 0.003))), carbonMat);
    palmCore.rotation.x = -Math.PI / 2;
    palmCore.position.set(0, -0.009, 0);
    wristPivot.add(palmCore);

    const dorsalShield = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(
        makeRoundedShape([
          [-0.028, 0.008],
          [0.028, 0.008],
          [0.041, 0.045],
          [0.038, 0.082],
          [-0.038, 0.082],
          [-0.041, 0.045],
        ]),
        bevelOpt(0.009, 0.004)
      )),
      primaryMat
    );
    dorsalShield.rotation.x = -Math.PI / 2;
    dorsalShield.position.set(0, -0.02, 0);
    wristPivot.add(dorsalShield);

    const palmTrim = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(
        makeRoundedShape([
          [-0.031, 0.01],
          [0.031, 0.01],
          [0.04, 0.048],
          [0.039, 0.08],
          [-0.039, 0.08],
          [-0.04, 0.048],
        ]),
        bevelOpt(0.006, 0.003)
      )),
      secondaryMat
    );
    palmTrim.rotation.x = -Math.PI / 2;
    palmTrim.position.set(0, 0.011, 0);
    wristPivot.add(palmTrim);

    const emitterGroup = new THREE.Group();
    emitterGroup.position.set(0, 0.021, -0.046);
    emitterGroup.rotation.x = -Math.PI / 2;
    emitterGroup.add(new THREE.Mesh(track(new THREE.TorusGeometry(0.022, 0.0052, 10, 24)), secondaryMat));
    const innerCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.017, 0.003, 8, 20)), darkMetalMat);
    innerCollar.position.z = -0.001;
    emitterGroup.add(innerCollar);
    const repulsorMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x5eeaff, emissiveIntensity: 3.0, roughness: 0.06 })
    );
    const core = new THREE.Mesh(track(new THREE.CircleGeometry(0.016, 20)), repulsorMat);
    core.position.z = -0.0015;
    emitterGroup.add(core);
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.003, 0.008, 0.003)), darkMetalMat);
      fin.position.set(Math.cos(ang) * 0.013, Math.sin(ang) * 0.013, 0.001);
      fin.rotation.z = ang + Math.PI / 2;
      emitterGroup.add(fin);
    }
    const muzzlePos = new THREE.Object3D();
    muzzlePos.position.set(0, 0, 0.032);
    emitterGroup.add(muzzlePos);
    wristPivot.add(emitterGroup);

    const fingerSpecs = [
      { x: side * -0.031, len: [0.028, 0.022, 0.017], w: 0.014, curl: [0.22, 0.34, 0.3] },
      { x: side * -0.011, len: [0.032, 0.024, 0.018], w: 0.0145, curl: [0.18, 0.3, 0.28] },
      { x: side * 0.01, len: [0.029, 0.022, 0.016], w: 0.0138, curl: [0.25, 0.36, 0.32] },
      { x: side * 0.029, len: [0.023, 0.018, 0.014], w: 0.012, curl: [0.3, 0.42, 0.36] },
    ];
    fingerSpecs.forEach((f, idx) => {
      const fRoot = new THREE.Group();
      fRoot.position.set(f.x, 0.0, -0.09);
      fRoot.rotation.y = (idx - 1.5) * -0.05 * side;
      const knuck = new THREE.Mesh(track(new THREE.CylinderGeometry(f.w * 0.56, f.w * 0.56, f.w * 0.96, 10)), secondaryMat);
      knuck.rotation.z = Math.PI / 2;
      fRoot.add(knuck);

      let parent: THREE.Object3D = fRoot;
      f.len.forEach((segLen, sIdx) => {
        const segPivot = new THREE.Group();
        segPivot.position.set(0, 0, sIdx === 0 ? 0 : -f.len[sIdx - 1]);
        segPivot.rotation.x = f.curl[sIdx];
        const padW = f.w * (1 - sIdx * 0.1);
        const coreB = new THREE.Mesh(track(new THREE.BoxGeometry(padW * 0.86, padW * 0.72, segLen)), carbonMat);
        coreB.position.set(0, 0, -segLen / 2);
        segPivot.add(coreB);
        const plate = new THREE.Mesh(
          track(new THREE.BoxGeometry(padW, padW * 0.42, segLen * 0.92)),
          sIdx === 1 ? secondaryMat : primaryMat
        );
        plate.position.set(0, -padW * 0.28, -segLen / 2);
        segPivot.add(plate);
        if (sIdx < 2) {
          const pin = new THREE.Mesh(track(new THREE.CylinderGeometry(padW * 0.34, padW * 0.34, padW * 1.02, 8)), darkMetalMat);
          pin.rotation.z = Math.PI / 2;
          pin.position.set(0, 0, -segLen);
          segPivot.add(pin);
        }
        parent.add(segPivot);
        parent = segPivot;
      });
      wristPivot.add(fRoot);
    });

    const thumbRoot = new THREE.Group();
    thumbRoot.position.set(side * -0.044, 0.008, -0.036);
    thumbRoot.rotation.set(0.28, side * 0.68, side * -0.35);
    const tBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.018, 0.032)), primaryMat);
    tBase.position.z = -0.014;
    thumbRoot.add(tBase);
    const tMidPivot = new THREE.Group();
    tMidPivot.position.set(0, 0, -0.03);
    tMidPivot.rotation.set(0.22, side * -0.22, 0);
    const tMid = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, 0.015, 0.026)), secondaryMat);
    tMid.position.z = -0.013;
    tMidPivot.add(tMid);
    const tTip = new THREE.Mesh(track(new THREE.BoxGeometry(0.014, 0.013, 0.02)), primaryMat);
    tTip.position.set(0, 0.003, -0.034);
    tTip.rotation.x = 0.28;
    tMidPivot.add(tTip);
    thumbRoot.add(tMidPivot);
    wristPivot.add(thumbRoot);

    arm.add(wristPivot);
    return { arm, wristPivot, repulsorMat, stripMat, muzzlePos };
  };

  const left = makeGauntlet(-1);
  const right = makeGauntlet(1);
  root.add(left.arm, right.arm);

  const shieldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7fd4ff,
      emissive: 0x3ba8ff,
      emissiveIntensity: 1.6,
      transparent: true,
      opacity: 0.36,
      roughness: 0.12,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const aegisShield = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.92, 0.92, 1.0, 6, 1, true, -0.78, 1.56)),
    shieldMat
  );
  aegisShield.position.set(0, -0.05, -0.88);
  aegisShield.rotation.y = Math.PI;
  aegisShield.visible = false;
  root.add(aegisShield);

  // muzzleLight is returned to RoomCanvas and attached directly to `camera` (outside `root`)
  // so toggling `hands.root.visible` after Suit-Up never changes NUM_POINT_LIGHTS or recompiles shaders!
  const muzzleLight = new THREE.PointLight(0x5eeaff, 0, 12.0, 2);
  muzzleLight.position.set(0.24, -0.1, -0.72);

  const setStealthCloak = (cloaked: boolean) => {
    const op = cloaked ? 0.28 : 1.0;
    primaryMat.opacity = op;
    secondaryMat.opacity = op;
    carbonMat.opacity = op;
    chromePistonMat.opacity = op;
    darkMetalMat.opacity = op;
  };

  const applySuit = (spec: SuitSpec) => {
    setStealthCloak(false);
    primaryMat.map = getMap(spec.primary);
    primaryMat.metalness = spec.metalness;
    primaryMat.roughness = Math.max(0.14, spec.roughness - 0.04);

    secondaryMat.map = getMap(spec.secondary);
    secondaryMat.metalness = Math.min(0.99, spec.metalness + 0.03);
    secondaryMat.roughness = Math.max(0.11, spec.roughness - 0.06);

    carbonMat.color.setHex(spec.accent);
    left.repulsorMat.emissive.setHex(spec.reactor);
    right.repulsorMat.emissive.setHex(spec.reactor);
    left.stripMat.emissive.setHex(spec.reactor);
    right.stripMat.emissive.setHex(spec.reactor);
    muzzleLight.color.setHex(spec.reactor);
  };

  return {
    root,
    leftArm: left.arm,
    rightArm: right.arm,
    leftWristPivot: left.wristPivot,
    rightWristPivot: right.wristPivot,
    leftRepulsorMat: left.repulsorMat,
    rightRepulsorMat: right.repulsorMat,
    leftMuzzlePos: left.muzzlePos,
    rightMuzzlePos: right.muzzlePos,
    aegisShield,
    muzzleLight,
    setStealthCloak,
    applySuit,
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
