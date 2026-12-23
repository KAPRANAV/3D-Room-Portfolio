import * as THREE from 'three';

export type WeatherKind = 'clear' | 'rain' | 'thunder' | 'sakura';

/** Smoothly interpolated outdoor climate state shared strictly with the Japanese village. */
export const villageWeatherState = {
  rainIntensity: 0,
  nightBlend: 0,
  windStrength: 0.9,
  storminess: 0,
};

export interface WeatherSkyRefs {
  group: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    scene: THREE.Scene,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    rimLight: THREE.DirectionalLight,
    moteMat: THREE.PointsMaterial,
    allLightsOff: boolean,
    partialDim: boolean,
    inLabOrArena: boolean
  ) => void;
  dispose: () => void;
}

const WEATHER_ORDER: WeatherKind[] = ['clear', 'rain', 'thunder', 'sakura'];
const WEATHER_DURATION = 18.0;
const DAY_CYCLE_DURATION = 72.0;

function lerpColor(a: number, b: number, t: number, out: THREE.Color) {
  out.setHex(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
  return out;
}

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uTime;
  uniform float uStorm;
  uniform float uNight;
  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Smooth atmospheric gradient from horizon -> mid -> zenith
    vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
    sky = mix(sky, uTopColor, smoothstep(0.22, 0.88, h));

    // Sun / Moon atmospheric scattering & disc
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunGlow = pow(sunDot, 12.0) * 0.42 + pow(sunDot, 96.0) * 0.65;
    float sunDisc = smoothstep(0.9985, 0.9995, sunDot);
    sky += uSunColor * (sunGlow * (1.0 - uStorm * 0.75) + sunDisc * 1.4 * (1.0 - uStorm * 0.85));

    // Subtle procedural stars at night
    if (uNight > 0.01 && h > 0.05) {
      vec2 starUv = floor(dir.xz / max(0.15, dir.y + 0.25) * 140.0);
      float s = hash(starUv);
      if (s > 0.993) {
        float tw = 0.5 + 0.5 * sin(uTime * 2.5 + s * 100.0);
        sky += vec3(0.85, 0.92, 1.0) * tw * uNight * (1.0 - uStorm * 0.9) * smoothstep(0.05, 0.35, h);
      }
    }

    // Procedural FBM clouds projected onto sky hemisphere
    if (dir.y > 0.02) {
      vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.35 + vec2(uTime * 0.016, uTime * 0.006);
      float n = fbm(cloudUv);
      float cloudCov = mix(0.48, 0.28, uStorm);
      float cloudMask = smoothstep(cloudCov, cloudCov + 0.28, n) * smoothstep(0.02, 0.22, dir.y);
      vec3 cloudBright = mix(vec3(1.0, 0.97, 0.94), uSunColor * 1.1, 0.35);
      cloudBright = mix(cloudBright, vec3(0.18, 0.22, 0.32), uNight * 0.8);
      cloudBright = mix(cloudBright, vec3(0.28, 0.32, 0.38), uStorm * 0.75);
      float cloudShade = smoothstep(cloudCov + 0.1, cloudCov + 0.45, n);
      vec3 cloudCol = mix(cloudBright, cloudBright * 0.72, cloudShade * 0.55);
      sky = mix(sky, cloudCol, cloudMask * (0.72 + uStorm * 0.22));
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

/**
 * Real GLSL atmospheric sky shader + automatic time-of-day & outdoor weather
 * (Clear, Rain, Thunderstorm, Sakura + Fireflies).
 */
export function buildWeatherSky(): WeatherSkyRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x3b7bc4) },
    uMidColor: { value: new THREE.Color(0x87c2ec) },
    uHorizonColor: { value: new THREE.Color(0xd8ecf8) },
    uSunDir: { value: new THREE.Vector3(-0.8, 0.35, 0.2).normalize() },
    uSunColor: { value: new THREE.Color(0xffe4bd) },
    uTime: { value: 0 },
    uStorm: { value: 0 },
    uNight: { value: 0 },
  };

  const skyMat = track(
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  const skyDome = new THREE.Mesh(track(new THREE.SphereGeometry(120, 40, 24)), skyMat);
  group.add(skyDome);

  // Rain Streaks (outside West window: x in [-34..-6.2], z in [-16..+12])
  const rainCount = 700;
  const rainPos = new Float32Array(rainCount * 6);
  const rainSpeed = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const rx = -6.2 - ((i * 1.73) % 27);
    const ry = ((i * 2.41) % 14);
    const rz = -16 + ((i * 3.19) % 28);
    rainPos[i * 6] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.14;
    rainPos[i * 6 + 4] = ry - 0.68;
    rainPos[i * 6 + 5] = rz + 0.08;
    rainSpeed[i] = 14.5 + (i % 7) * 1.8;
  }
  const rainGeo = track(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = track(
    new THREE.LineBasicMaterial({
      color: 0xcbe0f0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  group.add(rainLines);

  // Thunderstorm Lightning Bolts (pulses hemiLight instead of adding a global PointLight to every shader)
  const labBgColor = new THREE.Color(0x090d14);

  const boltMat = track(
    new THREE.LineBasicMaterial({
      color: 0xeef8ff,
      transparent: true,
      opacity: 0,
    })
  );
  const boltPts = new Float32Array(12 * 3);
  const boltGeo = track(new THREE.BufferGeometry());
  boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPts, 3));
  const boltLine = new THREE.Line(boltGeo, boltMat);
  boltLine.visible = false;
  group.add(boltLine);

  // Drifting Sakura Petals
  const petalCount = 160;
  const petalGeo = track(new THREE.PlaneGeometry(0.085, 0.055));
  const petalMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffbfd3,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
  );
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petalInst.visible = false;
  const petalDummy = new THREE.Object3D();
  const petalState = Array.from({ length: petalCount }, (_, i) => ({
    x: -6.4 - ((i * 2.13) % 20),
    y: 0.4 + ((i * 1.17) % 6.5),
    z: -13 + ((i * 1.87) % 22),
    speedY: 0.42 + (i % 5) * 0.1,
    phase: i * 0.47,
  }));
  group.add(petalInst);

  // Peaceful Forest Fireflies / Pollen Motes
  const fireflyCount = 48;
  const fireflyPos = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    fireflyPos[i * 3] = -6.8 - ((i * 2.31) % 18);
    fireflyPos[i * 3 + 1] = 0.6 + ((i * 0.97) % 4.2);
    fireflyPos[i * 3 + 2] = -10 + ((i * 1.73) % 19);
  }
  const fireflyGeo = track(new THREE.BufferGeometry());
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyMat = track(
    new THREE.PointsMaterial({
      color: 0xffe699,
      size: 0.11,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  group.add(fireflies);

  let nextLightningAt = 2.0;
  let lightningLife = 0;

  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpHor = new THREE.Color();
  const tmpFog = new THREE.Color();
  const tmpSun = new THREE.Color();

  const update = (
    dt: number,
    elapsed: number,
    scene: THREE.Scene,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    rimLight: THREE.DirectionalLight,
    moteMat: THREE.PointsMaterial,
    allLightsOff: boolean,
    partialDim: boolean,
    inLabOrArena: boolean
  ) => {
    group.visible = !inLabOrArena;
    if (inLabOrArena) {
      scene.background = labBgColor;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(0x090d14);
        scene.fog.density = 0.0; // Completely clear inside Armor Lab & Training Room
      }
      return;
    }

    const dayT = (elapsed % DAY_CYCLE_DURATION) / DAY_CYCLE_DURATION;
    const wIdx = Math.floor(elapsed / WEATHER_DURATION) % WEATHER_ORDER.length;
    const weather: WeatherKind = WEATHER_ORDER[wIdx];
    const wLocal = (elapsed % WEATHER_DURATION) / WEATHER_DURATION;
    const wFade = Math.min(1, wLocal * 6) * Math.min(1, (1 - wLocal) * 6);
    const stormy = weather === 'rain' ? 0.52 * wFade : weather === 'thunder' ? 0.86 * wFade : 0;
    const rainTarget = weather === 'rain' ? 0.55 * wFade : weather === 'thunder' ? 1.0 * wFade : 0;
    const windTarget = weather === 'thunder' ? 1.55 : weather === 'rain' ? 1.25 : weather === 'sakura' ? 1.1 : 0.85;

    let sunY = 5.5;
    let sunInt = 2.6;
    let nightBlend = 0;

    if (dayT < 0.25) {
      const p = dayT / 0.25;
      lerpColor(0x3a5b8c, 0x266bc2, p, tmpTop);
      lerpColor(0xdca48c, 0x82bfe8, p, tmpMid);
      lerpColor(0xf6cca3, 0xd8ecf8, p, tmpHor);
      lerpColor(0xffcd99, 0xfff6e8, p, tmpSun);
      sunY = THREE.MathUtils.lerp(2.4, 5.8, p);
      sunInt = THREE.MathUtils.lerp(1.9, 2.9, p);
    } else if (dayT < 0.55) {
      const p = (dayT - 0.25) / 0.3;
      lerpColor(0x266bc2, 0x3569ad, p, tmpTop);
      lerpColor(0x82bfe8, 0x99c6e8, p, tmpMid);
      lerpColor(0xd8ecf8, 0xebdccb, p, tmpHor);
      lerpColor(0xfff6e8, 0xffe4bd, p, tmpSun);
      sunY = THREE.MathUtils.lerp(5.8, 6.6, Math.sin(p * Math.PI));
      sunInt = 3.0;
    } else if (dayT < 0.78) {
      const p = (dayT - 0.55) / 0.23;
      lerpColor(0x3569ad, 0x161f3d, p, tmpTop);
      lerpColor(0x99c6e8, 0x7b4c69, p, tmpMid);
      lerpColor(0xebdccb, 0xe38c5a, p, tmpHor);
      lerpColor(0xffe4bd, 0xff9b54, p, tmpSun);
      sunY = THREE.MathUtils.lerp(5.4, 1.8, p);
      sunInt = THREE.MathUtils.lerp(2.8, 1.35, p);
      nightBlend = Math.max(0, (p - 0.75) / 0.25);
    } else {
      const p = (dayT - 0.78) / 0.22;
      nightBlend = p < 0.8 ? 1 : 1 - (p - 0.8) / 0.2;
      lerpColor(0x161f3d, 0x070d1c, Math.min(1, p * 3), tmpTop);
      lerpColor(0x7b4c69, 0x13203b, Math.min(1, p * 3), tmpMid);
      lerpColor(0xe38c5a, 0x1d2e4a, Math.min(1, p * 3), tmpHor);
      tmpSun.setHex(0x88a8e0);
      sunY = 5.0;
      sunInt = 0.72;
    }

    if (stormy > 0.01) {
      tmpTop.lerp(new THREE.Color(0x28313d), stormy * 0.62);
      tmpMid.lerp(new THREE.Color(0x3d4857), stormy * 0.62);
      tmpHor.lerp(new THREE.Color(0x556270), stormy * 0.62);
      sunInt *= 1 - stormy * 0.6;
    }

    skyUniforms.uTopColor.value.copy(tmpTop);
    skyUniforms.uMidColor.value.copy(tmpMid);
    skyUniforms.uHorizonColor.value.copy(tmpHor);
    skyUniforms.uSunColor.value.copy(tmpSun);
    skyUniforms.uSunDir.value.set(-0.85, sunY * 0.075, 0.16).normalize();
    skyUniforms.uTime.value = elapsed;
    skyUniforms.uStorm.value = stormy;
    skyUniforms.uNight.value = nightBlend;

    // Smoothly interpolate shared village weather parameters (no abrupt pops)
    const smoothDt = Math.min(0.05, dt);
    villageWeatherState.rainIntensity = THREE.MathUtils.damp(villageWeatherState.rainIntensity, rainTarget, 1.8, smoothDt);
    villageWeatherState.nightBlend = THREE.MathUtils.damp(villageWeatherState.nightBlend, nightBlend, 1.4, smoothDt);
    villageWeatherState.windStrength = THREE.MathUtils.damp(villageWeatherState.windStrength, windTarget, 1.5, smoothDt);
    villageWeatherState.storminess = THREE.MathUtils.damp(villageWeatherState.storminess, stormy, 1.6, smoothDt);

    tmpFog.copy(tmpHor).lerp(tmpMid, 0.35);
    scene.background = tmpFog;
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(tmpFog);
      scene.fog.density = 0.00018 + stormy * 0.00045;
    }

    const indoorDim = allLightsOff ? 0.35 : partialDim ? 0.75 : 1.0;
    sunLight.color.copy(tmpSun);
    sunLight.intensity = sunInt * indoorDim;
    sunLight.position.set(-14.0, sunY, 2.2);
    hemiLight.color.copy(tmpMid);
    hemiLight.groundColor.setHex(nightBlend > 0.5 ? 0x161924 : 0x4f4134);
    hemiLight.intensity = (nightBlend > 0.5 ? 0.24 : 0.55) * indoorDim;
    rimLight.intensity = 0;
    moteMat.opacity = allLightsOff ? 0.02 : nightBlend > 0.5 ? 0.04 : 0.07;

    // Rain & Thunderstorm
    const rainActive = weather === 'rain' || weather === 'thunder';
    rainLines.visible = rainActive && wFade > 0.03;
    if (rainLines.visible) {
      rainMat.opacity = (weather === 'thunder' ? 0.62 : 0.44) * wFade;
      const arr = (rainGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
      const windX = weather === 'thunder' ? -3.2 : -1.4;
      for (let i = 0; i < rainCount; i++) {
        const idx = i * 6;
        const spd = rainSpeed[i];
        arr[idx] += windX * dt;
        arr[idx + 1] -= spd * dt;
        arr[idx + 2] += 1.1 * dt;
        if (arr[idx + 1] < 0) {
          arr[idx] = -6.2 - ((i * 1.73) % 27);
          arr[idx + 1] = 13.5 + (i % 3);
          arr[idx + 2] = -16 + ((i * 3.19) % 28);
        }
        arr[idx + 3] = arr[idx] + windX * 0.045;
        arr[idx + 4] = arr[idx + 1] - 0.68;
        arr[idx + 5] = arr[idx + 2] + 0.05;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Lightning
    if (weather === 'thunder' && wFade > 0.25 && elapsed > nextLightningAt) {
      nextLightningAt = elapsed + 2.2 + ((Math.sin(elapsed * 13.7) * 0.5 + 0.5) * 2.6);
      lightningLife = 0.28;
      const bx = -18 - (Math.sin(elapsed * 7.1) * 0.5 + 0.5) * 14;
      const bz = -10 + (Math.cos(elapsed * 5.3) * 0.5 + 0.5) * 18;
      const bArr = (boltGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let k = 0; k < 12; k++) {
        const frac = k / 11;
        bArr[k * 3] = bx + Math.sin(k * 4.3 + elapsed) * 0.9;
        bArr[k * 3 + 1] = 15 * (1 - frac);
        bArr[k * 3 + 2] = bz + Math.cos(k * 3.7 + elapsed) * 1.1;
      }
      boltGeo.attributes.position.needsUpdate = true;
    }
    if (lightningLife > 0) {
      lightningLife = Math.max(0, lightningLife - dt);
      const flicker = Math.sin(lightningLife * 95) > -0.2 ? 1 : 0.2;
      boltLine.visible = true;
      boltMat.opacity = (lightningLife / 0.28) * flicker;
      hemiLight.intensity += 0.9 * (lightningLife / 0.28) * flicker;
    } else {
      boltLine.visible = false;
    }

    // Sakura Petals
    petalInst.visible = weather === 'sakura' && wFade > 0.05;
    if (petalInst.visible) {
      petalMat.opacity = 0.88 * wFade;
      for (let i = 0; i < petalCount; i++) {
        const p = petalState[i];
        p.y -= p.speedY * dt;
        p.x -= (0.35 + Math.sin(elapsed + p.phase) * 0.22) * dt;
        p.z += (0.65 + Math.cos(elapsed * 0.9 + p.phase) * 0.25) * dt;
        if (p.y < 0.05) {
          p.y = 6.8 + (i % 3) * 0.5;
          p.x = -6.4 - ((i * 2.13) % 20);
          p.z = -13 + ((i * 1.87) % 22);
        }
        petalDummy.position.set(p.x, p.y, p.z);
        petalDummy.rotation.set(elapsed * 1.9 + p.phase, elapsed * 1.4 + p.phase, elapsed * 2.2);
        petalDummy.updateMatrix();
        petalInst.setMatrixAt(i, petalDummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;
    }

    // Forest Fireflies / Motes
    fireflies.visible = !rainActive;
    if (fireflies.visible) {
      fireflyMat.opacity = (nightBlend > 0.5 ? 0.85 : 0.45) * (0.7 + Math.sin(elapsed * 2.5) * 0.3);
      const fArr = (fireflyGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < fireflyCount; i++) {
        fArr[i * 3 + 1] += Math.sin(elapsed * 1.4 + i) * 0.14 * dt;
        fArr[i * 3 + 2] += Math.cos(elapsed * 0.9 + i * 0.7) * 0.22 * dt;
      }
      fireflyGeo.attributes.position.needsUpdate = true;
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
