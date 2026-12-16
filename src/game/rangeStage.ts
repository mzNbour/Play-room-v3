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

