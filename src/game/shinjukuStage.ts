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

  for (let i = 0; i < 55; i++) {
    const gx = Math.floor(rng() * 8) * 64;
    const gy = rng() * 512;
    ctx.fillStyle = `rgba(88, 134, 46, ${0.22 + rng() * 0.25})`;
    ctx.fillRect(gx - 3, gy, 6, 18 + rng() * 34);
  }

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
  tex.repeat.set(5, 7);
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

  for (let x = 18; x < 246; x += 36) {
    ctx.fillStyle = '#e8c945';
    ctx.fillRect(x, 12, 16, 232);
    ctx.fillStyle = '#9a7d12';
    ctx.fillRect(x + 14, 12, 3, 232);
  }

  ctx.strokeStyle = 'rgba(70, 56, 12, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 253, 253);

  const rng = createSeededRng(2024);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(65, 82, 28, 0.14)' : 'rgba(255,255,240,0.08)';
    ctx.fillRect(rng() * 256, rng() * 256, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 18);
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
  tex.repeat.set(9, 13);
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

  ctx.fillStyle = 'rgba(12, 36, 48, 0.65)';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(108, y, 296, 10);
  }
  ctx.fillStyle = 'rgba(28, 72, 86, 0.85)';
  ctx.fillRect(148, 0, 12, 512);
  ctx.fillRect(352, 0, 12, 512);

  for (let i = 0; i < 32; i++) {
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 512, 12 + rng() * 28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(42, 108, 72, 0.16)';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 16);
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
  tex.repeat.set(13, 16);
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
    ctx.fillStyle = 'rgba(48, 52, 50, 0.42)';
    for (let y = 0; y < 512; y += 16) {
      ctx.fillRect(0, y, 512, 4);
    }
    ctx.fillStyle = 'rgba(38, 42, 40, 0.35)';
    for (let x = 0; x < 512; x += 64) {
      ctx.fillRect(x, 0, 4, 512);
    }
  } else {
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
  kind: 'odakyu' | 'lumine' | 'jr' | 'map' | 'roadsign' | 'vending',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = kind === 'roadsign' || kind === 'vending' ? 256 : 1024;
  canvas.height = kind === 'roadsign' || kind === 'vending' ? 512 : 256;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'odakyu') {
    ctx.fillStyle = '#d8d7cf';
    ctx.fillRect(0, 0, 1024, 256);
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
  } else if (kind === 'vending') {
    ctx.fillStyle = '#d9dedc';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(22, 24, 212, 250);
    // Drink rows
    const rowColors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'];
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(30, 36 + r * 78, 196, 58);
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = rowColors[(r + c) % rowColors.length];
        ctx.fillRect(36 + c * 31, 44 + r * 78, 22, 40);
      }
    }
    ctx.fillStyle = '#111827';
    ctx.fillRect(30, 385, 196, 62);
    // Moss & grime
    ctx.fillStyle = 'rgba(72, 118, 44, 0.34)';
    ctx.fillRect(0, 445, 256, 67);
    ctx.fillRect(160, 0, 96, 48);
  } else {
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

  ctx.fillStyle = '#bcc4c2';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#6ea832';
  ctx.fillRect(0, 142, 512, 34);
  ctx.fillStyle = '#3b6d24';
  ctx.fillRect(0, 24, 512, 16);

  for (let x = 22; x < 480; x += 116) {
    ctx.fillStyle = '#19262c';
    ctx.fillRect(x, 54, 44, 76);
    ctx.fillRect(x + 54, 54, 44, 76);
    ctx.strokeStyle = '#606d6e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 54, 44, 76);
    ctx.strokeRect(x + 54, 54, 44, 76);
  }

  for (let i = 0; i < 42; i++) {
    ctx.fillStyle =
      rng() > 0.4 ? `rgba(74, 128, 36, ${0.35 + rng() * 0.45})` : 'rgba(92, 58, 34, 0.35)';
    ctx.fillRect(
      rng() * 500,
      rng() > 0.5 ? rng() * 55 : 178 + rng() * 75,
      16 + rng() * 38,
      22 + rng() * 45
    );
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

  // Expanded Shinjuku Ruins arena: 114m x 128m
  const bounds: StageBounds = {
    minX: -57,
    maxX: 57,
    minZ: -96,
    maxZ: 32,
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
  const vendingTex = track(makeStationSignTexture('vending', maxAnisotropy));
  const trainSideTex = track(makeTrainSideTexture(maxAnisotropy));
  const cloudTex = track(makeSkyCloudTexture(maxAnisotropy));

  const plazaMat = track(
    new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.88, metalness: 0.04 })
  );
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
  const ironMat = track(
    new THREE.MeshStandardMaterial({ color: 0x252c2b, roughness: 0.5, metalness: 0.75 })
  );
  const rustMat = track(
    new THREE.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.78, metalness: 0.55 })
  );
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
  const barkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x4b3b2d, roughness: 0.94, metalness: 0.02 })
  );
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
  const busGreenMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b7247, roughness: 0.62, metalness: 0.25 })
  );
  const busWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd7ded4, roughness: 0.58, metalness: 0.18 })
  );
  const vanWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcfd4d2, roughness: 0.54, metalness: 0.24 })
  );
  const containerBlueMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2c4e66, roughness: 0.65, metalness: 0.42 })
  );
  const containerRustMat = track(
    new THREE.MeshStandardMaterial({ color: 0x75402b, roughness: 0.72, metalness: 0.38 })
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.9, metalness: 0.08 })
  );
  const trainSideMat = track(
    new THREE.MeshStandardMaterial({ map: trainSideTex, roughness: 0.58, metalness: 0.42 })
  );
  const trainRoofMat = track(
    new THREE.MeshStandardMaterial({ color: 0x76807c, roughness: 0.78, metalness: 0.25 })
  );
  const skyTowerMat = track(
    new THREE.MeshStandardMaterial({ map: skyscraperTex, roughness: 0.68, metalness: 0.25 })
  );
  const benchStoneMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc2c5bd, roughness: 0.82, metalness: 0.04 })
  );
  const vendingFaceMat = track(
    new THREE.MeshStandardMaterial({ map: vendingTex, roughness: 0.5, metalness: 0.22 })
  );
  const fishMat = track(
    new THREE.MeshStandardMaterial({ color: 0x132732, roughness: 0.42, metalness: 0.18 })
  );
  const safetyOrangeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55, metalness: 0.12 })
  );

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

  // --- Shared Composite Cover Obstacle Helpers (3-6 Part Tactical Props) ---
  const jerseyGeo = track(new THREE.BoxGeometry(2.6, 0.95, 0.62));
  const jerseyBaseGeo = track(new THREE.BoxGeometry(2.65, 0.28, 0.86));
  const addJerseyBarrier = (bx: number, by: number, bz: number, yaw = 0) => {
    const g = new THREE.Group();
    g.position.set(bx, by, bz);
    g.rotation.y = yaw;
    const base = new THREE.Mesh(jerseyBaseGeo, darkConcreteMat);
    base.position.y = 0.14;
    base.castShadow = true;
    base.receiveShadow = true;
    const upper = new THREE.Mesh(jerseyGeo, concreteMat);
    upper.position.y = 0.56;
    upper.castShadow = true;
    upper.receiveShadow = true;
    const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.1, 0.65)), yellowPaintMat);
    stripe.position.y = 0.92;
    g.add(base, upper, stripe);
    group.add(g);
    shootables.push(base, upper);
    addColliderBox(bx, by, by + 1.05, bz, 2.68, 0.88, yaw);
    addFlatSurface(bx - 1.34, bx + 1.34, bz - 0.44, bz + 0.44, by + 1.05, yaw);
  };

  const vendingBodyGeo = track(new THREE.BoxGeometry(1.18, 1.92, 0.82));
  const vendingFrontGeo = track(new THREE.BoxGeometry(1.12, 1.82, 0.06));
  const addVendingPair = (vx: number, vy: number, vz: number, yaw = 0) => {
    const pair = new THREE.Group();
    pair.position.set(vx, vy, vz);
    pair.rotation.y = yaw;
    for (const dx of [-0.66, 0.66]) {
      const unit = new THREE.Group();
      unit.position.set(dx, 0, 0);
      const body = new THREE.Mesh(vendingBodyGeo, busWhiteMat);
      body.position.y = 0.96;
      body.castShadow = true;
      body.receiveShadow = true;
      const front = new THREE.Mesh(vendingFrontGeo, vendingFaceMat);
      front.position.set(0, 0.95, 0.42);
      const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 0.1, 0.92)), ironMat);
      canopy.position.set(0, 1.94, 0.04);
      const mossCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.08, 0.72)), grassMat);
      mossCap.position.set(0.05, 2.02, 0);
      unit.add(body, front, canopy, mossCap);
      pair.add(unit);
      shootables.push(body, front, canopy, mossCap);
    }
    group.add(pair);
    addColliderBox(vx, vy, vy + 2.05, vz, 2.55, 0.92, yaw);
    addFlatSurface(vx - 1.28, vx + 1.28, vz - 0.46, vz + 0.46, vy + 2.05, yaw);
  };

  const addPlanterBox = (px: number, py: number, pz: number, w: number, d: number, yaw = 0) => {
    const g = new THREE.Group();
    g.position.set(px, py, pz);
    g.rotation.y = yaw;
    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.95, d)), concreteMat);
    wall.position.y = 0.475;
    wall.castShadow = true;
    wall.receiveShadow = true;
    const soil = new THREE.Mesh(track(new THREE.BoxGeometry(w - 0.25, 0.14, d - 0.25)), grassMat);
    soil.position.y = 0.96;
    const bush1 = new THREE.Mesh(
      track(new THREE.DodecahedronGeometry(Math.min(w, d) * 0.44, 0)),
      foliageSunMat
    );
    bush1.position.set(-w * 0.2, 1.25, 0);
    bush1.castShadow = true;
    const bush2 = new THREE.Mesh(
      track(new THREE.DodecahedronGeometry(Math.min(w, d) * 0.38, 0)),
      foliageDeepMat
    );
    bush2.position.set(w * 0.22, 1.18, 0.06);
    bush2.castShadow = true;
    g.add(wall, soil, bush1, bush2);
    group.add(g);
    shootables.push(wall, soil);
    addColliderBox(px, py, py + 1.05, pz, w, d, yaw);
    addFlatSurface(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, py + 1.05, yaw);
  };

  const addRubblePile = (rx: number, ry: number, rz: number, scale = 1) => {
    const pile = new THREE.Group();
    pile.position.set(rx, ry, rz);
    const rng = createSeededRng(Math.floor(Math.abs(rx * 31 + rz * 17)) + 101);
    const geo = track(new THREE.DodecahedronGeometry(0.55 * scale, 0));
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(geo, i % 2 === 0 ? concreteMat : darkConcreteMat);
      m.position.set((rng() - 0.5) * 1.4 * scale, 0.26 * scale + (i === 5 ? 0.32 * scale : 0), (rng() - 0.5) * 1.2 * scale);
      m.scale.set(0.75 + rng() * 0.7, 0.65 + rng() * 0.4, 0.75 + rng() * 0.7);
      m.rotation.set(rng() * 2, rng() * 2, rng() * 2);
      m.castShadow = true;
      m.receiveShadow = true;
      pile.add(m);
      shootables.push(m);
    }
    group.add(pile);
    addColliderBox(rx, ry, ry + 1.05 * scale, rz, 2.6 * scale, 2.2 * scale);
    addFlatSurface(rx - 1.3 * scale, rx + 1.3 * scale, rz - 1.1 * scale, rz + 1.1 * scale, ry + 1.05 * scale);
  };

  const addContainerObstacle = (
    cx: number,
    cy: number,
    cz: number,
    yaw: number,
    mat: THREE.Material
  ) => {
    const cont = new THREE.Group();
    cont.position.set(cx, cy, cz);
    cont.rotation.y = yaw;
    const shell = new THREE.Mesh(track(new THREE.BoxGeometry(2.45, 2.6, 5.8)), mat);
    shell.position.y = 1.3;
    shell.castShadow = true;
    shell.receiveShadow = true;
    const frameTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.52, 0.14, 5.88)), ironMat);
    frameTop.position.y = 2.58;
    const mossRoof = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.1, 4.9)), grassMat);
    mossRoof.position.set(0.05, 2.66, -0.1);
    cont.add(shell, frameTop, mossRoof);
    group.add(cont);
    shootables.push(shell, frameTop, mossRoof);
    addColliderBox(cx, cy, cy + 2.58, cz, 2.52, 5.9, yaw);
    addFlatSurface(cx - 1.25, cx + 1.25, cz - 2.95, cz + 2.95, cy + 2.66, yaw);
  };

  const addHeroTree = (tx: number, ty: number, tz: number, scale = 1) => {
    const tree = new THREE.Group();
    tree.position.set(tx, ty, tz);
    const trunk = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24 * scale, 0.42 * scale, 6.2 * scale, 8)),
      barkMat
    );
    trunk.position.set(0, 3.1 * scale, 0);
    trunk.rotation.z = -0.14;
    trunk.castShadow = true;
    const b1 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 3.4 * scale, 7)),
      barkMat
    );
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
    const stepRise = Math.abs(endY - startY) / steps;
    const clearance = stepRise * (0.45 / Math.max(0.25, stepDepth)) + 0.08;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const topY = THREE.MathUtils.lerp(startY, endY, (i + 1) / steps);
      const h = Math.max(0.08, topY - minY);
      const sz = startZ + totalZ * t;
      addShootableMesh(
        track(new THREE.BoxGeometry(width, h, stepDepth + 0.04)),
        mat,
        cx,
        minY + h / 2,
        sz
      );
      const stepLowY = Math.min(THREE.MathUtils.lerp(startY, endY, i / steps), topY);
      const underMaxY = stepLowY - clearance;
      if (underMaxY > minY + 0.25) {
        addColliderBox(cx, minY, underMaxY, sz, width, stepDepth);
      }
    }
    addRampSurfaceZ(
      minX,
      maxX,
      Math.min(startZ, endZ),
      Math.max(startZ, endZ),
      startZ < endZ ? startY : endY,
      startZ < endZ ? endY : startY
    );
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
    const stepRise = Math.abs(endY - startY) / steps;
    const clearance = stepRise * (0.45 / Math.max(0.25, stepW)) + 0.08;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const topY = THREE.MathUtils.lerp(startY, endY, (i + 1) / steps);
      const h = Math.max(0.08, topY - minY);
      const sx = startX + totalX * t;
      addShootableMesh(
        track(new THREE.BoxGeometry(stepW + 0.04, h, depth)),
        mat,
        sx,
        minY + h / 2,
        cz
      );
      const stepLowY = Math.min(THREE.MathUtils.lerp(startY, endY, i / steps), topY);
      const underMaxY = stepLowY - clearance;
      if (underMaxY > minY + 0.25) {
        addColliderBox(sx, minY, underMaxY, cz, stepW, depth);
      }
    }
    addRampSurfaceX(
      Math.min(startX, endX),
      Math.max(startX, endX),
      minZ,
      maxZ,
      startX < endX ? startY : endY,
      startX < endX ? endY : startY
    );
  };

  // =========================================================================
  // 1. EXPANDED FLOODED CANAL BED (y = 0.0) & TURQUOISE WATER (y = 0.36)
  // =========================================================================
  const canalBedGeo = track(new THREE.PlaneGeometry(132, 148));
  const canalBed = new THREE.Mesh(canalBedGeo, canalBedMat);
  canalBed.rotation.x = -Math.PI / 2;
  canalBed.position.set(0, 0, -32);
  canalBed.receiveShadow = true;
  group.add(canalBed);
  shootables.push(canalBed);

  const railBarGeo = track(new THREE.BoxGeometry(0.14, 0.08, 114));
  for (const rx of [-17.5, -15.9, -6.8, -5.2, 8.2, 9.8]) {
    const rail = new THREE.Mesh(railBarGeo, rustMat);
    rail.position.set(rx, 0.04, -30);
    rail.receiveShadow = true;
    group.add(rail);
  }

  const WATER_Y = 0.36;
  const waterGeo = track(new THREE.PlaneGeometry(130, 144));
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, WATER_Y, -32);
  group.add(waterMesh);

  // =========================================================================
  // 2. SKY CLOUDS & DISTANT OVERGROWN SHINJUKU SKYSCRAPERS
  // =========================================================================
  const cloudGeo = track(new THREE.PlaneGeometry(44, 22));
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
    [-64, 48, -154, 1.35],
    [14, 52, -162, 1.6],
    [82, 44, -148, 1.4],
    [98, 38, -94, 1.2],
    [-96, 40, -118, 1.2],
  ] as const) {
    const cloud = new THREE.Mesh(cloudGeo, cloudMat);
    cloud.position.set(cx, cy, cz);
    cloud.scale.setScalar(sc);
    cloud.lookAt(0, cy * 0.45, -20);
    group.add(cloud);
  }

  const skylineSpecs: Array<[number, number, number, number, number]> = [
    [-58, -124, 18, 38, 16],
    [-26, -130, 20, 44, 16],
    [4, -136, 26, 48, 18],
    [34, -128, 22, 38, 16],
    [64, -122, 18, 32, 16],
    [84, -92, 16, 30, 22],
    [-80, -86, 16, 34, 22],
    [82, 12, 16, 28, 22],
  ];
  for (const [bx, bz, bw, bh, bd] of skylineSpecs) {
    const tower = new THREE.Mesh(track(new THREE.BoxGeometry(bw, bh, bd)), skyTowerMat);
    tower.position.set(bx, bh / 2 - 1, bz);
    group.add(tower);
    const roofMoss = new THREE.Mesh(
      track(new THREE.BoxGeometry(bw + 0.6, 1.2, bd + 0.6)),
      foliageSunMat
    );
    roofMoss.position.set(bx, bh - 0.6, bz);
    group.add(roofMoss);
  }

  // =========================================================================
  // 3. CENTRAL MOSSY STATION ISLAND PLAZA (x: -14..+10, z: -38..-6, y = 0.72)
  // =========================================================================
  const QUAY_Y = 0.72;
  addShootableMesh(track(new THREE.BoxGeometry(24, QUAY_Y, 32)), darkConcreteMat, -2, QUAY_Y / 2, -22);
  addShootableMesh(track(new THREE.BoxGeometry(4.2, 0.08, 31.6)), grassMat, -11.8, QUAY_Y + 0.02, -22);
  addShootableMesh(track(new THREE.BoxGeometry(4.0, 0.08, 31.6)), grassMat, 7.9, QUAY_Y + 0.02, -22);
  addShootableMesh(track(new THREE.BoxGeometry(16.0, 0.08, 4.6)), grassMat, -2, QUAY_Y + 0.02, -8.3);
  addShootableMesh(track(new THREE.BoxGeometry(16.0, 0.08, 4.6)), grassMat, -2, QUAY_Y + 0.02, -35.7);
  addShootableMesh(track(new THREE.BoxGeometry(15.8, 0.06, 23.0)), plazaMat, -2, QUAY_Y + 0.015, -22);
  addShootableMesh(track(new THREE.BoxGeometry(0.68, 0.025, 22.0)), tactileMat, -7.8, QUAY_Y + 0.045, -22);
  addShootableMesh(track(new THREE.BoxGeometry(0.68, 0.025, 22.0)), tactileMat, 3.8, QUAY_Y + 0.045, -22);
  addShootableMesh(track(new THREE.BoxGeometry(0.28, 0.025, 30.8)), yellowPaintMat, 9.7, QUAY_Y + 0.04, -22);
  addFlatSurface(-14, 10, -38, -6, QUAY_Y);

  // Quay wall perimeter colliders (with stair/bridge openings carved out cleanly)
  const quayWallTop = QUAY_Y - 0.06;
  addColliderBox(-13.6, 0, quayWallTop, -32.25, 0.8, 11.5);
  addColliderBox(-13.6, 0, quayWallTop, -11.75, 0.8, 11.5);
  addColliderBox(9.6, 0, quayWallTop, -32.25, 0.8, 11.5);
  addColliderBox(9.6, 0, quayWallTop, -16.1, 0.8, 2.8);
  addColliderBox(9.6, 0, quayWallTop, -8.15, 0.8, 4.3);
  addColliderBox(-10.25, 0, quayWallTop, -6.4, 7.5, 0.8);
  addColliderBox(6.25, 0, quayWallTop, -6.4, 7.5, 0.8);
  addColliderBox(-9.6, 0, quayWallTop, -37.6, 8.8, 0.8);
  addColliderBox(-1.95, 0, quayWallTop, -37.6, 0.9, 0.8);
  addColliderBox(8.25, 0, quayWallTop, -37.6, 3.5, 0.8);

  addStairFlightZ(-6.5, 2.5, -6.0, -3.2, QUAY_Y, 0, 4, concreteMat);
  addStairFlightZ(-1.5, 6.5, -38.0, -40.8, QUAY_Y, 0, 4, concreteMat);
  addStairFlightX(-14.0, -17.0, -26.5, -17.5, QUAY_Y, 0, 4, concreteMat);
  addStairFlightX(10.0, 13.0, -26.5, -17.5, QUAY_Y, 0, 4, concreteMat);

  // Central Ticket Booth / Kiosk Cover Building on Central Island (-2.2, -22.5)
  const islandKiosk = new THREE.Group();
  islandKiosk.position.set(-2.2, QUAY_Y, -22.5);
  const kioskBase = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 2.55, 3.4)), louverMat);
  kioskBase.position.y = 1.275;
  kioskBase.castShadow = true;
  kioskBase.receiveShadow = true;
  const kioskRoof = new THREE.Mesh(track(new THREE.BoxGeometry(5.1, 0.28, 4.1)), darkConcreteMat);
  kioskRoof.position.y = 2.66;
  kioskRoof.castShadow = true;
  const kioskMoss = new THREE.Mesh(track(new THREE.BoxGeometry(4.6, 0.14, 3.6)), grassMat);
  kioskMoss.position.y = 2.86;
  const kioskCounter = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 1.0, 0.55)), concreteMat);
  kioskCounter.position.set(0, 0.5, 1.9);
  islandKiosk.add(kioskBase, kioskRoof, kioskMoss, kioskCounter);
  group.add(islandKiosk);
  shootables.push(kioskBase, kioskRoof, kioskMoss, kioskCounter);
  addColliderBox(-2.2, QUAY_Y, QUAY_Y + 2.55, -22.5, 4.45, 3.45);
  addColliderBox(-2.2, QUAY_Y, QUAY_Y + 1.0, -20.6, 3.25, 0.6);
  addFlatSurface(-3.82, -0.58, -20.9, -20.3, QUAY_Y + 1.0);
  addColliderBox(-2.2, QUAY_Y + 2.52, QUAY_Y + 2.84, -22.5, 5.1, 4.1);
  addFlatSurface(-4.75, 0.35, -24.55, -20.45, QUAY_Y + 2.93);

  // Station Benches, Planters, Vending Machines & Jersey Barriers on Central Island
  const benchSeatGeo = track(new THREE.BoxGeometry(2.3, 0.14, 0.65));
  const benchLegGeo = track(new THREE.BoxGeometry(0.22, 0.36, 0.55));
  for (const [bx, bz, ry] of [
    [-8.5, -15.5, 0.12],
    [4.2, -16.5, -0.1],
    [-8.4, -29.2, -0.18],
    [4.4, -28.0, 0.22],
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
    const bMoss = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.04, 0.38)), grassMat);
    bMoss.position.set(0.6, 0.51, 0.08);
    bench.add(seat, l1, l2, bMoss);
    group.add(bench);
    shootables.push(seat, l1, l2);
    addColliderBox(bx, QUAY_Y, QUAY_Y + 0.52, bz, 2.35, 0.7, ry);
    addFlatSurface(bx - 1.15, bx + 1.15, bz - 0.34, bz + 0.34, QUAY_Y + 0.52, ry);
  }

  addPlanterBox(-9.5, QUAY_Y, -22.5, 2.2, 4.2);
  addPlanterBox(5.5, QUAY_Y, -12.0, 3.2, 1.8, 0.15);
  addJerseyBarrier(-3.5, QUAY_Y, -11.5, 0.18);
  addJerseyBarrier(2.2, QUAY_Y, -33.0, -0.2);
  addVendingPair(6.8, QUAY_Y, -22.5, -Math.PI / 2);
  addRubblePile(6.8, QUAY_Y, -34.2, 1.15);
  addRubblePile(-10.5, QUAY_Y, -9.2, 0.95);
  addHeroTree(-11.2, QUAY_Y, -33.5, 0.88);

  // Station Guide Signboard (駅構内案内図)
  const mapBoardGroup = new THREE.Group();
  mapBoardGroup.position.set(-2.0, QUAY_Y, -30.5);
  mapBoardGroup.rotation.y = -0.18;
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
  addColliderBox(-2.0, QUAY_Y, QUAY_Y + 1.9, -30.5, 2.1, 0.25, -0.18);

  // =========================================================================
  // 4. SOUTH-CENTRAL SUNKEN PIER (Solo Spawn (0,2) Clear) & SOUTH PROMENADE
  // =========================================================================
  // Solo spawn pier platform (x: -9..+9, z: -1..+7, y = 0.72) — keeps (0,2) clear!
  addShootableMesh(track(new THREE.BoxGeometry(18, QUAY_Y, 8)), concreteMat, 0, QUAY_Y / 2, 3);
  addShootableMesh(track(new THREE.BoxGeometry(16.8, 0.05, 6.8)), plazaMat, 0, QUAY_Y + 0.015, 3);
  addFlatSurface(-9, 9, -1, 7, QUAY_Y);
  addColliderBox(-8.6, 0, quayWallTop, 3.0, 0.8, 8.0);
  addColliderBox(8.6, 0, quayWallTop, 3.0, 0.8, 8.0);
  addColliderBox(-6.75, 0, quayWallTop, -0.6, 4.5, 0.8);
  addColliderBox(6.75, 0, quayWallTop, -0.6, 4.5, 0.8);
  addColliderBox(-6.75, 0, quayWallTop, 6.6, 4.5, 0.8);
  addColliderBox(6.75, 0, quayWallTop, 6.6, 4.5, 0.8);
  addStairFlightZ(-4.5, 4.5, -1.0, -3.4, QUAY_Y, 0, 4, concreteMat);
  addStairFlightZ(-4.5, 4.5, 7.0, 9.6, QUAY_Y, 0, 4, concreteMat);
  // Flanking tactical cover on solo pier (leaving center (0,2) open)
  addJerseyBarrier(-6.2, QUAY_Y, 1.2, 0.25);
  addJerseyBarrier(6.2, QUAY_Y, 1.2, -0.25);

  // Expanded South Koshu-Kaido Promenade (full width x: -57..+57, z: +13..+32, y = 0.72)
  addShootableMesh(track(new THREE.BoxGeometry(114, QUAY_Y, 19)), concreteMat, 0, QUAY_Y / 2, 22.5);
  addShootableMesh(track(new THREE.BoxGeometry(110, 0.05, 17.5)), plazaMat, 0, QUAY_Y + 0.015, 22.5);
  addShootableMesh(
    track(new THREE.BoxGeometry(1.1, 0.03, 98)),
    tactileMat,
    0,
    QUAY_Y + 0.04,
    25.5,
    0,
    Math.PI / 2
  );
  addFlatSurface(-57, 57, 13, 32, QUAY_Y);
  // Canal-facing edge colliders along South Promenade (between West Quay x=-26 and East Quay x=17)
  addColliderBox(-23.0, 0, quayWallTop, 13.4, 6.0, 0.8);
  addColliderBox(-1.5, 0, quayWallTop, 13.4, 17.0, 0.8);
  // Two wide south canal stair flights
  addStairFlightZ(-20, -10, 13.0, 10.2, QUAY_Y, 0, 4, concreteMat);
  addStairFlightZ(7, 17, 13.0, 10.2, QUAY_Y, 0, 4, concreteMat);
  // South retaining wall bordering arena
  addShootableMesh(track(new THREE.BoxGeometry(114, 7.5, 2.2)), concreteMat, 0, 3.75, 32.4);
  addColliderBox(0, 0, 7.5, 32.4, 114, 2.2);

  // =========================================================================
  // 5. VEHICLES & OBSTACLE BUILDERS (Taxi, Bus, Utility Van, Bus Shelter)
  // =========================================================================
  const buildMossyTaxi = (tx: number, ty: number, tz: number, yaw: number) => {
    const taxi = new THREE.Group();
    taxi.position.set(tx, ty + 0.05, tz);
    taxi.rotation.y = yaw;

    const lowerBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.88, 0.68, 4.35)), taxiYellowMat);
    lowerBody.position.set(0, 0.54, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;

    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.66, 0.56, 2.25)), taxiYellowMat);
    cabin.position.set(0, 1.14, -0.1);
    cabin.castShadow = true;
    const windshield = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.52, 0.44, 2.32)),
      darkWindowVoidMat
    );
    windshield.position.set(0, 1.12, -0.1);
    const lantern = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.2, 0.24)), taxiSignMat);
    lantern.position.set(0, 1.5, -0.05);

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
      shootables.push(wheel);
    }

    const hoodMoss = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.08, 1.15)), foliageSunMat);
    hoodMoss.position.set(0.08, 0.9, 1.42);
    const roofMoss = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.08, 1.5)), grassMat);
    roofMoss.position.set(-0.06, 1.44, -0.2);

    taxi.add(lowerBody, cabin, windshield, lantern, hoodMoss, roofMoss);
    group.add(taxi);
    shootables.push(lowerBody, cabin, windshield, lantern, hoodMoss, roofMoss);
    const cabCenterX = tx + Math.sin(yaw) * -0.1;
    const cabCenterZ = tz + Math.cos(yaw) * -0.1;
    addColliderBox(tx, ty, ty + 0.88, tz, 1.92, 4.38, yaw);
    addFlatSurface(tx - 0.94, tx + 0.94, tz - 2.18, tz + 2.18, ty + 0.93, yaw);
    addColliderBox(cabCenterX, ty + 0.88, ty + 1.45, cabCenterZ, 1.7, 2.3, yaw);
    addFlatSurface(
      cabCenterX - 0.83,
      cabCenterX + 0.83,
      cabCenterZ - 1.15,
      cabCenterZ + 1.15,
      ty + 1.5,
      yaw
    );
  };

  const buildAbandonedBus = (bx: number, by: number, bz: number, yaw: number) => {
    const bus = new THREE.Group();
    bus.position.set(bx, by + 0.04, bz);
    bus.rotation.y = yaw;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(2.45, 2.4, 8.6)), busWhiteMat);
    body.position.y = 1.65;
    body.castShadow = true;
    body.receiveShadow = true;
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(2.48, 0.65, 8.62)), busGreenMat);
    band.position.y = 1.05;
    const windows = new THREE.Mesh(track(new THREE.BoxGeometry(2.49, 0.88, 7.6)), darkWindowVoidMat);
    windows.position.y = 2.05;
    const ac = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.32, 3.2)), trainRoofMat);
    ac.position.y = 3.0;
    const roofMoss = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.1, 7.5)), grassMat);
    roofMoss.position.y = 2.88;

    const wGeo = track(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 14));
    wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-1.1, 2.6],
      [1.1, 2.6],
      [-1.1, -2.5],
      [1.1, -2.5],
    ] as const) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.45, wz);
      w.castShadow = true;
      bus.add(w);
      shootables.push(w);
    }
    bus.add(body, band, windows, ac, roofMoss);
    group.add(bus);
    shootables.push(body, band, windows, ac, roofMoss);
    addColliderBox(bx, by, by + 2.86, bz, 2.5, 8.66, yaw);
    addFlatSurface(bx - 1.25, bx + 1.25, bz - 4.3, bz + 4.3, by + 2.92, yaw);
    addColliderBox(bx, by + 2.88, by + 3.16, bz, 1.62, 3.22, yaw);
    addFlatSurface(bx - 0.8, bx + 0.8, bz - 1.6, bz + 1.6, by + 3.2, yaw);
  };

  const buildUtilityVan = (vx: number, vy: number, vz: number, yaw: number) => {
    const van = new THREE.Group();
    van.position.set(vx, vy + 0.04, vz);
    van.rotation.y = yaw;
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 1.85, 3.6)), vanWhiteMat);
    box.position.set(0, 1.38, -0.75);
    box.castShadow = true;
    box.receiveShadow = true;
    const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.95, 1.45, 1.6)), vanWhiteMat);
    cab.position.set(0, 1.18, 1.85);
    cab.castShadow = true;
    const cabGlass = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.65, 0.12)), darkWindowVoidMat);
    cabGlass.position.set(0, 1.48, 2.62);
    const roofMoss = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.08, 3.1)), grassMat);
    roofMoss.position.set(0, 2.34, -0.75);
    const wGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 12));
    wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.95, 1.7],
      [0.95, 1.7],
      [-0.95, -1.6],
      [0.95, -1.6],
    ] as const) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.36, wz);
      van.add(w);
      shootables.push(w);
    }
    van.add(box, cab, cabGlass, roofMoss);
    group.add(van);
    shootables.push(box, cab, cabGlass, roofMoss);
    const cargoX = vx + Math.sin(yaw) * -0.75;
    const cargoZ = vz + Math.cos(yaw) * -0.75;
    addColliderBox(cargoX, vy, vy + 2.34, cargoZ, 2.08, 3.64, yaw);
    addFlatSurface(cargoX - 1.02, cargoX + 1.02, cargoZ - 1.8, cargoZ + 1.8, vy + 2.4, yaw);
    const cabX = vx + Math.sin(yaw) * 1.85;
    const cabZ = vz + Math.cos(yaw) * 1.85;
    addColliderBox(cabX, vy, vy + 1.88, cabZ, 1.98, 1.64, yaw);
    addFlatSurface(cabX - 0.98, cabX + 0.98, cabZ - 0.8, cabZ + 0.8, vy + 1.94, yaw);
  };

  // South Promenade Obstacles (Spawn 0 at (0, 24) stays clear)
  buildMossyTaxi(-14.5, QUAY_Y, 21.5, 0.42);
  buildAbandonedBus(16.5, QUAY_Y, 19.5, -0.28);
  buildUtilityVan(37.5, QUAY_Y, 22.5, 0.32);
  addContainerObstacle(47.5, QUAY_Y, 21.5, -0.12, containerRustMat);
  addJerseyBarrier(-4.2, QUAY_Y, 18.2, 0.15);
  addJerseyBarrier(4.4, QUAY_Y, 18.2, -0.15);
  addJerseyBarrier(-26.0, QUAY_Y, 19.5, 0.4);
  addJerseyBarrier(-5.2, QUAY_Y, 27.2, 0.25);
  addJerseyBarrier(5.5, QUAY_Y, 27.2, -0.25);
  addJerseyBarrier(27.5, QUAY_Y, 19.5, -0.22);
  addJerseyBarrier(-43.5, QUAY_Y, 22.5, 0.3);
  addPlanterBox(-8.5, QUAY_Y, 27.5, 3.2, 1.6);
  addPlanterBox(9.2, QUAY_Y, 27.5, 3.2, 1.6);
  addPlanterBox(-14.5, QUAY_Y, 27.0, 2.8, 1.5, -0.15);
  addPlanterBox(26.5, QUAY_Y, 28.5, 3.6, 1.8);
  addVendingPair(-22.5, QUAY_Y, 28.5, 0);
  addVendingPair(12.5, QUAY_Y, 28.5, 0);
  addContainerObstacle(-34.5, QUAY_Y, 22.0, 0.18, containerBlueMat);
  addRubblePile(27.5, QUAY_Y, 24.5, 1.1);
  addRubblePile(-49.5, QUAY_Y, 25.5, 1.15);
  addRubblePile(49.0, QUAY_Y, 27.5, 1.1);

  // =========================================================================
  // 6. SUBMERGED MOSSY JR COMMUTER TRAIN CARS (4 Train Wrecks across Canal!)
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

    const cabGlass = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.3, 1.05, 0.1)),
      darkWindowVoidMat
    );
    cabGlass.position.set(0, 1.95, len / 2 + 0.02);
    const roofCap = new THREE.Mesh(
      track(new THREE.BoxGeometry(bodyW + 0.1, 0.14, len + 0.1)),
      trainRoofMat
    );
    roofCap.position.set(0, bodyH + 0.04, 0);
    const roofMoss = new THREE.Mesh(
      track(new THREE.BoxGeometry(bodyW - 0.15, 0.12, len - 0.4)),
      grassMat
    );
    roofMoss.position.set(0, bodyH + 0.14, 0);

    const roofTopY = -0.22 + bodyH + 0.18; // ~2.91
    for (const az of [-len * 0.28, len * 0.24]) {
      const ac = new THREE.Mesh(track(new THREE.BoxGeometry(1.55, 0.42, 2.1)), trainRoofMat);
      ac.position.set(0, bodyH + 0.34, az);
      ac.castShadow = true;
      trainGroup.add(ac);
      shootables.push(ac);
      const acX = tx + Math.sin(yaw) * az;
      const acZ = tz + Math.cos(yaw) * az;
      addColliderBox(acX, roofTopY - 0.04, roofTopY + 0.32, acZ, 1.58, 2.12, yaw);
      addFlatSurface(acX - 0.78, acX + 0.78, acZ - 1.05, acZ + 1.05, roofTopY + 0.37, yaw);
    }

    const bogie = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.55, len * 0.82)), ironMat);
    bogie.position.set(0, 0.28, 0);

    trainGroup.add(body, cabGlass, roofCap, roofMoss, bogie);
    group.add(trainGroup);
    shootables.push(body, cabGlass, roofCap, roofMoss, bogie);

    addColliderBox(tx, 0, roofTopY - 0.08, tz, bodyW + 0.1, len + 0.1, yaw);
    addFlatSurface(
      tx - bodyW / 2 - 0.2,
      tx + bodyW / 2 + 0.2,
      tz - len / 2 - 0.2,
      tz + len / 2 + 0.2,
      roofTopY,
      yaw
    );
    return roofTopY;
  };

  // Train 1: North-center canal train (with walkable collapsed slab ramp from Central Island)
  const train1Top = buildSubmergedTrainCar(-4.2, -49.0, 0.14, 13.6);
  const slab1RotX = Math.atan2(train1Top - QUAY_Y, 4.8);
  const slab1 = addShootableMesh(
    track(new THREE.BoxGeometry(2.8, 0.34, 5.4)),
    concreteMat,
    -3.8,
    (QUAY_Y + train1Top) / 2 - 0.16,
    -40.2,
    slab1RotX,
    0,
    0
  );
  slab1.castShadow = true;
  addRampSurfaceZ(-5.2, -2.4, -42.6, -37.8, train1Top, QUAY_Y);
  addColliderBox(-3.8, 0, 1.32, -41.2, 2.8, 2.8);

  // Train 2: East canal train car
  buildSubmergedTrainCar(12.8, -22.5, -0.16, 12.2);
  // Train 3: West canal train car (with aligned X-ramp from West Quay between AC units)
  const train3Top = buildSubmergedTrainCar(-21.2, -16.0, 0.08, 12.6);
  const slab3RotZ = Math.atan2(train3Top - QUAY_Y, 4.3);
  const slab3 = addShootableMesh(
    track(new THREE.BoxGeometry(4.9, 0.34, 3.0)),
    concreteMat,
    -24.35,
    (QUAY_Y + train3Top) / 2 - 0.16,
    -16.2,
    0,
    0,
    slab3RotZ
  );
  slab3.castShadow = true;
  addRampSurfaceX(-26.5, -22.2, -17.7, -14.7, QUAY_Y, train3Top);
  addColliderBox(-23.4, 0, 1.35, -16.2, 2.4, 3.0);

  // Train 4: North-east canal train car
  buildSubmergedTrainCar(11.2, -52.5, -0.22, 11.4);

  // Canal concrete bridge piers, submerged containers/vehicles & rubble cover islands
  for (const [px, pz, pw, pd] of [
    [-16.5, -36.5, 2.2, 2.2],
    [-14.5, 4.5, 2.4, 2.4],
    [9.8, -4.5, 2.2, 2.2],
    [-18.0, -56.0, 2.4, 2.4],
    [2.5, -59.5, 2.2, 2.2],
    [-20.5, -4.5, 2.2, 2.2],
    [12.5, -9.5, 2.2, 2.2],
    [12.8, 4.5, 2.2, 2.2],
    [-10.5, -29.5, 2.0, 2.0],
  ] as const) {
    addShootableMesh(track(new THREE.BoxGeometry(pw, 1.9, pd)), concreteMat, px, 0.95, pz);
    addShootableMesh(track(new THREE.BoxGeometry(pw - 0.2, 0.12, pd - 0.2)), grassMat, px, 1.94, pz);
    addColliderBox(px, 0, 2.0, pz, pw + 0.1, pd + 0.1);
    addFlatSurface(px - (pw + 0.1) / 2, px + (pw + 0.1) / 2, pz - (pd + 0.1) / 2, pz + (pd + 0.1) / 2, 2.0);
  }
  addContainerObstacle(-19.5, -0.15, -34.5, 0.18, containerBlueMat);
  addContainerObstacle(12.2, -0.15, -36.5, -0.22, containerRustMat);
  addContainerObstacle(-12.2, -0.15, -60.5, 1.42, containerBlueMat);
  buildMossyTaxi(-20.2, -0.05, 5.5, 0.55);
  buildUtilityVan(4.5, -0.05, -58.5, -0.45);
  addJerseyBarrier(-7.2, 0, 10.2, 0.22);
  addJerseyBarrier(11.5, 0, -2.0, -0.35);
  addRubblePile(-14.2, 0, -2.5, 1.25);
  addRubblePile(10.5, 0, -37.5, 1.3);
  addRubblePile(-14.8, 0, -48.5, 1.15);
  addRubblePile(4.2, 0, -42.5, 1.1);
  addRubblePile(-2.5, 0, -10.0, 1.1);

  // Tilted half-submerged yellow road signs
  for (const [rx, rz, rxr, ryr] of [
    [-12.6, 5.5, -0.58, 0.42],
    [-18.5, -45.5, -0.46, -0.35],
  ] as const) {
    const roadSignGroup = new THREE.Group();
    roadSignGroup.position.set(rx, 0.95, rz);
    roadSignGroup.rotation.set(rxr, ryr, 0.28);
    const roadSignMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.95, 2.35, 0.12)),
      track(new THREE.MeshStandardMaterial({ map: roadSignTex, roughness: 0.65, metalness: 0.15 }))
    );
    roadSignMesh.castShadow = true;
    roadSignGroup.add(roadSignMesh);
    group.add(roadSignGroup);
    shootables.push(roadSignMesh);
    addColliderBox(rx, 0, 1.9, rz, 1.0, 1.0);
  }

  const rippleGeo = track(new THREE.RingGeometry(0.75, 1.1, 28));
  const signRipple = new THREE.Mesh(rippleGeo, foamMat);
  signRipple.rotation.x = -Math.PI / 2;
  signRipple.position.set(-12.6, WATER_Y + 0.015, 5.5);
  group.add(signRipple);

  // =========================================================================
  // 7. SWIMMING DARK FISH UNDER WATER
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
    { cx: -16.0, cz: -28.5, rx: 3.2, rz: 4.2, speed: 0.38, phase: 4.1, scale: 1.0 },
    { cx: 5.5, cz: -10.2, rx: 4.0, rz: 2.4, speed: 0.45, phase: 1.2, scale: 0.88 },
    { cx: 14.5, cz: -38.0, rx: 2.6, rz: 4.6, speed: 0.4, phase: 3.5, scale: 0.92 },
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
  // 8. EXPANDED WEST BOULEVARD, ODAKYU STATION & LUMINE 2 (x: -56..-26)
  // =========================================================================
  // Wide West Quay Boulevard (x: -56..-26, z: -66..+13, y = 0.72)
  addShootableMesh(track(new THREE.BoxGeometry(30, QUAY_Y, 79)), concreteMat, -41, QUAY_Y / 2, -26.5);
  addShootableMesh(track(new THREE.BoxGeometry(28.4, 0.05, 78)), plazaMat, -41, QUAY_Y + 0.015, -26.5);
  addShootableMesh(track(new THREE.BoxGeometry(0.68, 0.025, 76)), tactileMat, -27.8, QUAY_Y + 0.04, -26.5);
  addFlatSurface(-56, -26, -66, 13, QUAY_Y);
  // West Quay canal-edge colliders (carved around stairs & Train 3 ramp)
  addColliderBox(-26.4, 0, quayWallTop, -61.25, 0.8, 9.5);
  addColliderBox(-26.4, 0, quayWallTop, -42.5, 0.8, 12.0);
  addColliderBox(-26.4, 0, quayWallTop, -23.1, 0.8, 10.8);
  addColliderBox(-26.4, 0, quayWallTop, -12.6, 0.8, 4.2);
  addColliderBox(-26.4, 0, quayWallTop, 5.25, 0.8, 15.5);

  // West Quay stairs descending into canal
  addStairFlightX(-26.0, -22.8, -10.5, -2.5, QUAY_Y, 0, 5, concreteMat);
  addStairFlightX(-26.0, -22.8, -36.5, -28.5, QUAY_Y, 0, 5, concreteMat);
  addStairFlightX(-26.0, -22.8, -56.5, -48.5, QUAY_Y, 0, 5, concreteMat);

  // Odakyu Shinjuku Station Wing pushed west to x = -56..-45 (leaves huge West plaza x=-45..-26!)
  addShootableMesh(track(new THREE.BoxGeometry(11.0, 17.5, 36)), louverMat, -50.8, 8.75, -22);
  addColliderBox(-50.8, 0, 17.5, -22, 11.0, 36);

  const odakyuSign = addShootableMesh(
    track(new THREE.BoxGeometry(0.24, 3.8, 21.0)),
    track(new THREE.MeshStandardMaterial({ map: odakyuSignTex, roughness: 0.65, metalness: 0.12 })),
    -45.15,
    9.6,
    -22.5
  );
  odakyuSign.rotation.y = 0;

  // Walkable Odakyu Overhanging Balcony (y = 4.2, x = -45..-35.5, z = -42..-6)
  const BALC_Y = 4.2;
  addShootableMesh(track(new THREE.BoxGeometry(9.6, 0.45, 36)), concreteMat, -40.2, BALC_Y - 0.225, -24);
  addColliderBox(-40.2, BALC_Y - 0.45, BALC_Y - 0.14, -24, 9.6, 36);
  addShootableMesh(track(new THREE.BoxGeometry(0.38, 1.05, 36)), concreteMat, -35.6, BALC_Y + 0.525, -24);
  addShootableMesh(track(new THREE.BoxGeometry(0.5, 0.16, 35.8)), foliageSunMat, -35.6, BALC_Y + 1.08, -24);
  addColliderBox(-35.6, BALC_Y, BALC_Y + 1.15, -24, 0.45, 36);
  addFlatSurface(-45.0, -35.8, -42, -6, BALC_Y);

  // North & South stairs to Odakyu Balcony (North stair placed east of LUMINE 2 arch!)
  addStairFlightZ(-44.5, -40.2, 4.0, -6.0, QUAY_Y, BALC_Y, 12, concreteMat);
  addStairFlightZ(-39.4, -36.2, -52.0, -42.0, QUAY_Y, BALC_Y, 12, concreteMat);
  for (const bz of [-39, -31, -23, -15, -7]) {
    addShootableMesh(
      track(new THREE.BoxGeometry(0.75, BALC_Y - QUAY_Y, 0.75)),
      concreteMat,
      -36.2,
      (BALC_Y + QUAY_Y) / 2,
      bz
    );
    addColliderBox(-36.2, QUAY_Y, BALC_Y, bz, 0.8, 0.8);
  }

  // Obstacles ON Odakyu Balcony (Spawn 2 at (-39, 4.2, -22) stays clear)
  addJerseyBarrier(-37.2, BALC_Y, -14.5, 0.1);
  addJerseyBarrier(-38.0, BALC_Y, -8.5, 0.18);
  addPlanterBox(-41.5, BALC_Y, -29.5, 2.2, 1.6);
  addPlanterBox(-41.8, BALC_Y, -38.2, 2.4, 1.6, -0.15);
  addHeroTree(-37.5, BALC_Y, -35.0, 1.12);

  // Obstacles ON Lower West Boulevard (Spawn 4 at (-35, 0.72, 4) stays clear)
  buildUtilityVan(-31.2, QUAY_Y, -26.0, 0.12);
  buildUtilityVan(-40.8, QUAY_Y, -38.0, -0.2);
  buildMossyTaxi(-32.0, QUAY_Y, -54.0, 0.35);
  addContainerObstacle(-31.5, QUAY_Y, -11.5, -0.08, containerRustMat);
  addVendingPair(-44.0, QUAY_Y, -19.5, Math.PI / 2);
  addVendingPair(-44.0, QUAY_Y, -31.5, Math.PI / 2);
  addPlanterBox(-30.5, QUAY_Y, -40.5, 2.4, 3.6);
  addPlanterBox(-30.5, QUAY_Y, 13.5, 3.6, 2.0);
  addPlanterBox(-49.5, QUAY_Y, 7.5, 2.8, 2.0, 0.2);
  addJerseyBarrier(-28.5, QUAY_Y, -2.5, Math.PI / 2);
  addJerseyBarrier(-34.5, QUAY_Y, -34.5, 0.22);
  addJerseyBarrier(-36.5, QUAY_Y, -60.0, -0.2);
  addJerseyBarrier(-41.5, QUAY_Y, 10.5, 0.25);
  addJerseyBarrier(-40.2, QUAY_Y, -12.0, -0.15);
  addJerseyBarrier(-33.5, QUAY_Y, -49.5, 0.3);
  addRubblePile(-29.0, QUAY_Y, -61.5, 1.15);
  addRubblePile(-50.5, QUAY_Y, -2.5, 1.1);

  // LUMINE 2 Arched Pavilion (x = -56..-40, z = -66..-43)
  addShootableMesh(track(new THREE.BoxGeometry(8.5, 16.5, 23)), concreteMat, -51.8, 8.25, -54.5);
  addColliderBox(-51.8, 0, 16.5, -54.5, 8.5, 23);
  addShootableMesh(track(new THREE.BoxGeometry(8.0, 15.8, 3.8)), concreteMat, -43.8, 7.9, -45.0);
  addShootableMesh(track(new THREE.BoxGeometry(8.0, 15.8, 3.8)), concreteMat, -43.8, 7.9, -64.0);
  addColliderBox(-43.8, 0, 15.8, -45.0, 8.0, 3.8);
  addColliderBox(-43.8, 0, 15.8, -64.0, 8.0, 3.8);
  addShootableMesh(track(new THREE.BoxGeometry(8.0, 3.8, 23)), concreteMat, -43.8, 14.5, -54.5);
  addColliderBox(-43.8, 12.6, 16.4, -54.5, 8.0, 23);
  const lumineSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.4, 2.5, 13.5)),
    track(new THREE.MeshStandardMaterial({ map: lumineSignTex, roughness: 0.55, metalness: 0.15 }))
  );
  lumineSign.position.set(-39.6, 15.6, -54.5);
  group.add(lumineSign);
  shootables.push(lumineSign);

  const archBackdrop = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.4, 12.2, 14.5)),
    darkWindowVoidMat
  );
  archBackdrop.position.set(-47.4, 6.8, -54.5);
  group.add(archBackdrop);
  shootables.push(archBackdrop);
  addColliderBox(-47.4, 0, 13.0, -54.5, 0.6, 15.0);
  const mullionVGeo = track(new THREE.BoxGeometry(0.22, 11.8, 0.18));
  for (let mz = -61.0; mz <= -48.0; mz += 2.6) {
    addShootableMesh(mullionVGeo, ironMat, -40.2, 6.7, mz);
  }
  const mullionHGeo = track(new THREE.BoxGeometry(0.22, 0.18, 14.2));
  for (let my = 2.4; my <= 11.8; my += 2.2) {
    addShootableMesh(mullionHGeo, ironMat, -40.2, my, -54.5);
  }
  for (const [gy, gz, gw, gh] of [
    [9.8, -58.5, 2.2, 2.0],
    [9.8, -53.2, 2.2, 2.0],
    [7.6, -55.8, 2.2, 2.0],
    [5.4, -58.5, 2.2, 2.0],
    [7.6, -50.6, 2.1, 1.4],
  ] as const) {
    const pane = new THREE.Mesh(track(new THREE.PlaneGeometry(gw, gh)), glassMat);
    pane.position.set(-40.2, gy, gz);
    pane.rotation.y = Math.PI / 2;
    group.add(pane);
  }
  addHeroTree(-33.8, QUAY_Y, -45.5, 0.96);

  // West boundary retaining wall
  addShootableMesh(track(new THREE.BoxGeometry(2.2, 9.0, 128)), concreteMat, -57.4, 4.5, -32);
  addColliderBox(-57.4, 0, 9.0, -32, 2.2, 128);

  // =========================================================================
  // 9. EXPANDED NORTH JR SHINJUKU CONCOURSE (full width x: -57..+57, z: -96..-66)
  // =========================================================================
  addShootableMesh(track(new THREE.BoxGeometry(114, QUAY_Y, 30)), concreteMat, 0, QUAY_Y / 2, -81);
  addShootableMesh(track(new THREE.BoxGeometry(110, 0.05, 28.5)), plazaMat, 0, QUAY_Y + 0.015, -81);
  addShootableMesh(
    track(new THREE.BoxGeometry(96, 0.025, 0.85)),
    tactileMat,
    0,
    QUAY_Y + 0.04,
    -68.2,
    0,
    Math.PI / 2
  );
  addFlatSurface(-57, 57, -96, -66, QUAY_Y);
  // Canal-facing edge colliders along North Concourse (between West Quay x=-26 and East Quay x=17)
  addColliderBox(-10.5, 0, quayWallTop, -66.4, 11.0, 0.8);
  addColliderBox(7.5, 0, quayWallTop, -66.4, 3.0, 0.8);

  // Stairs descending from North JR Concourse to Canal
  addStairFlightZ(-26, -16, -66.0, -63.0, QUAY_Y, 0, 4, concreteMat);
  addStairFlightZ(-5, 6, -66.0, -63.0, QUAY_Y, 0, 4, concreteMat);
  addStairFlightZ(9, 17, -66.0, -63.0, QUAY_Y, 0, 4, concreteMat);

  // Rear station wall, elevated canopy & JR 新宿駅 sign
  addShootableMesh(track(new THREE.BoxGeometry(114, 14.5, 2.4)), concreteMat, 0, 7.25, -95.2);
  addColliderBox(0, 0, 14.5, -95.2, 114, 2.4);
  addShootableMesh(track(new THREE.BoxGeometry(92, 1.4, 26)), concreteMat, 0, 6.1, -80.5);
  addColliderBox(0, 5.4, 6.8, -80.5, 92, 26);
  addShootableMesh(track(new THREE.BoxGeometry(86, 8.2, 18)), louverMat, 0, 10.9, -83.5);
  addColliderBox(0, 6.8, 15.0, -83.5, 86, 18);
  const jrSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(24.0, 4.6, 0.35)),
    track(new THREE.MeshStandardMaterial({ map: jrSignTex, roughness: 0.48, metalness: 0.1 }))
  );
  jrSign.position.set(-4.0, 12.8, -74.2);
  group.add(jrSign);
  shootables.push(jrSign);

  // Front concourse colonnade pillars
  for (const px of [-40, -30, -20, -10, 0, 10, 20, 30, 40]) {
    addShootableMesh(track(new THREE.BoxGeometry(1.25, 5.4, 1.25)), concreteMat, px, QUAY_Y + 2.7, -67.5);
    addColliderBox(px, QUAY_Y, QUAY_Y + 5.4, -67.5, 1.3, 1.3);
  }

  // Interior Ticket Gate Banks (自動改札機) — Spawns (0,-76) & (-32,-76) stay clear
  const gateFlapMat = track(
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.3 })
  );
  const steelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.85 })
  );
  for (const gx of [-37.5, -35.8, -34.1, -21.5, -19.8, -18.1, -9.5, -7.8, -6.1, 7.2, 8.9, 10.6, 21.5, 23.2, 24.9]) {
    const gateBody = addShootableMesh(
      track(new THREE.BoxGeometry(0.32, 0.96, 1.95)),
      steelMat,
      gx,
      QUAY_Y + 0.48,
      -81.8
    );
    const flap = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.56, 0.14)), gateFlapMat);
    flap.position.set(gx + 0.25, QUAY_Y + 0.58, -81.8);
    group.add(flap);
    shootables.push(gateBody, flap);
    addColliderBox(gx, QUAY_Y, QUAY_Y + 1.0, -81.8, 0.45, 2.0);
  }

  // Kiosks, Vending Banks, Planters & Barriers inside North JR Concourse
  addShootableMesh(track(new THREE.BoxGeometry(5.0, 2.6, 3.6)), louverMat, -26.5, QUAY_Y + 1.3, -86.5);
  addColliderBox(-26.5, QUAY_Y, QUAY_Y + 2.6, -86.5, 5.0, 3.6);
  addShootableMesh(track(new THREE.BoxGeometry(5.0, 2.6, 3.6)), louverMat, 16.5, QUAY_Y + 1.3, -86.5);
  addColliderBox(16.5, QUAY_Y, QUAY_Y + 2.6, -86.5, 5.0, 3.6);
  addVendingPair(-14.0, QUAY_Y, -88.0, 0);
  addVendingPair(31.0, QUAY_Y, -87.0, 0);
  addVendingPair(-46.5, QUAY_Y, -86.5, 0.15);
  addPlanterBox(-14.5, QUAY_Y, -72.5, 4.2, 1.8);
  addPlanterBox(14.5, QUAY_Y, -72.5, 4.2, 1.8);
  addPlanterBox(46.5, QUAY_Y, -74.0, 3.4, 2.0, -0.18);
  addPlanterBox(-47.5, QUAY_Y, -74.5, 3.2, 1.8, 0.2);
  addJerseyBarrier(-38.0, QUAY_Y, -71.5, 0.2);
  addJerseyBarrier(34.0, QUAY_Y, -73.0, -0.2);
  addJerseyBarrier(-5.8, QUAY_Y, -71.5, 0.22);
  addJerseyBarrier(6.2, QUAY_Y, -71.5, -0.22);
  addJerseyBarrier(22.5, QUAY_Y, -73.0, 0.15);
  addJerseyBarrier(5.5, QUAY_Y, -88.5, 0.1);
  addJerseyBarrier(47.5, QUAY_Y, -88.0, -0.15);
  addRubblePile(40.5, QUAY_Y, -82.0, 1.1);
  addRubblePile(-48.5, QUAY_Y, -80.5, 1.05);

  // =========================================================================
  // 10. EXPANDED EAST GRASSY OVERPASS & LOWER EAST BOULEVARD (x: +16..+56)
  // =========================================================================
  const OVERPASS_Y = 4.4;
  // Wide Lower East Boulevard & Underpass Floor (x: +17..+56, z: -66..+13, y = 0.72)
  addShootableMesh(track(new THREE.BoxGeometry(39, QUAY_Y, 79)), concreteMat, 36.5, QUAY_Y / 2, -26.5);
  addShootableMesh(track(new THREE.BoxGeometry(37, 0.06, 78)), plazaMat, 36.5, QUAY_Y + 0.015, -26.5);
  addFlatSurface(17, 56, -66, 13, QUAY_Y);
  // East Quay canal-edge colliders & direct canal access stairs
  addColliderBox(17.4, 0, quayWallTop, -54.0, 0.8, 24.0);
  addColliderBox(17.4, 0, quayWallTop, -11.5, 0.8, 49.0);
  addStairFlightX(17.0, 14.2, -42.0, -36.0, QUAY_Y, 0, 4, concreteMat);

  // Main Elevated Overpass Deck (x: +16..+43, z: -62..+18, y = 4.4)
  addShootableMesh(
    track(new THREE.BoxGeometry(27, 0.85, 80)),
    concreteMat,
    29.5,
    OVERPASS_Y - 0.425,
    -22
  );
  addColliderBox(29.5, OVERPASS_Y - 0.85, OVERPASS_Y - 0.24, -22, 27, 80);
  addShootableMesh(track(new THREE.BoxGeometry(26.4, 0.1, 79.2)), grassMat, 29.5, OVERPASS_Y + 0.01, -22);
  addFlatSurface(16.0, 43.0, -62.0, 18.0, OVERPASS_Y);

  // Support piers under Overpass (wide clearances underneath for gunfights!)
  for (const pz of [-54, -40, -26, -12, 2, 14]) {
    addShootableMesh(
      track(new THREE.BoxGeometry(1.15, OVERPASS_Y - QUAY_Y - 0.8, 1.15)),
      concreteMat,
      18.2,
      2.15,
      pz
    );
    addColliderBox(18.2, QUAY_Y, OVERPASS_Y, pz, 1.2, 1.2);
    addShootableMesh(
      track(new THREE.BoxGeometry(1.2, OVERPASS_Y - QUAY_Y - 0.8, 1.2)),
      concreteMat,
      40.8,
      2.15,
      pz
    );
    addColliderBox(40.8, QUAY_Y, OVERPASS_Y, pz, 1.25, 1.25);
  }

  // East retaining wall bordering expanded arena
  addShootableMesh(track(new THREE.BoxGeometry(2.2, 9.0, 128)), concreteMat, 56.8, 4.5, -32);
  addColliderBox(56.8, 0, 9.0, -32, 2.2, 128);

  // 3 Ramps onto the East Overpass: South, North-East, and West-Canal Collapsed Bridge Ramp
  const buildSolidRampZ = (
    minX: number,
    maxX: number,
    zLow: number,
    zHigh: number,
    yLow: number,
    yHigh: number
  ) => {
    const steps = 10;
    const width = maxX - minX;
    const cx = (minX + maxX) / 2;
    const stepLen = Math.abs(zHigh - zLow) / steps;
    const stepRise = Math.abs(yHigh - yLow) / steps;
    const clearance = stepRise * (0.45 / Math.max(0.25, stepLen)) + 0.08;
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
      const stepLowY = THREE.MathUtils.lerp(yLow, yHigh, i / steps);
      const underMaxY = stepLowY - clearance;
      if (underMaxY > yLow + 0.25) {
        addColliderBox(cx, yLow, underMaxY, sz, width, stepLen);
      }
    }
    addRampSurfaceZ(
      minX,
      maxX,
      Math.min(zLow, zHigh),
      Math.max(zLow, zHigh),
      zLow < zHigh ? yLow : yHigh,
      zLow < zHigh ? yHigh : yLow
    );
  };
  buildSolidRampZ(25, 34, 27.0, 18.0, QUAY_Y, OVERPASS_Y);
  buildSolidRampZ(29, 38, -71.0, -62.0, QUAY_Y, OVERPASS_Y);

  // Walkable Mid-West Collapsed Overpass Bridge connecting Central Island (x=10) <-> Overpass (x=16)
  const midBridgeRotZ = Math.atan2(OVERPASS_Y - QUAY_Y, 6.2);
  const midBridgeSlab = addShootableMesh(
    track(new THREE.BoxGeometry(7.5, 0.48, 4.4)),
    concreteMat,
    12.9,
    (QUAY_Y + OVERPASS_Y) * 0.5 - 0.23,
    -12.5,
    0,
    0,
    midBridgeRotZ
  );
  midBridgeSlab.castShadow = true;
  addRampSurfaceX(9.8, 16.0, -14.7, -10.3, QUAY_Y, OVERPASS_Y);
  addColliderBox(14.3, 0, 2.0, -12.5, 3.4, 4.4);

  // Zebra Crosswalk across East Overpass
  const stripeGeo = track(new THREE.BoxGeometry(19.5, 0.03, 0.85));
  for (let sz = -22.2; sz <= -15.2; sz += 1.6) {
    addShootableMesh(stripeGeo, zebraMat, 29.5, OVERPASS_Y + 0.065, sz, 0, -0.06, 0, false, true);
  }

  // Rebar rods protruding along West cliff of Overpass
  const rebarGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 6));
  for (let rz = -56; rz <= 12; rz += 2.8) {
    const rb = new THREE.Mesh(rebarGeo, rustMat);
    rb.position.set(15.6, OVERPASS_Y - 0.35 + Math.sin(rz) * 0.14, rz);
    rb.rotation.z = Math.PI / 2 + Math.sin(rz * 1.7) * 0.18;
    rb.rotation.y = Math.cos(rz) * 0.25;
    group.add(rb);
  }

  // Dense Obstacles ON TOP OF East Grassy Overpass (Spawns (29,-26) & (29,8) stay clear!)
  buildMossyTaxi(21.5, OVERPASS_Y, -34.5, -0.45);
  buildMossyTaxi(36.5, OVERPASS_Y, -6.5, 0.62);
  buildUtilityVan(28.5, OVERPASS_Y, -48.0, 0.22);
  addJerseyBarrier(25.0, OVERPASS_Y, -21.0, 0.08);
  addJerseyBarrier(34.0, OVERPASS_Y, -21.0, -0.1);
  addJerseyBarrier(22.0, OVERPASS_Y, 2.0, 0.28);
  addJerseyBarrier(35.5, OVERPASS_Y, -38.5, -0.15);
  addJerseyBarrier(22.5, OVERPASS_Y, -55.0, 0.18);
  addJerseyBarrier(19.5, OVERPASS_Y, -27.0, 0.22);
  addJerseyBarrier(38.5, OVERPASS_Y, -25.0, -0.25);
  addJerseyBarrier(34.5, OVERPASS_Y, -13.0, 0.15);
  addJerseyBarrier(22.0, OVERPASS_Y, 13.5, -0.2);
  addPlanterBox(37.5, OVERPASS_Y, 11.5, 2.4, 3.8);
  addPlanterBox(21.0, OVERPASS_Y, -18.0, 2.2, 3.2);
  addPlanterBox(20.0, OVERPASS_Y, -46.5, 2.4, 3.0, -0.15);
  addPlanterBox(38.0, OVERPASS_Y, -46.5, 2.4, 3.0, 0.2);
  addPlanterBox(37.5, OVERPASS_Y, 4.0, 2.4, 2.8, 0.3);
  addRubblePile(36.5, OVERPASS_Y, -55.5, 1.2);
  addRubblePile(21.2, OVERPASS_Y, 12.5, 1.05);

  // Highway gantry sign frame & traffic cones on Overpass
  for (const gx of [17.8, 41.2]) {
    addShootableMesh(track(new THREE.BoxGeometry(0.55, 5.2, 0.55)), ironMat, gx, OVERPASS_Y + 2.6, -42.0);
    addColliderBox(gx, OVERPASS_Y, OVERPASS_Y + 5.2, -42.0, 0.65, 0.65);
  }
  addShootableMesh(track(new THREE.BoxGeometry(24.0, 0.55, 0.55)), ironMat, 29.5, OVERPASS_Y + 5.1, -42.0);
  addColliderBox(29.5, OVERPASS_Y + 4.82, OVERPASS_Y + 5.38, -42.0, 24.0, 0.55);
  const coneGeo = track(new THREE.ConeGeometry(0.22, 0.72, 10));
  for (const [cx, cz] of [
    [26.2, -14.5],
    [32.4, -14.2],
    [24.5, 0.5],
    [33.8, -32.0],
  ] as const) {
    const cone = new THREE.Mesh(coneGeo, safetyOrangeMat);
    cone.position.set(cx, OVERPASS_Y + 0.36, cz);
    cone.castShadow = true;
    group.add(cone);
    shootables.push(cone);
  }

  // Obstacles UNDER Overpass & Along East Lower Side Boulevard (Spawn (47,-48) stays clear!)
  addContainerObstacle(48.0, QUAY_Y, -24.0, 0.08, containerBlueMat);
  addContainerObstacle(48.5, QUAY_Y, 2.0, -0.12, containerRustMat);
  addContainerObstacle(38.5, QUAY_Y, -56.5, -0.15, containerBlueMat);
  buildUtilityVan(28.5, QUAY_Y, -16.0, Math.PI / 2);
  buildMossyTaxi(28.5, QUAY_Y, -44.0, -0.32);
  addVendingPair(39.0, QUAY_Y, -20.5, -Math.PI / 2);
  addJerseyBarrier(28.5, QUAY_Y, -2.0, 0.1);
  addJerseyBarrier(46.5, QUAY_Y, -38.0, 0.25);
  addJerseyBarrier(47.5, QUAY_Y, -11.0, -0.2);
  addJerseyBarrier(28.5, QUAY_Y, 5.5, 0.15);
  addJerseyBarrier(22.5, QUAY_Y, -54.5, 0.2);
  addJerseyBarrier(28.5, QUAY_Y, -30.5, 0.25);
  addPlanterBox(49.5, QUAY_Y, -60.0, 3.0, 2.2);
  addPlanterBox(48.5, QUAY_Y, 10.0, 3.0, 2.2, -0.25);
  addRubblePile(27.5, QUAY_Y, -32.0, 1.15);
  addHeroTree(50.5, QUAY_Y, -34.0, 1.08);
  addHeroTree(49.5, QUAY_Y, 15.0, 1.0);

  // =========================================================================
  // 11. PROTRUDING DRAIN PIPES, 5 ANIMATED WATERFALLS & FOAM SPLASHES
  // =========================================================================
  const waterfalls: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; phase: number }> = [];
  const pipeGeo = track(new THREE.CylinderGeometry(0.42, 0.42, 3.4, 14));
  pipeGeo.rotateZ(Math.PI / 2);

  for (const [px, py, pz, wPhase] of [
    [15.4, 3.62, -48.5, 0.0],
    [15.4, 3.62, -45.2, 1.1],
    [15.2, 3.68, -32.5, 2.3],
    [15.2, 3.62, -5.5, 0.7],
    [15.2, 3.62, 6.2, 1.9],
  ] as const) {
    addShootableMesh(pipeGeo, rustMat, px + 0.8, py, pz);
    addColliderBox(px + 0.8, py - 0.45, py + 0.45, pz, 3.4, 0.9);

    const fallH = py - WATER_Y + 0.15;
    const fallMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.95, fallH)), waterfallMat);
    fallMesh.position.set(px - 0.85, WATER_Y + fallH / 2 - 0.05, pz);
    fallMesh.rotation.y = Math.PI / 4;
    group.add(fallMesh);

    const fallCross = new THREE.Mesh(track(new THREE.PlaneGeometry(0.95, fallH)), waterfallMat);
    fallCross.position.copy(fallMesh.position);
    fallCross.rotation.y = -Math.PI / 4;
    group.add(fallCross);

    const splashRing = new THREE.Mesh(track(new THREE.RingGeometry(0.4, 1.55, 24)), foamMat);
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(px - 0.85, WATER_Y + 0.02, pz);
    group.add(splashRing);

    waterfalls.push({ mesh: fallMesh, ring: splashRing, phase: wPhase });
  }

  // =========================================================================
  // 12. INSTANCED SWAYING GRASS TUFTS, SHRUBS & HANGING VINES
  // =========================================================================
  const rngVeg = createSeededRng(7070);
  const dummy = new THREE.Object3D();

  const grassBladeGeo = track(new THREE.ConeGeometry(0.11, 0.56, 4));
  const grassPositions: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 340; i++) {
    const gx = 16.5 + rngVeg() * 25.8;
    const gz = -61.2 + rngVeg() * 78.4;
    if (Math.abs(gx - 21.5) < 2.2 && Math.abs(gz + 34.5) < 3.0) continue;
    if (Math.abs(gx - 36.5) < 2.2 && Math.abs(gz + 6.5) < 3.0) continue;
    grassPositions.push([gx, OVERPASS_Y + 0.24, gz, 0.75 + rngVeg() * 0.8]);
  }
  for (let i = 0; i < 150; i++) {
    const side = rngVeg() > 0.5;
    const gx = side ? -13.6 + rngVeg() * 3.4 : 6.2 + rngVeg() * 3.4;
    const gz = -37.2 + rngVeg() * 30.4;
    grassPositions.push([gx, QUAY_Y + 0.22, gz, 0.7 + rngVeg() * 0.65]);
  }
  for (let i = 0; i < 90; i++) {
    const pick = i % 4;
    const tx = pick === 0 ? -4.2 : pick === 1 ? 12.8 : pick === 2 ? -21.2 : 11.2;
    const tz = pick === 0 ? -49.0 : pick === 1 ? -22.5 : pick === 2 ? -16.0 : -52.5;
    grassPositions.push([
      tx + (rngVeg() - 0.5) * 2.4,
      3.05,
      tz + (rngVeg() - 0.5) * 10.0,
      0.65 + rngVeg() * 0.5,
    ]);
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

  const shrubGeo = track(new THREE.DodecahedronGeometry(0.68, 0));
  const shrubPositions: Array<[number, number, number, number]> = [
    [-40.2, 13.4, -46.8, 1.3],
    [-40.2, 13.6, -61.2, 1.4],
    [-35.6, 5.2, -19.5, 1.15],
    [-35.6, 5.2, -29.5, 1.05],
    [-28.5, 6.2, -67.5, 1.5],
    [-12.0, 6.2, -67.5, 1.4],
    [6.0, 6.2, -67.5, 1.55],
    [24.5, 6.2, -67.5, 1.45],
    [16.4, OVERPASS_Y + 0.25, -24.5, 1.15],
    [16.4, OVERPASS_Y + 0.25, -44.0, 1.2],
    [16.4, OVERPASS_Y + 0.25, 6.0, 1.25],
    [52.2, QUAY_Y + 0.55, -22.0, 1.1],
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

  const vineGeo = track(new THREE.PlaneGeometry(0.48, 2.2));
  const vinePositions: Array<[number, number, number, number]> = [];
  for (let vz = -58; vz <= 14; vz += 3.6) {
    vinePositions.push([15.9, OVERPASS_Y - 1.15, vz, Math.PI / 2]);
  }
  for (let vz = -38; vz <= -8; vz += 3.8) {
    vinePositions.push([-35.4, BALC_Y - 0.85, vz, Math.PI / 2]);
  }
  for (let vx = -36; vx <= 36; vx += 4.5) {
    vinePositions.push([vx, 5.4, -67.2, 0]);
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
  const woodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.85, metalness: 0.02 })
  );
  const steelTargetMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.35, metalness: 0.85 })
  );
  const bullseyeTex = track(makeBullseyeTexture(maxAnisotropy));
  const bullseyeMat = track(
    new THREE.MeshStandardMaterial({ map: bullseyeTex, roughness: 0.78, metalness: 0.02 })
  );

  const legGeo = track(new THREE.BoxGeometry(0.08, 1.85, 0.08));
  const footGeo = track(new THREE.BoxGeometry(1.15, 0.06, 0.55));
  const boardGeo = track(new THREE.BoxGeometry(0.95, 0.95, 0.04));

  for (const [tx, ty, tz] of [
    [-4.5, QUAY_Y, -14.5],
    [2.8, QUAY_Y, -19.5],
    [-6.2, QUAY_Y, -32.5],
    [22.5, OVERPASS_Y, -14.0],
    [28.5, OVERPASS_Y, -32.0],
    [-10.0, QUAY_Y, -71.5],
    [11.0, QUAY_Y, -71.5],
    [-33.0, QUAY_Y, -20.0],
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
    targetMeta.set(board, {
      mesh: board,
      kind: 'bullseye',
      distanceM: Math.abs(tz),
      baseRotX: 0,
      hitTilt: 0,
    });
  }

  const targetPostGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 1.35, 12));
  const basePlateGeo = track(new THREE.BoxGeometry(0.45, 0.05, 0.45));
  const discGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24));
  discGeo.rotateX(Math.PI / 2);

  for (const [px, py, pz] of [
    [4.2, 0, -5.5],
    [-7.5, 0, -7.5],
    [1.0, QUAY_Y, -26.5],
    [-38.5, BALC_Y, -22.0],
    [26.0, OVERPASS_Y, -25.5],
    [-4.2, train1Top, -49.0],
    [46.5, QUAY_Y, -32.0],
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

      waterCausticTex.offset.x = (elapsed * 0.025) % 1;
      waterCausticTex.offset.y = (elapsed * 0.04) % 1;
      waterfallTex.offset.y = -(elapsed * 1.85) % 1;

      const signPulse = 1 + Math.sin(elapsed * 2.4) * 0.14;
      signRipple.scale.set(signPulse, signPulse, 1);

      for (const wf of waterfalls) {
        const pulse = 0.88 + Math.sin(elapsed * 5.2 + wf.phase) * 0.16;
        wf.ring.scale.set(pulse, pulse, 1);
      }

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
