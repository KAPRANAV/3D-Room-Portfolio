import * as THREE from 'three';
import { loadGltfWithRetry } from './loadGltfWithRetry';
import {
  buildArmoredSuit,
  type ArmorTextureSuite,
  type SuitSpec,
} from './buildSuits';
import { soundEngine } from '../audio/soundEngine';

export interface SuitUpStage {
  root: THREE.Group;
  isActive: () => boolean;
  start: (spec: SuitSpec, onComplete: (spec: SuitSpec) => void) => void;
  skip: () => void;
  cancel: () => void;
  update: (dt: number, camera: THREE.PerspectiveCamera) => boolean;
  dispose: () => void;
}

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * Two-stage hydraulic clamping curve:
 * 0.00 -> 0.72: smooth approach to hover offset
 * 0.72 -> 1.00: crisp snap-lock onto the body
 */
const clampCurve = (p: number): number => {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (p < 0.72) return easeOutCubic(p / 0.72) * 0.92;
  return 0.92 + easeOutCubic((p - 0.72) / 0.28) * 0.08;
};

interface BoySkeleton {
  rootBone: THREE.Bone;
  headBone: THREE.Bone;
  leftShoulderBone: THREE.Bone;
  rightShoulderBone: THREE.Bone;
  leftHipBone: THREE.Bone;
  leftKneeBone: THREE.Bone;
  rightHipBone: THREE.Bone;
  rightKneeBone: THREE.Bone;
  skeleton: THREE.Skeleton;
}

/**
 * Converts a static normalized mesh (y: 0..1.78m) into a SkinnedMesh with 8 anatomical
 * bones so his arms & legs can spread wide in mid-air, return to normal, and bend
 * into an Iron Man superhero landing pose while keeping armor locked to every limb.
 */
function toFloat32Attr(
  attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  itemSize: number
): THREE.Float32BufferAttribute {
  const count = attr.count;
  const arr = new Float32Array(count * itemSize);
  for (let i = 0; i < count; i++) {
    arr[i * itemSize] = attr.getX(i);
    if (itemSize >= 2) arr[i * itemSize + 1] = attr.getY(i);
    if (itemSize >= 3) arr[i * itemSize + 2] = attr.getZ(i);
    if (itemSize >= 4) arr[i * itemSize + 3] = attr.getW(i);
  }
  return new THREE.Float32BufferAttribute(arr, itemSize);
}

function createSkinnedBoyFromMesh(sourceMesh: THREE.Mesh): THREE.SkinnedMesh {
  const geom = sourceMesh.geometry.clone();
  if (geom.attributes.position) geom.setAttribute('position', toFloat32Attr(geom.attributes.position, 3));
  if (geom.attributes.normal) geom.setAttribute('normal', toFloat32Attr(geom.attributes.normal, 3));
  if (geom.attributes.uv) geom.setAttribute('uv', toFloat32Attr(geom.attributes.uv, 2));
  geom.applyMatrix4(sourceMesh.matrixWorld);

  const pos = geom.attributes.position;
  const vCount = pos.count;
  const skinIndices = new Uint16Array(vCount * 4);
  const skinWeights = new Float32Array(vCount * 4);

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < vCount; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);

    let b0 = 0;
    let w0 = 1;
    let b1 = 0;
    let w1 = 0;

    if (y > 1.46) {
      // Head / Neck blend
      const t = smoothstep(1.46, 1.54, y);
      b0 = 1;
      w0 = t;
      b1 = 0;
      w1 = 1 - t;
    } else if (y >= 0.68 && Math.abs(x) > 0.185) {
      // Entire Arm + Hand (y: 0.68..1.46, |x| > 0.185) stays cleanly bound to shoulder bone
      const isLeft = x < 0;
      const shoulderBone = isLeft ? 2 : 3;
      if (y > 1.2) {
        const t = smoothstep(0.165, 0.21, Math.abs(x));
        b0 = shoulderBone;
        w0 = t;
        b1 = 0;
        w1 = 1 - t;
      } else {
        b0 = shoulderBone;
        w0 = 1;
      }
    } else if (y >= 0.86) {
      // Torso
      b0 = 0;
      w0 = 1;
    } else {
      // Legs only (|x| <= 0.185 when y >= 0.68, and all vertices below y = 0.68)
      const isLeft = x < 0;
      const hipBone = isLeft ? 4 : 6;
      const kneeBone = isLeft ? 5 : 7;
      if (y > 0.5) {
        const t = smoothstep(0.86, 0.8, y);
        b0 = hipBone;
        w0 = t;
        b1 = 0;
        w1 = 1 - t;
      } else {
        const t = smoothstep(0.5, 0.42, y);
        b0 = kneeBone;
        w0 = t;
        b1 = hipBone;
        w1 = 1 - t;
      }
    }

    skinIndices[i * 4] = b0;
    skinIndices[i * 4 + 1] = b1;
    skinWeights[i * 4] = w0;
    skinWeights[i * 4 + 1] = w1;
  }

  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  const skinned = new THREE.SkinnedMesh(geom, sourceMesh.material);
  skinned.castShadow = sourceMesh.castShadow;
  skinned.receiveShadow = sourceMesh.receiveShadow;
  return skinned;
}

function buildBoySkeleton(): BoySkeleton {
  const rootBone = new THREE.Bone();
  rootBone.position.set(0, 0.88, 0);

  const headBone = new THREE.Bone();
  headBone.position.set(0, 0.62, -0.02); // world y=1.50
  rootBone.add(headBone);

  const leftShoulderBone = new THREE.Bone();
  leftShoulderBone.position.set(-0.18, 0.48, -0.02); // world (-0.18, 1.36, -0.02)
  rootBone.add(leftShoulderBone);

  const rightShoulderBone = new THREE.Bone();
  rightShoulderBone.position.set(0.18, 0.48, -0.02); // world (+0.18, 1.36, -0.02)
  rootBone.add(rightShoulderBone);

  const leftHipBone = new THREE.Bone();
  leftHipBone.position.set(-0.11, -0.02, 0.0); // world (-0.11, 0.86, 0)
  rootBone.add(leftHipBone);

  const leftKneeBone = new THREE.Bone();
  leftKneeBone.position.set(0, -0.4, 0.0); // world (-0.11, 0.46, 0)
  leftHipBone.add(leftKneeBone);

  const rightHipBone = new THREE.Bone();
  rightHipBone.position.set(0.11, -0.02, 0.0); // world (+0.11, 0.86, 0)
  rootBone.add(rightHipBone);

  const rightKneeBone = new THREE.Bone();
  rightKneeBone.position.set(0, -0.4, 0.0); // world (+0.11, 0.46, 0)
  rightHipBone.add(rightKneeBone);

  const bones = [
    rootBone,
    headBone,
    leftShoulderBone,
    rightShoulderBone,
    leftHipBone,
    leftKneeBone,
    rightHipBone,
    rightKneeBone,
  ];
  const skeleton = new THREE.Skeleton(bones);

  return {
    rootBone,
    headBone,
    leftShoulderBone,
    rightShoulderBone,
    leftHipBone,
    leftKneeBone,
    rightHipBone,
    rightKneeBone,
    skeleton,
  };
}

/**
 * Cinematic Suit-Up Stage at (0, 0, 8.5) using anime-boy.glb:
 * 1) Boy launches from ground into mid-air and spreads arms & legs wide
 * 2) Full-body Iron Man armor parts fly in and clamp tightly onto every limb (including hands)
 * 3) Arms & legs return to normal stance
 * 4) Boy drops to ground in a superhero landing pose with shockwave
 */
export function buildSuitUpStage(
  texSuite: ArmorTextureSuite,
  maxAniso: number,
  isSoftwareGl: boolean
): SuitUpStage {
  const root = new THREE.Group();
  root.position.set(0, 0, 8.5);
  root.rotation.y = Math.PI;
  root.visible = true;

  const heroContainer = new THREE.Group();
  heroContainer.visible = false;
  root.add(heroContainer);

  const boySkeleton = buildBoySkeleton();
  heroContainer.add(boySkeleton.rootBone);
  boySkeleton.rootBone.updateMatrixWorld(true);
  boySkeleton.skeleton.calculateInverses();

  let skinnedBoy: THREE.SkinnedMesh | null = null;
  loadGltfWithRetry(
    '/models/anime-boy.glb',
    (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const targetHeight = 1.78;
      const scale = size.y > 0.01 ? targetHeight / size.y : 1;
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      model.updateMatrixWorld(true);

      let sourceMesh: THREE.Mesh | null = null;
      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !sourceMesh) {
          sourceMesh = obj as THREE.Mesh;
        }
      });

      if (sourceMesh) {
        const sMesh = sourceMesh as THREE.Mesh;
        sMesh.castShadow = !isSoftwareGl;
        sMesh.receiveShadow = true;
        skinnedBoy = createSkinnedBoyFromMesh(sMesh);
        sMesh.geometry.dispose();
        const boyMats = Array.isArray(skinnedBoy.material) ? skinnedBoy.material : [skinnedBoy.material];
        const texAniso = Math.min(4, maxAniso);
        boyMats.forEach((bm) => {
          const sm = bm as THREE.MeshStandardMaterial;
          if (!sm) return;
          [sm.map, sm.normalMap, sm.roughnessMap, sm.metalnessMap].forEach((t) => {
            if (t) {
              t.anisotropy = texAniso;
              t.generateMipmaps = true;
            }
          });
        });
        skinnedBoy.frustumCulled = false;
        heroContainer.add(skinnedBoy);
        // Ensure rest pose and world matrices match before binding so boneInverses & bindMatrix align
        resetPose();
        root.updateMatrixWorld(true);
        skinnedBoy.bind(boySkeleton.skeleton);
      }
    },
    () => {
      // ignore load failure
    }
  );

  // Volumetric floor thruster glow & impact shockwave
  const thrusterGlowMat = new THREE.MeshBasicMaterial({
    color: 0x5eeaff,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const thrusterGlow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), thrusterGlowMat);
  thrusterGlow.rotation.x = -Math.PI / 2;
  thrusterGlow.position.y = 0.03;
  root.add(thrusterGlow);

  const impactRingMat = new THREE.MeshBasicMaterial({
    color: 0x5eeaff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const impactRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.65, 48), impactRingMat);
  impactRing.rotation.x = -Math.PI / 2;
  impactRing.position.y = 0.05;
  impactRing.visible = false;
  root.add(impactRing);

  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.42, 48), outerRingMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.06;
  outerRing.visible = false;
  root.add(outerRing);

  // Consolidated into a single stageLight (reused during landing flash) to reduce global PointLight shader cost
  const impactLight = new THREE.PointLight(0x5eeaff, 0, 12.0, 1.4);
  impactLight.position.set(0.18, 0.35, 0.25);

  // Glowing ground impact scorch/energy ring + radial fracture lines right under the fist
  const craterMat = new THREE.MeshBasicMaterial({
    color: 0xffaa44,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const craterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), craterMat);
  craterDisc.rotation.x = -Math.PI / 2;
  craterDisc.position.set(0.18, 0.035, 0.34);
  craterDisc.visible = false;
  root.add(craterDisc);

  const crackMat = new THREE.MeshBasicMaterial({
    color: 0x161c24,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const crackGroup = new THREE.Group();
  crackGroup.position.set(0.18, 0.038, 0.34);
  crackGroup.visible = false;
  const crackGeo = new THREE.PlaneGeometry(0.035, 1.35);
  for (let i = 0; i < 6; i++) {
    const cm = new THREE.Mesh(crackGeo, crackMat);
    cm.rotation.x = -Math.PI / 2;
    cm.rotation.z = (i / 6) * Math.PI * 2 + 0.2;
    cm.position.set(Math.sin(cm.rotation.z) * 0.52, 0, Math.cos(cm.rotation.z) * 0.52);
    crackGroup.add(cm);
  }
  root.add(crackGroup);

  // Dust plume puffs expanding along the floor on impact
  const dustGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const dustMat = new THREE.MeshBasicMaterial({
    color: 0x9aa6b5,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  interface DustPuff {
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
  }
  const dustPuffs: DustPuff[] = [];
  for (let i = 0; i < 12; i++) {
    const dm = new THREE.Mesh(dustGeo, dustMat);
    dm.visible = false;
    root.add(dm);
    const ang = (i / 12) * Math.PI * 2;
    dustPuffs.push({
      mesh: dm,
      vel: new THREE.Vector3(Math.cos(ang) * 2.1, 0.35 + (i % 3) * 0.2, Math.sin(ang) * 2.1),
    });
  }

  interface ImpactSpark {
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
  }
  const sparkGeo = new THREE.BoxGeometry(0.032, 0.024, 0.11);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 });
  const impactSparks: ImpactSpark[] = [];
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.visible = false;
    root.add(m);
    const ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.11;
    const spd = 2.6 + (i % 6) * 0.85;
    impactSparks.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(ang) * spd, 1.5 + (i % 5) * 0.6, Math.sin(ang) * spd),
    });
  }

  const stageLight = new THREE.PointLight(0xffffff, 0, 10.0, 1.4);
  stageLight.position.set(0.4, 2.8, 2.3);
  root.add(stageLight);

  const rimLight = new THREE.PointLight(0x5eeaff, 0, 8.5, 1.4);
  rimLight.position.set(-0.7, 2.0, -1.4);

  let activeSpec: SuitSpec | null = null;
  let disposed = false;
  let deferredCleanupTimer: number | null = null;
  let activeArmor: ReturnType<typeof buildArmoredSuit> | null = null;
  let onCompleteCb: ((spec: SuitSpec) => void) | null = null;
  let elapsed = 0;
  let lockedStages = 0;
  let landed = false;

  // Timeline:
  // 0.00 - 0.85s: Launch from ground to air (y: 0 -> 0.95) & spread hands/legs wide
  // 0.85 - 3.55s: Part-by-part armor attachment (covering entire body + hands)
  // 3.55 - 4.05s: Hands & legs return to normal stance
  // 4.05 - 4.42s: Rapid thruster drop to ground
  // 4.42 - 5.45s: Superhero landing pose + shockwave
  const AIR_READY = 0.85;
  const ATTACH_END = 3.55;
  const NORMAL_END = 4.02;
  const DROP_TUCK = 4.2;
  const LAND_TIME = 4.46;
  const TOTAL_DURATION = 5.85;

  interface PartSlot {
    part: THREE.Group;
    bone: THREE.Bone;
    targetPos: THREE.Vector3;
    targetRot: THREE.Euler;
    targetScale: THREE.Vector3;
  }

  let partSlots: PartSlot[] = [];

  // Pre-allocated suit-up animation offset vectors & rotations (zero per-frame GC!)
  const OFFSET_VECS = [
    new THREE.Vector3(-0.7, -0.35, 0.55),
    new THREE.Vector3(0.7, -0.35, 0.55),
    new THREE.Vector3(-0.65, 0.1, 0.7),
    new THREE.Vector3(0.65, 0.1, 0.7),
    new THREE.Vector3(-0.6, 0.2, -0.5),
    new THREE.Vector3(0.6, 0.2, -0.5),
    new THREE.Vector3(0, -0.4, 0.8),
    new THREE.Vector3(0, 0.3, -0.8),
    new THREE.Vector3(0, 0.35, 1.05),
    new THREE.Vector3(-0.85, 0.35, 0.25),
    new THREE.Vector3(0.85, 0.35, 0.25),
    new THREE.Vector3(-0.7, -0.25, 0.75),
    new THREE.Vector3(0.7, -0.25, 0.75),
    new THREE.Vector3(0, 0.72, -0.22),
  ];
  const OFFSET_ROTS = [
    new THREE.Euler(0.25, 0.2, 0.15),
    new THREE.Euler(0.25, -0.2, -0.15),
    new THREE.Euler(-0.2, 0.3, 0.15),
    new THREE.Euler(-0.2, -0.3, -0.15),
    new THREE.Euler(0.15, -0.25, 0.2),
    new THREE.Euler(0.15, 0.25, -0.2),
    new THREE.Euler(0.3, 0, 0),
    new THREE.Euler(0.15, 0, 0),
    new THREE.Euler(-0.2, 0, 0),
    new THREE.Euler(0, 0, 0.35),
    new THREE.Euler(0, 0, -0.35),
    new THREE.Euler(0.35, 0.2, 0.15),
    new THREE.Euler(0.35, -0.2, -0.15),
    new THREE.Euler(-0.15, 0, 0),
  ];

  const cleanupArmor = () => {
    if (deferredCleanupTimer !== null) {
      window.clearTimeout(deferredCleanupTimer);
      deferredCleanupTimer = null;
    }
    partSlots.forEach((s) => s.part.parent?.remove(s.part));
    partSlots = [];
    if (activeArmor) {
      activeArmor.group.parent?.remove(activeArmor.group);
      activeArmor.dispose();
      activeArmor = null;
    }
  };

  const scheduleCleanupArmor = () => {
    if (deferredCleanupTimer !== null) {
      window.clearTimeout(deferredCleanupTimer);
    }
    const armorToDispose = activeArmor;
    const slotsToDetach = partSlots;
    partSlots = [];
    activeArmor = null;
    slotsToDetach.forEach((s) => {
      s.part.visible = false;
      s.part.parent?.remove(s.part);
    });
    if (!armorToDispose) return;
    armorToDispose.group.visible = false;
    deferredCleanupTimer = window.setTimeout(() => {
      deferredCleanupTimer = null;
      if (disposed) return;
      armorToDispose.group.parent?.remove(armorToDispose.group);
      armorToDispose.dispose();
    }, 180);
  };

  const resetPose = () => {
    const b = boySkeleton;
    b.rootBone.position.set(0, 0.88, 0);
    b.rootBone.rotation.set(0, 0, 0);
    b.headBone.rotation.set(0, 0, 0);
    b.leftShoulderBone.rotation.set(0, 0, 0);
    b.rightShoulderBone.rotation.set(0, 0, 0);
    b.leftHipBone.rotation.set(0, 0, 0);
    b.leftKneeBone.rotation.set(0, 0, 0);
    b.rightHipBone.rotation.set(0, 0, 0);
    b.rightKneeBone.rotation.set(0, 0, 0);
    impactRing.visible = false;
    impactRing.scale.setScalar(1);
    impactRingMat.opacity = 0;
    outerRing.visible = false;
    outerRing.scale.setScalar(1);
    outerRingMat.opacity = 0;
    impactLight.intensity = 0;
    craterDisc.visible = false;
    craterDisc.scale.setScalar(1);
    craterMat.opacity = 0;
    crackGroup.visible = false;
    crackGroup.scale.setScalar(1);
    crackMat.opacity = 0;
    dustPuffs.forEach((d) => {
      d.mesh.visible = false;
      d.mesh.scale.setScalar(1);
    });
    dustMat.opacity = 0;
    impactSparks.forEach((sp) => {
      sp.mesh.visible = false;
    });
    thrusterGlowMat.opacity = 0;
  };

  /**
   * Attaches each armor part directly to its corresponding anatomical bone so
   * it moves rigidly with the boy's limbs and covers his entire body + hands.
   *
   * Note on buildArmoredSuit coordinates:
   * - torso/undersuit/pelvis were built around world (0, 0, 0) -> offset by -rootBone (0, -0.88, 0)
   * - helmet was built at (0, 1.71, 0.015) -> relative to headBone (0, 1.50, -0.02)
   * - shoulder & gauntlet were inside armGroup at (side*0.275, 1.46, 0) -> relative to shoulderBone (side*0.18, 1.36, -0.02)
   * - thigh/shin/boot were inside legGroup at (side*0.118, 0.86, 0) -> relative to hipBone/kneeBone
   */
  const mountArmorToBones = (armor: ReturnType<typeof buildArmoredSuit>) => {
    const p = armor.parts;
    const b = boySkeleton;

    const mount = (
      part: THREE.Group,
      bone: THREE.Bone,
      targetPos: THREE.Vector3,
      targetRot: THREE.Euler,
      targetScale: THREE.Vector3
    ): PartSlot => {
      part.visible = false;
      bone.add(part);
      return { part, bone, targetPos, targetRot, targetScale };
    };

    partSlots = [
      // 0, 1: Boots -> knee bones (covering shoes & ankles)
      mount(p.leftBoot, b.leftKneeBone, new THREE.Vector3(-0.025, 0.4, 0.02), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.2, 1.0, 1.18)),
      mount(p.rightBoot, b.rightKneeBone, new THREE.Vector3(0.025, 0.4, 0.02), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.2, 1.0, 1.18)),
      // 2, 3: Shins -> knee bones
      mount(p.leftShin, b.leftKneeBone, new THREE.Vector3(-0.018, 0.4, 0.01), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.16, 0.98, 1.16)),
      mount(p.rightShin, b.rightKneeBone, new THREE.Vector3(0.018, 0.4, 0.01), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.16, 0.98, 1.16)),
      // 4, 5: Thighs -> hip bones
      mount(p.leftThigh, b.leftHipBone, new THREE.Vector3(-0.012, 0.0, 0.0), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.16, 0.98, 1.16)),
      mount(p.rightThigh, b.rightHipBone, new THREE.Vector3(0.012, 0.0, 0.0), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.16, 0.98, 1.16)),
      // 6: Pelvis -> rootBone
      mount(p.pelvis, b.rootBone, new THREE.Vector3(0, -0.88, 0.01), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.14, 0.98, 1.18)),
      // 7, 8: Undersuit + Torso -> rootBone (covers chest, back, neck, ribs)
      mount(p.undersuit, b.rootBone, new THREE.Vector3(0, -0.9, -0.01), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.1, 0.98, 1.16)),
      mount(p.torso, b.rootBone, new THREE.Vector3(0, -0.9, -0.01), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.1, 0.98, 1.16)),
      // 9, 10: Shoulders & Upper Arms -> shoulder bones (aligned to A-pose)
      mount(p.leftShoulder, b.leftShoulderBone, new THREE.Vector3(-0.025, 0.02, 0.0), new THREE.Euler(0, 0, -0.16), new THREE.Vector3(1.16, 1.0, 1.18)),
      mount(p.rightShoulder, b.rightShoulderBone, new THREE.Vector3(0.025, 0.02, 0.0), new THREE.Euler(0, 0, 0.16), new THREE.Vector3(1.16, 1.0, 1.18)),
      // 11, 12: Gauntlets & Armored Hands -> shoulder bones (fully encasing forearms, wrists, palms & fingers!)
      mount(p.leftGauntlet, b.leftShoulderBone, new THREE.Vector3(-0.082, -0.275, 0.0), new THREE.Euler(0.03, 0, -0.12), new THREE.Vector3(1.32, 1.18, 1.38)),
      mount(p.rightGauntlet, b.rightShoulderBone, new THREE.Vector3(0.082, -0.275, 0.0), new THREE.Euler(0.03, 0, 0.12), new THREE.Vector3(1.32, 1.18, 1.38)),
      // 13: Helmet -> headBone (completely encases head & black hair)
      mount(p.helmet, b.headBone, new THREE.Vector3(0, 0.145, -0.005), new THREE.Euler(0, 0, 0), new THREE.Vector3(1.32, 1.24, 1.34)),
    ];
  };

  const animateSlot = (
    slot: PartSlot,
    progress: number,
    startOffset: THREE.Vector3,
    startRot: THREE.Euler
  ) => {
    if (progress <= 0) {
      slot.part.visible = false;
      return;
    }
    slot.part.visible = true;
    const p = Math.min(1, progress);
    const c = clampCurve(p);
    const inv = 1 - c;

    slot.part.position.set(
      slot.targetPos.x + startOffset.x * inv,
      slot.targetPos.y + startOffset.y * inv,
      slot.targetPos.z + startOffset.z * inv
    );
    slot.part.rotation.set(
      slot.targetRot.x + startRot.x * inv,
      slot.targetRot.y + startRot.y * inv,
      slot.targetRot.z + startRot.z * inv
    );
    const sBoost = 1 + 0.14 * inv;
    slot.part.scale.set(
      slot.targetScale.x * sBoost,
      slot.targetScale.y * sBoost,
      slot.targetScale.z * sBoost
    );
  };

  const start = (spec: SuitSpec, onComplete: (s: SuitSpec) => void) => {
    cleanupArmor();
    activeSpec = spec;
    onCompleteCb = onComplete;
    elapsed = 0;
    lockedStages = 0;
    landed = false;
    resetPose();

    thrusterGlowMat.color.setHex(spec.reactor);
    impactRingMat.color.setHex(spec.reactor);
    impactLight.color.setHex(spec.reactor);
    rimLight.color.setHex(spec.reactor);

    activeArmor = buildArmoredSuit(spec, texSuite, maxAniso, isSoftwareGl);
    activeArmor.parts.faceplate.visible = false;
    mountArmorToBones(activeArmor);

    heroContainer.visible = true;
    stageLight.intensity = 4.6;
    rimLight.intensity = 3.2;
    soundEngine.playSuitEquip();
  };

  const finish = () => {
    const spec = activeSpec;
    const cb = onCompleteCb;
    activeSpec = null;
    onCompleteCb = null;
    heroContainer.visible = false;
    stageLight.intensity = 0;
    rimLight.intensity = 0;
    resetPose();
    scheduleCleanupArmor();
    if (spec && cb) cb(spec);
  };

  const skip = () => {
    if (!activeSpec) return;
    soundEngine.playSwitchClick();
    finish();
  };

  const cancel = () => {
    activeSpec = null;
    onCompleteCb = null;
    heroContainer.visible = false;
    stageLight.intensity = 0;
    rimLight.intensity = 0;
    resetPose();
    cleanupArmor();
  };

  const update = (dt: number, camera: THREE.PerspectiveCamera): boolean => {
    if (!activeSpec || !activeArmor) return false;
    elapsed += dt;
    const b = boySkeleton;

    // 1. Bone Pose Choreography
    if (elapsed < AIR_READY) {
      // Launch from ground (y=0) into air (y=0.95) & spread hands/legs wide
      const riseP = easeOutCubic(Math.min(1, elapsed / AIR_READY));
      const wideP = easeInOutCubic(Math.max(0, Math.min(1, (elapsed - 0.22) / 0.6)));
      b.rootBone.position.set(0, THREE.MathUtils.lerp(0.88, 1.83, riseP), 0);
      b.rootBone.rotation.set(0, 0, 0);
      b.headBone.rotation.set(0, 0, 0);
      b.leftShoulderBone.rotation.set(0, 0, -0.34 * wideP);
      b.rightShoulderBone.rotation.set(0, 0, 0.34 * wideP);
      b.leftHipBone.rotation.set(0, 0, -0.18 * wideP);
      b.rightHipBone.rotation.set(0, 0, 0.18 * wideP);
      b.leftKneeBone.rotation.set(0, 0, 0);
      b.rightKneeBone.rotation.set(0, 0, 0);
      thrusterGlowMat.opacity = 0.55 * riseP;
    } else if (elapsed < ATTACH_END) {
      // Hover mid-air with wide hands & legs while suit attaches part-by-part
      const hover = Math.sin((elapsed - AIR_READY) * 3.0) * 0.035;
      b.rootBone.position.set(0, 1.83 + hover, 0);
      b.rootBone.rotation.set(0, 0, 0);
      b.headBone.rotation.set(0, 0, 0);
      b.leftShoulderBone.rotation.set(0, 0, -0.34);
      b.rightShoulderBone.rotation.set(0, 0, 0.34);
      b.leftHipBone.rotation.set(0, 0, -0.18);
      b.rightHipBone.rotation.set(0, 0, 0.18);
      b.leftKneeBone.rotation.set(0, 0, 0);
      b.rightKneeBone.rotation.set(0, 0, 0);
      thrusterGlowMat.opacity = 0.42 + Math.sin(elapsed * 14) * 0.1;
    } else if (elapsed < NORMAL_END) {
      // Hands and legs return to normal stance in mid-air
      const np = easeInOutCubic((elapsed - ATTACH_END) / (NORMAL_END - ATTACH_END));
      const inv = 1 - np;
      b.rootBone.position.set(0, 1.83, 0);
      b.leftShoulderBone.rotation.set(0, 0, -0.34 * inv);
      b.rightShoulderBone.rotation.set(0, 0, 0.34 * inv);
      b.leftHipBone.rotation.set(0, 0, -0.18 * inv);
      b.rightHipBone.rotation.set(0, 0, 0.18 * inv);
      thrusterGlowMat.opacity = 0.5;
    } else if (elapsed < DROP_TUCK) {
      // Beat 1: Mid-air anticipation tuck & cock right fist before diving
      const tp = easeInOutCubic((elapsed - NORMAL_END) / (DROP_TUCK - NORMAL_END));
      b.rootBone.position.set(0, THREE.MathUtils.lerp(1.83, 1.92, tp), 0);
      b.rootBone.rotation.set(THREE.MathUtils.lerp(0, 0.18, tp), THREE.MathUtils.lerp(0, -0.18, tp), 0);
      b.headBone.rotation.set(THREE.MathUtils.lerp(0, -0.12, tp), 0, 0);
      b.rightShoulderBone.rotation.set(THREE.MathUtils.lerp(0, -1.35, tp), 0, 0.12 * tp);
      b.leftShoulderBone.rotation.set(THREE.MathUtils.lerp(0, 0.35, tp), 0, -0.25 * tp);
      b.rightHipBone.rotation.set(THREE.MathUtils.lerp(0, -0.75, tp), 0, 0);
      b.rightKneeBone.rotation.set(THREE.MathUtils.lerp(0, 1.15, tp), 0, 0);
      b.leftHipBone.rotation.set(THREE.MathUtils.lerp(0, 0.25, tp), 0, 0);
      b.leftKneeBone.rotation.set(THREE.MathUtils.lerp(0, 0.5, tp), 0, 0);
      thrusterGlowMat.opacity = 0.85;
    } else if (elapsed < LAND_TIME) {
      // Beat 2: Accelerating thruster slam straight down to exact 3-point ground contact
      const dp = (elapsed - DROP_TUCK) / (LAND_TIME - DROP_TUCK);
      const de = Math.pow(dp, 2.3);
      b.rootBone.position.set(0, THREE.MathUtils.lerp(1.92, 0.44, de), 0);
      b.rootBone.rotation.set(THREE.MathUtils.lerp(0.18, 0.75, de), THREE.MathUtils.lerp(-0.18, -0.22, de), 0);
      b.headBone.rotation.set(THREE.MathUtils.lerp(-0.12, -0.35, de), 0.16 * de, 0);
      b.rightShoulderBone.rotation.set(THREE.MathUtils.lerp(-1.35, -0.82, de), 0, 0.1);
      b.leftShoulderBone.rotation.set(THREE.MathUtils.lerp(0.35, 0.58, de), 0, THREE.MathUtils.lerp(-0.25, -0.48, de));
      b.rightHipBone.rotation.set(THREE.MathUtils.lerp(-0.75, -2.42, de), -0.1, 0);
      b.rightKneeBone.rotation.set(THREE.MathUtils.lerp(1.15, 1.72, de), 0, 0);
      b.leftHipBone.rotation.set(THREE.MathUtils.lerp(0.25, -0.15, de), 0.12, -0.1);
      b.leftKneeBone.rotation.set(THREE.MathUtils.lerp(0.5, 0.75, de), 0, 0);
      thrusterGlowMat.opacity = 0.95;
    } else {
      // Superhero ground landing: exact 3-point floor contact, spring compression, fracture & dust
      if (!landed) {
        landed = true;
        impactRing.visible = true;
        outerRing.visible = true;
        craterDisc.visible = true;
        crackGroup.visible = true;
        impactLight.intensity = 16.0;
        dustPuffs.forEach((d, i) => {
          d.mesh.visible = true;
          d.mesh.position.set(0.18, 0.1, 0.32);
          d.mesh.scale.setScalar(0.65);
          const ang = (i / dustPuffs.length) * Math.PI * 2;
          d.vel.set(Math.cos(ang) * (2.0 + (i % 3) * 0.45), 0.38 + (i % 3) * 0.2, Math.sin(ang) * (2.0 + (i % 3) * 0.45));
        });
        impactSparks.forEach((sp, i) => {
          sp.mesh.visible = true;
          sp.mesh.position.set(0.18, 0.06, 0.34);
          const ang = (i / impactSparks.length) * Math.PI * 2 + (i % 3) * 0.11;
          const spd = 2.8 + (i % 6) * 0.9;
          sp.vel.set(Math.cos(ang) * spd, 1.6 + (i % 5) * 0.65, Math.sin(ang) * spd);
          sp.mesh.rotation.set(ang, ang * 0.5, 0);
        });
        soundEngine.playSpecialAbility('shockwave');
      }
      const postLand = elapsed - LAND_TIME;
      const compress =
        postLand < 0.1
          ? Math.sin((postLand / 0.1) * (Math.PI / 2)) * 0.06
          : Math.max(0, 0.06 * (1 - easeOutCubic(Math.min(1, (postLand - 0.1) / 0.3))));
      const lookUp = easeOutCubic(Math.min(1, Math.max(0, (postLand - 0.22) / 0.7)));

      b.rootBone.position.set(0, 0.44 - compress, 0);
      b.rootBone.rotation.set(0.75 + compress * 0.5, -0.22, 0);
      b.headBone.rotation.set(-0.35 - lookUp * 0.45, 0.18, 0);
      b.rightShoulderBone.rotation.set(-0.82 - compress * 0.35, 0, 0.1);
      b.leftShoulderBone.rotation.set(0.58, 0, -0.48);
      b.rightHipBone.rotation.set(-2.42 - compress * 0.3, -0.1, 0);
      b.rightKneeBone.rotation.set(1.72 + compress * 0.3, 0, 0);
      b.leftHipBone.rotation.set(-0.15, 0.12, -0.1);
      b.leftKneeBone.rotation.set(0.75 + compress * 0.25, 0, 0);

      thrusterGlowMat.opacity = Math.max(0, 0.6 * (1 - postLand / 0.3));
      impactLight.intensity = Math.max(0, 16.0 * (1 - postLand / 0.5));

      const craterP = Math.min(1, postLand / 0.95);
      craterDisc.scale.setScalar(0.8 + Math.min(1, postLand / 0.1) * 0.95);
      craterMat.opacity = Math.max(0, 0.7 * (1 - craterP));

      const crackExpand = Math.min(1, postLand / 0.14);
      crackGroup.scale.setScalar(0.3 + crackExpand * 0.9);
      crackMat.opacity = Math.max(0, 0.75 * (1 - Math.max(0, postLand - 0.4) / 0.9));

      const ringP = Math.min(1, postLand / 0.85);
      impactRing.scale.setScalar(1 + ringP * 9.0);
      impactRingMat.opacity = Math.max(0, 0.92 * (1 - ringP));

      const outerP = Math.min(1, postLand / 0.65);
      outerRing.scale.setScalar(1 + outerP * 12.0);
      outerRingMat.opacity = Math.max(0, 0.68 * (1 - outerP));

      const dustP = Math.min(1, postLand / 1.15);
      dustMat.opacity = Math.max(0, 0.32 * (1 - dustP));
      dustPuffs.forEach((d) => {
        d.vel.multiplyScalar(1 - 2.2 * dt);
        d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.scale.addScalar(dt * 1.6);
      });

      const sparkAlpha = Math.max(0, 1 - postLand / 0.85);
      sparkMat.opacity = sparkAlpha;
      impactSparks.forEach((sp) => {
        sp.vel.y -= 10.5 * dt;
        sp.mesh.position.addScaledVector(sp.vel, dt);
        if (sp.mesh.position.y < 0.03) {
          sp.mesh.position.y = 0.03;
          sp.vel.y *= -0.35;
          sp.vel.x *= 0.72;
          sp.vel.z *= 0.72;
        }
      });
    }

    // 2. Part-by-Part Armor Attachment onto his wide mid-air body
    if (partSlots.length >= 14) {
      const segP = (startT: number, dur: number) => (elapsed - startT) / dur;

      // Boots
      const pBoots = segP(0.85, 0.55);
      animateSlot(partSlots[0], pBoots, OFFSET_VECS[0], OFFSET_ROTS[0]);
      animateSlot(partSlots[1], pBoots, OFFSET_VECS[1], OFFSET_ROTS[1]);
      if (pBoots >= 1 && lockedStages < 1) {
        lockedStages = 1;
        soundEngine.playSwitchClick();
      }

      // Shins
      const pShins = segP(1.2, 0.55);
      animateSlot(partSlots[2], pShins, OFFSET_VECS[2], OFFSET_ROTS[2]);
      animateSlot(partSlots[3], pShins, OFFSET_VECS[3], OFFSET_ROTS[3]);
      if (pShins >= 1 && lockedStages < 2) {
        lockedStages = 2;
        soundEngine.playSwitchClick();
      }

      // Thighs & Pelvis
      const pThighs = segP(1.55, 0.55);
      animateSlot(partSlots[4], pThighs, OFFSET_VECS[4], OFFSET_ROTS[4]);
      animateSlot(partSlots[5], pThighs, OFFSET_VECS[5], OFFSET_ROTS[5]);
      animateSlot(partSlots[6], pThighs, OFFSET_VECS[6], OFFSET_ROTS[6]);
      if (pThighs >= 1 && lockedStages < 3) {
        lockedStages = 3;
        soundEngine.playSwitchClick();
      }

      // Undersuit + Torso + Arc Reactor
      const pTorso = segP(1.92, 0.58);
      animateSlot(partSlots[7], pTorso, OFFSET_VECS[7], OFFSET_ROTS[7]);
      animateSlot(partSlots[8], pTorso, OFFSET_VECS[8], OFFSET_ROTS[8]);
      activeArmor.reactorMat.emissiveIntensity = pTorso >= 1 ? 4.8 : 1.5;
      if (pTorso >= 1 && lockedStages < 4) {
        lockedStages = 4;
        soundEngine.playSwitchClick();
      }

      // Shoulders & Gauntlets (covering hands completely!)
      const pArms = segP(2.32, 0.58);
      animateSlot(partSlots[9], pArms, OFFSET_VECS[9], OFFSET_ROTS[9]);
      animateSlot(partSlots[10], pArms, OFFSET_VECS[10], OFFSET_ROTS[10]);
      animateSlot(partSlots[11], segP(2.45, 0.55), OFFSET_VECS[11], OFFSET_ROTS[11]);
      animateSlot(partSlots[12], segP(2.45, 0.55), OFFSET_VECS[12], OFFSET_ROTS[12]);
      if (pArms >= 1 && lockedStages < 5) {
        lockedStages = 5;
        soundEngine.playSwitchClick();
      }

      // Helmet
      const pHelmet = segP(2.8, 0.45);
      animateSlot(partSlots[13], pHelmet, OFFSET_VECS[13], OFFSET_ROTS[13]);
      if (pHelmet >= 1 && lockedStages < 6) {
        lockedStages = 6;
        soundEngine.playSwitchClick();
      }

      // Faceplate hinge snap
      const pFace = segP(3.15, 0.4);
      if (pFace > 0) {
        activeArmor.parts.faceplate.visible = true;
        const fp = Math.min(1, pFace);
        const fc = clampCurve(fp);
        activeArmor.parts.faceplate.position.set(0, (1 - fc) * 0.14, (1 - fc) * 0.18);
        activeArmor.parts.faceplate.rotation.x = -(1 - fc) * 1.15;
        activeArmor.eyeMat.emissiveIntensity = fp >= 0.95 ? 4.5 : 0.4;
      }
      if (pFace >= 1 && lockedStages < 7) {
        lockedStages = 7;
        soundEngine.playSwitchClick();
      }
    }

    // 3. Dynamic Cinematic Camera
    if (elapsed < NORMAL_END) {
      const airP = easeInOutCubic(elapsed / NORMAL_END);
      const angle = -0.42 + airP * 0.84;
      const radius = 3.25 - Math.sin(airP * Math.PI) * 0.4;
      const camX = Math.sin(angle) * radius;
      const camZ = 8.5 - Math.cos(angle) * radius;
      const camY = THREE.MathUtils.lerp(1.15, 1.85, Math.min(1, elapsed / AIR_READY));
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, b.rootBone.position.y + 0.18, 8.5);
    } else {
      const landP = Math.min(1, (elapsed - NORMAL_END) / (TOTAL_DURATION - NORMAL_END));
      const postLand = Math.max(0, elapsed - LAND_TIME);
      const shakeFade = postLand > 0 && postLand < 0.34 ? 1 - postLand / 0.34 : 0;
      const shakeX = Math.sin(postLand * 92) * 0.05 * shakeFade;
      const shakeY = Math.cos(postLand * 118) * 0.065 * shakeFade;
      const orbitAngle = THREE.MathUtils.lerp(0.22, -0.38, easeInOutCubic(Math.min(1, postLand / 1.3)));
      const camDist = THREE.MathUtils.lerp(3.05, 2.75, easeOutCubic(landP));
      const camX = Math.sin(orbitAngle) * camDist + shakeX;
      const camZ = 8.5 - Math.cos(orbitAngle) * camDist;
      const camY = THREE.MathUtils.lerp(1.85, 0.48, easeOutCubic(Math.min(1, (elapsed - DROP_TUCK) / 0.45))) + shakeY;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, Math.max(0.46, b.rootBone.position.y + 0.08), 8.5);
    }

    if (elapsed >= TOTAL_DURATION) {
      finish();
      return false;
    }
    return true;
  };

  return {
    root,
    isActive: () => activeSpec !== null,
    start,
    skip,
    cancel,
    update,
    dispose: () => {
      disposed = true;
      cleanupArmor();
      if (skinnedBoy) {
        skinnedBoy.geometry.dispose();
        const mats = Array.isArray(skinnedBoy.material) ? skinnedBoy.material : [skinnedBoy.material];
        mats.forEach((m) => m?.dispose());
      }
      thrusterGlow.geometry.dispose();
      thrusterGlowMat.dispose();
      impactRing.geometry.dispose();
      impactRingMat.dispose();
      outerRing.geometry.dispose();
      outerRingMat.dispose();
      craterDisc.geometry.dispose();
      craterMat.dispose();
      crackGeo.dispose();
      crackMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
    },
  };
}
