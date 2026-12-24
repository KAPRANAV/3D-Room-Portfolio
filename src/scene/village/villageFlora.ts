import * as THREE from 'three';
import { createDetailedBarkPBR, createFoliageCardTexture } from './villageTextures';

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

export interface VillageFloraRefs {
  group: THREE.Group;
  update: (elapsed: number, windStrength: number) => void;
  dispose: () => void;
}

interface WindPivot {
  obj: THREE.Object3D;
  phase: number;
  amp: number;
  freq: number;
  baseRotZ: number;
  baseRotX: number;
}

/**
 * Generates an irregular tapered curved branch/trunk along a Catmull-Rom curve
 * with subtle organic bulge near the root base (no straight cylinders!).
 */
function createOrganicBranchGeo(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  radialSegs = 8,
  tubularSegs = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, center);
    // Natural taper with slight root flare at base (t near 0)
    const flare = t < 0.18 ? 1 + (1 - t / 0.18) * 0.42 : 1;
    const rad = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.85)) * flare;
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(center);
      const bump = 1 + Math.sin(j * 2.4 + t * 11.0) * 0.08;
      v.multiplyScalar(rad * bump).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Realistic multi-species Japanese forest & village trees:
 * - Sakura (cherry blossom) with graceful spreading limbs & alpha-tested blossom sprays
 * - Momiji (Japanese maple) with sinuous branches & layered autumn leaf sprays
 * - Matsu (Japanese black pine) with horizontal tiered needle fans
 * - Take (Bamboo grove) with segmented nodal culms & delicate lance leaves
 * Zero spherical blobs!
 */
export function buildVillageFlora(
  maxAniso: number,
  getGroundHeight: (x: number, z: number) => number,
  unitAoGeo: THREE.BufferGeometry | null,
  contactAoMat: THREE.Material | null
): VillageFloraRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const darkBarkPbr = createDetailedBarkPBR(maxAniso, false);
  const sakuraBarkPbr = createDetailedBarkPBR(maxAniso, true);
  [darkBarkPbr, sakuraBarkPbr].forEach((p) => {
    track(p.map);
    track(p.bumpMap);
    track(p.roughnessMap);
  });

  const darkBarkMat = track(
    new THREE.MeshStandardMaterial({
      map: darkBarkPbr.map,
      bumpMap: darkBarkPbr.bumpMap,
      bumpScale: 0.065,
      roughnessMap: darkBarkPbr.roughnessMap,
      roughness: 0.94,
    })
  );
  const sakuraBarkMat = track(
    new THREE.MeshStandardMaterial({
      map: sakuraBarkPbr.map,
      bumpMap: sakuraBarkPbr.bumpMap,
      bumpScale: 0.055,
      roughnessMap: sakuraBarkPbr.roughnessMap,
      roughness: 0.9,
    })
  );

  const sakuraTex = track(createFoliageCardTexture('sakura', maxAniso));
  const mapleTex = track(createFoliageCardTexture('maple', maxAniso));
  const pineTex = track(createFoliageCardTexture('pine', maxAniso));
  const bambooLeafTex = track(createFoliageCardTexture('bamboo', maxAniso));

  const sakuraInnerMat = track(
    new THREE.MeshPhysicalMaterial({
      map: sakuraTex,
      color: 0xe6a8ba,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
      roughness: 0.64,
      emissive: 0x4b1b2b,
      emissiveIntensity: 0.2,
      sheen: 0.65,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0xffdae6),
    })
  );
  const sakuraOuterMat = track(
    new THREE.MeshPhysicalMaterial({
      map: sakuraTex,
      color: 0xfff5f8,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.58,
      emissive: 0x5c2638,
      emissiveIntensity: 0.24,
      sheen: 0.75,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xfff0f5),
    })
  );
  const mapleInnerMat = track(
    new THREE.MeshPhysicalMaterial({
      map: mapleTex,
      color: 0x993822,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.76,
      emissive: 0x2f0e06,
      emissiveIntensity: 0.14,
      sheen: 0.38,
      sheenColor: new THREE.Color(0xe87b4a),
    })
  );
  const mapleOuterMat = track(
    new THREE.MeshPhysicalMaterial({
      map: mapleTex,
      color: 0xf09250,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.74,
      emissive: 0x3f1808,
      emissiveIntensity: 0.16,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xffb470),
    })
  );
  const pineInnerMat = track(
    new THREE.MeshStandardMaterial({
      map: pineTex,
      color: 0x2c472f,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.88,
    })
  );
  const pineOuterMat = track(
    new THREE.MeshStandardMaterial({
      map: pineTex,
      color: 0x4e7548,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.84,
    })
  );
  const bambooCulmMat = track(
    new THREE.MeshStandardMaterial({ color: 0x627a3d, roughness: 0.48, metalness: 0.04 })
  );
  const bambooNodeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3e4f26, roughness: 0.7 })
  );
  const bambooLeafMat = track(
    new THREE.MeshStandardMaterial({
      map: bambooLeafTex,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.76,
    })
  );

  // Gently arched foliage spray card geometry for natural airy layered volume
  const sprayCardGeo = track(new THREE.PlaneGeometry(1.18, 1.12, 2, 2));
  const spPos = sprayCardGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < spPos.count; i++) {
    const lx = spPos.getX(i);
    const ly = spPos.getY(i);
    spPos.setZ(i, -(lx * lx + ly * ly) * 0.22);
  }
  sprayCardGeo.computeVertexNormals();

  const windPivots: WindPivot[] = [];

  const addLeafCluster = (
    parent: THREE.Object3D,
    pos: THREE.Vector3,
    scale: number,
    innerMat: THREE.Material,
    outerMat: THREE.Material,
    rand: () => number,
    count = 5
  ) => {
    const cg = new THREE.Group();
    cg.position.copy(pos);
    for (let i = 0; i < count; i++) {
      const m = i < Math.ceil(count * 0.45) ? innerMat : outerMat;
      const card = new THREE.Mesh(sprayCardGeo, m);
      const ang = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.7;
      card.position.set(
        Math.cos(ang) * 0.22 * scale,
        (rand() - 0.3) * 0.28 * scale,
        Math.sin(ang) * 0.22 * scale
      );
      card.rotation.set(
        (rand() - 0.5) * 1.15 + 0.35,
        ang + (rand() - 0.5) * 0.6,
        (rand() - 0.5) * 0.9
      );
      const sc = scale * (0.78 + rand() * 0.48);
      card.scale.set(sc, sc * (0.85 + rand() * 0.3), sc);
      cg.add(card);
    }
    parent.add(cg);
    windPivots.push({
      obj: cg,
      phase: rand() * Math.PI * 2,
      amp: 0.045 + rand() * 0.03,
      freq: 1.3 + rand() * 0.5,
      baseRotZ: cg.rotation.z,
      baseRotX: cg.rotation.x,
    });
  };

  const addJapaneseTree = (
    x: number,
    z: number,
    kind: 'sakura' | 'maple' | 'pine',
    scale: number,
    seed: number
  ) => {
    const rand = mulberry32(seed);
    const root = new THREE.Group();
    root.position.set(x, getGroundHeight(x, z) - 0.08, z);
    root.scale.setScalar(scale);

    if (unitAoGeo && contactAoMat) {
      const ao = new THREE.Mesh(unitAoGeo, contactAoMat);
      ao.scale.setScalar(2.8);
      ao.position.y = 0.09;
      root.add(ao);
    }

    const barkMat = kind === 'sakura' ? sakuraBarkMat : darkBarkMat;
    const innerMat = kind === 'sakura' ? sakuraInnerMat : kind === 'maple' ? mapleInnerMat : pineInnerMat;
    const outerMat = kind === 'sakura' ? sakuraOuterMat : kind === 'maple' ? mapleOuterMat : pineOuterMat;

    const trunkH = kind === 'pine' ? 3.8 + rand() * 0.9 : 2.3 + rand() * 0.65;
    const leanX = (rand() - 0.5) * 0.65;
    const leanZ = (rand() - 0.5) * 0.65;
    const trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.3, trunkH * 0.35, leanZ * 0.3),
      new THREE.Vector3(leanX * 0.78 + (rand() - 0.5) * 0.25, trunkH * 0.72, leanZ * 0.78 + (rand() - 0.5) * 0.25),
      new THREE.Vector3(leanX, trunkH, leanZ),
    ];
    const trunkGeo = track(createOrganicBranchGeo(trunkPts, 0.24, kind === 'pine' ? 0.06 : 0.1, 8, 9));
    root.add(new THREE.Mesh(trunkGeo, barkMat));

    const crown = new THREE.Group();
    root.add(crown);

    if (kind === 'pine') {
      // Tiered horizontal sculpted needle pads along the upright pine trunk
      const tiers = 5;
      for (let t = 0; t < tiers; t++) {
        const frac = 0.38 + (t / (tiers - 1)) * 0.6;
        const py = trunkH * frac;
        const px = leanX * frac;
        const pz = leanZ * frac;
        const bCount = t === tiers - 1 ? 2 : 3;
        for (let b = 0; b < bCount; b++) {
          const ang = (b / bCount) * Math.PI * 2 + t * 1.15 + (rand() - 0.5) * 0.5;
          const reach = THREE.MathUtils.lerp(1.9, 0.65, t / (tiers - 1)) * (0.85 + rand() * 0.3);
          const end = new THREE.Vector3(px + Math.cos(ang) * reach, py + (rand() - 0.4) * 0.25, pz + Math.sin(ang) * reach);
          const mid = new THREE.Vector3(px + Math.cos(ang) * reach * 0.55, py + 0.12, pz + Math.sin(ang) * reach * 0.55);
          const brGeo = track(createOrganicBranchGeo([new THREE.Vector3(px, py, pz), mid, end], 0.075 * (1 - t * 0.12), 0.025, 6, 5));
          crown.add(new THREE.Mesh(brGeo, barkMat));
          addLeafCluster(crown, end.clone().add(new THREE.Vector3(0, 0.16, 0)), THREE.MathUtils.lerp(1.18, 0.72, t / tiers), innerMat, outerMat, rand, 5);
        }
      }
      addLeafCluster(crown, new THREE.Vector3(leanX, trunkH + 0.15, leanZ), 0.85, innerMat, outerMat, rand, 4);
    } else {
      // Wide spreading sinuous limbs (Sakura / Momiji)
      const limbCount = 4 + Math.floor(rand() * 2);
      for (let l = 0; l < limbCount; l++) {
        const ang = (l / limbCount) * Math.PI * 2 + (rand() - 0.5) * 0.55;
        const startY = trunkH * (0.68 + rand() * 0.28);
        const start = new THREE.Vector3(leanX * (startY / trunkH), startY, leanZ * (startY / trunkH));
        const reach = (kind === 'sakura' ? 1.75 : 1.35) + rand() * 0.65;
        const rise = 0.75 + rand() * 0.7;
        const mid = start.clone().add(new THREE.Vector3(Math.cos(ang) * reach * 0.52, rise * 0.65, Math.sin(ang) * reach * 0.52));
        const end = start.clone().add(new THREE.Vector3(Math.cos(ang) * reach, rise, Math.sin(ang) * reach));
        const brGeo = track(createOrganicBranchGeo([start, mid, end], 0.11, 0.032, 7, 6));
        crown.add(new THREE.Mesh(brGeo, barkMat));

        // Layered outer blossom/leaf spray + secondary fork twig
        addLeafCluster(crown, end, 1.05 + rand() * 0.35, innerMat, outerMat, rand, 6);
        const forkAng = ang + (rand() > 0.5 ? 0.65 : -0.65);
        const forkEnd = mid.clone().add(new THREE.Vector3(Math.cos(forkAng) * 0.88, 0.55 + rand() * 0.35, Math.sin(forkAng) * 0.88));
        const twigGeo = track(createOrganicBranchGeo([mid, forkEnd], 0.05, 0.02, 5, 4));
        crown.add(new THREE.Mesh(twigGeo, barkMat));
        addLeafCluster(crown, forkEnd, 0.88 + rand() * 0.25, innerMat, outerMat, rand, 5);
      }
      // Crown apex with natural breathing gaps
      addLeafCluster(crown, new THREE.Vector3(leanX, trunkH + 0.82, leanZ), 1.15, innerMat, outerMat, rand, 6);
    }

    windPivots.push({
      obj: crown,
      phase: seed * 0.37,
      amp: kind === 'pine' ? 0.018 : 0.026,
      freq: 0.9 + (seed % 5) * 0.12,
      baseRotZ: 0,
      baseRotX: 0,
    });
    group.add(root);
  };

  // Curated village trees framing the panoramic bedroom window, pond, Torii & houses
  const treeSpots: [number, number, 'sakura' | 'pine' | 'maple', number][] = [
    [-7.9, 1.6, 'sakura', 0.96],
    [-8.6, -3.4, 'sakura', 1.08],
    [-9.4, 3.8, 'pine', 1.02],
    [-11.2, -6.4, 'pine', 1.12],
    [-12.9, 6.2, 'sakura', 1.0],
    [-13.9, 0.8, 'maple', 0.94],
    [-15.4, -1.6, 'sakura', 1.06],
    [-15.8, -7.2, 'pine', 1.18],
    [-17.2, 5.4, 'maple', 1.05],
    [-19.2, -5.2, 'sakura', 1.08],
    [-20.8, 4.2, 'pine', 1.15],
    [-21.8, -8.5, 'pine', 1.12],
    [-23.6, 0.6, 'maple', 1.02],
    [-25.4, -6.4, 'pine', 1.2],
    [-26.8, 2.8, 'sakura', 1.1],
    [-27.8, -2.8, 'maple', 1.04],
    [-28.5, 7.6, 'pine', 1.16],
    [-14.5, 7.8, 'sakura', 0.98],
    [-10.4, -5.0, 'maple', 0.92],
    [-31.2, -9.2, 'pine', 1.22],
    [-32.8, 1.2, 'sakura', 1.12],
    [-34.0, -4.5, 'pine', 1.2],
    [-22.4, 7.8, 'sakura', 1.06],
    [-16.4, -10.8, 'sakura', 1.1],
    [-26.4, -11.5, 'pine', 1.2],
  ];
  treeSpots.forEach(([x, z, kind, sc], i) => addJapaneseTree(x, z, kind, sc, 100 + i * 17));

  // Slender Japanese Bamboo Grove behind the fence & northern garden edge
  const addBambooCluster = (bx: number, bz: number, count: number, seed: number) => {
    const rand = mulberry32(seed);
    const cg = new THREE.Group();
    cg.position.set(bx, getGroundHeight(bx, bz) - 0.05, bz);
    for (let i = 0; i < count; i++) {
      const ox = (rand() - 0.5) * 1.6;
      const oz = (rand() - 0.5) * 1.6;
      const h = 3.2 + rand() * 2.1;
      const lean = (rand() - 0.5) * 0.45;
      const stalk = new THREE.Group();
      stalk.position.set(ox, 0, oz);
      const pts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(lean * 0.35, h * 0.5, lean * 0.2),
        new THREE.Vector3(lean, h, lean * 0.5),
      ];
      const culmGeo = track(createOrganicBranchGeo(pts, 0.042, 0.022, 6, 6));
      stalk.add(new THREE.Mesh(culmGeo, bambooCulmMat));
      // Bamboo nodal rings
      for (let n = 1; n <= 4; n++) {
        const nt = n / 5;
        const p = new THREE.CatmullRomCurve3(pts).getPointAt(nt);
        const node = new THREE.Mesh(track(new THREE.TorusGeometry(0.036, 0.009, 5, 8)), bambooNodeMat);
        node.rotation.x = Math.PI / 2;
        node.position.copy(p);
        stalk.add(node);
      }
      // Delicate upper lance leaf sprays
      for (let k = 0; k < 2; k++) {
        const card = new THREE.Mesh(sprayCardGeo, bambooLeafMat);
        card.position.set(lean * (0.78 + k * 0.2), h * (0.78 + k * 0.16), lean * 0.4);
        card.rotation.set(0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.4);
        card.scale.setScalar(0.85 + rand() * 0.35);
        stalk.add(card);
      }
      cg.add(stalk);
      windPivots.push({
        obj: stalk,
        phase: seed + i * 0.7,
        amp: 0.032,
        freq: 1.15 + rand() * 0.35,
        baseRotZ: 0,
        baseRotX: 0,
      });
    }
    group.add(cg);
  };
  addBambooCluster(-7.6, -5.8, 7, 501);
  addBambooCluster(-10.2, 6.4, 6, 602);
  addBambooCluster(-17.8, -6.4, 6, 703);

  const update = (elapsed: number, windStrength: number) => {
    const gust = Math.sin(elapsed * 0.75) * 0.55 + Math.sin(elapsed * 1.8) * 0.45;
    for (let i = 0; i < windPivots.length; i++) {
      const wp = windPivots[i];
      const sway = (Math.sin(elapsed * wp.freq + wp.phase) * 0.65 + gust * 0.35) * wp.amp * windStrength;
      wp.obj.rotation.z = wp.baseRotZ + sway;
      wp.obj.rotation.x = wp.baseRotX + Math.cos(elapsed * wp.freq * 0.8 + wp.phase) * wp.amp * 0.55 * windStrength;
    }
  };

  return {
    group,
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
