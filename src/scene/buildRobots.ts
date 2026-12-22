import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface DoomBones {
  hips?: THREE.Bone;
  spine?: THREE.Bone;
  neck?: THREE.Bone;
  leftArm?: THREE.Bone;
  leftForeArm?: THREE.Bone;
  rightArm?: THREE.Bone;
  rightForeArm?: THREE.Bone;
  leftUpLeg?: THREE.Bone;
  leftLeg?: THREE.Bone;
  leftFoot?: THREE.Bone;
  rightUpLeg?: THREE.Bone;
  rightLeg?: THREE.Bone;
  rightFoot?: THREE.Bone;
  restRot: Map<THREE.Bone, THREE.Euler>;
  restQuat: Map<THREE.Bone, THREE.Quaternion>;
  restHipsPos?: THREE.Vector3;
}

export interface CombatRobotRef {
  id: number;
  group: THREE.Group;
  upperTorso: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hpGroup: THREE.Group;
  doomBones?: DoomBones;
  hitTarget: THREE.Mesh;
  eyeMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshStandardMaterial;
  hpBarFill: THREE.Mesh;
  centerX: number;
  centerZ: number;
  patrolRadius: number;
  phase: number;
  speed: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  flashTimer: number;
  stunTimer: number;
  recoilOffset: THREE.Vector3;
}

function extractDoomBones(root: THREE.Object3D): DoomBones {
  const bones: DoomBones = { restRot: new Map(), restQuat: new Map() };
  root.traverse((obj) => {
    if (!(obj as THREE.Bone).isBone) return;
    const b = obj as THREE.Bone;
    const n = b.name.toLowerCase();
    const record = () => {
      bones.restRot.set(b, b.rotation.clone());
      bones.restQuat.set(b, b.quaternion.clone());
    };

    if (n.includes('hips')) {
      bones.hips = b;
      bones.restHipsPos = b.position.clone();
      record();
    } else if (n.includes('spine1')) {
      bones.spine = b;
      record();
    } else if (n.includes('neck')) {
      bones.neck = b;
      record();
    } else if (n.includes('leftarm')) {
      bones.leftArm = b;
      record();
    } else if (n.includes('leftforearm')) {
      bones.leftForeArm = b;
      record();
    } else if (n.includes('rightarm')) {
      bones.rightArm = b;
      record();
    } else if (n.includes('rightforearm')) {
      bones.rightForeArm = b;
      record();
    } else if (n.includes('leftupleg')) {
      bones.leftUpLeg = b;
      record();
    } else if (n.includes('leftleg')) {
      bones.leftLeg = b;
      record();
    } else if (n.includes('leftfoot')) {
      bones.leftFoot = b;
      record();
    } else if (n.includes('rightupleg')) {
      bones.rightUpLeg = b;
      record();
    } else if (n.includes('rightleg')) {
      bones.rightLeg = b;
      record();
    } else if (n.includes('rightfoot')) {
      bones.rightFoot = b;
      record();
    }
  });
  return bones;
}

/**
 * Spawns 6 patrolling Victor Von Doom enemies in the training room using
 * /models/victor_von_doom.glb with Mixamo skeleton cloning and realistic walk bones.
 */
export function buildCombatRobots(
  parent: THREE.Group,
  seeds: [number, number, number, number][],
  isSoftwareGl: boolean
): { robots: CombatRobotRef[]; dispose: () => void } {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const hpBgMat = track(new THREE.MeshBasicMaterial({ color: 0x11151b, side: THREE.DoubleSide }));
  const robots: CombatRobotRef[] = [];

  seeds.forEach(([cx, cz, radius, speed], idx) => {
    const root = new THREE.Group();
    root.position.set(cx + radius, 0, cz);

    const upperTorso = new THREE.Group();
    const leftLeg = new THREE.Group();
    const rightLeg = new THREE.Group();
    root.add(upperTorso, leftLeg, rightLeg);

    const eyeMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3cff6a, emissiveIntensity: 2.5 })
    );
    const coreMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x26d958, emissiveIntensity: 2.2 })
    );

    const hitTarget = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.1, 4.4, 1.8)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitTarget.position.y = 2.2;
    hitTarget.layers.enable(2);
    root.add(hitTarget);

    // Health bar floating above Doom (billboarded toward player in RoomCanvas)
    const hpGroup = new THREE.Group();
    hpGroup.position.set(0, 4.65, 0);
    const hpBg = new THREE.Mesh(track(new THREE.PlaneGeometry(2.2, 0.24)), hpBgMat);
    hpGroup.add(hpBg);

    const hpFillMat = track(new THREE.MeshBasicMaterial({ color: 0x3cff6a, side: THREE.DoubleSide }));
    const hpBarFill = new THREE.Mesh(track(new THREE.PlaneGeometry(2.12, 0.16)), hpFillMat);
    hpBarFill.position.set(0, 0, 0.02);
    hpGroup.add(hpBarFill);
    root.add(hpGroup);

    parent.add(root);

    robots.push({
      id: idx,
      group: root,
      upperTorso,
      leftLeg,
      rightLeg,
      hpGroup,
      hitTarget,
      eyeMat,
      coreMat,
      hpBarFill,
      centerX: cx,
      centerZ: cz,
      patrolRadius: radius,
      phase: idx * 1.15,
      speed,
      hp: 340,
      maxHp: 340,
      alive: true,
      flashTimer: 0,
      stunTimer: 0,
      recoilOffset: new THREE.Vector3(),
    });
  });

  // Load victor_von_doom.glb once (with MeshoptDecoder for EXT_meshopt_compression) and clone across all 6 enemies
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  THREE.DefaultLoadingManager.itemStart('victor-von-doom-init');
  MeshoptDecoder.ready.then(() => {
    loader.load(
      '/models/victor_von_doom.glb',
      (gltf) => {
        const template = gltf.scene;
        template.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(template);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const targetHeight = 4.1;
        const scale = size.y > 0.05 ? THREE.MathUtils.clamp(targetHeight / size.y, 0.05, 30) : 1.8;

        // Optimize shared materials/textures once on template
        template.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            mats.forEach((mat) => {
              const sm = mat as THREE.MeshStandardMaterial;
              if (!sm) return;
              [sm.map, sm.normalMap, sm.roughnessMap, sm.metalnessMap].forEach((t) => {
                if (t) {
                  t.anisotropy = 4;
                  t.generateMipmaps = true;
                }
              });
            });
          }
        });

        robots.forEach((rb) => {
          const clone = cloneSkinned(template);
          clone.scale.setScalar(scale);
          clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
          clone.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const m = obj as THREE.Mesh;
              m.castShadow = !isSoftwareGl;
              m.receiveShadow = true;
              m.frustumCulled = false;
            }
          });
          rb.group.add(clone);
          rb.doomBones = extractDoomBones(clone);
        });

        disposables.push({
          dispose: () => {
            template.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                const m = obj as THREE.Mesh;
                m.geometry?.dispose();
                const mats = Array.isArray(m.material) ? m.material : [m.material];
                mats.forEach((mat) => mat?.dispose());
              }
            });
          },
        });
      },
      undefined,
      () => {
        // ignore load failure
      }
    );
    THREE.DefaultLoadingManager.itemEnd('victor-von-doom-init');
  });

  return {
    robots,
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
