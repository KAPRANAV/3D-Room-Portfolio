import * as THREE from 'three';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface QualityProfile {
  tier: GraphicsQuality;
  maxPixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  bloomEnabled: boolean;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  aoEnabled: boolean;
  grassNearCount: number;
  grassMidCount: number;
  useClearcoat: boolean;
}

export function detectGraphicsQuality(isSoftwareGl: boolean): GraphicsQuality {
  if (isSoftwareGl) return 'low';
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const mem =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8
      : 8;
  if (cores <= 2 || mem <= 2) return 'low';
  if (cores <= 4 || mem <= 4) return 'medium';
  return 'high';
}

export function getQualityProfile(tier: GraphicsQuality, deviceDpr: number): QualityProfile {
  if (tier === 'low') {
    return {
      tier,
      maxPixelRatio: 1,
      shadowsEnabled: false,
      shadowMapSize: 512,
      bloomEnabled: false,
      bloomStrength: 0,
      bloomRadius: 0,
      bloomThreshold: 1.2,
      aoEnabled: false,
      grassNearCount: 500,
      grassMidCount: 300,
      useClearcoat: false,
    };
  }
  if (tier === 'medium') {
    return {
      tier,
      maxPixelRatio: Math.min(deviceDpr, 1.25),
      shadowsEnabled: true,
      shadowMapSize: 1024,
      bloomEnabled: false,
      bloomStrength: 0,
      bloomRadius: 0,
      bloomThreshold: 1.2,
      aoEnabled: true,
      grassNearCount: 1000,
      grassMidCount: 700,
      useClearcoat: true,
    };
  }
  return {
    tier,
    maxPixelRatio: Math.min(deviceDpr, 1.25),
    shadowsEnabled: true,
    shadowMapSize: 1024,
    bloomEnabled: false,
    bloomStrength: 0,
    bloomRadius: 0,
    bloomThreshold: 1.2,
    aoEnabled: true,
    grassNearCount: 1600,
    grassMidCount: 1100,
    useClearcoat: true,
  };
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Smooth 2D value noise in [0, 1]. */
export function valueNoise2D(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}

/** Multi-octave fractional Brownian motion in [0, ~1]. */
export function fbm2D(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, y * freq) * amp;
    norm += amp;
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum / norm;
}

/** Soft radial contact ambient occlusion decal texture (no harsh dark halos). */
export function createContactAOTexture(strength = 0.44): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, `rgba(12, 10, 8, ${strength})`);
  g.addColorStop(0.5, `rgba(12, 10, 8, ${strength * 0.42})`);
  g.addColorStop(0.82, `rgba(12, 10, 8, ${strength * 0.12})`);
  g.addColorStop(1, 'rgba(12, 10, 8, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** Subtle linear edge AO gradient for wall-floor & corner intersections. */
export function createCornerAOTexture(strength = 0.28): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(14, 11, 9, 0)');
  g.addColorStop(0.55, `rgba(14, 11, 9, ${strength * 0.28})`);
  g.addColorStop(1, `rgba(14, 11, 9, ${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
