import * as THREE from 'three';
import {
  createKawaraTilePBR,
  createShojiPaperTexture,
  createTatamiTexture,
} from './villageTextures';

export interface VillageArchitectureRefs {
  group: THREE.Group;
  cottageWindowMats: THREE.MeshStandardMaterial[];
  villageSmoke: THREE.Mesh[];
  lanternLights: THREE.PointLight[];
  update: (elapsed: number, nightBlend: number, rainIntensity: number, windStrength: number) => void;
  dispose: () => void;
}

/** Graceful concave curved Japanese roof (sori flare) for machiya/pagoda. */
function createCurvedRoofGeometry(radius: number, height: number, radialSegs = 4): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, 6);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const t = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1);
    const flare = 1.0 + Math.pow(t, 2.1) * 0.24;
    const droop = -Math.sin(t * Math.PI) * height * 0.14;
    const cornerLift = ((Math.abs(x) + Math.abs(z)) / (radius * 1.4)) * Math.pow(t, 3.0) * height * 0.15;
    p.setXYZ(i, x * flare, y + droop + cornerLift, z * flare);
  }
  geo.computeVertexNormals();
  return geo;
}

function createYakisugiTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#36271d';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? '#443225' : '#2c1f16';
    ctx.fillRect(x, 0, 15, 256);
    ctx.fillStyle = 'rgba(10,7,4,0.6)';
    ctx.fillRect(x + 15, 0, 1, 256);
    // Subtle vertical wood grain
    ctx.fillStyle = 'rgba(255,235,210,0.04)';
    ctx.fillRect(x + 4, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  return tex;
}

export function buildVillageArchitecture(
  maxAniso: number,
  getGroundHeight: (x: number, z: number) => number,
  rockMat: THREE.Material,
  vermilionMat: THREE.Material,
  darkTimberMat: THREE.Material,
  lanternGlowMat: THREE.MeshStandardMaterial
): VillageArchitectureRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const kawaraPbr = createKawaraTilePBR(maxAniso);
  track(kawaraPbr.map);
  track(kawaraPbr.bumpMap);
  track(kawaraPbr.roughnessMap);

  const kawaraMat = track(
    new THREE.MeshPhysicalMaterial({
      map: kawaraPbr.map,
      bumpMap: kawaraPbr.bumpMap,
      bumpScale: 0.055,
      roughnessMap: kawaraPbr.roughnessMap,
      roughness: 0.48,
      metalness: 0.18,
      clearcoat: 0.25,
      clearcoatRoughness: 0.42,
    })
  );

  const plasterMat = track(new THREE.MeshStandardMaterial({ color: 0xede4d3, roughness: 0.92 }));
  const innerWallMat = track(new THREE.MeshStandardMaterial({ color: 0xdccfb8, roughness: 0.94, side: THREE.DoubleSide }));
  const yakisugiTex = track(createYakisugiTexture(maxAniso));
  const yakisugiMat = track(new THREE.MeshStandardMaterial({ map: yakisugiTex, roughness: 0.84 }));
  const tatamiTex = track(createTatamiTexture(maxAniso));
  const tatamiMat = track(new THREE.MeshStandardMaterial({ map: tatamiTex, roughness: 0.86 }));
  const shojiTex = track(createShojiPaperTexture(maxAniso));
  const shojiMat = track(
    new THREE.MeshStandardMaterial({
      map: shojiTex,
      emissive: 0xffb866,
      emissiveMap: shojiTex,
      emissiveIntensity: 0.85,
      roughness: 0.42,
      transparent: true,
      opacity: 0.94,
    })
  );
  const norenIndigoMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x263854,
      roughness: 0.88,
      sheen: 0.65,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color(0x6b84ad),
      side: THREE.DoubleSide,
    })
  );
  const norenCrimsonMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x8d2b24,
      roughness: 0.88,
      sheen: 0.65,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color(0xd96b62),
      side: THREE.DoubleSide,
    })
  );
  const chochinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe2be,
      emissive: 0xff7b33,
      emissiveIntensity: 1.4,
      roughness: 0.42,
    })
  );
  const scrollMat = track(new THREE.MeshStandardMaterial({ color: 0xf0e8d4, roughness: 0.88 }));
  const cushionIndigoMat = track(new THREE.MeshStandardMaterial({ color: 0x2f435c, roughness: 0.9 }));
  const cushionRustMat = track(new THREE.MeshStandardMaterial({ color: 0x8d3d2f, roughness: 0.9 }));
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: 0x4b555c, roughness: 0.28, metalness: 0.1 }));

  const cottageWindowMats: THREE.MeshStandardMaterial[] = [lanternGlowMat, chochinMat, shojiMat];
  const villageSmoke: THREE.Mesh[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const norenPanels: { mesh: THREE.Mesh; phase: number }[] = [];
  const lanternSways: { group: THREE.Group; phase: number }[] = [];

  const houseRoofGeo = track(createCurvedRoofGeometry(2.68, 1.42, 4));
  const lanternBodyGeo = track(new THREE.SphereGeometry(0.11, 12, 10));
  const lanternCapGeo = track(new THREE.CylinderGeometry(0.056, 0.056, 0.036, 10));

  const addJapaneseHouse = (
    cx: number,
    cz: number,
    rotY: number,
    scale: number,
    withInterior: boolean,
    withRealLight: boolean
  ) => {
    const hg = new THREE.Group();
    hg.position.set(cx, getGroundHeight(cx, cz) - 0.08, cz);
    hg.rotation.y = rotY;
    hg.scale.setScalar(scale);

    // Stacked river-stone foundation + stepped front entry stone (kutsunugi-ishi)
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(3.08, 0.46, 2.38)), rockMat);
    base.position.y = 0.23;
    hg.add(base);
    const entryStone = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.24, 0.52)), rockMat);
    entryStone.position.set(0, 0.12, 1.5);
    hg.add(entryStone);

    // Raised wooden engawa veranda & structural deck posts
    const engawa = new THREE.Mesh(track(new THREE.BoxGeometry(3.08, 0.12, 0.56)), darkTimberMat);
    engawa.position.set(0, 0.48, 1.24);
    hg.add(engawa);
    [-1.44, 1.44].forEach((px) => {
      const vp = new THREE.Mesh(track(new THREE.BoxGeometry(0.095, 1.42, 0.095)), darkTimberMat);
      vp.position.set(px, 1.24, 1.44);
      hg.add(vp);
    });

    if (withInterior) {
      // Hollow 3D Japanese room interior visible directly through parted sliding shoji doors!
      const floorTatami = new THREE.Mesh(track(new THREE.PlaneGeometry(2.68, 1.98)), tatamiMat);
      floorTatami.rotation.x = -Math.PI / 2;
      floorTatami.position.set(0, 0.55, 0);
      hg.add(floorTatami);

      // Interior back & side plaster walls
      const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 1.45, 0.1)), innerWallMat);
      backWall.position.set(0, 1.27, -1.0);
      hg.add(backWall);
      [-1.36, 1.36].forEach((sx) => {
        const sw = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.45, 2.08)), innerWallMat);
        sw.position.set(sx, 1.27, 0);
        hg.add(sw);
      });
      // Lower yakisugi outer cladding wrapping sides & back
      const backClad = new THREE.Mesh(track(new THREE.BoxGeometry(2.84, 0.65, 0.06)), yakisugiMat);
      backClad.position.set(0, 0.84, -1.07);
      hg.add(backClad);
      [-1.43, 1.43].forEach((sx) => {
        const sc = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.65, 2.14)), yakisugiMat);
        sc.position.set(sx, 0.84, 0);
        hg.add(sc);
      });
      // Interior wood ceiling with exposed dark beam
      const ceil = new THREE.Mesh(track(new THREE.PlaneGeometry(2.74, 2.04)), darkTimberMat);
      ceil.rotation.x = Math.PI / 2;
      ceil.position.set(0, 1.92, 0);
      hg.add(ceil);

      // Traditional Tokonoma alcove hanging scroll on back wall
      const scroll = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.82)), scrollMat);
      scroll.position.set(0, 1.32, -0.94);
      hg.add(scroll);
      const scrollRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 6)), darkTimberMat);
      scrollRod.rotation.z = Math.PI / 2;
      scrollRod.position.set(0, 0.9, -0.935);
      hg.add(scrollRod);

      // Low Chabudai tea table + ceramic teapot + 2 tea cups + Zabuton cushions
      const tableTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.045, 0.62)), darkTimberMat);
      tableTop.position.set(0, 0.8, 0.08);
      hg.add(tableTop);
      [
        [-0.36, -0.22],
        [0.36, -0.22],
        [-0.36, 0.22],
        [0.36, 0.22],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.25, 0.045)), darkTimberMat);
        leg.position.set(lx, 0.67, 0.08 + lz);
        hg.add(leg);
      });
      const teapot = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 10, 8)), ceramicMat);
      teapot.scale.set(1, 0.78, 1);
      teapot.position.set(-0.1, 0.86, 0.08);
      hg.add(teapot);
      [
        [0.14, 0.12],
        [0.1, -0.08],
      ].forEach(([cxOff, czOff]) => {
        const cup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.022, 0.048, 8)), scrollMat);
        cup.position.set(cxOff, 0.845, 0.08 + czOff);
        hg.add(cup);
      });
      [
        [-0.68, 0.08, cushionIndigoMat],
        [0.68, 0.08, cushionRustMat],
      ].forEach(([zx, zz, zm]) => {
        const zab = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.055, 0.38)), zm as THREE.Material);
        zab.position.set(zx as number, 0.58, zz as number);
        hg.add(zab);
      });

      // Warm hanging Andon interior paper lamp
      const andon = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.28, 0.24)), chochinMat);
      andon.position.set(0, 1.56, 0.08);
      hg.add(andon);

      // Parted front sliding shoji panels (leaving a warm inviting center view inside!)
      [-0.96, 0.96].forEach((sx) => {
        const panel = new THREE.Mesh(track(new THREE.PlaneGeometry(0.76, 1.32)), shojiMat);
        panel.position.set(sx, 1.2, 1.04);
        hg.add(panel);
      });
      // Side shoji windows
      [
        [1.42, Math.PI / 2],
        [-1.42, -Math.PI / 2],
      ].forEach(([sx, ry]) => {
        const sw = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 0.72)), shojiMat);
        sw.position.set(sx, 1.22, 0);
        sw.rotation.y = ry;
        hg.add(sw);
      });
    } else {
      // Distant cottage shell (lighter geometry for performance)
      const lowerBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.82, 0.68, 2.12)), yakisugiMat);
      lowerBody.position.y = 0.78;
      hg.add(lowerBody);
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.9, 2.1)), plasterMat);
      body.position.y = 1.54;
      hg.add(body);
      [
        [-0.72, 1.12, 1.06, 0, 0.85, 1.02],
        [0.72, 1.12, 1.06, 0, 0.85, 1.02],
        [1.41, 1.15, 0.0, Math.PI / 2, 0.95, 0.72],
        [-1.41, 1.15, 0.0, -Math.PI / 2, 0.95, 0.72],
      ].forEach(([wx, wy, wz, wr, ww, wh]) => {
        const sm = new THREE.Mesh(track(new THREE.PlaneGeometry(ww, wh)), shojiMat);
        sm.position.set(wx, wy, wz);
        sm.rotation.y = wr;
        hg.add(sm);
      });
    }

    // Horizontal lintel beam & corner structural timber posts
    const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(2.98, 0.11, 2.26)), darkTimberMat);
    lintel.position.y = 1.96;
    hg.add(lintel);
    [
      [-1.41, -1.06],
      [1.41, -1.06],
      [-1.41, 1.06],
      [1.41, 1.06],
    ].forEach(([tx, tz]) => {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 1.55, 0.11)), darkTimberMat);
      post.position.set(tx, 1.2, tz);
      hg.add(post);
    });

    // Exposed wooden roof rafters (taruki) beneath eaves
    for (let ri = -5; ri <= 5; ri++) {
      const rafter = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.06, 2.82)), darkTimberMat);
      rafter.position.set(ri * 0.28, 1.99, 0.08);
      hg.add(rafter);
    }

    // Concave sori kawara tiled roof + ridge beam + onigawara end caps
    const roof = new THREE.Mesh(houseRoofGeo, kawaraMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.28, 1.0, 1.04);
    roof.position.y = 2.55;
    hg.add(roof);

    const ridge = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.22, 0.28)), darkTimberMat);
    ridge.position.y = 3.24;
    hg.add(ridge);
    [-0.94, 0.94].forEach((ox) => {
      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.36, 0.32)), rockMat);
      cap.position.set(ox, 3.3, 0);
      hg.add(cap);
    });

    // Traditional indigo/crimson noren split doorway curtain with gentle breeze sway
    const nMat = Math.abs(Math.round(cx)) % 2 === 0 ? norenIndigoMat : norenCrimsonMat;
    [-0.24, 0.0, 0.24].forEach((nx, ni) => {
      const panel = new THREE.Mesh(track(new THREE.PlaneGeometry(0.21, 0.44)), nMat);
      panel.position.set(nx, 1.66, 1.44);
      hg.add(panel);
      norenPanels.push({ mesh: panel, phase: Math.abs(cx) * 0.3 + ni * 0.65 });
    });

    // Hanging chōchin paper lanterns with real timber rims & gentle sway
    [-1.14, 1.14].forEach((lx, li) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 1.88, 1.46);
      const lBody = new THREE.Mesh(lanternBodyGeo, chochinMat);
      lBody.scale.set(0.84, 1.28, 0.84);
      lBody.position.y = -0.16;
      lg.add(lBody);
      const capTop = new THREE.Mesh(lanternCapGeo, darkTimberMat);
      capTop.position.y = -0.02;
      lg.add(capTop);
      const capBot = new THREE.Mesh(lanternCapGeo, darkTimberMat);
      capBot.position.y = -0.3;
      lg.add(capBot);
      hg.add(lg);
      lanternSways.push({ group: lg, phase: Math.abs(cx) * 0.2 + li * 1.4 });
    });

    if (withRealLight) {
      // Gentle warm porch PointLight on foreground hero cottage
      const pl = new THREE.PointLight(0xffb45c, 1.1, 6.5, 1.8);
      pl.position.set(0, 1.5, 1.6);
      hg.add(pl);
      lanternLights.push(pl);
    }

    // Gentle chimney smoke wisps
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.16 + s * 0.08, 7, 5)),
        track(new THREE.MeshBasicMaterial({ color: 0xe6e0d6, transparent: true, opacity: 0.18, depthWrite: false }))
      );
      puff.position.set(0.65, 3.2 + s * 0.46, -0.25);
      puff.userData.baseY = 3.2;
      puff.userData.phase = s * 0.33 + Math.abs(cx) * 0.1;
      villageSmoke.push(puff);
      hg.add(puff);
    }

    group.add(hg);
  };

  // Foreground 2 cottages get FULL hollow explorable 3D tatami interiors!
  addJapaneseHouse(-14.6, -4.6, 1.25, 1.02, true, true);
  addJapaneseHouse(-18.2, 2.2, 1.72, 1.12, true, false);
  addJapaneseHouse(-22.5, -2.8, 1.38, 1.06, false, false);
  addJapaneseHouse(-24.8, 5.4, 2.05, 0.98, false, false);
  addJapaneseHouse(-19.5, -8.4, 1.02, 0.94, false, false);
  addJapaneseHouse(-27.8, -0.5, 1.62, 1.0, false, false);

  // Vermilion Shinto Torii Gate framing the stone path
  const toriiGroup = new THREE.Group();
  const tx0 = -9.6;
  const tz0 = -0.35;
  toriiGroup.position.set(tx0, getGroundHeight(tx0, tz0), tz0);
  toriiGroup.rotation.y = Math.PI / 2;
  [-0.95, 0.95].forEach((px) => {
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 12)), rockMat);
    base.position.set(px, 0.13, 0);
    toriiGroup.add(base);
    const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 2.55, 12)), vermilionMat);
    pillar.position.set(px, 1.4, 0);
    toriiGroup.add(pillar);
  });
  const nuki = new THREE.Mesh(track(new THREE.BoxGeometry(2.55, 0.14, 0.14)), vermilionMat);
  nuki.position.set(0, 2.18, 0);
  toriiGroup.add(nuki);
  const kasagi = new THREE.Mesh(track(new THREE.BoxGeometry(3.25, 0.2, 0.26)), vermilionMat);
  kasagi.position.set(0, 2.68, 0);
  toriiGroup.add(kasagi);
  [-1.78, 1.78].forEach((txTip) => {
    const tip = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.18, 0.25)), vermilionMat);
    tip.position.set(txTip, 2.74, 0);
    tip.rotation.z = txTip > 0 ? 0.28 : -0.28;
    toriiGroup.add(tip);
    const tipCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.075, 0.29)), darkTimberMat);
    tipCap.position.set(txTip, 2.83, 0);
    tipCap.rotation.z = txTip > 0 ? 0.28 : -0.28;
    toriiGroup.add(tipCap);
  });
  const kasagiCap = new THREE.Mesh(track(new THREE.BoxGeometry(3.28, 0.08, 0.3)), darkTimberMat);
  kasagiCap.position.set(0, 2.78, 0);
  toriiGroup.add(kasagiCap);
  const plaque = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.44, 0.09)), darkTimberMat);
  plaque.position.set(0, 2.42, 0.02);
  toriiGroup.add(plaque);
  group.add(toriiGroup);

  // 3-Tiered Vermilion Japanese Pagoda perched on the hillside
  const pagodaGroup = new THREE.Group();
  const pgX = -29.5;
  const pgZ = -6.2;
  pagodaGroup.position.set(pgX, getGroundHeight(pgX, pgZ) - 0.1, pgZ);
  const pagodaRoofBaseGeo = track(createCurvedRoofGeometry(1.98, 0.78, 4));
  for (let tier = 0; tier < 3; tier++) {
    const s = 1 - tier * 0.18;
    const ty = tier * 1.48;
    const core = new THREE.Mesh(track(new THREE.BoxGeometry(1.55 * s, 1.08, 1.55 * s)), vermilionMat);
    core.position.y = ty + 0.54;
    pagodaGroup.add(core);
    const balcony = new THREE.Mesh(track(new THREE.BoxGeometry(1.78 * s, 0.14, 1.78 * s)), darkTimberMat);
    balcony.position.y = ty + 0.18;
    pagodaGroup.add(balcony);
    const tierRoof = new THREE.Mesh(pagodaRoofBaseGeo, kawaraMat);
    tierRoof.rotation.y = Math.PI / 4;
    tierRoof.scale.setScalar(s);
    tierRoof.position.y = ty + 1.3;
    pagodaGroup.add(tierRoof);
  }
  const spire = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.07, 1.35, 8)),
    track(new THREE.MeshStandardMaterial({ color: 0xd4ac52, metalness: 0.88, roughness: 0.22 }))
  );
  spire.position.y = 5.1;
  pagodaGroup.add(spire);
  group.add(pagodaGroup);

  const update = (elapsed: number, nightBlend: number, rainIntensity: number, windStrength: number) => {
    // Gently brighten lanterns & shoji interiors toward dusk/night
    const warmBoost = 0.65 + nightBlend * 1.15;
    shojiMat.emissiveIntensity = 0.55 + nightBlend * 1.15;
    chochinMat.emissiveIntensity = 1.05 + nightBlend * 1.35 + Math.sin(elapsed * 4.5) * 0.08;
    lanternGlowMat.emissiveIntensity = 1.0 + nightBlend * 1.4 + Math.sin(elapsed * 3.8) * 0.07;
    for (let i = 0; i < lanternLights.length; i++) {
      lanternLights[i].intensity = warmBoost * 1.1;
    }

    // Subtle wet sheen on ceramic kawara roof tiles during rain
    kawaraMat.roughness = THREE.MathUtils.lerp(0.48, 0.22, rainIntensity);
    kawaraMat.clearcoat = THREE.MathUtils.lerp(0.25, 0.72, rainIntensity);

    // Noren curtains & chōchin lanterns swaying gently in the wind
    for (let i = 0; i < norenPanels.length; i++) {
      const np = norenPanels[i];
      np.mesh.rotation.x = Math.sin(elapsed * 1.8 + np.phase) * 0.09 * windStrength;
    }
    for (let i = 0; i < lanternSways.length; i++) {
      const ls = lanternSways[i];
      ls.group.rotation.z = Math.sin(elapsed * 1.35 + ls.phase) * 0.06 * windStrength;
    }
  };

  return {
    group,
    cottageWindowMats,
    villageSmoke,
    lanternLights,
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
