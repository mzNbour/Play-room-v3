import * as THREE from 'three';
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

function makeConcretePlazaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(1042);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8b8d87';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8500; i++) {
    const v = 112 + Math.floor(rng() * 52);
    ctx.fillStyle = `rgb(${v},${v + 2},${v - 2})`;
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  // Square concrete paving slabs
  ctx.strokeStyle = 'rgba(42, 46, 42, 0.52)';
  ctx.lineWidth = 2;
  for (let g = 0; g <= 512; g += 64) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 512);
    ctx.moveTo(0, g);
    ctx.lineTo(512, g);
    ctx.stroke();
  }

  // Moss creeping inside tile joints
  for (let i = 0; i < 55; i++) {
    const gx = Math.floor(rng() * 8) * 64;
    const gy = rng() * 512;
    ctx.fillStyle = `rgba(88, 134, 46, ${0.22 + rng() * 0.25})`;
    ctx.fillRect(gx - 3, gy, 6, 18 + rng() * 34);
  }

  // Cracks
  ctx.strokeStyle = 'rgba(28, 30, 28, 0.65)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 10; i++) {
    let x = rng() * 512;
    let y = rng() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 70;
      y += (rng() - 0.5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeTactileTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d5b228';
  ctx.fillRect(0, 0, 256, 256);

  // Directional braille guide bars (Tenji blocks)
  for (let x = 18; x < 246; x += 36) {
    ctx.fillStyle = '#e8c945';
    ctx.fillRect(x, 12, 16, 232);
    ctx.fillStyle = '#9a7d12';
    ctx.fillRect(x + 14, 12, 3, 232);
  }

  ctx.strokeStyle = 'rgba(70, 56, 12, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 253, 253);

  // Subtle grime
  const rng = createSeededRng(2024);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(65, 82, 28, 0.14)' : 'rgba(255,255,240,0.08)';
    ctx.fillRect(rng() * 256, rng() * 256, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeLushMossGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(3311);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c932a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 40; i++) {
    const grad = ctx.createRadialGradient(
      rng() * 512,
      rng() * 512,
      8,
      rng() * 512,
      rng() * 512,
      40 + rng() * 60
    );
    grad.addColorStop(0, rng() > 0.45 ? 'rgba(132, 186, 52, 0.42)' : 'rgba(54, 102, 28, 0.42)');
    grad.addColorStop(1, 'rgba(92, 147, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  for (let i = 0; i < 11000; i++) {
    const r = rng();
    ctx.fillStyle =
      r < 0.35
        ? 'rgba(162, 212, 68, 0.45)'
        : r < 0.72
          ? 'rgba(72, 132, 34, 0.45)'
          : 'rgba(42, 78, 22, 0.4)';
    ctx.fillRect(rng() * 512, rng() * 512, 2, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeCanalBedTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(4499);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14495c';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const shade = rng();
    ctx.fillStyle = shade > 0.5 ? 'rgba(18, 105, 118, 0.25)' : 'rgba(9, 44, 58, 0.3)';
    ctx.fillRect(rng() * 512, rng() * 512, 3, 3);
  }

  // Submerged railway sleepers & rail grooves
  ctx.fillStyle = 'rgba(12, 36, 48, 0.65)';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(108, y, 296, 10);
  }
  ctx.fillStyle = 'rgba(28, 72, 86, 0.85)';
  ctx.fillRect(148, 0, 12, 512);
  ctx.fillRect(352, 0, 12, 512);

  // Algae & gravel patches
  for (let i = 0; i < 32; i++) {
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 512, 12 + rng() * 28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(42, 108, 72, 0.16)';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeWaterCausticTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(5588);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c9cc0';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 42; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 24 + rng() * 68;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(148, 245, 255, 0.36)');
    grad.addColorStop(0.6, 'rgba(38, 198, 224, 0.18)');
    grad.addColorStop(1, 'rgba(12, 156, 192, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Sunlit shimmer streaks
  ctx.strokeStyle = 'rgba(215, 252, 255, 0.28)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 60; i++) {
    const x = rng() * 480;
    const y = rng() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 24, y - 6, x + 52, y + 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeWaterfallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(6622);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 256);

  const bg = ctx.createLinearGradient(0, 0, 128, 0);
  bg.addColorStop(0, 'rgba(145, 238, 255, 0)');
  bg.addColorStop(0.25, 'rgba(190, 248, 255, 0.58)');
  bg.addColorStop(0.5, 'rgba(245, 254, 255, 0.9)');
  bg.addColorStop(0.75, 'rgba(190, 248, 255, 0.58)');
  bg.addColorStop(1, 'rgba(145, 238, 255, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 90; i++) {
    const x = 18 + rng() * 92;
    const y = rng() * 256;
    const len = 18 + rng() * 48;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.32 + rng() * 0.45})`;
    ctx.fillRect(x, y, 2 + rng() * 3, len);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeWeatheredWallTexture(
  baseHex: string,
  louverLines: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const rng = createSeededRng(louverLines ? 7711 : 7799);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(30,28,24,0.12)' : 'rgba(248,246,238,0.11)';
    ctx.fillRect(rng() * 512, rng() * 512, 3, 2);
  }

  if (louverLines) {
    // Horizontal architectural louver grid (Odakyu style)
    ctx.fillStyle = 'rgba(48, 52, 50, 0.42)';
    for (let y = 0; y < 512; y += 16) {
      ctx.fillRect(0, y, 512, 4);
    }
    ctx.fillStyle = 'rgba(38, 42, 40, 0.35)';
    for (let x = 0; x < 512; x += 64) {
      ctx.fillRect(x, 0, 4, 512);
    }
  } else {
    // Concrete panel joints
    ctx.strokeStyle = 'rgba(54, 56, 52, 0.38)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  }

  // Moss streaks & damp stains near bottom/joints
  for (let i = 0; i < 24; i++) {
    const x = rng() * 480;
    const h = 40 + rng() * 140;
    const grad = ctx.createLinearGradient(x, 0, x, h);
    grad.addColorStop(0, 'rgba(68, 114, 38, 0.38)');
    grad.addColorStop(1, 'rgba(68, 114, 38, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 10 + rng() * 24, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSkyscraperTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(8844);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#929d9c';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 12; y < 500; y += 22) {
    for (let x = 10; x < 244; x += 22) {
      const r = rng();
      ctx.fillStyle = r < 0.25 ? '#485b64' : r < 0.72 ? '#7ea3b4' : '#354349';
      ctx.fillRect(x, y, 16, 14);
    }
  }

  // Overgrown ivy curtains along building edges
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = `rgba(92, 148, 48, ${0.32 + rng() * 0.35})`;
    ctx.fillRect(rng() * 230, rng() * 400, 14 + rng() * 26, 26 + rng() * 80);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeStationSignTexture(
  kind: 'odakyu' | 'lumine' | 'jr' | 'map' | 'roadsign',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = kind === 'roadsign' ? 256 : 1024;
  canvas.height = kind === 'roadsign' ? 512 : 256;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'odakyu') {
    ctx.fillStyle = '#d8d7cf';
    ctx.fillRect(0, 0, 1024, 256);
    // Faint louvers behind lettering
    ctx.fillStyle = 'rgba(70, 74, 72, 0.22)';
    for (let y = 0; y < 256; y += 16) {
      ctx.fillRect(0, y, 1024, 3);
    }
    ctx.fillStyle = '#0c5b9e';
    ctx.font = 'bold 104px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('小田急  新宿駅', 512, 104);
    ctx.font = 'bold 46px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#0e4d84';
    ctx.fillText('Odakyu  Shinjuku Station', 512, 186);
    // Moss stains
    ctx.fillStyle = 'rgba(78, 132, 42, 0.38)';
    ctx.fillRect(40, 0, 95, 110);
    ctx.fillRect(790, 130, 120, 126);
  } else if (kind === 'lumine') {
    ctx.fillStyle = '#b4b7b0';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#1b4f3a';
    ctx.fillRect(24, 24, 976, 208);
    ctx.strokeStyle = '#7ea35a';
    ctx.lineWidth = 8;
    ctx.strokeRect(28, 28, 968, 200);
    ctx.fillStyle = '#f3f7ec';
    ctx.font = 'bold 132px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LUMINE 2', 512, 132);
    ctx.fillStyle = 'rgba(84, 138, 44, 0.35)';
    ctx.fillRect(0, 165, 230, 91);
    ctx.fillRect(830, 0, 194, 80);
  } else if (kind === 'jr') {
    ctx.fillStyle = '#d4d5cd';
    ctx.fillRect(0, 0, 1024, 256);
    // JR emerald green box
    ctx.fillStyle = '#0a8a43';
    ctx.fillRect(92, 34, 238, 184);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 136px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JR', 211, 132);
    ctx.fillStyle = '#0a8a43';
    ctx.font = 'bold 142px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('新宿駅', 368, 132);
    ctx.fillStyle = 'rgba(72, 124, 38, 0.32)';
    ctx.fillRect(790, 0, 110, 140);
  } else if (kind === 'map') {
    ctx.fillStyle = '#dce2da';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#0e7445';
    ctx.fillRect(0, 0, 1024, 56);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('新宿駅 構内案内図  SHINJUKU STA. GUIDE', 36, 29);
    ctx.fillStyle = '#273530';
    ctx.fillRect(36, 82, 290, 140);
    ctx.fillStyle = '#73be52';
    ctx.fillRect(46, 92, 115, 58);
    ctx.fillStyle = '#188dc2';
    ctx.fillRect(46, 162, 268, 48);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('山手線  中央線  小田急線', 360, 115);
    ctx.fillText('南口 / LUMINE 2 / 甲州街道', 360, 175);
  } else {
    // Yellow road sign half submerged
    ctx.fillStyle = '#e5be2b';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 484);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 54px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('新', 128, 92);
    ctx.fillText('宿', 128, 162);
    ctx.fillText('方', 128, 232);
    ctx.fillText('面', 128, 302);
    ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('徐行', 128, 392);
    // Wet water stain on bottom
    ctx.fillStyle = 'rgba(20, 84, 72, 0.55)';
    ctx.fillRect(0, 360, 256, 152);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeTrainSideTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(9120);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Silver steel car body + classic Yamanote emerald band
  ctx.fillStyle = '#bcc4c2';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#6ea832';
  ctx.fillRect(0, 142, 512, 34);
  ctx.fillStyle = '#3b6d24';
  ctx.fillRect(0, 24, 512, 16);

  // Dark broken passenger windows + doorways
  for (let x = 22; x < 480; x += 116) {
    ctx.fillStyle = '#19262c';
    ctx.fillRect(x, 54, 44, 76);
    ctx.fillRect(x + 54, 54, 44, 76);
    ctx.strokeStyle = '#606d6e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 54, 44, 76);
    ctx.strokeRect(x + 54, 54, 44, 76);
  }

  // Rust & heavy moss growth near waterline and roof edge
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle =
      rng() > 0.4 ? `rgba(74, 128, 36, ${0.35 + rng() * 0.45})` : 'rgba(92, 58, 34, 0.35)';
    ctx.fillRect(rng() * 500, rng() > 0.5 ? rng() * 55 : 178 + rng() * 75, 16 + rng() * 38, 22 + rng() * 45);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSkyCloudTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(9911);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  const puffs: Array<[number, number, number]> = [
    [130, 150, 74],
    [205, 118, 92],
    [285, 128, 86],
    [358, 152, 68],
    [245, 164, 72],
  ];
  for (const [cx, cy, r] of puffs) {
    const grad = ctx.createRadialGradient(cx, cy - 10, r * 0.2, cx, cy, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    grad.addColorStop(0.6, 'rgba(236, 246, 255, 0.65)');
    grad.addColorStop(1, 'rgba(215, 238, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
  }
  for (let i = 0; i < 12; i++) {
    const x = 90 + rng() * 320;
    const y = 90 + rng() * 80;
    const r = 32 + rng() * 30;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createShinjukuStage(maxAnisotropy: number): RangeStage {
  const group = new THREE.Group();
  const shootables: THREE.Object3D[] = [];
  const colliders: StageCollider[] = [];
  const surfaces: WalkableSurface[] = [];
  const targetMeta = new Map<THREE.Object3D, ShootableTarget>();
  const animatedPlates: ShootableTarget[] = [];

  const bounds: StageBounds = {
    minX: -39,
    maxX: 39,
    minZ: -72,
    maxZ: 17,
  };

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const addColliderBox = (
    cx: number,
    minY: number,
    maxY: number,
    cz: number,
    width: number,
    depth: number,
    yaw?: number,
    radius?: number
  ) => {
    colliders.push({
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minY,
      maxY,
      minZ: cz - depth / 2,
      maxZ: cz + depth / 2,
      yaw,
      radius,
    });
  };

  const addFlatSurface = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    y: number,
    yaw?: number
  ) => {
    surfaces.push({ minX, maxX, minZ, maxZ, maxY: y, yaw, yAt: () => y });
  };

  const addRampSurfaceZ = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    yAtMinZ: number,
    yAtMaxZ: number
  ) => {
    const span = Math.max(0.01, maxZ - minZ);
    surfaces.push({
      minX,
      maxX,
      minZ,
      maxZ,
      maxY: Math.max(yAtMinZ, yAtMaxZ),
      yAt: (_x, z) => {
        const t = THREE.MathUtils.clamp((z - minZ) / span, 0, 1);
        return THREE.MathUtils.lerp(yAtMinZ, yAtMaxZ, t);
      },
    });
  };

  const addRampSurfaceX = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    yAtMinX: number,
    yAtMaxX: number
  ) => {
    const span = Math.max(0.01, maxX - minX);
    surfaces.push({
      minX,
      maxX,
      minZ,
      maxZ,
      maxY: Math.max(yAtMinX, yAtMaxX),
      yAt: (x) => {
        const t = THREE.MathUtils.clamp((x - minX) / span, 0, 1);
        return THREE.MathUtils.lerp(yAtMinX, yAtMaxX, t);
      },
    });
  };

  // --- Textures & Materials ---
  const plazaTex = track(makeConcretePlazaTexture(maxAnisotropy));
  const tactileTex = track(makeTactileTileTexture(maxAnisotropy));
  const mossGrassTex = track(makeLushMossGrassTexture(maxAnisotropy));
  const canalBedTex = track(makeCanalBedTexture(maxAnisotropy));
  const waterCausticTex = track(makeWaterCausticTexture(maxAnisotropy));
  const waterfallTex = track(makeWaterfallTexture(maxAnisotropy));
  const concreteWallTex = track(makeWeatheredWallTexture('#b9bab2', false, maxAnisotropy));
  const louverWallTex = track(makeWeatheredWallTexture('#c5c6be', true, maxAnisotropy));
  const skyscraperTex = track(makeSkyscraperTexture(maxAnisotropy));
  const odakyuSignTex = track(makeStationSignTexture('odakyu', maxAnisotropy));
  const lumineSignTex = track(makeStationSignTexture('lumine', maxAnisotropy));
  const jrSignTex = track(makeStationSignTexture('jr', maxAnisotropy));
  const guideMapTex = track(makeStationSignTexture('map', maxAnisotropy));
  const roadSignTex = track(makeStationSignTexture('roadsign', maxAnisotropy));
  const trainSideTex = track(makeTrainSideTexture(maxAnisotropy));
  const cloudTex = track(makeSkyCloudTexture(maxAnisotropy));

  const plazaMat = track(new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.88, metalness: 0.04 }));
  const concreteMat = track(
    new THREE.MeshStandardMaterial({ map: concreteWallTex, roughness: 0.86, metalness: 0.06 })
  );
  const louverMat = track(
    new THREE.MeshStandardMaterial({ map: louverWallTex, roughness: 0.8, metalness: 0.12 })
  );
  const darkConcreteMat = track(
    new THREE.MeshStandardMaterial({ color: 0x4b534c, roughness: 0.92, metalness: 0.05 })
  );
  const grassMat = track(
    new THREE.MeshStandardMaterial({ map: mossGrassTex, roughness: 0.9, metalness: 0.02 })
  );
  const tactileMat = track(
    new THREE.MeshStandardMaterial({
      map: tactileTex,
      roughness: 0.78,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const yellowPaintMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe3ba2c,
      roughness: 0.76,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const zebraMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeff2eb,
      roughness: 0.82,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const canalBedMat = track(
    new THREE.MeshStandardMaterial({ map: canalBedTex, roughness: 0.92, metalness: 0.08 })
  );
  const waterMat = track(
    new THREE.MeshStandardMaterial({
      map: waterCausticTex,
      color: 0x3bd8f5,
      transparent: true,
      opacity: 0.54,
      roughness: 0.14,
      metalness: 0.14,
      depthWrite: false,
    })
  );
  const waterfallMat = track(
    new THREE.MeshStandardMaterial({
      map: waterfallTex,
      color: 0xdffbff,
      emissive: 0x62d9f2,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const foamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  const ironMat = track(new THREE.MeshStandardMaterial({ color: 0x252c2b, roughness: 0.5, metalness: 0.75 }));
  const rustMat = track(new THREE.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.78, metalness: 0.55 }));
  const glassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7cb8cc,
      roughness: 0.14,
      metalness: 0.45,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    })
  );
  const darkWindowVoidMat = track(
    new THREE.MeshStandardMaterial({ color: 0x101c1f, roughness: 0.9, metalness: 0.1 })
  );
  const barkMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3b2d, roughness: 0.94, metalness: 0.02 }));
  const foliageSunMat = track(
    new THREE.MeshStandardMaterial({ color: 0x74b830, roughness: 0.82, metalness: 0.02 })
  );
  const foliageDeepMat = track(
    new THREE.MeshStandardMaterial({ color: 0x478a26, roughness: 0.86, metalness: 0.02 })
  );
  const vineMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5da42d,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const taxiYellowMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd9b120, roughness: 0.48, metalness: 0.36 })
  );
  const taxiSignMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.3,
      roughness: 0.4,
    })
  );
  const tireMat = track(new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.9, metalness: 0.08 }));
  const trainSideMat = track(
    new THREE.MeshStandardMaterial({ map: trainSideTex, roughness: 0.58, metalness: 0.42 })
  );
  const trainRoofMat = track(
    new THREE.MeshStandardMaterial({ color: 0x76807c, roughness: 0.78, metalness: 0.25 })
  );
  const skyTowerMat = track(
    new THREE.MeshStandardMaterial({ map: skyscraperTex, roughness: 0.68, metalness: 0.25 })
  );
  const benchStoneMat = track(new THREE.MeshStandardMaterial({ color: 0xc2c5bd, roughness: 0.82, metalness: 0.04 }));
  const fishMat = track(new THREE.MeshStandardMaterial({ color: 0x132732, roughness: 0.42, metalness: 0.18 }));

  const addShootableMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rotX, rotY, rotZ);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    group.add(m);
    shootables.push(m);
    return m;
  };

  // =========================================================================
  // 1. FLOODED CANAL BED (y = 0.0) & SHIMMERING TURQUOISE WATER (y = 0.36)
  // =========================================================================
  const canalBedGeo = track(new THREE.PlaneGeometry(88, 102));
  const canalBed = new THREE.Mesh(canalBedGeo, canalBedMat);
  canalBed.rotation.x = -Math.PI / 2;
  canalBed.position.set(0, 0, -28);
  canalBed.receiveShadow = true;
  group.add(canalBed);
  shootables.push(canalBed);

  // Subtle submerged rail tracks in the main canal lane
  const railBarGeo = track(new THREE.BoxGeometry(0.14, 0.08, 76));
  for (const rx of [-6.8, -5.2, 8.2, 9.8]) {
    const rail = new THREE.Mesh(railBarGeo, rustMat);
    rail.position.set(rx, 0.04, -26);
    rail.receiveShadow = true;
    group.add(rail);
  }

  // Translucent shimmering water surface (non-shootable so bullets splash/hit bed cleanly)
  const WATER_Y = 0.36;
  const waterGeo = track(new THREE.PlaneGeometry(86, 98));
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, WATER_Y, -28);
  group.add(waterMesh);

  // =========================================================================
  // 2. SKY CUMULUS CLOUDS & DISTANT OVERGROWN TOKYO SKYSCRAPERS
  // =========================================================================
  const cloudGeo = track(new THREE.PlaneGeometry(38, 19));
  const cloudMat = track(
    new THREE.MeshBasicMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  for (const [cx, cy, cz, sc] of [
    [-46, 44, -128, 1.2],
    [12, 48, -135, 1.5],
    [66, 41, -124, 1.35],
    [82, 34, -84, 1.1],
    [-78, 38, -108, 1.15],
  ] as const) {
    const cloud = new THREE.Mesh(cloudGeo, cloudMat);
    cloud.position.set(cx, cy, cz);
    cloud.scale.setScalar(sc);
    cloud.lookAt(0, cy * 0.45, 0);
    group.add(cloud);
  }

  // Overgrown background high-rises framing Shinjuku skyline
  const skylineSpecs: Array<[number, number, number, number, number]> = [
    [-22, -96, 15, 36, 14],
    [2, -104, 24, 42, 16],
    [26, -98, 18, 34, 15],
    [46, -106, 14, 30, 14],
    [64, -95, 16, 26, 16],
    [-44, -102, 16, 32, 15],
  ];
  for (const [bx, bz, bw, bh, bd] of skylineSpecs) {
    const towerGeo = track(new THREE.BoxGeometry(bw, bh, bd));
    const tower = new THREE.Mesh(towerGeo, skyTowerMat);
    tower.position.set(bx, bh / 2 - 1, bz);
    group.add(tower);

    // Mossy rooftop cap
    const roofMoss = new THREE.Mesh(track(new THREE.BoxGeometry(bw + 0.6, 1.1, bd + 0.6)), foliageSunMat);
    roofMoss.position.set(bx, bh - 0.6, bz);
    group.add(roofMoss);
  }

  // =========================================================================
  // 3. CENTRAL MOSSY STATION ISLAND PLAZA (x: -11..+7, z: -34..-10, y = 0.72)
  // =========================================================================
  const QUAY_Y = 0.72;
  const islandBaseGeo = track(new THREE.BoxGeometry(18, QUAY_Y, 24));
  addShootableMesh(islandBaseGeo, darkConcreteMat, -2, QUAY_Y / 2, -22);

  // Lush moss margins flanking the cracked stone plaza
  addShootableMesh(track(new THREE.BoxGeometry(3.8, 0.08, 23.6)), grassMat, -9.0, QUAY_Y + 0.02, -22);
  addShootableMesh(track(new THREE.BoxGeometry(3.6, 0.08, 23.6)), grassMat, 5.1, QUAY_Y + 0.02, -22);
  addShootableMesh(track(new THREE.BoxGeometry(11.4, 0.08, 4.2)), grassMat, -2, QUAY_Y + 0.02, -12.2);
  addShootableMesh(track(new THREE.BoxGeometry(11.4, 0.08, 4.4)), grassMat, -2, QUAY_Y + 0.02, -31.7);

  // Cracked tiled plaza deck center
  addShootableMesh(track(new THREE.BoxGeometry(10.8, 0.06, 15.8)), plazaMat, -2, QUAY_Y + 0.015, -22);

  // Tactile yellow blind blocks (Tenji blocks) & faded curb line
  addShootableMesh(track(new THREE.BoxGeometry(0.68, 0.025, 14.5)), tactileMat, -5.8, QUAY_Y + 0.045, -22);
  addShootableMesh(track(new THREE.BoxGeometry(0.68, 0.025, 14.5)), tactileMat, 1.8, QUAY_Y + 0.045, -22);
  addShootableMesh(track(new THREE.BoxGeometry(0.28, 0.025, 22.8)), yellowPaintMat, 6.75, QUAY_Y + 0.04, -22);
  addFlatSurface(-11, 7, -34, -10, QUAY_Y);

  // Concrete stairs dipping into canal on South, North, and West sides of central island
  const addStairFlightZ = (
    minX: number,
    maxX: number,
    startZ: number,
    endZ: number,
    startY: number,
    endY: number,
    steps: number,
    mat: THREE.Material
  ) => {
    const cx = (minX + maxX) / 2;
    const width = maxX - minX;
    const totalZ = endZ - startZ;
    const stepDepth = Math.abs(totalZ) / steps;
    const minY = Math.min(startY, endY);
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const topY = THREE.MathUtils.lerp(startY, endY, (i + 1) / steps);
      const h = Math.max(0.08, topY - minY);
      const sz = startZ + totalZ * t;
      addShootableMesh(track(new THREE.BoxGeometry(width, h, stepDepth + 0.04)), mat, cx, minY + h / 2, sz);
    }
    addRampSurfaceZ(minX, maxX, Math.min(startZ, endZ), Math.max(startZ, endZ), startZ < endZ ? startY : endY, startZ < endZ ? endY : startY);
  };

  const addStairFlightX = (
    startX: number,
    endX: number,
    minZ: number,
    maxZ: number,
    startY: number,
    endY: number,
    steps: number,
    mat: THREE.Material
  ) => {
    const cz = (minZ + maxZ) / 2;
    const depth = maxZ - minZ;
    const totalX = endX - startX;
    const stepW = Math.abs(totalX) / steps;
    const minY = Math.min(startY, endY);
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const topY = THREE.MathUtils.lerp(startY, endY, (i + 1) / steps);
      const h = Math.max(0.08, topY - minY);
      const sx = startX + totalX * t;
      addShootableMesh(track(new THREE.BoxGeometry(stepW + 0.04, h, depth)), mat, sx, minY + h / 2, cz);
    }
    addRampSurfaceX(Math.min(startX, endX), Math.max(startX, endX), minZ, maxZ, startX < endX ? startY : endY, startX < endX ? endY : startY);
  };

  addStairFlightZ(-5.5, 1.5, -10.0, -7.2, QUAY_Y, 0, 4, concreteMat);
  addStairFlightZ(-5.5, 1.5, -34.0, -36.8, QUAY_Y, 0, 4, concreteMat);
  addStairFlightX(-11.0, -13.8, -25.5, -18.5, QUAY_Y, 0, 4, concreteMat);

  // 2 Concrete Station Benches on Central Island Plaza
  const benchSeatGeo = track(new THREE.BoxGeometry(2.3, 0.14, 0.65));
  const benchLegGeo = track(new THREE.BoxGeometry(0.22, 0.36, 0.55));
  for (const [bx, bz, ry] of [
    [-4.8, -19.2, 0.12],
    [-0.4, -22.6, -0.1],
  ] as const) {
    const bench = new THREE.Group();
    bench.position.set(bx, QUAY_Y, bz);
    bench.rotation.y = ry;
    const seat = new THREE.Mesh(benchSeatGeo, benchStoneMat);
    seat.position.set(0, 0.43, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    const l1 = new THREE.Mesh(benchLegGeo, benchStoneMat);
    l1.position.set(-0.85, 0.18, 0);
    const l2 = new THREE.Mesh(benchLegGeo, benchStoneMat);
    l2.position.set(0.85, 0.18, 0);
    // Moss smudge on bench corner
    const bMoss = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.04, 0.38)), grassMat);
    bMoss.position.set(0.6, 0.51, 0.08);
    bench.add(seat, l1, l2, bMoss);
    group.add(bench);
    shootables.push(seat, l1, l2);
    addColliderBox(bx, QUAY_Y, QUAY_Y + 0.52, bz, 2.35, 0.7, ry);
  }

  // Station Guide Signboard (駅構内案内図) on Central Island
  const mapBoardGroup = new THREE.Group();
  mapBoardGroup.position.set(2.4, QUAY_Y, -27.2);
  mapBoardGroup.rotation.y = -0.25;
  const postGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 1.85, 10));
  const mPostL = new THREE.Mesh(postGeo, ironMat);
  mPostL.position.set(-0.95, 0.925, 0);
  const mPostR = new THREE.Mesh(postGeo, ironMat);
  mPostR.position.set(0.95, 0.925, 0);
  const mPanel = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.05, 0.95, 0.08)),
    track(new THREE.MeshStandardMaterial({ map: guideMapTex, roughness: 0.5, metalness: 0.15 }))
  );
  mPanel.position.set(0, 1.38, 0);
  mPanel.castShadow = true;
  mapBoardGroup.add(mPostL, mPostR, mPanel);
  group.add(mapBoardGroup);
  shootables.push(mPanel, mPostL, mPostR);
  addColliderBox(2.4, QUAY_Y, QUAY_Y + 1.9, -27.2, 2.1, 0.25, -0.25);

  // Stone rubble cluster on North-East edge of Central Island (matching photo rubble mound)
  const rubbleGeo = track(new THREE.DodecahedronGeometry(0.45, 0));
  const rubbleSpecs: Array<[number, number, number, number, number]> = [
    [4.4, QUAY_Y + 0.28, -31.2, 1.2, 0.6],
    [5.3, QUAY_Y + 0.22, -30.5, 0.95, 1.4],
    [3.8, QUAY_Y + 0.24, -30.2, 0.85, 2.1],
    [6.1, QUAY_Y + 0.18, -31.8, 1.1, 0.3],
    [4.9, QUAY_Y + 0.45, -31.1, 0.75, 1.8],
  ];
  for (const [rx, ry, rz, rs, rot] of rubbleSpecs) {
    const chunk = new THREE.Mesh(rubbleGeo, concreteMat);
    chunk.position.set(rx, ry, rz);
    chunk.scale.set(rs, rs * 0.72, rs * 0.9);
    chunk.rotation.set(rot * 0.3, rot, rot * 0.2);
    chunk.castShadow = true;
    group.add(chunk);
    shootables.push(chunk);
  }
  addColliderBox(4.9, QUAY_Y, QUAY_Y + 0.85, -31.0, 2.6, 2.2);

  // =========================================================================
  // 4. SOUTH PROMENADE (y = 0.72, z = +7..+16) — Red Spawn Walkway & Stairs
  // =========================================================================
  addShootableMesh(track(new THREE.BoxGeometry(46, QUAY_Y, 10)), concreteMat, -1, QUAY_Y / 2, 12);
  addShootableMesh(track(new THREE.BoxGeometry(42, 0.05, 8.8)), plazaMat, -1, QUAY_Y + 0.015, 12.2);
  addShootableMesh(track(new THREE.BoxGeometry(1.1, 0.03, 7.5)), tactileMat, -10, QUAY_Y + 0.04, 12.2, 0, Math.PI / 2);
  addFlatSurface(-24, 22, 7, 17, QUAY_Y);
  addStairFlightZ(-7, 5, 7.0, 4.4, QUAY_Y, 0, 4, concreteMat);

  // =========================================================================
  // 5. SUBMERGED MOSSY JR COMMUTER TRAIN CARS (Walkable Roofs + Ramps)
  // =========================================================================
  const buildSubmergedTrainCar = (tx: number, tz: number, yaw: number, len: number) => {
    const trainGroup = new THREE.Group();
    trainGroup.position.set(tx, -0.22, tz);
    trainGroup.rotation.y = yaw;

    const bodyH = 2.95;
    const bodyW = 3.0;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(bodyW, bodyH, len)), trainSideMat);
    body.position.set(0, bodyH / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;

    // Front cab face + destination board + headlights
    const cabGlass = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 1.05, 0.1)), darkWindowVoidMat);
    cabGlass.position.set(0, 1.95, len / 2 + 0.02);
    const roofCap = new THREE.Mesh(track(new THREE.BoxGeometry(bodyW + 0.1, 0.14, len + 0.1)), trainRoofMat);
    roofCap.position.set(0, bodyH + 0.04, 0);
    const roofMoss = new THREE.Mesh(track(new THREE.BoxGeometry(bodyW - 0.15, 0.12, len - 0.4)), grassMat);
    roofMoss.position.set(0, bodyH + 0.14, 0);

    // Rooftop HVAC units
    for (const az of [-len * 0.28, len * 0.24]) {
      const ac = new THREE.Mesh(track(new THREE.BoxGeometry(1.55, 0.42, 2.1)), trainRoofMat);
      ac.position.set(0, bodyH + 0.34, az);
      ac.castShadow = true;
      trainGroup.add(ac);
      shootables.push(ac);
    }

    // Broken lower bogies
    const bogie = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.55, len * 0.82)), ironMat);
    bogie.position.set(0, 0.28, 0);

    trainGroup.add(body, cabGlass, roofCap, roofMoss, bogie);
    group.add(trainGroup);
    shootables.push(body, cabGlass, roofCap, roofMoss);

    const roofTopY = -0.22 + bodyH + 0.18; // ~2.91
    addColliderBox(tx, 0, roofTopY - 0.1, tz, bodyW + 0.1, len + 0.1, yaw);
    addFlatSurface(tx - bodyW / 2 - 0.2, tx + bodyW / 2 + 0.2, tz - len / 2 - 0.2, tz + len / 2 + 0.2, roofTopY, yaw);
    return roofTopY;
  };

  // North-center train car (near station & north island)
  const train1Top = buildSubmergedTrainCar(-4.2, -41.5, 0.14, 12.8);
  // Collapsed concrete slab ramp onto train 1 roof from north island stairs side
  const slab1 = addShootableMesh(
    track(new THREE.BoxGeometry(2.6, 0.35, 5.2)),
    concreteMat,
    -5.8,
    (QUAY_Y + train1Top) / 2 - 0.1,
    -35.2,
    -0.44,
    0.14,
    0
  );
  slab1.castShadow = true;
  addRampSurfaceZ(-7.2, -4.3, -37.8, -32.8, train1Top, QUAY_Y);

  // South-east canal train car (in front of waterfalls / overpass)
  buildSubmergedTrainCar(10.0, -18.5, -0.16, 11.4);

  // Tilted half-submerged yellow road sign (foreground left in canal)
  const roadSignGroup = new THREE.Group();
  roadSignGroup.position.set(-12.2, 0.95, -2.5);
  roadSignGroup.rotation.set(-0.58, 0.42, 0.28);
  const roadSignMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.95, 2.35, 0.12)),
    track(new THREE.MeshStandardMaterial({ map: roadSignTex, roughness: 0.65, metalness: 0.15 }))
  );
  roadSignMesh.castShadow = true;
  roadSignGroup.add(roadSignMesh);
  group.add(roadSignGroup);
  shootables.push(roadSignMesh);
  addColliderBox(-12.2, 0, 1.9, -2.5, 1.0, 1.0);

  // Animated concentric ripple ring around submerged sign
  const rippleGeo = track(new THREE.RingGeometry(0.75, 1.1, 28));
  const signRipple = new THREE.Mesh(rippleGeo, foamMat);
  signRipple.rotation.x = -Math.PI / 2;
  signRipple.position.set(-12.2, WATER_Y + 0.015, -2.5);
  group.add(signRipple);

  // =========================================================================
  // 6. SWIMMING DARK FISH UNDER WATER (Animated in update)
  // =========================================================================
  interface FishSpec {
    pivot: THREE.Group;
    tail: THREE.Mesh;
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
  }
  const fishes: FishSpec[] = [];
  const fishBodyGeo = track(new THREE.ConeGeometry(0.18, 1.05, 8));
  fishBodyGeo.rotateX(Math.PI / 2);
  const fishTailGeo = track(new THREE.BoxGeometry(0.05, 0.28, 0.34));
  const fishConfigs = [
    { cx: -17.5, cz: 0.5, rx: 4.5, rz: 3.4, speed: 0.42, phase: 0.2, scale: 1.15 },
    { cx: -19.2, cz: 2.2, rx: 3.8, rz: 2.8, speed: 0.48, phase: 2.4, scale: 0.95 },
    { cx: -16.0, cz: -5.5, rx: 3.2, rz: 4.2, speed: 0.38, phase: 4.1, scale: 1.0 },
    { cx: 3.5, cz: -3.2, rx: 4.0, rz: 2.4, speed: 0.45, phase: 1.2, scale: 0.88 },
    { cx: 14.5, cz: -31.0, rx: 2.6, rz: 4.6, speed: 0.4, phase: 3.5, scale: 0.92 },
  ];
  for (const fc of fishConfigs) {
    const fPivot = new THREE.Group();
    const fBody = new THREE.Mesh(fishBodyGeo, fishMat);
    const fTail = new THREE.Mesh(fishTailGeo, fishMat);
    fTail.position.set(0, 0, -0.58);
    fPivot.add(fBody, fTail);
    fPivot.scale.setScalar(fc.scale);
    fPivot.position.set(fc.cx, 0.19, fc.cz);
    group.add(fPivot);
    fishes.push({
      pivot: fPivot,
      tail: fTail,
      cx: fc.cx,
      cz: fc.cz,
      rx: fc.rx,
      rz: fc.rz,
      speed: fc.speed,
      phase: fc.phase,
    });
  }

  // =========================================================================
  // 7. WEST QUAY, ODAKYU STATION WING & LUMINE 2 ARCHED PAVILION
  // =========================================================================
  // West Quay Promenade (x = -38..-23, z = -52..+12, y = 0.72)
  addShootableMesh(track(new THREE.BoxGeometry(15, QUAY_Y, 64)), concreteMat, -30.5, QUAY_Y / 2, -20);
  addShootableMesh(track(new THREE.BoxGeometry(13.8, 0.05, 62.5)), plazaMat, -30.5, QUAY_Y + 0.015, -20);
  addShootableMesh(track(new THREE.BoxGeometry(0.65, 0.025, 58)), tactileMat, -24.6, QUAY_Y + 0.04, -20);
  addFlatSurface(-38, -23, -52, 12, QUAY_Y);

  // Wide underwater concrete stairs descending from West Quay into canal
  addStairFlightX(-23.0, -19.8, -14.5, -6.5, QUAY_Y, 0, 5, concreteMat);
  addStairFlightX(-23.0, -19.8, -33.5, -26.5, QUAY_Y, 0, 5, concreteMat);

  // Odakyu Shinjuku Station Wing (x = -38..-29, z = -34..-6, height 16.5m)
  addShootableMesh(track(new THREE.BoxGeometry(9.5, 16.5, 28)), louverMat, -33.8, 8.25, -20);
  addColliderBox(-33.8, 0, 16.5, -20, 9.5, 28);

  // Odakyu Signboard facing east across canal
  const odakyuSign = addShootableMesh(
    track(new THREE.BoxGeometry(0.24, 3.6, 17.5)),
    track(new THREE.MeshStandardMaterial({ map: odakyuSignTex, roughness: 0.65, metalness: 0.12 })),
    -28.95,
    9.2,
    -20.5,
    0,
    Math.PI / 2
  );
  odakyuSign.rotation.y = Math.PI / 2;
  // Wait: BoxGeometry(0.24, 3.6, 17.5) already faces +X/-X along Z; keep rotation.y = 0!
  odakyuSign.rotation.y = 0;

  // Walkable Odakyu Overhanging Balcony (y = 4.2, x = -29..-23.5, z = -34..-8)
  const BALC_Y = 4.2;
  addShootableMesh(track(new THREE.BoxGeometry(5.6, 0.45, 26)), concreteMat, -26.25, BALC_Y - 0.225, -21);
  // Balcony front mossy parapet wall (low enough to shoot over, high enough for tactical cover)
  addShootableMesh(track(new THREE.BoxGeometry(0.38, 1.05, 26)), concreteMat, -23.65, BALC_Y + 0.525, -21);
  addShootableMesh(track(new THREE.BoxGeometry(0.5, 0.16, 25.8)), foliageSunMat, -23.65, BALC_Y + 1.08, -21);
  addColliderBox(-23.65, BALC_Y, BALC_Y + 1.15, -21, 0.45, 26);
  addFlatSurface(-29.0, -23.9, -34, -8, BALC_Y);

  // Wide concrete staircase leading from West Quay (y = 0.72) up to Odakyu Balcony (y = 4.2)
  addStairFlightZ(-29.0, -25.2, 2.0, -8.0, QUAY_Y, BALC_Y, 12, concreteMat);
  // Support columns under balcony
  for (const bz of [-32, -24, -16, -9]) {
    addShootableMesh(track(new THREE.BoxGeometry(0.6, BALC_Y - QUAY_Y, 0.6)), concreteMat, -24.0, (BALC_Y + QUAY_Y) / 2, bz);
    addColliderBox(-24.0, QUAY_Y, BALC_Y, bz, 0.65, 0.65);
  }

  // Hero Creeping Facade Tree rising from Odakyu Balcony
  const addHeroTree = (tx: number, ty: number, tz: number, scale = 1) => {
    const tree = new THREE.Group();
    tree.position.set(tx, ty, tz);
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24 * scale, 0.42 * scale, 6.2 * scale, 8)), barkMat);
    trunk.position.set(0, 3.1 * scale, 0);
    trunk.rotation.z = -0.14;
    trunk.castShadow = true;
    const b1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 3.4 * scale, 7)), barkMat);
    b1.position.set(1.1 * scale, 5.2 * scale, 0.4 * scale);
    b1.rotation.z = -0.78;
    const c1 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(2.1 * scale, 1)), foliageSunMat);
    c1.position.set(1.8 * scale, 6.6 * scale, 0.3 * scale);
    c1.scale.set(1.3, 0.82, 1.2);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.7 * scale, 1)), foliageDeepMat);
    c2.position.set(-0.7 * scale, 5.9 * scale, -0.8 * scale);
    c2.scale.set(1.25, 0.85, 1.15);
    c2.castShadow = true;
    const c3 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.4 * scale, 1)), foliageSunMat);
    c3.position.set(0.6 * scale, 7.6 * scale, -0.3 * scale);
    tree.add(trunk, b1, c1, c2, c3);
    group.add(tree);
    shootables.push(trunk, b1);
    addColliderBox(tx, ty, ty + 3.2 * scale, tz, 0.85 * scale, 0.85 * scale, undefined, 0.42 * scale);
  };
  addHeroTree(-24.8, BALC_Y, -13.5, 1.15);

  // LUMINE 2 Arched Dark-Iron Multipane Pavilion (x = -38..-23, z = -51..-34)
  addShootableMesh(track(new THREE.BoxGeometry(7.5, 16.5, 17)), concreteMat, -34.2, 8.25, -42.5);
  addColliderBox(-34.2, 0, 16.5, -42.5, 7.5, 17);
  // North & South brick/concrete arch piers flanking the tall broken arch window
  addShootableMesh(track(new THREE.BoxGeometry(7.5, 15.8, 3.2)), concreteMat, -26.8, 7.9, -35.6);
  addShootableMesh(track(new THREE.BoxGeometry(7.5, 15.8, 3.2)), concreteMat, -26.8, 7.9, -49.4);
  addColliderBox(-26.8, 0, 15.8, -35.6, 7.5, 3.2);
  addColliderBox(-26.8, 0, 15.8, -49.4, 7.5, 3.2);
  // Top lintel & LUMINE 2 Rooftop Signboard
  addShootableMesh(track(new THREE.BoxGeometry(7.5, 3.8, 17)), concreteMat, -26.8, 14.5, -42.5);
  const lumineSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.4, 2.4, 11.2)),
    track(new THREE.MeshStandardMaterial({ map: lumineSignTex, roughness: 0.55, metalness: 0.15 }))
  );
  lumineSign.position.set(-22.9, 15.6, -42.5);
  group.add(lumineSign);
  shootables.push(lumineSign);

  // Dark arched interior recess + iron multipane grid + broken glass shards
  const archBackdrop = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 12.2, 10.8)), darkWindowVoidMat);
  archBackdrop.position.set(-30.3, 6.8, -42.5);
  group.add(archBackdrop);
  const mullionVGeo = track(new THREE.BoxGeometry(0.22, 11.8, 0.18));
  for (let mz = -46.8; mz <= -38.2; mz += 2.15) {
    addShootableMesh(mullionVGeo, ironMat, -23.4, 6.7, mz);
  }
  const mullionHGeo = track(new THREE.BoxGeometry(0.22, 0.18, 10.6));
  for (let my = 2.4; my <= 11.8; my += 2.2) {
    addShootableMesh(mullionHGeo, ironMat, -23.4, my, -42.5);
  }
  // Intact & shattered glass panes inside arch
  for (const [gy, gz, gw, gh] of [
    [9.8, -45.7, 2.0, 2.0],
    [9.8, -41.4, 2.0, 2.0],
    [7.6, -43.5, 2.0, 2.0],
    [5.4, -45.7, 2.0, 2.0],
    [7.6, -39.3, 1.9, 1.4],
  ] as const) {
    const pane = new THREE.Mesh(track(new THREE.PlaneGeometry(gw, gh)), glassMat);
    pane.position.set(-23.4, gy, gz);
    pane.rotation.y = Math.PI / 2;
    group.add(pane);
  }
  addHeroTree(-24.2, QUAY_Y, -35.8, 0.92);

  // =========================================================================
  // 8. NORTH JR SHINJUKU STATION CONCOURSE (Enterable, z = -72..-51)
  // =========================================================================
  // Concourse floor (y = 0.72, x = -23..+22, z = -70..-52)
  addShootableMesh(track(new THREE.BoxGeometry(46, QUAY_Y, 18)), concreteMat, -0.5, QUAY_Y / 2, -61);
  addShootableMesh(track(new THREE.BoxGeometry(44, 0.05, 16.5)), plazaMat, -0.5, QUAY_Y + 0.015, -61);
  addShootableMesh(track(new THREE.BoxGeometry(40, 0.025, 0.75)), tactileMat, -0.5, QUAY_Y + 0.04, -53.8, 0, Math.PI / 2);
  addFlatSurface(-23.5, 22.5, -70, -52, QUAY_Y);
  // Stairs down from JR Concourse into the canal
  addStairFlightZ(-16, -8, -52.0, -49.5, QUAY_Y, 0, 4, concreteMat);
  addStairFlightZ(4, 14, -52.0, -49.5, QUAY_Y, 0, 4, concreteMat);

  // Rear station concourse wall (z = -70) & upper facade beams + JR 新宿駅 sign
  addShootableMesh(track(new THREE.BoxGeometry(48, 13.5, 2.2)), concreteMat, -0.5, 6.75, -70.6);
  addColliderBox(-0.5, 0, 13.5, -70.6, 48, 2.2);
  // Roof canopy over concourse
  addShootableMesh(track(new THREE.BoxGeometry(47, 1.4, 18.5)), concreteMat, -0.5, 5.8, -61.2);
  // Upper station building massing & ribbed façade (y = 6.5..14.8)
  addShootableMesh(track(new THREE.BoxGeometry(44, 7.8, 14)), louverMat, -1.5, 10.4, -63.0);
  const jrSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(19.5, 4.2, 0.35)),
    track(new THREE.MeshStandardMaterial({ map: jrSignTex, roughness: 0.48, metalness: 0.1 }))
  );
  jrSign.position.set(-7.5, 12.2, -55.8);
  group.add(jrSign);
  shootables.push(jrSign);

  // Front concourse colonnade pillars (leaving wide passages for firefights & spawns)
  for (const px of [-21, -13, -5, 3, 11, 19]) {
    addShootableMesh(track(new THREE.BoxGeometry(1.15, 5.2, 1.15)), concreteMat, px, QUAY_Y + 2.6, -53.0);
    addColliderBox(px, QUAY_Y, QUAY_Y + 5.2, -53.0, 1.2, 1.2);
  }

  // Interior JR Ticket Gate (自動改札機) & Kiosk Cover Rows inside Concourse
  const gateFlapMat = track(new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.3 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.85 }));
  for (const gx of [-15.5, -13.8, -12.1, -6.5, -4.8, -3.1, 7.2, 8.9, 10.6]) {
    const gateBody = addShootableMesh(
      track(new THREE.BoxGeometry(0.32, 0.96, 1.95)),
      steelMat,
      gx,
      QUAY_Y + 0.48,
      -62.5
    );
    const flap = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.56, 0.14)), gateFlapMat);
    flap.position.set(gx + 0.25, QUAY_Y + 0.58, -62.5);
    group.add(flap);
    shootables.push(gateBody);
    addColliderBox(gx, QUAY_Y, QUAY_Y + 1.0, -62.5, 0.45, 2.0);
  }

  // Kiosk & mossy concourse planters (tactical chest-high cover)
  addShootableMesh(track(new THREE.BoxGeometry(4.2, 2.6, 3.2)), louverMat, -18.2, QUAY_Y + 1.3, -65.2);
  addColliderBox(-18.2, QUAY_Y, QUAY_Y + 2.6, -65.2, 4.2, 3.2);
  addShootableMesh(track(new THREE.BoxGeometry(3.8, 1.15, 1.8)), concreteMat, 14.5, QUAY_Y + 0.575, -60.5);
  addShootableMesh(track(new THREE.BoxGeometry(3.5, 0.25, 1.5)), foliageSunMat, 14.5, QUAY_Y + 1.2, -60.5);
  addColliderBox(14.5, QUAY_Y, QUAY_Y + 1.3, -60.5, 3.8, 1.8);

  // =========================================================================
  // 9. EAST COLLAPSED LUSH GRASSY OVERPASS, TAXI & WATERFALLS (y = 4.4)
  // =========================================================================
  const OVERPASS_Y = 4.4;
  // Walkable East Canal Promenade / Underpass floor (x = +17..+38, z = -52..+10, y = 0.72)
  addShootableMesh(track(new THREE.BoxGeometry(22, QUAY_Y, 64)), concreteMat, 27.5, QUAY_Y / 2, -21);
  addShootableMesh(track(new THREE.BoxGeometry(20, 0.06, 62)), plazaMat, 27.5, QUAY_Y + 0.015, -21);
  addFlatSurface(16.5, 38.5, -53, 11, QUAY_Y);

  // Main Elevated Overpass Deck (x = +13..+37, z = -49..+8, top y = 4.4, slab thickness 0.85)
  addShootableMesh(track(new THREE.BoxGeometry(24, 0.85, 57)), concreteMat, 25, OVERPASS_Y - 0.425, -20.5);
  // Thick sunlit grass & moss turf blanketing the overpass top
  addShootableMesh(track(new THREE.BoxGeometry(23.4, 0.1, 56.2)), grassMat, 25, OVERPASS_Y + 0.01, -20.5);
  addFlatSurface(13.2, 36.8, -49.0, 8.0, OVERPASS_Y);

  // Overpass concrete support piers along x = 15 & x = 35 (clear open underpass between x = 17..33!)
  for (const pz of [-42, -29, -16, -3]) {
    addShootableMesh(track(new THREE.BoxGeometry(1.1, OVERPASS_Y - QUAY_Y - 0.8, 1.1)), concreteMat, 15.2, 2.15, pz);
    addColliderBox(15.2, QUAY_Y, OVERPASS_Y, pz, 1.15, 1.15);
    addShootableMesh(track(new THREE.BoxGeometry(1.2, OVERPASS_Y - QUAY_Y - 0.8, 1.2)), concreteMat, 35.4, 2.15, pz);
    addColliderBox(35.4, QUAY_Y, OVERPASS_Y, pz, 1.25, 1.25);
  }
  // East retaining wall bordering arena
  addShootableMesh(track(new THREE.BoxGeometry(2.2, 8.5, 92)), concreteMat, 38.4, 4.25, -28);
  addColliderBox(38.4, 0, 8.5, -28, 2.2, 92);

  // South Ramp (x = +21..+27, z = +8..+16) & North-East Ramp (x = +30..+36, z = -58..-49)
  const buildSolidRampZ = (minX: number, maxX: number, zLow: number, zHigh: number, yLow: number, yHigh: number) => {
    const steps = 10;
    const width = maxX - minX;
    const cx = (minX + maxX) / 2;
    const stepLen = Math.abs(zHigh - zLow) / steps;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const topY = THREE.MathUtils.lerp(yLow, yHigh, t);
      const sz = THREE.MathUtils.lerp(zLow, zHigh, t);
      addShootableMesh(
        track(new THREE.BoxGeometry(width, topY, stepLen + 0.25)),
        grassMat,
        cx,
        topY / 2,
        sz
      );
    }
    addRampSurfaceZ(minX, maxX, Math.min(zLow, zHigh), Math.max(zLow, zHigh), zLow < zHigh ? yLow : yHigh, zLow < zHigh ? yHigh : yLow);
  };
  buildSolidRampZ(21, 28, 16.0, 8.0, QUAY_Y, OVERPASS_Y);
  buildSolidRampZ(29, 36, -58.5, -49.0, QUAY_Y, OVERPASS_Y);

  // White Zebra Crosswalk across East Grassy Overpass (x = +15..+33, z = -23..-17)
  const stripeGeo = track(new THREE.BoxGeometry(15.5, 0.03, 0.85));
  for (let sz = -22.2; sz <= -17.2; sz += 1.6) {
    addShootableMesh(stripeGeo, zebraMat, 24.0, OVERPASS_Y + 0.065, sz, 0, -0.08, 0, false, true);
  }

  // Collapsed West Overpass Slab Debris & Jagged Rebar Rods
  const rebarGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 6));
  for (let rz = -44; rz <= 3; rz += 2.6) {
    const rb = new THREE.Mesh(rebarGeo, rustMat);
    rb.position.set(12.6, OVERPASS_Y - 0.35 + Math.sin(rz) * 0.14, rz);
    rb.rotation.z = Math.PI / 2 + Math.sin(rz * 1.7) * 0.18;
    rb.rotation.y = Math.cos(rz) * 0.25;
    group.add(rb);
  }
  // Collapsed broken highway chunk lying diagonally from overpass edge into water
  const fallenSlab = addShootableMesh(
    track(new THREE.BoxGeometry(4.6, 0.55, 8.2)),
    concreteMat,
    13.2,
    2.2,
    -6.5,
    0.1,
    0.18,
    0.58
  );
  fallenSlab.castShadow = true;
  addColliderBox(13.2, 0, 3.3, -6.5, 3.2, 6.8, 0.18);

  // =========================================================================
  // 10. ABANDONED MOSSY YELLOW TOKYO TAXI (on Overpass Deck)
  // =========================================================================
  const buildMossyTaxi = (tx: number, ty: number, tz: number, yaw: number) => {
    const taxi = new THREE.Group();
    taxi.position.set(tx, ty + 0.05, tz);
    taxi.rotation.y = yaw;

    // Lower chassis & fenders
    const lowerBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.88, 0.68, 4.35)), taxiYellowMat);
    lowerBody.position.set(0, 0.54, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;

    // Cabin greenhouse + tinted broken glass
    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.66, 0.56, 2.25)), taxiYellowMat);
    cabin.position.set(0, 1.14, -0.1);
    cabin.castShadow = true;
    const windshield = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.44, 2.32)), darkWindowVoidMat);
    windshield.position.set(0, 1.12, -0.1);

    // Classic Tokyo Taxi lantern on roof
    const lantern = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.2, 0.24)), taxiSignMat);
    lantern.position.set(0, 1.5, -0.05);

    // 4 wheels
    const wheelGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14));
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.88, 1.35],
      [0.88, 1.35],
      [-0.88, -1.35],
      [0.88, -1.35],
    ] as const) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(wx, 0.32, wz);
      wheel.castShadow = true;
      taxi.add(wheel);
    }

    // Overgrown green moss carpets on hood, trunk, and roof
    const hoodMoss = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.08, 1.15)), foliageSunMat);
    hoodMoss.position.set(0.08, 0.9, 1.42);
    const roofMoss = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.08, 1.5)), grassMat);
    roofMoss.position.set(-0.06, 1.44, -0.2);

    taxi.add(lowerBody, cabin, windshield, lantern, hoodMoss, roofMoss);
    group.add(taxi);
    shootables.push(lowerBody, cabin, windshield, hoodMoss, roofMoss);
    addColliderBox(tx, ty, ty + 1.65, tz, 1.95, 4.4, yaw);
  };
  // Positioned right on grassy overpass near crosswalk, well clear of spawn (24, 4.4, -26)
  buildMossyTaxi(20.1, OVERPASS_Y, -30.5, -0.45);

  // =========================================================================
  // 11. PROTRUDING DRAIN PIPES, ANIMATED WATERFALLS & FOAM SPLASHES
  // =========================================================================
  const waterfalls: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; baseScale: number; phase: number }> = [];
  const pipeGeo = track(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 14));
  pipeGeo.rotateZ(Math.PI / 2);

  for (const [px, py, pz, wPhase] of [
    [12.4, 3.62, -37.2, 0.0],
    [12.4, 3.62, -34.2, 1.1],
    [12.2, 3.68, -24.8, 2.3],
  ] as const) {
    // Rusted culvert pipe sticking out into canal
    const pipe = addShootableMesh(pipeGeo, rustMat, px + 0.8, py, pz);
    addColliderBox(px + 0.8, py - 0.45, py + 0.45, pz, 3.2, 0.9);

    // Waterfall sheet dropping from pipe mouth (x = px - 0.8) down to water surface
    const fallH = py - WATER_Y + 0.15;
    const fallMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.95, fallH)), waterfallMat);
    fallMesh.position.set(px - 0.78, WATER_Y + fallH / 2 - 0.05, pz);
    fallMesh.rotation.y = Math.PI / 4;
    group.add(fallMesh);

    const fallCross = new THREE.Mesh(track(new THREE.PlaneGeometry(0.95, fallH)), waterfallMat);
    fallCross.position.copy(fallMesh.position);
    fallCross.rotation.y = -Math.PI / 4;
    group.add(fallCross);

    // Churning white foam splash pool at water surface
    const splashRing = new THREE.Mesh(track(new THREE.RingGeometry(0.4, 1.55, 24)), foamMat);
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(px - 0.78, WATER_Y + 0.02, pz);
    group.add(splashRing);

    waterfalls.push({ mesh: fallMesh, ring: splashRing, baseScale: 1, phase: wPhase });
  }

  // =========================================================================
  // 12. INSTANCED SWAYING GRASS TUFTS, SHRUBS & HANGING VINES
  // =========================================================================
  const rngVeg = createSeededRng(7070);
  const dummy = new THREE.Object3D();

  // Grass tufts across central island moss edges, overpass top, and train roofs
  const grassBladeGeo = track(new THREE.ConeGeometry(0.11, 0.56, 4));
  const grassPositions: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 240; i++) {
    // East Grassy Overpass
    const gx = 13.6 + rngVeg() * 22.5;
    const gz = -48.2 + rngVeg() * 55.2;
    if (Math.abs(gx - 20.1) < 2.2 && Math.abs(gz - -30.5) < 3.0) continue;
    grassPositions.push([gx, OVERPASS_Y + 0.24, gz, 0.75 + rngVeg() * 0.8]);
  }
  for (let i = 0; i < 110; i++) {
    // Central island grass borders
    const side = rngVeg() > 0.5;
    const gx = side ? -10.7 + rngVeg() * 3.1 : 3.6 + rngVeg() * 3.1;
    const gz = -33.5 + rngVeg() * 23.0;
    grassPositions.push([gx, QUAY_Y + 0.22, gz, 0.7 + rngVeg() * 0.65]);
  }
  for (let i = 0; i < 50; i++) {
    // Train roofs
    const onFirst = i < 28;
    const gx = onFirst ? -4.2 + (rngVeg() - 0.5) * 2.4 : 10.0 + (rngVeg() - 0.5) * 2.4;
    const gz = onFirst ? -41.5 + (rngVeg() - 0.5) * 11.2 : -18.5 + (rngVeg() - 0.5) * 10.0;
    grassPositions.push([gx, 3.05, gz, 0.65 + rngVeg() * 0.5]);
  }

  const grassInst = new THREE.InstancedMesh(grassBladeGeo, foliageSunMat, grassPositions.length);
  grassPositions.forEach(([x, y, z, s], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set((rngVeg() - 0.5) * 0.28, rngVeg() * Math.PI * 2, (rngVeg() - 0.5) * 0.28);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(idx, dummy.matrix);
  });
  grassInst.instanceMatrix.needsUpdate = true;
  grassInst.computeBoundingSphere();
  group.add(grassInst);

  // Leafy shrubs & hanging vines along station cornices, LUMINE arch, and overpass edge
  const shrubGeo = track(new THREE.DodecahedronGeometry(0.68, 0));
  const shrubPositions: Array<[number, number, number, number]> = [
    [-23.5, 13.4, -36.8, 1.3],
    [-23.5, 13.6, -47.2, 1.4],
    [-23.6, 5.2, -19.5, 1.15],
    [-23.6, 5.2, -29.5, 1.05],
    [-16.5, 6.2, -52.5, 1.5],
    [-8.0, 6.2, -52.5, 1.4],
    [3.0, 6.2, -52.5, 1.55],
    [12.5, 6.2, -52.5, 1.45],
    [13.4, OVERPASS_Y + 0.25, -10.5, 1.15],
    [13.4, OVERPASS_Y + 0.25, -26.0, 1.2],
    [13.4, OVERPASS_Y + 0.25, -39.5, 1.25],
    [35.2, QUAY_Y + 0.55, -22.0, 1.1],
    [-10.2, QUAY_Y + 0.45, -11.5, 0.9],
    [5.8, QUAY_Y + 0.45, -11.8, 0.95],
  ];
  const shrubInst = new THREE.InstancedMesh(shrubGeo, foliageDeepMat, shrubPositions.length);
  shrubPositions.forEach(([x, y, z, s], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rngVeg() * 0.5, rngVeg() * Math.PI * 2, rngVeg() * 0.5);
    dummy.scale.set(s * 1.2, s * 0.78, s);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(idx, dummy.matrix);
  });
  shrubInst.instanceMatrix.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  group.add(shrubInst);

  // Hanging vine curtains draping down from overpass, balcony, and station eaves
  const vineGeo = track(new THREE.PlaneGeometry(0.48, 2.2));
  const vinePositions: Array<[number, number, number, number]> = [];
  for (let vz = -46; vz <= 6; vz += 3.2) {
    vinePositions.push([12.9, OVERPASS_Y - 1.15, vz, Math.PI / 2]);
  }
  for (let vz = -32; vz <= -10; vz += 3.6) {
    vinePositions.push([-23.4, BALC_Y - 0.85, vz, Math.PI / 2]);
  }
  for (let vx = -19; vx <= 17; vx += 4.2) {
    vinePositions.push([vx, 5.1, -51.8, 0]);
  }
  const vineInst = new THREE.InstancedMesh(vineGeo, vineMat, vinePositions.length);
  vinePositions.forEach(([x, y, z, ry], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1 + rngVeg() * 0.4, 0.75 + rngVeg() * 0.7, 1);
    dummy.updateMatrix();
    vineInst.setMatrixAt(idx, dummy.matrix);
  });
  vineInst.instanceMatrix.needsUpdate = true;
  vineInst.computeBoundingSphere();
  group.add(vineInst);

  // =========================================================================
  // 13. SOLO-ONLY SHOOTING TARGETS
  // =========================================================================
  const targetsGroup = new THREE.Group();
  group.add(targetsGroup);
  const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.85, metalness: 0.02 }));
  const steelTargetMat = track(new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.35, metalness: 0.85 }));
  const bullseyeTex = track(makeBullseyeTexture(maxAnisotropy));
  const bullseyeMat = track(new THREE.MeshStandardMaterial({ map: bullseyeTex, roughness: 0.78, metalness: 0.02 }));

  const legGeo = track(new THREE.BoxGeometry(0.08, 1.85, 0.08));
  const footGeo = track(new THREE.BoxGeometry(1.15, 0.06, 0.55));
  const boardGeo = track(new THREE.BoxGeometry(0.95, 0.95, 0.04));

  for (const [tx, ty, tz] of [
    [-2.5, QUAY_Y, -14.5],
    [1.8, QUAY_Y, -21.0],
    [-4.2, QUAY_Y, -29.5],
    [18.5, OVERPASS_Y, -14.0],
    [25.5, OVERPASS_Y, -32.0],
    [-8.0, QUAY_Y, -57.5],
    [9.0, QUAY_Y, -57.5],
  ] as Array<[number, number, number]>) {
    const stand = new THREE.Group();
    stand.position.set(tx, ty, tz);
    const leftLeg = new THREE.Mesh(legGeo, woodMat);
    leftLeg.position.set(-0.48, 0.925, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(legGeo, woodMat);
    rightLeg.position.set(0.48, 0.925, 0);
    rightLeg.castShadow = true;
    const foot = new THREE.Mesh(footGeo, woodMat);
    foot.position.set(0, 0.03, 0);
    const board = new THREE.Mesh(boardGeo, bullseyeMat);
    board.position.set(0, 1.48, 0);
    board.castShadow = true;
    stand.add(leftLeg, rightLeg, foot, board);
    targetsGroup.add(stand);

    shootables.push(board, leftLeg, rightLeg);
    targetMeta.set(board, { mesh: board, kind: 'bullseye', distanceM: Math.abs(tz), baseRotX: 0, hitTilt: 0 });
  }

  const targetPostGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 1.35, 12));
  const basePlateGeo = track(new THREE.BoxGeometry(0.45, 0.05, 0.45));
  const discGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24));
  discGeo.rotateX(Math.PI / 2);

  for (const [px, py, pz] of [
    [4.2, 0, -4.5],
    [-7.5, 0, -8.0],
    [0.0, QUAY_Y, -17.5],
    [-25.5, BALC_Y, -22.0],
    [22.0, OVERPASS_Y, -22.5],
    [-3.5, train1Top, -39.5],
  ] as Array<[number, number, number]>) {
    const postGroup = new THREE.Group();
    postGroup.position.set(px, py, pz);
    const post = new THREE.Mesh(targetPostGeo, steelTargetMat);
    post.position.set(0, 0.675, 0);
    const base = new THREE.Mesh(basePlateGeo, steelTargetMat);
    base.position.set(0, 0.025, 0);
    const pivot = new THREE.Group();
    pivot.position.set(0, 1.35, 0);
    const plate = new THREE.Mesh(discGeo, steelTargetMat);
    plate.position.set(0, 0.22, 0);
    plate.castShadow = true;
    pivot.add(plate);
    postGroup.add(post, base, pivot);
    targetsGroup.add(postGroup);

    shootables.push(plate);
    const meta: ShootableTarget = {
      mesh: pivot,
      kind: 'plate',
      distanceM: Math.abs(pz),
      baseRotX: 0,
      hitTilt: 0,
    };
    targetMeta.set(plate, meta);
    animatedPlates.push(meta);
  }

  let elapsed = 0;

  return {
    group,
    shootables,
    colliders,
    surfaces,
    bounds,
    targetMeta,
    setTargetsVisible: (visible: boolean) => {
      targetsGroup.visible = visible;
      targetsGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.visible = visible;
        }
      });
    },
    update: (dt: number) => {
      elapsed += dt;

      // Animate shimmering water & waterfall stream
      waterCausticTex.offset.x = (elapsed * 0.025) % 1;
      waterCausticTex.offset.y = (elapsed * 0.04) % 1;
      waterfallTex.offset.y = -(elapsed * 1.85) % 1;

      const signPulse = 1 + Math.sin(elapsed * 2.4) * 0.14;
      signRipple.scale.set(signPulse, signPulse, 1);

      for (const wf of waterfalls) {
        const pulse = 0.88 + Math.sin(elapsed * 5.2 + wf.phase) * 0.16;
        wf.ring.scale.set(pulse, pulse, 1);
      }

      // Swim dark fish gracefully beneath the canal surface
      for (const f of fishes) {
        const angle = elapsed * f.speed + f.phase;
        const nextAngle = angle + 0.04;
        const x = f.cx + Math.cos(angle) * f.rx;
        const z = f.cz + Math.sin(angle) * f.rz;
        const nx = f.cx + Math.cos(nextAngle) * f.rx;
        const nz = f.cz + Math.sin(nextAngle) * f.rz;
        f.pivot.position.x = x;
        f.pivot.position.z = z;
        f.pivot.rotation.y = Math.atan2(nx - x, nz - z);
        f.tail.rotation.y = Math.sin(elapsed * 7.5 + f.phase) * 0.36;
      }

      // Reactive target recovery
      for (const p of animatedPlates) {
        if (Math.abs(p.hitTilt) > 0.001) {
          p.hitTilt = THREE.MathUtils.damp(p.hitTilt, 0, 9, dt);
          p.mesh.rotation.x = p.baseRotX + p.hitTilt;
        }
      }
    },
    registerHit: (obj: THREE.Object3D) => {
      const meta = targetMeta.get(obj) ?? null;
      if (meta && meta.kind === 'plate') {
        meta.hitTilt = -0.58;
      }
      return meta;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
