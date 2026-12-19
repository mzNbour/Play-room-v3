import * as THREE from 'three';
import { applyAiSurface } from './aiStageTextures';
import {
  makeBullseyeTexture,
  type RangeStage,
  type ShootableTarget,
  type StageBounds,
  type StageCollider,
  type WalkableSurface,
} from './rangeStage';

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function streamCenterZ(x: number): number {
  return -21.0 + Math.sin(x * 0.07) * 3.6;
}

/**
 * Continuous analytic elevation function for the entire mountain valley & outer ridges.
 * Strictly >= 0 across the playable arena so supportY >= 0 holds everywhere.
 */
export function mountainHeightAt(x: number, z: number): number {
  // Base valley gradient rising gently from South (z=14) toward North (z=-84)
  const northT = smoothstep(14, -84, z);
  let h = 0.55 + northT * 2.9;

  // Natural rolling alpine topography
  h +=
    Math.sin(x * 0.065 + 0.4) * Math.cos(z * 0.055 - 0.3) * 0.85 +
    Math.sin(x * 0.14 - z * 0.11) * 0.32 +
    Math.cos((x + z) * 0.09) * 0.25;

  // West Granite Ridge rising smoothly (west side x < -14, mid-north)
  const westRidge = smoothstep(-10, -34, x) * smoothstep(-25, -45, z) * smoothstep(-76, -54, z);
  h += westRidge * 2.8;

  // East Shrine Terrace (east side x > 14, z around -44)
  const eastTerrace = smoothstep(12, 26, x) * smoothstep(-25, -42, z) * smoothstep(-72, -52, z);
  h += eastTerrace * 2.15;

  // Central Fire Lookout Knoll around (2, -46)
  const dKnoll = Math.hypot(x - 2, z + 46);
  h += (1 - smoothstep(4.5, 16.5, dKnoll)) * 1.95;

  // North Expedition Camp gentle bowl around (0, -72)
  const dCamp = Math.hypot(x * 0.72, z + 72);
  const campBlend = 1 - smoothstep(6, 17, dCamp);
  h = THREE.MathUtils.lerp(h, 3.65, campBlend * 0.88);

  // Flatten specific walkable architectural pads cleanly
  // 1. South Trailhead Clearing (0, 2)
  const dTrailhead = Math.hypot(x, z - 2);
  h = THREE.MathUtils.lerp(h, 0.55, (1 - smoothstep(3.8, 8.5, dTrailhead)) * 0.96);

  // 2. Ranger Log Cabin Pad (-16, -3)
  const dCabin = Math.max(Math.abs(x + 16) / 6.2, Math.abs(z + 3) / 5.4);
  h = THREE.MathUtils.lerp(h, 0.95, (1 - smoothstep(0.8, 1.45, dCabin)) * 0.98);

  // 3. West Ridge Weather Station Pad (-29, -48)
  const dWeather = Math.hypot(x + 29, z + 48);
  h = THREE.MathUtils.lerp(h, 5.45, (1 - smoothstep(3.8, 8.0, dWeather)) * 0.95);

  // 4. Fire Lookout Knoll Top Pad (2, -46)
  h = THREE.MathUtils.lerp(h, 4.2, (1 - smoothstep(3.8, 7.2, dKnoll)) * 0.96);

  // 5. East Shrine Terrace Pad (25, -48)
  const dShrine = Math.hypot(x - 25, z + 48);
  h = THREE.MathUtils.lerp(h, 4.4, (1 - smoothstep(4.2, 9.2, dShrine)) * 0.94);

  // 6. East Waterfall Plunge Pool depression at (38.5, streamCenterZ(38.5))
  const poolZ = streamCenterZ(38.5);
  const dPool = Math.hypot(x - 37.5, z - poolZ);
  h = THREE.MathUtils.lerp(h, 0.0, (1 - smoothstep(3.5, 7.5, dPool)) * 0.98);

  // Carve shallow fordable mountain stream channel across the valley
  const cz = streamCenterZ(x);
  const distStream = Math.abs(z - cz);
  const streamCarve = 1 - smoothstep(1.8, 5.8, distStream);
  if (streamCarve > 0) {
    // East waterfall bank stays clipped after x > 40
    const eastClip = 1 - smoothstep(39, 44, x);
    h = THREE.MathUtils.lerp(h, 0.02, streamCarve * eastClip * 0.96);
  }

  // Natural perimeter mountain wall enclosing playable bounds (x in [-46,46], z in [-84,14])
  const outLeft = Math.max(0, -45.5 - x);
  const outRight = Math.max(0, x - 45.5);
  const outNorth = Math.max(0, -83.5 - z);
  const outSouth = Math.max(0, z - 13.5);
  const outDist = Math.hypot(Math.max(outLeft, outRight), Math.max(outNorth, outSouth));

  if (outDist > 0) {
    const wallRise = Math.pow(smoothstep(0, 32, outDist), 1.35) * 28.0 + outDist * 0.34;
    const peakNoise =
      (Math.sin(x * 0.09 + z * 0.07) * 0.5 + 0.5) * 8.5 +
      Math.abs(Math.sin(x * 0.19 - z * 0.16)) * 4.2;
    h += wallRise + smoothstep(2, 18, outDist) * peakNoise;
  }

  // Steep granite cliff behind East Waterfall (x > 40 around z in [-28..-10])
  if (x > 39.5 && z > -32 && z < -8) {
    const cliffFadeZ = 1 - smoothstep(4, 12, Math.abs(z + 20));
    const cliffRiseX = smoothstep(39.5, 48, x) * 14.5;
    h = Math.max(h, 0.5 + cliffFadeZ * cliffRiseX);
  }

  return Math.max(0.0, h);
}

function mountainNormalY(x: number, z: number): number {
  const eps = 0.6;
  const hx = (mountainHeightAt(x + eps, z) - mountainHeightAt(x - eps, z)) / (2 * eps);
  const hz = (mountainHeightAt(x, z + eps) - mountainHeightAt(x, z - eps)) / (2 * eps);
  return 1 / Math.sqrt(1 + hx * hx + hz * hz);
}

function isOnTrail(x: number, z: number): number {
  // Main south-north switchback trail via Suspension Bridge -> Fire Lookout -> North Camp
  let minD = 99;
  // Trailhead to Suspension Bridge
  if (z >= -18 && z <= 7) {
    const tx = Math.sin((z - 2) * 0.22) * 1.4;
    minD = Math.min(minD, Math.abs(x - tx));
  }
  // North Bridge to Fire Lookout ramp (z -26 -> -38)
  if (z >= -39 && z <= -24) {
    const tx = THREE.MathUtils.lerp(0, 2, smoothstep(-24, -38, z));
    minD = Math.min(minD, Math.abs(x - tx));
  }
  // West Fork to Cabin
  if (x >= -17 && x <= 1 && z >= -7 && z <= 4) {
    const tz = THREE.MathUtils.lerp(1.5, -2.5, smoothstep(0, -15, x));
    minD = Math.min(minD, Math.abs(z - tz));
  }
  // East Fork to Stone Arch Bridge -> Shrine
  if (x >= 0 && x <= 26 && z >= -14 && z <= 3) {
    const tz = THREE.MathUtils.lerp(1.5, -11.5, smoothstep(1, 24, x));
    minD = Math.min(minD, Math.abs(z - tz));
  }
  if (x >= 18 && x <= 30 && z >= -52 && z <= -21) {
    const tx = 24.0 + Math.sin((z + 22) * 0.14) * 1.4;
    minD = Math.min(minD, Math.abs(x - tx));
  }
  // West Ridge trail from bridge to Weather Station
  if (x >= -31 && x <= -1 && z >= -50 && z <= -25) {
    const tz = THREE.MathUtils.lerp(-27, -48, smoothstep(-2, -29, x));
    minD = Math.min(minD, Math.abs(z - tz));
  }
  // Trail to North Camp
  if (z >= -74 && z <= -48) {
    const tx = Math.sin((z + 50) * 0.12) * 3.5;
    minD = Math.min(minD, Math.abs(x - tx));
  }
  return 1 - smoothstep(1.2, 2.8, minD);
}

function makeMountainGroundDetailTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(7101);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d4d6ce';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 48; i++) {
    const grad = ctx.createRadialGradient(
      rng() * 512,
      rng() * 512,
      6,
      rng() * 512,
      rng() * 512,
      28 + rng() * 54
    );
    const v = rng() > 0.5 ? 235 : 168;
    grad.addColorStop(0, `rgba(${v},${v + 2},${v - 3},0.28)`);
    grad.addColorStop(1, 'rgba(212,214,206,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  for (let i = 0; i < 16000; i++) {
    const v = 138 + Math.floor(rng() * 98);
    ctx.fillStyle = `rgba(${v},${v + 2},${v - 4},0.34)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2 + rng() * 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeAlpineStreamTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(7202);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1e6e74');
  grad.addColorStop(0.5, '#2a8f94');
  grad.addColorStop(1, '#1d6b70');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Flowing water streaks & bright ripples
  for (let i = 0; i < 320; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const w = 16 + rng() * 52;
    ctx.fillStyle =
      rng() > 0.35 ? `rgba(182, 238, 244, ${0.09 + rng() * 0.16})` : 'rgba(14, 58, 64, 0.24)';
    ctx.fillRect(x, y, w, 2 + rng() * 3);
  }

  // Whitewater foam wisps
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = `rgba(240, 252, 255, ${0.18 + rng() * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(rng() * 512, rng() * 512, 8 + rng() * 20, 2.5 + rng() * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeWaterfallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(7303);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#89d4e3';
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 240; i++) {
    const x = rng() * 256;
    const y = rng() * 512;
    const h = 36 + rng() * 95;
    ctx.fillStyle =
      rng() > 0.3
        ? `rgba(244, 252, 255, ${0.28 + rng() * 0.45})`
        : `rgba(54, 146, 168, ${0.25 + rng() * 0.3})`;
    ctx.fillRect(x, y, 2 + rng() * 5, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeTimberPlankTexture(
  maxAnisotropy: number,
  baseHex: string,
  grainHex: string,
  seed: number,
  repX = 2,
  repY = 4
): THREE.CanvasTexture {
  const rng = createSeededRng(seed);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Plank seams
  ctx.strokeStyle = 'rgba(24, 15, 8, 0.58)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Wood grain streaks
  ctx.fillStyle = grainHex;
  for (let i = 0; i < 420; i++) {
    ctx.globalAlpha = 0.08 + rng() * 0.22;
    ctx.fillRect(rng() * 256, rng() * 256, 20 + rng() * 70, 1.5 + rng() * 2);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeGraniteStoneTexture(maxAnisotropy: number, rep = 2): THREE.CanvasTexture {
  const rng = createSeededRng(7404);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#757774';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 5500; i++) {
    const v = 76 + Math.floor(rng() * 72);
    ctx.fillStyle = `rgb(${v},${v + 1},${v - 1})`;
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 3, 2 + rng() * 3);
  }

  // Lichen/moss speckles
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = `rgba(74, 108, 48, ${0.18 + rng() * 0.24})`;
    ctx.beginPath();
    ctx.arc(rng() * 256, rng() * 256, 6 + rng() * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rep, rep);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeAlpineGrassTuftTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(7505);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  for (let i = 0; i < 26; i++) {
    const bx = 16 + rng() * 96;
    const tipX = bx + (rng() - 0.5) * 32;
    const tipY = 14 + rng() * 48;
    const g = 108 + Math.floor(rng() * 68);
    ctx.strokeStyle = `rgb(${Math.floor(g * 0.52)}, ${g}, ${Math.floor(g * 0.34)})`;
    ctx.lineWidth = 3 + rng() * 2.5;
    ctx.beginPath();
    ctx.moveTo(bx, 126);
    ctx.quadraticCurveTo((bx + tipX) * 0.5, 72, tipX, tipY);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createMountainStage(maxAnisotropy: number): RangeStage {
  const group = new THREE.Group();
  const shootables: THREE.Object3D[] = [];
  const colliders: StageCollider[] = [];
  const surfaces: WalkableSurface[] = [];
  const targetMeta = new Map<THREE.Object3D, ShootableTarget>();
  const targetGroups: THREE.Group[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const bounds: StageBounds = {
    minX: -46,
    maxX: 46,
    minZ: -84,
    maxZ: 14,
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const addBoxCollider = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    yaw = 0
  ) => {
    colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minY: cy - h * 0.5,
      maxY: cy + h * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
      yaw: yaw !== 0 ? yaw : undefined,
    });
  };

  const addCylCollider = (cx: number, minY: number, maxY: number, cz: number, radius: number) => {
    colliders.push({
      minX: cx - radius,
      maxX: cx + radius,
      minY,
      maxY,
      minZ: cz - radius,
      maxZ: cz + radius,
      radius,
    });
  };

  // Register continuous mountain terrain walkable surface across the entire arena
  surfaces.push({
    minX: -48,
    maxX: 48,
    minZ: -86,
    maxZ: 16,
    maxY: 16,
    yAt: mountainHeightAt,
  });

  // ------------------------------------------------------------
  // 1. Textures & Shared Materials
  // ------------------------------------------------------------
  const terrainTex = trackTex(makeMountainGroundDetailTexture(maxAnisotropy));
  const streamTex = trackTex(makeAlpineStreamTexture(maxAnisotropy));
  const waterfallTex = trackTex(makeWaterfallTexture(maxAnisotropy));
  const logTex = trackTex(makeTimberPlankTexture(maxAnisotropy, '#6a4629', '#3b2412', 7601, 2, 2));
  const bridgePlankTex = trackTex(
    makeTimberPlankTexture(maxAnisotropy, '#7a593b', '#412b18', 7602, 2, 6)
  );
  const shingleTex = trackTex(
    makeTimberPlankTexture(maxAnisotropy, '#3f3834', '#231f1c', 7603, 3, 3)
  );
  const graniteTex = trackTex(makeGraniteStoneTexture(maxAnisotropy, 2));
  const grassBladeTex = trackTex(makeAlpineGrassTuftTexture(maxAnisotropy));
  const bullseyeTex = trackTex(makeBullseyeTexture(maxAnisotropy));

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: terrainTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const streamMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: streamTex,
      color: 0xdff8ff,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const waterfallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: waterfallTex,
      color: 0xffffff,
      emissive: 0x3b8696,
      emissiveIntensity: 0.18,
      roughness: 0.25,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    })
  );
  const foamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeaf8fc,
      emissive: 0x99d9e8,
      emissiveIntensity: 0.15,
      roughness: 0.7,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const logMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: logTex,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const plankMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bridgePlankTex,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const shingleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: shingleTex,
      roughness: 0.88,
      metalness: 0.06,
    })
  );
  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: graniteTex,
      roughness: 0.9,
      metalness: 0.05,
    })
  );
  const steelDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d3238,
      roughness: 0.45,
      metalness: 0.72,
    })
  );
  const rustedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c4738,
      roughness: 0.65,
      metalness: 0.48,
    })
  );
  const warmGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd18a,
      emissive: 0xffa73b,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    })
  );
  const toriiRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb03024,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const pineBarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b3322,
      roughness: 0.94,
      metalness: 0.02,
    })
  );

  // Enhance mountain terrain (keeps vertexColors + snow/trail brightness while adding crisp AI micro-relief normal/roughness),
  // granite cliffs/boulders, and pine bark with seamless AI PBR maps
  applyAiSurface(terrainMat, 'moss', {
    repeatX: 32,
    repeatY: 28,
    normalScale: 1.15,
    maxAnisotropy,
    keepExistingMap: true,
    roughness: 1.0,
    trackTex,
  });
  applyAiSurface(graniteMat, 'masonry', {
    repeatX: 3,
    repeatY: 2,
    normalScale: 1.4,
    maxAnisotropy,
    tintColor: 0xc2c6c4,
    roughness: 1.0,
    trackTex,
  });
  applyAiSurface(pineBarkMat, 'adobe', {
    repeatX: 2,
    repeatY: 4,
    normalScale: 1.25,
    maxAnisotropy,
    tintColor: 0x5c3e28,
    roughness: 1.0,
    trackTex,
  });
  const pineFoliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const oliveCanvasMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4d5a3b,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const tanCanvasMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b8765,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const sandbagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8f7e5c,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const crateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plankMat.map,
      color: 0xc29e6f,
      roughness: 0.84,
      metalness: 0.05,
    })
  );
  const solarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x172b4d,
      roughness: 0.22,
      metalness: 0.75,
    })
  );
  const whitePaintMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6e8eb,
      roughness: 0.5,
      metalness: 0.18,
    })
  );

  // ------------------------------------------------------------
  // 2. Sculpted Vertex-Colored Mountain Terrain Mesh (270m x 240m)
  // ------------------------------------------------------------
  const terrainW = 270;
  const terrainD = 240;
  const centerZ = -35;
  const segX = 196;
  const segZ = 196;
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(terrainW, terrainD, segX, segZ));
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrassA = new THREE.Color(0x466d32);
  const cGrassB = new THREE.Color(0x5b823b);
  const cTrail = new THREE.Color(0x886c4e);
  const cRock = new THREE.Color(0x6d6e6a);
  const cStreamGravel = new THREE.Color(0x53564c);
  const cSnow = new THREE.Color(0xeef3f7);
  const cTmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i);
    const wz = posAttr.getZ(i) + centerZ;
    posAttr.setZ(i, wz);

    const wy = mountainHeightAt(wx, wz);
    posAttr.setY(i, wy);

    const ny = mountainNormalY(wx, wz);
    const slope = 1 - ny; // 0 = flat, >0.22 = steep cliff
    const streamDist = Math.abs(wz - streamCenterZ(wx));
    const trailFactor = isOnTrail(wx, wz);

    // Meadow base color blend
    const meadowMix = 0.5 + 0.5 * Math.sin(wx * 0.14 + wz * 0.12);
    cTmp.copy(cGrassA).lerp(cGrassB, meadowMix);

    // Wet creek bed stones near stream
    const creekT = (1 - smoothstep(1.2, 4.2, streamDist)) * (1 - smoothstep(39, 44, wx));
    if (creekT > 0.01) {
      cTmp.lerp(cStreamGravel, creekT * 0.92);
    }

    // Dirt hiking trails
    if (trailFactor > 0.01 && creekT < 0.5) {
      cTmp.lerp(cTrail, trailFactor * 0.85);
    }

    // Granite cliffs & rocky steep slopes
    const rockT = smoothstep(0.11, 0.34, slope);
    if (rockT > 0.01) {
      cTmp.lerp(cRock, rockT);
    }

    // High alpine snow caps on distant perimeter peaks (outside arena)
    const snowT = smoothstep(16.5, 25.0, wy) * smoothstep(0.32, 0.65, ny);
    if (snowT > 0.01) {
      cTmp.lerp(cSnow, snowT * 0.9);
    }

    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Distant jagged background snow-capped mountain silhouettes around horizon
  const distantRng = createSeededRng(7771);
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 128 + distantRng() * 34;
    const px = Math.cos(angle) * dist;
    const pz = -35 + Math.sin(angle) * dist;
    const peakH = 44 + distantRng() * 38;
    const peakR = 26 + distantRng() * 18;
    const peakGeo = trackGeo(new THREE.ConeGeometry(peakR, peakH, 7));
    const pCol = new Float32Array(peakGeo.attributes.position.count * 3);
    const pPos = peakGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pPos.count; k++) {
      const py = pPos.getY(k) + peakH * 0.5;
      const snowMix = smoothstep(peakH * 0.55, peakH * 0.82, py);
      cTmp.setHex(0x525d56).lerp(cSnow, snowMix);
      pCol[k * 3] = cTmp.r;
      pCol[k * 3 + 1] = cTmp.g;
      pCol[k * 3 + 2] = cTmp.b;
    }
    peakGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const peakMat = trackMat(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.02 })
    );
    const peak = new THREE.Mesh(peakGeo, peakMat);
    peak.position.set(px, peakH * 0.42, pz);
    peak.rotation.y = distantRng() * Math.PI;
    group.add(peak);
  }

  // ------------------------------------------------------------
  // 3. Winding Alpine Stream & East Cliff Waterfall
  // ------------------------------------------------------------
  const streamGeo = trackGeo(new THREE.PlaneGeometry(92, 6.4, 72, 6));
  streamGeo.rotateX(-Math.PI / 2);
  const sPos = streamGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const lx = sPos.getX(i) - 4; // spans x = -50 to +42
    const lz = sPos.getZ(i);
    sPos.setX(i, lx);
    sPos.setZ(i, streamCenterZ(lx) + lz);
    sPos.setY(i, 0.27);
  }
  streamGeo.computeVertexNormals();
  const streamMesh = new THREE.Mesh(streamGeo, streamMat);
  streamMesh.receiveShadow = true;
  group.add(streamMesh);

  // Waterfall plunge pool circle
  const poolZ = streamCenterZ(38.5);
  const poolMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.4, 24)), streamMat);
  poolMesh.rotation.x = -Math.PI / 2;
  poolMesh.position.set(37.5, 0.285, poolZ);
  poolMesh.receiveShadow = true;
  group.add(poolMesh);

  // Granite Cliff Rock Buttresses framing the Waterfall
  const cliffFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 15.5, 13)), graniteMat);
  cliffFace.position.set(44.5, 7.6, poolZ);
  cliffFace.castShadow = true;
  cliffFace.receiveShadow = true;
  group.add(cliffFace);
  addBoxCollider(44.5, 7.6, poolZ, 7, 15.5, 13);

  // Falling water ribbon + side cascade
  const waterfallMain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 13.6, 4, 10)), waterfallMat);
  waterfallMain.position.set(40.6, 7.0, poolZ);
  waterfallMain.rotation.y = -Math.PI / 2;
  waterfallMain.rotation.order = 'YXZ';
  waterfallMain.rotation.x = 0.08;
  group.add(waterfallMain);

  const waterfallSide = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.1, 10.5, 2, 6)), waterfallMat);
  waterfallSide.position.set(40.4, 5.5, poolZ - 3.6);
  waterfallSide.rotation.y = -Math.PI / 2 + 0.12;
  group.add(waterfallSide);

  // Waterfall splash foam rings (animated in update)
  const splashRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.9, 2.2, 24)), foamMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(39.2, 0.32 + i * 0.01, poolZ);
    group.add(ring);
    splashRings.push(ring);
  }

  // ------------------------------------------------------------
  // 4. Central Suspension Bridge (x in [-2.0, 2.0], z in [-26.2, -15.8])
  // ------------------------------------------------------------
  const bridgeMinZ = -26.2;
  const bridgeMaxZ = -15.8;
  const bridgeLen = bridgeMaxZ - bridgeMinZ;
  const bridgeWidth = 4.0;

  const bridgeYAt = (_x: number, z: number): number => {
    const t = THREE.MathUtils.clamp((z - bridgeMinZ) / bridgeLen, 0, 1);
    const baseSlope = THREE.MathUtils.lerp(1.12, 0.92, t);
    const arch = Math.sin(t * Math.PI) * 0.42;
    return baseSlope + arch;
  };

  surfaces.push({
    minX: -bridgeWidth * 0.5,
    maxX: bridgeWidth * 0.5,
    minZ: bridgeMinZ,
    maxZ: bridgeMaxZ,
    maxY: 1.85,
    yAt: bridgeYAt,
  });

  // Curved timber deck planks
  const deckSegments = 22;
  const plankGeo = trackGeo(new THREE.BoxGeometry(bridgeWidth, 0.14, bridgeLen / deckSegments - 0.04));
  for (let i = 0; i < deckSegments; i++) {
    const pz = bridgeMinZ + (i + 0.5) * (bridgeLen / deckSegments);
    const py = bridgeYAt(0, pz);
    const dy = bridgeYAt(0, pz + 0.2) - bridgeYAt(0, pz - 0.2);
    const pitch = Math.atan2(dy, 0.4);
    const plank = new THREE.Mesh(plankGeo, plankMat);
    plank.position.set(0, py - 0.07, pz);
    plank.rotation.x = -pitch;
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }

  // Twin side steel stringer cables & timber A-frame towers
  for (const towerZ of [bridgeMinZ + 0.35, bridgeMaxZ - 0.35]) {
    const baseY = mountainHeightAt(0, towerZ) - 0.2;
    const topY = bridgeYAt(0, towerZ) + 2.85;
    const postH = topY - baseY;
    for (const sx of [-bridgeWidth * 0.5 - 0.14, bridgeWidth * 0.5 + 0.14]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, postH, 0.28)), logMat);
      post.position.set(sx, baseY + postH * 0.5, towerZ);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
      addBoxCollider(sx, baseY + postH * 0.5, towerZ, 0.34, postH, 0.34);
    }
    const crossBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bridgeWidth + 0.7, 0.24, 0.28)),
      logMat
    );
    crossBeam.position.set(0, topY - 0.12, towerZ);
    crossBeam.castShadow = true;
    group.add(crossBeam);
  }

  // Guardrails & suspension cables
  const cablePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const z = THREE.MathUtils.lerp(bridgeMinZ + 0.35, bridgeMaxZ - 0.35, t);
    const topEnd = bridgeYAt(0, bridgeMinZ + 0.35) + 2.75;
    const sag = Math.sin(t * Math.PI) * 1.45;
    cablePts.push(new THREE.Vector3(0, topEnd - sag, z));
  }
  const railPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const z = THREE.MathUtils.lerp(bridgeMinZ + 0.2, bridgeMaxZ - 0.2, i / 14);
    railPts.push(new THREE.Vector3(0, bridgeYAt(0, z) + 0.92, z));
  }

  for (const sx of [-bridgeWidth * 0.5 - 0.08, bridgeWidth * 0.5 + 0.08]) {
    const mainCurve = new THREE.CatmullRomCurve3(
      cablePts.map((p) => new THREE.Vector3(sx, p.y, p.z))
    );
    const mainCable = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(mainCurve, 18, 0.045, 6, false)),
      steelDarkMat
    );
    mainCable.castShadow = true;
    group.add(mainCable);

    const railCurve = new THREE.CatmullRomCurve3(
      railPts.map((p) => new THREE.Vector3(sx, p.y, p.z))
    );
    const handrail = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(railCurve, 16, 0.05, 6, false)),
      logMat
    );
    handrail.castShadow = true;
    group.add(handrail);

    // Vertical suspender hangers
    for (let i = 1; i < 14; i += 2) {
      const top = cablePts[i];
      const deckH = bridgeYAt(0, top.z);
      const hLen = top.y - deckH;
      const hanger = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.018, 0.018, hLen, 5)),
        steelDarkMat
      );
      hanger.position.set(sx, deckH + hLen * 0.5, top.z);
      group.add(hanger);
    }

    // Safety barrier collider on bridge sides (player can shoot over waist-height rail)
    addBoxCollider(sx, 1.5, (bridgeMinZ + bridgeMaxZ) * 0.5, 0.16, 1.35, bridgeLen - 0.5);
  }

  // ------------------------------------------------------------
  // 5. East Stone Arch Bridge (x in [21.5, 26.5], z in [-22.6, -12.0])
  // ------------------------------------------------------------
  const stoneBridgeMinX = 21.5;
  const stoneBridgeMaxX = 26.5;
  const stoneBridgeMinZ = -22.6;
  const stoneBridgeMaxZ = -12.0;
  const stoneBridgeLen = stoneBridgeMaxZ - stoneBridgeMinZ;
  const stoneBridgeYAt = (_x: number, z: number): number => {
    const t = THREE.MathUtils.clamp((z - stoneBridgeMinZ) / stoneBridgeLen, 0, 1);
    const base = THREE.MathUtils.lerp(1.25, 0.95, t);
    return base + Math.sin(t * Math.PI) * 0.34;
  };

  surfaces.push({
    minX: stoneBridgeMinX,
    maxX: stoneBridgeMaxX,
    minZ: stoneBridgeMinZ,
    maxZ: stoneBridgeMaxZ,
    maxY: 1.9,
    yAt: stoneBridgeYAt,
  });

  const archSteps = 16;
  const archStepGeo = trackGeo(new THREE.BoxGeometry(5.0, 0.42, stoneBridgeLen / archSteps + 0.08));
  for (let i = 0; i < archSteps; i++) {
    const az = stoneBridgeMinZ + (i + 0.5) * (stoneBridgeLen / archSteps);
    const ay = stoneBridgeYAt(24, az);
    const seg = new THREE.Mesh(archStepGeo, graniteMat);
    seg.position.set(24, ay - 0.21, az);
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);
  }
  // Stone abutments & parapets
  for (const az of [stoneBridgeMinZ + 0.9, stoneBridgeMaxZ - 0.9]) {
    const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.3, 1.3, 1.8)), graniteMat);
    pier.position.set(24, 0.5, az);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
  }
  for (const sx of [stoneBridgeMinX + 0.2, stoneBridgeMaxX - 0.2]) {
    const parapet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 0.78, stoneBridgeLen)),
      graniteMat
    );
    parapet.position.set(sx, 1.55, (stoneBridgeMinZ + stoneBridgeMaxZ) * 0.5);
    parapet.castShadow = true;
    parapet.receiveShadow = true;
    group.add(parapet);
    addBoxCollider(sx, 1.55, (stoneBridgeMinZ + stoneBridgeMaxZ) * 0.5, 0.4, 0.85, stoneBridgeLen);
  }

  // ------------------------------------------------------------
  // 6. Ranger Log Cabin (-16, -3) — Walkable Interior + Porch
  // ------------------------------------------------------------
  {
    const cx = -16;
    const cz = -3;
    const floorY = 1.05;
    const cabW = 7.4;
    const cabD = 6.2;

    // Stone foundation
    const foundation = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cabW + 0.4, 0.7, cabD + 2.2)),
      graniteMat
    );
    foundation.position.set(cx, floorY - 0.35, cz + 0.85);
    foundation.castShadow = true;
    foundation.receiveShadow = true;
    group.add(foundation);

    // Cabin interior & front porch walkable deck
    surfaces.push({
      minX: cx - cabW * 0.5 - 0.1,
      maxX: cx + cabW * 0.5 + 0.1,
      minZ: cz - cabD * 0.5,
      maxZ: cz + cabD * 0.5 + 1.9,
      maxY: floorY + 0.25,
      yAt: () => floorY,
    });

    // Porch entry steps (south side z = cz + cabD*0.5 + 1.9 to +2.85)
    surfaces.push({
      minX: cx - 1.5,
      maxX: cx + 1.5,
      minZ: cz + cabD * 0.5 + 1.9,
      maxZ: cz + cabD * 0.5 + 3.0,
      maxY: floorY + 0.15,
      yAt: (_x, z) => {
        const t = THREE.MathUtils.clamp((z - (cz + cabD * 0.5 + 1.9)) / 1.1, 0, 1);
        return THREE.MathUtils.lerp(floorY, 0.78, t);
      },
    });
    const stepsMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.25, 0.95)), plankMat);
    stepsMesh.position.set(cx, floorY - 0.22, cz + cabD * 0.5 + 2.35);
    stepsMesh.castShadow = true;
    stepsMesh.receiveShadow = true;
    group.add(stepsMesh);

    const floorMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cabW, 0.12, cabD + 1.9)),
      plankMat
    );
    floorMesh.position.set(cx, floorY - 0.06, cz + 0.95);
    floorMesh.receiveShadow = true;
    group.add(floorMesh);

    const wallH = 3.0;
    const wallT = 0.34;
    // Back wall (North)
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cabW, wallH, wallT)), logMat);
    backWall.position.set(cx, floorY + wallH * 0.5, cz - cabD * 0.5 + wallT * 0.5);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    group.add(backWall);
    addBoxCollider(cx, floorY + wallH * 0.5, cz - cabD * 0.5 + wallT * 0.5, cabW, wallH, wallT);

    // West wall
    const westWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallT, wallH, cabD)), logMat);
    westWall.position.set(cx - cabW * 0.5 + wallT * 0.5, floorY + wallH * 0.5, cz);
    westWall.castShadow = true;
    westWall.receiveShadow = true;
    group.add(westWall);
    addBoxCollider(cx - cabW * 0.5 + wallT * 0.5, floorY + wallH * 0.5, cz, wallT, wallH, cabD);

    // East wall with open tactical shooting window
    const ewFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallT, wallH, 1.9)), logMat);
    ewFront.position.set(cx + cabW * 0.5 - wallT * 0.5, floorY + wallH * 0.5, cz + 2.15);
    ewFront.castShadow = true;
    group.add(ewFront);
    addBoxCollider(cx + cabW * 0.5 - wallT * 0.5, floorY + wallH * 0.5, cz + 2.15, wallT, wallH, 1.9);

    const ewBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallT, wallH, 1.9)), logMat);
    ewBack.position.set(cx + cabW * 0.5 - wallT * 0.5, floorY + wallH * 0.5, cz - 2.15);
    ewBack.castShadow = true;
    group.add(ewBack);
    addBoxCollider(cx + cabW * 0.5 - wallT * 0.5, floorY + wallH * 0.5, cz - 2.15, wallT, wallH, 1.9);

    const ewSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallT, 1.05, 2.4)), logMat);
    ewSill.position.set(cx + cabW * 0.5 - wallT * 0.5, floorY + 0.525, cz);
    ewSill.castShadow = true;
    group.add(ewSill);
    addBoxCollider(cx + cabW * 0.5 - wallT * 0.5, floorY + 0.525, cz, wallT, 1.05, 2.4);

    const ewHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallT, 0.7, 2.4)), logMat);
    ewHeader.position.set(cx + cabW * 0.5 - wallT * 0.5, floorY + 2.65, cz);
    group.add(ewHeader);

    // Front wall with wide open doorway (center gap 1.8m)
    for (const side of [-1, 1]) {
      const segW = 2.8;
      const seg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(segW, wallH, wallT)), logMat);
      seg.position.set(cx + side * (0.9 + segW * 0.5), floorY + wallH * 0.5, cz + cabD * 0.5 - wallT * 0.5);
      seg.castShadow = true;
      seg.receiveShadow = true;
      group.add(seg);
      addBoxCollider(
        cx + side * (0.9 + segW * 0.5),
        floorY + wallH * 0.5,
        cz + cabD * 0.5 - wallT * 0.5,
        segW,
        wallH,
        wallT
      );
    }
    const doorHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.65, wallT)), logMat);
    doorHeader.position.set(cx, floorY + 2.68, cz + cabD * 0.5 - wallT * 0.5);
    group.add(doorHeader);

    // Glowing side & front window sconces
    const lantern = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.34, 0.24)), warmGlassMat);
    lantern.position.set(cx + 1.25, floorY + 2.15, cz + cabD * 0.5 + 0.16);
    group.add(lantern);

    // Porch posts
    for (const px of [cx - cabW * 0.5 + 0.25, cx + cabW * 0.5 - 0.25]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.13, wallH, 8)), logMat);
      post.position.set(px, floorY + wallH * 0.5, cz + cabD * 0.5 + 1.7);
      post.castShadow = true;
      group.add(post);
      addCylCollider(px, floorY, floorY + wallH, cz + cabD * 0.5 + 1.7, 0.16);
    }

    // Gabled shingle roof (2 pitched halves + overhang over porch)
    const roofPitch = 0.44;
    const roofHalfGeo = trackGeo(new THREE.BoxGeometry(cabW * 0.62, 0.22, cabD + 2.8));
    for (const side of [-1, 1]) {
      const slope = new THREE.Mesh(roofHalfGeo, shingleMat);
      slope.position.set(cx + side * (cabW * 0.27), floorY + wallH + 0.68, cz + 0.85);
      slope.rotation.z = -side * roofPitch;
      slope.castShadow = true;
      slope.receiveShadow = true;
      group.add(slope);
    }
    addBoxCollider(cx, floorY + wallH + 0.7, cz + 0.85, cabW + 0.6, 1.3, cabD + 2.6);

    // Stone Chimney
    const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 5.2, 0.95)), graniteMat);
    chimney.position.set(cx - cabW * 0.5 - 0.32, floorY + 2.4, cz - 1.1);
    chimney.castShadow = true;
    chimney.receiveShadow = true;
    group.add(chimney);
    addBoxCollider(cx - cabW * 0.5 - 0.32, floorY + 2.4, cz - 1.1, 0.95, 5.2, 0.95);

    // Stacked firewood rack & supply crates beside cabin
    const woodStack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.0, 0.7)), logMat);
    woodStack.position.set(cx + cabW * 0.5 + 0.42, floorY - 0.15, cz - 1.4);
    woodStack.castShadow = true;
    group.add(woodStack);
    addBoxCollider(cx + cabW * 0.5 + 0.42, floorY - 0.15, cz - 1.4, 2.1, 1.0, 0.7);
  }

  // ------------------------------------------------------------
  // 7. 4x4 Mountain Ranger Pickup (11-part Composite Vehicle) at (13, 2)
  // ------------------------------------------------------------
  {
    const vx = 13.0;
    const vz = 2.2;
    const vy = mountainHeightAt(vx, vz);
    const vYaw = -0.44;
    const suv = new THREE.Group();
    suv.position.set(vx, vy, vz);
    suv.rotation.y = vYaw;

    const rangerGreenMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x354d38, roughness: 0.44, metalness: 0.32 })
    );
    const tireMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.86, metalness: 0.08 })
    );
    const glassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x16242f, roughness: 0.14, metalness: 0.65 })
    );

    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.48, 4.7)), steelDarkMat);
    chassis.position.set(0, 0.55, 0);
    chassis.castShadow = true;
    suv.add(chassis);

    const bodyLower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.68, 4.75)), rangerGreenMat);
    bodyLower.position.set(0, 0.95, 0);
    bodyLower.castShadow = true;
    bodyLower.receiveShadow = true;
    suv.add(bodyLower);

    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.76, 2.05)), rangerGreenMat);
    cab.position.set(0, 1.62, -0.25);
    cab.castShadow = true;
    suv.add(cab);

    const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.56, 0.08)), glassMat);
    windshield.position.set(0, 1.6, 0.78);
    windshield.rotation.x = -0.35;
    suv.add(windshield);

    const bullbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.52, 0.22)), steelDarkMat);
    bullbar.position.set(0, 0.88, 2.46);
    bullbar.castShadow = true;
    suv.add(bullbar);

    const roofRack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.12, 1.65)), steelDarkMat);
    roofRack.position.set(0, 2.04, -0.25);
    suv.add(roofRack);

    const lightbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.12, 0.14)), warmGlassMat);
    lightbar.position.set(0, 2.14, 0.52);
    suv.add(lightbar);

    // 4 knobby off-road wheels + rims
    const tireGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 16));
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12));
    rimGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-1.02, 1.52],
      [1.02, 1.52],
      [-1.02, -1.48],
      [1.02, -1.48],
    ]) {
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.position.set(wx, 0.46, wz);
      tire.castShadow = true;
      suv.add(tire);
      const rim = new THREE.Mesh(rimGeo, whitePaintMat);
      rim.position.set(wx, 0.46, wz);
      suv.add(rim);
    }

    // Cargo bed toolbox
    const cargoBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.55, 1.15)), crateMat);
    cargoBox.position.set(0, 1.48, -1.65);
    cargoBox.castShadow = true;
    suv.add(cargoBox);

    group.add(suv);
    addBoxCollider(vx, vy + 1.05, vz, 2.2, 2.1, 4.9, vYaw);
  }

  // ------------------------------------------------------------
  // 8. 2-Story Fire Lookout Tower at (2, -46) + Climbable Ramp
  // ------------------------------------------------------------
  {
    const tx = 2.0;
    const tz = -46.0;
    const groundY = mountainHeightAt(tx, tz);
    const deckY = groundY + 3.2; // ~7.4m elevation
    const deckW = 6.0;
    const deckD = 6.0;

    // Walkable Lookout Upper Deck
    surfaces.push({
      minX: tx - deckW * 0.5,
      maxX: tx + deckW * 0.5,
      minZ: tz - deckD * 0.5,
      maxZ: tz + deckD * 0.5,
      maxY: deckY + 0.4,
      yAt: () => deckY,
    });

    const deckMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(deckW, 0.24, deckD)), plankMat);
    deckMesh.position.set(tx, deckY - 0.12, tz);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    group.add(deckMesh);

    // Solid deck slab collider so bullets & player head-bonk respect floor thickness
    addBoxCollider(tx, deckY - 0.2, tz, deckW, 0.36, deckD);

    // 4 heavy timber support columns + cross braces
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = tx + sx * (deckW * 0.5 - 0.28);
        const pz = tz + sz * (deckD * 0.5 - 0.28);
        const colH = deckY - groundY + 2.9;
        const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, colH, 0.32)), logMat);
        col.position.set(px, groundY + colH * 0.5, pz);
        col.castShadow = true;
        col.receiveShadow = true;
        group.add(col);
        addBoxCollider(px, groundY + colH * 0.5, pz, 0.36, colH, 0.36);
      }
    }

    // Climbable inclined wooden access ramp on South side (z from tz+9.2 up to tz+3.0)
    const rampMinX = tx - 1.15;
    const rampMaxX = tx + 1.15;
    const rampTopZ = tz + deckD * 0.5;
    const rampBotZ = rampTopZ + 6.4;
    const rampBotY = mountainHeightAt(tx, rampBotZ);
    surfaces.push({
      minX: rampMinX,
      maxX: rampMaxX,
      minZ: rampTopZ - 0.1,
      maxZ: rampBotZ + 0.2,
      maxY: deckY + 0.3,
      yAt: (_x, z) => {
        const t = THREE.MathUtils.clamp((rampBotZ - z) / (rampBotZ - rampTopZ), 0, 1);
        return THREE.MathUtils.lerp(rampBotY, deckY, t);
      },
    });

    const rampRun = rampBotZ - rampTopZ;
    const rampRise = deckY - rampBotY;
    const rampHyp = Math.hypot(rampRun, rampRise);
    const rampSlope = Math.atan2(rampRise, rampRun);
    const rampMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.18, rampHyp)), plankMat);
    rampMesh.position.set(tx, (rampBotY + deckY) * 0.5 - 0.09, (rampBotZ + rampTopZ) * 0.5);
    rampMesh.rotation.x = rampSlope;
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    group.add(rampMesh);

    // Waist-high wooden guardrails on lookout deck (leaving South ramp opening clear)
    for (const [rx, rz, rw, rd] of [
      [tx, tz - deckD * 0.5 + 0.12, deckW - 0.4, 0.18],
      [tx - deckW * 0.5 + 0.12, tz, 0.18, deckD - 0.4],
      [tx + deckW * 0.5 - 0.12, tz, 0.18, deckD - 0.4],
      [tx - 2.05, tz + deckD * 0.5 - 0.12, 1.8, 0.18],
      [tx + 2.05, tz + deckD * 0.5 - 0.12, 1.8, 0.18],
    ]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, 0.92, rd)), logMat);
      rail.position.set(rx, deckY + 0.46, rz);
      rail.castShadow = true;
      group.add(rail);
      addBoxCollider(rx, deckY + 0.46, rz, rw, 0.92, rd);
    }

    // Lookout shelter roof + radio console + spotting scope
    const roofH = deckY + 2.95;
    const roofCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.8, 1.55, 4)), shingleMat);
    roofCap.rotation.y = Math.PI / 4;
    roofCap.position.set(tx, roofH + 0.65, tz);
    roofCap.castShadow = true;
    group.add(roofCap);

    const radioTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.85, 0.75)), crateMat);
    radioTable.position.set(tx - 1.4, deckY + 0.425, tz - 1.6);
    radioTable.castShadow = true;
    group.add(radioTable);
    addBoxCollider(tx - 1.4, deckY + 0.425, tz - 1.6, 1.5, 0.85, 0.75);

    const tripod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.28, 1.15, 6)), steelDarkMat);
    tripod.position.set(tx + 1.6, deckY + 0.58, tz - 1.4);
    group.add(tripod);
    const scope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 10)), whitePaintMat);
    scope.rotation.x = Math.PI / 2 - 0.1;
    scope.position.set(tx + 1.6, deckY + 1.2, tz - 1.4);
    group.add(scope);
  }

  // ------------------------------------------------------------
  // 9. West Ridge Solar Weather Station at (-29, -48)
  // ------------------------------------------------------------
  const anemometerRotor = new THREE.Group();
  {
    const wx = -29.0;
    const wz = -48.0;
    const wy = mountainHeightAt(wx, wz);

    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.25, 4.6)), graniteMat);
    pad.position.set(wx, wy + 0.08, wz);
    pad.receiveShadow = true;
    group.add(pad);

    // Steel equipment cabinet (solid tactical cover)
    const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 1.55, 1.1)), whitePaintMat);
    cabinet.position.set(wx - 1.2, wy + 0.9, wz - 0.8);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    group.add(cabinet);
    addBoxCollider(wx - 1.2, wy + 0.9, wz - 0.8, 1.6, 1.55, 1.1);

    // Tall sensor mast
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.16, 6.2, 8)), steelDarkMat);
    mast.position.set(wx + 1.1, wy + 3.2, wz + 0.2);
    mast.castShadow = true;
    group.add(mast);
    addCylCollider(wx + 1.1, wy, wy + 6.2, wz + 0.2, 0.22);

    // Angled photovoltaic solar panel array
    const solarFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.08, 1.6)), solarMat);
    solarFrame.position.set(wx + 0.6, wy + 1.65, wz + 1.2);
    solarFrame.rotation.x = 0.52;
    solarFrame.castShadow = true;
    group.add(solarFrame);
    addBoxCollider(wx + 0.6, wy + 1.2, wz + 1.2, 2.3, 1.6, 1.5);

    // Spinning 3-cup wind anemometer atop mast
    anemometerRotor.position.set(wx + 1.1, wy + 6.35, wz + 0.2);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.03, 0.03)), whitePaintMat);
      arm.position.set(Math.cos(ang) * 0.37, 0, Math.sin(ang) * 0.37);
      arm.rotation.y = -ang;
      anemometerRotor.add(arm);
      const cup = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), toriiRedMat);
      cup.position.set(Math.cos(ang) * 0.74, 0, Math.sin(ang) * 0.74);
      anemometerRotor.add(cup);
    }
    group.add(anemometerRotor);
  }

  // ------------------------------------------------------------
  // 10. East Shrine Terrace: Torii Gate & Mossy Stone Lanterns
  // ------------------------------------------------------------
  {
    const gx = 25.0;
    const gz = -43.5;
    const gy = mountainHeightAt(gx, gz);
    const pillarH = 4.2;

    for (const side of [-1, 1]) {
      const px = gx + side * 2.15;
      const pillar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.29, pillarH, 12)),
        toriiRedMat
      );
      pillar.position.set(px, gy + pillarH * 0.5, gz);
      pillar.castShadow = true;
      group.add(pillar);
      addCylCollider(px, gy, gy + pillarH, gz, 0.32);

      const base = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.55, 10)),
        graniteMat
      );
      base.position.set(px, gy + 0.27, gz);
      group.add(base);
    }
    const kasagi = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.3, 0.34, 0.52)), toriiRedMat);
    kasagi.position.set(gx, gy + pillarH + 0.14, gz);
    kasagi.castShadow = true;
    group.add(kasagi);

    const nuki = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.24, 0.32)), toriiRedMat);
    nuki.position.set(gx, gy + pillarH - 0.65, gz);
    nuki.castShadow = true;
    group.add(nuki);

    // 4 Mossy Stone Lanterns (Tōrō) lining the East shrine path
    const lanternCoords: Array<[number, number]> = [
      [21.8, -36.5],
      [28.2, -36.5],
      [21.6, -50.0],
      [28.4, -50.0],
    ];
    for (const [lx, lz] of lanternCoords) {
      const ly = mountainHeightAt(lx, lz);
      const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 1.1, 0.65)), graniteMat);
      ped.position.set(lx, ly + 0.55, lz);
      ped.castShadow = true;
      group.add(ped);
      const fireBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.42)), warmGlassMat);
      fireBox.position.set(lx, ly + 1.3, lz);
      group.add(fireBox);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.62, 0.45, 4)), graniteMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(lx, ly + 1.72, lz);
      cap.castShadow = true;
      group.add(cap);
      addBoxCollider(lx, ly + 0.9, lz, 0.72, 1.8, 0.72);
    }
  }

  // ------------------------------------------------------------
  // 11. North Expedition Base Camp (z ~ -72)
  // ------------------------------------------------------------
  {
    const buildExpeditionTent = (tx: number, tz: number, yaw: number, mat: THREE.Material) => {
      const ty = mountainHeightAt(tx, tz);
      const tent = new THREE.Group();
      tent.position.set(tx, ty, tz);
      tent.rotation.y = yaw;

      // A-frame prism tent
      const roof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 4.4, 3)), mat);
      roof.rotation.x = Math.PI / 2;
      roof.rotation.z = Math.PI / 6;
      roof.scale.set(1.05, 1.0, 0.85);
      roof.position.set(0, 1.02, 0);
      roof.castShadow = true;
      roof.receiveShadow = true;
      tent.add(roof);

      const floorPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.14, 4.3)), tanCanvasMat);
      floorPad.position.set(0, 0.07, 0);
      tent.add(floorPad);

      group.add(tent);
      addBoxCollider(tx, ty + 1.05, tz, 3.3, 2.1, 4.3, yaw);
    };

    buildExpeditionTent(-8.5, -72.5, 0.28, oliveCanvasMat);
    buildExpeditionTent(10.5, -70.5, -0.34, tanCanvasMat);

    // Central Campfire & Stone Ring at (1, -72)
    const fx = 1.0;
    const fz = -72.0;
    const fy = mountainHeightAt(fx, fz);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24, 1)), graniteMat);
      stone.position.set(fx + Math.cos(a) * 0.78, fy + 0.15, fz + Math.sin(a) * 0.78);
      group.add(stone);
    }
    const embers = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.42, 10, 8)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff5a1f,
          emissive: 0xff4500,
          emissiveIntensity: 1.8,
          roughness: 0.7,
        })
      )
    );
    embers.scale.set(1.2, 0.45, 1.2);
    embers.position.set(fx, fy + 0.12, fz);
    group.add(embers);
    addCylCollider(fx, fy, fy + 0.8, fz, 0.85);

    // Sandbag barricades & supply crates scattered across valley cover points
    const sandbagPosts: Array<[number, number, number]> = [
      [-10.5, -31.0, 0.25],
      [11.5, -31.5, -0.25],
      [0.0, -64.0, 0.0],
      [-21.0, -58.0, 0.42],
      [19.5, -59.0, -0.4],
      [-9.0, -10.5, -0.22],
      [11.0, -11.5, 0.3],
    ];
    for (const [bx, bz, byaw] of sandbagPosts) {
      const by = mountainHeightAt(bx, bz);
      const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.05, 0.75)), sandbagMat);
      wall.position.set(bx, by + 0.52, bz);
      wall.rotation.y = byaw;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
      addBoxCollider(bx, by + 0.52, bz, 3.4, 1.05, 0.75, byaw);
    }

    const crateClusters: Array<[number, number, number]> = [
      [5.5, -74.0, 0.2],
      [-4.2, -75.0, -0.15],
      [-24.5, -14.5, 0.4],
      [29.0, -8.5, -0.3],
    ];
    for (const [kx, kz, kyaw] of crateClusters) {
      const ky = mountainHeightAt(kx, kz);
      const cBig = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.25, 1.3)), crateMat);
      cBig.position.set(kx, ky + 0.62, kz);
      cBig.rotation.y = kyaw;
      cBig.castShadow = true;
      cBig.receiveShadow = true;
      group.add(cBig);
      addBoxCollider(kx, ky + 0.62, kz, 1.3, 1.25, 1.3, kyaw);

      const cTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.85, 0.9)), crateMat);
      cTop.position.set(kx + 0.1, ky + 1.65, kz);
      cTop.rotation.y = kyaw + 0.45;
      cTop.castShadow = true;
      group.add(cTop);
    }
  }

  // ------------------------------------------------------------
  // 12. Instanced Multi-Tier Alpine Pines, Granite Boulders & Grass
  // ------------------------------------------------------------
  const propRng = createSeededRng(7808);
  const treeSpots: Array<{ x: number; z: number; scale: number }> = [];

  const isReservedForStructure = (x: number, z: number): boolean => {
    // Trailhead clearing & Solo spawn
    if (Math.hypot(x, z - 2) < 6.5) return true;
    // Cabin & porch
    if (Math.hypot(x + 16, z + 2.5) < 7.2) return true;
    // SUV
    if (Math.hypot(x - 13, z - 2.2) < 4.5) return true;
    // Bridges & stream
    if (Math.abs(z - streamCenterZ(x)) < 5.0 && x < 42) return true;
    if (Math.abs(x) < 4.5 && z > -29 && z < -13) return true;
    if (Math.abs(x - 24) < 5.2 && z > -25 && z < -9) return true;
    // Fire lookout + ramp
    if (Math.abs(x - 2) < 5.8 && z > -51 && z < -34) return true;
    // Weather station
    if (Math.hypot(x + 29, z + 48) < 5.8) return true;
    // Torii & shrine path
    if (Math.hypot(x - 25, z + 43.5) < 6.5) return true;
    // Camp tents & fire
    if (Math.hypot(x, z + 72) < 15.0) return true;
    // Trails
    if (isOnTrail(x, z) > 0.35) return true;
    return false;
  };

  for (let attempt = 0; attempt < 950 && treeSpots.length < 135; attempt++) {
    const tx = -78 + propRng() * 156;
    const tz = -112 + propRng() * 144;
    // Denser ring outside arena perimeter, selective tactical groves inside
    const insidePlayable = tx > -44 && tx < 44 && tz > -82 && tz < 12;
    if (insidePlayable && isReservedForStructure(tx, tz)) continue;
    if (insidePlayable && mountainNormalY(tx, tz) < 0.78) continue;

    // Avoid overlapping existing trees
    let tooClose = false;
    for (let k = 0; k < treeSpots.length; k++) {
      if (Math.hypot(tx - treeSpots[k].x, tz - treeSpots[k].z) < 4.4) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    const scale = (insidePlayable ? 0.85 : 1.05) + propRng() * 0.65;
    treeSpots.push({ x: tx, z: tz, scale });
  }

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.38, 4.2, 12));
  const tier1Geo = trackGeo(new THREE.ConeGeometry(2.15, 3.6, 8));
  const tier2Geo = trackGeo(new THREE.ConeGeometry(1.65, 3.2, 8));
  const tier3Geo = trackGeo(new THREE.ConeGeometry(1.12, 2.7, 8));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, pineBarkMat, treeSpots.length);
  const tier1Inst = new THREE.InstancedMesh(tier1Geo, pineFoliageMat, treeSpots.length);
  const tier2Inst = new THREE.InstancedMesh(tier2Geo, pineFoliageMat, treeSpots.length);
  const tier3Inst = new THREE.InstancedMesh(tier3Geo, pineFoliageMat, treeSpots.length);

  trunkInst.castShadow = true;
  tier1Inst.castShadow = true;
  tier2Inst.castShadow = true;
  tier3Inst.castShadow = true;
  tier1Inst.receiveShadow = true;
  tier2Inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const pineColor = new THREE.Color();

  for (let i = 0; i < treeSpots.length; i++) {
    const t = treeSpots[i];
    const gy = mountainHeightAt(t.x, t.z);
    const rotY = propRng() * Math.PI * 2;
    const s = t.scale;

    dummy.position.set(t.x, gy + 2.1 * s, t.z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, gy + 4.0 * s, t.z);
    dummy.updateMatrix();
    tier1Inst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, gy + 5.9 * s, t.z);
    dummy.updateMatrix();
    tier2Inst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, gy + 7.6 * s, t.z);
    dummy.updateMatrix();
    tier3Inst.setMatrixAt(i, dummy.matrix);

    // Rich natural conifer hue variation
    pineColor.setHSL(0.28 + (propRng() - 0.5) * 0.04, 0.42 + propRng() * 0.14, 0.19 + propRng() * 0.1);
    tier1Inst.setColorAt(i, pineColor);
    tier2Inst.setColorAt(i, pineColor.clone().offsetHSL(0, 0, 0.03));
    tier3Inst.setColorAt(i, pineColor.clone().offsetHSL(0, 0, 0.06));

    // Register trunk collider for playable interior trees
    if (t.x > -46 && t.x < 46 && t.z > -84 && t.z < 14) {
      addCylCollider(t.x, gy, gy + 4.4 * s, t.z, 0.36 * s);
    }
  }

  trunkInst.instanceMatrix.needsUpdate = true;
  tier1Inst.instanceMatrix.needsUpdate = true;
  tier2Inst.instanceMatrix.needsUpdate = true;
  tier3Inst.instanceMatrix.needsUpdate = true;
  if (tier1Inst.instanceColor) tier1Inst.instanceColor.needsUpdate = true;
  if (tier2Inst.instanceColor) tier2Inst.instanceColor.needsUpdate = true;
  if (tier3Inst.instanceColor) tier3Inst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  tier1Inst.computeBoundingSphere();
  tier2Inst.computeBoundingSphere();
  tier3Inst.computeBoundingSphere();
  group.add(trunkInst, tier1Inst, tier2Inst, tier3Inst);

  // Granite Boulders (Instanced + Colliders for cover boulders)
  const boulderSpots: Array<{ x: number; z: number; sx: number; sy: number; sz: number; yaw: number }> = [];
  for (let attempt = 0; attempt < 300 && boulderSpots.length < 52; attempt++) {
    const bx = -44 + propRng() * 88;
    const bz = -82 + propRng() * 94;
    if (isReservedForStructure(bx, bz)) continue;
    if (Math.hypot(bx, bz - 2) < 7.0) continue;
    let closeTree = false;
    for (const tr of treeSpots) {
      if (Math.hypot(bx - tr.x, bz - tr.z) < 2.2) {
        closeTree = true;
        break;
      }
    }
    if (closeTree) continue;
    const sx = 0.8 + propRng() * 1.45;
    const sy = 0.65 + propRng() * 1.05;
    const sz = 0.8 + propRng() * 1.45;
    boulderSpots.push({ x: bx, z: bz, sx, sy, sz, yaw: propRng() * Math.PI * 2 });
  }

  const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 2));
  const boulderInst = new THREE.InstancedMesh(boulderGeo, graniteMat, boulderSpots.length);
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  const rockCol = new THREE.Color();

  for (let i = 0; i < boulderSpots.length; i++) {
    const b = boulderSpots[i];
    const by = mountainHeightAt(b.x, b.z);
    dummy.position.set(b.x, by + b.sy * 0.42, b.z);
    dummy.rotation.set(propRng() * 0.3, b.yaw, propRng() * 0.3);
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(i, dummy.matrix);

    const shade = 0.72 + propRng() * 0.35;
    rockCol.setRGB(shade, shade, shade * 0.98);
    boulderInst.setColorAt(i, rockCol);

    addCylCollider(b.x, by - 0.3, by + b.sy * 1.25, b.z, Math.min(b.sx, b.sz) * 0.82);
  }
  boulderInst.instanceMatrix.needsUpdate = true;
  if (boulderInst.instanceColor) boulderInst.instanceColor.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  group.add(boulderInst);

  // Alpine Grass Tufts (Instanced crossed cards)
  const grassCount = 520;
  const grassGeo = trackGeo(new THREE.PlaneGeometry(0.9, 0.65));
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: grassBladeTex,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const grassCol = new THREE.Color();
  let placedGrass = 0;

  for (let attempt = 0; attempt < 2200 && placedGrass < grassCount; attempt++) {
    const gx = -44 + propRng() * 88;
    const gz = -82 + propRng() * 94;
    if (Math.abs(gz - streamCenterZ(gx)) < 3.4) continue;
    if (isOnTrail(gx, gz) > 0.45) continue;
    if (mountainNormalY(gx, gz) < 0.86) continue;
    const gy = mountainHeightAt(gx, gz);
    const gs = 0.75 + propRng() * 0.7;

    dummy.position.set(gx, gy + 0.26 * gs, gz);
    dummy.rotation.set(0, propRng() * Math.PI, 0);
    dummy.scale.set(gs, gs, gs);
    dummy.updateMatrix();
    grassInst.setMatrixAt(placedGrass, dummy.matrix);

    grassCol.setHSL(0.26 + (propRng() - 0.5) * 0.05, 0.48, 0.55 + propRng() * 0.25);
    grassInst.setColorAt(placedGrass, grassCol);
    placedGrass++;
  }
  grassInst.count = placedGrass;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  group.add(grassInst);

  // ------------------------------------------------------------
  // 13. Circling High-Altitude Hawks & Valley Clouds
  // ------------------------------------------------------------
  const hawks: Array<{ group: THREE.Group; radius: number; speed: number; phase: number; height: number }> = [];
  const hawkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x262626, side: THREE.DoubleSide }));
  for (let i = 0; i < 2; i++) {
    const hg = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.9, 5)), hawkMat);
    body.rotation.x = Math.PI / 2;
    hg.add(body);
    const wingL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 0.34)), hawkMat);
    wingL.rotation.x = -Math.PI / 2;
    wingL.position.set(-0.58, 0.04, 0);
    wingL.rotation.z = 0.14;
    hg.add(wingL);
    const wingR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 0.34)), hawkMat);
    wingR.rotation.x = -Math.PI / 2;
    wingR.position.set(0.58, 0.04, 0);
    wingR.rotation.z = -0.14;
    hg.add(wingR);
    group.add(hg);
    hawks.push({ group: hg, radius: 26 + i * 11, speed: 0.18 + i * 0.05, phase: i * 2.4, height: 26 + i * 5 });
  }

  // ------------------------------------------------------------
  // 14. Solo Range Practice Targets at Varied Mountain Elevations
  // ------------------------------------------------------------
  const bullseyeFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bullseyeTex,
      roughness: 0.85,
      metalness: 0.02,
    })
  );
  const bullseyeBackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c4734,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const plateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.4,
      metalness: 0.55,
    })
  );

  const bullseyeCoords: Array<[number, number, number]> = [
    [-7.5, -13.5, 0.18],
    [6.5, -14.5, -0.15],
    [-19.5, -28.0, 0.35],
    [18.5, -34.0, -0.32],
    [-25.0, -54.0, 0.25],
    [22.0, -56.0, -0.22],
  ];
  for (const [bx, bz, yaw] of bullseyeCoords) {
    const by = mountainHeightAt(bx, bz);
    const tg = new THREE.Group();
    tg.position.set(bx, by, bz);
    tg.rotation.y = yaw;

    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.5, 0.14)), rustedSteelMat);
    post.position.y = 0.75;
    post.castShadow = true;
    tg.add(post);

    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.07)),
      [
        bullseyeBackMat,
        bullseyeBackMat,
        bullseyeBackMat,
        bullseyeBackMat,
        bullseyeFaceMat,
        bullseyeBackMat,
      ]
    );
    board.position.y = 1.48;
    board.castShadow = true;
    tg.add(board);

    group.add(tg);
    targetGroups.push(tg);
    shootables.push(board);
    targetMeta.set(board, {
      mesh: board,
      kind: 'bullseye',
      distanceM: Math.round(Math.hypot(bx, bz - 2)),
      baseRotX: 0,
      hitTilt: 0,
    });
  }

  const plateCoords: Array<[number, number]> = [
    [0.0, -33.5],
    [13.5, -49.5],
  ];
  for (const [px, pz] of plateCoords) {
    const py = mountainHeightAt(px, pz);
    const tg = new THREE.Group();
    tg.position.set(px, py, pz);

    const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.0, 8)), rustedSteelMat);
    stand.position.y = 0.5;
    tg.add(stand);

    const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16)), plateMat);
    plate.rotation.x = Math.PI / 2;
    plate.position.y = 1.18;
    plate.castShadow = true;
    tg.add(plate);

    group.add(tg);
    targetGroups.push(tg);
    shootables.push(plate);
    targetMeta.set(plate, {
      mesh: plate,
      kind: 'plate',
      distanceM: Math.round(Math.hypot(px, pz - 2)),
      baseRotX: Math.PI / 2,
      hitTilt: 0,
    });
  }

  // ------------------------------------------------------------
  // 15. Stage Update, Target Reactions & Disposal
  // ------------------------------------------------------------
  let elapsed = 0;

  const setTargetsVisible = (visible: boolean) => {
    for (let i = 0; i < targetGroups.length; i++) {
      targetGroups[i].visible = visible;
    }
  };

  const registerHit = (obj: THREE.Object3D): ShootableTarget | null => {
    const meta = targetMeta.get(obj);
    if (!meta) return null;
    meta.hitTilt = meta.kind === 'plate' ? 0.85 : 0.38;
    return meta;
  };

  const update = (dt: number) => {
    elapsed += dt;
    // Animate stream current & falling waterfall curtain (zero allocations)
    streamTex.offset.x = (elapsed * 0.24) % 1;
    waterfallTex.offset.y = (elapsed * 1.35) % 1;

    anemometerRotor.rotation.y += dt * 3.8;

    for (let i = 0; i < splashRings.length; i++) {
      const phase = (elapsed * 0.65 + i * 0.33) % 1;
      const s = 0.6 + phase * 1.45;
      splashRings[i].scale.set(s, s, 1);
    }

    for (let i = 0; i < hawks.length; i++) {
      const h = hawks[i];
      const ang = elapsed * h.speed + h.phase;
      h.group.position.set(
        Math.cos(ang) * h.radius,
        h.height + Math.sin(elapsed * 0.8 + i) * 1.1,
        -35 + Math.sin(ang) * h.radius
      );
      h.group.rotation.y = -ang;
      h.group.rotation.z = 0.16;
    }

    targetMeta.forEach((meta) => {
      if (meta.hitTilt > 0.001) {
        meta.hitTilt = Math.max(0, meta.hitTilt - dt * 2.4);
        meta.mesh.rotation.x = meta.baseRotX - meta.hitTilt;
      } else if (meta.mesh.rotation.x !== meta.baseRotX) {
        meta.mesh.rotation.x = meta.baseRotX;
      }
    });
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return {
    group,
    shootables,
    colliders,
    surfaces,
    bounds,
    targetMeta,
    setTargetsVisible,
    update,
    registerHit,
    dispose,
  };
}
