import * as THREE from 'three';

export interface ShootableTarget {
  mesh: THREE.Object3D;
  kind: 'bullseye' | 'plate';
  distanceM: number;
  baseRotX: number;
  hitTilt: number;
}

export interface StageBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface StageCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  yaw?: number;
  radius?: number;
}

export interface WalkableSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  yaw?: number;
  yAt: (x: number, z: number) => number;
}

export interface RangeStage {
  group: THREE.Group;
  shootables: THREE.Object3D[];
  colliders: StageCollider[];
  surfaces: WalkableSurface[];
  bounds: StageBounds;
  targetMeta: Map<THREE.Object3D, ShootableTarget>;
  setTargetsVisible: (visible: boolean) => void;
  update: (dt: number) => void;
  registerHit: (obj: THREE.Object3D) => ShootableTarget | null;
  dispose: () => void;
}

function makeConcreteFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c6066';
  ctx.fillRect(0, 0, 512, 512);

  // Fine aggregate speckle
  for (let i = 0; i < 9000; i++) {
    const v = 72 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Expansion joint grid lines
  ctx.strokeStyle = 'rgba(32, 35, 38, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 509, 509);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function makeBullseyeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7dec8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle paper fiber
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = 'rgba(120,110,90,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 1);
  }

  const cx = 256;
  const cy = 256;
  const rings = [
    { r: 220, fill: '#d6ccb4', stroke: '#44403c' },
    { r: 175, fill: '#d6ccb4', stroke: '#44403c' },
    { r: 130, fill: '#27272a', stroke: '#e4e4e7' },
    { r: 85, fill: '#27272a', stroke: '#e4e4e7' },
    { r: 42, fill: '#b91c1c', stroke: '#fef2f2' },
    { r: 14, fill: '#fef08a', stroke: '#991b1b' },
  ];

  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = ring.stroke;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function makeDistanceLineTexture(label: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
  ctx.fillRect(0, 52, 512, 8);

  ctx.font = 'bold 42px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
  ctx.fillText(label, 256, 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeRangeBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 1024, 192);

  // Hazard trim top & bottom
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 178, 1024, 14);
  for (let x = -32; x < 1056; x += 48) {
    ctx.fillStyle = '#181c22';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 22, 0);
    ctx.lineTo(x + 10, 14);
    ctx.lineTo(x - 12, 14);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TACTICAL RANGE // LIVE FIRE BAY', 512, 74);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 28px monospace';
  const lanes = ['LANE 01', 'LANE 02', 'LANE 03', 'LANE 04'];
  lanes.forEach((label, idx) => {
    const lx = 148 + idx * 242;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - 86, 102, 172, 48);
    ctx.fillText(label, lx, 136);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeStanchionSignTexture(label: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e242c';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 116);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 58px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFlatRangeStage(maxAnisotropy: number): RangeStage {
  const group = new THREE.Group();
  const shootables: THREE.Object3D[] = [];
  const colliders: StageCollider[] = [];
  const surfaces: WalkableSurface[] = [];
  const bounds: StageBounds = { minX: -72, maxX: 72, minZ: -64, maxZ: 72 };
  const targetMeta = new Map<THREE.Object3D, ShootableTarget>();
  const animatedPlates: ShootableTarget[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Expansive Flat Range Floor (180m x 180m)
  const floorTex = track(makeConcreteFloorTexture(maxAnisotropy));

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const floorGeo = track(new THREE.PlaneGeometry(180, 180));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  shootables.push(floor);

  // Subtle shooting lane apron border stripes (at player spawn Z = 0)
  const laneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.7,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const firingLineGeo = track(new THREE.PlaneGeometry(20, 0.16));
  const firingLine = new THREE.Mesh(firingLineGeo, laneMat);
  firingLine.rotation.x = -Math.PI / 2;
  firingLine.position.set(0, 0.015, -1.6);
  firingLine.receiveShadow = true;
  group.add(firingLine);

  // Subtle painted lane divider lines running downrange
  const laneDashGeo = track(new THREE.PlaneGeometry(0.09, 54));
  const lanePaintMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.8,
      transparent: true,
      opacity: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  for (const lx of [-5.8, -2.0, 2.0, 5.8]) {
    const dash = new THREE.Mesh(laneDashGeo, lanePaintMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(lx, 0.012, -29);
    group.add(dash);
  }

  // Distance Markers on flat floor + Standing Distance Stanchions (10m, 25m, 50m)
  const darkSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.55, metalness: 0.72 })
  );
  const benchWoodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x6b4e35, roughness: 0.84, metalness: 0.04 })
  );
  const ammoCanMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b4932, roughness: 0.65, metalness: 0.35 })
  );
  const sandbagMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8d7f63, roughness: 0.94, metalness: 0.02 })
  );
  const roofSheetMat = track(
    new THREE.MeshStandardMaterial({ color: 0x303640, roughness: 0.68, metalness: 0.48 })
  );
  const bayLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    })
  );
  const rubberTireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.92, metalness: 0.04 })
  );
  const redFlagMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.78, side: THREE.DoubleSide })
  );

  const distances = [10, 25, 50];
  const stanchionPostGeo = track(new THREE.CylinderGeometry(0.04, 0.05, 1.35, 8));
  const stanchionBoardGeo = track(new THREE.BoxGeometry(0.95, 0.48, 0.06));
  for (const d of distances) {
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
    const lineGeo = track(new THREE.PlaneGeometry(7.5, 1.4));
    const lineMesh = new THREE.Mesh(lineGeo, lineMat);
    lineMesh.rotation.x = -Math.PI / 2;
    lineMesh.position.set(0, 0.02, -d);
    group.add(lineMesh);

    const signTex = track(makeStanchionSignTexture(`${d}M`, maxAnisotropy));
    const signMat = track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, metalness: 0.15 }));
    for (const sx of [-9.4, 9.4]) {
      const post = new THREE.Mesh(stanchionPostGeo, darkSteelMat);
      post.position.set(sx, 0.675, -d);
      post.castShadow = true;
      const board = new THREE.Mesh(stanchionBoardGeo, signMat);
      board.position.set(sx, 1.35, -d);
      board.castShadow = true;
      group.add(post, board);
      shootables.push(post, board);
      colliders.push({
        minX: sx - 0.48,
        maxX: sx + 0.48,
        minY: 0,
        maxY: 1.6,
        minZ: -d - 0.14,
        maxZ: -d + 0.14,
      });
    }
  }

  // Covered Firing Line Bay Shelter (posts wide at x = ±10.5 so center lanes stay completely open)
  const shelterPostGeo = track(new THREE.BoxGeometry(0.24, 3.6, 0.24));
  for (const px of [-10.5, 10.5]) {
    for (const pz of [-1.4, 3.4]) {
      const p = new THREE.Mesh(shelterPostGeo, darkSteelMat);
      p.position.set(px, 1.8, pz);
      p.castShadow = true;
      p.receiveShadow = true;
      group.add(p);
      shootables.push(p);
      colliders.push({
        minX: px - 0.18,
        maxX: px + 0.18,
        minY: 0,
        maxY: 3.6,
        minZ: pz - 0.18,
        maxZ: pz + 0.18,
      });
    }
  }
  const shelterRoof = new THREE.Mesh(track(new THREE.BoxGeometry(22.2, 0.18, 5.8)), roofSheetMat);
  shelterRoof.position.set(0, 3.68, 1.0);
  shelterRoof.rotation.x = 0.04;
  shelterRoof.castShadow = true;
  shelterRoof.receiveShadow = true;
  group.add(shelterRoof);
  shootables.push(shelterRoof);

  // Under-canopy strip lights & header banner
  const stripGeo = track(new THREE.BoxGeometry(2.6, 0.08, 0.28));
  for (const lx of [-6.0, 0, 6.0]) {
    const strip = new THREE.Mesh(stripGeo, bayLightMat);
    strip.position.set(lx, 3.55, 0.8);
    group.add(strip);
  }
  const bannerTex = track(makeRangeBannerTexture(maxAnisotropy));
  const bannerMat = track(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.55, metalness: 0.2 }));
  const bannerMesh = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 1.05, 0.12)), bannerMat);
  bannerMesh.position.set(0, 3.18, -1.42);
  group.add(bannerMesh);

  // Flanking Shooting Benches with Ammo Cans & Sandbag Rests (x = ±8.2, z = -1.1)
  const benchTopGeo = track(new THREE.BoxGeometry(2.1, 0.1, 0.95));
  const benchLegGeo = track(new THREE.BoxGeometry(0.1, 0.82, 0.1));
  const ammoCanGeo = track(new THREE.BoxGeometry(0.36, 0.22, 0.18));
  const bagGeo = track(new THREE.BoxGeometry(0.42, 0.14, 0.24));
  for (const side of [-1, 1] as const) {
    const bx = side * 8.2;
    const bz = -1.1;
    const top = new THREE.Mesh(benchTopGeo, benchWoodMat);
    top.position.set(bx, 0.84, bz);
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);
    shootables.push(top);
    colliders.push({
      minX: bx - 1.05,
      maxX: bx + 1.05,
      minY: 0,
      maxY: 0.9,
      minZ: bz - 0.5,
      maxZ: bz + 0.5,
    });
    surfaces.push({
      minX: bx - 1.05,
      maxX: bx + 1.05,
      minZ: bz - 0.5,
      maxZ: bz + 0.5,
      maxY: 0.89,
      yAt: () => 0.89,
    });
    for (const ox of [-0.9, 0.9]) {
      for (const oz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(benchLegGeo, darkSteelMat);
        leg.position.set(bx + ox, 0.41, bz + oz);
        leg.castShadow = true;
        group.add(leg);
        shootables.push(leg);
      }
    }
    const can = new THREE.Mesh(ammoCanGeo, ammoCanMat);
    can.position.set(bx - side * 0.48, 1.0, bz + 0.12);
    can.rotation.y = side * 0.22;
    can.castShadow = true;
    group.add(can);
    const bag = new THREE.Mesh(bagGeo, sandbagMat);
    bag.position.set(bx + side * 0.35, 0.96, bz - 0.18);
    bag.castShadow = true;
    group.add(bag);
    shootables.push(can, bag);
  }

  // Upgraded Bullet-Trap Backstop Berm, Timber Baffles, Tires & Flanking Earth Berms
  const bermMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4046,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const gravelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4c473f,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  const backstopGeo = track(new THREE.BoxGeometry(110, 4.2, 5.2));
  const backstop = new THREE.Mesh(backstopGeo, bermMat);
  backstop.position.set(0, 2.1, -68);
  backstop.receiveShadow = true;
  backstop.castShadow = true;
  group.add(backstop);
  shootables.push(backstop);
  colliders.push({ minX: -55, maxX: 55, minY: 0, maxY: 4.2, minZ: -70.6, maxZ: -65.4 });

  const bermSlope = new THREE.Mesh(track(new THREE.BoxGeometry(108, 1.4, 3.2)), gravelMat);
  bermSlope.position.set(0, 0.55, -65.2);
  bermSlope.rotation.x = 0.42;
  bermSlope.receiveShadow = true;
  group.add(bermSlope);
  shootables.push(bermSlope);
  colliders.push({ minX: -54, maxX: 54, minY: 0, maxY: 1.45, minZ: -66.8, maxZ: -63.6 });

  // Timber acoustic baffle slats across backstop face
  const baffleGeo = track(new THREE.BoxGeometry(18, 0.24, 0.22));
  for (let bx = -36; bx <= 36; bx += 20) {
    for (const by of [2.5, 3.3, 3.9]) {
      const slat = new THREE.Mesh(baffleGeo, benchWoodMat);
      slat.position.set(bx, by, -65.3);
      group.add(slat);
      shootables.push(slat);
    }
  }

  // Instanced tire impact-trap stacks along backstop base
  const tireGeo = track(new THREE.TorusGeometry(0.36, 0.14, 8, 14));
  const tireCount = 36;
  const tireInst = new THREE.InstancedMesh(tireGeo, rubberTireMat, tireCount);
  tireInst.castShadow = true;
  tireInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tireCount; i++) {
    const tx = -27 + (i % 18) * 3.15;
    const row = Math.floor(i / 18);
    dummy.position.set(tx, 0.5 + row * 0.48, -64.7 + row * 0.35);
    dummy.rotation.set(0.28, (i % 3) * 0.12 - 0.12, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    tireInst.setMatrixAt(i, dummy.matrix);
  }
  tireInst.instanceMatrix.needsUpdate = true;
  tireInst.computeBoundingSphere();
  group.add(tireInst);
  shootables.push(tireInst);

  // Red range safety flags atop backstop berm
  const flagPoleGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 3.4, 8));
  const flagClothGeo = track(new THREE.PlaneGeometry(1.15, 0.65));
  for (const fx of [-22, 0, 22]) {
    const pole = new THREE.Mesh(flagPoleGeo, darkSteelMat);
    pole.position.set(fx, 5.7, -67.5);
    const cloth = new THREE.Mesh(flagClothGeo, redFlagMat);
    cloth.position.set(fx + 0.58, 7.05, -67.5);
    cloth.rotation.y = 0.25;
    group.add(pole, cloth);
  }

  // Flanking Side Berms & Perimeter Range Fence Posts
  const sideBermGeo = track(new THREE.BoxGeometry(5.5, 2.8, 86));
  for (const sx of [-28, 28]) {
    const sb = new THREE.Mesh(sideBermGeo, gravelMat);
    sb.position.set(sx, 1.4, -32);
    sb.receiveShadow = true;
    sb.castShadow = true;
    group.add(sb);
    shootables.push(sb);
    colliders.push({ minX: sx - 2.75, maxX: sx + 2.75, minY: 0, maxY: 2.8, minZ: -75, maxZ: 11 });
  }
  const fencePostGeo = track(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8));
  const fencePosts: Array<[number, number]> = [];
  for (let fz = -62; fz <= 12; fz += 6) {
    fencePosts.push([-24.5, fz], [24.5, fz]);
  }
  const fenceInst = new THREE.InstancedMesh(fencePostGeo, darkSteelMat, fencePosts.length);
  fencePosts.forEach(([px, pz], idx) => {
    dummy.position.set(px, 1.3, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fenceInst.setMatrixAt(idx, dummy.matrix);
    colliders.push({ minX: px - 0.07, maxX: px + 0.07, minY: 0, maxY: 2.6, minZ: pz - 0.07, maxZ: pz + 0.07, radius: 0.07 });
  });
  fenceInst.instanceMatrix.needsUpdate = true;
  fenceInst.computeBoundingSphere();
  group.add(fenceInst);
  shootables.push(fenceInst);

  // 2. Non-enemy Inanimate Range Targets (Bullseye Boards + Steel Plates - Solo Only)
  const targetsGroup = new THREE.Group();
  group.add(targetsGroup);
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4c35,
    roughness: 0.85,
    metalness: 0.02,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    roughness: 0.35,
    metalness: 0.85,
  });
  const bullseyeTex = makeBullseyeTexture(maxAnisotropy);
  const bullseyeMat = new THREE.MeshStandardMaterial({
    map: bullseyeTex,
    roughness: 0.78,
    metalness: 0.02,
  });
  disposables.push(woodMat, steelMat, bullseyeTex, bullseyeMat);

  // Bullseye wooden boards at 10m, 25m, 50m
  const bullseyePlacements: Array<[number, number]> = [
    [-3.2, -10],
    [3.2, -10],
    [-4.5, -25],
    [0, -25],
    [4.5, -50],
  ];

  for (const [tx, tz] of bullseyePlacements) {
    const stand = new THREE.Group();
    stand.position.set(tx, 0, tz);

    // 2 wooden legs + base crossbar (grounded at Y = 0)
    const legGeo = new THREE.BoxGeometry(0.08, 1.85, 0.08);
    const leftLeg = new THREE.Mesh(legGeo, woodMat);
    leftLeg.position.set(-0.48, 0.925, 0);
    leftLeg.castShadow = true;
    leftLeg.receiveShadow = true;
    const rightLeg = new THREE.Mesh(legGeo, woodMat);
    rightLeg.position.set(0.48, 0.925, 0);
    rightLeg.castShadow = true;
    rightLeg.receiveShadow = true;

    const footGeo = new THREE.BoxGeometry(1.15, 0.06, 0.55);
    const foot = new THREE.Mesh(footGeo, woodMat);
    foot.position.set(0, 0.03, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;

    const boardGeo = new THREE.BoxGeometry(0.95, 0.95, 0.04);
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
    disposables.push(legGeo, footGeo, boardGeo);
  }

  // Reactive Steel Plates at 15m and 35m (swing back with a crisp metallic *ping* on hit)
  const platePlacements: Array<[number, number]> = [
    [-1.3, -15],
    [1.3, -15],
    [-2.2, -35],
    [2.2, -35],
  ];

  for (const [px, pz] of platePlacements) {
    const postGroup = new THREE.Group();
    postGroup.position.set(px, 0, pz);

    const postGeo = new THREE.CylinderGeometry(0.035, 0.045, 1.35, 12);
    const post = new THREE.Mesh(postGeo, steelMat);
    post.position.set(0, 0.675, 0);
    post.castShadow = true;
    post.receiveShadow = true;

    const baseGeo = new THREE.BoxGeometry(0.45, 0.05, 0.45);
    const base = new THREE.Mesh(baseGeo, steelMat);
    base.position.set(0, 0.025, 0);
    base.castShadow = true;
    base.receiveShadow = true;

    // Hinge pivot at top of post
    const platePivot = new THREE.Group();
    platePivot.position.set(0, 1.35, 0);

    const discGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24);
    discGeo.rotateX(Math.PI / 2);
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
    disposables.push(postGeo, baseGeo, discGeo);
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
