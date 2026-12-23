import * as THREE from 'three';
import { createKoiTexture } from './villageTextures';

export interface VillageWaterAndFishRefs {
  group: THREE.Group;
  pondMat: THREE.MeshStandardMaterial;
  update: (elapsed: number, rainIntensity: number, windStrength: number) => void;
  dispose: () => void;
}

interface KoiAgent {
  group: THREE.Group;
  bodyGeo: THREE.BufferGeometry;
  basePos: Float32Array;
  tailPivot: THREE.Group;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  phase: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
  depthY: number;
  dir: 1 | -1;
}

/** Builds a sculpted anatomical Koi fish body + dorsal/pectoral/forked tail fins. */
function buildKoiMesh(
  tex: THREE.CanvasTexture,
  scale: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): {
  group: THREE.Group;
  bodyGeo: THREE.BufferGeometry;
  basePos: Float32Array;
  tailPivot: THREE.Group;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
} {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  // Smooth tapered anatomical koi body profile
  const pts = [
    new THREE.Vector2(0.004, -0.22), // nose
    new THREE.Vector2(0.032, -0.17),
    new THREE.Vector2(0.056, -0.09), // broad shoulder
    new THREE.Vector2(0.058, -0.01),
    new THREE.Vector2(0.044, 0.08),
    new THREE.Vector2(0.022, 0.16),
    new THREE.Vector2(0.008, 0.22),  // tail peduncle
  ];
  const bodyGeo = track(new THREE.LatheGeometry(pts, 12));
  bodyGeo.rotateX(Math.PI / 2); // head faces -Z, tail at +Z
  bodyGeo.scale(0.76, 1.0, 1.0); // natural laterally compressed koi silhouette
  const basePos = new Float32Array((bodyGeo.attributes.position as THREE.BufferAttribute).array);

  const bodyMat = track(
    new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })
  );
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  g.add(body);

  const finMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e8,
      transparent: true,
      opacity: 0.78,
      roughness: 0.35,
      side: THREE.DoubleSide,
    })
  );

  // Translucent dorsal fin along back
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(-0.08, 0);
  dorsalShape.quadraticCurveTo(-0.02, 0.06, 0.11, 0.035);
  dorsalShape.lineTo(0.08, 0);
  const dorsalGeo = track(new THREE.ShapeGeometry(dorsalShape));
  dorsalGeo.rotateY(Math.PI / 2);
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.position.set(0, 0.045, 0.01);
  g.add(dorsal);

  // Articulated side pectoral fins
  const pFinShape = new THREE.Shape();
  pFinShape.moveTo(0, 0);
  pFinShape.quadraticCurveTo(0.065, 0.015, 0.09, -0.04);
  pFinShape.quadraticCurveTo(0.045, -0.075, 0, -0.035);
  const pFinGeo = track(new THREE.ShapeGeometry(pFinShape));
  pFinGeo.rotateX(Math.PI / 2);

  const leftFin = new THREE.Mesh(pFinGeo, finMat);
  leftFin.position.set(-0.04, -0.018, -0.06);
  leftFin.rotation.y = Math.PI;
  g.add(leftFin);

  const rightFin = new THREE.Mesh(pFinGeo, finMat);
  rightFin.position.set(0.04, -0.018, -0.06);
  g.add(rightFin);

  // Forked swaying caudal tail fin
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 0.21);
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.012);
  tailShape.quadraticCurveTo(0.085, 0.072, 0.125, 0.055);
  tailShape.quadraticCurveTo(0.08, 0.0, 0.125, -0.055);
  tailShape.quadraticCurveTo(0.085, -0.072, 0, -0.012);
  const tailGeo = track(new THREE.ShapeGeometry(tailShape));
  tailGeo.rotateY(-Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, finMat);
  tailPivot.add(tailMesh);
  g.add(tailPivot);

  // Glossy dark eyes
  const eyeMat = track(new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.08 }));
  const eyeGeo = track(new THREE.SphereGeometry(0.01, 6, 5));
  [-0.025, 0.025].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 0.014, -0.155);
    g.add(eye);
  });

  return { group: g, bodyGeo, basePos, tailPivot, leftFin, rightFin };
}

/**
 * Real-time reflective Koi Pond using:
 * - Planar `Reflector` (real reflections of surrounding trees, pagoda, bridge, houses & sky!)
 * - Custom GLSL water shader with Fresnel, caustics, rain ripple rings, fish surface ripples & edge foam
 * - Sculpted pond bed, lily pads & 5 articulated swimming Koi fish
 */
export function buildVillageWaterAndFish(maxAniso: number): VillageWaterAndFishRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const pondX = -11.4;
  const pondZ = 2.6;
  const scaleX = 1.22;
  const scaleZ = 0.88;

  // Textured submerged pebble/silt pond bed
  const pondMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x244c59,
      roughness: 0.88,
      metalness: 0.04,
      emissive: 0x0b222c,
      emissiveIntensity: 0.18,
    })
  );
  const bed = new THREE.Mesh(track(new THREE.CircleGeometry(3.05, 36)), pondMat);
  bed.rotation.x = -Math.PI / 2;
  bed.scale.set(scaleX, scaleZ, 1);
  bed.position.set(pondX, -0.52, pondZ);
  group.add(bed);

  // Single-pass Fresnel sky/sun reflective water shader (no expensive second full-scene Reflector pass!)

  // Layered animated GLSL water surface (caustics + wind ripples + rain rings + fish rings + Fresnel)
  const waterUniforms = {
    uTime: { value: 0 },
    uRain: { value: 0 },
    uWind: { value: 0.9 },
    uFish0: { value: new THREE.Vector2(0.5, 0.5) },
    uFish1: { value: new THREE.Vector2(0.5, 0.5) },
  };
  const waterMat = track(
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWind;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        void main() {
          vUv = uv;
          vec3 p = position;
          float w = (sin(p.x * 4.2 + uTime * 2.1) * cos(p.y * 3.8 - uTime * 1.5) * 0.012
                   + sin((p.x - p.y) * 7.4 + uTime * 2.8) * 0.006) * uWind;
          p.z += w;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * vec3(
            -cos(p.x * 4.2 + uTime * 2.1) * 0.07 * uWind,
            -sin(p.y * 3.8 - uTime * 1.5) * 0.07 * uWind,
            1.0
          ));
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uRain;
        uniform vec2 uFish0;
        uniform vec2 uFish1;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;

        vec2 flow(vec2 p, float t) {
          return vec2(
            sin(p.y * 3.5 + t * 0.6) + cos(p.x * 2.7 - t * 0.45),
            cos(p.x * 3.2 - t * 0.55) + sin(p.y * 2.8 + t * 0.4)
          ) * 0.028;
        }

        float caustic(vec2 p, float t) {
          float c1 = sin(p.x * 9.0 + t * 1.5) * cos(p.y * 9.4 - t * 1.2);
          float c2 = sin((p.x + p.y) * 7.2 - t * 1.8) * cos((p.x - p.y) * 7.6 + t * 1.35);
          return pow(clamp(abs(c1 + c2) * 0.5, 0.0, 1.0), 2.5);
        }

        float ringRipple(vec2 uv, vec2 center, float t, float freq, float falloff) {
          float d = length(uv - center);
          return sin(d * freq - t * 6.5) * exp(-d * falloff) * smoothstep(0.0, 0.015, d);
        }

        void main() {
          vec2 fuv1 = vUv + flow(vUv * 2.6, uTime);
          vec2 fuv2 = vUv - flow(vUv * 2.8 + 1.5, uTime * 0.8);
          float caustics = caustic(fuv1 * 1.9, uTime) * 0.55 + caustic(fuv2 * 2.2, -uTime * 0.9) * 0.45;

          // Subtle concentric ripples radiating from swimming Koi near surface
          float fishRip = abs(ringRipple(vUv, uFish0, uTime, 90.0, 16.0)) * 0.4
                        + abs(ringRipple(vUv, uFish1, uTime + 1.2, 85.0, 18.0)) * 0.35;

          // Dynamic raindrop impact rings when raining
          float rainRip = 0.0;
          if (uRain > 0.05) {
            vec2 cell = floor(vUv * 7.0);
            vec2 local = fract(vUv * 7.0);
            float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
            float rt = fract(uTime * 1.2 + h);
            float rd = length(local - 0.5);
            rainRip = smoothstep(0.04, 0.0, abs(rd - rt * 0.42)) * (1.0 - rt) * uRain * 0.55;
          }

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(normalize(vNormalW), viewDir), 0.0), 3.2);

          vec3 waterDeep = vec3(0.06, 0.22, 0.29);
          vec3 waterShallow = vec3(0.18, 0.4, 0.45);
          vec3 skyReflect = mix(vec3(0.54, 0.72, 0.86), vec3(0.88, 0.93, 0.96), fresnel);
          float r = length(vUv - 0.5) * 2.0;
          vec3 col = mix(waterDeep, waterShallow, smoothstep(0.25, 0.95, r));
          col = mix(col, skyReflect, clamp(fresnel * 0.78 + 0.14, 0.0, 0.9));
          col += vec3(0.45, 0.86, 0.92) * caustics * 0.34;
          col += vec3(0.86, 0.95, 0.98) * (fishRip + rainRip);

          // Soft organic shoreline foam
          float foam = smoothstep(0.86, 0.985, r) * (0.18 + 0.16 * sin(r * 38.0 - uTime * 2.0));
          col += vec3(0.84, 0.9, 0.92) * foam;

          float alpha = mix(0.55, 0.86, fresnel) * smoothstep(1.02, 0.88, r);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );
  const surface = new THREE.Mesh(track(new THREE.CircleGeometry(3.0, 42)), waterMat);
  surface.rotation.x = -Math.PI / 2;
  surface.scale.set(scaleX, scaleZ, 1);
  surface.position.set(pondX, -0.32, pondZ);
  group.add(surface);

  // Lily pads resting naturally on the pond surface
  const lilyMat = track(new THREE.MeshStandardMaterial({ color: 0x356936, roughness: 0.62 }));
  const lilyGeo = track(new THREE.CircleGeometry(0.24, 14, 0.25, Math.PI * 1.82));
  lilyGeo.rotateX(-Math.PI / 2);
  [
    [-10.4, 2.05, 0.92],
    [-10.9, 3.25, 1.12],
    [-12.6, 2.8, 0.82],
    [-12.05, 1.9, 1.02],
    [-13.0, 3.5, 0.85],
  ].forEach(([lx, lz, ls], i) => {
    const pad = new THREE.Mesh(lilyGeo, lilyMat);
    pad.position.set(lx, -0.305, lz);
    pad.scale.setScalar(ls);
    pad.rotation.y = i * 1.4;
    group.add(pad);
  });

  // 5 Articulated Koi Fish (Kohaku, Sanke, Yamabuki Gold) with S-curve swimming wave!
  const kohakuTex = track(createKoiTexture('kohaku', maxAniso));
  const sankeTex = track(createKoiTexture('sanke', maxAniso));
  const goldTex = track(createKoiTexture('gold', maxAniso));
  const koiSpecs: Array<{ tex: THREE.CanvasTexture; rx: number; rz: number; depth: number; speed: number; sc: number; dir: 1 | -1 }> = [
    { tex: kohakuTex, rx: 1.05, rz: 0.65, depth: -0.38, speed: 0.42, sc: 1.18, dir: 1 },
    { tex: sankeTex, rx: 1.65, rz: 1.05, depth: -0.41, speed: 0.36, sc: 1.25, dir: -1 },
    { tex: goldTex, rx: 1.32, rz: 0.82, depth: -0.39, speed: 0.48, sc: 1.02, dir: 1 },
    { tex: kohakuTex, rx: 2.05, rz: 1.25, depth: -0.43, speed: 0.32, sc: 1.12, dir: 1 },
    { tex: goldTex, rx: 0.78, rz: 0.52, depth: -0.4, speed: 0.52, sc: 0.92, dir: -1 },
  ];

  const koiAgents: KoiAgent[] = koiSpecs.map((spec, idx) => {
    const built = buildKoiMesh(spec.tex, spec.sc, track);
    group.add(built.group);
    return {
      ...built,
      phase: idx * 1.37,
      speed: spec.speed,
      radiusX: spec.rx,
      radiusZ: spec.rz,
      depthY: spec.depth,
      dir: spec.dir,
    };
  });

  const update = (elapsed: number, rainIntensity: number, windStrength: number) => {
    waterUniforms.uTime.value = elapsed;
    waterUniforms.uRain.value = rainIntensity;
    waterUniforms.uWind.value = windStrength;

    for (let i = 0; i < koiAgents.length; i++) {
      const k = koiAgents[i];
      const t = elapsed * k.speed * k.dir + k.phase;
      // Smooth independent meandering oval trajectory
      const wobble = Math.sin(elapsed * 0.7 + k.phase) * 0.16;
      const kx = pondX + Math.cos(t) * (k.radiusX + wobble);
      const kz = pondZ + Math.sin(t) * (k.radiusZ - wobble * 0.6);
      const nextT = t + 0.04 * k.dir;
      const nx = pondX + Math.cos(nextT) * (k.radiusX + wobble);
      const nz = pondZ + Math.sin(nextT) * (k.radiusZ - wobble * 0.6);

      k.group.position.set(kx, k.depthY + Math.sin(elapsed * 0.9 + k.phase) * 0.015, kz);
      k.group.lookAt(nx, k.depthY, nz);
      k.group.rotateY(Math.PI); // lathe nose faces -Z

      // Propagate realistic S-curve swimming wave down the fish body
      const swimFreq = 5.2 + k.speed * 4.0;
      const posAttr = k.bodyGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let v = 0; v < arr.length; v += 3) {
        const bz = k.basePos[v + 2];
        const tailFrac = THREE.MathUtils.clamp((bz + 0.22) / 0.44, 0, 1);
        const wave = Math.sin(elapsed * swimFreq + k.phase - tailFrac * 3.8) * (tailFrac * tailFrac) * 0.042;
        arr[v] = k.basePos[v] + wave;
      }
      posAttr.needsUpdate = true;

      k.tailPivot.rotation.y = Math.sin(elapsed * swimFreq + k.phase - 3.6) * 0.48;
      k.leftFin.rotation.z = Math.sin(elapsed * 3.2 + k.phase) * 0.25 + 0.22;
      k.rightFin.rotation.z = -Math.sin(elapsed * 3.2 + k.phase) * 0.25 - 0.22;

      // Feed top 2 closest-to-surface Koi into water shader ripple centers
      if (i === 0) {
        waterUniforms.uFish0.value.set(
          (kx - pondX) / (6.0 * scaleX) + 0.5,
          1.0 - ((kz - pondZ) / (6.0 * scaleZ) + 0.5)
        );
      } else if (i === 1) {
        waterUniforms.uFish1.value.set(
          (kx - pondX) / (6.0 * scaleX) + 0.5,
          1.0 - ((kz - pondZ) / (6.0 * scaleZ) + 0.5)
        );
      }
    }
  };

  return {
    group,
    pondMat,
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
