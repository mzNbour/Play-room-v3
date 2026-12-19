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

function makeDesertFlagstoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(7011);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8b6142';
  ctx.fillRect(0, 0, 512, 512);

  const tileSize = 64;
  for (let row = 0; row < 8; row++) {
    const rowOff = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const x = col * tileSize + rowOff + (rng() - 0.5) * 4;
      const y = row * tileSize + (rng() - 0.5) * 4;
      const r = 132 + Math.floor(rng() * 36);
      const g = 88 + Math.floor(rng() * 26);
      const b = 58 + Math.floor(rng() * 20);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 3, y + 3, tileSize - 6, tileSize - 6);

      ctx.strokeStyle = 'rgba(54, 34, 21, 0.48)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3, tileSize - 6, tileSize - 6);
    }
  }

  for (let i = 0; i < 36; i++) {
    const gx = rng() * 512;
    const gy = rng() * 512;
    const rad = 18 + rng() * 44;
    const grad = ctx.createRadialGradient(gx, gy, 4, gx, gy, rad);
    grad.addColorStop(0, 'rgba(208, 166, 118, 0.34)');
    grad.addColorStop(1, 'rgba(208, 166, 118, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  for (let i = 0; i < 7500; i++) {
    ctx.fillStyle = rng() > 0.45 ? 'rgba(60, 36, 22, 0.22)' : 'rgba(222, 184, 138, 0.16)';
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeAdobePlasterTexture(
  baseHex: string,
  warmAccentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const rng = createSeededRng(8123);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 42; i++) {
    const cx = rng() * 512;
    const cy = rng() * 512;
    const rad = 24 + rng() * 68;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, warmAccentHex);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  ctx.globalAlpha = 1;

  const bottomGrad = ctx.createLinearGradient(0, 340, 0, 512);
  bottomGrad.addColorStop(0, 'rgba(116, 74, 46, 0)');
  bottomGrad.addColorStop(1, 'rgba(108, 66, 40, 0.42)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, 340, 512, 172);

  ctx.strokeStyle = 'rgba(72, 46, 28, 0.42)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let x = rng() * 512;
    let y = rng() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 65;
      y += (rng() - 0.3) * 58;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 5500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(245, 224, 190, 0.14)' : 'rgba(78, 50, 30, 0.16)';
    ctx.fillRect(rng() * 512, rng() * 512, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSandstoneBrickTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(9044);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5e4431';
  ctx.fillRect(0, 0, 512, 512);

  const rowH = 32;
  for (let row = 0; row < 16; row++) {
    const y = row * rowH;
    let x = row % 2 === 0 ? 0 : -28;
    while (x < 512) {
      const w = 44 + Math.floor(rng() * 32);
      const tone = rng();
      const baseR = tone > 0.6 ? 214 : tone > 0.25 ? 194 : 168;
      const baseG = tone > 0.6 ? 192 : tone > 0.25 ? 168 : 138;
      const baseB = tone > 0.6 ? 160 : tone > 0.25 ? 132 : 104;
      ctx.fillStyle = `rgb(${baseR + Math.floor((rng() - 0.5) * 18)},${baseG + Math.floor((rng() - 0.5) * 16)},${baseB + Math.floor((rng() - 0.5) * 14)})`;
      ctx.fillRect(x + 2, y + 2, w - 4, rowH - 4);

      ctx.fillStyle = 'rgba(248, 234, 210, 0.24)';
      ctx.fillRect(x + 2, y + 2, w - 4, 3);
      x += w;
    }
  }

  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(65, 42, 26, 0.16)' : 'rgba(245, 228, 200, 0.12)';
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeWeatheredTimberTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(3412);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4e3320';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 75; i++) {
    const y = (i / 75) * 256;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(116, 78, 48, 0.35)' : 'rgba(34, 20, 12, 0.42)';
    ctx.lineWidth = 1 + rng() * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + i) * 3);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSlattedShutterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(4115);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7b5336';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#c8c4c2';
  ctx.fillRect(18, 18, 220, 476);

  for (let x = 26; x < 236; x += 16) {
    ctx.fillStyle = 'rgba(72, 66, 62, 0.34)';
    ctx.fillRect(x, 18, 3, 476);
    ctx.fillStyle = 'rgba(255, 252, 248, 0.22)';
    ctx.fillRect(x + 3, 18, 2, 476);
  }

  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(14, 244, 228, 20);
  ctx.fillRect(120, 14, 16, 484);

  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = 'rgba(92, 66, 44, 0.14)';
    ctx.fillRect(rng() * 256, rng() * 512, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeWickerBasketTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7a492c';
  ctx.fillRect(0, 0, 256, 256);

  const step = 16;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const alt = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = alt ? '#985c39' : '#653a20';
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctx.fillStyle = 'rgba(40, 22, 12, 0.45)';
      ctx.fillRect(x, y + step - 2, step, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeDesertSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const rng = createSeededRng(5209);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d4a672';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 6) {
    ctx.strokeStyle = y % 12 === 0 ? 'rgba(232, 194, 145, 0.34)' : 'rgba(166, 118, 72, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.025 + y * 0.06) * 4);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(246, 214, 170, 0.16)' : 'rgba(138, 96, 56, 0.14)';
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDesertStage(maxAnisotropy: number): RangeStage {
  const group = new THREE.Group();
  const shootables: THREE.Object3D[] = [];
  const colliders: StageCollider[] = [];
  const surfaces: WalkableSurface[] = [];
  // Tight, narrow Valorant-style 3-lane corridor map: x in [-30, +30], z in [-86, +12]
  const bounds: StageBounds = { minX: -30, maxX: 30, minZ: -86, maxZ: 12 };
  const targetMeta = new Map<THREE.Object3D, ShootableTarget>();
  const animatedPlates: ShootableTarget[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const addColliderBox = (
    cx: number,
    minY: number,
    maxY: number,
    cz: number,
    w: number,
    d: number,
    yaw?: number,
    radius?: number
  ) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY,
      maxY,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      ...(yaw ? { yaw } : {}),
      ...(radius ? { radius } : {}),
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
    surfaces.push({
      minX,
      maxX,
      minZ,
      maxZ,
      maxY: y,
      ...(yaw ? { yaw } : {}),
      yAt: () => y,
    });
  };

  // Materials (100% pure sandstone, mudbrick, timber, fabric, and desert flora — no vehicles)
  const flagstoneTex = track(makeDesertFlagstoneTexture(maxAnisotropy));
  const courtyardFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: flagstoneTex,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const sandTex = track(makeDesertSandTexture(maxAnisotropy));
  const desertSandMat = track(
    new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const adobeWarmTex = track(makeAdobePlasterTexture('#cca06e', '#e2bc8c', maxAnisotropy));
  const adobeWarmMat = track(
    new THREE.MeshStandardMaterial({
      map: adobeWarmTex,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  const adobePaleTex = track(makeAdobePlasterTexture('#d8c29e', '#efe0c2', maxAnisotropy));
  const adobePaleMat = track(
    new THREE.MeshStandardMaterial({
      map: adobePaleTex,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const sandstoneBrickTex = track(makeSandstoneBrickTexture(maxAnisotropy));
  const sandstoneBrickMat = track(
    new THREE.MeshStandardMaterial({
      map: sandstoneBrickTex,
      roughness: 0.91,
      metalness: 0.03,
    })
  );

  const rubbleStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcab698,
      roughness: 0.93,
      metalness: 0.02,
    })
  );

  const erodedTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9b714e,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const timberTex = track(makeWeatheredTimberTexture(maxAnisotropy));
  const timberMat = track(
    new THREE.MeshStandardMaterial({
      map: timberTex,
      roughness: 0.88,
      metalness: 0.03,
    })
  );

  const darkBeamMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x452c1b,
      roughness: 0.9,
      metalness: 0.04,
    })
  );

  const shutterTex = track(makeSlattedShutterTexture(maxAnisotropy));
  const shutterMat = track(
    new THREE.MeshStandardMaterial({
      map: shutterTex,
      roughness: 0.82,
      metalness: 0.05,
    })
  );

  const wickerTex = track(makeWickerBasketTexture(maxAnisotropy));
  const wickerMat = track(
    new THREE.MeshStandardMaterial({
      map: wickerTex,
      roughness: 0.94,
      metalness: 0.01,
    })
  );

  const sandbagMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb59c72,
      roughness: 0.95,
      metalness: 0.01,
    })
  );

  // Enhance desert ruins sandstone, adobe, masonry, and ground with AI-generated seamless PBR maps
  applyAiSurface(courtyardFloorMat, 'adobe', {
    worldTileMeters: 3.8,
    normalScale: 1.08,
    maxAnisotropy,
    tintColor: 0xe6cda6,
    roughness: 1.0,
    contactAo: false,
    macroVariation: 0.13,
    trackTex: track,
  });
  applyAiSurface(desertSandMat, 'adobe', {
    repeatX: 48,
    repeatY: 48,
    normalScale: 0.92,
    maxAnisotropy,
    tintColor: 0xe8c48d,
    roughness: 1.0,
    contactAo: false,
    macroVariation: 0.14,
    trackTex: track,
  });
  applyAiSurface(adobeWarmMat, 'adobe', {
    worldTileMeters: 3.4,
    normalScale: 1.25,
    maxAnisotropy,
    tintColor: 0xdca974,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(adobePaleMat, 'adobe', {
    worldTileMeters: 3.4,
    normalScale: 1.18,
    maxAnisotropy,
    tintColor: 0xe8d2ad,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(sandstoneBrickMat, 'masonry', {
    worldTileMeters: 2.8,
    normalScale: 1.48,
    maxAnisotropy,
    tintColor: 0xdeb98a,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(rubbleStoneMat, 'masonry', {
    repeatX: 2,
    repeatY: 2,
    normalScale: 1.38,
    maxAnisotropy,
    tintColor: 0xd8c19e,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(erodedTrimMat, 'adobe', {
    worldTileMeters: 2.6,
    normalScale: 1.18,
    maxAnisotropy,
    tintColor: 0xb2825a,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(sandbagMat, 'adobe', {
    worldTileMeters: 1.8,
    normalScale: 1.05,
    maxAnisotropy,
    tintColor: 0xcab082,
    roughness: 1.0,
    trackTex: track,
  });

  const canopyTerracottaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa6492e,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const canopySaffronMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc98a32,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const scrubMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5b522c,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const dummy = new THREE.Object3D();

  const addBox = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    options?: {
      collide?: boolean;
      walkable?: boolean;
      shootable?: boolean;
      yaw?: number;
      castShadow?: boolean;
    }
  ): THREE.Mesh => {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    if (options?.yaw) mesh.rotation.y = options.yaw;
    mesh.castShadow = options?.castShadow ?? true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (options?.shootable !== false) {
      shootables.push(mesh);
    }
    if (options?.collide !== false) {
      addColliderBox(cx, cy - h / 2, cy + h / 2, cz, w, d, options?.yaw);
    }
    if (options?.walkable) {
      addFlatSurface(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, cy + h / 2, options?.yaw);
    }
    return mesh;
  };

  const addCorridorWall = (
    x: number,
    z: number,
    w: number,
    d: number,
    baseH = 4.6,
    topVariation = 0.9,
    mat: THREE.Material = adobeWarmMat
  ) => {
    addBox(x, baseH / 2, z, w, baseH, d, mat, {
      collide: true,
      walkable: false,
      shootable: true,
    });
    if (topVariation > 0.2) {
      const longAlongX = w >= d;
      const cw = longAlongX ? w * 0.44 : w * 0.92;
      const cd = longAlongX ? d * 0.92 : d * 0.44;
      const off = (longAlongX ? w : d) * 0.22;
      addBox(
        x + (longAlongX ? -off : 0),
        baseH + topVariation * 0.48,
        z + (longAlongX ? 0 : -off),
        cw,
        topVariation,
        cd,
        adobePaleMat,
        { collide: false, shootable: true }
      );
    }
  };

  const addArchwayWall = (
    cx: number,
    cz: number,
    totalWidth: number,
    thickness: number,
    openWidth: number,
    openHeight: number,
    wallHeight: number,
    axis: 'x' | 'z'
  ) => {
    const pierW = Math.max(0.8, (totalWidth - openWidth) / 2);
    const halfOffset = openWidth / 2 + pierW / 2;
    const lintelH = Math.max(0.8, wallHeight - openHeight);

    const buildPier = (sign: -1 | 1) => {
      const px = cx + (axis === 'x' ? sign * halfOffset : 0);
      const pz = cz + (axis === 'z' ? sign * halfOffset : 0);
      const w = axis === 'x' ? pierW : thickness;
      const d = axis === 'x' ? thickness : pierW;
      addBox(px, wallHeight / 2, pz, w, wallHeight, d, adobeWarmMat, {
        collide: true,
        shootable: true,
      });

      const innerEdge = openWidth / 2 + 0.14;
      const ix = cx + (axis === 'x' ? sign * innerEdge : 0);
      const iz = cz + (axis === 'z' ? sign * innerEdge : 0);
      for (let s = 0; s < 4; s++) {
        const sy = 0.45 + s * 0.78;
        const bw = axis === 'x' ? 0.42 : thickness * 1.1;
        const bd = axis === 'x' ? thickness * 1.1 : 0.42;
        addBox(ix, sy, iz, bw, 0.5, bd, sandstoneBrickMat, {
          collide: false,
          shootable: true,
        });
      }
    };

    buildPier(-1);
    buildPier(1);

    const lw = axis === 'x' ? openWidth + 0.5 : thickness;
    const ld = axis === 'x' ? thickness : openWidth + 0.5;
    addBox(cx, openHeight + lintelH / 2, cz, lw, lintelH, ld, adobePaleMat, {
      collide: true,
      shootable: true,
    });
    const beamW = axis === 'x' ? openWidth + 1.0 : 0.22;
    const beamD = axis === 'x' ? 0.22 : openWidth + 1.0;
    addBox(cx, openHeight + 0.14, cz, beamW, 0.22, beamD, darkBeamMat, {
      collide: false,
      shootable: true,
    });
  };

  const addStaircase = (
    startX: number,
    startZ: number,
    dirX: number,
    dirZ: number,
    width: number,
    runLen: number,
    y0: number,
    y1: number,
    steps = 10
  ) => {
    const stepH = (y1 - y0) / steps;
    const stepRun = runLen / steps;
    const alongX = Math.abs(dirX) > Math.abs(dirZ);

    for (let i = 0; i < steps; i++) {
      const frac = (i + 0.5) / steps;
      const sx = startX + dirX * runLen * frac;
      const sz = startZ + dirZ * runLen * frac;
      const sy = y0 + (i + 1) * stepH;
      const w = alongX ? stepRun + 0.08 : width;
      const d = alongX ? width : stepRun + 0.08;
      addBox(sx, sy / 2, sz, w, sy, d, sandstoneBrickMat, {
        collide: false,
        walkable: false,
        shootable: true,
      });
    }

    const minX = Math.min(startX, startX + dirX * runLen) - (alongX ? 0 : width / 2);
    const maxX = Math.max(startX, startX + dirX * runLen) + (alongX ? 0 : width / 2);
    const minZ = Math.min(startZ, startZ + dirZ * runLen) - (alongX ? width / 2 : 0);
    const maxZ = Math.max(startZ, startZ + dirZ * runLen) + (alongX ? width / 2 : 0);

    surfaces.push({
      minX,
      maxX,
      minZ,
      maxZ,
      maxY: y1,
      yAt: (px: number, pz: number) => {
        const t = alongX
          ? THREE.MathUtils.clamp((px - startX) / (dirX * runLen), 0, 1)
          : THREE.MathUtils.clamp((pz - startZ) / (dirZ * runLen), 0, 1);
        return y0 + t * (y1 - y0);
      },
    });
  };

  const pergolaBeams: Array<{ x: number; y: number; z: number; len: number; yaw: number; r: number }> = [];
  const queuePergola = (
    cx: number,
    y: number,
    cz: number,
    spanW: number,
    spanD: number,
    raftersAlongX: boolean,
    spacing = 0.54
  ) => {
    const mainLen = raftersAlongX ? spanD : spanW;
    const rafterLen = raftersAlongX ? spanW : spanD;
    const bearerOffset = (raftersAlongX ? spanW : spanD) * 0.38;
    for (const sign of [-1, 1]) {
      pergolaBeams.push({
        x: cx + (raftersAlongX ? sign * bearerOffset : 0),
        y: y - 0.14,
        z: cz + (raftersAlongX ? 0 : sign * bearerOffset),
        len: mainLen + 0.35,
        yaw: raftersAlongX ? 0 : Math.PI / 2,
        r: 0.1,
      });
    }
    const count = Math.max(4, Math.floor(mainLen / spacing));
    for (let i = 0; i <= count; i++) {
      const t = (i / count - 0.5) * mainLen;
      pergolaBeams.push({
        x: cx + (raftersAlongX ? 0 : t),
        y: y + 0.04,
        z: cz + (raftersAlongX ? t : 0),
        len: rafterLen + 0.3,
        yaw: raftersAlongX ? Math.PI / 2 : 0,
        r: 0.07,
      });
    }
  };

  // 1. Desert Ground & Distant Dunes
  const desertFloorGeo = track(new THREE.PlaneGeometry(400, 400));
  desertFloorGeo.rotateX(-Math.PI / 2);
  const desertFloor = new THREE.Mesh(desertFloorGeo, desertSandMat);
  desertFloor.position.set(0, -0.04, -37);
  desertFloor.receiveShadow = true;
  group.add(desertFloor);

  const plazaFloorGeo = track(new THREE.PlaneGeometry(64, 102));
  plazaFloorGeo.rotateX(-Math.PI / 2);
  const plazaFloor = new THREE.Mesh(plazaFloorGeo, courtyardFloorMat);
  plazaFloor.position.set(0, 0, -37);
  plazaFloor.receiveShadow = true;
  group.add(plazaFloor);
  shootables.push(plazaFloor);

  const duneRng = createSeededRng(2026);
  const duneGeo = track(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const dPos = duneGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < dPos.count; i++) {
    const px = dPos.getX(i);
    const py = dPos.getY(i);
    const pz = dPos.getZ(i);
    const ridge = Math.sin(px * 3.1 + pz * 1.9) * 0.06 + Math.cos(px * 5.2 - pz * 2.4) * 0.025;
    dPos.setY(i, Math.max(0, py + ridge * py));
  }
  duneGeo.computeVertexNormals();
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = 76 + duneRng() * 52;
    const dx = Math.cos(angle) * dist;
    const dz = -37 + Math.sin(angle) * dist;
    const rad = 28 + duneRng() * 30;
    const h = 11 + duneRng() * 18;
    const dune = new THREE.Mesh(duneGeo, i % 3 === 0 ? adobeWarmMat : desertSandMat);
    dune.position.set(dx, -0.8, dz);
    dune.scale.set(rad, h, rad * (0.75 + duneRng() * 0.55));
    dune.rotation.y = duneRng() * Math.PI;
    dune.receiveShadow = true;
    group.add(dune);
  }

  // 2. Tight Outer Perimeter Walls (x = +-30.8, z = +12.8 / -86.8)
  addCorridorWall(0, 12.8, 63, 1.5, 4.8, 1.0, adobeWarmMat);
  addCorridorWall(0, -86.8, 63, 1.5, 4.8, 1.0, adobeWarmMat);
  addCorridorWall(-30.8, -37, 1.5, 101, 4.8, 1.1, adobeWarmMat);
  addCorridorWall(30.8, -37, 1.5, 101, 4.8, 1.1, adobePaleMat);

  // =========================================================================
  // 3. TIGHT NARROW CORRIDOR ARCHITECTURE (Valorant 3-Lane Kasbah Ruins)
  // =========================================================================
  // - MID LANE (x = -4.4 .. +4.4, split into twin ~3.1m tight corridors!)
  // - WEST LANE (x = -30.0 .. -14.8, A-Main 3.0m dogleg corridor + A-Short 3.2m tunnel -> A-Site)
  // - EAST LANE (x = +14.8 .. +30.0, B-Main 3.0m dogleg corridor + B-Tunnel 3.2m tunnel -> B-Site)
  // - Thick 10.4m structural mudbrick blocks (x = +-9.6) pierced by narrow 2.8m-3.0m connector tunnels!

  // --- A. MASSIVE CORRIDOR DIVIDER BLOCKS (x = +-9.6, width 10.4 => x = +-4.4 .. +-14.8) ---
  // South Divider Blocks (z = -17.0 .. +4.0)
  addCorridorWall(-9.6, -6.5, 10.4, 21.0, 4.8, 1.2, adobeWarmMat);
  addCorridorWall(9.6, -6.5, 10.4, 21.0, 4.8, 1.2, adobePaleMat);

  // Middle Divider Blocks (z = -39.5 .. -26.8, stops South of z = -42 skybridge)
  addCorridorWall(-9.6, -33.15, 10.4, 12.7, 4.8, 1.1, adobePaleMat);
  addCorridorWall(9.6, -33.15, 10.4, 12.7, 4.8, 1.1, adobeWarmMat);

  // North Site Divider Blocks (z = -61.5 .. -44.5, North of z = -42 skybridge)
  addCorridorWall(-9.6, -53.0, 10.4, 17.0, 4.8, 1.0, adobeWarmMat);
  addCorridorWall(9.6, -53.0, 10.4, 17.0, 4.8, 1.0, adobePaleMat);

  // Narrow Enclosed Connector Tunnels (2.8m-3.0m wide) linking Mid <-> West & East:
  // South Connector Tunnels at z = -21.9 (z = -26.8 .. -17.0)
  addArchwayWall(-9.6, -21.9, 9.8, 10.4, 2.8, 3.3, 4.8, 'z');
  addArchwayWall(9.6, -21.9, 9.8, 10.4, 2.8, 3.3, 4.8, 'z');
  // North Connector Tunnels at z = -66.5 (z = -71.5 .. -61.5)
  addArchwayWall(-9.6, -66.5, 10.0, 10.4, 3.0, 3.4, 4.8, 'z');
  addArchwayWall(9.6, -66.5, 10.0, 10.4, 3.0, 3.4, 4.8, 'z');

  // Pergolas shading Skybridge Cross-Corridors at z = -42.0
  queuePergola(-9.6, 4.9, -42.0, 10.0, 4.8, false, 0.54);
  queuePergola(9.6, 4.9, -42.0, 10.0, 4.8, false, 0.54);

  // --- B. TIGHT MID LANE (x = -4.4 .. +4.4, Split into 3.0m peek lanes by Sandstone Monoliths) ---
  // Narrow South Mid Archway (openWidth = 3.2m)
  addArchwayWall(0, -12.0, 8.8, 1.25, 3.2, 3.5, 5.1, 'x');

  // Slatted timber pergola overhead in South Mid Courtyard (casts crisp striped shadows onto flagstones!)
  queuePergola(-1.4, 3.9, -4.5, 5.8, 11.5, true, 0.48);
  queuePergola(1.8, 4.05, -6.5, 5.0, 6.8, true, 0.52);

  // Right wall shuttered window frame on East wall of South Mid
  const rightShutter = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 2.25, 1.55)), shutterMat);
  rightShutter.position.set(4.32, 1.85, -4.5);
  rightShutter.castShadow = true;
  rightShutter.receiveShadow = true;
  group.add(rightShutter);
  shootables.push(rightShutter);

  // Timber vertical support posts & tie beams framing the narrow South Courtyard
  for (const [px, pz, ph] of [
    [4.2, -10.5, 4.0],
    [4.2, -1.5, 4.0],
    [4.2, 3.2, 4.0],
    [-4.2, -10.5, 3.95],
    [-4.2, -1.5, 3.95],
    [-4.2, 3.2, 3.95],
  ]) {
    addBox(px, ph / 2, pz, 0.2, ph, 0.2, darkBeamMat, { collide: false, shootable: true });
  }
  addBox(4.2, 3.85, -3.5, 0.2, 0.2, 15.0, darkBeamMat, { collide: false, shootable: true });
  addBox(-4.2, 3.75, -3.5, 0.2, 0.2, 15.0, darkBeamMat, { collide: false, shootable: true });

  // Foreground Left Woven Wicker Storage Bins
  addBox(-3.7, 0.52, 2.5, 1.0, 1.04, 1.15, wickerMat, { collide: true, walkable: true, shootable: true });
  addBox(-3.7, 1.08, 2.5, 1.08, 0.1, 1.24, erodedTrimMat, { collide: false, shootable: true });
  addBox(-3.75, 0.4, 1.0, 0.85, 0.8, 0.85, wickerMat, { collide: true, walkable: true, shootable: true });

  // Exposed sandstone masonry rib & low rubble ledge on Right Courtyard wall
  addBox(3.75, 2.25, 1.4, 1.05, 4.5, 1.15, sandstoneBrickMat, { collide: true, shootable: true });
  addBox(2.85, 0.38, 1.5, 1.35, 0.76, 1.15, rubbleStoneMat, { collide: true, walkable: true, shootable: true });
  addBox(-3.8, 1.85, -1.8, 0.95, 3.7, 1.0, sandstoneBrickMat, { collide: true, shootable: true });

  // Central Mid Sandstone Ruin Pillar & Dry Fountain Basin (replaces vehicle; splits Mid into two 3.0m narrow lanes!)
  addBox(0, 2.25, -28.5, 2.4, 4.5, 4.2, sandstoneBrickMat, {
    collide: true,
    walkable: false,
    shootable: true,
  });
  addBox(0, 0.42, -25.8, 2.8, 0.84, 1.2, rubbleStoneMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addBox(0, 0.42, -31.2, 2.8, 0.84, 1.2, rubbleStoneMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });

  // Mid-North Choke Archway & Split Pillar (z = -54 & z = -64, leaving ~3.0m side corridors!)
  addArchwayWall(0, -54.0, 8.8, 1.2, 3.1, 3.4, 4.8, 'x');
  addBox(0, 2.2, -64.5, 2.4, 4.4, 3.6, adobePaleMat, { collide: true, shootable: true });
  queuePergola(0, 3.9, -59.5, 8.2, 9.0, true, 0.54);

  // Mid Elevated Wooden Catwalk Bridge connecting A-Hookah & B-Window across Mid (z = -42, y = 2.8)
  const CATWALK_Y = 2.8;
  addBox(0, CATWALK_Y - 0.15, -42.0, 29.2, 0.3, 2.8, timberMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addBox(0, CATWALK_Y + 0.45, -40.75, 8.8, 0.9, 0.26, darkBeamMat, {
    collide: true,
    shootable: true,
  });
  addBox(0, CATWALK_Y + 0.45, -43.25, 8.8, 0.9, 0.26, darkBeamMat, {
    collide: true,
    shootable: true,
  });

  // --- C. TIGHT WEST LANE (A-MAIN 3.0m Dogleg & A-SHORT/HOOKAH -> A-SITE) ---
  // Internal spine separating A-Main (x = -30..-23.5) from A-Short (x = -21.3..-14.8)
  addCorridorWall(-22.4, -14.0, 2.2, 30.0, 4.6, 1.0, adobeWarmMat);
  // Tight dogleg baffles inside A-Main (forces 3.0m narrow zig-zag peeks!)
  addCorridorWall(-28.1, -10.5, 3.8, 2.0, 4.4, 0.8, sandstoneBrickMat);
  addCorridorWall(-25.4, -22.5, 3.8, 2.0, 4.4, 0.9, adobePaleMat);
  addCorridorWall(-28.1, -34.0, 3.6, 2.0, 4.4, 0.8, adobeWarmMat);

  // Covered wooden roof / pergola over narrow A-Short Hookah Corridor
  queuePergola(-18.0, 3.8, -14.5, 6.2, 19.0, true, 0.56);
  addBox(-14.95, 1.85, -15.5, 0.18, 2.2, 1.55, shutterMat, { collide: false, shootable: true });

  // Elevated A-Hookah Balcony Platform (x = -18.0, z = -43.5..-33.5, y = 2.8) + Tight 3.0m Stairs!
  addBox(-18.0, CATWALK_Y - 0.16, -38.5, 6.2, 0.32, 10.0, timberMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addStaircase(-18.0, -28.0, 0, -1, 3.0, 5.5, 0, CATWALK_Y, 10);

  // A-Site Choke Archway (z = -45.5) & Hookah Drop Window
  addArchwayWall(-26.8, -45.5, 6.8, 1.2, 2.9, 3.4, 4.8, 'x');
  addCorridorWall(-20.4, -45.5, 2.0, 1.2, 4.8, 0.8, adobeWarmMat);
  addCorridorWall(-15.6, -45.5, 2.0, 1.2, 4.8, 0.8, adobeWarmMat);

  // Tight A-Site Interior Cover (x = -30..-14.8, z = -46..-70.5) — 3.0m-3.6m lanes around pillars
  addBox(-22.4, 1.85, -57.5, 3.2, 3.7, 3.2, sandstoneBrickMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addBox(-18.2, 0.65, -53.5, 1.9, 1.3, 1.8, timberMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addBox(-27.0, 0.65, -61.5, 2.1, 1.3, 1.8, sandstoneBrickMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addArchwayWall(-22.4, -71.0, 15.2, 1.2, 3.4, 3.5, 4.8, 'x');

  // --- D. TIGHT EAST LANE (B-MAIN 3.0m Dogleg & B-TUNNEL -> B-SITE) ---
  addCorridorWall(22.4, -14.0, 2.2, 30.0, 4.6, 1.0, adobePaleMat);
  addCorridorWall(28.1, -10.5, 3.8, 2.0, 4.4, 0.8, sandstoneBrickMat);
  addCorridorWall(25.4, -22.5, 3.8, 2.0, 4.4, 0.9, adobeWarmMat);
  addCorridorWall(28.1, -34.0, 3.6, 2.0, 4.4, 0.8, adobePaleMat);

  queuePergola(18.0, 3.8, -14.5, 6.2, 19.0, true, 0.56);
  addBox(14.95, 1.85, -15.5, 0.18, 2.2, 1.55, shutterMat, { collide: false, shootable: true });

  addBox(18.0, CATWALK_Y - 0.16, -38.5, 6.2, 0.32, 10.0, timberMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addStaircase(18.0, -28.0, 0, -1, 3.0, 5.5, 0, CATWALK_Y, 10);

  addArchwayWall(26.8, -45.5, 6.8, 1.2, 2.9, 3.4, 4.8, 'x');
  addCorridorWall(20.4, -45.5, 2.0, 1.2, 4.8, 0.8, adobePaleMat);
  addCorridorWall(15.6, -45.5, 2.0, 1.2, 4.8, 0.8, adobePaleMat);

  addBox(22.4, 1.85, -57.5, 3.2, 3.7, 3.2, adobeWarmMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addBox(18.2, 0.65, -61.5, 1.9, 1.3, 1.8, sandstoneBrickMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addBox(27.0, 0.65, -53.5, 2.1, 1.3, 1.8, timberMat, {
    collide: true,
    walkable: true,
    shootable: true,
  });
  addArchwayWall(22.4, -71.0, 15.2, 1.2, 3.4, 3.5, 4.8, 'x');

  // --- E. SOUTH & NORTH SPAWN CORRIDOR COVER & MARKET STALL AWNINGS ---
  for (const side of [-1, 1] as const) {
    // South Base Corridor corner cover & baffles
    addBox(side * 12.2, 0.62, 8.2, 2.2, 1.24, 1.3, sandstoneBrickMat, {
      collide: true,
      walkable: true,
      shootable: true,
    });
    addBox(side * 22.0, 1.35, 7.8, 2.0, 2.7, 2.0, adobePaleMat, {
      collide: true,
      walkable: true,
      shootable: true,
    });
    // North Base Corridor corner cover blocks
    addBox(side * 12.2, 0.65, -78.5, 2.2, 1.3, 1.3, sandstoneBrickMat, {
      collide: true,
      walkable: true,
      shootable: true,
    });
    addBox(side * 22.0, 1.35, -79.2, 2.0, 2.7, 2.0, adobeWarmMat, {
      collide: true,
      walkable: true,
      shootable: true,
    });

    // Corridor Market Canopy Awnings
    for (const [mx, mz, mat] of [
      [side * 17.5, 7.6, canopyTerracottaMat],
      [side * 27.6, -50.5, canopySaffronMat],
      [side * 17.2, -77.5, canopyTerracottaMat],
    ] as const) {
      addBox(mx, 0.5, mz, 2.0, 1.0, 1.1, timberMat, {
        collide: true,
        walkable: true,
        shootable: true,
      });
      const awning = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.08, 1.8)), mat);
      awning.position.set(mx, 2.7, mz);
      awning.rotation.x = 0.16;
      awning.castShadow = true;
      awning.receiveShadow = true;
      group.add(awning);
      shootables.push(awning);
    }
  }

  // 4. Instanced Timber Pergola Rafters
  if (pergolaBeams.length > 0) {
    const beamGeo = track(new THREE.CylinderGeometry(1, 1, 1, 12));
    beamGeo.rotateX(Math.PI / 2);
    const beamInst = new THREE.InstancedMesh(beamGeo, darkBeamMat, pergolaBeams.length);
    beamInst.castShadow = true;
    beamInst.receiveShadow = true;
    pergolaBeams.forEach((b, idx) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.yaw, 0);
      dummy.scale.set(b.r, b.r, b.len);
      dummy.updateMatrix();
      beamInst.setMatrixAt(idx, dummy.matrix);
    });
    beamInst.instanceMatrix.needsUpdate = true;
    beamInst.computeBoundingSphere();
    group.add(beamInst);
    shootables.push(beamInst);
  }

  // 5. Instanced Sandbag Corner Cover inside Corridors
  const sandGeo = track(new THREE.BoxGeometry(0.72, 0.26, 0.4));
  const sandPositions: Array<[number, number, number, number]> = [];
  for (const [sx, sy, sz, rot] of [
    [-2.4, 0, -16.5, 0.24],
    [2.4, 0, -16.5, -0.24],
    [-2.5, 0, -48.0, -0.2],
    [2.5, 0, -48.0, 0.2],
    [0, CATWALK_Y, -41.4, 0.06],
    [-16.2, 0, -61.0, 0.28],
    [16.2, 0, -61.0, -0.28],
    [0, 0, -73.8, 0],
  ] as const) {
    for (let r = 0; r < 3; r++) {
      for (let c = -1; c <= 1; c++) {
        const off = c * 0.7 + (r % 2 === 1 ? 0.08 : 0);
        sandPositions.push([
          sx + off * Math.cos(rot),
          sy + 0.13 + r * 0.25,
          sz - off * Math.sin(rot),
          rot,
        ]);
      }
    }
    addColliderBox(sx, sy, sy + 0.82, sz, 2.15, 0.44, rot);
    addFlatSurface(sx - 1.08, sx + 1.08, sz - 0.22, sz + 0.22, sy + 0.82, rot);
  }
  const sandInst = new THREE.InstancedMesh(sandGeo, sandbagMat, sandPositions.length);
  sandInst.castShadow = true;
  sandInst.receiveShadow = true;
  sandPositions.forEach(([bx, by, bz, ry], idx) => {
    dummy.position.set(bx, by, bz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    sandInst.setMatrixAt(idx, dummy.matrix);
  });
  sandInst.instanceMatrix.needsUpdate = true;
  sandInst.computeBoundingSphere();
  group.add(sandInst);
  shootables.push(sandInst);

  // 6. Instanced Fallen Rubble Stones & Desert Scrub
  const stoneRng = createSeededRng(4242);
  const stoneGeo = track(new THREE.BoxGeometry(0.4, 0.22, 0.3));
  const stoneMatrices: THREE.Matrix4[] = [];
  const stoneAnchors: Array<[number, number, number]> = [
    [-3.6, 0.11, 1.4],
    [3.4, 0.11, -2.5],
    [-2.0, 0.11, -10.8],
    [2.0, 0.11, -10.8],
    [-24.2, 0.11, -16.5],
    [24.2, 0.11, -16.5],
    [-19.5, 0.11, -50.5],
    [19.5, 0.11, -50.5],
  ];
  for (const [ax, ay, az] of stoneAnchors) {
    for (let k = 0; k < 4; k++) {
      dummy.position.set(
        ax + (stoneRng() - 0.5) * 1.4,
        ay + (k % 2) * 0.09,
        az + (stoneRng() - 0.5) * 1.4
      );
      dummy.rotation.set((stoneRng() - 0.5) * 0.16, stoneRng() * Math.PI, (stoneRng() - 0.5) * 0.16);
      dummy.scale.set(0.8 + stoneRng() * 0.55, 0.7 + stoneRng() * 0.55, 0.8 + stoneRng() * 0.55);
      dummy.updateMatrix();
      stoneMatrices.push(dummy.matrix.clone());
    }
  }
  const stoneInst = new THREE.InstancedMesh(stoneGeo, rubbleStoneMat, stoneMatrices.length);
  stoneInst.castShadow = true;
  stoneInst.receiveShadow = true;
  stoneMatrices.forEach((m, i) => stoneInst.setMatrixAt(i, m));
  stoneInst.instanceMatrix.needsUpdate = true;
  stoneInst.computeBoundingSphere();
  group.add(stoneInst);

  const scrubGeo = track(new THREE.DodecahedronGeometry(0.26, 1));
  const scrubSpots: Array<[number, number]> = [
    [-1.4, 0.8],
    [3.1, -5.8],
    [-3.6, -8.2],
    [-29.0, -5.5],
    [29.0, -5.5],
    [-16.0, -65.0],
    [16.0, -65.0],
    [3.6, -69.0],
  ];
  const scrubInst = new THREE.InstancedMesh(scrubGeo, scrubMat, scrubSpots.length * 3);
  scrubInst.castShadow = false;
  scrubInst.receiveShadow = true;
  let sIdx = 0;
  for (const [sx, sz] of scrubSpots) {
    for (let j = 0; j < 3; j++) {
      dummy.position.set(sx + (j - 1) * 0.28, 0.11, sz + ((j % 2) - 0.5) * 0.26);
      dummy.rotation.set(0.2, j * 1.1, 0.15);
      dummy.scale.set(1.15, 0.58, 1.05);
      dummy.updateMatrix();
      scrubInst.setMatrixAt(sIdx++, dummy.matrix);
    }
  }
  scrubInst.instanceMatrix.needsUpdate = true;
  scrubInst.computeBoundingSphere();
  group.add(scrubInst);

  // 7. Solo Practice Shooting Targets down Corridors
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
    [-1.8, 0, -5.5],
    [1.8, 0, -5.5],
    [0, 0, -21.0],
    [-2.7, 0, -35.5],
    [2.7, 0, -35.5],
    [-22.4, 0, -50.5],
    [22.4, 0, -50.5],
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

  const postGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 1.35, 12));
  const basePlateGeo = track(new THREE.BoxGeometry(0.45, 0.05, 0.45));
  const discGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24));
  discGeo.rotateX(Math.PI / 2);

  for (const [px, py, pz] of [
    [-1.2, 0, -14.5],
    [1.2, 0, -14.5],
    [-18.0, CATWALK_Y, -39.5],
    [18.0, CATWALK_Y, -39.5],
    [-26.5, 0, -17.5],
    [26.5, 0, -17.5],
  ] as Array<[number, number, number]>) {
    const postGroup = new THREE.Group();
    postGroup.position.set(px, py, pz);
    const post = new THREE.Mesh(postGeo, steelTargetMat);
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
