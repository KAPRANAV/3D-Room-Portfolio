import * as THREE from 'three';
import { fbm2D } from './graphicsQuality';

export interface GrassSystemRefs {
  group: THREE.Group;
  bladeCount: number;
  update: (
    elapsed: number,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    fog: THREE.Fog | THREE.FogExp2 | null,
    windStrength?: number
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

/**
 * Builds a multi-blade clump of tapered, gracefully curved 3D grass blades
 * with per-vertex height (aHeight) for GPU wind sway, root AO, and tip translucency.
 */
function createCurvedGrassClumpGeometry(
  bladesPerClump: number,
  segments: number,
  baseWidth: number,
  baseHeight: number,
  spread: number,
  seed: number
): THREE.BufferGeometry {
  const rand = mulberry32(seed);
  const positions: number[] = [];
  const normals: number[] = [];
  const heights: number[] = [];
  const phases: number[] = [];
  const indices: number[] = [];

  let vOffset = 0;

  for (let b = 0; b < bladesPerClump; b++) {
    const yaw = (b / bladesPerClump) * Math.PI * 2 + (rand() - 0.5) * 0.9;
    const ox = (rand() - 0.5) * spread;
    const oz = (rand() - 0.5) * spread;
    const h = baseHeight * (0.72 + rand() * 0.62);
    const w = baseWidth * (0.8 + rand() * 0.45);
    const lean = (0.28 + rand() * 0.48) * h;
    const twist = (rand() - 0.5) * 0.25;
    const phase = rand() * Math.PI * 2;

    const dirX = Math.cos(yaw);
    const dirZ = Math.sin(yaw);
    const sideX = -dirZ;
    const sideZ = dirX;

    for (let s = 0; s <= segments; s++) {
      const t = s / segments; // 0 = root, 1 = tip
      const curve = t * t * lean;
      const y = h * (t - 0.12 * t * t * t);
      const cx = ox + dirX * curve;
      const cz = oz + dirZ * curve;

      // Slight twist along the blade for realistic anisotropic light catch
      const cs = Math.cos(twist * t);
      const sn = Math.sin(twist * t);
      const tx = sideX * cs + dirX * sn;
      const tz = sideZ * cs + dirZ * sn;

      // Smooth upward-angled normal (gives soft natural shading & avoids flat harsh flips)
      const nx = -dirX * (0.45 + 0.35 * t);
      const ny = 0.85 - 0.32 * t;
      const nz = -dirZ * (0.45 + 0.35 * t);
      const nLen = Math.hypot(nx, ny, nz) || 1;

      if (s === segments) {
        // Tapered single vertex tip
        positions.push(cx, y, cz);
        normals.push(nx / nLen, ny / nLen, nz / nLen);
        heights.push(1.0);
        phases.push(phase);
      } else {
        const taper = Math.pow(1.0 - t, 0.72);
        const hw = w * 0.5 * taper;
        positions.push(cx - tx * hw, y, cz - tz * hw);
        normals.push(nx / nLen, ny / nLen, nz / nLen);
        heights.push(t);
        phases.push(phase);

        positions.push(cx + tx * hw, y, cz + tz * hw);
        normals.push(nx / nLen, ny / nLen, nz / nLen);
        heights.push(t);
        phases.push(phase);
      }
    }

    for (let s = 0; s < segments - 1; s++) {
      const i0 = vOffset + s * 2;
      const i1 = i0 + 1;
      const i2 = i0 + 2;
      const i3 = i0 + 3;
      indices.push(i0, i1, i3, i0, i3, i2);
    }
    const lastBase = vOffset + (segments - 1) * 2;
    const tipIdx = lastBase + 2;
    indices.push(lastBase, lastBase + 1, tipIdx);
    vOffset = tipIdx + 1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('aHeight', new THREE.Float32BufferAttribute(heights, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  geo.setIndex(indices);
  return geo;
}

const GRASS_VERT = /* glsl */ `
  attribute float aHeight;
  attribute float aPhase;

  uniform float uTime;
  uniform float uWindStrength;
  uniform float uFadeStart;
  uniform float uFadeEnd;

  varying float vHeight;
  varying vec3 vColor;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying float vDistFade;

  void main() {
    vHeight = aHeight;
    #ifdef USE_INSTANCING_COLOR
      vColor = instanceColor;
    #else
      vColor = vec3(0.32, 0.42, 0.20);
    #endif

    vec4 instPos = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 localPos = position;

    // Traveling multi-frequency wind gusts synchronized across the meadow
    float wavePrimary = sin(instPos.x * 0.34 + instPos.z * 0.24 - uTime * 1.65);
    float waveGust = sin(instPos.x * 0.14 - instPos.z * 0.19 - uTime * 0.85) * 0.5 + 0.5;
    float flutter = sin(uTime * 3.4 + aPhase + instPos.x * 1.9 + instPos.z * 1.7) * 0.22;
    float bend = aHeight * aHeight;
    float wind = (wavePrimary * (0.55 + waveGust * 0.85) + flutter) * uWindStrength * bend;

    localPos.x += wind * 0.16;
    localPos.z += wind * 0.095;
    localPos.y -= abs(wind) * 0.055;

    vec4 worldPos = modelMatrix * instanceMatrix * vec4(localPos, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);

    float dist = distance(cameraPosition, worldPos.xyz);
    vDistFade = 1.0 - smoothstep(uFadeStart, uFadeEnd, dist);

    // Gently shrink blades down right at max LOD distance to eliminate pop
    worldPos.y = mix(instPos.y, worldPos.y, smoothstep(0.0, 0.35, vDistFade));

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GRASS_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uHemiSky;
  uniform vec3 uHemiGround;
  uniform float uSunIntensity;
  uniform float uHemiIntensity;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying float vHeight;
  varying vec3 vColor;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying float vDistFade;

  void main() {
    if (vDistFade < 0.02) discard;

    // Ground-contact Ambient Occlusion darkening at root + vibrant sunlit meadow-gold tips
    float ao = mix(0.42, 1.0, smoothstep(0.0, 0.62, vHeight));
    vec3 rootCol = vColor * vec3(0.42, 0.56, 0.34);
    vec3 midCol = vColor * vec3(1.02, 1.16, 0.78);
    vec3 tipCol = mix(vColor * vec3(1.28, 1.32, 0.88), vec3(0.72, 0.68, 0.34), 0.24);
    vec3 albedo = mix(rootCol, mix(midCol, tipCol, smoothstep(0.38, 0.96, vHeight)), smoothstep(0.06, 0.55, vHeight));

    vec3 n = normalize(gl_FrontFacing ? vNormalW : -vNormalW);
    vec3 sunD = normalize(uSunDir);
    vec3 viewD = normalize(cameraPosition - vWorldPos);

    // Soft wrapped diffuse lighting + richer sky hemisphere bounce
    float wrapNdl = clamp((dot(n, sunD) + 0.55) / 1.55, 0.0, 1.0);
    float hemiMix = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 hemiLight = mix(uHemiGround, uHemiSky, hemiMix) * uHemiIntensity * 0.92;
    vec3 directLight = uSunColor * wrapNdl * clamp(uSunIntensity * 0.44, 0.14, 1.28);

    // Natural backlit subsurface translucency through thin sunlit grass tips
    float backScatter = pow(clamp(dot(viewD, -sunD), 0.0, 1.0), 2.6) * (0.25 + vHeight * 0.85) * 0.82;
    vec3 sss = uSunColor * vec3(0.96, 1.04, 0.54) * backScatter * clamp(uSunIntensity * 0.38, 0.0, 1.0);

    vec3 col = (albedo * (hemiLight + directLight) + sss) * ao;

    // Match scene FogExp2 seamlessly so far grass melts into the misty valley
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(uFogDensity * camDist, 2.0));
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export interface RealisticGrassOptions {
  nearCount: number;
  midCount: number;
  getGroundHeight: (x: number, z: number) => number;
}

/**
 * High-performance procedural grass system using 2 LOD InstancedMesh layers:
 * - Near hero clumps (4 curved 5-segment blades each, rich density near window & pasture)
 * - Mid-range fill clumps (3 curved 3-segment blades each, smooth distance fade)
 */
export function buildRealisticGrass(opts: RealisticGrassOptions): GrassSystemRefs {
  const { nearCount, midCount, getGroundHeight } = opts;
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const sharedUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.95 },
    uSunDir: { value: new THREE.Vector3(-0.85, 0.42, 0.16).normalize() },
    uSunColor: { value: new THREE.Color(0xffe0b2) },
    uHemiSky: { value: new THREE.Color(0xc2d5ed) },
    uHemiGround: { value: new THREE.Color(0x4f4432) },
    uSunIntensity: { value: 2.3 },
    uHemiIntensity: { value: 0.72 },
    uFogColor: { value: new THREE.Color(0xd8c6b8) },
    uFogDensity: { value: 0.0022 },
  };

  const nearMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        ...sharedUniforms,
        uFadeStart: { value: 18.0 },
        uFadeEnd: { value: 28.0 },
      },
      vertexShader: GRASS_VERT,
      fragmentShader: GRASS_FRAG,
      side: THREE.DoubleSide,
    })
  );

  const midMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        ...sharedUniforms,
        uFadeStart: { value: 28.0 },
        uFadeEnd: { value: 46.0 },
      },
      vertexShader: GRASS_VERT,
      fragmentShader: GRASS_FRAG,
      side: THREE.DoubleSide,
    })
  );

  // Near hero clump: SHORT, natural well-maintained village grass (0.14–0.21m), 4 curved tapered blades
  const nearGeo = track(createCurvedGrassClumpGeometry(4, 5, 0.032, 0.165, 0.15, 101));
  // Mid LOD clump: 3 curved tapered blades, 3 segments each
  const midGeo = track(createCurvedGrassClumpGeometry(3, 3, 0.044, 0.18, 0.22, 202));

  const rand = mulberry32(4207);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  // Muted, earthy grass palette (no neon greens!)
  const palette = [
    new THREE.Color('#3a4f25'), // deep olive
    new THREE.Color('#4b632f'), // fresh meadow green
    new THREE.Color('#31441f'), // shaded deep green
    new THREE.Color('#5c7036'), // warm olive-sage
    new THREE.Color('#6b773b'), // subtle dry yellow-green
  ];

  const isExcluded = (x: number, z: number): { skip: boolean; edgeScale: number } => {
    // Bedroom wall clearance
    if (x > -4.6) return { skip: true, edgeScale: 0 };
    // Armor Lab & 160m Testing Dome exclusion
    if (x > -7.8 && z > 2.4) return { skip: true, edgeScale: 0 };
    if (Math.hypot(x, z - 93.0) < 84.0) return { skip: true, edgeScale: 0 };

    // Koi pond water + soft shoreline taper
    const pondD = Math.hypot((x + 11.4) / 3.65, (z - 2.6) / 2.75);
    if (pondD < 0.96) return { skip: true, edgeScale: 0 };
    let edgeScale = 1.0;
    if (pondD < 1.26) {
      edgeScale = Math.min(edgeScale, THREE.MathUtils.smoothstep(pondD, 0.96, 1.26));
    }

    // Stone path natural short-edge taper (no sharp cutout!)
    const pathZ = -0.35 + Math.sin(((x + 5.6) / -0.95) * 0.36) * 1.85;
    if (x < -5.0 && x > -29.0) {
      const pd = Math.abs(z - pathZ);
      if (pd < 0.58) return { skip: true, edgeScale: 0 };
      if (pd < 1.15) {
        edgeScale = Math.min(edgeScale, THREE.MathUtils.smoothstep(pd, 0.58, 1.15) * 0.85 + 0.15);
      }
    }

    return { skip: false, edgeScale };
  };

  const populateLayer = (
    geo: THREE.BufferGeometry,
    mat: THREE.ShaderMaterial,
    targetCount: number,
    minDist: number,
    maxDist: number
  ): number => {
    const inst = new THREE.InstancedMesh(geo, mat, targetCount);
    inst.frustumCulled = false;
    let placed = 0;
    let attempts = 0;
    const maxAttempts = targetCount * 4;

    while (placed < targetCount && attempts < maxAttempts) {
      attempts++;
      const dist = minDist + Math.pow(rand(), 0.78) * (maxDist - minDist);
      const x = -4.8 - dist;
      const zSpread = 9.0 + dist * 0.65;
      const z = (rand() * 2 - 1) * zSpread;

      // Natural density clustering via 2-octave FBM noise (tall lush patches vs sparse clearings)
      const density = fbm2D(x * 0.21 + 3.4, z * 0.21 - 1.9, 3);
      if (density < 0.26 && rand() > 0.25) continue;

      const { skip, edgeScale } = isExcluded(x, z);
      if (skip) continue;

      const y = getGroundHeight(x, z);
      // Short natural village grass with occasional slightly taller patches
      const patchBoost = THREE.MathUtils.lerp(0.68, 1.32, THREE.MathUtils.clamp((density - 0.25) / 0.55, 0, 1));
      const scaleY = (0.72 + rand() * 0.48) * patchBoost * edgeScale;
      const scaleXZ = (0.78 + rand() * 0.65) * (0.85 + edgeScale * 0.15);

      dummy.position.set(x, y - 0.035, z);
      dummy.rotation.set(
        (rand() - 0.5) * 0.16,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 0.16
      );
      dummy.scale.set(scaleXZ, scaleY, scaleXZ);
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);

      // Blend palette naturally with patch shade variation
      const baseCol = palette[Math.floor(rand() * palette.length)];
      color.copy(baseCol);
      const hslShift = (fbm2D(x * 0.15 + 9.2, z * 0.15 + 4.1, 2) - 0.5) * 0.06;
      color.offsetHSL(hslShift, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.05);
      inst.setColorAt(placed, color);
      placed++;
    }

    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
    return placed;
  };

  const nearPlaced = populateLayer(nearGeo, nearMat, nearCount, 0.0, 21.0);
  const midPlaced = populateLayer(midGeo, midMat, midCount, 14.0, 38.0);
  const totalBlades = nearPlaced * 4 + midPlaced * 3;

  const tmpSunPos = new THREE.Vector3();

  const update = (
    elapsed: number,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    fog: THREE.Fog | THREE.FogExp2 | null,
    windStrength = 0.95
  ) => {
    sharedUniforms.uTime.value = elapsed;
    sharedUniforms.uWindStrength.value = windStrength;
    tmpSunPos.copy(sunLight.position).sub(sunLight.target.position).normalize();
    sharedUniforms.uSunDir.value.copy(tmpSunPos);
    sharedUniforms.uSunColor.value.copy(sunLight.color);
    sharedUniforms.uSunIntensity.value = sunLight.intensity;
    sharedUniforms.uHemiSky.value.copy(hemiLight.color);
    sharedUniforms.uHemiGround.value.copy(hemiLight.groundColor);
    sharedUniforms.uHemiIntensity.value = hemiLight.intensity;
    if (fog instanceof THREE.FogExp2) {
      sharedUniforms.uFogColor.value.copy(fog.color);
      sharedUniforms.uFogDensity.value = fog.density;
    }
  };

  return {
    group,
    bladeCount: totalBlades,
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
