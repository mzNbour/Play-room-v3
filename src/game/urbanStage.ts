import * as THREE from 'three';
import { applyAiSurface } from './aiStageTextures';
import {
  makeBullseyeTexture,
  makeDistanceLineTexture,
  type RangeStage,
  type ShootableTarget,
  type StageBounds,
  type StageCollider,
  type WalkableSurface,
} from './rangeStage';

function makeAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 11000; i++) {
    const v = 32 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  ctx.fillStyle = 'rgba(18, 20, 24, 0.22)';
  ctx.fillRect(108, 0, 58, 512);
  ctx.fillRect(346, 0, 58, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSidewalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7b8088';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const v = 104 + Math.floor(Math.random() * 36);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  ctx.strokeStyle = 'rgba(42, 46, 52, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 253, 253);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 30);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeBrickFacadeTexture(
  baseHex: string,
  mortarHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 16;
  const cols = 8;
  const rowH = 256 / rows;
  const colW = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 0.86 + Math.random() * 0.24;
      ctx.fillStyle = baseHex;
      ctx.globalAlpha = shade;
      ctx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeStorefrontSignTexture(
  title: string,
  sub: string,
  bgHex: string,
  fgHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = fgHex;
  ctx.font = 'bold 42px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 76);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 22px monospace';
  ctx.fillText(sub, 256, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createUrbanStage(maxAnisotropy: number): RangeStage {
  const group = new THREE.Group();
  const shootables: THREE.Object3D[] = [];
  const colliders: StageCollider[] = [];
  const surfaces: WalkableSurface[] = [];
  const bounds: StageBounds = { minX: -27.5, maxX: 27.5, minZ: -70.0, maxZ: 14.0 };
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

  const addRampSurface = (
    minX: number,
    maxX: number,
    zBottom: number,
    zTop: number,
    yBottom: number,
    yTop: number
  ) => {
    surfaces.push({
      minX,
      maxX,
      minZ: Math.min(zBottom, zTop),
      maxZ: Math.max(zBottom, zTop),
      maxY: Math.max(yBottom, yTop),
      yAt: (_x, z) => {
        const t = THREE.MathUtils.clamp((z - zBottom) / (zTop - zBottom), 0, 1);
        return THREE.MathUtils.lerp(yBottom, yTop, t);
      },
    });
  };

  // Materials
  const asphaltTex = track(makeAsphaltTexture(maxAnisotropy));
  const sidewalkTex = track(makeSidewalkTexture(maxAnisotropy));
  const redBrickTex = track(makeBrickFacadeTexture('#8d4739', '#66605a', maxAnisotropy));
  const tanBrickTex = track(makeBrickFacadeTexture('#9b8568', '#686259', maxAnisotropy));

  const asphaltMat = track(
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88, metalness: 0.05 })
  );
  const sidewalkMat = track(
    new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.86, metalness: 0.04 })
  );
  const curbMat = track(
    new THREE.MeshStandardMaterial({ color: 0x626770, roughness: 0.9, metalness: 0.04 })
  );
  const roadLineWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe4e4e7,
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const roadLineYellowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const redBrickMat = track(
    new THREE.MeshStandardMaterial({ map: redBrickTex, roughness: 0.84, metalness: 0.04 })
  );
  const tanBrickMat = track(
    new THREE.MeshStandardMaterial({ map: tanBrickTex, roughness: 0.84, metalness: 0.04 })
  );
  const concreteBldgMat = track(
    new THREE.MeshStandardMaterial({ color: 0x737982, roughness: 0.86, metalness: 0.06 })
  );
  const concreteDarkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.88, metalness: 0.08 })
  );
  const interiorWallMat = track(
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9, metalness: 0.03 })
  );
  const glassWindowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e3448,
      emissive: 0x0f2537,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.82,
    })
  );
  const steelDarkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x252a32, roughness: 0.55, metalness: 0.72 })
  );
  const shutterMat = track(
    new THREE.MeshStandardMaterial({ color: 0x525864, roughness: 0.55, metalness: 0.6 })
  );
  const yellowRailMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd99b16, roughness: 0.45, metalness: 0.42 })
  );
  const barrierMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8c9096, roughness: 0.92, metalness: 0.03 })
  );
  const suvBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.58 })
  );
  const vanBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.48, metalness: 0.42 })
  );
  const truckBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5c6449, roughness: 0.68, metalness: 0.32 })
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.9, metalness: 0.05 })
  );
  const lampGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfde68a,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  const awningBlueMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72, metalness: 0.1 })
  );
  const awningRedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72, metalness: 0.1 })
  );
  const dumpsterMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1f5e3b, roughness: 0.65, metalness: 0.45 })
  );
  const woodCrateMat = track(
    new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.84, metalness: 0.04 })
  );

  // Enhance urban surfaces with AI-generated seamless PBR albedo + normal + roughness maps
  applyAiSurface(asphaltMat, 'asphalt', {
    worldTileMeters: 4.5,
    normalScale: 1.22,
    maxAnisotropy,
    tintColor: 0xb0b5bc,
    roughness: 1.0,
    contactAo: false,
    macroVariation: 0.12,
    trackTex: track,
  });
  applyAiSurface(sidewalkMat, 'concrete', {
    worldTileMeters: 3.6,
    normalScale: 0.98,
    maxAnisotropy,
    tintColor: 0xd0d4d8,
    roughness: 0.98,
    contactAo: false,
    trackTex: track,
  });
  applyAiSurface(curbMat, 'concrete', {
    worldTileMeters: 2.8,
    normalScale: 0.95,
    maxAnisotropy,
    tintColor: 0x9aa0a8,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(redBrickMat, 'masonry', {
    worldTileMeters: 2.8,
    normalScale: 1.4,
    maxAnisotropy,
    tintColor: 0xb95c48,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(tanBrickMat, 'masonry', {
    worldTileMeters: 2.8,
    normalScale: 1.35,
    maxAnisotropy,
    tintColor: 0xccb38f,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(concreteBldgMat, 'concrete', {
    worldTileMeters: 4.0,
    normalScale: 1.12,
    maxAnisotropy,
    tintColor: 0xb9c0c9,
    roughness: 0.98,
    trackTex: track,
  });
  applyAiSurface(concreteDarkMat, 'concrete', {
    worldTileMeters: 3.6,
    normalScale: 1.05,
    maxAnisotropy,
    tintColor: 0x626a75,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(barrierMat, 'concrete', {
    worldTileMeters: 2.4,
    normalScale: 1.05,
    maxAnisotropy,
    tintColor: 0xc8ccd0,
    roughness: 1.0,
    trackTex: track,
  });
  applyAiSurface(woodCrateMat, 'adobe', {
    worldTileMeters: 2.0,
    normalScale: 0.85,
    maxAnisotropy,
    tintColor: 0x8f6840,
    roughness: 1.0,
    trackTex: track,
  });

  // Helper to place solid walls / slabs / roofs with colliders & optional walkable top
  const addBoxBlock = (
    cx: number,
    minY: number,
    maxY: number,
    cz: number,
    w: number,
    d: number,
    mat: THREE.Material,
    walkTop = false,
    castShadow = true
  ) => {
    const h = maxY - minY;
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(cx, minY + h / 2, cz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    shootables.push(mesh);
    addColliderBox(cx, minY, maxY, cz, w, d);
    if (walkTop) {
      addFlatSurface(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, maxY);
    }
  };

  // 1. Main Two-Lane Asphalt Boulevard (x = -10.5 .. +10.5, z = -76 .. +18)
  const road = new THREE.Mesh(track(new THREE.PlaneGeometry(22, 96)), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -30);
  road.receiveShadow = true;
  group.add(road);
  shootables.push(road);

  const dashGeo = track(new THREE.PlaneGeometry(0.14, 2.8));
  for (let dz = 10; dz >= -70; dz -= 6) {
    for (const dx of [-0.14, 0.14]) {
      const dash = new THREE.Mesh(dashGeo, roadLineYellowMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, 0.012, dz);
      group.add(dash);
    }
  }
  const edgeLineGeo = track(new THREE.PlaneGeometry(0.18, 92));
  for (const ex of [-9.7, 9.7]) {
    const line = new THREE.Mesh(edgeLineGeo, roadLineWhiteMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(ex, 0.012, -30);
    group.add(line);
  }

  const zebraGeo = track(new THREE.PlaneGeometry(0.65, 2.8));
  for (const cz of [-7, -32, -56]) {
    for (let zx = -8.5; zx <= 8.5; zx += 1.5) {
      const strip = new THREE.Mesh(zebraGeo, roadLineWhiteMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(zx, 0.014, cz);
      group.add(strip);
    }
  }

  for (const d of [15, 30, 50]) {
    const lineTex = track(makeDistanceLineTexture(`${d}M`, maxAnisotropy));
    const lineMat = track(
      new THREE.MeshBasicMaterial({
        map: lineTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const lineMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(6.4, 1.15)), lineMat);
    lineMesh.rotation.x = -Math.PI / 2;
    lineMesh.position.set(0, 0.018, -d);
    group.add(lineMesh);
  }

  // 2. Expanded Sidewalks & Outer Alley Pavements (x = -29..-10.5 and +10.5..+29, y = 0.16m)
  const sidewalkGeo = track(new THREE.BoxGeometry(19.0, 0.16, 96));
  const curbGeo = track(new THREE.BoxGeometry(0.28, 0.18, 96));
  for (const side of [-1, 1] as const) {
    const sw = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    sw.position.set(side * 20.0, 0.08, -30);
    sw.receiveShadow = true;
    group.add(sw);
    shootables.push(sw);
    addFlatSurface(side === -1 ? -29.5 : 10.5, side === -1 ? -10.5 : 29.5, -78, 18, 0.16);

    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(side * 10.5, 0.09, -30);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // 3. Outer City Skyline Perimeter Walls & High-Rises (outside x = ±28.0)
  const buildCityBackdrop = (
    cx: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    facadeMat: THREE.Material,
    floors: number
  ) => {
    const bldg = new THREE.Group();
    bldg.position.set(cx, 0, cz);

    const mainMesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), facadeMat);
    mainMesh.position.set(0, h / 2, 0);
    mainMesh.receiveShadow = true;
    bldg.add(mainMesh);
    shootables.push(mainMesh);

    const parapet = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.35, 0.45, d + 0.35)),
      concreteDarkMat
    );
    parapet.position.set(0, h + 0.225, 0);
    bldg.add(parapet);

    const faceSide = cx < 0 ? 1 : -1;
    const winFaceX = faceSide * (w / 2 + 0.04);
    const numCols = Math.max(2, Math.floor(d / 4.2));
    const winGeo = track(new THREE.BoxGeometry(0.1, 1.55, 1.85));

    for (let fl = 1; fl < floors; fl++) {
      const wy = fl * 3.1 + 1.4;
      if (wy + 1.0 > h) continue;
      for (let c = 0; c < numCols; c++) {
        const wz = -d / 2 + 2.5 + (c * (d - 5.0)) / Math.max(1, numCols - 1);
        const win = new THREE.Mesh(winGeo, glassWindowMat);
        win.position.set(winFaceX, wy, wz);
        bldg.add(win);
      }
    }

    group.add(bldg);
  };

  buildCityBackdrop(-34.5, -10, 13, 12.5, 24, redBrickMat, 4);
  buildCityBackdrop(-34.5, -36, 13, 16.5, 24, concreteBldgMat, 5);
  buildCityBackdrop(-34.5, -60, 13, 11.8, 22, tanBrickMat, 3);

  buildCityBackdrop(34.5, -10, 13, 12.0, 24, tanBrickMat, 4);
  buildCityBackdrop(34.5, -36, 13, 17.5, 24, concreteBldgMat, 5);
  buildCityBackdrop(34.5, -60, 13, 12.8, 22, redBrickMat, 4);

  // Far End City Overpass & Rear Barrier
  addBoxBlock(0, 0, 12, -75, 62, 6, concreteBldgMat, false, false);
  addBoxBlock(0, 0, 4.5, 16.2, 62, 2, concreteDarkMat, false, false);

  for (const [bx, bh, bz] of [
    [-18, 28, -88],
    [0, 36, -92],
    [18, 26, -86],
  ] as const) {
    const tower = new THREE.Mesh(track(new THREE.BoxGeometry(11, bh, 11)), concreteDarkMat);
    tower.position.set(bx, bh / 2, bz);
    group.add(tower);
  }

  // 4. Enterable 2-Story Corner Buildings (West & East: x = ±15.5..±24.5, z = -26..-10) + Balconies
  const BALC_Y = 3.8;
  const ROOF_Y = 7.2;
  const GROUND_Y = 0.16;

  const postGeo = track(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 8));
  const stairLen = Math.hypot(7.5, BALC_Y - GROUND_Y);
  const stairSlope = Math.atan2(BALC_Y - GROUND_Y, 7.5);
  const stairTreadGeo = track(new THREE.BoxGeometry(2.0, 0.1, 0.52));
  const stringerGeo = track(new THREE.BoxGeometry(0.12, 0.26, stairLen));
  const stairRailGeo = track(new THREE.BoxGeometry(0.06, 0.06, stairLen));

  const buildEnterableCornerBuilding = (side: -1 | 1) => {
    const facadeMat = side === -1 ? redBrickMat : tanBrickMat;
    const awningMat = side === -1 ? awningBlueMat : awningRedMat;

    const xInner = side * 15.5;
    const xOuter = side * 24.5;
    const xMid = side * 20.0;

    // Ground floor Street Wall (x = ±15.5, z = -26..-10)
    // Door 1 at z=-13..-15.6, Window at z=-17.5..-20.8, Door 2 at z=-22..-24.4
    addBoxBlock(xInner, GROUND_Y, BALC_Y, -11.5, 0.4, 3.0, facadeMat);
    addBoxBlock(xInner, 2.75, BALC_Y, -14.3, 0.4, 2.6, facadeMat); // Door 1 header
    addBoxBlock(xInner, GROUND_Y, BALC_Y, -16.55, 0.4, 1.9, facadeMat);
    // Peek Window (-17.5..-20.8)
    addBoxBlock(xInner, GROUND_Y, 1.15, -19.15, 0.4, 3.3, facadeMat);
    addBoxBlock(xInner, 2.45, BALC_Y, -19.15, 0.4, 3.3, facadeMat);
    addBoxBlock(xInner, GROUND_Y, BALC_Y, -21.4, 0.4, 1.2, facadeMat);
    addBoxBlock(xInner, 2.75, BALC_Y, -23.2, 0.4, 2.4, facadeMat); // Door 2 header
    addBoxBlock(xInner, GROUND_Y, BALC_Y, -25.2, 0.4, 1.6, facadeMat);

    // Storefront awning on ground floor
    const awning = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.5, 0.24, 9.5)),
      awningMat
    );
    awning.position.set(xInner - side * 0.78, 3.0, -18.0);
    awning.rotation.z = side * 0.22;
    awning.castShadow = true;
    group.add(awning);
    shootables.push(awning);

    // Ground floor Back Alley Wall (x = ±24.5, z = -26..-10) with Alley Door at z=-17..-20.2
    addBoxBlock(xOuter, GROUND_Y, BALC_Y, -13.5, 0.4, 7.0, facadeMat);
    addBoxBlock(xOuter, 2.75, BALC_Y, -18.6, 0.4, 3.2, facadeMat);
    addBoxBlock(xOuter, GROUND_Y, BALC_Y, -23.1, 0.4, 5.8, facadeMat);

    // Ground floor South & North Walls (both have center pass-through doors x = ±18.2..±21.0)
    for (const endZ of [-10.0, -26.0]) {
      addBoxBlock(side * 16.85, GROUND_Y, BALC_Y, endZ, 2.7, 0.4, facadeMat);
      addBoxBlock(side * 19.6, 2.75, BALC_Y, endZ, 2.8, 0.4, facadeMat);
      addBoxBlock(side * 22.75, GROUND_Y, BALC_Y, endZ, 3.5, 0.4, facadeMat);
    }

    // Interior room partition & shop counter
    addBoxBlock(side * 17.5, GROUND_Y, BALC_Y, -18.2, 3.6, 0.3, interiorWallMat);
    addBoxBlock(side * 17.8, GROUND_Y, 1.12, -14.8, 2.4, 0.65, woodCrateMat, true);

    // 2nd Floor Slab (leaving stairwell cutout at x = ±21.6..±24.3, z = -19.5..-11.5)
    addBoxBlock(side * 18.55, BALC_Y - 0.2, BALC_Y, -18.0, 6.1, 16.0, concreteDarkMat, true);
    addBoxBlock(side * 23.05, BALC_Y - 0.2, BALC_Y, -22.75, 2.9, 6.5, concreteDarkMat, true);

    // Interior Staircase climbing from z=-12.0 (y=0.16) to z=-19.5 (y=3.8) along x = ±22.9
    const stairX = side * 22.9;
    const steps = 15;
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const tread = new THREE.Mesh(stairTreadGeo, steelDarkMat);
      tread.position.set(stairX, THREE.MathUtils.lerp(GROUND_Y, BALC_Y, t) - 0.05, -12.0 - t * 7.5);
      tread.castShadow = true;
      tread.receiveShadow = true;
      group.add(tread);
      shootables.push(tread);
    }
    addRampSurface(stairX - 1.0, stairX + 1.0, -12.0, -19.5, GROUND_Y, BALC_Y);

    // 2nd Floor Perimeter Walls (z = -26..-10) & Roof
    // Street wall (x = ±15.5) with 2 large balcony doors at z=-13.8..-16.8 and z=-20.5..-23.5
    addBoxBlock(xInner, BALC_Y, ROOF_Y, -11.9, 0.38, 3.8, facadeMat);
    addBoxBlock(xInner, BALC_Y + 2.5, ROOF_Y, -15.3, 0.38, 3.0, facadeMat);
    addBoxBlock(xInner, BALC_Y, ROOF_Y, -18.65, 0.38, 3.7, facadeMat);
    addBoxBlock(xInner, BALC_Y + 2.5, ROOF_Y, -22.0, 0.38, 3.0, facadeMat);
    addBoxBlock(xInner, BALC_Y, ROOF_Y, -24.75, 0.38, 2.5, facadeMat);

    // Back Alley 2nd Floor Wall (window slots overlooking the outer alley!)
    addBoxBlock(xOuter, BALC_Y, ROOF_Y, -13.0, 0.38, 6.0, facadeMat);
    addBoxBlock(xOuter, BALC_Y, BALC_Y + 1.05, -18.0, 0.38, 4.0, facadeMat);
    addBoxBlock(xOuter, BALC_Y + 2.4, ROOF_Y, -18.0, 0.38, 4.0, facadeMat);
    addBoxBlock(xOuter, BALC_Y, ROOF_Y, -23.0, 0.38, 6.0, facadeMat);

    // South 2nd floor wall (solid with window) & North 2nd floor wall (doorway out to skybridge deck!)
    addBoxBlock(xMid, BALC_Y, ROOF_Y, -10.0, 9.0, 0.38, facadeMat);
    addBoxBlock(side * 20.8, BALC_Y, ROOF_Y, -26.0, 7.0, 0.38, facadeMat);
    addBoxBlock(side * 16.4, BALC_Y + 2.5, ROOF_Y, -26.0, 1.8, 0.38, facadeMat);

    // Building Roof + Parapet + Rooftop HVAC Units & Telecom Mast
    addBoxBlock(xMid, ROOF_Y, ROOF_Y + 0.32, -18.0, 9.4, 16.4, concreteDarkMat, false, false);
    const hvacBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.9, 2.4)), concreteBldgMat);
    hvacBody.position.set(xMid, ROOF_Y + 0.77, -14.5);
    const hvacVent = new THREE.Mesh(track(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 12)), steelDarkMat);
    hvacVent.position.set(xMid, ROOF_Y + 1.26, -14.5);
    const mastPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.08, 3.6, 8)), steelDarkMat);
    mastPole.position.set(xOuter - side * 1.2, ROOF_Y + 2.1, -22.5);
    group.add(hvacBody, hvacVent, mastPole);
    shootables.push(hvacBody, hvacVent, mastPole);

    // Storefront Signboard above awning
    const signTex = track(
      makeStorefrontSignTexture(
        side === -1 ? 'METRO COFFEE' : 'APEX HARDWARE',
        side === -1 ? 'ESPRESSO // BAKERY' : 'TOOLS & SUPPLIES',
        side === -1 ? '#172554' : '#450a0a',
        '#f8fafc',
        '#fbbf24',
        maxAnisotropy
      )
    );
    const signMat = track(
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.52, metalness: 0.15 })
    );
    const storefrontSign = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.95, 4.8)), signMat);
    storefrontSign.position.set(xInner - side * 0.28, 3.45, -18.0);
    group.add(storefrontSign);
    shootables.push(storefrontSign);

    // Street-Facing 2nd Floor Balcony extending from z = -26..-11, x = ±12.5..±15.5
    const balcX = side * 14.0;
    addBoxBlock(balcX, BALC_Y - 0.2, BALC_Y, -18.5, 3.0, 15.0, concreteDarkMat, true);

    // Balcony front & south railings (North end z=-26 stays open to connect to Skybridge!)
    const railEdgeX = side * 12.55;
    for (const ry of [BALC_Y + 0.5, BALC_Y + 0.98]) {
      const r = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.07, 14.8)), yellowRailMat);
      r.position.set(railEdgeX, ry, -18.5);
      group.add(r);
      shootables.push(r);
    }
    for (let pz = -25.8; pz <= -11.2; pz += 3.6) {
      const post = new THREE.Mesh(postGeo, yellowRailMat);
      post.position.set(railEdgeX, BALC_Y + 0.5, pz);
      group.add(post);
      shootables.push(post);
    }
    addColliderBox(railEdgeX, BALC_Y, BALC_Y + 1.02, -18.5, 0.2, 14.8);
    addBoxBlock(balcX, BALC_Y, BALC_Y + 1.0, -11.05, 3.0, 0.14, yellowRailMat, false, false);

    // Connector catwalk from Balcony & 2nd Floor North Door (z = -26) to Pedestrian Skybridge (z = -30)
    addBoxBlock(side * 15.15, BALC_Y - 0.2, BALC_Y, -28.0, 5.3, 4.0, concreteDarkMat, true);
    addBoxBlock(side * 12.55, BALC_Y, BALC_Y + 1.0, -28.0, 0.16, 4.0, yellowRailMat, false, false);
    addBoxBlock(side * 17.72, BALC_Y, BALC_Y + 1.0, -28.0, 0.16, 4.0, yellowRailMat, false, false);
  };

  buildEnterableCornerBuilding(-1);
  buildEnterableCornerBuilding(1);

  // 5. Pedestrian Overpass Skybridge (z = -34..-30, x = -17.8..+17.8, y = 3.8) + North Stairways
  addBoxBlock(0, BALC_Y - 0.2, BALC_Y, -32.0, 35.6, 4.0, concreteDarkMat, true);

  // Skybridge guardrails (with central drop-down gaps at x = ±2.1 and openings for catwalks & north stairs)
  // South edge (z = -30.08): leave x = ±12.6..±17.8 open for connector catwalks
  addBoxBlock(-7.35, BALC_Y, BALC_Y + 1.02, -30.08, 10.5, 0.16, yellowRailMat, false, false);
  addBoxBlock(7.35, BALC_Y, BALC_Y + 1.02, -30.08, 10.5, 0.16, yellowRailMat, false, false);
  // North edge (z = -33.92): leave x = ±13.1..±15.3 open for north exterior stair tops
  addBoxBlock(-7.6, BALC_Y, BALC_Y + 1.02, -33.92, 11.0, 0.16, yellowRailMat, false, false);
  addBoxBlock(7.6, BALC_Y, BALC_Y + 1.02, -33.92, 11.0, 0.16, yellowRailMat, false, false);
  addBoxBlock(-16.5, BALC_Y, BALC_Y + 1.02, -33.92, 2.4, 0.16, yellowRailMat, false, false);
  addBoxBlock(16.5, BALC_Y, BALC_Y + 1.02, -33.92, 2.4, 0.16, yellowRailMat, false, false);
  // Low concrete cover blocks on the skybridge
  addBoxBlock(-5.5, BALC_Y, BALC_Y + 1.15, -32.0, 0.55, 2.2, barrierMat, true);
  addBoxBlock(5.5, BALC_Y, BALC_Y + 1.15, -32.0, 0.55, 2.2, barrierMat, true);

  // Exterior steel stairs climbing from North sidewalks (z=-41.5, y=0.16) up to Skybridge (z=-34.0, y=3.8)
  for (const side of [-1, 1] as const) {
    const stairX = side * 14.2;
    const steps = 15;
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const tread = new THREE.Mesh(stairTreadGeo, steelDarkMat);
      tread.position.set(stairX, THREE.MathUtils.lerp(GROUND_Y, BALC_Y, t) - 0.05, -41.5 + t * 7.5);
      tread.castShadow = true;
      tread.receiveShadow = true;
      group.add(tread);
      shootables.push(tread);
    }
    for (const rxOff of [-1.05, 1.05]) {
      const str = new THREE.Mesh(stringerGeo, steelDarkMat);
      str.position.set(stairX + rxOff, (GROUND_Y + BALC_Y) * 0.5 - 0.14, -37.75);
      str.rotation.x = -stairSlope;
      group.add(str);

      const hrail = new THREE.Mesh(stairRailGeo, yellowRailMat);
      hrail.position.set(stairX + rxOff, (GROUND_Y + BALC_Y) * 0.5 + 0.9, -37.75);
      hrail.rotation.x = -stairSlope;
      group.add(hrail);
      shootables.push(str, hrail);
      addColliderBox(stairX + rxOff, 0, BALC_Y + 1.1, -37.75, 0.18, 7.5);
    }
    addRampSurface(stairX - 0.98, stairX + 0.98, -41.5, -34.0, GROUND_Y, BALC_Y);
  }

  // 6. North-West & North-East Enterable Garages / Shops (z = -57..-42, x = ±15.5..±24.5)
  for (const side of [-1, 1] as const) {
    const wallMat = side === -1 ? concreteBldgMat : redBrickMat;
    const xInner = side * 15.5;
    const xOuter = side * 24.5;
    const xMid = side * 20.0;

    // Street Wall with normal doorway (z=-43.5..-46.0) + Slide-Under Garage Shutter (z=-50.5..-53.5)
    addBoxBlock(xInner, GROUND_Y, 3.8, -42.75, 0.4, 1.5, wallMat);
    addBoxBlock(xInner, 2.75, 3.8, -44.75, 0.4, 2.5, wallMat);
    addBoxBlock(xInner, GROUND_Y, 3.8, -48.25, 0.4, 4.5, wallMat);
    // Slide-under shutter (minY = 1.25 -> slide height 1.05 fits cleanly underneath!)
    addBoxBlock(xInner, 1.25, 3.8, -52.0, 0.35, 3.0, shutterMat);
    addBoxBlock(xInner, 1.15, 1.32, -52.0, 0.42, 3.0, yellowRailMat, false, false);
    addBoxBlock(xInner, GROUND_Y, 3.8, -55.25, 0.4, 3.5, wallMat);

    // Back Alley Wall with 2 wide doorways (z=-44..-47 and z=-52..-55)
    addBoxBlock(xOuter, GROUND_Y, 3.8, -43.0, 0.4, 2.0, wallMat);
    addBoxBlock(xOuter, 2.75, 3.8, -45.5, 0.4, 3.0, wallMat);
    addBoxBlock(xOuter, GROUND_Y, 3.8, -49.5, 0.4, 5.0, wallMat);
    addBoxBlock(xOuter, 2.75, 3.8, -53.5, 0.4, 3.0, wallMat);
    addBoxBlock(xOuter, GROUND_Y, 3.8, -56.0, 0.4, 2.0, wallMat);

    // South & North End Walls (doorways x = ±18.5..±21.5)
    for (const endZ of [-42.0, -57.0]) {
      addBoxBlock(side * 17.0, GROUND_Y, 3.8, endZ, 3.0, 0.4, wallMat);
      addBoxBlock(side * 20.0, 2.75, 3.8, endZ, 3.0, 0.4, wallMat);
      addBoxBlock(side * 23.0, GROUND_Y, 3.8, endZ, 3.0, 0.4, wallMat);
    }

    // Garage Roof + Interior Pillars/Crates
    addBoxBlock(xMid, 3.8, 4.15, -49.5, 9.4, 15.4, concreteDarkMat, false, false);
    addBoxBlock(side * 20.0, GROUND_Y, 3.8, -49.5, 1.2, 1.2, concreteDarkMat);
    addBoxBlock(side * 17.8, GROUND_Y, 1.31, -54.5, 1.25, 1.25, woodCrateMat, true);
    addBoxBlock(side * 22.0, GROUND_Y, 1.31, -45.0, 1.25, 1.25, woodCrateMat, true);
  }

  // 7. Outer Alleyway Cover (x = ±25.5..±27.0) — Dumpsters, Brick Garden Walls & Crates
  for (const side of [-1, 1] as const) {
    // Green metal dumpsters in back alleys
    addBoxBlock(side * 26.1, GROUND_Y, 1.45, -14.0, 1.4, 2.2, dumpsterMat, true);
    addBoxBlock(side * 26.1, GROUND_Y, 1.45, -36.0, 1.4, 2.2, dumpsterMat, true);
    addBoxBlock(side * 26.1, GROUND_Y, 1.45, -51.0, 1.4, 2.2, dumpsterMat, true);
    // Cross-alley waist-high brick cover walls
    addBoxBlock(side * 25.8, GROUND_Y, 1.25, -28.0, 2.4, 0.45, redBrickMat, true);
    addBoxBlock(side * 25.8, GROUND_Y, 1.25, -60.5, 2.4, 0.45, tanBrickMat, true);
  }

  // 8. Boulevard Street Kiosk, Parked Vehicles & Tactical Barricades
  // Street Bus-Stop / Newsstand Kiosk (x = -3.0, z = -18.5)
  addBoxBlock(-3.0, 0, 2.6, -18.5, 2.4, 3.8, concreteDarkMat, true);
  addBoxBlock(-3.0, 2.6, 2.82, -18.5, 3.0, 4.4, awningBlueMat, false, false);

  const buildVehicle = (
    vx: number,
    vz: number,
    rotY: number,
    bodyMat: THREE.Material,
    isTruck: boolean
  ) => {
    const v = new THREE.Group();
    v.position.set(vx, 0, vz);
    v.rotation.y = rotY;

    const len = isTruck ? 5.6 : 4.5;
    const wid = isTruck ? 2.25 : 2.0;
    const chassisH = isTruck ? 1.15 : 0.95;

    const lower = new THREE.Mesh(
      track(new THREE.BoxGeometry(wid, chassisH, len)),
      bodyMat
    );
    lower.position.set(0, 0.35 + chassisH / 2, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    v.add(lower);
    shootables.push(lower);

    const cabinLen = isTruck ? 2.1 : 2.5;
    const cabinZ = isTruck ? 1.35 : -0.15;
    const cabin = new THREE.Mesh(
      track(new THREE.BoxGeometry(wid - 0.16, 0.72, cabinLen)),
      bodyMat
    );
    cabin.position.set(0, 0.35 + chassisH + 0.36, cabinZ);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    v.add(cabin);
    shootables.push(cabin);

    const glassBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(wid - 0.12, 0.45, cabinLen - 0.12)),
      glassWindowMat
    );
    glassBand.position.set(0, 0.35 + chassisH + 0.38, cabinZ);
    v.add(glassBand);
    shootables.push(glassBand);

    const wheelGeo = track(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16));
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = track(new THREE.CylinderGeometry(0.21, 0.21, 0.3, 10));
    rimGeo.rotateZ(Math.PI / 2);
    for (const wx of [-wid / 2 + 0.05, wid / 2 - 0.05]) {
      for (const wz of [-len * 0.32, len * 0.32]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.38, wz);
        w.castShadow = true;
        const rim = new THREE.Mesh(rimGeo, curbMat);
        rim.position.set(wx, 0.38, wz);
        v.add(w, rim);
      }
    }

    // Bumpers, grille, headlights, taillights & side mirrors
    const bumperGeo = track(new THREE.BoxGeometry(wid + 0.08, 0.2, 0.14));
    for (const bz of [-len / 2 - 0.03, len / 2 + 0.03]) {
      const b = new THREE.Mesh(bumperGeo, steelDarkMat);
      b.position.set(0, 0.44, bz);
      v.add(b);
    }
    const grille = new THREE.Mesh(track(new THREE.BoxGeometry(wid * 0.52, 0.3, 0.08)), steelDarkMat);
    grille.position.set(0, 0.72, -len / 2 - 0.02);
    v.add(grille);

    const lightGeo = track(new THREE.BoxGeometry(0.32, 0.16, 0.06));
    const tailMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.7,
        roughness: 0.3,
      })
    );
    for (const lx of [-wid * 0.34, wid * 0.34]) {
      const hl = new THREE.Mesh(lightGeo, lampGlowMat);
      hl.position.set(lx, 0.74, -len / 2 - 0.02);
      const tl = new THREE.Mesh(lightGeo, tailMat);
      tl.position.set(lx, 0.78, len / 2 + 0.02);
      v.add(hl, tl);
    }
    const mirrorGeo = track(new THREE.BoxGeometry(0.18, 0.12, 0.1));
    for (const mx of [-wid / 2 - 0.04, wid / 2 + 0.04]) {
      const mir = new THREE.Mesh(mirrorGeo, steelDarkMat);
      mir.position.set(mx, 0.35 + chassisH + 0.16, cabinZ - cabinLen * 0.34);
      v.add(mir);
    }

    group.add(v);
    const topH = 0.35 + chassisH + 0.72;
    addColliderBox(vx, 0, topH, vz, wid, len, rotY);
    addFlatSurface(vx - wid / 2, vx + wid / 2, vz - len / 2, vz + len / 2, topH, rotY);
  };

  buildVehicle(4.4, -14.5, -0.18, vanBodyMat, true);
  buildVehicle(-5.6, -26.5, 0.12, suvBodyMat, false);
  buildVehicle(5.2, -39.5, -0.08, truckBodyMat, true);
  buildVehicle(-4.8, -51.5, 0.08, suvBodyMat, false);
  buildVehicle(3.6, -60.5, -1.45, vanBodyMat, false);

  // Staggered Concrete Jersey Barriers & Low Tactical Cover
  const jerseyGeo = track(new THREE.BoxGeometry(2.8, 0.95, 0.65));
  const jerseyCapGeo = track(new THREE.BoxGeometry(2.8, 0.18, 0.38));
  for (const [jx, jz] of [
    [-2.5, -9.5],
    [2.8, -22.5],
    [-1.8, -36.5],
    [2.4, -46.5],
    [-2.6, -59.0],
  ] as const) {
    const jb = new THREE.Mesh(jerseyGeo, barrierMat);
    jb.position.set(jx, 0.475, jz);
    jb.castShadow = true;
    jb.receiveShadow = true;
    const cap = new THREE.Mesh(jerseyCapGeo, roadLineYellowMat);
    cap.position.set(jx, 1.0, jz);
    group.add(jb, cap);
    shootables.push(jb);
    addColliderBox(jx, 0, 1.05, jz, 2.8, 0.7);
    addFlatSurface(jx - 1.4, jx + 1.4, jz - 0.35, jz + 0.35, 1.05);
  }

  // Instanced Orange Traffic Cones, Street Manhole Covers & Curb Storm Drains
  const coneMat = track(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.62, metalness: 0.05 })
  );
  const coneGeo = track(new THREE.ConeGeometry(0.18, 0.62, 10));
  const coneCoords: Array<[number, number]> = [
    [-4.2, -9.5],
    [-0.8, -9.5],
    [1.1, -22.5],
    [4.5, -22.5],
    [-3.5, -36.5],
    [0.0, -36.5],
    [0.7, -46.5],
    [4.1, -46.5],
    [-4.3, -59.0],
    [-0.9, -59.0],
  ];
  const coneInst = new THREE.InstancedMesh(coneGeo, coneMat, coneCoords.length);
  coneInst.castShadow = true;
  const uDummy = new THREE.Object3D();
  coneCoords.forEach(([cx, cz], idx) => {
    uDummy.position.set(cx, 0.31, cz);
    uDummy.rotation.set(0, 0, 0);
    uDummy.scale.setScalar(1);
    uDummy.updateMatrix();
    coneInst.setMatrixAt(idx, uDummy.matrix);
  });
  coneInst.instanceMatrix.needsUpdate = true;
  coneInst.computeBoundingSphere();
  group.add(coneInst);
  shootables.push(coneInst);

  const manholeGeo = track(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 16));
  const manholeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a2f38,
      roughness: 0.55,
      metalness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const manholeCoords: Array<[number, number]> = [
    [-2.4, -4],
    [2.4, -18],
    [-2.4, -30],
    [2.4, -42],
    [-2.4, -54],
  ];
  const manholeInst = new THREE.InstancedMesh(manholeGeo, manholeMat, manholeCoords.length);
  manholeCoords.forEach(([mx, mz], idx) => {
    uDummy.position.set(mx, 0.012, mz);
    uDummy.rotation.set(0, 0, 0);
    uDummy.scale.setScalar(1);
    uDummy.updateMatrix();
    manholeInst.setMatrixAt(idx, uDummy.matrix);
  });
  manholeInst.instanceMatrix.needsUpdate = true;
  manholeInst.computeBoundingSphere();
  group.add(manholeInst);

  // Sidewalk Red Fire Hydrants
  const hydrantMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.38 })
  );
  const hydBodyGeo = track(new THREE.CylinderGeometry(0.14, 0.17, 0.68, 10));
  const hydCapGeo = track(new THREE.SphereGeometry(0.15, 10, 8));
  const hydNozzleGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8));
  hydNozzleGeo.rotateZ(Math.PI / 2);
  for (const [hx, hz] of [
    [-11.3, -12.5],
    [11.3, -29.5],
    [-11.3, -46.5],
  ] as const) {
    const hyd = new THREE.Group();
    hyd.position.set(hx, GROUND_Y, hz);
    const hb = new THREE.Mesh(hydBodyGeo, hydrantMat);
    hb.position.set(0, 0.34, 0);
    hb.castShadow = true;
    const hc = new THREE.Mesh(hydCapGeo, hydrantMat);
    hc.position.set(0, 0.68, 0);
    const hn = new THREE.Mesh(hydNozzleGeo, curbMat);
    hn.position.set(0, 0.46, 0);
    hyd.add(hb, hc, hn);
    group.add(hyd);
    shootables.push(hb, hc, hn);
    addColliderBox(hx, GROUND_Y, GROUND_Y + 0.8, hz, 0.36, 0.36, undefined, 0.18);
  }

  // Sidewalk Supply Crates
  for (const [cx, cz] of [
    [-12.6, -12.0],
    [12.6, -24.5],
    [-12.6, -45.5],
    [12.6, -54.0],
  ] as const) {
    addBoxBlock(cx, GROUND_Y, GROUND_Y + 1.1, cz, 1.15, 1.15, woodCrateMat, true);
  }

  // Streetlights along sidewalks + Cantilevered Intersection Traffic Signal at z = -29
  const poleGeo = track(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 10));
  const armGeo = track(new THREE.BoxGeometry(1.8, 0.1, 0.12));
  const lampHeadGeo = track(new THREE.BoxGeometry(0.65, 0.12, 0.32));
  for (const lz of [-5, -24, -44, -62]) {
    for (const side of [-1, 1] as const) {
      const px = side * 11.2;
      const pole = new THREE.Mesh(poleGeo, steelDarkMat);
      pole.position.set(px, 3.26, lz);
      const arm = new THREE.Mesh(armGeo, steelDarkMat);
      arm.position.set(px - side * 0.85, 6.25, lz);
      const head = new THREE.Mesh(lampHeadGeo, lampGlowMat);
      head.position.set(px - side * 1.55, 6.18, lz);
      group.add(pole, arm, head);
      shootables.push(pole, arm, head);
      addColliderBox(px, GROUND_Y, 6.4, lz, 0.24, 0.24, undefined, 0.12);
    }
  }
  const sigGreenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    })
  );
  for (const side of [-1, 1] as const) {
    const sx = side * 11.1;
    const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 6.4, 8)), steelDarkMat);
    mast.position.set(sx, 3.36, -29.2);
    const boom = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.14, 0.14)), steelDarkMat);
    boom.position.set(sx - side * 3.0, 6.3, -29.2);
    const housing = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.92, 0.28)), steelDarkMat);
    housing.position.set(sx - side * 4.8, 5.75, -29.2);
    const greenLens = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 0.32, 10)), sigGreenMat);
    greenLens.rotation.x = Math.PI / 2;
    greenLens.position.set(sx - side * 4.8, 5.48, -29.2);
    group.add(mast, boom, housing, greenLens);
    shootables.push(mast, boom, housing);
    addColliderBox(sx, GROUND_Y, 6.4, -29.2, 0.28, 0.28, undefined, 0.14);
  }

  // 9. Non-Enemy Shooting Targets along the City District
  const woodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.85, metalness: 0.02 })
  );
  const steelMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.35, metalness: 0.85 })
  );
  const targetsGroup = new THREE.Group();
  group.add(targetsGroup);

  const bullseyeTex = track(makeBullseyeTexture(maxAnisotropy));
  const bullseyeMat = track(
    new THREE.MeshStandardMaterial({ map: bullseyeTex, roughness: 0.78, metalness: 0.02 })
  );

  const bullseyePlacements: Array<[number, number, number]> = [
    [-1.4, 0, -13.5],
    [1.8, 0, -28.0],
    [-1.2, 0, -43.0],
    [1.2, 0, -64.5],
    [-13.8, BALC_Y, -23.0],
    [-20.0, GROUND_Y, -16.0],
  ];

  const legGeo = track(new THREE.BoxGeometry(0.08, 1.85, 0.08));
  const footGeo = track(new THREE.BoxGeometry(1.15, 0.06, 0.55));
  const boardGeo = track(new THREE.BoxGeometry(0.95, 0.95, 0.04));

  for (const [tx, ty, tz] of bullseyePlacements) {
    const stand = new THREE.Group();
    stand.position.set(tx, ty, tz);

    const leftLeg = new THREE.Mesh(legGeo, woodMat);
    leftLeg.position.set(-0.48, 0.925, 0);
    leftLeg.castShadow = true;
    leftLeg.receiveShadow = true;

    const rightLeg = new THREE.Mesh(legGeo, woodMat);
    rightLeg.position.set(0.48, 0.925, 0);
    rightLeg.castShadow = true;
    rightLeg.receiveShadow = true;

    const foot = new THREE.Mesh(footGeo, woodMat);
    foot.position.set(0, 0.03, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;

    const board = new THREE.Mesh(boardGeo, bullseyeMat);
    board.position.set(0, 1.48, 0);
    board.castShadow = true;
    board.receiveShadow = true;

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

  const platePlacements: Array<[number, number, number]> = [
    [-0.5, 0, -23.5],
    [1.8, 0, -35.0],
    [-1.8, 0, -55.0],
    [13.8, BALC_Y, -23.0],
    [20.0, GROUND_Y, -50.5],
  ];

  const platePostGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 1.35, 12));
  const basePlateGeo = track(new THREE.BoxGeometry(0.45, 0.05, 0.45));
  const discGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24));
  discGeo.rotateX(Math.PI / 2);

  for (const [px, py, pz] of platePlacements) {
    const postGroup = new THREE.Group();
    postGroup.position.set(px, py, pz);

    const post = new THREE.Mesh(platePostGeo, steelMat);
    post.position.set(0, 0.675, 0);
    post.castShadow = true;
    post.receiveShadow = true;

    const base = new THREE.Mesh(basePlateGeo, steelMat);
    base.position.set(0, 0.025, 0);
    base.castShadow = true;
    base.receiveShadow = true;

    const platePivot = new THREE.Group();
    platePivot.position.set(0, 1.35, 0);

    const plateMesh = new THREE.Mesh(discGeo, steelMat);
    plateMesh.position.set(0, 0.22, 0);
    plateMesh.castShadow = true;
    plateMesh.receiveShadow = true;

    platePivot.add(plateMesh);
    postGroup.add(post, base, platePivot);
    targetsGroup.add(postGroup);

    shootables.push(plateMesh);
    const meta: ShootableTarget = {
      mesh: platePivot,
      kind: 'plate',
      distanceM: Math.abs(pz),
      baseRotX: 0,
      hitTilt: 0,
    };
    targetMeta.set(plateMesh, meta);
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
