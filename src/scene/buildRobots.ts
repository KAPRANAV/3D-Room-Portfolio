import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { loadGltfWithRetry } from './loadGltfWithRetry';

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

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.52)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function buildDoomPlaceholder(
  track: <T extends { dispose: () => void }>(item: T) => T,
  eyeMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();
  const cloakMat = track(new THREE.MeshStandardMaterial({ color: 0x1e4a2d, roughness: 0.78, metalness: 0.08 }));
  const armorMat = track(new THREE.MeshStandardMaterial({ color: 0x8b95a2, roughness: 0.32, metalness: 0.85 }));

  // Boots & armored legs
  const legGeo = track(new THREE.BoxGeometry(0.32, 1.55, 0.36));
  [-0.26, 0.26].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, armorMat);
    leg.position.set(lx, 0.78, 0);
    g.add(leg);
  });

  // Tunic & torso
  const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 1.35, 0.56)), armorMat);
  torso.position.set(0, 2.15, 0);
  g.add(torso);
  const tabard = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 1.55, 0.62)), cloakMat);
  tabard.position.set(0, 1.65, 0);
  g.add(tabard);

  // Flowing green cape
  const cape = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 2.85, 0.14)), cloakMat);
  cape.position.set(0, 1.75, -0.34);
  cape.rotation.x = 0.08;
  g.add(cape);

  // Shoulders & arms
  const armGeo = track(new THREE.CylinderGeometry(0.14, 0.12, 1.25, 8));
  [-0.64, 0.64].forEach((ax) => {
    const arm = new THREE.Mesh(armGeo, armorMat);
    arm.position.set(ax, 2.12, 0);
    g.add(arm);
  });

  // Hooded head & glowing visor eyes
  const hood = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.68, 0.62)), cloakMat);
  hood.position.set(0, 3.18, 0);
  g.add(hood);
  const mask = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.48, 0.12)), armorMat);
  mask.position.set(0, 3.16, 0.28);
  g.add(mask);
  const eyeGeo = track(new THREE.BoxGeometry(0.12, 0.06, 0.04));
  [-0.11, 0.11].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 3.22, 0.35);
    g.add(eye);
  });

  return g;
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

/** Convert heavy MeshPhysicalMaterial (clearcoat/specular) to fast MeshStandardMaterial while preserving textures. */
function simplifyMaterial(mat: THREE.Material, texAniso: number): THREE.Material {
  const src = mat as THREE.MeshPhysicalMaterial;
  if (!src || (!src.isMeshStandardMaterial && !src.isMeshPhysicalMaterial)) return mat;

  [src.map, src.normalMap, src.roughnessMap, src.metalnessMap, src.emissiveMap].forEach((t) => {
    if (t) {
      t.anisotropy = texAniso;
      t.generateMipmaps = true;
    }
  });

  if (src.isMeshPhysicalMaterial) {
    return new THREE.MeshStandardMaterial({
      name: src.name,
      color: src.color.clone(),
      map: src.map ?? null,
      normalMap: src.normalMap ?? null,
      normalScale: src.normalScale ? src.normalScale.clone() : new THREE.Vector2(1, 1),
      roughnessMap: src.roughnessMap ?? null,
      metalnessMap: src.metalnessMap ?? null,
      roughness: Math.max(0.18, src.roughness || 0.35),
      metalness: src.metalness ?? 0.25,
      emissive: src.emissive ? src.emissive.clone() : new THREE.Color(0x000000),
      emissiveMap: src.emissiveMap ?? null,
      emissiveIntensity: src.emissiveIntensity ?? 1,
      side: src.side,
      transparent: src.transparent,
      opacity: src.opacity,
      alphaTest: src.alphaTest,
    });
  }
  return src;
}

/**
 * Spawns 6 patrolling Victor Von Doom enemies in the training room using
 * /models/victor_von_doom.glb with optimized materials, contact shadows,
 * Mixamo skeleton cloning, and an immediate fallback silhouette so Doom is
 * never missing or reduced to a floating health bar.
 */
export function buildCombatRobots(
  parent: THREE.Group,
  seeds: [number, number, number, number][],
  _isSoftwareGl: boolean
): { robots: CombatRobotRef[]; dispose: () => void } {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const hpBgMat = track(new THREE.MeshBasicMaterial({ color: 0x11151b, side: THREE.DoubleSide }));
  const shadowTex = track(createContactShadowTexture());
  const shadowMat = track(
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.85 })
  );
  const shadowGeo = track(new THREE.CircleGeometry(1.25, 18));
  shadowGeo.rotateX(-Math.PI / 2);

  const robots: CombatRobotRef[] = [];
  const placeholders: THREE.Group[] = [];

  seeds.forEach(([cx, cz, radius, speed], idx) => {
    const root = new THREE.Group();
    root.position.set(cx + radius, 0, cz);

    const upperTorso = new THREE.Group();
    const leftLeg = new THREE.Group();
    const rightLeg = new THREE.Group();
    root.add(upperTorso, leftLeg, rightLeg);

    // Lightweight contact shadow disc instead of expensive 493K-vert skinned shadow-map pass
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.y = 0.03;
    root.add(contactShadow);

    const eyeMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3cff6a, emissiveIntensity: 2.5 })
    );
    const coreMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x26d958, emissiveIntensity: 2.2 })
    );

    // Immediate visible armored Doom fallback while GLB downloads & decodes
    const placeholder = buildDoomPlaceholder(track, eyeMat);
    placeholders.push(placeholder);
    root.add(placeholder);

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

  // Load victor_von_doom.glb once (with MeshoptDecoder + automatic retry) and clone across all 6 enemies
  const cancelDoomLoad = loadGltfWithRetry(
    '/models/victor_von_doom.glb',
    (gltf) => {
      const template = gltf.scene;
      template.updateMatrixWorld(true);

      // Simplify materials once on template & hide invisible helper meshes (opacity === 0)
      const simplifiedMap = new Map<THREE.Material, THREE.Material>();
      const tmpBox = new THREE.Box3();

      template.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return;
        const m = obj as THREE.Mesh;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        let allInvisible = true;
        const newMats = mats.map((mat) => {
          if (!mat) return mat;
          const std = mat as THREE.MeshStandardMaterial;
          if (std.transparent && std.opacity <= 0.01) {
            return mat;
          }
          allInvisible = false;
          let cached = simplifiedMap.get(mat);
          if (!cached) {
            cached = simplifyMaterial(mat, 4);
            simplifiedMap.set(mat, cached);
          }
          return cached;
        });

        if (allInvisible) {
          m.visible = false;
          return;
        }
        m.material = Array.isArray(m.material) ? newMats : newMats[0];
      });

      // Compute TRUE skinned bounding box (applies bone/inverseBindMatrices — NOT unskinned node matrixWorld,
      // which in victor_von_doom.glb sits at z = -278.21 and would shift Doom ~500m away from his health bar!)
      const visibleBox = new THREE.Box3();
      template.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh || !obj.visible) return;
        const m = obj as THREE.Mesh;
        if ((m as THREE.SkinnedMesh).isSkinnedMesh) {
          const sm = m as THREE.SkinnedMesh;
          sm.skeleton?.update();
          sm.computeBoundingBox();
          if (sm.boundingBox) {
            tmpBox.copy(sm.boundingBox).applyMatrix4(sm.matrixWorld);
            if (
              Number.isFinite(tmpBox.min.x) &&
              Number.isFinite(tmpBox.min.y) &&
              Number.isFinite(tmpBox.min.z) &&
              Number.isFinite(tmpBox.max.y)
            ) {
              visibleBox.union(tmpBox);
            }
          }
        }
      });

      const fullBox = visibleBox.isEmpty() ? new THREE.Box3().setFromObject(template) : visibleBox;
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      fullBox.getSize(size);
      fullBox.getCenter(center);

      const targetHeight = 4.1;
      const scale =
        Number.isFinite(size.y) && size.y > 0.05
          ? THREE.MathUtils.clamp(targetHeight / size.y, 0.05, 30)
          : 1.8;

      // Guard against any extreme unskinned pivot offset so Doom ALWAYS stands directly beneath his health bar
      const rawOffX = Number.isFinite(center.x) ? -center.x * scale : 0;
      const rawOffZ = Number.isFinite(center.z) ? -center.z * scale : 0;
      const offX = Math.abs(rawOffX) < 12 ? rawOffX : 0;
      const offZ = Math.abs(rawOffZ) < 12 ? rawOffZ : 0;
      const offY = Number.isFinite(fullBox.min.y) && Math.abs(fullBox.min.y * scale) < 20 ? -fullBox.min.y * scale : 0;

      robots.forEach((rb, i) => {
        const clone = cloneSkinned(template);
        clone.scale.setScalar(scale);
        clone.position.set(offX, offY, offZ);
        clone.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            // Contact shadow disc handles grounding shadow at ~100x better FPS
            m.castShadow = false;
            m.receiveShadow = true;
            m.frustumCulled = false;
          }
        });
        rb.group.add(clone);
        rb.doomBones = extractDoomBones(clone);
        // Hide fallback silhouette cleanly now that the real Doom GLB is attached
        if (placeholders[i]) {
          placeholders[i].visible = false;
        }
      });

      disposables.push({
        dispose: () => {
          simplifiedMap.forEach((mat) => mat.dispose());
          template.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const m = obj as THREE.Mesh;
              m.geometry?.dispose();
            }
          });
        },
      });
    },
    (err) => {
      console.warn('[buildCombatRobots] Failed to load victor_von_doom.glb; keeping fallback model.', err);
    }
  );

  return {
    robots,
    dispose: () => {
      cancelDoomLoad();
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
