import * as THREE from 'three';
import type { CompactPose } from './network';
import type { PlayerMatchState, WeaponId } from './types';

export type TeamRelation = 'ally' | 'enemy' | null;

function drawNameplateCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  name: string,
  color: string,
  hp: number,
  shield: number,
  relation: TeamRelation = null,
  invulnerable = false
): void {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const boxH = relation === 'ally' ? 68 : 62;
  ctx.fillStyle = 'rgba(12, 14, 20, 0.86)';
  ctx.fillRect(10, 4, 236, boxH);
  ctx.strokeStyle = invulnerable ? '#fde047' : relation === 'ally' ? '#22d3ee' : color;
  ctx.lineWidth = invulnerable ? 4 : 3;
  ctx.strokeRect(10, 4, 236, boxH);

  const baseLabel =
    relation === 'ally'
      ? `[味方] ${name.slice(0, 10)}`
      : relation === 'enemy'
        ? `[敵] ${name.slice(0, 11)}`
        : name.slice(0, 13);
  const label = invulnerable ? `[無敵] ${baseLabel}` : baseLabel;

  ctx.font = 'bold 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = invulnerable ? '#fde047' : relation === 'ally' ? '#67e8f9' : '#f8fafc';
  ctx.fillText(label, 128, 26);

  const safeShield = Math.max(0, Math.ceil(shield));
  const safeHp = Math.max(0, Math.ceil(hp));
  const shieldFrac = Math.max(0, Math.min(1, shield / 50));
  const hpFrac = Math.max(0, Math.min(1, hp / 100));

  if (relation === 'ally') {
    ctx.font = 'bold 12px "Plus Jakarta Sans", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`HP ${safeHp}  ·  SH ${safeShield}`, 128, 41);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(24, 46, 208, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(24, 46, Math.round(208 * shieldFrac), 6);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(24, 55, 208, 10);
    ctx.fillStyle =
      hpFrac > 0.5 ? '#4ade80' : hpFrac > 0.25 ? '#fbbf24' : '#f43f5e';
    ctx.fillRect(24, 55, Math.round(208 * hpFrac), 10);
    return;
  }

  if (shieldFrac > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(24, 39, 208, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(24, 39, Math.round(208 * shieldFrac), 6);
  }

  const hpY = shieldFrac > 0 ? 49 : 45;
  const hpH = shieldFrac > 0 ? 10 : 11;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(24, hpY, 208, hpH);

  ctx.fillStyle =
    hpFrac > 0.5 ? '#34d399' : hpFrac > 0.25 ? '#fbbf24' : '#f43f5e';
  ctx.fillRect(24, hpY, Math.round(208 * hpFrac), hpH);
}

function createOperatorHeadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Matte charcoal balaclava base
  ctx.fillStyle = '#252930';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle tactical fabric weave shading
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.05)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Exposed natural skin eye slit (centered at u=0.5 -> x=256)
  const cx = 256;
  ctx.fillStyle = '#c89e7c';
  ctx.beginPath();
  ctx.roundRect(cx - 56, 78, 112, 42, 14);
  ctx.fill();

  // Brow & nose bridge shadow
  ctx.fillStyle = 'rgba(60, 35, 22, 0.25)';
  ctx.fillRect(cx - 54, 78, 108, 10);

  // Realistic eyes inside slit
  for (const ex of [cx - 26, cx + 26]) {
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.ellipse(ex, 99, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2b241d';
    ctx.beginPath();
    ctx.arc(ex, 99, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#111317';
    ctx.beginPath();
    ctx.arc(ex, 99, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Balaclava nose-mouth seam & breathing mesh panel
  ctx.fillStyle = '#1b1f25';
  ctx.beginPath();
  ctx.roundRect(cx - 32, 134, 64, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 30, 136, 60, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOperatorVestTexture(accentHex: string, relation: TeamRelation = null): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Combat BDU shirt base (olive-slate or tactical charcoal)
  ctx.fillStyle = relation === 'ally' ? '#2c3d38' : '#31362d';
  ctx.fillRect(0, 0, 256, 256);

  // Plate carrier body (coyote/dark olive rig)
  ctx.fillStyle = '#232722';
  ctx.fillRect(24, 24, 208, 196);

  // MOLLE webbing rows
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let y = 52; y <= 140; y += 22) {
    ctx.fillRect(34, y, 188, 6);
  }

  // Chest triple magazine pouches
  ctx.fillStyle = '#1b1e1a';
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const px = 40 + i * 62;
    ctx.fillRect(px, 148, 52, 62);
    ctx.strokeRect(px, 148, 52, 62);
    // Pouch flap
    ctx.fillStyle = '#2a2e28';
    ctx.fillRect(px + 2, 148, 48, 20);
    ctx.fillStyle = '#1b1e1a';
  }

  // Shoulder straps & subtle team/player IFF patch
  ctx.fillStyle = '#181a17';
  ctx.fillRect(26, 0, 38, 40);
  ctx.fillRect(192, 0, 38, 40);

  // Colored IFF morale patch on upper chest for clear multiplayer recognition
  ctx.fillStyle = accentHex;
  ctx.fillRect(88, 34, 80, 14);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(88, 34, 80, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMiniatureThirdPersonGun(weaponId: WeaponId): {
  group: THREE.Group;
  muzzleTip: THREE.Object3D;
} {
  const g = new THREE.Group();
  const gunMetal = new THREE.MeshStandardMaterial({
    color: 0x22262c,
    roughness: 0.42,
    metalness: 0.78,
  });
  const woodTint =
    weaponId === 'ak74' ||
    weaponId === 'kar98k' ||
    weaponId === 'svd' ||
    weaponId === 'm870' ||
    weaponId === 'ithaca37' ||
    weaponId === 'stg44' ||
    weaponId === 'tommy';
  const gunAccent = new THREE.MeshStandardMaterial({
    color: woodTint ? 0x6b4226 : 0x343942,
    roughness: 0.7,
    metalness: woodTint ? 0.08 : 0.4,
  });

  const muzzleTip = new THREE.Object3D();

  if (weaponId === 'glock17' || weaponId === 'm9') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.044, 0.25), gunMetal);
    slide.position.set(0, 0.02, -0.085);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.05), gunAccent);
    grip.position.set(0, -0.045, 0.0);
    grip.rotation.x = 0.22;
    muzzleTip.position.set(0, 0.024, -0.23);
    g.add(slide, grip, muzzleTip);
  } else if (weaponId === 'm11a1' || weaponId === 'uzi') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.054, 0.078, weaponId === 'uzi' ? 0.34 : 0.3),
      gunMetal
    );
    body.position.set(0, 0.015, -0.1);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, weaponId === 'uzi' ? 0.18 : 0.14, 8),
      gunMetal
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.32);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.18, 0.044), gunMetal);
    mag.position.set(0, -0.09, weaponId === 'uzi' ? -0.05 : -0.03);
    muzzleTip.position.set(0, 0.02, -0.41);
    g.add(body, barrel, mag, muzzleTip);
  } else if (weaponId === 'p90') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.135, 0.56), gunAccent);
    hull.position.set(0, 0.0, -0.12);
    const topMag = new THREE.Mesh(
      new THREE.BoxGeometry(0.054, 0.036, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x7c582d, roughness: 0.35 })
    );
    topMag.position.set(0, 0.08, -0.16);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.025, -0.43);
    muzzleTip.position.set(0, 0.025, -0.49);
    g.add(hull, topMag, barrel, muzzleTip);
  } else if (
    weaponId === 'm870' ||
    weaponId === 'mossberg500' ||
    weaponId === 'ithaca37' ||
    weaponId === 'benelli_m4'
  ) {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.085, 0.28), gunMetal);
    receiver.position.set(0, 0.012, -0.06);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.095, 0.28), gunAccent);
    stock.position.set(0, -0.01, 0.2);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.56, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.44);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8), gunMetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.004, -0.4);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.054, 0.22), gunAccent);
    pump.position.set(0, -0.012, -0.34);
    muzzleTip.position.set(0, 0.028, -0.73);
    g.add(receiver, stock, barrel, tube, pump, muzzleTip);
  } else if (weaponId === 'tommy') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.08, 0.3), gunMetal);
    receiver.position.set(0, 0.015, -0.07);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.022, -0.36);
    const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.09, 0.14), gunAccent);
    foregrip.position.set(0, -0.04, -0.28);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.095, 0.26), gunAccent);
    stock.position.set(0, -0.015, 0.18);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.058, 14), gunMetal);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, -0.095, -0.14);
    muzzleTip.position.set(0, 0.022, -0.54);
    g.add(receiver, barrel, foregrip, stock, drum, muzzleTip);
  } else if (
    weaponId === 'kar98k' ||
    weaponId === 'svd' ||
    weaponId === 'm700' ||
    weaponId === 'psg1'
  ) {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.078, 0.74), gunAccent);
    stock.position.set(0, -0.005, -0.14);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.56, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.45);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.25, 8), gunMetal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.07, -0.14);
    muzzleTip.position.set(0, 0.028, -0.74);
    g.add(stock, barrel, scope, muzzleTip);
    if (weaponId !== 'kar98k') {
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.078), gunMetal);
      mag.position.set(0, -0.085, -0.12);
      g.add(mag);
    }
  } else {
    // M4, AK-74, StG44
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.34), gunMetal);
    receiver.position.set(0, 0.01, -0.08);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.07, 0.28), gunAccent);
    handguard.position.set(0, 0.014, -0.34);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.24, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.56);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.1, 0.24), gunAccent);
    stock.position.set(0, -0.005, 0.18);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.18, 0.068), gunAccent);
    mag.position.set(0, -0.095, -0.14);
    mag.rotation.x = weaponId === 'ak74' || weaponId === 'stg44' ? -0.32 : -0.14;
    muzzleTip.position.set(0, 0.02, -0.69);
    g.add(receiver, handguard, barrel, stock, mag, muzzleTip);
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
    }
  });

  return { group: g, muzzleTip };
}

export class RemotePlayerAvatar {
  public readonly id: string;
  public readonly root: THREE.Group;
  public readonly hitMeshes: THREE.Object3D[] = [];

  private bodyPivot: THREE.Group;
  private upperAimPivot: THREE.Group;
  private leftLegPivot: THREE.Group;
  private rightLegPivot: THREE.Group;
  private leftKneePivot: THREE.Group;
  private rightKneePivot: THREE.Group;
  private gunHolder: THREE.Group;
  private currentGun: { group: THREE.Group; muzzleTip: THREE.Object3D } | null = null;
  private currentWeaponId: WeaponId | null = null;
  private muzzleFlash: THREE.Mesh;
  private muzzleFlashTimer = 0;

  private nameplateSprite: THREE.Sprite;
  private nameplateCanvas: HTMLCanvasElement;
  private nameplateCtx: CanvasRenderingContext2D;
  private nameplateTex: THREE.CanvasTexture;
  private headTex: THREE.CanvasTexture;
  private vestTex: THREE.CanvasTexture;
  private lastLabelKey = '';

  private targetPos = new THREE.Vector3();
  private estVel = new THREE.Vector3();
  private lastPoseTimeMs = 0;
  private poseAge = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private walkPhase = 0;
  private sliding = false;
  private crouching = false;
  private alive = true;
  private invulnerable = false;
  private invulnPulse = 0;
  private inArmory = true;
  private hitFlashTimer = 0;
  private vestMat: THREE.MeshStandardMaterial;
  private accentPatchMat: THREE.MeshStandardMaterial;
  private thermalMats: THREE.MeshStandardMaterial[] = [];
  private thermalActive = false;
  private flashlightOn = false;
  private flashlightLens: THREE.Mesh;
  private flashlightBeam: THREE.Mesh;
  private lastShirtColor: string;
  private lastRelation: TeamRelation;

  constructor(state: PlayerMatchState, relation: TeamRelation = null) {
    this.id = state.id;
    this.lastShirtColor = state.color;
    this.lastRelation = relation;

    this.root = new THREE.Group();
    this.root.position.set(state.x, state.y, state.z);
    this.targetPos.set(state.x, state.y, state.z);
    this.targetYaw = state.yaw;
    this.targetPitch = state.pitch;

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    // Realistic Tactical Operator Materials
    this.headTex = createOperatorHeadTexture();
    const headSideMat = new THREE.MeshStandardMaterial({
      map: this.headTex,
      roughness: 0.78,
      metalness: 0.04,
    });
    const balaclavaMat = new THREE.MeshStandardMaterial({
      color: 0x252930,
      roughness: 0.85,
      metalness: 0.04,
    });
    const helmetMat = new THREE.MeshStandardMaterial({
      color: 0x2c3128,
      roughness: 0.56,
      metalness: 0.18,
    });
    const goggleLensMat = new THREE.MeshStandardMaterial({
      color: 0x121820,
      roughness: 0.16,
      metalness: 0.75,
    });
    this.vestTex = createOperatorVestTexture(state.color, relation);
    this.vestMat = new THREE.MeshStandardMaterial({
      map: this.vestTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    const bduSleeveMat = new THREE.MeshStandardMaterial({
      color: 0x33392e,
      roughness: 0.86,
      metalness: 0.04,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e22,
      roughness: 0.82,
      metalness: 0.08,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x2f352b,
      roughness: 0.86,
      metalness: 0.04,
    });
    const kneePadMat = new THREE.MeshStandardMaterial({
      color: 0x1e2124,
      roughness: 0.62,
      metalness: 0.14,
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: 0x1b1815,
      roughness: 0.72,
      metalness: 0.1,
    });
    this.accentPatchMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(state.color),
      roughness: 0.55,
      metalness: 0.1,
    });
    this.thermalMats = [
      headSideMat,
      balaclavaMat,
      helmetMat,
      this.vestMat,
      bduSleeveMat,
      gloveMat,
      pantsMat,
      kneePadMat,
      bootMat,
      this.accentPatchMat,
    ];

    const tagHit = (mesh: THREE.Mesh, hitbox: 'head' | 'body') => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.playerId = state.id;
      mesh.userData.hitbox = hitbox;
      this.hitMeshes.push(mesh);
    };

    // 1. Articulated Tactical Legs (thigh + knee pad + shin + combat boot, hip pivot at y=0.72)
    const thighGeo = new THREE.BoxGeometry(0.21, 0.37, 0.22);
    const shinGeo = new THREE.BoxGeometry(0.185, 0.35, 0.2);
    const kneePadGeo = new THREE.BoxGeometry(0.195, 0.11, 0.05);
    const bootGeo = new THREE.BoxGeometry(0.2, 0.13, 0.28);

    const buildLeg = (sideX: number) => {
      const hipPivot = new THREE.Group();
      hipPivot.position.set(sideX, 0.72, 0);

      const thighMesh = new THREE.Mesh(thighGeo, pantsMat);
      thighMesh.position.set(0, -0.185, 0);
      tagHit(thighMesh, 'body');
      hipPivot.add(thighMesh);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.36, 0);

      const shinMesh = new THREE.Mesh(shinGeo, pantsMat);
      shinMesh.position.set(0, -0.175, 0);
      tagHit(shinMesh, 'body');

      const kneePad = new THREE.Mesh(kneePadGeo, kneePadMat);
      kneePad.position.set(0, -0.02, -0.105);
      tagHit(kneePad, 'body');

      const bootMesh = new THREE.Mesh(bootGeo, bootMat);
      bootMesh.position.set(0, -0.295, -0.035);
      tagHit(bootMesh, 'body');

      kneePivot.add(shinMesh, kneePad, bootMesh);
      hipPivot.add(kneePivot);
      return { hipPivot, kneePivot };
    };

    const leftLeg = buildLeg(-0.135);
    this.leftLegPivot = leftLeg.hipPivot;
    this.leftKneePivot = leftLeg.kneePivot;

    const rightLeg = buildLeg(0.135);
    this.rightLegPivot = rightLeg.hipPivot;
    this.rightKneePivot = rightLeg.kneePivot;

    this.bodyPivot.add(this.leftLegPivot, this.rightLegPivot);

    // 2. Tactical Torso + Plate Carrier Rig (y = 0.72 .. 1.40)
    const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.68, 0.27), this.vestMat);
    torsoMesh.position.set(0, 1.06, 0);
    tagHit(torsoMesh, 'body');
    this.bodyPivot.add(torsoMesh);

    // Plate carrier side cummerbund & battle belt
    const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.29), kneePadMat);
    beltMesh.position.set(0, 0.75, 0);
    tagHit(beltMesh, 'body');
    this.bodyPivot.add(beltMesh);

    const chestPlateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.31), helmetMat);
    chestPlateMesh.position.set(0, 1.12, 0);
    tagHit(chestPlateMesh, 'body');
    this.bodyPivot.add(chestPlateMesh);

    // 3. Upper Aim Pivot at shoulder line (y = 1.38m)
    this.upperAimPivot = new THREE.Group();
    this.upperAimPivot.position.set(0, 1.38, 0);
    this.bodyPivot.add(this.upperAimPivot);

    // 4. Tactical Helmeted Head (centered around y = 1.60m)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.22, 0);

    const headCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, 0.26, 20, 1, true),
      headSideMat
    );
    headCyl.rotation.y = Math.PI;
    tagHit(headCyl, 'head');

    const headTopCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      balaclavaMat
    );
    headTopCap.scale.set(1, 0.45, 1);
    headTopCap.position.set(0, 0.13, 0);
    tagHit(headTopCap, 'head');

    const headBotCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      balaclavaMat
    );
    headBotCap.scale.set(1, 0.35, 1);
    headBotCap.position.set(0, -0.13, 0);
    tagHit(headBotCap, 'head');

    // FAST-style tactical ballistic helmet shell + NVG shroud + tactical goggles
    const helmetShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.192, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      helmetMat
    );
    helmetShell.position.set(0, 0.08, 0.01);
    helmetShell.scale.set(1.0, 0.92, 1.08);
    tagHit(helmetShell, 'head');

    const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, 0.03), kneePadMat);
    nvgMount.position.set(0, 0.145, -0.195);
    tagHit(nvgMount, 'head');

    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.068, 0.055), goggleLensMat);
    goggles.position.set(0, 0.035, -0.155);
    tagHit(goggles, 'head');

    const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.08, 0.035), kneePadMat);
    goggleFrame.position.set(0, 0.035, -0.145);
    tagHit(goggleFrame, 'head');

    headGroup.add(headCyl, headTopCap, headBotCap, helmetShell, nvgMount, goggleFrame, goggles);
    this.upperAimPivot.add(headGroup);

    // 5. Realistic Tactical Arms (BDU sleeves + shoulder IFF patch + dark tactical gloves)
    const armUpperGeo = new THREE.BoxGeometry(0.17, 0.17, 0.27);
    const forearmGeo = new THREE.BoxGeometry(0.145, 0.145, 0.24);
    const gloveGeo = new THREE.BoxGeometry(0.13, 0.12, 0.11);

    // Right Arm (holding grip)
    const rightShoulder = new THREE.Mesh(armUpperGeo, bduSleeveMat);
    rightShoulder.position.set(0.32, -0.07, -0.05);
    tagHit(rightShoulder, 'body');

    const rightPatch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.09), this.accentPatchMat);
    rightPatch.position.set(0.408, -0.05, -0.04);

    const rightForearm = new THREE.Mesh(forearmGeo, bduSleeveMat);
    rightForearm.position.set(0.28, -0.09, -0.24);
    rightForearm.rotation.y = 0.26;
    tagHit(rightForearm, 'body');

    const rightGlove = new THREE.Mesh(gloveGeo, gloveMat);
    rightGlove.position.set(0.21, -0.095, -0.35);
    rightGlove.rotation.y = 0.26;
    tagHit(rightGlove, 'body');

    // Left Arm (supporting handguard)
    const leftShoulder = new THREE.Mesh(armUpperGeo, bduSleeveMat);
    leftShoulder.position.set(-0.31, -0.07, -0.06);
    tagHit(leftShoulder, 'body');

    const leftPatch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.09), this.accentPatchMat);
    leftPatch.position.set(-0.398, -0.05, -0.05);

    const leftForearm = new THREE.Mesh(forearmGeo, bduSleeveMat);
    leftForearm.position.set(-0.16, -0.1, -0.29);
    leftForearm.rotation.y = -0.58;
    tagHit(leftForearm, 'body');

    const leftGlove = new THREE.Mesh(gloveGeo, gloveMat);
    leftGlove.position.set(-0.04, -0.1, -0.4);
    leftGlove.rotation.y = -0.58;
    tagHit(leftGlove, 'body');

    this.upperAimPivot.add(
      rightShoulder,
      rightPatch,
      rightForearm,
      rightGlove,
      leftShoulder,
      leftPatch,
      leftForearm,
      leftGlove
    );

    // 6. Held Gun Holder
    this.gunHolder = new THREE.Group();
    this.gunHolder.position.set(0.15, -0.08, -0.34);
    this.upperAimPivot.add(this.gunHolder);

    // Remote Muzzle Flash
    this.muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 6, 6),
      new THREE.MeshBasicMaterial({
        color: 0xffd27d,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.muzzleFlash.visible = false;
    this.gunHolder.add(this.muzzleFlash);

    // Remote Weapon Tactical Flashlight Lens + Volumetric Beam Cone
    this.flashlightLens = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 8),
      new THREE.MeshBasicMaterial({
        color: 0xfff8dc,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.flashlightLens.visible = false;
    this.gunHolder.add(this.flashlightLens);

    const beamGeo = new THREE.CylinderGeometry(0.018, 0.72, 10.5, 14, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, -5.25);
    this.flashlightBeam = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffeec2,
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.flashlightBeam.visible = false;
    this.gunHolder.add(this.flashlightBeam);

    this.setWeapon(state.weaponId);

    // 7. Nameplate + HP/Shield Bar above operator helmet
    const initShield = state.shield ?? 50;
    this.nameplateCanvas = document.createElement('canvas');
    this.nameplateCanvas.width = 256;
    this.nameplateCanvas.height = 76;
    this.nameplateCtx = this.nameplateCanvas.getContext('2d')!;
    drawNameplateCanvas(
      this.nameplateCanvas,
      this.nameplateCtx,
      state.name,
      state.color,
      state.hp,
      initShield,
      relation
    );
    this.nameplateTex = new THREE.CanvasTexture(this.nameplateCanvas);
    this.nameplateTex.colorSpace = THREE.SRGBColorSpace;
    this.lastLabelKey = `${state.name}|${state.color}|${Math.ceil(state.hp)}|${Math.ceil(initShield)}|${relation ?? 'none'}`;
    const spriteMat = new THREE.SpriteMaterial({
      map: this.nameplateTex,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    this.nameplateSprite = new THREE.Sprite(spriteMat);
    this.nameplateSprite.position.set(0, 2.12, 0);
    this.nameplateSprite.scale.set(1.26, 0.36, 1);
    this.bodyPivot.add(this.nameplateSprite);

    this.applyState(state, true, relation);
  }

  public setWeapon(weaponId: WeaponId): void {
    if (this.currentWeaponId === weaponId) return;
    this.currentWeaponId = weaponId;
    if (this.currentGun) {
      this.gunHolder.remove(this.currentGun.group);
      this.currentGun.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          (o as THREE.Mesh).geometry.dispose();
        }
      });
    }
    this.currentGun = buildMiniatureThirdPersonGun(weaponId);
    this.gunHolder.add(this.currentGun.group);
    this.muzzleFlash.position.copy(this.currentGun.muzzleTip.position);
    this.flashlightLens.position.copy(this.currentGun.muzzleTip.position);
    this.flashlightLens.position.y -= 0.024;
    this.flashlightLens.position.z += 0.06;
    this.flashlightBeam.position.copy(this.flashlightLens.position);
  }

  public setThermalHighlight(active: boolean): void {
    if (this.thermalActive === active) return;
    this.thermalActive = active;
    if (!active) {
      for (const m of this.thermalMats) {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
    }
  }

  private updatePoseTargets(
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    weaponId: WeaponId,
    sliding: boolean,
    crouching: boolean,
    inArmory: boolean,
    snap = false
  ): void {
    const now = performance.now();
    const dtSec = (now - this.lastPoseTimeMs) / 1000;
    const dx = x - this.targetPos.x;
    const dy = y - this.targetPos.y;
    const dz = z - this.targetPos.z;
    const dist = Math.hypot(dx, dy, dz);

    if (snap || this.lastPoseTimeMs === 0 || dtSec > 0.35 || dist > 6) {
      this.estVel.set(0, 0, 0);
      if (snap || dist > 6) {
        this.root.position.set(x, y, z);
      }
    } else if (dtSec >= 0.008) {
      const vx = THREE.MathUtils.clamp(dx / dtSec, -16, 16);
      const vy = THREE.MathUtils.clamp(dy / dtSec, -20, 20);
      const vz = THREE.MathUtils.clamp(dz / dtSec, -16, 16);
      this.estVel.set(
        THREE.MathUtils.lerp(this.estVel.x, vx, 0.65),
        THREE.MathUtils.lerp(this.estVel.y, vy, 0.65),
        THREE.MathUtils.lerp(this.estVel.z, vz, 0.65)
      );
    }

    this.lastPoseTimeMs = now;
    this.poseAge = 0;

    this.targetPos.set(x, y, z);
    this.targetYaw = yaw;
    this.targetPitch = pitch;
    this.sliding = sliding;
    this.crouching = crouching;
    this.inArmory = inArmory;
    this.root.visible = this.alive && !this.inArmory;

    if (snap) {
      this.root.position.copy(this.targetPos);
      this.root.rotation.y = this.targetYaw;
      this.upperAimPivot.rotation.x = this.targetPitch;
    }

    this.setWeapon(weaponId);
  }

  public applyPose(pose: CompactPose): void {
    this.flashlightOn = Boolean(pose.flashlight);
    this.flashlightLens.visible = this.flashlightOn && this.alive && !this.inArmory;
    this.flashlightBeam.visible = this.flashlightOn && this.alive && !this.inArmory;
    this.updatePoseTargets(
      pose.x,
      pose.y,
      pose.z,
      pose.yaw,
      pose.pitch,
      pose.weaponId,
      pose.sliding,
      pose.crouching,
      pose.inArmory,
      false
    );
  }

  public applyState(
    state: PlayerMatchState,
    snap = false,
    relation: TeamRelation = null
  ): void {
    this.alive = state.alive;
    this.invulnerable = Boolean(state.invulnerable);
    if (typeof state.flashlight === 'boolean') {
      this.flashlightOn = state.flashlight;
    }
    this.flashlightLens.visible = this.flashlightOn && this.alive && !this.inArmory;
    this.flashlightBeam.visible = this.flashlightOn && this.alive && !this.inArmory;
    this.updatePoseTargets(
      state.x,
      state.y,
      state.z,
      state.yaw,
      state.pitch,
      state.weaponId,
      state.sliding,
      Boolean(state.crouching),
      state.inArmory,
      snap
    );

    if (state.color !== this.lastShirtColor || relation !== this.lastRelation) {
      this.lastShirtColor = state.color;
      this.lastRelation = relation;
      this.accentPatchMat.color.set(state.color);
      const newVest = createOperatorVestTexture(state.color, relation);
      this.vestMat.map = newVest;
      this.vestMat.needsUpdate = true;
      this.vestTex.dispose();
      this.vestTex = newVest;
    }

    const shield = state.shield ?? 0;
    const key = `${state.name}|${state.color}|${Math.ceil(state.hp)}|${Math.ceil(shield)}|${relation ?? 'none'}|${this.invulnerable ? 1 : 0}`;
    if (key !== this.lastLabelKey) {
      this.lastLabelKey = key;
      drawNameplateCanvas(
        this.nameplateCanvas,
        this.nameplateCtx,
        state.name,
        state.color,
        state.hp,
        shield,
        relation,
        this.invulnerable
      );
      this.nameplateTex.needsUpdate = true;
    }
  }

  public triggerShotFlash(suppressed: boolean): THREE.Vector3 {
    if (!suppressed) {
      this.muzzleFlash.visible = true;
      this.muzzleFlashTimer = 0.045;
    }
    const worldMuzzle = new THREE.Vector3();
    if (this.currentGun) {
      this.currentGun.muzzleTip.getWorldPosition(worldMuzzle);
    } else {
      this.gunHolder.getWorldPosition(worldMuzzle);
    }
    return worldMuzzle;
  }

  public triggerHitFlash(): void {
    this.hitFlashTimer = 0.1;
  }

  public update(dt: number): void {
    if (!this.alive) return;

    this.poseAge += dt;
    const prevX = this.root.position.x;
    const prevY = this.root.position.y;
    const prevZ = this.root.position.z;

    const lead =
      this.poseAge < 0.14 ? Math.min(0.05, this.poseAge * 0.6) : Math.max(0, 0.05 - (this.poseAge - 0.14) * 0.35);
    const goalX = this.targetPos.x + this.estVel.x * lead;
    const goalY = this.targetPos.y + this.estVel.y * lead * 0.5;
    const goalZ = this.targetPos.z + this.estVel.z * lead;

    this.root.position.x = THREE.MathUtils.damp(this.root.position.x, goalX, 24, dt);
    this.root.position.y = THREE.MathUtils.damp(this.root.position.y, goalY, 24, dt);
    this.root.position.z = THREE.MathUtils.damp(this.root.position.z, goalZ, 24, dt);

    let diff = ((this.targetYaw - this.root.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    this.root.rotation.y += diff * Math.min(1, dt * 24);

    this.upperAimPivot.rotation.x = THREE.MathUtils.damp(
      this.upperAimPivot.rotation.x,
      THREE.MathUtils.clamp(this.targetPitch, -1.2, 1.2),
      24,
      dt
    );

    const moved =
      Math.hypot(this.root.position.x - prevX, this.root.position.z - prevZ) / Math.max(dt, 0.001);
    const vertVel = (this.root.position.y - prevY) / Math.max(dt, 0.001);
    const isAirborne = Math.abs(vertVel) > 0.85;

    if (this.sliding) {
      this.bodyPivot.position.y = THREE.MathUtils.damp(this.bodyPivot.position.y, -0.52, 16, dt);
      this.bodyPivot.rotation.x = THREE.MathUtils.damp(this.bodyPivot.rotation.x, 0.42, 14, dt);
      this.bodyPivot.rotation.z = THREE.MathUtils.damp(this.bodyPivot.rotation.z, -0.1, 14, dt);
      this.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.leftLegPivot.rotation.x, 1.22, 16, dt);
      this.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.rightLegPivot.rotation.x, 0.92, 16, dt);
      this.leftKneePivot.rotation.x = THREE.MathUtils.damp(this.leftKneePivot.rotation.x, -0.2, 16, dt);
      this.rightKneePivot.rotation.x = THREE.MathUtils.damp(this.rightKneePivot.rotation.x, -0.75, 16, dt);
      this.gunHolder.position.y = THREE.MathUtils.damp(this.gunHolder.position.y, -0.09, 14, dt);
      this.nameplateSprite.position.y = THREE.MathUtils.damp(this.nameplateSprite.position.y, 1.9, 14, dt);
    } else if (this.crouching) {
      const crouchMoving = moved > 0.4 && !isAirborne;
      if (crouchMoving) {
        this.walkPhase += dt * Math.min(11, moved * 2.1);
      }
      const stride = crouchMoving ? Math.sin(this.walkPhase) * 0.22 : 0;
      const crouchBob = crouchMoving ? Math.abs(Math.sin(this.walkPhase)) * 0.028 : 0;
      this.bodyPivot.position.y = THREE.MathUtils.damp(
        this.bodyPivot.position.y,
        -0.35 + crouchBob,
        16,
        dt
      );
      this.bodyPivot.rotation.x = THREE.MathUtils.damp(this.bodyPivot.rotation.x, -0.16, 14, dt);
      this.bodyPivot.rotation.z = THREE.MathUtils.damp(this.bodyPivot.rotation.z, 0, 14, dt);
      this.leftLegPivot.rotation.x = THREE.MathUtils.damp(
        this.leftLegPivot.rotation.x,
        1.14 + stride,
        16,
        dt
      );
      this.rightLegPivot.rotation.x = THREE.MathUtils.damp(
        this.rightLegPivot.rotation.x,
        1.06 - stride,
        16,
        dt
      );
      this.leftKneePivot.rotation.x = THREE.MathUtils.damp(
        this.leftKneePivot.rotation.x,
        -1.92 - stride * 0.4,
        16,
        dt
      );
      this.rightKneePivot.rotation.x = THREE.MathUtils.damp(
        this.rightKneePivot.rotation.x,
        -1.82 + stride * 0.4,
        16,
        dt
      );
      this.gunHolder.position.y = THREE.MathUtils.damp(this.gunHolder.position.y, -0.085, 14, dt);
      this.nameplateSprite.position.y = THREE.MathUtils.damp(this.nameplateSprite.position.y, 1.92, 14, dt);
    } else if (isAirborne) {
      this.bodyPivot.position.y = THREE.MathUtils.damp(this.bodyPivot.position.y, 0, 14, dt);
      this.bodyPivot.rotation.x = THREE.MathUtils.damp(this.bodyPivot.rotation.x, -0.08, 12, dt);
      this.bodyPivot.rotation.z = THREE.MathUtils.damp(this.bodyPivot.rotation.z, 0, 12, dt);
      this.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.leftLegPivot.rotation.x, 0.55, 14, dt);
      this.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.rightLegPivot.rotation.x, -0.45, 14, dt);
      this.leftKneePivot.rotation.x = THREE.MathUtils.damp(this.leftKneePivot.rotation.x, -0.7, 14, dt);
      this.rightKneePivot.rotation.x = THREE.MathUtils.damp(this.rightKneePivot.rotation.x, -0.25, 14, dt);
      this.gunHolder.position.y = THREE.MathUtils.damp(
        this.gunHolder.position.y,
        -0.08 + THREE.MathUtils.clamp(-vertVel * 0.005, -0.03, 0.03),
        14,
        dt
      );
      this.nameplateSprite.position.y = THREE.MathUtils.damp(this.nameplateSprite.position.y, 2.12, 14, dt);
    } else if (moved > 0.6) {
      const speedRatio = Math.min(1.25, moved / 7.5);
      this.walkPhase += dt * Math.min(16, moved * 2.3);
      const swing = Math.sin(this.walkPhase) * 0.78 * Math.min(1.1, speedRatio);
      const bounce = Math.abs(Math.sin(this.walkPhase)) * 0.055 * speedRatio;
      this.bodyPivot.position.y = THREE.MathUtils.damp(this.bodyPivot.position.y, bounce, 18, dt);
      this.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.bodyPivot.rotation.x,
        -0.1 * speedRatio,
        14,
        dt
      );
      this.bodyPivot.rotation.z = THREE.MathUtils.damp(
        this.bodyPivot.rotation.z,
        Math.cos(this.walkPhase) * 0.04 * speedRatio,
        14,
        dt
      );
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftKneePivot.rotation.x = swing < 0 ? swing * 0.55 : -swing * 0.25;
      this.rightKneePivot.rotation.x = -swing < 0 ? -swing * 0.55 : swing * 0.25;
      this.gunHolder.position.y = -0.08 + Math.sin(this.walkPhase * 2) * 0.018 * speedRatio;
      this.nameplateSprite.position.y = THREE.MathUtils.damp(this.nameplateSprite.position.y, 2.12, 14, dt);
    } else {
      this.bodyPivot.position.y = THREE.MathUtils.damp(this.bodyPivot.position.y, 0, 14, dt);
      this.bodyPivot.rotation.x = THREE.MathUtils.damp(this.bodyPivot.rotation.x, 0, 14, dt);
      this.bodyPivot.rotation.z = THREE.MathUtils.damp(this.bodyPivot.rotation.z, 0, 14, dt);
      this.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.leftLegPivot.rotation.x, 0, 14, dt);
      this.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.rightLegPivot.rotation.x, 0, 14, dt);
      this.leftKneePivot.rotation.x = THREE.MathUtils.damp(this.leftKneePivot.rotation.x, 0, 14, dt);
      this.rightKneePivot.rotation.x = THREE.MathUtils.damp(this.rightKneePivot.rotation.x, 0, 14, dt);
      this.gunHolder.position.y = THREE.MathUtils.damp(this.gunHolder.position.y, -0.08, 14, dt);
      this.nameplateSprite.position.y = THREE.MathUtils.damp(this.nameplateSprite.position.y, 2.12, 14, dt);
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlash.visible = false;
      }
    }

    if (this.thermalActive) {
      // Glowing white-amber heat signature for thermal scopes
      for (let i = 0; i < this.thermalMats.length; i++) {
        const m = this.thermalMats[i];
        if (i === 0 || i === 1 || i === 3) {
          // Core head & torso burn brightest white-yellow
          m.emissive.setHex(0xffe082);
          m.emissiveIntensity = 1.65;
        } else {
          // Limbs & gear burn warm orange
          m.emissive.setHex(0xff6d1c);
          m.emissiveIntensity = 1.2;
        }
      }
    } else if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      this.vestMat.emissive.setHex(0xffffff);
      this.vestMat.emissiveIntensity = 0.55;
    } else if (this.invulnerable) {
      this.invulnPulse += dt;
      this.vestMat.emissive.setHex(0xfde047);
      this.vestMat.emissiveIntensity = 0.28 + 0.22 * Math.sin(this.invulnPulse * 9);
    } else {
      this.vestMat.emissive.setHex(0x000000);
      this.vestMat.emissiveIntensity = 0;
    }
  }

  public dispose(): void {
    this.nameplateTex.dispose();
    this.headTex.dispose();
    this.vestTex.dispose();
    (this.nameplateSprite.material as THREE.SpriteMaterial).dispose();
    this.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.geometry.dispose();
      }
    });
  }
}
