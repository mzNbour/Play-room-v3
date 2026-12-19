import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildGripAttachment,
  buildMuzzleAttachment,
  buildOpticAttachment,
  buildStockAttachment,
} from './attachments';
import { applyWorldSpaceMapUVs } from './aiStageTextures';
import { ballisticAudio } from './audio';
import { createFactoryStage } from './factoryStage';
import { createDesertStage } from './desertStage';
import { createGunMaterialLibrary, type GunMaterialLibrary } from './materials';
import { createMountainStage } from './mountainStage';
import type { RangeStage } from './rangeStage';
import type {
  CompactPose,
  HitFeedbackEvent,
  MultiplayerClient,
  RemotePingEvent,
  RemoteShotEvent,
  RemoteTacticalEvent,
} from './network';
import { RemotePlayerAvatar, type TeamRelation } from './remotePlayer';
import { createRuinedCityStage } from './ruinedCityStage';
import { createShinjukuStage } from './shinjukuStage';
import { createUrbanStage } from './urbanStage';
import type {
  ArticulatedWeapon,
  AttachmentSlot,
  DamageNumberEvent,
  FireMode,
  GripId,
  HitmarkerSnapshot,
  HudSnapshot,
  MagId,
  MedkitDrop,
  MinimapFrameData,
  MuzzleId,
  OpticId,
  PingKind,
  PlayerMatchState,
  ProjectedPing,
  RebootCard,
  RoomSnapshot,
  ScopeVisionMode,
  SkinId,
  SpawnPoint,
  StageId,
  StockId,
  TacticalId,
  TacticalPing,
  TeamId,
  TimeOfDay,
  WeaponId,
  WeaponLoadout,
} from './types';
import { WeaponThumbnailRenderer } from './weaponThumbnails';
import { createTacticalAssetKit, type TacticalAssetKit } from './tacticalModels';
import { buildWeaponModel } from './weaponModels';
import {
  DEFAULT_LOADOUT,
  getEffectiveMagSize,
  GRIPS,
  MAGAZINES,
  MUZZLES,
  OPTICS,
  STOCKS,
  TACTICAL_ORDER,
  TACTICALS,
  WEAPON_DAMAGE,
  WEAPON_ORDER,
  WEAPONS,
} from './weaponsData';

interface WeaponRuntimeState {
  ammo: number;
  reserve: number;
  fireMode: FireMode;
  loadout: WeaponLoadout;
}

interface EjectedShell {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  life: number;
  bounced: boolean;
}

interface BulletTracer {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ImpactParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface ThrownTactical {
  id: TacticalId;
  mesh: THREE.Group;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  fuse: number;
  isLocal: boolean;
  bounceCount: number;
}

interface BlastFlashVfx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  light: THREE.PointLight | null;
  life: number;
  maxLife: number;
  maxScale: number;
  maxLightIntensity: number;
}

interface SmokePuffVfx {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  startScale: number;
  peakScale: number;
  rotSpeed: number;
}

interface SmokeCloudVolume {
  pos: THREE.Vector3;
  life: number;
  maxLife: number;
  radius: number;
}

function createSoftSmokeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const lobes: Array<[number, number, number, number]> = [
    [64, 64, 56, 0.72],
    [48, 56, 38, 0.45],
    [80, 58, 36, 0.45],
    [58, 80, 36, 0.4],
    [72, 46, 32, 0.35],
  ];
  for (const [cx, cy, r, alpha] of lobes) {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    grad.addColorStop(0, `rgba(242, 246, 250, ${alpha})`);
    grad.addColorStop(0.55, `rgba(225, 232, 240, ${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(215, 224, 235, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _camEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _pointerNdc = new THREE.Vector2();
const _aimForward = new THREE.Vector3();
const _aimToTarget = new THREE.Vector3();
const _aimBestPos = new THREE.Vector3();
const _aimCandidatePos = new THREE.Vector3();
const _sparkVel = new THREE.Vector3();
const _normalTmp = new THREE.Vector3();
const _dawnTint = new THREE.Color(0xf2ab78);
const _nightSky = new THREE.Color(0x091020);

const EYE_HEIGHT = 1.68;
const CROUCH_EYE_HEIGHT = 1.04;
const SLIDE_EYE_HEIGHT = 0.84;
const WALK_SPEED = 8.2;
const ADS_SPEED = 4.7;
const CROUCH_SPEED = 4.4;
const CROUCH_ADS_SPEED = 3.3;
const SLIDE_INITIAL_SPEED = 16.4;
const SLIDE_END_SPEED = 9.2;
const SLIDE_DURATION = 0.62;
const SLIDE_COOLDOWN = 1.15;
const JUMP_VELOCITY = 10.9;
const GRAVITY_UP = 28.0;
const GRAVITY_DOWN = 42.0;
const PLAYER_RADIUS = 0.38;

const ARMORY_BG = 0x354453;
const FACTORY_BG = 0x161a22;
const URBAN_BG = 0x8ea8c3;
const RUINED_CITY_BG = 0x8b8478;
const SHINJUKU_RUINS_BG = 0x7bc7f2;
const MOUNTAIN_BG = 0x9ac8eb;
const DESERT_BG = 0x3ea8c4;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function segmentLerp(p: number, start: number, end: number): number {
  return smoothstep(start, end, p);
}

function getArmoryFraming(id: WeaponId): { dist: number; offsetZ: number; offsetY: number } {
  switch (id) {
    case 'm4':
      return { dist: 0.78, offsetZ: 0.1, offsetY: 0.01 };
    case 'ak74':
      return { dist: 0.8, offsetZ: 0.1, offsetY: 0.01 };
    case 'stg44':
      return { dist: 0.84, offsetZ: 0.1, offsetY: 0.01 };
    case 'm870':
    case 'benelli_m4':
      return { dist: 0.9, offsetZ: 0.1, offsetY: 0.01 };
    case 'mossberg500':
      return { dist: 0.9, offsetZ: 0.1, offsetY: 0.01 };
    case 'ithaca37':
      return { dist: 0.88, offsetZ: 0.09, offsetY: 0.01 };
    case 'm11a1':
      return { dist: 0.56, offsetZ: -0.02, offsetY: 0.02 };
    case 'uzi':
      return { dist: 0.62, offsetZ: 0.01, offsetY: 0.02 };
    case 'tommy':
      return { dist: 0.78, offsetZ: 0.06, offsetY: 0.015 };
    case 'p90':
      return { dist: 0.64, offsetZ: 0.0, offsetY: 0.02 };
    case 'kar98k':
      return { dist: 0.92, offsetZ: 0.11, offsetY: 0.01 };
    case 'svd':
      return { dist: 0.96, offsetZ: 0.1, offsetY: 0.01 };
    case 'm700':
      return { dist: 0.94, offsetZ: 0.1, offsetY: 0.01 };
    case 'psg1':
      return { dist: 0.95, offsetZ: 0.1, offsetY: 0.01 };
    case 'glock17':
    case 'm9':
      return { dist: 0.48, offsetZ: 0.0, offsetY: 0.025 };
  }
}

function buildTacticalSupportHand(mats: GunMaterialLibrary): THREE.Group {
  const hand = new THREE.Group();

  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x202328,
    roughness: 0.85,
    metalness: 0.08,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x2e352b,
    roughness: 0.9,
    metalness: 0.02,
  });

  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.058, 0.24), cuffMat);
  forearm.position.set(-0.045, -0.055, 0.145);
  forearm.rotation.set(0.32, -0.26, 0.12);
  hand.add(forearm);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.026, 0.072), gloveMat);
  palm.position.set(0, 0, 0);
  hand.add(palm);

  const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.022), mats.mattePolymer);
  knuckle.position.set(0, 0.014, -0.022);
  hand.add(knuckle);

  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.042), gloveMat);
    finger.position.set(-0.021 + i * 0.014, 0.008, -0.048);
    finger.rotation.x = 0.55;
    hand.add(finger);
  }

  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.044), gloveMat);
  thumb.position.set(0.032, 0.01, -0.016);
  thumb.rotation.set(0.2, -0.35, 0);
  hand.add(thumb);

  hand.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  hand.visible = false;
  return hand;
}

export class FPSEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onArmorySlotSelect?: (slot: AttachmentSlot) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private rangeFog: THREE.FogExp2;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private camera: THREE.PerspectiveCamera;
  private controls: PointerLockControls;
  private gunMats: GunMaterialLibrary;
  private sharedMats: Set<THREE.Material>;
  private stages: Record<StageId, RangeStage>;
  private stageId: StageId = 'factory';
  private timeOfDay: TimeOfDay = 'normal';
  private activeShootables: THREE.Object3D[] = [];
  private rayTargetsScratch: THREE.Object3D[] = [];
  private thumbRenderer: WeaponThumbnailRenderer | null = null;
  private weaponThumbCache = new Map<string, string>();
  private weaponThumbById: Partial<Record<WeaponId, string>> = {};
  private onWeaponThumbnails?: (thumbs: Partial<Record<WeaponId, string>>) => void;

  private weaponPivot: THREE.Group;
  private supportHand: THREE.Group;
  private showcasePivot: THREE.Group;
  private tacticalKit: TacticalAssetKit;
  private tacticalHandGroup: THREE.Group;
  private tacticalViewModels = new Map<TacticalId, THREE.Group>();
  private weaponModels = new Map<WeaponId, ArticulatedWeapon>();
  private weaponStates = new Map<WeaponId, WeaponRuntimeState>();

  private currentWeaponId: WeaponId = 'm4';
  private equippedWeapons: [WeaponId, WeaponId] = ['m4', 'glock17'];
  private equippedTactical: TacticalId = 'frag';
  private activeSlotIsTactical = false;
  private tacticalAmmo = 10;
  private tacticalMax = 10;
  private tacticalSoloRestockTimer = 0;
  private throwWindupTimer = 0;
  private tacticalReturnDelay = 0;
  private flashOverlayAlpha = 0;
  private smokeBlindAlpha = 0;
  private explosionShake = 0;
  private viewMode: 'fps' | 'armory' = 'armory';
  private mapPreviewActive = false;
  private skyDome!: THREE.Mesh;
  private skyUniforms!: {
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uGround: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uNightFactor: { value: number };
    uCloudStrength: { value: number };
    uTime: { value: number };
  };
  private flashlightOn = false;
  private tacticalSpotLight!: THREE.SpotLight;
  private tacticalSpotTarget!: THREE.Object3D;
  private tacticalBeamCone!: THREE.Mesh;
  private tacticalBeamUniforms!: {
    uOpacity: { value: number };
    uColor: { value: THREE.Color };
  };
  private scopeVisionMode: ScopeVisionMode = 'normal';
  private activeScopeVision: ScopeVisionMode = 'normal';
  private thermalApplied = false;
  private savedSoloTargetMats = new Map<
    THREE.MeshStandardMaterial,
    { color: THREE.Color; intensity: number }
  >();
  private pings: TacticalPing[] = [];
  private nextLocalPingId = 0;
  private baseExposure = 1.16;
  private baseEnvIntensity = 0.96;
  private baseHemiIntensity = 0.85;
  private baseHemiColor = new THREE.Color(0xdbeafe);
  private baseHemiGround = new THREE.Color(0x2a3644);
  private baseSunIntensity = 2.45;
  private baseSunColor = new THREE.Color(0xfff4e6);
  private baseRimIntensity = 0.85;
  private baseRimColor = new THREE.Color(0x67e8f9);
  private baseFogDensity = 0.006;
  private baseBgColor = new THREE.Color(FACTORY_BG);
  private baseSkyVisible = true;
  private sunLightOffset = new THREE.Vector3(28, 56, 12);
  private stagePointLightBase = new WeakMap<THREE.PointLight, number>();
  private stageEmissiveBase = new WeakMap<THREE.MeshStandardMaterial, number>();
  private sensitivity = 1.0;
  private aimAssistFriction = 1.0;
  private recentLookTimer = 0;
  private aimAssistLosTimer = 0;
  private aimAssistLosValid = false;
  private aimAssistLosTargetKey = '';

  // Accurate lock / fallback state
  private pointerLocked = false;
  private freeAimActive = false;
  private isFreeAimDragging = false;
  private savedFpsCamPos = new THREE.Vector3(0, EYE_HEIGHT, 2);
  private savedFpsCamQuat = new THREE.Quaternion();

  // Mobile / Touch Input State
  private mobileMoveX = 0;
  private mobileMoveY = 0;
  private lastTouchAt = 0;
  private armoryTouchId: number | null = null;
  private armoryPinchDist = 0;

  // Player movement & slide state
  private keys = new Set<string>();
  private playerVel = new THREE.Vector3();
  private playerGroundY = 0;
  private currentEyeHeight = EYE_HEIGHT;
  private onGround = true;
  private walkBobPhase = 0;
  private walkBobIntensity = 0;
  private strafeInput = 0;
  private forwardInput = 0;
  private slideTimer = 0;
  private slideCooldown = 0;
  private slideBufferTimer = 0;
  private slideDir = new THREE.Vector3(0, 0, -1);
  private slideBlend = 0;
  private isCrouching = false;
  private crouchBlend = 0;
  private lastStepHalfCycle = 0;
  private landDip = 0;
  private jumpImpulseDip = 0;
  private cameraRoll = 0;

  // Shooting & weapon animation state
  private isFiringHeld = false;
  private isAiming = false;
  private isInspecting = false;
  private fireCooldown = 0;
  private reloadTimer = 0;
  private reloadAudioStage = 0;
  private boltCycleTimer = 0;
  private boltShellEjected = false;
  private boltPumpReleased = false;
  private switchTimer = 0;

  // Smooth springs / damped offsets
  private weaponPos = new THREE.Vector3();
  private weaponRot = new THREE.Euler(0, 0, 0, 'YXZ');
  private swayX = 0;
  private swayY = 0;
  private recoilKickZ = 0;
  private recoilPitch = 0;
  private recoilYaw = 0;
  private boltKick = 0;
  private triggerPull = 0;
  private adsBlend = 0;
  private inspectBlend = 0;
  private spreadBoost = 0;

  // Armory Studio orbit angles
  private showcaseYaw = 0.88;
  private showcasePitch = 0.14;
  private showcaseDist = 0.78;
  private isDraggingShowcase = false;
  private showcaseDownPos = { x: 0, y: 0 };
  private lastPointerX = 0;
  private lastPointerY = 0;

  // VFX
  private muzzleFlashGroup: THREE.Group;
  private muzzleLight: THREE.PointLight;
  private muzzleFlashTimer = 0;
  private shells: EjectedShell[] = [];
  private tracers: BulletTracer[] = [];
  private decals: THREE.Mesh[] = [];
  private particles: ImpactParticle[] = [];
  private thrownTacticals: ThrownTactical[] = [];
  private blastFlashes: BlastFlashVfx[] = [];
  private smokePuffs: SmokePuffVfx[] = [];
  private smokeClouds: SmokeCloudVolume[] = [];
  private blastLightPool: THREE.PointLight[] = [];
  private blastFlashPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  private smokeSpritePool: Array<{ sprite: THREE.Sprite; mat: THREE.SpriteMaterial }> = [];
  private sparkPool: THREE.Mesh[] = [];
  private projectileMeshPools: Record<TacticalId, THREE.Group[]> = {
    frag: [],
    smoke: [],
    flash: [],
  };
  private raycaster = new THREE.Raycaster();

  // Shared VFX geometries/materials
  private shellGeo: THREE.CylinderGeometry;
  private shellMat: THREE.MeshStandardMaterial;
  private shotgunShellMat: THREE.MeshStandardMaterial;
  private decalGeo: THREE.CircleGeometry;
  private decalMat: THREE.MeshBasicMaterial;
  private tracerGeo: THREE.CylinderGeometry;
  private tracerMat: THREE.MeshBasicMaterial;
  private sparkGeo: THREE.BoxGeometry;
  private sparkMat: THREE.MeshBasicMaterial;
  private blastSphereGeo: THREE.SphereGeometry;
  private smokeSpriteTex: THREE.CanvasTexture;

  // Stats
  private shotsFired = 0;
  private targetsHit = 0;
  private lastHitDistance: number | null = null;
  private lastHitZone: 'bullseye' | 'plate' | 'target' | null = null;

  // Multiplayer FFA State
  private mpClient: MultiplayerClient | null = null;
  private roomSnapshot: RoomSnapshot | null = null;
  private remotePlayersGroup = new THREE.Group();
  private remoteAvatars = new Map<string, RemotePlayerAvatar>();
  private localHp = 100;
  private localShield = 50;
  private localMaxShield = 50;
  private localAlive = true;
  private localMedkits = 3;
  private localMedkitHealRemaining = 0;
  private localMedkitHealTimeLeft = 0;
  private localInvulnUntilMs = 0;
  private medkitDropsGroup = new THREE.Group();
  private medkitDropMeshes = new Map<string, { group: THREE.Group; baseY: number; phase: number }>();
  private rebootCardsGroup = new THREE.Group();
  private rebootCardMeshes = new Map<
    string,
    { group: THREE.Group; card: THREE.Object3D; ring: THREE.Mesh; baseY: number; phase: number }
  >();
  private spectateTargetId: string | null = null;
  private spectatorOrbitYaw = 0;
  private spectatorOrbitPitch = 0.24;
  private isSpectatorDragging = false;
  private spectatorDownPos = { x: 0, y: 0 };
  private respawnAtMs = 0;
  private killedBy: string | null = null;
  private hitmarker: HitmarkerSnapshot | null = null;
  private damageFlashAlpha = 0;
  private damagePopups: DamageNumberEvent[] = [];
  private nextDamagePopupId = 0;
  private lastTargetHitWorldPos = new Map<string, { pos: THREE.Vector3; time: number }>();
  private lastPoseEmit = 0;
  private lastPoseSig = '';
  private lastSnapshotHudSig = '';

  // Loop
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private lastHudEmit = 0;
  private preferTouchMode = false;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    // 1. Detect Software WebGL
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isCoarsePointer ? 1.0 : 1.5)
    );
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Camera (ALWAYS use YXZ rotation order for FPS)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(ARMORY_BG);
    this.rangeFog = new THREE.FogExp2(FACTORY_BG, 0.006);
    this.scene.fog = null;

    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.015, 620);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(0, EYE_HEIGHT + 0.15, 1.28);
    this.camera.rotation.set(0, 0, 0);
    this.scene.add(this.camera);

    // 4. Studio Environment Map (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 5. Three-Point Studio / Range Lighting
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2a3644, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4e6, 2.45);
    this.sunLight.position.set(28, 56, 12);
    this.sunLight.target.position.set(0, 0, -40);
    this.scene.add(this.sunLight.target);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      const maxTex = this.renderer.capabilities.maxTextureSize || 2048;
      const shadowSize = Math.min(isCoarsePointer ? 1024 : 3072, maxTex);
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 170;
      const d = 38;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.00022;
      this.sunLight.shadow.normalBias = 0.012;
      this.sunLight.shadow.radius = 2.4;
    }
    this.scene.add(this.sunLight);

    // 5a. Weapon-mounted tactical flashlight SpotLight (moves with player camera)
    this.tacticalSpotTarget = new THREE.Object3D();
    this.tacticalSpotTarget.position.set(0, -0.04, -18);
    this.camera.add(this.tacticalSpotTarget);

    this.tacticalSpotLight = new THREE.SpotLight(0xfff6e3, 0, 72, Math.PI / 6.5, 0.56, 1.24);
    this.tacticalSpotLight.position.set(0.14, -0.11, -0.35);
    this.tacticalSpotLight.target = this.tacticalSpotTarget;
    this.tacticalSpotLight.castShadow = false;
    this.camera.add(this.tacticalSpotLight);

    this.rimLight = new THREE.DirectionalLight(0x67e8f9, 0.85);
    this.rimLight.position.set(-14, 10, -20);
    this.scene.add(this.rimLight);

    // 5b. Procedural Atmospheric Sky Dome (hidden in Armory studio & indoor Factory)
    this.skyUniforms = {
      uZenith: { value: new THREE.Color(0x2d6da8) },
      uHorizon: { value: new THREE.Color(0xbcd8ee) },
      uGround: { value: new THREE.Color(0x4b5563) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.2).normalize() },
      uSunColor: { value: new THREE.Color(0xfff4d8) },
      uNightFactor: { value: 0.0 },
      uCloudStrength: { value: 0.35 },
      uTime: { value: 0.0 },
    };
    const skyGeo = new THREE.SphereGeometry(520, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vSkyDir;
        void main() {
          vSkyDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uNightFactor;
        uniform float uCloudStrength;
        uniform float uTime;
        varying vec3 vSkyDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float s = 0.0;
          float a = 0.52;
          mat2 r = mat2(0.80, -0.60, 0.60, 0.80);
          for (int i = 0; i < 4; i++) {
            s += a * vnoise(p);
            p = r * p * 2.03 + vec2(17.1, 9.7);
            a *= 0.48;
          }
          return s;
        }

        void main() {
          vec3 dir = normalize(vSkyDir);
          float h = dir.y;

          // Rayleigh vertical sky gradient with subtle horizon haze band
          float up = clamp(h, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(up, 0.55));
          float haze = exp(-abs(h) * 8.5);
          col = mix(col, uHorizon, haze * 0.45);

          // Ground hemisphere blend below horizon
          if (h < 0.0) {
            col = mix(uHorizon, uGround, smoothstep(0.0, -0.35, h));
          }

          // Mie sun scattering halo & solar disc
          vec3 sunDir = normalize(uSunDir);
          float sunDot = max(dot(dir, sunDir), 0.0);
          float aboveHorizon = smoothstep(-0.04, 0.08, h);
          float sunGlow = pow(sunDot, 7.0) * 0.42 + pow(sunDot, 48.0) * 0.72 + pow(sunDot, 220.0) * 0.85;
          float sunDisc = smoothstep(0.9985, 0.99945, sunDot) * (1.0 - uNightFactor * 0.42);
          col += uSunColor * (sunGlow * (1.0 - uNightFactor * 0.78) + sunDisc * 1.65) * aboveHorizon;

          // High-altitude procedural cloud wisps (day & morning)
          if (uCloudStrength > 0.01 && h > 0.025) {
            vec2 cloudUv = dir.xz / (h + 0.16) * 1.45 + vec2(uTime * 0.0045, uTime * 0.0022);
            float n = fbm(cloudUv);
            float cloudMask = smoothstep(0.49, 0.78, n);
            float horizonFade = smoothstep(0.025, 0.22, h) * (1.0 - smoothstep(0.88, 1.0, h) * 0.25);
            vec3 cloudLit = mix(uHorizon * 1.06, uSunColor * 1.02, 0.35 + 0.45 * pow(sunDot, 3.0));
            vec3 cloudShade = mix(uZenith, uHorizon, 0.62) * 0.9;
            float rimLight = smoothstep(0.48, 0.72, n - fbm(cloudUv + sunDir.xz * 0.08));
            vec3 cloudCol = mix(cloudShade, cloudLit, clamp(0.55 + rimLight * 0.65, 0.0, 1.0));
            col = mix(col, cloudCol, cloudMask * horizonFade * uCloudStrength);
          }

          // Crisp starfield at night
          if (uNightFactor > 0.05 && h > 0.02) {
            vec2 starCell = floor(dir.xz / (h + 0.22) * 165.0);
            float sHash = hash21(starCell);
            float sHash2 = hash21(starCell + vec2(31.7, 17.3));
            float star = smoothstep(0.992, 0.9995, sHash);
            float twinkle = 0.68 + 0.32 * sin(uTime * (1.4 + sHash2 * 2.4) + sHash * 40.0);
            float starFade = smoothstep(0.02, 0.24, h);
            vec3 starTint = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.94, 0.85), sHash2);
            col += starTint * star * twinkle * starFade * uNightFactor * 1.15;
          }

          // Subtle anti-banding dither
          col += (hash21(gl_FragCoord.xy) - 0.5) * 0.004;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.renderOrder = -100;
    this.skyDome.frustumCulled = false;
    this.skyDome.visible = false;
    this.scene.add(this.skyDome);

    // 6. Stage & Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.gunMats = createGunMaterialLibrary(maxAniso);
    const topMats = Object.values(this.gunMats).filter(
      (v): v is THREE.Material => v instanceof THREE.Material
    );
    const skinMats = Object.values(this.gunMats.skinPresets).flatMap((p) => [p.body, p.accent]);
    this.sharedMats = new Set([...topMats, ...skinMats]);

    this.stages = {
      factory: createFactoryStage(maxAniso),
      urban: createUrbanStage(maxAniso),
      ruined_city: createRuinedCityStage(maxAniso),
      shinjuku_ruins: createShinjukuStage(maxAniso),
      mountain: createMountainStage(maxAniso),
      desert: createDesertStage(maxAniso),
    };
    for (const [id, st] of Object.entries(this.stages)) {
      st.group.visible = false;
      this.scene.add(st.group);
      st.group.updateMatrixWorld(true);
      applyWorldSpaceMapUVs(st.group);
      if (id !== 'mountain') {
        const dynamicAncestors = new Set<THREE.Object3D>();
        for (const targetObj of st.targetMeta.keys()) {
          let cur: THREE.Object3D | null = targetObj;
          while (cur) {
            dynamicAncestors.add(cur);
            cur = cur.parent;
          }
        }
        st.group.traverse((obj) => {
          if (!dynamicAncestors.has(obj)) {
            obj.matrixAutoUpdate = false;
          }
        });
      }
    }
    this.syncTargetsVisibility();

    // 7. Weapon Viewmodel, Support Hand & Armory Showcase Pivots
    this.weaponPivot = new THREE.Group();
    this.camera.add(this.weaponPivot);

    this.supportHand = buildTacticalSupportHand(this.gunMats);
    this.weaponPivot.add(this.supportHand);

    this.tacticalKit = createTacticalAssetKit(this.gunMats);
    this.tacticalHandGroup = new THREE.Group();
    this.tacticalHandGroup.visible = false;
    for (const tid of TACTICAL_ORDER) {
      const tMesh = this.tacticalKit.createViewModel(tid);
      tMesh.visible = tid === this.equippedTactical;
      this.tacticalHandGroup.add(tMesh);
      this.tacticalViewModels.set(tid, tMesh);
    }
    this.weaponPivot.add(this.tacticalHandGroup);

    // Volumetric tactical flashlight beam cone attached to weaponPivot
    this.tacticalBeamUniforms = {
      uOpacity: { value: 0.0 },
      uColor: { value: new THREE.Color(0xfff2cf) },
    };
    const beamGeo = new THREE.CylinderGeometry(0.016, 0.62, 8.8, 18, 1, true);
    beamGeo.translate(0, -4.4, 0);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.ShaderMaterial({
      uniforms: this.tacticalBeamUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying float vT;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vT = clamp(-position.z / 8.8, 0.0, 1.0);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uColor;
        varying float vT;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float fresnel = pow(ndotv, 1.85);
          float hotspot = pow(ndotv, 4.5) * 0.55;
          float axial = pow(1.0 - vT, 1.65) * smoothstep(0.0, 0.04, vT);
          float alpha = (fresnel + hotspot) * axial * uOpacity;
          vec3 col = mix(uColor, vec3(1.0, 0.99, 0.95), hotspot * (1.0 - vT));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.tacticalBeamCone = new THREE.Mesh(beamGeo, beamMat);
    this.tacticalBeamCone.position.set(0.045, -0.04, -0.44);
    this.tacticalBeamCone.visible = false;
    this.tacticalBeamCone.renderOrder = 10;
    this.tacticalBeamCone.frustumCulled = false;
    this.weaponPivot.add(this.tacticalBeamCone);

    this.showcasePivot = new THREE.Group();
    this.showcasePivot.position.set(0, EYE_HEIGHT + 0.15, 0.5);
    this.showcasePivot.visible = true;
    this.scene.add(this.showcasePivot);

    this.remotePlayersGroup.visible = false;
    this.scene.add(this.remotePlayersGroup);
    this.medkitDropsGroup.visible = false;
    this.scene.add(this.medkitDropsGroup);
    this.rebootCardsGroup.visible = false;
    this.scene.add(this.rebootCardsGroup);

    // 8. Build all detailed weapons
    for (const id of WEAPON_ORDER) {
      const spec = WEAPONS[id];
      const model = buildWeaponModel(id, this.gunMats);
      model.root.visible = id === this.currentWeaponId;
      if (id === this.currentWeaponId) {
        this.showcasePivot.add(model.root);
      } else {
        this.weaponPivot.add(model.root);
      }
      this.weaponModels.set(id, model);
      this.weaponStates.set(id, {
        ammo: spec.magSize,
        reserve: spec.reserveMax,
        fireMode: spec.defaultFireMode,
        loadout: { ...DEFAULT_LOADOUT },
      });
      this.applyWeaponLoadout(id);
    }

    const startSpec = WEAPONS[this.currentWeaponId];
    this.weaponPos.set(...startSpec.hipPos);
    this.enterArmorySceneSetup();

    this.thumbRenderer = new WeaponThumbnailRenderer(this.scene.environment);
    for (const id of WEAPON_ORDER) {
      this.refreshWeaponThumbnail(id, false);
    }

    // 9. Muzzle Flash & Light
    this.muzzleFlashGroup = new THREE.Group();
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffd27d,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.045), flashMat);
      fin.rotation.z = (i * Math.PI) / 3;
      this.muzzleFlashGroup.add(fin);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), flashMat);
    this.muzzleFlashGroup.add(core);
    this.muzzleFlashGroup.visible = false;
    this.camera.add(this.muzzleFlashGroup);

    this.muzzleLight = new THREE.PointLight(0xffb84d, 0, 8, 2);
    this.camera.add(this.muzzleLight);

    // 10. Shared VFX primitives
    this.shellGeo = new THREE.CylinderGeometry(0.0042, 0.0045, 0.022, 8);
    this.shellGeo.rotateX(Math.PI / 2);
    this.shellMat = new THREE.MeshStandardMaterial({
      color: 0xdcb349,
      metalness: 0.92,
      roughness: 0.22,
    });
    this.shotgunShellMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      metalness: 0.18,
      roughness: 0.46,
    });
    this.decalGeo = new THREE.CircleGeometry(0.026, 10);
    this.decalMat = new THREE.MeshBasicMaterial({
      color: 0x111214,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.tracerGeo = new THREE.CylinderGeometry(0.003, 0.003, 1.4, 6);
    this.tracerGeo.rotateX(Math.PI / 2);
    this.tracerMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkGeo = new THREE.BoxGeometry(0.015, 0.015, 0.015);
    this.sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    this.blastSphereGeo = new THREE.SphereGeometry(1, 12, 8);
    this.smokeSpriteTex = createSoftSmokeTexture();

    // Pre-allocated PointLight pool (fixed light count prevents WebGL shader recompilation stalls)
    for (let i = 0; i < 2; i++) {
      const l = new THREE.PointLight(0xff7b29, 0, 18, 1.6);
      this.scene.add(l);
      this.blastLightPool.push(l);
    }

    // Pre-allocated blast spheres
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff8a2b,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      const mesh = new THREE.Mesh(this.blastSphereGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.blastFlashPool.push({ mesh, mat });
    }

    // Pre-allocated soft smoke sprite pool (max 45 simultaneous puffs, zero runtime GC/shader stalls)
    for (let i = 0; i < 45; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.smokeSpriteTex,
        color: i % 3 === 0 ? 0xd9e1e8 : i % 3 === 1 ? 0xc7d0da : 0xb8c3ce,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: true,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.smokeSpritePool.push({ sprite, mat });
    }

    // Pre-allocated spark particle pool
    for (let i = 0; i < 64; i++) {
      const spark = new THREE.Mesh(this.sparkGeo, this.sparkMat);
      spark.visible = false;
      this.scene.add(spark);
      this.sparkPool.push(spark);
    }

    // Pre-allocated projectile canister pools
    for (const tid of TACTICAL_ORDER) {
      for (let i = 0; i < 4; i++) {
        const proj = this.tacticalKit.createProjectileMesh(tid);
        proj.visible = false;
        this.scene.add(proj);
        this.projectileMeshPools[tid].push(proj);
      }
    }

    // 11. PointerLockControls
    this.controls = new PointerLockControls(this.camera, this.renderer.domElement);
    this.controls.pointerSpeed = this.sensitivity;

    this.controls.addEventListener('lock', () => {
      this.pointerLocked = true;
      this.freeAimActive = false;
      this.emitHud(true);
    });
    this.controls.addEventListener('unlock', () => {
      this.pointerLocked = false;
      this.isFiringHeld = false;
      this.isAiming = false;
      const inTeamSpectator =
        this.roomSnapshot?.gameMode === 'team' && !this.localAlive && !this.roomSnapshot.winnerId;
      if (this.viewMode === 'fps' && !this.roomSnapshot?.winnerId && !inTeamSpectator) {
        this.setViewMode('armory');
      } else {
        if (inTeamSpectator) {
          this.freeAimActive = true;
        }
        this.emitHud(true);
      }
    });

    this.bindEvents();

    // Pre-compile shaders for tactical viewmodels, grenades, smoke, flashes, tracers, and decals
    // under BOTH non-fog (Armory) and FogExp2 (FPS range) so first grenade throw/detonation never stalls.
    {
      const warmupTargets: THREE.Object3D[] = [
        this.blastFlashPool[0].mesh,
        this.smokeSpritePool[0].sprite,
        this.sparkPool[0],
        this.projectileMeshPools.frag[0],
        this.projectileMeshPools.smoke[0],
        this.projectileMeshPools.flash[0],
      ];
      for (const obj of warmupTargets) {
        obj.position.set(0, -100, 0);
        obj.visible = true;
      }

      const prevHandVis = this.tacticalHandGroup.visible;
      this.tacticalHandGroup.visible = true;
      for (const m of this.tacticalViewModels.values()) {
        m.visible = true;
      }
      this.muzzleFlashGroup.visible = true;

      const tempTracer = new THREE.Mesh(this.tracerGeo, this.tracerMat);
      const tempShell = new THREE.Mesh(this.shellGeo, this.shellMat);
      const tempShotgunShell = new THREE.Mesh(this.shellGeo, this.shotgunShellMat);
      const tempDecal = new THREE.Mesh(this.decalGeo, this.decalMat);
      tempTracer.position.set(0, -100, 0);
      tempShell.position.set(0, -100, 0);
      tempShotgunShell.position.set(0, -100, 0);
      tempDecal.position.set(0, -100, 0);
      this.scene.add(tempTracer, tempShell, tempShotgunShell, tempDecal);

      this.scene.fog = this.rangeFog;
      this.renderer.compile(this.scene, this.camera);
      this.scene.fog = null;
      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.scene.remove(tempTracer, tempShell, tempShotgunShell, tempDecal);
      this.muzzleFlashGroup.visible = false;
      this.tacticalHandGroup.visible = prevHandVis;
      for (const [tid, m] of this.tacticalViewModels.entries()) {
        m.visible = tid === this.equippedTactical;
      }
      for (const obj of warmupTargets) {
        obj.visible = false;
      }
    }

    this.emitHud(true);
    this.clock.start();
    this.tick();
  }

  private get rangeStage(): RangeStage {
    return this.stages[this.stageId];
  }

  public setOnArmorySlotSelect(cb?: (slot: AttachmentSlot) => void): void {
    this.onArmorySlotSelect = cb;
  }

  public setOnWeaponThumbnails(
    cb?: (thumbs: Partial<Record<WeaponId, string>>) => void
  ): void {
    this.onWeaponThumbnails = cb;
    if (cb) {
      cb({ ...this.weaponThumbById });
    }
  }

  public getWeaponThumbnails(): Partial<Record<WeaponId, string>> {
    return { ...this.weaponThumbById };
  }

  private refreshWeaponThumbnail(id: WeaponId, notify = true): void {
    if (!this.thumbRenderer) return;
    const state = this.weaponStates.get(id);
    const model = this.weaponModels.get(id);
    if (!state || !model) return;
    const l = state.loadout;
    const cacheKey = `${id}|${l.skin}|${l.optic}|${l.stock}|${l.grip}|${l.mag}|${l.muzzle}`;
    let dataUrl = this.weaponThumbCache.get(cacheKey);
    if (!dataUrl) {
      this.resetWeaponSubPartTransforms(id, model);
      dataUrl = this.thumbRenderer.capture(this.renderer, model.root);
      this.weaponThumbCache.set(cacheKey, dataUrl);
    }
    this.weaponThumbById[id] = dataUrl;
    if (notify) {
      this.onWeaponThumbnails?.({ ...this.weaponThumbById });
    }
  }

  private clearMedkitDrops(): void {
    for (const item of this.medkitDropMeshes.values()) {
      this.medkitDropsGroup.remove(item.group);
      item.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) mat?.dispose();
        }
      });
    }
    this.medkitDropMeshes.clear();
  }

  private createMedkitDropMesh(count: number): THREE.Group {
    const group = new THREE.Group();
    const caseMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
      metalness: 0.1,
      emissive: new THREE.Color(0x10b981),
      emissiveIntensity: 0.28,
    });
    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.3,
      metalness: 0.05,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 0.45,
    });
    const latchMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.6,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.26), caseMat);
    box.position.y = 0.24;
    group.add(box);

    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.05), crossMat);
    crossH.position.set(0, 0.315, 0);
    group.add(crossH);

    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.16), crossMat);
    crossV.position.set(0, 0.315, 0);
    group.add(crossV);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), latchMat);
    handle.position.set(0, 0.24, 0.145);
    group.add(handle);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.34, 24), haloMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    group.add(ring);

    if (count > 1) {
      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.22), caseMat);
      box2.position.set(0.04, 0.38, -0.02);
      box2.rotation.y = 0.24;
      group.add(box2);
    }

    return group;
  }

  private syncMedkitDrops(drops: MedkitDrop[]): void {
    const activeIds = new Set<string>();
    for (const drop of drops) {
      activeIds.add(drop.id);
      const existing = this.medkitDropMeshes.get(drop.id);
      if (existing) {
        existing.baseY = drop.y;
        existing.group.position.set(drop.x, drop.y, drop.z);
      } else {
        const group = this.createMedkitDropMesh(drop.count);
        group.position.set(drop.x, drop.y, drop.z);
        this.medkitDropsGroup.add(group);
        this.medkitDropMeshes.set(drop.id, {
          group,
          baseY: drop.y,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    for (const [id, item] of this.medkitDropMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.medkitDropsGroup.remove(item.group);
        item.group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.geometry.dispose();
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) mat?.dispose();
          }
        });
        this.medkitDropMeshes.delete(id);
      }
    }
  }

  private clearRebootCards(): void {
    for (const item of this.rebootCardMeshes.values()) {
      this.rebootCardsGroup.remove(item.group);
      item.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) mat?.dispose();
        }
      });
    }
    this.rebootCardMeshes.clear();
  }

  private createRebootCardMesh(team: TeamId): {
    group: THREE.Group;
    card: THREE.Object3D;
    ring: THREE.Mesh;
  } {
    const group = new THREE.Group();
    const isRed = team === 'red';
    const primaryHex = isRed ? 0xef4444 : 0x3b82f6;
    const glowHex = isRed ? 0xfca5a5 : 0x93c5fd;

    const cardGroup = new THREE.Group();
    cardGroup.position.y = 0.62;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      roughness: 0.25,
      metalness: 0.55,
      emissive: new THREE.Color(primaryHex),
      emissiveIntensity: 0.85,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.75,
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: 0.45,
    });
    const chipMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.25,
      metalness: 0.9,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.35,
    });

    const cardBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.036), bodyMat);
    cardBody.rotation.x = 0.12;
    cardGroup.add(cardBody);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.065, 0.042), trimMat);
    stripe.position.set(0, 0.12, 0);
    stripe.rotation.x = 0.12;
    cardGroup.add(stripe);

    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.044), chipMat);
    chip.position.set(-0.07, -0.02, 0);
    chip.rotation.x = 0.12;
    cardGroup.add(chip);

    group.add(cardGroup);

    const beamMat = new THREE.MeshBasicMaterial({
      color: glowHex,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 2.5, 12, 1, true), beamMat);
    beam.position.y = 1.25;
    group.add(beam);

    const ringMat = new THREE.MeshBasicMaterial({
      color: glowHex,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    return { group, card: cardGroup, ring };
  }

  private syncRebootCards(cards: RebootCard[]): void {
    const activeIds = new Set<string>();
    for (const card of cards) {
      activeIds.add(card.id);
      const existing = this.rebootCardMeshes.get(card.id);
      if (existing) {
        existing.baseY = card.y;
        existing.group.position.set(card.x, card.y, card.z);
      } else {
        const created = this.createRebootCardMesh(card.team);
        created.group.position.set(card.x, card.y, card.z);
        this.rebootCardsGroup.add(created.group);
        this.rebootCardMeshes.set(card.id, {
          ...created,
          baseY: card.y,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    for (const [id, item] of this.rebootCardMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.rebootCardsGroup.remove(item.group);
        item.group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.geometry.dispose();
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) mat?.dispose();
          }
        });
        this.rebootCardMeshes.delete(id);
      }
    }
  }

  public handleCardReviveNotification(_ev: {
    ownerId: string;
    ownerName: string;
    saviorName: string;
  }): void {
    ballisticAudio.playCardRevive();
    this.emitHud(true);
  }

  public startLocalInvulnerability(durationMs = 7000): void {
    this.localInvulnUntilMs = Date.now() + durationMs;
    this.emitHud(true);
  }

  public handleMedkitPickupNotification(_count: number, totalMedkits: number): void {
    this.localMedkits = totalMedkits;
    ballisticAudio.playMedkitPickup();
    this.emitHud(true);
  }

  public useMedkit(): void {
    if (this.viewMode !== 'fps' || !this.isCombatAllowed() || !this.localAlive) return;
    if (this.localMedkits <= 0) return;
    if (this.localHp >= 100 && this.localShield >= this.localMaxShield) return;

    this.localMedkits = Math.max(0, this.localMedkits - 1);
    this.localMedkitHealRemaining += 100;
    this.localMedkitHealTimeLeft = 20;
    ballisticAudio.playMedkitUse();
    if (this.mpClient) {
      this.mpClient.sendUseMedkit();
    }
    this.emitHud(true);
  }

  private clearRemoteAvatars(): void {
    for (const avatar of this.remoteAvatars.values()) {
      this.remotePlayersGroup.remove(avatar.root);
      avatar.dispose();
    }
    this.remoteAvatars.clear();
  }

  private rebuildActiveShootables(): void {
    const st = this.rangeStage;
    if (!this.roomSnapshot) {
      this.activeShootables = st.shootables;
    } else {
      this.activeShootables = st.shootables.filter((o) => !st.targetMeta.has(o));
    }
  }

  private syncTargetsVisibility(): void {
    const soloOnly = !this.roomSnapshot;
    for (const st of Object.values(this.stages)) {
      st.setTargetsVisible(soloOnly);
    }
    this.rebuildActiveShootables();
  }

  public setMultiplayerClient(client: MultiplayerClient | null): void {
    this.mpClient = client;
    this.clearRemoteAvatars();
    this.clearMedkitDrops();
    this.clearRebootCards();
    this.roomSnapshot = client?.getSnapshot() ?? null;
    this.spectateTargetId = null;
    this.spectatorOrbitYaw = 0;
    this.spectatorOrbitPitch = 0.24;
    this.isSpectatorDragging = false;
    this.lastSnapshotHudSig = '';
    this.lastPoseSig = '';
    this.localHp = 100;
    this.localShield = 50;
    this.localMaxShield = 50;
    this.localAlive = true;
    this.localMedkits = 3;
    this.localMedkitHealRemaining = 0;
    this.localMedkitHealTimeLeft = 0;
    this.localInvulnUntilMs = 0;
    this.respawnAtMs = 0;
    this.killedBy = null;
    this.hitmarker = null;
    this.damageFlashAlpha = 0;
    this.damagePopups = [];
    this.pings = [];
    this.clearSoloTargetThermal();
    this.lastTargetHitWorldPos.clear();
    if (!this.roomSnapshot) {
      this.refillEquippedAmmo();
    }
    this.syncTargetsVisibility();
    if (this.roomSnapshot) {
      this.applyRoomSnapshot(this.roomSnapshot);
    } else {
      this.emitHud(true);
    }
  }

  private isTeammate(playerId: string): boolean {
    if (!this.roomSnapshot || this.roomSnapshot.gameMode !== 'team') return false;
    const local = this.roomSnapshot.players.find(
      (pl) => pl.id === this.roomSnapshot?.localPlayerId
    );
    const other = this.roomSnapshot.players.find((pl) => pl.id === playerId);
    return Boolean(local?.team && other?.team && local.team === other.team);
  }

  private getTeamRelation(p: PlayerMatchState, localTeam: string | null): TeamRelation {
    if (!this.roomSnapshot || this.roomSnapshot.gameMode !== 'team' || !p.team || !localTeam) {
      return null;
    }
    return p.team === localTeam ? 'ally' : 'enemy';
  }

  public applyRemotePoses(poses: CompactPose[]): void {
    if (!this.roomSnapshot) return;
    for (let i = 0; i < poses.length; i++) {
      const p = poses[i];
      if (p.id === this.roomSnapshot.localPlayerId) continue;
      const avatar = this.remoteAvatars.get(p.id);
      if (avatar) {
        avatar.applyPose(p);
      }
    }
  }

  public applyRoomSnapshot(snapshot: RoomSnapshot | null): void {
    this.roomSnapshot = snapshot;
    this.syncTargetsVisibility();
    if (!snapshot) {
      this.lastSnapshotHudSig = '';
      this.clearRemoteAvatars();
      this.clearMedkitDrops();
      this.clearRebootCards();
      this.spectateTargetId = null;
      this.emitHud(true);
      return;
    }

    if (snapshot.stageId !== this.stageId) {
      this.setStage(snapshot.stageId);
    }
    if (snapshot.timeOfDay && snapshot.timeOfDay !== this.timeOfDay) {
      this.setTimeOfDay(snapshot.timeOfDay);
    }

    this.syncMedkitDrops(snapshot.medkitDrops ?? []);
    this.syncRebootCards(snapshot.rebootCards ?? []);

    const localPlayer = snapshot.players.find((pl) => pl.id === snapshot.localPlayerId);
    const localTeam = localPlayer?.team ?? null;

    const activeIds = new Set<string>();
    for (const p of snapshot.players) {
      if (p.id === snapshot.localPlayerId) {
        const wasDead = !this.localAlive;
        const prevHp = this.localHp;
        const prevShield = this.localShield;
        const nextShield = p.shield ?? this.localMaxShield;
        this.localHp = p.hp;
        this.localShield = nextShield;
        this.localAlive = p.alive;
        if (typeof p.medkits === 'number') {
          this.localMedkits = p.medkits;
        }
        if (p.hp >= 100 && nextShield >= this.localMaxShield) {
          this.localMedkitHealRemaining = 0;
          this.localMedkitHealTimeLeft = 0;
        }
        if (!p.alive) {
          this.localMedkitHealRemaining = 0;
          this.localMedkitHealTimeLeft = 0;
          this.localInvulnUntilMs = 0;
          if (this.viewMode === 'fps') {
            this.weaponPivot.visible = false;
          }
        } else if (p.invulnerable && this.localInvulnUntilMs <= Date.now()) {
          this.localInvulnUntilMs = Date.now() + 7000;
        }

        if (
          !wasDead &&
          p.alive &&
          (p.hp < prevHp || nextShield < prevShield) &&
          this.damageFlashAlpha < 0.25
        ) {
          const dmg = Math.max(0, prevHp - p.hp) + Math.max(0, prevShield - nextShield);
          this.damageFlashAlpha = Math.max(this.damageFlashAlpha, Math.min(1, 0.58 + dmg / 60));
        }
        if (wasDead && p.alive) {
          this.respawnAtMs = 0;
          this.killedBy = null;
          this.damageFlashAlpha = 0;
          this.spectateTargetId = null;
          this.isSpectatorDragging = false;
          if (this.viewMode === 'fps') {
            this.weaponPivot.visible = true;
          }
          this.refillEquippedAmmo();
        }
        continue;
      }

      const relation = this.getTeamRelation(p, localTeam);
      activeIds.add(p.id);
      const existing = this.remoteAvatars.get(p.id);
      if (existing) {
        existing.applyState(p, false, relation);
      } else {
        const avatar = new RemotePlayerAvatar(p, relation);
        this.remoteAvatars.set(p.id, avatar);
        this.remotePlayersGroup.add(avatar.root);
      }
    }

    for (const [id, avatar] of this.remoteAvatars.entries()) {
      if (!activeIds.has(id)) {
        this.remotePlayersGroup.remove(avatar.root);
        avatar.dispose();
        this.remoteAvatars.delete(id);
      }
    }

    if (snapshot.winnerId && this.pointerLocked) {
      this.controls.unlock();
    }

    const playerSig = snapshot.players
      .map(
        (p) =>
          `${p.id}:${p.name}:${p.team ?? ''}:${p.kills}:${p.deaths}:${p.hp}:${p.shield ?? 0}:${p.medkits ?? 0}:${p.invulnerable ? 1 : 0}:${p.alive ? 1 : 0}:${p.inArmory ? 1 : 0}:${p.hasUsedCardRevive ? 1 : 0}:${p.eliminated ? 1 : 0}`
      )
      .join('|');
    const feedSig = snapshot.killFeed.map((k) => k.id).join(',');
    const dropSig = (snapshot.medkitDrops ?? []).map((d) => `${d.id}:${d.count}`).join(',');
    const cardSig = (snapshot.rebootCards ?? []).map((c) => `${c.id}:${c.ownerId}`).join(',');
    const hudSig = `${snapshot.stageId}|${snapshot.transport}|${snapshot.winnerId ?? ''}|${snapshot.teamScores.red}:${snapshot.teamScores.blue}|${feedSig}|${dropSig}|${cardSig}|${playerSig}`;
    if (hudSig !== this.lastSnapshotHudSig) {
      this.lastSnapshotHudSig = hudSig;
      this.emitHud(true);
    }
  }

  private refillEquippedAmmo(): void {
    for (const wid of this.equippedWeapons) {
      const spec = WEAPONS[wid];
      const st = this.weaponStates.get(wid);
      if (spec && st) {
        st.ammo = getEffectiveMagSize(spec, st.loadout.mag);
        st.reserve = spec.reserveMax;
      }
    }
    this.tacticalMax = TACTICALS[this.equippedTactical].maxCount;
    this.tacticalAmmo = this.tacticalMax;
    this.tacticalSoloRestockTimer = 0;
    this.tacticalReturnDelay = 0;
  }

  public spawnAt(spawn: SpawnPoint): void {
    this.savedFpsCamPos.set(spawn.x, spawn.y + EYE_HEIGHT, spawn.z);
    _camEuler.set(0, spawn.yaw, 0, 'YXZ');
    this.savedFpsCamQuat.setFromEuler(_camEuler);
    this.playerGroundY = spawn.y;
    this.playerVel.set(0, 0, 0);
    this.currentEyeHeight = EYE_HEIGHT;
    this.onGround = true;
    this.slideTimer = 0;
    this.slideBufferTimer = 0;
    this.slideBlend = 0;
    this.isCrouching = false;
    this.crouchBlend = 0;
    this.lastStepHalfCycle = 0;
    this.cameraRoll = 0;
    const wasDead = !this.localAlive;
    this.localHp = 100;
    this.localShield = 50;
    this.localAlive = true;
    if (wasDead) {
      this.localMedkits = 1;
    }
    this.localMedkitHealRemaining = 0;
    this.localMedkitHealTimeLeft = 0;
    this.respawnAtMs = 0;
    this.killedBy = null;
    this.spectateTargetId = null;
    this.spectatorOrbitYaw = 0;
    this.spectatorOrbitPitch = 0.24;
    this.isSpectatorDragging = false;
    this.damageFlashAlpha = 0;
    this.damagePopups = [];
    this.refillEquippedAmmo();

    if (this.viewMode === 'fps') {
      this.weaponPivot.visible = true;
      this.camera.position.copy(this.savedFpsCamPos);
      this.camera.quaternion.copy(this.savedFpsCamQuat);
      this.camera.fov = 70;
      this.camera.updateProjectionMatrix();
      if (wasDead) {
        this.freeAimActive = this.preferTouchMode;
        if (!this.preferTouchMode && !this.pointerLocked) {
          this.lockPointer(false);
        }
      }
    }
    this.emitHud(true);
  }

  public handleRemoteShot(ev: RemoteShotEvent): void {
    const avatar = this.remoteAvatars.get(ev.shooterId);
    if (!avatar || this.viewMode !== 'fps') return;
    const muzzleWorld = avatar.triggerShotFlash(ev.suppressed);
    const dist = this.camera.position.distanceTo(muzzleWorld);
    ballisticAudio.playRemoteGunshot(ev.weaponId, dist, ev.suppressed);

    const hitVec = new THREE.Vector3(ev.hitPoint[0], ev.hitPoint[1], ev.hitPoint[2]);
    const tracerDist = muzzleWorld.distanceTo(hitVec);
    if (tracerDist > 0.6) {
      const tracer = new THREE.Mesh(this.tracerGeo, this.tracerMat);
      tracer.position.copy(muzzleWorld).lerp(hitVec, 0.5);
      tracer.scale.set(1, 1, Math.min(tracerDist, 32) / 1.4);
      tracer.lookAt(hitVec);
      this.scene.add(tracer);
      this.tracers.push({ mesh: tracer, life: 0.045, maxLife: 0.045 });
    }
  }

  public handleRemoteTactical(ev: RemoteTacticalEvent): void {
    if (this.viewMode !== 'fps') return;
    const origin = new THREE.Vector3(ev.origin[0], ev.origin[1], ev.origin[2]);
    const vel = new THREE.Vector3(ev.velocity[0], ev.velocity[1], ev.velocity[2]);
    const dist = this.camera.position.distanceTo(origin);
    if (dist < 22) {
      ballisticAudio.playGrenadeBounce(dist, 4);
    }
    this.spawnThrownProjectile(ev.tacticalId, origin, vel, false);
  }

  public handleHitFeedback(ev: HitFeedbackEvent): void {
    this.hitmarker = {
      headshot: ev.headshot,
      kill: ev.kill,
      time: Date.now(),
    };
    if (ev.damage > 0) {
      const recentHit = this.lastTargetHitWorldPos.get(ev.targetId);
      let hitWorldPos: THREE.Vector3 | null = null;
      if (recentHit && Date.now() - recentHit.time < 450) {
        hitWorldPos = recentHit.pos;
      } else {
        const avatar = this.remoteAvatars.get(ev.targetId);
        if (avatar) {
          hitWorldPos = _vecB.set(
            avatar.root.position.x,
            avatar.root.position.y + (ev.headshot ? 1.66 : 1.18),
            avatar.root.position.z
          );
        }
      }
      this.pushDamagePopup(
        ev.damage,
        ev.headshot,
        ev.kill,
        hitWorldPos,
        ev.hitShield,
        ev.shieldBroken
      );
    }
    ballisticAudio.playHitMarker(ev.headshot);
    if (ev.shieldBroken) {
      ballisticAudio.playShieldBreak();
    }
    if (ev.kill) {
      ballisticAudio.playKillConfirm();
    }
    this.remoteAvatars.get(ev.targetId)?.triggerHitFlash();
    this.emitHud(true);
  }

  public handleDamageTaken(hp: number, shield: number, attackerName: string): void {
    const prevHp = this.localHp;
    const prevShield = this.localShield;
    this.localHp = hp;
    this.localShield = shield;
    const dmg = Math.max(0, prevHp - hp) + Math.max(0, prevShield - shield);
    if (prevShield > 0 && shield <= 0) {
      ballisticAudio.playShieldBreak();
    }
    if (dmg > 0 || hp < 100 || shield < this.localMaxShield) {
      this.damageFlashAlpha = Math.max(
        this.damageFlashAlpha,
        Math.min(1, 0.62 + dmg / 58)
      );
    }
    ballisticAudio.playDamageTaken();
    if (hp <= 0) {
      this.handleKilled(attackerName, Date.now() + 3000);
    } else {
      this.emitHud(true);
    }
  }

  public handleKilled(killerName: string, respawnAtMs: number): void {
    this.localHp = 0;
    this.localShield = 0;
    this.localAlive = false;
    this.localMedkitHealRemaining = 0;
    this.localMedkitHealTimeLeft = 0;
    this.localInvulnUntilMs = 0;
    this.killedBy = killerName;
    this.respawnAtMs = respawnAtMs;
    this.damageFlashAlpha = Math.max(this.damageFlashAlpha, 0.85);
    this.isFiringHeld = false;
    this.isAiming = false;
    this.reloadTimer = 0;
    this.reloadAudioStage = 0;
    this.throwWindupTimer = 0;
    this.tacticalReturnDelay = 0;
    this.flashOverlayAlpha = 0;
    this.smokeBlindAlpha = 0;
    this.isCrouching = false;
    this.crouchBlend = 0;
    this.supportHand.visible = false;
    this.spectatorOrbitYaw = 0;
    this.spectatorOrbitPitch = 0.24;
    this.isSpectatorDragging = false;
    if (this.activeSlotIsTactical) {
      this.activeSlotIsTactical = false;
      this.tacticalHandGroup.visible = false;
      const curModel = this.weaponModels.get(this.currentWeaponId);
      if (curModel) curModel.root.visible = true;
    }
    if (this.viewMode === 'fps') {
      this.weaponPivot.visible = false;
    }
    if (this.roomSnapshot?.gameMode === 'team') {
      this.freeAimActive = true;
      if (this.pointerLocked) {
        this.controls.unlock();
      }
      this.resolveSpectateTarget();
    }
    this.emitHud(true);
  }

  private getSpectateCandidates(): PlayerMatchState[] {
    if (!this.roomSnapshot || this.roomSnapshot.gameMode !== 'team') return [];
    const localPlayer = this.roomSnapshot.players.find(
      (pl) => pl.id === this.roomSnapshot?.localPlayerId
    );
    const localTeam = localPlayer?.team ?? null;
    const activeAllies = this.roomSnapshot.players.filter(
      (p) =>
        p.id !== this.roomSnapshot?.localPlayerId &&
        p.alive &&
        !p.inArmory &&
        (!localTeam || p.team === localTeam)
    );
    if (activeAllies.length > 0) return activeAllies;
    const anyAllies = this.roomSnapshot.players.filter(
      (p) =>
        p.id !== this.roomSnapshot?.localPlayerId &&
        p.alive &&
        (!localTeam || p.team === localTeam)
    );
    if (anyAllies.length > 0) return anyAllies;
    return this.roomSnapshot.players.filter(
      (p) => p.id !== this.roomSnapshot?.localPlayerId && p.alive
    );
  }

  private resolveSpectateTarget(): PlayerMatchState | null {
    const candidates = this.getSpectateCandidates();
    if (candidates.length === 0) {
      this.spectateTargetId = null;
      return null;
    }
    const current = candidates.find((p) => p.id === this.spectateTargetId);
    if (current) return current;
    this.spectateTargetId = candidates[0].id;
    return candidates[0];
  }

  public cycleSpectatorTarget(dir = 1): void {
    if (this.localAlive || this.roomSnapshot?.gameMode !== 'team') return;
    const candidates = this.getSpectateCandidates();
    if (candidates.length === 0) {
      this.spectateTargetId = null;
      this.emitHud(true);
      return;
    }
    const curIdx = candidates.findIndex((p) => p.id === this.spectateTargetId);
    const nextIdx =
      curIdx === -1
        ? 0
        : (curIdx + dir + candidates.length) % candidates.length;
    this.spectateTargetId = candidates[nextIdx].id;
    ballisticAudio.playMechanicalClick(780, 0.03, 0.08);
    this.emitHud(true);
  }

  private isCombatAllowed(): boolean {
    if (!this.localAlive) return false;
    if (this.roomSnapshot && this.roomSnapshot.winnerId !== null) return false;
    return true;
  }

  public setStage(stageId: StageId): void {
    if (this.stageId === stageId) return;
    this.stageId = stageId;

    // Clear decals and active tactical effects from previous stage
    for (const d of this.decals) {
      this.scene.remove(d);
    }
    this.decals.length = 0;
    this.clearTacticalEffects();

    const spawnY = this.getSupportY(0, 2, 20);
    this.savedFpsCamPos.set(0, spawnY + EYE_HEIGHT, 2);
    this.savedFpsCamQuat.identity();
    this.playerVel.set(0, 0, 0);
    this.playerGroundY = spawnY;
    this.currentEyeHeight = EYE_HEIGHT;
    this.onGround = true;
    this.localHp = 100;
    this.localShield = 50;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.slideBufferTimer = 0;
    this.slideBlend = 0;
    this.isCrouching = false;
    this.crouchBlend = 0;
    this.aimAssistFriction = 1.0;
    this.recentLookTimer = 0;
    this.aimAssistLosTimer = 0;
    this.aimAssistLosValid = false;
    this.aimAssistLosTargetKey = '';
    this.lastStepHalfCycle = 0;
    this.walkBobIntensity = 0;
    this.strafeInput = 0;
    this.forwardInput = 0;
    this.landDip = 0;
    this.jumpImpulseDip = 0;
    this.cameraRoll = 0;

    this.syncTargetsVisibility();
    if (this.viewMode === 'fps' || this.mapPreviewActive) {
      this.applyStageAtmosphere(stageId, this.timeOfDay);
      if (this.viewMode === 'fps') {
        this.camera.position.copy(this.savedFpsCamPos);
        this.camera.quaternion.copy(this.savedFpsCamQuat);
      } else {
        this.updateMapPreviewCamera();
      }
    }

    ballisticAudio.playMechanicalClick(800, 0.03, 0.12);
    this.emitHud(true);
  }

  public setTimeOfDay(timeOfDay: TimeOfDay): void {
    if (this.timeOfDay === timeOfDay) return;
    this.timeOfDay = timeOfDay;
    this.flashlightOn = timeOfDay === 'night';
    if (this.viewMode === 'fps' || this.mapPreviewActive) {
      this.applyStageAtmosphere(this.stageId, timeOfDay);
    }
    ballisticAudio.playMechanicalClick(860, 0.03, 0.12);
    this.emitHud(true);
  }

  public toggleFlashlight(): void {
    this.flashlightOn = !this.flashlightOn;
    ballisticAudio.playMechanicalClick(this.flashlightOn ? 1180 : 760, 0.035, 0.14);
    this.emitHud(true);
  }

  public cycleScopeVisionMode(): void {
    const order: ScopeVisionMode[] = ['normal', 'nv', 'thermal'];
    const nextIdx = (order.indexOf(this.scopeVisionMode) + 1) % order.length;
    this.scopeVisionMode = order[nextIdx];
    ballisticAudio.playMechanicalClick(
      this.scopeVisionMode === 'normal' ? 680 : this.scopeVisionMode === 'nv' ? 1240 : 1460,
      0.04,
      0.16
    );
    this.emitHud(true);
  }

  public placePing(): void {
    if (this.viewMode !== 'fps' || !this.localAlive) return;
    this.camera.updateMatrixWorld();
    _rayOrigin.copy(this.camera.position);
    _rayDir.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();

    const targets = this.rayTargetsScratch;
    targets.length = 0;
    for (let i = 0; i < this.activeShootables.length; i++) {
      targets.push(this.activeShootables[i]);
    }
    for (const [pid, avatar] of this.remoteAvatars.entries()) {
      if (avatar.root.visible && !this.isTeammate(pid)) {
        avatar.root.updateMatrixWorld(true);
        for (let h = 0; h < avatar.hitMeshes.length; h++) {
          targets.push(avatar.hitMeshes[h]);
        }
      }
    }

    this.raycaster.set(_rayOrigin, _rayDir);
    this.raycaster.far = 160;
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return;

    const hit = hits[0];
    const targetPlayerId = hit.object.userData?.playerId as string | undefined;
    const kind: PingKind = targetPlayerId && !this.isTeammate(targetPlayerId) ? 'enemy' : 'alert';
    const px = hit.point.x;
    const py = hit.point.y + (kind === 'enemy' ? 0.25 : 0.08);
    const pz = hit.point.z;

    const localPlayer = this.roomSnapshot?.players.find(
      (p) => p.id === this.roomSnapshot?.localPlayerId
    );
    const senderId = localPlayer?.id ?? 'local';
    const senderName = localPlayer?.name ?? 'あなた';
    const id = `${senderId}-${Date.now()}-${++this.nextLocalPingId}`;
    const now = Date.now();
    const expiresAt = now + 10000;

    this.pushTacticalPing({
      id,
      senderId,
      senderName,
      team: localPlayer?.team ?? null,
      kind,
      x: px,
      y: py,
      z: pz,
      createdAt: now,
      expiresAt,
    });
    this.mpClient?.sendPing(id, kind, px, py, pz);
    ballisticAudio.playMechanicalClick(kind === 'enemy' ? 1520 : 1080, 0.045, 0.14);
    this.emitHud(true);
  }

  public handleRemotePing(ev: RemotePingEvent): void {
    const now = Date.now();
    this.pushTacticalPing({
      id: ev.id,
      senderId: ev.senderId,
      senderName: ev.senderName,
      team: ev.team,
      kind: ev.kind,
      x: ev.x,
      y: ev.y,
      z: ev.z,
      createdAt: now,
      expiresAt: now + ev.durationMs,
    });
    ballisticAudio.playMechanicalClick(ev.kind === 'enemy' ? 1420 : 980, 0.04, 0.11);
    this.emitHud(true);
  }

  private pushTacticalPing(ping: TacticalPing): void {
    const now = Date.now();
    this.pings = this.pings.filter(
      (p) => p.expiresAt > now && !(p.senderId === ping.senderId && now - p.createdAt < 1200)
    );
    this.pings.push(ping);
    if (this.pings.length > 6) {
      this.pings.shift();
    }
  }

  private getProjectedPings(): ProjectedPing[] {
    if (this.pings.length === 0 || this.viewMode !== 'fps') return [];
    const now = Date.now();
    this.camera.updateMatrixWorld();
    const result: ProjectedPing[] = [];

    for (let i = 0; i < this.pings.length; i++) {
      const p = this.pings[i];
      if (p.expiresAt <= now) continue;
      _vecA.set(p.x, p.y, p.z);
      const distance = _vecA.distanceTo(this.camera.position);
      _vecB.copy(_vecA).applyMatrix4(this.camera.matrixWorldInverse);
      _vecC.copy(_vecA).project(this.camera);

      const inFront = _vecB.z < -0.05;
      let ndcX = _vecC.x;
      let ndcY = _vecC.y;
      const onScreen =
        inFront &&
        _vecC.z >= -1 &&
        _vecC.z <= 1 &&
        Math.abs(ndcX) <= 0.92 &&
        Math.abs(ndcY) <= 0.88;

      let arrowAngleDeg = 0;
      if (!onScreen) {
        let dirX = _vecB.x;
        let dirY = _vecB.y;
        const len = Math.hypot(dirX, dirY);
        if (len > 0.001) {
          dirX /= len;
          dirY /= len;
        } else {
          dirX = 0;
          dirY = -1;
        }
        arrowAngleDeg = (Math.atan2(dirX, dirY) * 180) / Math.PI;

        const maxX = 0.88;
        const maxY = 0.82;
        const scale = Math.min(
          Math.abs(dirX) > 0.0001 ? maxX / Math.abs(dirX) : Infinity,
          Math.abs(dirY) > 0.0001 ? maxY / Math.abs(dirY) : Infinity
        );
        ndcX = dirX * scale;
        ndcY = dirY * scale;
      }

      const totalLife = Math.max(1000, p.expiresAt - p.createdAt);
      const remainingFrac = THREE.MathUtils.clamp((p.expiresAt - now) / totalLife, 0, 1);

      result.push({
        id: p.id,
        senderName: p.senderName,
        kind: p.kind,
        distance,
        screenX: THREE.MathUtils.clamp((ndcX * 0.5 + 0.5) * 100, 5, 95),
        screenY: THREE.MathUtils.clamp((-ndcY * 0.5 + 0.5) * 100, 7, 90),
        onScreen,
        arrowAngleDeg,
        remainingFrac,
      });
    }
    return result;
  }

  private clearSoloTargetThermal(): void {
    if (this.savedSoloTargetMats.size === 0) return;
    for (const [mat, saved] of this.savedSoloTargetMats.entries()) {
      mat.emissive.copy(saved.color);
      mat.emissiveIntensity = saved.intensity;
    }
    this.savedSoloTargetMats.clear();
  }

  private applyScopeVisionFrame(): void {
    const wantVision: ScopeVisionMode =
      this.viewMode === 'fps' &&
      this.localAlive &&
      this.adsBlend > 0.35 &&
      this.scopeVisionMode !== 'normal'
        ? this.scopeVisionMode
        : 'normal';

    if (wantVision === this.activeScopeVision && wantVision === 'normal') {
      return;
    }
    this.activeScopeVision = wantVision;

    if (wantVision === 'nv') {
      this.renderer.toneMappingExposure = 1.56;
      this.scene.environmentIntensity = Math.max(this.baseEnvIntensity, 0.78);
      this.scene.background = this.baseBgColor;
      this.rangeFog.color.copy(this.baseBgColor);
      this.rangeFog.density = this.baseFogDensity * 0.42;
      this.skyDome.visible = this.baseSkyVisible;
      this.hemiLight.color.setHex(0x88ffb8);
      this.hemiLight.groundColor.setHex(0x1f5938);
      this.hemiLight.intensity = Math.max(this.baseHemiIntensity, 1.55);
      this.sunLight.color.setHex(0xc8ffd8);
      this.sunLight.intensity = Math.max(this.baseSunIntensity, 1.42);
      this.rimLight.color.setHex(0x6dffac);
      this.rimLight.intensity = Math.max(this.baseRimIntensity, 0.82);
      this.applyStageNightLights(this.stageId, this.timeOfDay === 'night' ? 0.35 : 1.0);
      if (this.thermalApplied) {
        for (const avatar of this.remoteAvatars.values()) {
          avatar.setThermalHighlight(false);
        }
        this.clearSoloTargetThermal();
        this.thermalApplied = false;
      }
      return;
    }

    if (wantVision === 'thermal') {
      this.renderer.toneMappingExposure = 1.04;
      this.scene.environmentIntensity = 0.05;
      const coldBg = this.rangeFog.color;
      coldBg.setHex(0x050912);
      this.scene.background = coldBg;
      this.rangeFog.density = Math.max(this.baseFogDensity * 0.68, 0.0038);
      this.skyDome.visible = false;
      this.hemiLight.color.setHex(0x1d2e4c);
      this.hemiLight.groundColor.setHex(0x070d18);
      this.hemiLight.intensity = 0.24;
      this.sunLight.color.setHex(0x3a547e);
      this.sunLight.intensity = 0.26;
      this.rimLight.color.setHex(0x233c63);
      this.rimLight.intensity = 0.16;
      this.applyStageNightLights(this.stageId, 0.02);

      for (const avatar of this.remoteAvatars.values()) {
        avatar.setThermalHighlight(true);
      }
      if (!this.roomSnapshot) {
        for (const obj of this.rangeStage.targetMeta.keys()) {
          obj.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              const mats = Array.isArray(child.material) ? child.material : [child.material];
              for (const m of mats) {
                if (m instanceof THREE.MeshStandardMaterial) {
                  if (!this.savedSoloTargetMats.has(m)) {
                    this.savedSoloTargetMats.set(m, {
                      color: m.emissive.clone(),
                      intensity: m.emissiveIntensity,
                    });
                  }
                  m.emissive.setHex(0xffc966);
                  m.emissiveIntensity = 1.45;
                }
              }
            }
          });
        }
      }
      this.thermalApplied = true;
      return;
    }

    // Restore base stage atmosphere cleanly
    this.renderer.toneMappingExposure = this.baseExposure;
    this.scene.environmentIntensity = this.baseEnvIntensity;
    this.scene.background = this.baseBgColor;
    this.rangeFog.color.copy(this.baseBgColor);
    this.rangeFog.density = this.baseFogDensity;
    this.skyDome.visible = this.baseSkyVisible;
    this.hemiLight.color.copy(this.baseHemiColor);
    this.hemiLight.groundColor.copy(this.baseHemiGround);
    this.hemiLight.intensity = this.baseHemiIntensity;
    this.sunLight.color.copy(this.baseSunColor);
    this.sunLight.intensity = this.baseSunIntensity;
    this.rimLight.color.copy(this.baseRimColor);
    this.rimLight.intensity = this.baseRimIntensity;
    this.applyStageNightLights(this.stageId, this.timeOfDay === 'night' ? 0.04 : 1.0);
    if (this.thermalApplied) {
      for (const avatar of this.remoteAvatars.values()) {
        avatar.setThermalHighlight(false);
      }
      this.clearSoloTargetThermal();
      this.thermalApplied = false;
    }
  }

  private applyStageNightLights(stageId: StageId, factor: number): void {
    const stage = this.stages[stageId];
    if (!stage) return;
    stage.group.traverse((obj) => {
      if (obj instanceof THREE.PointLight) {
        let base = this.stagePointLightBase.get(obj);
        if (base === undefined) {
          base = obj.intensity;
          this.stagePointLightBase.set(obj, base);
        }
        obj.intensity = base * factor;
      } else if (obj instanceof THREE.Mesh && !stage.targetMeta.has(obj)) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            let baseEm = this.stageEmissiveBase.get(m);
            if (baseEm === undefined) {
              if (m.emissiveIntensity <= 0.05) continue;
              baseEm = m.emissiveIntensity;
              this.stageEmissiveBase.set(m, baseEm);
            }
            m.emissiveIntensity = baseEm * (factor < 0.5 ? Math.max(0.12, factor * 2.4) : 1.0);
          }
        }
      }
    });
  }

  public setMapPreview(active: boolean): void {
    if (this.mapPreviewActive === active) return;
    this.mapPreviewActive = active;
    if (this.viewMode !== 'armory') return;
    if (active) {
      this.showcasePivot.visible = false;
      this.applyStageAtmosphere(this.stageId, this.timeOfDay);
      this.updateMapPreviewCamera();
    } else {
      this.enterArmorySceneSetup();
    }
  }

  private updateMapPreviewCamera(): void {
    const b = this.rangeStage.bounds;
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const spanX = b.maxX - b.minX;
    const spanZ = b.maxZ - b.minZ;
    const span = Math.max(spanX, spanZ);
    const orbitRadius = span * 0.44;
    const camHeight = Math.max(22, span * 0.34);
    const angle = Math.PI * 0.24 + Math.sin(performance.now() * 0.00014) * 0.28;
    this.camera.position.set(
      cx + Math.sin(angle) * orbitRadius,
      camHeight,
      cz + Math.cos(angle) * orbitRadius
    );
    this.camera.lookAt(cx, 1.5, cz);
    if (this.camera.fov !== 52) {
      this.camera.fov = 52;
      this.camera.updateProjectionMatrix();
    }
  }

  private applyStageAtmosphere(
    stageId: StageId,
    timeOfDay: TimeOfDay = this.timeOfDay
  ): void {
    for (const [id, st] of Object.entries(this.stages)) {
      st.group.visible = id === stageId;
    }

    const baseBgHex =
      stageId === 'factory'
        ? FACTORY_BG
        : stageId === 'urban'
          ? URBAN_BG
          : stageId === 'ruined_city'
            ? RUINED_CITY_BG
            : stageId === 'shinjuku_ruins'
              ? SHINJUKU_RUINS_BG
              : stageId === 'desert'
                ? DESERT_BG
                : MOUNTAIN_BG;
    const baseDensity =
      stageId === 'factory'
        ? 0.006
        : stageId === 'urban'
          ? 0.0052
          : stageId === 'ruined_city'
            ? 0.0044
            : stageId === 'shinjuku_ruins'
              ? 0.0021
              : stageId === 'desert'
                ? 0.0026
                : 0.0028;

    const skyColor = new THREE.Color(baseBgHex);
    if (timeOfDay === 'morning') {
      if (stageId === 'factory') {
        skyColor.setHex(0x282634);
      } else {
        skyColor.lerp(_dawnTint, 0.56);
      }
      this.rangeFog.density = baseDensity * 1.12;
    } else if (timeOfDay === 'night') {
      if (stageId === 'factory') {
        skyColor.setHex(0x000000);
      } else {
        skyColor.setHex(0x010205);
        if (stageId === 'ruined_city') skyColor.setHex(0x020306);
        else if (stageId === 'mountain') skyColor.setHex(0x010206);
        else if (stageId === 'desert') skyColor.setHex(0x020307);
      }
      this.rangeFog.density = baseDensity * 2.15;
    } else {
      this.rangeFog.density = baseDensity;
    }

    this.scene.background = skyColor;
    this.rangeFog.color.copy(skyColor);
    this.scene.fog = this.rangeFog;

    if (timeOfDay === 'morning') {
      this.renderer.toneMappingExposure = 1.22;
      this.scene.environmentIntensity = stageId === 'factory' ? 0.42 : 0.54;
      this.hemiLight.color.setHex(0x9fb8e8);
      this.hemiLight.groundColor.setHex(0x3e324a);
      this.hemiLight.intensity = stageId === 'factory' ? 0.46 : 0.58;
      this.sunLight.color.setHex(0xffad5c);
      this.sunLight.intensity = stageId === 'factory' ? 2.4 : 3.45;
      this.sunLight.position.set(72, 20, -28);
      this.rimLight.color.setHex(0xd8c8ff);
      this.rimLight.intensity = 0.72;
      this.rimLight.position.set(-34, 16, 30);
    } else if (timeOfDay === 'night') {
      this.renderer.toneMappingExposure = stageId === 'factory' ? 0.56 : 0.62;
      this.scene.environmentIntensity = stageId === 'factory' ? 0.02 : 0.04;
      this.hemiLight.color.setHex(0x0c1424);
      this.hemiLight.groundColor.setHex(0x020306);
      this.hemiLight.intensity = stageId === 'factory' ? 0.04 : 0.065;
      this.sunLight.color.setHex(0x4d6b96);
      this.sunLight.intensity = stageId === 'factory' ? 0.04 : 0.11;
      this.sunLight.position.set(-46, 36, 26);
      this.rimLight.color.setHex(0x16263d);
      this.rimLight.intensity = 0.05;
      this.rimLight.position.set(24, 16, -28);
    } else {
      this.renderer.toneMappingExposure = 1.22;
      this.scene.environmentIntensity = stageId === 'factory' ? 0.48 : 0.6;

      // Sculpted warm-key vs cool-shadow lighting per stage (Normal)
      if (stageId === 'mountain') {
        this.hemiLight.color.setHex(0x9fc8f5);
        this.hemiLight.groundColor.setHex(0x2f4124);
        this.hemiLight.intensity = 0.68;
        this.sunLight.color.setHex(0xfff1d4);
        this.sunLight.intensity = 3.35;
        this.sunLight.position.set(54, 46, 32);
        this.rimLight.color.setHex(0xc4e4ff);
        this.rimLight.intensity = 0.66;
        this.rimLight.position.set(-36, 20, -40);
      } else if (stageId === 'shinjuku_ruins') {
        this.hemiLight.color.setHex(0xa6cff5);
        this.hemiLight.groundColor.setHex(0x3a4d35);
        this.hemiLight.intensity = 0.72;
        this.sunLight.color.setHex(0xfff2d8);
        this.sunLight.intensity = 3.45;
        this.sunLight.position.set(52, 48, 34);
        this.rimLight.color.setHex(0xbde2ff);
        this.rimLight.intensity = 0.68;
        this.rimLight.position.set(-32, 20, -36);
      } else if (stageId === 'urban') {
        this.hemiLight.color.setHex(0xa4c8f0);
        this.hemiLight.groundColor.setHex(0x4b4843);
        this.hemiLight.intensity = 0.64;
        this.sunLight.color.setHex(0xffebd0);
        this.sunLight.intensity = 3.25;
        this.sunLight.position.set(48, 42, 28);
        this.rimLight.color.setHex(0xbcd6f2);
        this.rimLight.intensity = 0.62;
        this.rimLight.position.set(-28, 18, -32);
      } else if (stageId === 'ruined_city') {
        this.hemiLight.color.setHex(0xaeaeb8);
        this.hemiLight.groundColor.setHex(0x3f3932);
        this.hemiLight.intensity = 0.58;
        this.sunLight.color.setHex(0xffd4a3);
        this.sunLight.intensity = 2.95;
        this.sunLight.position.set(46, 36, 24);
        this.rimLight.color.setHex(0xc8c0b4);
        this.rimLight.intensity = 0.58;
        this.rimLight.position.set(-28, 16, -28);
      } else if (stageId === 'desert') {
        this.hemiLight.color.setHex(0x88d0ec);
        this.hemiLight.groundColor.setHex(0x633b20);
        this.hemiLight.intensity = 0.66;
        this.sunLight.color.setHex(0xffdaa0);
        this.sunLight.intensity = 3.55;
        this.sunLight.position.set(-54, 38, 24);
        this.rimLight.color.setHex(0xf6cfa0);
        this.rimLight.intensity = 0.68;
        this.rimLight.position.set(32, 18, -32);
      } else {
        this.hemiLight.color.setHex(0x9ab4d1);
        this.hemiLight.groundColor.setHex(0x23262d);
        this.hemiLight.intensity = 0.46;
        this.sunLight.color.setHex(0xffeeda);
        this.sunLight.intensity = 2.55;
        this.sunLight.position.set(38, 42, 18);
        this.rimLight.color.setHex(0xa8c8e8);
        this.rimLight.intensity = 0.64;
        this.rimLight.position.set(-18, 14, -22);
      }
    }

    // Configure atmospheric sky dome for outdoor maps
    const showSky = stageId !== 'factory';
    this.skyDome.visible = showSky;
    if (showSky) {
      const u = this.skyUniforms;
      u.uSunDir.value.copy(this.sunLight.position).normalize();
      u.uSunColor.value.copy(this.sunLight.color);
      u.uHorizon.value.copy(skyColor);
      u.uGround.value.copy(this.hemiLight.groundColor);

      if (timeOfDay === 'night') {
        u.uZenith.value.setHex(0x000103);
        u.uNightFactor.value = 1.0;
        u.uCloudStrength.value = 0.0;
      } else if (timeOfDay === 'morning') {
        u.uZenith.value.setHex(0x28436e);
        u.uHorizon.value.lerp(new THREE.Color(0xf7b279), 0.36);
        u.uNightFactor.value = 0.0;
        u.uCloudStrength.value = stageId === 'desert' ? 0.16 : 0.36;
      } else {
        const zenithHex =
          stageId === 'mountain'
            ? 0x2663a8
            : stageId === 'shinjuku_ruins'
              ? 0x2f7ec4
              : stageId === 'desert'
                ? 0x2e82b4
                : stageId === 'ruined_city'
                  ? 0x6c6e72
                  : 0x3c76b0;
        u.uZenith.value.setHex(zenithHex);
        u.uNightFactor.value = 0.0;
        u.uCloudStrength.value =
          stageId === 'desert' ? 0.12 : stageId === 'ruined_city' ? 0.44 : 0.34;
      }
    }

    // Dim internal stage PointLights and emissives at night (factory ceiling lights, etc.)
    this.applyStageNightLights(stageId, timeOfDay === 'night' ? 0.04 : 1.0);

    // Cache base atmosphere for clean NV/thermal scope restoration and shadow tracking
    this.baseExposure = this.renderer.toneMappingExposure;
    this.baseEnvIntensity = this.scene.environmentIntensity;
    this.baseHemiIntensity = this.hemiLight.intensity;
    this.baseHemiColor.copy(this.hemiLight.color);
    this.baseHemiGround.copy(this.hemiLight.groundColor);
    this.baseSunIntensity = this.sunLight.intensity;
    this.baseSunColor.copy(this.sunLight.color);
    this.baseRimIntensity = this.rimLight.intensity;
    this.baseRimColor.copy(this.rimLight.color);
    this.baseFogDensity = this.rangeFog.density;
    this.baseBgColor.copy(skyColor);
    this.baseSkyVisible = showSky;
    this.sunLightOffset.copy(this.sunLight.position);
    this.activeScopeVision = 'normal';
    if (this.thermalApplied) {
      for (const avatar of this.remoteAvatars.values()) {
        avatar.setThermalHighlight(false);
      }
      this.clearSoloTargetThermal();
      this.thermalApplied = false;
    }
  }

  private enterArmorySceneSetup(): void {
    const model = this.weaponModels.get(this.currentWeaponId)!;
    const framing = getArmoryFraming(this.currentWeaponId);

    this.tacticalSpotLight.intensity = 0;
    this.tacticalBeamCone.visible = false;
    this.activeScopeVision = 'normal';
    if (this.thermalApplied) {
      for (const avatar of this.remoteAvatars.values()) {
        avatar.setThermalHighlight(false);
      }
      this.clearSoloTargetThermal();
      this.thermalApplied = false;
    }

    this.renderer.toneMappingExposure = 1.16;
    this.scene.environmentIntensity = 1.0;
    this.scene.background = new THREE.Color(ARMORY_BG);
    this.scene.fog = null;
    this.skyDome.visible = false;
    this.hemiLight.color.setHex(0xdbeafe);
    this.hemiLight.groundColor.setHex(0x2a3644);
    this.hemiLight.intensity = 0.85;
    this.sunLight.color.setHex(0xfff4e6);
    this.sunLight.intensity = 2.45;
    this.sunLight.position.set(28, 56, 12);
    this.sunLight.target.position.set(0, 0, 0);
    this.rimLight.color.setHex(0x67e8f9);
    this.rimLight.intensity = 0.85;
    this.rimLight.position.set(-14, 10, -20);
    if (this.mapPreviewActive) {
      this.showcasePivot.visible = false;
      this.applyStageAtmosphere(this.stageId, this.timeOfDay);
      this.updateMapPreviewCamera();
      return;
    }
    for (const st of Object.values(this.stages)) {
      st.group.visible = false;
    }
    this.showcasePivot.visible = true;

    this.showcaseDist = framing.dist;
    model.root.position.set(0, framing.offsetY, framing.offsetZ);
    model.root.rotation.set(0, 0, 0);

    this.camera.position.set(0, EYE_HEIGHT + 0.15, this.showcasePivot.position.z + this.showcaseDist);
    _camEuler.set(0, 0, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(_camEuler);
    this.camera.fov = 45;
    this.camera.updateProjectionMatrix();
  }

  private isFpsActive(): boolean {
    return this.viewMode === 'fps' && (this.pointerLocked || this.freeAimActive);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    this.renderer.domElement.addEventListener('touchstart', this.handleCanvasTouchStart, {
      passive: false,
    });
    this.renderer.domElement.addEventListener('touchmove', this.handleCanvasTouchMove, {
      passive: false,
    });
    this.renderer.domElement.addEventListener('touchend', this.handleCanvasTouchEnd);
    this.renderer.domElement.addEventListener('touchcancel', this.handleCanvasTouchEnd);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: true });
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    this.renderer.domElement.removeEventListener('touchstart', this.handleCanvasTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.handleCanvasTouchMove);
    this.renderer.domElement.removeEventListener('touchend', this.handleCanvasTouchEnd);
    this.renderer.domElement.removeEventListener('touchcancel', this.handleCanvasTouchEnd);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
  }

  private handlePointerLockError = (): void => {
    if (this.viewMode === 'fps' && !this.pointerLocked) {
      this.freeAimActive = true;
      this.emitHud(true);
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);

    if (
      this.viewMode === 'fps' &&
      !this.localAlive &&
      this.roomSnapshot?.gameMode === 'team' &&
      !this.roomSnapshot.winnerId
    ) {
      if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'ArrowRight') && !e.repeat) {
        e.preventDefault();
        this.cycleSpectatorTarget(1);
      } else if ((e.code === 'KeyQ' || e.code === 'ArrowLeft') && !e.repeat) {
        e.preventDefault();
        this.cycleSpectatorTarget(-1);
      }
      return;
    }

    if (this.viewMode === 'fps') {
      if (e.code === 'Digit1') this.selectWeapon(this.equippedWeapons[0]);
      else if (e.code === 'Digit2') this.selectWeapon(this.equippedWeapons[1]);
      else if (e.code === 'Digit3') this.selectTacticalSlot();
      else if (e.code === 'KeyG' && !e.repeat) {
        if (!this.activeSlotIsTactical) {
          this.selectTacticalSlot();
        }
        if (this.activeSlotIsTactical) {
          this.tryThrowTactical();
        }
      } else if (e.code === 'KeyQ' && !e.repeat) {
        if (this.activeSlotIsTactical) {
          this.selectWeapon(this.currentWeaponId);
        } else {
          const next =
            this.currentWeaponId === this.equippedWeapons[0]
              ? this.equippedWeapons[1]
              : this.equippedWeapons[0];
          this.selectWeapon(next);
        }
      }
    } else {
      const armoryKeys = [
        'Digit1',
        'Digit2',
        'Digit3',
        'Digit4',
        'Digit5',
        'Digit6',
        'Digit7',
        'Digit8',
        'Digit9',
        'Digit0',
        'Minus',
      ];
      const idx = armoryKeys.indexOf(e.code);
      if (idx !== -1 && WEAPON_ORDER[idx]) {
        this.selectWeapon(WEAPON_ORDER[idx]);
      }
    }

    if (e.code === 'KeyR') this.startReload();
    else if (e.code === 'KeyH' && !e.repeat) this.useMedkit();
    else if (e.code === 'KeyB') this.toggleFireMode();
    else if (e.code === 'KeyZ' && !e.repeat && this.viewMode === 'fps') this.placePing();
    else if (e.code === 'KeyL' && !e.repeat && this.viewMode === 'fps') this.toggleFlashlight();
    else if (e.code === 'KeyN' && !e.repeat && this.viewMode === 'fps') this.cycleScopeVisionMode();
    else if (e.code === 'KeyF') {
      if (this.viewMode === 'fps') {
        this.isInspecting = !this.isInspecting;
        if (this.isInspecting) this.isAiming = false;
        this.emitHud(true);
      }
    } else if (e.code === 'Tab') {
      e.preventDefault();
      if (this.viewMode === 'fps') {
        this.setViewMode('armory');
      } else {
        this.setViewMode('fps');
        this.lockPointer();
      }
    } else if (e.code === 'Escape' && this.viewMode === 'fps') {
      this.freeAimActive = false;
      this.isFiringHeld = false;
      this.isAiming = false;
      this.setViewMode('armory');
    } else if (
      e.code === 'Space' &&
      !e.repeat &&
      this.isFpsActive() &&
      this.isCombatAllowed() &&
      this.onGround
    ) {
      if (this.isCrouching && !this.canStandUp()) {
        return;
      }
      this.isCrouching = false;
      this.playerVel.y = JUMP_VELOCITY;
      this.onGround = false;
      this.jumpImpulseDip = -0.028;
      if (this.slideTimer > 0) {
        this.slideTimer = 0;
        this.slideCooldown = SLIDE_COOLDOWN;
        this.playerVel.x *= 1.06;
        this.playerVel.z *= 1.06;
      }
      this.slideBufferTimer = 0;
      ballisticAudio.playMechanicalClick(320, 0.04, 0.08);
    } else if (
      e.code === 'KeyC' &&
      !e.repeat &&
      this.isFpsActive() &&
      this.isCombatAllowed()
    ) {
      this.toggleCrouch();
    } else if (
      (e.code === 'ShiftLeft' || e.code === 'ShiftRight') &&
      !e.repeat &&
      this.isFpsActive() &&
      this.isCombatAllowed() &&
      this.slideTimer <= 0 &&
      this.slideCooldown <= 0
    ) {
      if (!this.onGround) {
        this.slideBufferTimer = 0.25;
      } else {
        this.startSlide();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleCanvasTouchStart = (e: TouchEvent): void => {
    this.lastTouchAt = performance.now();
    if (this.viewMode !== 'armory') return;
    if (e.target !== this.renderer.domElement) return;
    e.preventDefault();
    if (e.touches.length === 1) {
      const t = e.touches[0];
      this.armoryTouchId = t.identifier;
      this.isDraggingShowcase = true;
      this.showcaseDownPos = { x: t.clientX, y: t.clientY };
      this.lastPointerX = t.clientX;
      this.lastPointerY = t.clientY;
    } else if (e.touches.length === 2) {
      this.isDraggingShowcase = false;
      this.armoryTouchId = null;
      this.armoryPinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  };

  private handleCanvasTouchMove = (e: TouchEvent): void => {
    this.lastTouchAt = performance.now();
    if (this.viewMode !== 'armory') return;
    e.preventDefault();
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (this.armoryPinchDist > 0) {
        const delta = this.armoryPinchDist - dist;
        this.showcaseDist = THREE.MathUtils.clamp(this.showcaseDist + delta * 0.0025, 0.34, 1.45);
      }
      this.armoryPinchDist = dist;
      return;
    }
    if (e.touches.length === 1 && this.isDraggingShowcase) {
      const t = e.touches[0];
      const dx = t.clientX - this.lastPointerX;
      const dy = t.clientY - this.lastPointerY;
      this.lastPointerX = t.clientX;
      this.lastPointerY = t.clientY;
      this.showcaseYaw += dx * 0.009;
      this.showcasePitch = THREE.MathUtils.clamp(this.showcasePitch + dy * 0.007, -0.75, 0.75);
    }
  };

  private handleCanvasTouchEnd = (e: TouchEvent): void => {
    this.lastTouchAt = performance.now();
    if (this.viewMode !== 'armory') return;
    if (e.touches.length < 2) {
      this.armoryPinchDist = 0;
    }
    if (e.touches.length === 0 && this.isDraggingShowcase) {
      this.isDraggingShowcase = false;
      this.armoryTouchId = null;
      const t = e.changedTouches[0];
      if (t) {
        const moveDist = Math.hypot(
          t.clientX - this.showcaseDownPos.x,
          t.clientY - this.showcaseDownPos.y
        );
        if (moveDist < 10) {
          this.tryPickArmorySlot(t.clientX, t.clientY);
        }
      }
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (performance.now() - this.lastTouchAt < 900) return;

    if (this.viewMode === 'armory') {
      if (e.button === 0) {
        this.isDraggingShowcase = true;
        this.showcaseDownPos = { x: e.clientX, y: e.clientY };
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
      return;
    }

    if (!this.localAlive && this.roomSnapshot?.gameMode === 'team' && !this.roomSnapshot.winnerId) {
      if (e.button === 0 || e.button === 2) {
        this.isSpectatorDragging = true;
        this.spectatorDownPos = { x: e.clientX, y: e.clientY };
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
      return;
    }

    if (!this.pointerLocked && !this.freeAimActive) {
      this.lockPointer();
      return;
    }

    if (this.freeAimActive && e.button === 0) {
      this.isFreeAimDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }

    if (e.button === 0) {
      this.isFiringHeld = true;
      this.isInspecting = false;
      this.tryFire();
    } else if (e.button === 1) {
      e.preventDefault();
      this.placePing();
    } else if (e.button === 2) {
      this.isAiming = true;
      this.isInspecting = false;
      this.emitHud(true);
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (performance.now() - this.lastTouchAt < 900) return;

    if (this.viewMode === 'armory') {
      if (e.button === 0 && this.isDraggingShowcase) {
        this.isDraggingShowcase = false;
        const moveDist = Math.hypot(
          e.clientX - this.showcaseDownPos.x,
          e.clientY - this.showcaseDownPos.y
        );
        if (moveDist < 6) {
          this.tryPickArmorySlot(e.clientX, e.clientY);
        }
      }
      return;
    }

    if (this.isSpectatorDragging) {
      this.isSpectatorDragging = false;
      const moveDist = Math.hypot(
        e.clientX - this.spectatorDownPos.x,
        e.clientY - this.spectatorDownPos.y
      );
      if (moveDist < 6 && !this.localAlive && this.roomSnapshot?.gameMode === 'team' && !this.roomSnapshot.winnerId) {
        this.cycleSpectatorTarget(e.button === 2 ? -1 : 1);
      }
      return;
    }

    if (this.freeAimActive && e.button === 0) {
      this.isFreeAimDragging = false;
    }

    if (e.button === 0) {
      this.isFiringHeld = false;
    } else if (e.button === 2) {
      this.isAiming = false;
      this.emitHud(true);
    }
  };

  private tryPickArmorySlot(clientX: number, clientY: number): void {
    if (!this.onArmorySlotSelect) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    this.raycaster.far = 10;

    const model = this.weaponModels.get(this.currentWeaponId);
    if (!model) return;

    const hits = this.raycaster.intersectObject(model.root, true);
    if (hits.length === 0) return;

    const isDescendant = (node: THREE.Object3D, ancestor?: THREE.Object3D): boolean => {
      if (!ancestor) return false;
      let cur: THREE.Object3D | null = node;
      while (cur) {
        if (cur === ancestor) return true;
        cur = cur.parent;
      }
      return false;
    };

    const hitObj = hits[0].object;
    let detectedSlot: AttachmentSlot = 'skin';

    if (isDescendant(hitObj, model.opticMount) || isDescendant(hitObj, model.carryHandle)) {
      detectedSlot = 'optic';
    } else if (isDescendant(hitObj, model.gripMount)) {
      detectedSlot = 'grip';
    } else if (isDescendant(hitObj, model.stockMount)) {
      detectedSlot = 'stock';
    } else if (isDescendant(hitObj, model.muzzleMount)) {
      detectedSlot = 'muzzle';
    } else if (
      isDescendant(hitObj, model.magazine) ||
      isDescendant(hitObj, model.magMeshes?.extended) ||
      isDescendant(hitObj, model.magMeshes?.drum)
    ) {
      detectedSlot = 'mag';
    }

    ballisticAudio.playMechanicalClick(980, 0.025, 0.1);
    this.onArmorySlotSelect(detectedSlot);
  }

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.viewMode === 'armory') {
      if (this.isDraggingShowcase) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.showcaseYaw += dx * 0.0085;
        this.showcasePitch = THREE.MathUtils.clamp(this.showcasePitch + dy * 0.0065, -0.75, 0.75);
      }
      return;
    }

    if (!this.localAlive && this.roomSnapshot?.gameMode === 'team' && !this.roomSnapshot.winnerId) {
      if (this.isSpectatorDragging) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.spectatorOrbitYaw -= dx * 0.0065;
        this.spectatorOrbitPitch = THREE.MathUtils.clamp(
          this.spectatorOrbitPitch + dy * 0.0055,
          -0.2,
          1.05
        );
      }
      return;
    }

    if (this.freeAimActive && this.isFreeAimDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      if (dx !== 0 || dy !== 0) {
        this.recentLookTimer = 0.32;
      }
      const fovScale = THREE.MathUtils.clamp(this.camera.fov / 70, 0.18, 1.0);
      const lookScale = 0.0028 * this.sensitivity * fovScale * this.aimAssistFriction;
      _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
      _camEuler.y -= dx * lookScale;
      _camEuler.x = THREE.MathUtils.clamp(
        _camEuler.x - dy * lookScale,
        -Math.PI / 2.1,
        Math.PI / 2.1
      );
      _camEuler.z = this.cameraRoll;
      this.camera.quaternion.setFromEuler(_camEuler);
      this.swayX = THREE.MathUtils.clamp(this.swayX - dx * 0.00024, -0.028, 0.028);
      this.swayY = THREE.MathUtils.clamp(this.swayY + dy * 0.00024, -0.028, 0.028);
      return;
    }

    if (!this.pointerLocked) return;
    if (e.movementX !== 0 || e.movementY !== 0) {
      this.recentLookTimer = 0.32;
    }
    this.swayX = THREE.MathUtils.clamp(this.swayX - e.movementX * 0.00024, -0.028, 0.028);
    this.swayY = THREE.MathUtils.clamp(this.swayY + e.movementY * 0.00024, -0.028, 0.028);
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.viewMode === 'armory') {
      this.showcaseDist = THREE.MathUtils.clamp(this.showcaseDist + e.deltaY * 0.0006, 0.34, 1.45);
    } else if (this.isFpsActive() && Math.abs(e.deltaY) > 2) {
      if (this.activeSlotIsTactical) {
        this.selectWeapon(this.currentWeaponId);
        return;
      }
      const next =
        this.currentWeaponId === this.equippedWeapons[0]
          ? this.equippedWeapons[1]
          : this.equippedWeapons[0];
      this.selectWeapon(next);
    }
  };

  public setPreferTouchMode(enabled: boolean): void {
    this.preferTouchMode = enabled;
    if (enabled) {
      if (this.pointerLocked) {
        this.controls.unlock();
      }
      if (this.viewMode === 'fps') {
        this.freeAimActive = true;
      }
    }
  }

  public lockPointer(preferTouchMode = this.preferTouchMode): void {
    if (this.viewMode === 'armory') return;
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches ||
        ('ontouchstart' in window && navigator.maxTouchPoints > 0));
    if (isCoarsePointer || preferTouchMode) {
      this.freeAimActive = true;
      this.emitHud(true);
      return;
    }
    try {
      const res = this.renderer.domElement.requestPointerLock() as unknown as
        | Promise<void>
        | undefined;
      if (res && typeof res.catch === 'function') {
        res.catch(() => {
          this.freeAimActive = true;
          this.emitHud(true);
        });
      }
    } catch {
      this.freeAimActive = true;
      this.emitHud(true);
    }
  }

  public setMobileMove(strafe: number, forward: number, fromTouch = true): void {
    if (fromTouch && (strafe !== 0 || forward !== 0)) {
      this.lastTouchAt = performance.now();
    }
    if (this.viewMode === 'fps' && !this.freeAimActive && !this.pointerLocked) {
      this.freeAimActive = true;
    }
    this.mobileMoveX = THREE.MathUtils.clamp(strafe, -1, 1);
    this.mobileMoveY = THREE.MathUtils.clamp(forward, -1, 1);
  }

  public addLookDelta(dx: number, dy: number, fromTouch = true): void {
    if (fromTouch) {
      this.lastTouchAt = performance.now();
    }
    if (this.viewMode !== 'fps') return;
    if (!this.localAlive && this.roomSnapshot?.gameMode === 'team') {
      this.spectatorOrbitYaw -= dx * 0.006;
      this.spectatorOrbitPitch = THREE.MathUtils.clamp(
        this.spectatorOrbitPitch + dy * 0.005,
        -0.2,
        1.05
      );
      return;
    }
    if (!this.freeAimActive && !this.pointerLocked) {
      this.freeAimActive = true;
    }
    if (dx !== 0 || dy !== 0) {
      this.recentLookTimer = 0.35;
    }
    const fovScale = THREE.MathUtils.clamp(this.camera.fov / 70, 0.18, 1.0);
    _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
    _camEuler.y -= dx * 0.0042 * this.sensitivity * fovScale * this.aimAssistFriction;
    _camEuler.x = THREE.MathUtils.clamp(
      _camEuler.x - dy * 0.0038 * this.sensitivity * fovScale * this.aimAssistFriction,
      -Math.PI / 2.1,
      Math.PI / 2.1
    );
    _camEuler.z = this.cameraRoll;
    this.camera.quaternion.setFromEuler(_camEuler);
    this.swayX = THREE.MathUtils.clamp(this.swayX - dx * 0.00024, -0.028, 0.028);
    this.swayY = THREE.MathUtils.clamp(this.swayY + dy * 0.00024, -0.028, 0.028);
  }

  public setMobileFiring(firing: boolean, fromTouch = false): void {
    if (fromTouch) {
      this.lastTouchAt = performance.now();
    }
    if (this.viewMode !== 'fps') return;
    if (!this.freeAimActive && !this.pointerLocked) {
      this.freeAimActive = true;
    }
    this.isFiringHeld = firing;
    if (firing) {
      this.isInspecting = false;
      this.tryFire();
    }
  }

  public toggleMobileAiming(): void {
    this.lastTouchAt = performance.now();
    if (this.viewMode !== 'fps') return;
    if (!this.freeAimActive && !this.pointerLocked) {
      this.freeAimActive = true;
    }
    this.isAiming = !this.isAiming;
    if (this.isAiming) this.isInspecting = false;
    this.emitHud(true);
  }

  public triggerMobileJump(): void {
    this.lastTouchAt = performance.now();
    if (this.viewMode !== 'fps') return;
    if (!this.freeAimActive && !this.pointerLocked) {
      this.freeAimActive = true;
    }
    if (!this.isCombatAllowed() || !this.onGround) return;
    if (this.isCrouching && !this.canStandUp()) return;
    this.isCrouching = false;
    this.playerVel.y = JUMP_VELOCITY;
    this.onGround = false;
    this.jumpImpulseDip = -0.028;
    if (this.slideTimer > 0) {
      this.slideTimer = 0;
      this.slideCooldown = SLIDE_COOLDOWN;
      this.playerVel.x *= 1.06;
      this.playerVel.z *= 1.06;
    }
    this.slideBufferTimer = 0;
    ballisticAudio.playMechanicalClick(320, 0.04, 0.08);
    this.emitHud(true);
  }

  public triggerMobileSlide(): void {
    this.lastTouchAt = performance.now();
    if (this.viewMode !== 'fps') return;
    if (!this.freeAimActive && !this.pointerLocked) {
      this.freeAimActive = true;
    }
    if (!this.isCombatAllowed() || this.slideTimer > 0 || this.slideCooldown > 0) {
      return;
    }
    if (!this.onGround) {
      this.slideBufferTimer = 0.25;
    } else {
      this.startSlide();
    }
  }

  private toggleCrouch(): void {
    if (this.viewMode !== 'fps' || !this.isCombatAllowed() || this.slideTimer > 0) return;
    if (this.isCrouching) {
      if (!this.canStandUp()) return;
      this.isCrouching = false;
    } else {
      this.isCrouching = true;
    }
    ballisticAudio.playMechanicalClick(this.isCrouching ? 240 : 290, 0.035, 0.05);
    this.emitHud(true);
  }

  public toggleMobileCrouch(): void {
    this.lastTouchAt = performance.now();
    if (this.viewMode !== 'fps') return;
    if (!this.freeAimActive && !this.pointerLocked) {
      this.freeAimActive = true;
    }
    this.toggleCrouch();
  }

  public triggerMobileWeaponSwitch(): void {
    if (this.viewMode !== 'fps') return;
    const next =
      this.currentWeaponId === this.equippedWeapons[0]
        ? this.equippedWeapons[1]
        : this.equippedWeapons[0];
    this.selectWeapon(next);
  }

  public setSensitivity(val: number): void {
    this.sensitivity = THREE.MathUtils.clamp(val, 0.2, 3.0);
    this.controls.pointerSpeed = this.sensitivity;
  }

  public setEquippedSlot(slotIndex: 0 | 1, weaponId: WeaponId): void {
    if (this.equippedWeapons[slotIndex] === weaponId) return;
    const otherIndex = slotIndex === 0 ? 1 : 0;
    if (this.equippedWeapons[otherIndex] === weaponId) {
      this.equippedWeapons[otherIndex] = this.equippedWeapons[slotIndex];
    }
    this.equippedWeapons[slotIndex] = weaponId;
    this.refreshWeaponThumbnail(weaponId);
    ballisticAudio.playMechanicalClick(920, 0.035, 0.14);
    this.emitHud(true);
  }

  public setEquippedTactical(id: TacticalId): void {
    if (this.equippedTactical === id) return;
    this.equippedTactical = id;
    this.tacticalMax = TACTICALS[id].maxCount;
    this.tacticalAmmo = this.tacticalMax;
    this.tacticalSoloRestockTimer = 0;
    for (const [tid, mesh] of this.tacticalViewModels.entries()) {
      mesh.visible = tid === id;
    }
    ballisticAudio.playMechanicalClick(980, 0.035, 0.14);
    this.emitHud(true);
  }

  public selectTacticalSlot(): void {
    if (this.viewMode !== 'fps' || !this.isCombatAllowed()) return;
    if (this.tacticalAmmo <= 0) {
      if (!this.roomSnapshot) {
        this.tacticalAmmo = this.tacticalMax;
        this.tacticalSoloRestockTimer = 0;
      } else {
        ballisticAudio.playDryFire();
        return;
      }
    }
    if (this.activeSlotIsTactical) return;

    this.activeSlotIsTactical = true;
    this.tacticalReturnDelay = 0;
    this.reloadTimer = 0;
    this.reloadAudioStage = 0;
    this.boltCycleTimer = 0;
    this.isAiming = false;
    this.isInspecting = false;
    this.isFiringHeld = false;
    this.supportHand.visible = false;
    this.switchTimer = 0.22;
    this.fireCooldown = 0.2;

    const curModel = this.weaponModels.get(this.currentWeaponId);
    if (curModel) curModel.root.visible = false;
    for (const [tid, mesh] of this.tacticalViewModels.entries()) {
      mesh.visible = tid === this.equippedTactical;
    }
    this.tacticalHandGroup.visible = true;

    ballisticAudio.playMechanicalClick(760, 0.04, 0.14);
    this.emitHud(true);
  }

  public setViewMode(mode: 'fps' | 'armory'): void {
    if (this.viewMode === mode) return;
    if (mode === 'fps' && !this.equippedWeapons.includes(this.currentWeaponId)) {
      this.selectWeapon(this.equippedWeapons[0]);
    }
    this.viewMode = mode;

    const currentModel = this.weaponModels.get(this.currentWeaponId)!;

    if (mode === 'armory') {
      this.savedFpsCamPos.copy(this.camera.position);
      const savedGroundY = Math.max(0, this.playerGroundY);
      const clampedGroundY = this.getSupportY(
        this.savedFpsCamPos.x,
        this.savedFpsCamPos.z,
        savedGroundY + 1.5
      );
      this.savedFpsCamPos.y = clampedGroundY + EYE_HEIGHT;
      _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
      _camEuler.z = 0;
      this.savedFpsCamQuat.setFromEuler(_camEuler);

      if (this.pointerLocked || document.pointerLockElement) {
        this.controls.unlock();
        if (document.pointerLockElement) {
          document.exitPointerLock?.();
        }
      }
      this.pointerLocked = false;
      this.freeAimActive = false;
      this.isDraggingShowcase = false;
      this.armoryTouchId = null;
      this.armoryPinchDist = 0;
      this.mobileMoveX = 0;
      this.mobileMoveY = 0;
      this.isAiming = false;
      this.isFiringHeld = false;
      this.isInspecting = false;
      this.reloadTimer = 0;
      this.reloadAudioStage = 0;
      this.boltCycleTimer = 0;
      this.throwWindupTimer = 0;
      this.tacticalReturnDelay = 0;
      this.flashOverlayAlpha = 0;
      this.smokeBlindAlpha = 0;
      this.damageFlashAlpha = 0;
      this.damagePopups = [];
      this.activeSlotIsTactical = false;
      this.tacticalHandGroup.visible = false;
      this.playerVel.set(0, 0, 0);
      this.playerGroundY = 0;
      this.onGround = true;
      this.slideTimer = 0;
      this.slideBufferTimer = 0;
      this.slideBlend = 0;
      this.isCrouching = false;
      this.crouchBlend = 0;
      this.aimAssistFriction = 1.0;
      this.recentLookTimer = 0;
      this.aimAssistLosTimer = 0;
      this.aimAssistLosValid = false;
      this.aimAssistLosTargetKey = '';
      this.lastStepHalfCycle = 0;
      this.walkBobIntensity = 0;
      this.strafeInput = 0;
      this.forwardInput = 0;
      this.landDip = 0;
      this.jumpImpulseDip = 0;
      this.cameraRoll = 0;
      this.currentEyeHeight = EYE_HEIGHT;
      this.supportHand.visible = false;

      this.weaponPivot.visible = true;
      this.weaponPivot.remove(currentModel.root);
      this.showcasePivot.add(currentModel.root);
      this.remotePlayersGroup.visible = false;
      this.medkitDropsGroup.visible = false;
      this.rebootCardsGroup.visible = false;
      currentModel.root.visible = true;
      this.enterArmorySceneSetup();
    } else {
      // Snap all sub-parts to exact rest pose before switching to FPS
      this.resetWeaponSubPartTransforms(this.currentWeaponId, currentModel);
      this.mapPreviewActive = false;

      this.showcasePivot.remove(currentModel.root);
      this.showcasePivot.visible = false;
      this.remotePlayersGroup.visible = true;
      this.medkitDropsGroup.visible = true;
      this.rebootCardsGroup.visible = true;
      this.weaponPivot.visible = this.localAlive;
      this.weaponPivot.add(currentModel.root);
      currentModel.root.position.set(0, 0, 0);
      currentModel.root.rotation.set(0, 0, 0);
      currentModel.root.visible = !this.activeSlotIsTactical;
      this.tacticalHandGroup.visible = this.activeSlotIsTactical;

      this.applyStageAtmosphere(this.stageId, this.timeOfDay);

      this.playerGroundY = Math.max(0, this.savedFpsCamPos.y - EYE_HEIGHT);
      this.camera.position.copy(this.savedFpsCamPos);
      this.camera.quaternion.copy(this.savedFpsCamQuat);
      this.camera.fov = 70;
      this.camera.updateProjectionMatrix();
    }

    this.emitHud(true);
  }

  private resetWeaponSubPartTransforms(id: WeaponId, model: ArticulatedWeapon): void {
    model.opticMount.position.copy(model.opticRestPos);
    if (model.carryHandle) model.carryHandle.position.set(0, 0, 0);
    model.gripMount.position.copy(model.gripRestPos);
    model.stockMount.position.copy(model.stockRestPos);
    model.muzzleMount.position.copy(model.muzzleRestPos);

    model.magazine.position.copy(model.magRestPos);
    model.magazine.rotation.set(0, 0, 0);
    if (id === 'kar98k') {
      model.magazine.visible = false;
      if (model.magMeshes) {
        model.magMeshes.extended.position.set(0, -0.028, -0.002);
        model.magMeshes.drum.position.set(0, -0.05, -0.002);
      }
    } else {
      model.magazine.visible = true;
    }

    model.bolt.position.copy(model.boltRestPos);
    if (model.pumpForend && model.pumpRestZ !== undefined) {
      model.pumpForend.position.z = model.pumpRestZ;
    }
    if (model.chargingHandle) model.chargingHandle.position.set(0, 0, 0);
    if (model.boltHandle) model.boltHandle.rotation.set(0, 0, 0);
  }

  public selectWeapon(id: WeaponId): void {
    if (id === this.currentWeaponId && !this.activeSlotIsTactical) return;

    this.activeSlotIsTactical = false;
    this.tacticalHandGroup.visible = false;
    this.tacticalReturnDelay = 0;

    const prevModel = this.weaponModels.get(this.currentWeaponId)!;
    const nextModel = this.weaponModels.get(id)!;

    this.resetWeaponSubPartTransforms(this.currentWeaponId, prevModel);
    this.resetWeaponSubPartTransforms(id, nextModel);
    if (id !== this.currentWeaponId) {
      prevModel.root.visible = false;
    }

    if (this.viewMode === 'armory') {
      // Return previous weapon to weaponPivot so it stays attached in the scene graph
      if (prevModel.root.parent !== this.weaponPivot) {
        this.weaponPivot.add(prevModel.root);
      }
      prevModel.root.position.set(0, 0, 0);
      prevModel.root.rotation.set(0, 0, 0);

      this.showcasePivot.add(nextModel.root);
      nextModel.root.visible = true;

      const framing = getArmoryFraming(id);
      this.showcaseDist = framing.dist;
      nextModel.root.position.set(0, framing.offsetY, framing.offsetZ);
      nextModel.root.rotation.set(0, 0, 0);
    } else {
      if (nextModel.root.parent !== this.weaponPivot) {
        this.weaponPivot.add(nextModel.root);
      }
      nextModel.root.position.set(0, 0, 0);
      nextModel.root.rotation.set(0, 0, 0);
      nextModel.root.visible = true;
    }

    this.currentWeaponId = id;
    this.reloadTimer = 0;
    this.reloadAudioStage = 0;
    this.boltCycleTimer = 0;
    this.fireCooldown = 0.22;
    this.switchTimer = 0.24;
    this.isAiming = false;
    this.isInspecting = false;
    this.recoilKickZ = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.boltKick = 0;
    this.supportHand.visible = false;

    ballisticAudio.playMechanicalClick(840, 0.04);
    this.emitHud(true);
  }

  private clearAttachmentGroup(group: THREE.Group, preserveChild?: THREE.Object3D): void {
    for (let i = group.children.length - 1; i >= 0; i--) {
      const child = group.children[i];
      if (preserveChild && child === preserveChild) continue;
      group.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (mat && !this.sharedMats.has(mat)) {
              mat.dispose();
            }
          }
        }
      });
    }
  }

  private applyWeaponLoadout(id: WeaponId): void {
    const model = this.weaponModels.get(id);
    const state = this.weaponStates.get(id);
    if (!model || !state) return;

    const isOpticPistol = id === 'glock17';
    const isGripPistol = id === 'glock17' || id === 'm9';
    const { skin, optic, stock, grip, mag, muzzle } = state.loadout;

    // 1. Skin Material Swap across tagged receiver / stock / grip / standard-mag zones
    model.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const zone = mesh.userData.skinZone as 'body' | 'accent' | undefined;
        if (!zone) return;
        if (skin === 'standard') {
          if (mesh.userData.defaultMat) {
            mesh.material = mesh.userData.defaultMat;
          }
        } else {
          mesh.material = this.gunMats.skinPresets[skin][zone];
        }
      }
    });

    // 2. Optic & Rail Bridges / Carry Handle
    if (model.carryHandle) {
      model.carryHandle.visible = optic === 'none';
    }
    if (model.opticRailBridge) {
      model.opticRailBridge.visible = optic !== 'none';
    }
    this.clearAttachmentGroup(model.opticMount);
    const opticMesh = buildOpticAttachment(optic, this.gunMats, isOpticPistol);
    if (opticMesh) {
      model.opticMount.add(opticMesh);
    }

    // 3. Stock / Brace Mount (preserving standard stock mesh)
    this.clearAttachmentGroup(model.stockMount, model.stockStandardMesh);
    if (model.stockStandardMesh) {
      model.stockStandardMesh.visible = stock === 'standard';
    }
    const customStock = buildStockAttachment(stock, this.gunMats, id);
    if (customStock) {
      model.stockMount.add(customStock);
    }

    // 4. Foregrip / Under-barrel Stabilizer
    this.clearAttachmentGroup(model.gripMount);
    const gripMesh = buildGripAttachment(grip, this.gunMats, isGripPistol);
    if (gripMesh) {
      model.gripMount.add(gripMesh);
    }

    // 5. Magazine visual swap
    if (model.magMeshes) {
      model.magMeshes.standard.visible = mag === 'standard';
      model.magMeshes.extended.visible = mag === 'extended';
      model.magMeshes.drum.visible = mag === 'drum';
    }

    // 6. Muzzle Device Swap (preserving standard muzzle crown/brake) + Muzzle Flash Point
    this.clearAttachmentGroup(model.muzzleMount, model.muzzleStandardMesh);
    if (model.muzzleStandardMesh) {
      model.muzzleStandardMesh.visible = muzzle === 'standard';
    }
    const customMuzzle = buildMuzzleAttachment(muzzle, this.gunMats, id);
    if (customMuzzle) {
      model.muzzleMount.add(customMuzzle);
    }
    const muzzleSpec = MUZZLES[muzzle];
    model.muzzlePoint.position.z =
      model.muzzleRestPos.z - 0.042 + muzzleSpec.lengthOffsetZ;
  }

  public setAttachment(
    weaponId: WeaponId,
    slot: keyof WeaponLoadout,
    value: SkinId | OpticId | StockId | GripId | MagId | MuzzleId
  ): void {
    const state = this.weaponStates.get(weaponId);
    const spec = WEAPONS[weaponId];
    if (!state || !spec) return;

    if (slot === 'mag') {
      const prevMax = getEffectiveMagSize(spec, state.loadout.mag);
      const nextMag = value as MagId;
      const newMax = getEffectiveMagSize(spec, nextMag);
      state.loadout.mag = nextMag;
      if (state.ammo === prevMax || !this.isFpsActive()) {
        state.ammo = newMax;
      } else {
        state.ammo = Math.min(state.ammo, newMax);
      }
      if (weaponId === this.currentWeaponId && this.reloadTimer > 0) {
        this.reloadTimer = 0;
        this.reloadAudioStage = 0;
        this.supportHand.visible = false;
      }
    } else if (slot === 'skin') {
      state.loadout.skin = value as SkinId;
    } else if (slot === 'optic') {
      state.loadout.optic = value as OpticId;
    } else if (slot === 'stock') {
      state.loadout.stock = value as StockId;
    } else if (slot === 'grip') {
      state.loadout.grip = value as GripId;
    } else if (slot === 'muzzle') {
      state.loadout.muzzle = value as MuzzleId;
    }

    this.applyWeaponLoadout(weaponId);
    if (this.equippedWeapons.includes(weaponId)) {
      this.refreshWeaponThumbnail(weaponId);
    }
    ballisticAudio.playMechanicalClick(960, 0.035, 0.14);
    this.emitHud(true);
  }

  public toggleFireMode(): void {
    const spec = WEAPONS[this.currentWeaponId];
    if (spec.availableFireModes.length <= 1) return;
    const state = this.weaponStates.get(this.currentWeaponId)!;
    const idx = spec.availableFireModes.indexOf(state.fireMode);
    state.fireMode = spec.availableFireModes[(idx + 1) % spec.availableFireModes.length];
    ballisticAudio.playMechanicalClick(1100, 0.03);
    this.emitHud(true);
  }

  private getWeaponReserveCount(id: WeaponId): number {
    return this.weaponStates.get(id)?.reserve ?? 0;
  }

  private consumeWeaponReserve(id: WeaponId, needed: number): number {
    const state = this.weaponStates.get(id);
    if (!state || needed <= 0) return 0;
    const load = Math.min(needed, state.reserve);
    state.reserve -= load;
    return load;
  }

  public startReload(): void {
    if (this.viewMode !== 'fps' || !this.isCombatAllowed()) return;
    if (this.activeSlotIsTactical) {
      if (!this.roomSnapshot && this.tacticalAmmo < this.tacticalMax) {
        this.tacticalAmmo = this.tacticalMax;
        this.tacticalSoloRestockTimer = 0;
        ballisticAudio.playMechanicalClick(880, 0.04, 0.14);
        this.emitHud(true);
      }
      return;
    }
    const spec = WEAPONS[this.currentWeaponId];
    const state = this.weaponStates.get(this.currentWeaponId)!;
    const magMax = getEffectiveMagSize(spec, state.loadout.mag);
    if (this.reloadTimer > 0 || this.boltCycleTimer > 0) return;
    if (state.ammo >= magMax || this.getWeaponReserveCount(this.currentWeaponId) <= 0) return;

    this.reloadTimer = spec.reloadTime * MAGAZINES[state.loadout.mag].reloadTimeMult;
    this.reloadAudioStage = 0;
    this.isAiming = false;
    this.isInspecting = false;
    ballisticAudio.playMechanicalClick(560, 0.04, 0.12);
    this.emitHud(true);
  }

  public triggerInspect(): void {
    if (this.viewMode !== 'fps') return;
    this.isInspecting = !this.isInspecting;
    if (this.isInspecting) this.isAiming = false;
    this.emitHud(true);
  }

  private tryFire(): void {
    if (this.viewMode !== 'fps' || !this.isCombatAllowed()) return;
    if (this.activeSlotIsTactical) {
      this.isFiringHeld = false;
      this.tryThrowTactical();
      return;
    }
    if (this.reloadTimer > 0 || this.boltCycleTimer > 0 || this.switchTimer > 0) return;
    if (this.fireCooldown > 0) return;

    const spec = WEAPONS[this.currentWeaponId];
    const state = this.weaponStates.get(this.currentWeaponId)!;

    if (state.ammo <= 0) {
      ballisticAudio.playDryFire();
      this.fireCooldown = 0.18;
      this.triggerPull = 1;
      if (this.getWeaponReserveCount(this.currentWeaponId) > 0) {
        this.startReload();
      }
      return;
    }

    state.ammo -= 1;
    this.shotsFired += 1;
    this.fireCooldown = 60 / spec.rpm;

    const gripSpec = GRIPS[state.loadout.grip];
    const stockSpec = STOCKS[state.loadout.stock];
    const muzzleSpec = MUZZLES[state.loadout.muzzle];

    ballisticAudio.playGunshot(this.currentWeaponId, muzzleSpec.suppressed);

    const recoilMult = gripSpec.recoilMult * stockSpec.recoilMult * muzzleSpec.recoilMult;
    const crouchRecoilMult = this.isCrouching && this.onGround && this.slideTimer <= 0 ? 0.78 : 1.0;
    const adsScale = (this.isAiming ? 0.56 : 1.0) * recoilMult * crouchRecoilMult;

    // Fire along the exact pre-recoil reticle direction BEFORE kicking the camera upward
    this.triggerMuzzleFlash(muzzleSpec.flashScale);
    this.performShotRaycast();

    this.recoilKickZ = Math.min(0.085, this.recoilKickZ + spec.recoilKickZ * adsScale);
    this.recoilPitch += spec.recoilPitch * adsScale;
    this.recoilYaw += (Math.random() - 0.5) * 2 * spec.recoilYaw * adsScale;
    this.triggerPull = 1;
    this.spreadBoost = Math.min(0.036, this.spreadBoost + 0.006 * recoilMult);

    _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
    _camEuler.x = THREE.MathUtils.clamp(
      _camEuler.x + spec.cameraRecoilPitch * adsScale,
      -Math.PI / 2.1,
      Math.PI / 2.1
    );
    _camEuler.y += (Math.random() - 0.5) * 2 * spec.cameraRecoilYaw * adsScale;
    _camEuler.z = this.cameraRoll;
    this.camera.quaternion.setFromEuler(_camEuler);

    if (this.currentWeaponId === 'kar98k' || this.currentWeaponId === 'm700') {
      if (state.ammo > 0) {
        this.boltCycleTimer = spec.boltCycleTime;
        this.boltShellEjected = false;
        this.boltPumpReleased = false;
        ballisticAudio.playBoltCycle();
      }
    } else if (spec.pumpAction) {
      if (state.ammo > 0) {
        this.boltCycleTimer = spec.boltCycleTime;
        this.boltShellEjected = false;
        this.boltPumpReleased = false;
        ballisticAudio.playBoltPull();
      } else {
        this.boltKick = 1.0;
        this.spawnEjectedShell();
      }
    } else {
      this.boltKick = 1.0;
      this.spawnEjectedShell();
    }

    if (state.fireMode !== 'auto') {
      this.isFiringHeld = false;
    }

    this.emitHud(true);
  }

  private triggerMuzzleFlash(flashScale: number): void {
    const model = this.weaponModels.get(this.currentWeaponId)!;
    model.muzzlePoint.getWorldPosition(_vecA);
    this.camera.worldToLocal(_vecA);
    this.muzzleFlashGroup.position.copy(_vecA);
    this.muzzleFlashGroup.rotation.z = Math.random() * Math.PI * 2;
    const baseScale =
      this.currentWeaponId === 'kar98k' ||
      this.currentWeaponId === 'svd' ||
      this.currentWeaponId === 'm700' ||
      this.currentWeaponId === 'psg1' ||
      this.currentWeaponId === 'm870' ||
      this.currentWeaponId === 'mossberg500' ||
      this.currentWeaponId === 'ithaca37' ||
      this.currentWeaponId === 'benelli_m4'
        ? 1.35
        : this.currentWeaponId === 'glock17' || this.currentWeaponId === 'm9'
          ? 0.72
          : 1.0;
    this.muzzleFlashGroup.scale.setScalar(
      baseScale * flashScale * (0.85 + Math.random() * 0.3)
    );
    this.muzzleFlashGroup.visible = true;

    this.muzzleLight.position.copy(_vecA).add(_vecB.set(0, 0.05, -0.05));
    this.muzzleLight.intensity = 4.5 * flashScale;
    this.muzzleFlashTimer = 0.038;
  }

  private spawnEjectedShell(): void {
    const model = this.weaponModels.get(this.currentWeaponId)!;
    const spec = WEAPONS[this.currentWeaponId];
    model.ejectionPoint.getWorldPosition(_vecA);

    const is12ga = spec.shellType === '12ga';
    const shellMesh = new THREE.Mesh(this.shellGeo, is12ga ? this.shotgunShellMat : this.shellMat);
    shellMesh.position.copy(_vecA);
    shellMesh.quaternion.copy(this.camera.quaternion);
    if (is12ga) {
      shellMesh.scale.set(1.55, 1.55, 1.95);
    } else if (spec.shellType === '792') {
      shellMesh.scale.set(1.2, 1.2, 1.8);
    } else if (spec.shellType === '792k') {
      shellMesh.scale.set(1.08, 1.08, 1.15);
    } else if (spec.shellType === '45acp') {
      shellMesh.scale.set(1.02, 1.02, 0.86);
    } else if (spec.shellType === '57') {
      shellMesh.scale.set(0.76, 0.76, 1.05);
    } else if (spec.shellType === '9mm' || spec.shellType === '380') {
      shellMesh.scale.set(0.85, 0.85, 0.72);
    }
    this.scene.add(shellMesh);

    if (spec.shellType === '57') {
      // P90 ejects spent 5.7mm casings downward out of the bottom stock chute
      _vecB.set((Math.random() - 0.5) * 0.5, -1.6 - Math.random() * 0.5, 0.2 + Math.random() * 0.3);
    } else {
      _vecB.set(1.8 + Math.random() * 1.1, 1.4 + Math.random() * 0.7, 0.3 + Math.random() * 0.5);
    }
    _vecB.applyQuaternion(this.camera.quaternion);

    this.shells.push({
      mesh: shellMesh,
      vel: _vecB.clone(),
      angVel: new THREE.Vector3(
        12 + Math.random() * 16,
        15 + Math.random() * 18,
        10 + Math.random() * 12
      ),
      life: 2.2,
      bounced: false,
    });

    if (this.shells.length > 36) {
      const oldest = this.shells.shift()!;
      this.scene.remove(oldest.mesh);
    }
  }

  private performShotRaycast(): void {
    const spec = WEAPONS[this.currentWeaponId];
    const state = this.weaponStates.get(this.currentWeaponId)!;
    const opticSpec = OPTICS[state.loadout.optic];
    const gripSpec = GRIPS[state.loadout.grip];
    const muzzleSpec = MUZZLES[state.loadout.muzzle];

    const crouchSpreadMult =
      this.isCrouching && this.onGround && this.slideTimer <= 0 ? 0.72 : 1.0;
    const adsSpread =
      spec.adsSpread *
      opticSpec.spreadMult *
      gripSpec.spreadMult *
      muzzleSpec.spreadMult *
      crouchSpreadMult;
    const hipSpread =
      spec.hipSpread * gripSpec.spreadMult * muzzleSpec.spreadMult * crouchSpreadMult;
    const adsFactor = this.isAiming ? Math.min(1, this.adsBlend * 1.4) : 0;
    const spread =
      THREE.MathUtils.lerp(hipSpread, adsSpread, adsFactor) +
      (1 - adsFactor) * this.spreadBoost * 0.35;

    const rayTargets = this.rayTargetsScratch;
    rayTargets.length = 0;
    const shootables = this.activeShootables;
    for (let i = 0; i < shootables.length; i++) {
      rayTargets.push(shootables[i]);
    }
    for (const [pid, avatar] of this.remoteAvatars.entries()) {
      if (avatar.root.visible && !this.isTeammate(pid)) {
        avatar.root.updateMatrixWorld(true);
        for (let h = 0; h < avatar.hitMeshes.length; h++) {
          rayTargets.push(avatar.hitMeshes[h]);
        }
      }
    }

    const pelletCount = spec.pellets ?? 1;
    const pelletHits = new Map<string, { body: number; head: number }>();
    const soloTargetHits = new Map<
      THREE.Object3D,
      { damage: number; crit: boolean; point: THREE.Vector3 }
    >();
    const dmgSpec = WEAPON_DAMAGE[this.currentWeaponId];
    const model = this.weaponModels.get(this.currentWeaponId)!;
    model.muzzlePoint.getWorldPosition(_vecA);
    let primaryHitPoint: THREE.Vector3 | null = null;

    for (let i = 0; i < pelletCount; i++) {
      _rayOrigin.copy(this.camera.position);
      _rayDir.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      _rayDir.x += (Math.random() - 0.5) * 2 * spread;
      _rayDir.y += (Math.random() - 0.5) * 2 * spread;
      _rayDir.z += (Math.random() - 0.5) * 2 * spread;
      _rayDir.normalize();

      this.raycaster.set(_rayOrigin, _rayDir);
      this.raycaster.far = 220;

      const hits = this.raycaster.intersectObjects(rayTargets, false);

      let hitPoint: THREE.Vector3;
      if (hits.length > 0) {
        hitPoint = hits[0].point;
        const hitObj = hits[0].object;
        const normal = hits[0].face?.normal
          ? _normalTmp.copy(hits[0].face.normal).transformDirection(hitObj.matrixWorld)
          : _normalTmp.copy(_up);

        const targetPlayerId = hitObj.userData?.playerId as string | undefined;
        if (targetPlayerId) {
          const isHeadshot = hitObj.userData?.hitbox === 'head';
          this.spawnImpactSparks(hitPoint, normal);
          this.lastTargetHitWorldPos.set(targetPlayerId, {
            pos: hitPoint.clone(),
            time: Date.now(),
          });
          const entry = pelletHits.get(targetPlayerId) ?? { body: 0, head: 0 };
          if (isHeadshot) entry.head += 1;
          else entry.body += 1;
          pelletHits.set(targetPlayerId, entry);
        } else {
          this.spawnBulletDecal(hitPoint, normal);
          this.spawnImpactSparks(hitPoint, normal);

          if (!this.roomSnapshot) {
            const targetMeta = this.rangeStage.registerHit(hitObj);
            if (targetMeta) {
              this.targetsHit += 1;
              this.lastHitDistance = Math.round(hits[0].distance * 10) / 10;
              this.lastHitZone = targetMeta.kind;
              const isCrit = targetMeta.kind === 'bullseye';
              const pelletDmg = isCrit ? dmgSpec.head : dmgSpec.body;
              const existing = soloTargetHits.get(hitObj);
              if (existing) {
                existing.damage += pelletDmg;
                existing.crit = existing.crit || isCrit;
              } else {
                soloTargetHits.set(hitObj, {
                  damage: pelletDmg,
                  crit: isCrit,
                  point: hitPoint.clone(),
                });
              }
              if (targetMeta.kind === 'plate') {
                ballisticAudio.playSteelPing();
              }
            }
          }
        }
      } else {
        hitPoint = _rayOrigin.clone().addScaledVector(_rayDir, 90);
      }

      if (!primaryHitPoint) {
        primaryHitPoint = hitPoint.clone();
      }

      const dist = _vecA.distanceTo(hitPoint);
      if (dist > 0.6) {
        const tracer = new THREE.Mesh(this.tracerGeo, this.tracerMat);
        tracer.position.copy(_vecA).lerp(hitPoint, 0.5);
        tracer.scale.set(1, 1, Math.min(dist, 30) / 1.4);
        tracer.lookAt(hitPoint);
        this.scene.add(tracer);
        this.tracers.push({ mesh: tracer, life: 0.045, maxLife: 0.045 });
      }
    }

    for (const soloHit of soloTargetHits.values()) {
      this.pushDamagePopup(soloHit.damage, soloHit.crit, false, soloHit.point);
    }

    for (const [targetId, counts] of pelletHits.entries()) {
      this.mpClient?.sendHitClaim(
        targetId,
        this.currentWeaponId,
        counts.head > 0,
        counts.body,
        counts.head
      );
    }

    if (this.mpClient && primaryHitPoint) {
      this.mpClient.sendShot(this.currentWeaponId, muzzleSpec.suppressed, [
        primaryHitPoint.x,
        primaryHitPoint.y,
        primaryHitPoint.z,
      ]);
    }
  }

  private spawnBulletDecal(point: THREE.Vector3, normal: THREE.Vector3): void {
    const decal = new THREE.Mesh(this.decalGeo, this.decalMat);
    decal.position.copy(point).addScaledVector(normal, 0.006);
    _quatA.setFromUnitVectors(_vecC.set(0, 0, 1), normal);
    decal.quaternion.copy(_quatA);
    decal.rotateZ(Math.random() * Math.PI * 2);
    this.scene.add(decal);
    this.decals.push(decal);

    if (this.decals.length > 60) {
      const oldest = this.decals.shift()!;
      this.scene.remove(oldest);
    }
  }

  private spawnPooledSpark(pos: THREE.Vector3, vel: THREE.Vector3, life: number): void {
    let spark = this.sparkPool.pop();
    if (!spark) {
      const oldest = this.particles.shift();
      if (!oldest) return;
      oldest.mesh.position.copy(pos);
      oldest.mesh.scale.setScalar(1);
      oldest.mesh.visible = true;
      oldest.vel.copy(vel);
      oldest.life = life;
      this.particles.push(oldest);
      return;
    }
    spark.position.copy(pos);
    spark.scale.setScalar(1);
    spark.visible = true;
    this.particles.push({ mesh: spark, vel: vel.clone(), life });
  }

  private spawnImpactSparks(point: THREE.Vector3, normal: THREE.Vector3): void {
    for (let i = 0; i < 4; i++) {
      const pos = _vecC.copy(point).addScaledVector(normal, 0.02);
      _sparkVel
        .copy(normal)
        .multiplyScalar(1.5 + Math.random() * 2.5);
      _sparkVel.x += (Math.random() - 0.5) * 3;
      _sparkVel.y += Math.random() * 2.4;
      _sparkVel.z += (Math.random() - 0.5) * 3;
      this.spawnPooledSpark(pos, _sparkVel, 0.24 + Math.random() * 0.14);
    }
  }

  private getSupportY(
    x: number,
    z: number,
    maxReachY: number,
    minStandCheckY?: number
  ): number {
    let supportY = 0;
    for (const s of this.rangeStage.surfaces) {
      if (s.yaw) {
        const cx = (s.minX + s.maxX) * 0.5;
        const cz = (s.minZ + s.maxZ) * 0.5;
        const hw = (s.maxX - s.minX) * 0.5;
        const hd = (s.maxZ - s.minZ) * 0.5;
        const cosY = Math.cos(s.yaw);
        const sinY = Math.sin(s.yaw);
        const dx = x - cx;
        const dz = z - cz;
        const lx = dx * cosY - dz * sinY;
        const lz = dx * sinY + dz * cosY;
        if (Math.abs(lx) <= hw + 0.16 && Math.abs(lz) <= hd + 0.16) {
          const sy = s.yAt(x, z);
          if (sy <= maxReachY && sy > supportY) {
            supportY = sy;
          }
        }
      } else if (
        x >= s.minX - 0.16 &&
        x <= s.maxX + 0.16 &&
        z >= s.minZ - 0.16 &&
        z <= s.maxZ + 0.16
      ) {
        const sy = s.yAt(x, z);
        if (sy <= maxReachY && sy > supportY) {
          supportY = sy;
        }
      }
    }

    for (const box of this.rangeStage.colliders) {
      if (box.maxY > maxReachY || box.maxY <= supportY) continue;
      if (minStandCheckY !== undefined && minStandCheckY + 0.38 < box.maxY) continue;
      if (box.radius !== undefined) {
        if (box.radius < 0.24) continue;
      } else if (box.maxX - box.minX < 0.34 || box.maxZ - box.minZ < 0.34) {
        continue;
      }
      if (this.isPointNearCollider2D(x, z, 0.18, box)) {
        supportY = box.maxY;
      }
    }

    return supportY;
  }

  private isPointNearCollider2D(
    x: number,
    z: number,
    radius: number,
    box: RangeStage['colliders'][number]
  ): boolean {
    if (box.radius !== undefined) {
      const cx = (box.minX + box.maxX) * 0.5;
      const cz = (box.minZ + box.maxZ) * 0.5;
      const effR = box.radius + radius;
      const dx = x - cx;
      const dz = z - cz;
      return dx * dx + dz * dz < effR * effR;
    }
    if (box.yaw) {
      const cx = (box.minX + box.maxX) * 0.5;
      const cz = (box.minZ + box.maxZ) * 0.5;
      const hw = (box.maxX - box.minX) * 0.5;
      const hd = (box.maxZ - box.minZ) * 0.5;
      const cosY = Math.cos(box.yaw);
      const sinY = Math.sin(box.yaw);
      const dx = x - cx;
      const dz = z - cz;
      const lx = dx * cosY - dz * sinY;
      const lz = dx * sinY + dz * cosY;
      const clx = THREE.MathUtils.clamp(lx, -hw, hw);
      const clz = THREE.MathUtils.clamp(lz, -hd, hd);
      const ex = lx - clx;
      const ez = lz - clz;
      return ex * ex + ez * ez < radius * radius;
    }
    const clx = THREE.MathUtils.clamp(x, box.minX, box.maxX);
    const clz = THREE.MathUtils.clamp(z, box.minZ, box.maxZ);
    const ex = x - clx;
    const ez = z - clz;
    return ex * ex + ez * ez < radius * radius;
  }

  private resolveCircleCollider2D(
    x: number,
    z: number,
    radius: number,
    box: RangeStage['colliders'][number]
  ): { x: number; z: number } {
    if (box.radius !== undefined) {
      const cx = (box.minX + box.maxX) * 0.5;
      const cz = (box.minZ + box.maxZ) * 0.5;
      const effR = box.radius + radius;
      const dx = x - cx;
      const dz = z - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < effR * effR) {
        const dist = Math.sqrt(distSq);
        if (dist > 1e-5) {
          return { x: cx + (dx / dist) * effR, z: cz + (dz / dist) * effR };
        }
        return { x: cx + effR, z: cz };
      }
      return { x, z };
    }

    if (box.yaw) {
      const cx = (box.minX + box.maxX) * 0.5;
      const cz = (box.minZ + box.maxZ) * 0.5;
      const hw = (box.maxX - box.minX) * 0.5;
      const hd = (box.maxZ - box.minZ) * 0.5;
      const cosY = Math.cos(box.yaw);
      const sinY = Math.sin(box.yaw);
      const dx = x - cx;
      const dz = z - cz;
      const lx = dx * cosY - dz * sinY;
      const lz = dx * sinY + dz * cosY;
      const clx = THREE.MathUtils.clamp(lx, -hw, hw);
      const clz = THREE.MathUtils.clamp(lz, -hd, hd);
      const ex = lx - clx;
      const ez = lz - clz;
      const distSq = ex * ex + ez * ez;
      if (distSq >= radius * radius) {
        return { x, z };
      }
      let plx = 0;
      let plz = 0;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        plx = (ex / dist) * push;
        plz = (ez / dist) * push;
      } else {
        const penLeft = lx + hw;
        const penRight = hw - lx;
        const penBack = lz + hd;
        const penFront = hd - lz;
        const minPen = Math.min(penLeft, penRight, penBack, penFront);
        if (minPen === penLeft) plx = -(penLeft + radius);
        else if (minPen === penRight) plx = penRight + radius;
        else if (minPen === penBack) plz = -(penBack + radius);
        else plz = penFront + radius;
      }
      return {
        x: x + plx * cosY + plz * sinY,
        z: z - plx * sinY + plz * cosY,
      };
    }

    const clx = THREE.MathUtils.clamp(x, box.minX, box.maxX);
    const clz = THREE.MathUtils.clamp(z, box.minZ, box.maxZ);
    const ex = x - clx;
    const ez = z - clz;
    const distSq = ex * ex + ez * ez;
    if (distSq >= radius * radius) {
      return { x, z };
    }
    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const push = radius - dist;
      return { x: x + (ex / dist) * push, z: z + (ez / dist) * push };
    }
    const penLeft = x - (box.minX - radius);
    const penRight = box.maxX + radius - x;
    const penBack = z - (box.minZ - radius);
    const penFront = box.maxZ + radius - z;
    const minPen = Math.min(penLeft, penRight, penBack, penFront);
    if (minPen === penLeft) return { x: box.minX - radius, z };
    if (minPen === penRight) return { x: box.maxX + radius, z };
    if (minPen === penBack) return { x, z: box.minZ - radius };
    return { x, z: box.maxZ + radius };
  }

  private canStandUp(): boolean {
    const px = this.camera.position.x;
    const pz = this.camera.position.z;
    const crouchTop = this.playerGroundY + 1.16;
    const standTop = this.playerGroundY + 1.78;
    const r = PLAYER_RADIUS * 0.88;
    for (const box of this.rangeStage.colliders) {
      if (box.minY < standTop && box.maxY > crouchTop && this.isPointNearCollider2D(px, pz, r, box)) {
        return false;
      }
    }
    return true;
  }

  private startSlide(): void {
    const state = this.weaponStates.get(this.currentWeaponId)!;
    const stockMult = STOCKS[state.loadout.stock].moveSpeedMult;
    this.isCrouching = false;

    const rawForward =
      (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0) + this.mobileMoveY;
    const rawStrafe =
      (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0) + this.mobileMoveX;
    const mag = Math.hypot(rawForward, rawStrafe);
    const forwardInput = mag > 1 ? rawForward / mag : rawForward;
    const strafeInput = mag > 1 ? rawStrafe / mag : rawStrafe;

    _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
    const yaw = _camEuler.y;
    _vecA.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    _vecB.set(Math.cos(yaw), 0, -Math.sin(yaw));

    if (Math.abs(forwardInput) > 0.05 || Math.abs(strafeInput) > 0.05) {
      this.slideDir
        .set(0, 0, 0)
        .addScaledVector(_vecA, forwardInput)
        .addScaledVector(_vecB, strafeInput)
        .normalize();
    } else {
      this.slideDir.copy(_vecA).normalize();
    }

    this.slideTimer = SLIDE_DURATION;
    this.slideBufferTimer = 0;
    this.playerVel.x = this.slideDir.x * SLIDE_INITIAL_SPEED * stockMult;
    this.playerVel.z = this.slideDir.z * SLIDE_INITIAL_SPEED * stockMult;
    ballisticAudio.playSlide();
  }

  private updateMovement(dt: number): boolean {
    if (!this.isFpsActive() || !this.isCombatAllowed()) {
      return false;
    }

    const state = this.weaponStates.get(this.currentWeaponId)!;
    const stockMult = STOCKS[state.loadout.stock].moveSpeedMult;

    if (this.slideCooldown > 0) this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    if (this.slideBufferTimer > 0) this.slideBufferTimer = Math.max(0, this.slideBufferTimer - dt);

    if (
      this.onGround &&
      this.slideBufferTimer > 0 &&
      this.slideTimer <= 0 &&
      this.slideCooldown <= 0
    ) {
      this.startSlide();
    }

    const rawForward =
      (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0) + this.mobileMoveY;
    const rawStrafe =
      (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0) + this.mobileMoveX;
    const moveMag = Math.hypot(rawForward, rawStrafe);
    const forwardInput = moveMag > 1 ? rawForward / moveMag : rawForward;
    const strafeInput = moveMag > 1 ? rawStrafe / moveMag : rawStrafe;
    const isMoving = moveMag > 0.04;
    this.forwardInput = THREE.MathUtils.damp(this.forwardInput, forwardInput, 14, dt);
    this.strafeInput = THREE.MathUtils.damp(this.strafeInput, strafeInput, 14, dt);

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
      if (this.slideTimer === 0) {
        this.slideCooldown = SLIDE_COOLDOWN;
        if (!this.canStandUp()) {
          this.isCrouching = true;
          this.emitHud(true);
        }
      }
      const slideProgress = 1 - this.slideTimer / SLIDE_DURATION;
      const slideSpeed =
        THREE.MathUtils.lerp(SLIDE_INITIAL_SPEED, SLIDE_END_SPEED, slideProgress * slideProgress) *
        stockMult;

      // Lateral steering during slide
      if (Math.abs(strafeInput) > 0.05) {
        _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
        const yaw = _camEuler.y;
        _vecB.set(Math.cos(yaw), 0, -Math.sin(yaw));
        this.slideDir.addScaledVector(_vecB, strafeInput * dt * 1.05).normalize();
      }

      this.playerVel.x = this.slideDir.x * slideSpeed;
      this.playerVel.z = this.slideDir.z * slideSpeed;
    } else {
      const moveBase = this.isCrouching
        ? this.isAiming
          ? CROUCH_ADS_SPEED
          : CROUCH_SPEED
        : this.isAiming
          ? ADS_SPEED
          : WALK_SPEED;
      const speed = moveBase * stockMult * Math.min(1, moveMag);

      if (isMoving) {
        _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
        const yaw = _camEuler.y;
        _vecA.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        _vecB.set(Math.cos(yaw), 0, -Math.sin(yaw));

        _vecC
          .set(0, 0, 0)
          .addScaledVector(_vecA, forwardInput)
          .addScaledVector(_vecB, strafeInput)
          .normalize()
          .multiplyScalar(speed);

        const accel = this.onGround ? 22 : 10.5;
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _vecC.x, accel, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _vecC.z, accel, dt);
      } else {
        const decel = this.onGround ? 18 : 1.4;
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, decel, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, decel, dt);
      }
    }

    const wasAirborne = !this.onGround;
    const prevVelY = this.playerVel.y;
    const prevFootY = this.playerGroundY;
    const isCrouching = this.isCrouching && this.slideTimer <= 0;
    const playerHeight = this.slideTimer > 0 ? 1.05 : isCrouching ? 1.16 : 1.78;
    const gravity = this.playerVel.y > 0 ? GRAVITY_UP : GRAVITY_DOWN;
    this.playerVel.y -= gravity * dt;

    const bounds = this.rangeStage.bounds;
    const moveX = this.playerVel.x * dt;
    const moveZ = this.playerVel.z * dt;
    const travel = Math.hypot(moveX, moveZ);
    const subSteps = Math.max(1, Math.min(16, Math.ceil(travel / 0.05)));
    const stepTol = this.onGround ? 0.24 : 0.03;

    let nextX = this.camera.position.x;
    let nextZ = this.camera.position.z;
    let pushTotalX = 0;
    let pushTotalZ = 0;

    for (let s = 0; s < subSteps; s++) {
      nextX += moveX / subSteps;
      nextZ += moveZ / subSteps;
      const preResX = nextX;
      const preResZ = nextZ;

      // 3D height-aware OBB + cylinder + AABB push-out (3 passes resolve corners cleanly)
      for (let pass = 0; pass < 3; pass++) {
        for (const box of this.rangeStage.colliders) {
          if (prevFootY + stepTol >= box.maxY || prevFootY + playerHeight <= box.minY) {
            continue;
          }
          const res = this.resolveCircleCollider2D(nextX, nextZ, PLAYER_RADIUS, box);
          nextX = res.x;
          nextZ = res.z;
        }
      }

      nextX = THREE.MathUtils.clamp(nextX, bounds.minX, bounds.maxX);
      nextZ = THREE.MathUtils.clamp(nextZ, bounds.minZ, bounds.maxZ);
      pushTotalX += nextX - preResX;
      pushTotalZ += nextZ - preResZ;
    }

    const pushLen = Math.hypot(pushTotalX, pushTotalZ);
    if (pushLen > 1e-5) {
      const nx = pushTotalX / pushLen;
      const nz = pushTotalZ / pushLen;
      const vn = this.playerVel.x * nx + this.playerVel.z * nz;
      if (vn < 0) {
        this.playerVel.x -= vn * nx;
        this.playerVel.z -= vn * nz;
      }
    }

    this.camera.position.x = nextX;
    this.camera.position.z = nextZ;

    let nextFootY = prevFootY + this.playerVel.y * dt;

    // Ceiling head-bonk check (prevents jumping through underside of 2nd floor decks)
    if (this.playerVel.y > 0) {
      for (const box of this.rangeStage.colliders) {
        if (
          prevFootY + playerHeight <= box.minY + 0.08 &&
          nextFootY + playerHeight > box.minY &&
          this.isPointNearCollider2D(nextX, nextZ, PLAYER_RADIUS * 0.72, box)
        ) {
          nextFootY = box.minY - playerHeight;
          this.playerVel.y = 0;
        }
      }
    }

    const supportY = this.getSupportY(
      nextX,
      nextZ,
      Math.max(prevFootY, nextFootY) + (this.onGround ? 0.55 : 0.25),
      prevFootY
    );

    if (nextFootY <= supportY && this.playerVel.y <= 0) {
      nextFootY = supportY;
      this.playerVel.y = 0;
      this.onGround = true;
      if (wasAirborne && prevVelY < -3.5) {
        const impact = Math.min(1.5, Math.abs(prevVelY) / 8.5);
        this.landDip = -0.048 * impact;
        ballisticAudio.playLandingThump(impact);
      }
    } else if (this.onGround && supportY < prevFootY - 0.35) {
      this.onGround = false;
    } else if (this.onGround) {
      nextFootY = supportY;
    }

    this.playerGroundY = nextFootY;

    const isSliding = this.slideTimer > 0;
    const isWalking = isMoving && this.onGround && !isSliding;
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (isWalking && horizSpeed > 0.4) {
      this.walkBobPhase += dt * (isCrouching ? 8.8 : horizSpeed > 6.5 ? 15.0 : 11.2);
      const stepHalf = Math.floor(this.walkBobPhase / Math.PI);
      if (stepHalf !== this.lastStepHalfCycle) {
        this.lastStepHalfCycle = stepHalf;
        ballisticAudio.playFootstep(
          THREE.MathUtils.clamp(horizSpeed / WALK_SPEED, 0.35, 1.15),
          isCrouching
        );
      }
    } else {
      this.lastStepHalfCycle = Math.floor(this.walkBobPhase / Math.PI);
    }
    const targetBob = isWalking ? THREE.MathUtils.clamp(horizSpeed / WALK_SPEED, 0.25, 1.15) : 0;
    this.walkBobIntensity = THREE.MathUtils.damp(this.walkBobIntensity, targetBob, 12, dt);
    this.jumpImpulseDip = THREE.MathUtils.damp(this.jumpImpulseDip, 0, 14, dt);

    const targetEye = isSliding
      ? SLIDE_EYE_HEIGHT
      : isCrouching
        ? CROUCH_EYE_HEIGHT
        : EYE_HEIGHT;
    this.currentEyeHeight = THREE.MathUtils.damp(
      this.currentEyeHeight,
      targetEye,
      isSliding ? 20 : 14,
      dt
    );
    this.slideBlend = THREE.MathUtils.damp(this.slideBlend, isSliding ? 1 : 0, 15, dt);
    this.crouchBlend = THREE.MathUtils.damp(this.crouchBlend, isCrouching ? 1 : 0, 14, dt);

    const camHeadBob =
      Math.sin(this.walkBobPhase * 2) * 0.022 * this.walkBobIntensity * (1 - this.adsBlend * 0.9);
    const camImpactY = (this.landDip * 1.45 + this.jumpImpulseDip) * (1 - this.adsBlend * 0.6);
    this.camera.position.y = this.playerGroundY + this.currentEyeHeight + camHeadBob + camImpactY;

    const strafeRoll = -this.strafeInput * 0.026 * (1 - this.adsBlend * 0.78);
    const slideRoll = isSliding ? -0.075 : 0;
    const bobRoll =
      Math.cos(this.walkBobPhase) * 0.0055 * this.walkBobIntensity * (1 - this.adsBlend * 0.85);
    const targetRoll = strafeRoll + slideRoll + bobRoll;
    const nextRoll = THREE.MathUtils.damp(this.cameraRoll, targetRoll, 13, dt);
    if (Math.abs(nextRoll - this.cameraRoll) > 0.0002 || Math.abs(nextRoll) > 0.0002) {
      this.cameraRoll = nextRoll;
      _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
      _camEuler.z = this.cameraRoll;
      this.camera.quaternion.setFromEuler(_camEuler);
    }

    return isWalking;
  }

  private animateReloadChoreography(
    id: WeaponId,
    p: number,
    model: ArticulatedWeapon
  ): {
    offX: number;
    offY: number;
    offZ: number;
    pitch: number;
    yaw: number;
    roll: number;
    boltOverride: number | null;
    handleLift: number;
    chargePull: number;
    pumpPull: number;
  } {
    let offX = 0;
    let offY = 0;
    let offZ = 0;
    let pitch = 0;
    let yaw = 0;
    let roll = 0;
    let boltOverride: number | null = null;
    let handleLift = 0;
    let chargePull = 0;
    let pumpPull = 0;

    this.supportHand.visible = true;

    if (id === 'm4' || id === 'psg1' || id === 'm700') {
      if (this.reloadAudioStage === 0 && p >= 0.16) {
        this.reloadAudioStage = 1;
        ballisticAudio.playMagOut();
      } else if (this.reloadAudioStage === 1 && p >= 0.62) {
        this.reloadAudioStage = 2;
        ballisticAudio.playMagIn();
      } else if (this.reloadAudioStage === 2 && p >= 0.76) {
        this.reloadAudioStage = 3;
        ballisticAudio.playBoltPull();
      } else if (this.reloadAudioStage === 3 && p >= 0.85) {
        this.reloadAudioStage = 4;
        ballisticAudio.playBoltRelease();
      }

      const cantIn = segmentLerp(p, 0.0, 0.16);
      const cantSwap = segmentLerp(p, 0.68, 0.78);
      const cantOut = segmentLerp(p, 0.88, 1.0);
      const leftPose = cantIn * (1 - cantSwap);
      const rightPose = cantSwap * (1 - cantOut);

      offX = -0.028 * leftPose + 0.014 * rightPose;
      offY = -0.024 * cantIn * (1 - cantOut);
      offZ = 0.035 * cantIn * (1 - cantOut);
      pitch = 0.16 * leftPose + 0.1 * rightPose;
      yaw = -0.24 * leftPose + 0.14 * rightPose;
      roll = 0.48 * leftPose - 0.18 * rightPose;

      if (p < 0.4) {
        const drop = segmentLerp(p, 0.14, 0.36);
        model.magazine.visible = drop < 0.96;
        model.magazine.position.copy(model.magRestPos).addScaledVector(model.magDropOffset, drop);
        model.magazine.rotation.x = -drop * 0.2;
        this.supportHand.position.set(0.0, -0.14 - drop * 0.18, -0.06);
        this.supportHand.rotation.set(0.2, 0.15, 0.3);
      } else if (p < 0.68) {
        const ins = 1 - segmentLerp(p, 0.44, 0.65);
        model.magazine.visible = p >= 0.43;
        model.magazine.position.copy(model.magRestPos).addScaledVector(model.magDropOffset, ins);
        model.magazine.rotation.x = -ins * 0.18;
        this.supportHand.position.set(0.0, -0.14 - ins * 0.18, -0.06);
        this.supportHand.rotation.set(0.2, 0.15, 0.3);
        if (p > 0.63 && p < 0.68) offY += 0.012 * Math.sin(((p - 0.63) / 0.05) * Math.PI);
      } else {
        model.magazine.visible = true;
        model.magazine.position.copy(model.magRestPos);
        model.magazine.rotation.set(0, 0, 0);
        const pull =
          p < 0.82 ? segmentLerp(p, 0.72, 0.81) : 1 - segmentLerp(p, 0.82, 0.88);
        chargePull = pull * 0.065;
        boltOverride = pull * model.boltTravelZ;
        if (id === 'm700') {
          handleLift = p < 0.85 ? segmentLerp(p, 0.7, 0.76) : 1 - segmentLerp(p, 0.85, 0.91);
        }
        this.supportHand.position.set(-0.025, 0.045, 0.1 + chargePull);
        this.supportHand.rotation.set(-0.2, 0.25, -0.4);
      }
    } else if (id === 'ak74' || id === 'stg44' || id === 'svd') {
      if (this.reloadAudioStage === 0 && p >= 0.15) {
        this.reloadAudioStage = 1;
        ballisticAudio.playMagOut();
      } else if (this.reloadAudioStage === 1 && p >= 0.64) {
        this.reloadAudioStage = 2;
        ballisticAudio.playMagIn();
      } else if (this.reloadAudioStage === 2 && p >= 0.75) {
        this.reloadAudioStage = 3;
        ballisticAudio.playBoltPull();
      } else if (this.reloadAudioStage === 3 && p >= 0.85) {
        this.reloadAudioStage = 4;
        ballisticAudio.playBoltRelease();
      }

      const cantIn = segmentLerp(p, 0.0, 0.16);
      const cantRack = segmentLerp(p, 0.68, 0.76);
      const cantOut = segmentLerp(p, 0.9, 1.0);
      const leftPose = cantIn * (1 - cantRack);
      const rackPose = cantRack * (1 - cantOut);

      offX = -0.025 * leftPose + (id === 'stg44' ? 0.02 : -0.03) * rackPose;
      offY = -0.02 * cantIn * (1 - cantOut);
      offZ = 0.04 * cantIn * (1 - cantOut);
      pitch = 0.14 * leftPose + 0.16 * rackPose;
      yaw = -0.26 * leftPose + (id === 'stg44' ? -0.18 : 0.25) * rackPose;
      roll = 0.54 * leftPose + (id === 'stg44' ? 0.28 : -0.36) * rackPose;

      if (p < 0.4) {
        const rockOut = segmentLerp(p, 0.12, 0.25);
        const dropOut = segmentLerp(p, 0.23, 0.38);
        model.magazine.visible = dropOut < 0.95;
        model.magazine.rotation.x = rockOut * 0.52;
        model.magazine.position
          .copy(model.magRestPos)
          .addScaledVector(model.magDropOffset, dropOut);
        this.supportHand.position.set(0, -0.14 - dropOut * 0.16, -0.07);
        this.supportHand.rotation.set(0.25 + rockOut * 0.3, 0.1, 0.2);
      } else if (p < 0.68) {
        const raiseIn = 1 - segmentLerp(p, 0.42, 0.54);
        const rockLock = 1 - segmentLerp(p, 0.54, 0.65);
        model.magazine.visible = p >= 0.41;
        model.magazine.rotation.x = rockLock * 0.5;
        model.magazine.position
          .copy(model.magRestPos)
          .addScaledVector(model.magDropOffset, raiseIn);
        this.supportHand.position.set(0, -0.14 - raiseIn * 0.16, -0.07);
        this.supportHand.rotation.set(0.25 + rockLock * 0.3, 0.1, 0.2);
        if (p > 0.63 && p < 0.68) offY += 0.015 * Math.sin(((p - 0.63) / 0.05) * Math.PI);
      } else {
        model.magazine.visible = true;
        model.magazine.position.copy(model.magRestPos);
        model.magazine.rotation.set(0, 0, 0);
        const pull =
          p < 0.82 ? segmentLerp(p, 0.72, 0.81) : 1 - segmentLerp(p, 0.82, 0.88);
        boltOverride = pull * model.boltTravelZ;
        if (id === 'stg44') {
          this.supportHand.position.set(-0.035, 0.025, -0.048 + pull * model.boltTravelZ);
          this.supportHand.rotation.set(-0.18, 0.35, -0.45);
        } else {
          this.supportHand.position.set(0.05, 0.032, -0.04 + pull * model.boltTravelZ);
          this.supportHand.rotation.set(-0.15, -0.45, -0.7);
        }
      }
    } else if (id === 'm870' || id === 'mossberg500' || id === 'ithaca37' || id === 'benelli_m4') {
      if (this.reloadAudioStage === 0 && p >= 0.14) {
        this.reloadAudioStage = 1;
        ballisticAudio.playMagOut();
      } else if (this.reloadAudioStage === 1 && p >= 0.32) {
        this.reloadAudioStage = 2;
        ballisticAudio.playClipLoad();
      } else if (this.reloadAudioStage === 2 && p >= 0.52) {
        this.reloadAudioStage = 3;
        ballisticAudio.playClipLoad();
      } else if (this.reloadAudioStage === 3 && p >= 0.68) {
        this.reloadAudioStage = 4;
        ballisticAudio.playMagIn();
      } else if (this.reloadAudioStage === 4 && p >= 0.78) {
        this.reloadAudioStage = 5;
        ballisticAudio.playBoltPull();
      } else if (this.reloadAudioStage === 5 && p >= 0.88) {
        this.reloadAudioStage = 6;
        ballisticAudio.playBoltRelease();
      }

      const cantIn = segmentLerp(p, 0.0, 0.16);
      const pumpReady = segmentLerp(p, 0.72, 0.8);
      const endOut = segmentLerp(p, 0.9, 1.0);
      const feedPose = cantIn * (1 - pumpReady);
      const rackPose = pumpReady * (1 - endOut);

      offX = -0.024 * feedPose;
      offY = -0.015 * cantIn * (1 - endOut);
      offZ = 0.045 * cantIn * (1 - endOut);
      pitch = 0.24 * feedPose + 0.08 * rackPose;
      yaw = -0.22 * feedPose;
      roll = -0.58 * feedPose + 0.16 * rackPose;

      if (p >= 0.16 && p < 0.72) {
        const sub = (p - 0.16) / 0.56;
        const shellCycle = (sub * 2) % 1;
        const insertT = segmentLerp(shellCycle, 0.15, 0.85);
        model.magazine.visible = true;
        model.magazine.position
          .copy(model.magRestPos)
          .addScaledVector(model.magDropOffset, (1 - insertT) * 0.75);
        this.supportHand.position.set(0.0, -0.04 - (1 - insertT) * 0.11, -0.035);
        this.supportHand.rotation.set(0.25, 0.1, 0.3);
        if (shellCycle > 0.75 && shellCycle < 0.92) {
          offY += 0.008 * Math.sin(((shellCycle - 0.75) / 0.17) * Math.PI);
        }
      } else if (p >= 0.72) {
        model.magazine.visible = true;
        model.magazine.position.copy(model.magRestPos);
        const pull =
          p < 0.84 ? segmentLerp(p, 0.75, 0.83) : 1 - segmentLerp(p, 0.84, 0.92);
        pumpPull = id === 'benelli_m4' ? 0 : pull;
        boltOverride = pull * model.boltTravelZ;
        this.supportHand.position.set(
          id === 'benelli_m4' ? 0.042 : 0,
          id === 'benelli_m4' ? 0.03 : -0.03,
          (id === 'benelli_m4' ? -0.02 : -0.26) + pull * 0.082
        );
        this.supportHand.rotation.set(0.1, 0.1, 0.0);
      } else {
        model.magazine.position.copy(model.magRestPos);
        this.supportHand.position.set(0, -0.14, -0.14);
        this.supportHand.rotation.set(0.2, 0.1, 0.2);
      }
    } else if (id === 'p90') {
      if (this.reloadAudioStage === 0 && p >= 0.14) {
        this.reloadAudioStage = 1;
        ballisticAudio.playMagOut();
      } else if (this.reloadAudioStage === 1 && p >= 0.62) {
        this.reloadAudioStage = 2;
        ballisticAudio.playMagIn();
      } else if (this.reloadAudioStage === 2 && p >= 0.74) {
        this.reloadAudioStage = 3;
        ballisticAudio.playBoltPull();
      } else if (this.reloadAudioStage === 3 && p >= 0.85) {
        this.reloadAudioStage = 4;
        ballisticAudio.playBoltRelease();
      }

      const cantIn = segmentLerp(p, 0.0, 0.16);
      const cantRack = segmentLerp(p, 0.68, 0.76);
      const cantOut = segmentLerp(p, 0.9, 1.0);
      const magPose = cantIn * (1 - cantRack);
      const rackPose = cantRack * (1 - cantOut);

      offX = -0.025 * cantIn * (1 - cantOut);
      offY = -0.032 * magPose - 0.015 * rackPose;
      offZ = 0.035 * cantIn * (1 - cantOut);
      pitch = -0.12 * magPose + 0.1 * rackPose;
      yaw = -0.26 * magPose - 0.18 * rackPose;
      roll = -0.34 * magPose + 0.24 * rackPose;

      if (p < 0.4) {
        const lift = segmentLerp(p, 0.13, 0.36);
        model.magazine.visible = lift < 0.96;
        model.magazine.position.copy(model.magRestPos).addScaledVector(model.magDropOffset, lift);
        model.magazine.rotation.x = lift * 0.18;
        this.supportHand.position.set(-0.02, 0.075 + lift * 0.1, -0.08 + lift * 0.05);
        this.supportHand.rotation.set(-0.25, 0.2, -0.3);
      } else if (p < 0.68) {
        const seat = 1 - segmentLerp(p, 0.42, 0.64);
        model.magazine.visible = p >= 0.41;
        model.magazine.position.copy(model.magRestPos).addScaledVector(model.magDropOffset, seat);
        model.magazine.rotation.x = seat * 0.15;
        this.supportHand.position.set(-0.02, 0.075 + seat * 0.1, -0.08 + seat * 0.05);
        this.supportHand.rotation.set(-0.25, 0.2, -0.3);
        if (p > 0.62 && p < 0.67) offY -= 0.015 * Math.sin(((p - 0.62) / 0.05) * Math.PI);
      } else {
        model.magazine.visible = true;
        model.magazine.position.copy(model.magRestPos);
        model.magazine.rotation.set(0, 0, 0);
        const pull =
          p < 0.82 ? segmentLerp(p, 0.72, 0.81) : 1 - segmentLerp(p, 0.82, 0.88);
        boltOverride = pull * model.boltTravelZ;
        this.supportHand.position.set(-0.036, 0.02, -0.145 + pull * model.boltTravelZ);
        this.supportHand.rotation.set(-0.15, 0.35, -0.4);
      }
    } else if (id === 'm11a1' || id === 'uzi' || id === 'tommy') {
      if (this.reloadAudioStage === 0 && p >= 0.14) {
        this.reloadAudioStage = 1;
        ballisticAudio.playMagOut();
      } else if (this.reloadAudioStage === 1 && p >= 0.62) {
        this.reloadAudioStage = 2;
        ballisticAudio.playMagIn();
      } else if (this.reloadAudioStage === 2 && p >= 0.74) {
        this.reloadAudioStage = 3;
        ballisticAudio.playBoltPull();
      }

      const env = segmentLerp(p, 0.0, 0.15) * (1 - segmentLerp(p, 0.88, 1.0));
      offX = -0.03 * env;
      offY = 0.01 * env;
      offZ = 0.04 * env;
      pitch = 0.28 * env;
      yaw = -0.2 * env;
      roll = 0.44 * env;

      const handZ = id === 'tommy' ? -0.048 : id === 'uzi' ? -0.005 : 0.03;

      if (p < 0.38) {
        const drop = segmentLerp(p, 0.12, 0.35);
        model.magazine.visible = drop < 0.95;
        model.magazine.position.copy(model.magRestPos).addScaledVector(model.magDropOffset, drop);
        this.supportHand.position.set(0, -0.17 - drop * 0.16, handZ);
        this.supportHand.rotation.set(0.2, 0.15, 0.25);
      } else if (p < 0.68) {
        const ins = 1 - segmentLerp(p, 0.4, 0.64);
        model.magazine.visible = p >= 0.39;
        model.magazine.position.copy(model.magRestPos).addScaledVector(model.magDropOffset, ins);
        this.supportHand.position.set(0, -0.17 - ins * 0.16, handZ);
        this.supportHand.rotation.set(0.2, 0.15, 0.25);
        if (p > 0.62 && p < 0.67) offY += 0.014 * Math.sin(((p - 0.62) / 0.05) * Math.PI);
      } else {
        model.magazine.visible = true;
        model.magazine.position.copy(model.magRestPos);
        const pull =
          p < 0.8 ? segmentLerp(p, 0.71, 0.79) : 1 - segmentLerp(p, 0.8, 0.87);
        boltOverride = pull * model.boltTravelZ;
        const knobZ = id === 'tommy' ? -0.01 : id === 'uzi' ? -0.02 : -0.032;
        this.supportHand.position.set(-0.015, 0.068, knobZ + pull * model.boltTravelZ);
        this.supportHand.rotation.set(-0.25, 0.2, -0.35);
      }
    } else if (id === 'kar98k') {
      if (this.reloadAudioStage === 0 && p >= 0.12) {
        this.reloadAudioStage = 1;
        ballisticAudio.playBoltPull();
      } else if (this.reloadAudioStage === 1 && p >= 0.38) {
        this.reloadAudioStage = 2;
        ballisticAudio.playClipLoad();
      } else if (this.reloadAudioStage === 2 && p >= 0.58) {
        this.reloadAudioStage = 3;
        ballisticAudio.playMagIn();
      } else if (this.reloadAudioStage === 3 && p >= 0.78) {
        this.reloadAudioStage = 4;
        ballisticAudio.playBoltRelease();
      }

      const env = segmentLerp(p, 0.0, 0.14) * (1 - segmentLerp(p, 0.9, 1.0));
      offX = -0.022 * env;
      offY = -0.025 * env;
      offZ = 0.055 * env;
      pitch = 0.22 * env;
      yaw = -0.22 * env;
      roll = -0.32 * env;

      if (p < 0.2) {
        handleLift = segmentLerp(p, 0.08, 0.18);
        boltOverride = 0;
      } else if (p < 0.32) {
        handleLift = 1;
        boltOverride = segmentLerp(p, 0.18, 0.3) * model.boltTravelZ;
      } else if (p < 0.74) {
        handleLift = 1;
        boltOverride = model.boltTravelZ;
      } else if (p < 0.86) {
        handleLift = 1;
        boltOverride = (1 - segmentLerp(p, 0.74, 0.84)) * model.boltTravelZ;
      } else {
        handleLift = 1 - segmentLerp(p, 0.84, 0.92);
        boltOverride = 0;
      }

      if (p > 0.3 && p < 0.74) {
        model.magazine.visible = true;
        if (p < 0.48) {
          const drop = 1 - segmentLerp(p, 0.3, 0.46);
          model.magazine.position.set(0, drop * 0.095, 0);
          model.magazine.rotation.set(0, 0, 0);
          this.supportHand.position.set(-0.02, 0.09 + drop * 0.08, 0);
          this.supportHand.rotation.set(-0.3, 0.2, -0.3);
        } else if (p < 0.64) {
          const pushDown = segmentLerp(p, 0.48, 0.62);
          model.magazine.position.set(0, -pushDown * 0.026, 0);
          model.magazine.rotation.set(0, 0, 0);
          this.supportHand.position.set(-0.015, 0.085 - pushDown * 0.025, 0.01);
          this.supportHand.rotation.set(-0.45, 0.25, -0.2);
        } else {
          const flickOut = segmentLerp(p, 0.64, 0.74);
          model.magazine.position.set(flickOut * 0.08, flickOut * 0.12, flickOut * 0.04);
          model.magazine.rotation.set(flickOut * 1.4, 0, -flickOut * 1.8);
          this.supportHand.position.set(0.04, 0.06, 0.06);
          this.supportHand.rotation.set(-0.2, -0.2, -0.5);
        }
      } else {
        model.magazine.visible = false;
        const bz = boltOverride ?? 0;
        this.supportHand.position.set(0.045, 0.055, 0.06 + bz);
        this.supportHand.rotation.set(-0.2, -0.3, -0.6);
      }

      if (p > 0.85 && p < 0.91) {
        offY -= 0.012 * Math.sin(((p - 0.85) / 0.06) * Math.PI);
      }
    } else {
      // Semi-auto pistols: Glock 17 & Beretta M9
      if (this.reloadAudioStage === 0 && p >= 0.12) {
        this.reloadAudioStage = 1;
        ballisticAudio.playMagOut();
      } else if (this.reloadAudioStage === 1 && p >= 0.6) {
        this.reloadAudioStage = 2;
        ballisticAudio.playMagIn();
      } else if (this.reloadAudioStage === 2 && p >= 0.72) {
        this.reloadAudioStage = 3;
        ballisticAudio.playBoltPull();
      } else if (this.reloadAudioStage === 3 && p >= 0.82) {
        this.reloadAudioStage = 4;
        ballisticAudio.playBoltRelease();
      }

      const tiltIn = segmentLerp(p, 0.0, 0.15);
      const levelOut = segmentLerp(p, 0.66, 0.76);
      const endOut = segmentLerp(p, 0.88, 1.0);
      const magPose = tiltIn * (1 - levelOut);
      const rackPose = levelOut * (1 - endOut);

      offX = -0.025 * magPose - 0.01 * rackPose;
      offY = 0.012 * magPose;
      offZ = 0.03 * tiltIn * (1 - endOut);
      pitch = 0.34 * magPose + 0.12 * rackPose;
      yaw = -0.25 * magPose + 0.15 * rackPose;
      roll = 0.56 * magPose - 0.18 * rackPose;

      if (p < 0.38) {
        const drop = segmentLerp(p, 0.1, 0.34);
        model.magazine.visible = drop < 0.95;
        model.magazine.position.copy(model.magRestPos).addScaledVector(model.magDropOffset, drop);
        this.supportHand.position.set(0, -0.14 - drop * 0.14, 0.11 + drop * 0.05);
        this.supportHand.rotation.set(0.3, 0.2, 0.2);
      } else if (p < 0.66) {
        const ins = 1 - segmentLerp(p, 0.38, 0.62);
        model.magazine.visible = p >= 0.37;
        model.magazine.position.copy(model.magRestPos).addScaledVector(model.magDropOffset, ins);
        this.supportHand.position.set(0, -0.14 - ins * 0.14, 0.11 + ins * 0.05);
        this.supportHand.rotation.set(0.3, 0.2, 0.2);
        if (p > 0.6 && p < 0.65) offY += 0.014 * Math.sin(((p - 0.6) / 0.05) * Math.PI);
      } else {
        model.magazine.visible = true;
        model.magazine.position.copy(model.magRestPos);
        const pull =
          p < 0.8 ? segmentLerp(p, 0.7, 0.79) : 1 - segmentLerp(p, 0.8, 0.87);
        boltOverride = pull * model.boltTravelZ;
        this.supportHand.position.set(-0.025, 0.042, 0.02 + pull * model.boltTravelZ);
        this.supportHand.rotation.set(-0.15, 0.35, -0.45);
      }
    }

    return { offX, offY, offZ, pitch, yaw, roll, boltOverride, handleLift, chargePull, pumpPull };
  }

  private updateWeapon(dt: number, isWalking: boolean): void {
    const spec = WEAPONS[this.currentWeaponId];
    const state = this.weaponStates.get(this.currentWeaponId)!;
    const model = this.weaponModels.get(this.currentWeaponId)!;

    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    }
    if (this.switchTimer > 0) {
      this.switchTimer = Math.max(0, this.switchTimer - dt);
    }
    if (this.throwWindupTimer > 0) {
      this.throwWindupTimer = Math.max(0, this.throwWindupTimer - dt);
    }
    if (this.tacticalReturnDelay > 0) {
      this.tacticalReturnDelay -= dt;
      if (this.tacticalReturnDelay <= 0) {
        this.tacticalReturnDelay = 0;
        if (this.activeSlotIsTactical && this.tacticalAmmo <= 0) {
          this.selectWeapon(this.currentWeaponId);
        }
      }
    }
    if (!this.roomSnapshot && this.tacticalAmmo < this.tacticalMax) {
      if (this.tacticalSoloRestockTimer > 0) {
        this.tacticalSoloRestockTimer -= dt;
        if (this.tacticalSoloRestockTimer <= 0) {
          this.tacticalSoloRestockTimer = 0;
          this.tacticalAmmo = this.tacticalMax;
          this.emitHud(true);
        }
      }
    }
    if (
      !this.activeSlotIsTactical &&
      this.isFiringHeld &&
      state.fireMode === 'auto' &&
      this.isFpsActive()
    ) {
      this.tryFire();
    }

    const opticSpec = OPTICS[state.loadout.optic];
    const gripSpec = GRIPS[state.loadout.grip];
    const stockSpec = STOCKS[state.loadout.stock];
    const magMax = getEffectiveMagSize(spec, state.loadout.mag);
    const reloadDuration = spec.reloadTime * MAGAZINES[state.loadout.mag].reloadTimeMult;

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloadTimer = 0;
        this.reloadAudioStage = 0;
        const needed = magMax - state.ammo;
        const load = this.consumeWeaponReserve(this.currentWeaponId, needed);
        state.ammo += load;
        model.magazine.position.copy(model.magRestPos);
        model.magazine.rotation.set(0, 0, 0);
        model.magazine.visible = this.currentWeaponId !== 'kar98k';
        this.supportHand.visible = false;
        this.emitHud(true);
      }
    }

    if (this.boltCycleTimer > 0) {
      this.boltCycleTimer -= dt;
      const progress = 1 - Math.max(0, this.boltCycleTimer) / spec.boltCycleTime;
      if (!this.boltShellEjected && progress >= 0.36) {
        this.boltShellEjected = true;
        this.spawnEjectedShell();
      }
      if (spec.pumpAction && !this.boltPumpReleased && progress >= 0.56) {
        this.boltPumpReleased = true;
        ballisticAudio.playBoltRelease();
      }
      if (this.boltCycleTimer <= 0) {
        this.boltCycleTimer = 0;
      }
    }

    // Armory 360° Studio (always assembled)
    if (this.viewMode === 'armory') {
      if (this.mapPreviewActive) {
        this.updateMapPreviewCamera();
        this.rangeStage.update(dt);
        return;
      }
      this.showcasePivot.rotation.y = THREE.MathUtils.damp(
        this.showcasePivot.rotation.y,
        this.showcaseYaw,
        10,
        dt
      );
      this.showcasePivot.rotation.x = THREE.MathUtils.damp(
        this.showcasePivot.rotation.x,
        this.showcasePitch,
        10,
        dt
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.showcasePivot.position.z + this.showcaseDist,
        10,
        dt
      );
      return;
    }

    // Ensure FPS weapon attachments remain locked at exact combat rest positions
    model.opticMount.position.copy(model.opticRestPos);
    if (model.carryHandle) model.carryHandle.position.set(0, 0, 0);
    model.gripMount.position.copy(model.gripRestPos);
    model.stockMount.position.copy(model.stockRestPos);
    model.muzzleMount.position.copy(model.muzzleRestPos);
    if (this.currentWeaponId === 'kar98k' && model.magMeshes) {
      model.magMeshes.extended.position.set(0, -0.028, -0.002);
      model.magMeshes.drum.position.set(0, -0.05, -0.002);
    }

    // Smooth ADS & Inspect blends (angled grip & lightweight stock boost ADS speed)
    const adsRate = 16 * gripSpec.adsSpeedMult * stockSpec.adsSpeedMult;
    this.adsBlend = THREE.MathUtils.damp(this.adsBlend, this.isAiming ? 1 : 0, adsRate, dt);
    this.inspectBlend = THREE.MathUtils.damp(this.inspectBlend, this.isInspecting ? 1 : 0, 8, dt);

    const targetAdsFov = state.loadout.optic === 'none' ? spec.adsFov : opticSpec.adsFov;
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    const moveSpeedRatio = THREE.MathUtils.clamp(horizSpeed / WALK_SPEED, 0, 1.15);
    const moveFovBoost = 3.8 * moveSpeedRatio * (1 - this.adsBlend) * (1 - this.slideBlend);
    const slideFovBoost = 12.0 * this.slideBlend * (1 - this.adsBlend);
    const targetFov = THREE.MathUtils.lerp(
      70 + moveFovBoost + slideFovBoost,
      targetAdsFov,
      this.adsBlend
    );
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 15, dt);
      this.camera.updateProjectionMatrix();
    }
    this.controls.pointerSpeed =
      this.sensitivity *
      THREE.MathUtils.clamp(this.camera.fov / 70, 0.18, 1.0) *
      this.aimAssistFriction;

    const breathT = performance.now() * 0.0018;
    const crouchSwayMult = this.isCrouching && this.onGround && this.slideTimer <= 0 ? 0.55 : 1.0;
    const idleBreathX =
      Math.cos(breathT * 0.85) * 0.00055 * crouchSwayMult * (1 - this.adsBlend * 0.45);
    const idleBreath =
      Math.sin(breathT * 1.35) * 0.00125 * crouchSwayMult * (1 - this.adsBlend * 0.5);
    const bobStrength = this.walkBobIntensity * (1 - this.adsBlend * 0.88);
    const bobAmp = 0.0165 * bobStrength;
    const bobX = Math.cos(this.walkBobPhase) * bobAmp + idleBreathX;
    const bobY = Math.abs(Math.sin(this.walkBobPhase)) * bobAmp * 1.2 + idleBreath;
    const bobPitch = Math.sin(this.walkBobPhase * 2) * 0.015 * bobStrength;
    const bobRoll = Math.cos(this.walkBobPhase) * 0.024 * bobStrength;

    this.swayX = THREE.MathUtils.damp(this.swayX, 0, 11, dt);
    this.swayY = THREE.MathUtils.damp(this.swayY, 0, 11, dt);
    this.recoilKickZ = THREE.MathUtils.damp(this.recoilKickZ, 0, 18, dt);
    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 17, dt);
    this.recoilYaw = THREE.MathUtils.damp(this.recoilYaw, 0, 17, dt);
    this.spreadBoost = THREE.MathUtils.damp(this.spreadBoost, 0, 9, dt);
    this.triggerPull = THREE.MathUtils.damp(this.triggerPull, 0, 22, dt);
    this.landDip = THREE.MathUtils.damp(this.landDip, 0, 12, dt);

    const slideLocked = Boolean(
      model.lockSlideOnEmpty && state.ammo === 0 && this.reloadTimer === 0
    );
    if (slideLocked) {
      this.boltKick = THREE.MathUtils.damp(this.boltKick, 0.9, 25, dt);
    } else {
      this.boltKick = THREE.MathUtils.damp(this.boltKick, 0, 28, dt);
    }

    let adsY = spec.adsPos[1];
    let adsZ = spec.adsPos[2];
    if (state.loadout.optic !== 'none') {
      if (this.currentWeaponId === 'glock17' && state.loadout.optic === 'reddot') {
        adsY = -(0.043 + 0.0177);
        adsZ = spec.adsPos[2] + 0.068;
      } else {
        adsY = -(spec.opticRailY + opticSpec.sightOffsetY);
        adsZ = spec.adsPos[2] + opticSpec.adsZOffset;
      }
    }

    const shakeX = this.explosionShake > 0.005 ? (Math.random() - 0.5) * 0.018 * this.explosionShake : 0;
    const shakeY = this.explosionShake > 0.005 ? (Math.random() - 0.5) * 0.018 * this.explosionShake : 0;
    const strafeOffX = -this.strafeInput * 0.012 * (1 - this.adsBlend * 0.8);
    const strafeRoll = -this.strafeInput * 0.042 * (1 - this.adsBlend * 0.8);
    const forwardZ = this.forwardInput * 0.013 * (1 - this.adsBlend * 0.85);
    const forwardPitch = -this.forwardInput * 0.024 * (1 - this.adsBlend * 0.85);

    if (this.activeSlotIsTactical) {
      this.tacticalHandGroup.visible = this.tacticalAmmo > 0 || this.throwWindupTimer > 0;
      const throwP = this.throwWindupTimer > 0 ? 1 - this.throwWindupTimer / 0.24 : 0;
      const swingForward = throwP > 0 ? Math.sin(throwP * Math.PI) : 0;
      const slideOffX = -0.032 * this.slideBlend;
      const slideOffY = -0.026 * this.slideBlend;
      const slideRoll = 0.32 * this.slideBlend;
      const airOffset = this.onGround
        ? 0
        : THREE.MathUtils.clamp(-this.playerVel.y * 0.0036, -0.036, 0.036);
      const switchDip = (this.switchTimer / 0.22) * -0.15;

      this.weaponPos.set(
        0.16 + bobX + this.swayX + strafeOffX + slideOffX + shakeX - swingForward * 0.06,
        -0.175 -
          bobY +
          this.swayY +
          switchDip +
          slideOffY +
          airOffset +
          this.landDip +
          this.jumpImpulseDip +
          shakeY +
          swingForward * 0.055,
        -0.31 + forwardZ - swingForward * 0.14
      );
      this.weaponRot.set(
        switchDip * 1.2 + bobPitch + forwardPitch - swingForward * 0.85,
        0.18 + swingForward * 0.25,
        slideRoll + strafeRoll + bobRoll + swingForward * 0.35
      );
      this.weaponPivot.position.copy(this.weaponPos);
      this.weaponPivot.rotation.copy(this.weaponRot);
      return;
    }

    const targetX = THREE.MathUtils.lerp(spec.hipPos[0], spec.adsPos[0], this.adsBlend);
    const targetY = THREE.MathUtils.lerp(spec.hipPos[1], adsY, this.adsBlend);
    const targetZ = THREE.MathUtils.lerp(spec.hipPos[2], adsZ, this.adsBlend);

    let reloadOffX = 0;
    let reloadOffY = 0;
    let reloadOffZ = 0;
    let reloadPitch = 0;
    let reloadYaw = 0;
    let reloadRoll = 0;
    let reloadBoltOverride: number | null = null;
    let reloadHandleLift = 0;
    let reloadChargePull = 0;
    let reloadPumpPull = 0;

    if (this.reloadTimer > 0) {
      const p = THREE.MathUtils.clamp(1 - this.reloadTimer / reloadDuration, 0, 1);
      const r = this.animateReloadChoreography(this.currentWeaponId, p, model);
      reloadOffX = r.offX;
      reloadOffY = r.offY;
      reloadOffZ = r.offZ;
      reloadPitch = r.pitch;
      reloadYaw = r.yaw;
      reloadRoll = r.roll;
      reloadBoltOverride = r.boltOverride;
      reloadHandleLift = r.handleLift;
      reloadChargePull = r.chargePull;
      reloadPumpPull = r.pumpPull;
    } else {
      this.supportHand.visible = false;
      model.magazine.position.copy(model.magRestPos);
      model.magazine.rotation.set(0, 0, 0);
      if (model.chargingHandle) model.chargingHandle.position.set(0, 0, 0);
    }

    const switchDip = (this.switchTimer / 0.24) * -0.18;

    const inspX = -0.12 * this.inspectBlend;
    const inspY = 0.04 * this.inspectBlend;
    const inspZ = 0.07 * this.inspectBlend;
    const inspYaw = -0.78 * this.inspectBlend;
    const inspRoll = 0.28 * this.inspectBlend;

    const hipCant = 0.025 * (1 - this.adsBlend);

    let boltTiltRoll = 0;
    if (this.boltCycleTimer > 0) {
      const bp = 1 - this.boltCycleTimer / spec.boltCycleTime;
      boltTiltRoll = Math.sin(bp * Math.PI) * 0.22;
    }

    const slideOffX = -0.036 * this.slideBlend * (1 - this.adsBlend * 0.78);
    const slideOffY = -0.028 * this.slideBlend * (1 - this.adsBlend * 0.78);
    const slideRoll = 0.36 * this.slideBlend * (1 - this.adsBlend * 0.72);
    const slidePitch = -0.065 * this.slideBlend * (1 - this.adsBlend * 0.75);
    const airOffset = this.onGround
      ? 0
      : THREE.MathUtils.clamp(-this.playerVel.y * 0.0038, -0.04, 0.04) * (1 - this.adsBlend * 0.68);
    const airPitch = this.onGround
      ? 0
      : THREE.MathUtils.clamp(this.playerVel.y * 0.0045, -0.045, 0.045) * (1 - this.adsBlend * 0.72);

    this.weaponPos.set(
      targetX +
        bobX +
        this.swayX * (1 - this.adsBlend * 0.7) +
        strafeOffX +
        reloadOffX +
        inspX +
        slideOffX +
        shakeX,
      targetY -
        bobY +
        this.swayY * (1 - this.adsBlend * 0.7) +
        reloadOffY +
        switchDip +
        inspY +
        slideOffY +
        airOffset +
        this.landDip +
        this.jumpImpulseDip +
        shakeY,
      targetZ + this.recoilKickZ + forwardZ + reloadOffZ + inspZ
    );
    this.weaponRot.set(
      this.recoilPitch + reloadPitch + switchDip * 1.4 + bobPitch + forwardPitch + slidePitch + airPitch,
      this.recoilYaw + hipCant + reloadYaw + inspYaw,
      reloadRoll + inspRoll + boltTiltRoll + slideRoll + strafeRoll + bobRoll
    );

    this.weaponPivot.position.copy(this.weaponPos);
    this.weaponPivot.rotation.copy(this.weaponRot);

    model.trigger.rotation.x = -this.triggerPull * 0.38;

    if (this.currentWeaponId === 'kar98k' || this.currentWeaponId === 'm700') {
      if (this.boltCycleTimer > 0) {
        const bp = 1 - this.boltCycleTimer / spec.boltCycleTime;
        let lift = 0;
        let pull = 0;
        if (bp < 0.22) {
          lift = bp / 0.22;
        } else if (bp < 0.48) {
          lift = 1;
          pull = (bp - 0.22) / 0.26;
        } else if (bp < 0.78) {
          lift = 1;
          pull = 1 - (bp - 0.48) / 0.3;
        } else {
          lift = 1 - (bp - 0.78) / 0.22;
        }
        model.bolt.position.z = model.boltRestPos.z + pull * model.boltTravelZ;
        if (model.boltHandle) {
          model.boltHandle.rotation.z = lift * 0.98;
        }
      } else if (reloadBoltOverride !== null) {
        model.bolt.position.z = model.boltRestPos.z + reloadBoltOverride;
        if (model.boltHandle) model.boltHandle.rotation.z = reloadHandleLift * 0.98;
      } else {
        model.bolt.position.z = model.boltRestPos.z;
        if (model.boltHandle) model.boltHandle.rotation.z = 0;
      }
    } else if (spec.pumpAction && model.pumpForend && model.pumpRestZ !== undefined) {
      let pumpFactor = reloadPumpPull;
      if (this.boltCycleTimer > 0) {
        const bp = 1 - this.boltCycleTimer / spec.boltCycleTime;
        if (bp < 0.45) {
          pumpFactor = bp / 0.45;
        } else if (bp < 0.88) {
          pumpFactor = 1 - (bp - 0.45) / 0.43;
        } else {
          pumpFactor = 0;
        }
      }
      model.pumpForend.position.z = model.pumpRestZ + pumpFactor * 0.082;
      const boltZ =
        reloadBoltOverride !== null
          ? reloadBoltOverride
          : Math.max(pumpFactor, this.boltKick) * model.boltTravelZ;
      model.bolt.position.z = model.boltRestPos.z + boltZ;
    } else {
      const boltZ =
        reloadBoltOverride !== null
          ? reloadBoltOverride
          : this.boltKick * model.boltTravelZ;
      model.bolt.position.z = model.boltRestPos.z + boltZ;
      if (model.chargingHandle) {
        model.chargingHandle.position.z = reloadChargePull;
      }
      if (model.dustCover && (this.boltKick > 0.1 || reloadBoltOverride !== null)) {
        model.dustCover.rotation.z = -Math.PI / 1.1;
      }
    }
  }

  private tryThrowTactical(): void {
    if (this.viewMode !== 'fps' || !this.isCombatAllowed()) return;
    if (this.switchTimer > 0 || this.throwWindupTimer > 0 || this.fireCooldown > 0) return;

    if (this.tacticalAmmo <= 0) {
      ballisticAudio.playDryFire();
      this.fireCooldown = 0.2;
      return;
    }

    const tid = this.equippedTactical;
    this.tacticalAmmo -= 1;
    this.throwWindupTimer = 0.24;
    this.fireCooldown = 0.36;

    if (this.tacticalAmmo <= 0) {
      this.tacticalReturnDelay = 0.34;
      if (!this.roomSnapshot) {
        this.tacticalSoloRestockTimer = 2.6;
      }
    }

    ballisticAudio.playPinPullThrow();

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
    const origin = this.camera.position
      .clone()
      .addScaledVector(forward, 0.44)
      .addScaledVector(right, 0.14)
      .addScaledVector(_up, -0.07);

    const velocity = forward
      .clone()
      .multiplyScalar(18.8)
      .addScaledVector(_up, 3.6)
      .addScaledVector(this.playerVel, 0.35);

    this.spawnThrownProjectile(tid, origin, velocity, true);
    this.mpClient?.sendTacticalThrow(
      tid,
      [origin.x, origin.y, origin.z],
      [velocity.x, velocity.y, velocity.z]
    );
    this.emitHud(true);
  }

  private spawnThrownProjectile(
    id: TacticalId,
    origin: THREE.Vector3,
    velocity: THREE.Vector3,
    isLocal: boolean
  ): void {
    if (this.thrownTacticals.length >= 8) {
      const oldest = this.thrownTacticals.shift();
      if (oldest) {
        oldest.mesh.visible = false;
        this.projectileMeshPools[oldest.id].push(oldest.mesh);
      }
    }

    let mesh = this.projectileMeshPools[id].pop();
    if (!mesh) {
      mesh = this.tacticalKit.createProjectileMesh(id);
      this.scene.add(mesh);
    }
    mesh.position.copy(origin);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    mesh.visible = true;

    this.thrownTacticals.push({
      id,
      mesh,
      vel: velocity.clone(),
      angVel: new THREE.Vector3(
        (Math.random() - 0.5) * 14 + 8,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
      ),
      fuse: TACTICALS[id].fuseTime,
      isLocal,
      bounceCount: 0,
    });
  }

  private acquireBlastLight(pos: THREE.Vector3, colorHex: number, intensity: number): THREE.PointLight | null {
    let best: THREE.PointLight | null = null;
    let lowest = Infinity;
    for (const l of this.blastLightPool) {
      if (l.intensity <= 0.01) {
        best = l;
        break;
      }
      if (l.intensity < lowest) {
        lowest = l.intensity;
        best = l;
      }
    }
    if (best) {
      best.color.setHex(colorHex);
      best.position.copy(pos);
      best.intensity = intensity;
    }
    return best;
  }

  private spawnBlastFlash(
    pos: THREE.Vector3,
    colorHex: number,
    life: number,
    maxScale: number,
    lightIntensity: number
  ): void {
    let slot = this.blastFlashPool.pop();
    if (!slot) {
      const oldest = this.blastFlashes.shift();
      if (!oldest) return;
      if (oldest.light) oldest.light.intensity = 0;
      slot = { mesh: oldest.mesh, mat: oldest.mat };
    }
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.92;
    slot.mesh.position.copy(pos).addScaledVector(_up, 0.15);
    slot.mesh.scale.setScalar(0.32);
    slot.mesh.visible = true;

    const light = this.acquireBlastLight(slot.mesh.position, colorHex, lightIntensity);
    this.blastFlashes.push({
      mesh: slot.mesh,
      mat: slot.mat,
      light,
      life,
      maxLife: life,
      maxScale,
      maxLightIntensity: lightIntensity,
    });
  }

  private detonateTactical(id: TacticalId, pos: THREE.Vector3, isLocal: boolean): void {
    const distToCam = pos.distanceTo(this.camera.position);

    if (id === 'frag') {
      ballisticAudio.playExplosion(distToCam);
      if (distToCam < 26) {
        this.explosionShake = Math.max(this.explosionShake, Math.min(1.0, (26 - distToCam) / 18));
      }

      this.spawnBlastFlash(pos, 0xff8a2b, 0.42, 5.2, 20);

      // Pooled shrapnel sparks (zero allocations)
      for (let i = 0; i < 18; i++) {
        const sparkPos = _vecC.copy(pos).addScaledVector(_up, 0.15);
        const speed = 7 + Math.random() * 14;
        const theta = Math.random() * Math.PI * 2;
        const elev = 0.18 + Math.random() * 1.1;
        const vel = new THREE.Vector3(
          Math.cos(theta) * Math.cos(elev) * speed,
          Math.sin(elev) * speed + 2.8,
          Math.sin(theta) * Math.cos(elev) * speed
        );
        this.spawnPooledSpark(sparkPos, vel, 0.36 + Math.random() * 0.28);
      }

      // Blast smoke wisps using pooled sprites
      for (let i = 0; i < 3; i++) {
        while (this.smokePuffs.length >= 18) {
          const oldest = this.smokePuffs.shift();
          if (!oldest) break;
          oldest.sprite.visible = false;
          oldest.mat.opacity = 0;
          this.smokeSpritePool.push({ sprite: oldest.sprite, mat: oldest.mat });
        }
        const slot = this.smokeSpritePool.pop();
        if (!slot) break;
        const angle = Math.random() * Math.PI * 2;
        slot.sprite.position.set(
          pos.x + Math.cos(angle) * (0.4 + Math.random() * 0.9),
          pos.y + 0.65 + Math.random() * 0.5,
          pos.z + Math.sin(angle) * (0.4 + Math.random() * 0.9)
        );
        const startScale = 0.95;
        const peakScale = 2.7 + Math.random() * 0.8;
        slot.sprite.scale.setScalar(startScale);
        slot.mat.color.setHex(0x4b5158);
        slot.mat.opacity = 0.52;
        slot.mat.rotation = Math.random() * Math.PI * 2;
        slot.sprite.visible = true;
        this.smokePuffs.push({
          sprite: slot.sprite,
          mat: slot.mat,
          vel: new THREE.Vector3(
            Math.cos(angle) * 0.5,
            0.7 + Math.random() * 0.35,
            Math.sin(angle) * 0.5
          ),
          age: 0,
          maxAge: 2.1,
          startScale,
          peakScale,
          rotSpeed: (Math.random() - 0.5) * 0.6,
        });
      }

      if (isLocal) {
        const radius = TACTICALS.frag.radius;
        const visibleShootables = this.activeShootables;

        // Solo practice: trigger hits on shooting targets within blast radius
        if (!this.roomSnapshot) {
          this.scene.updateMatrixWorld();
          const hitTargets = new Set<THREE.Object3D>();
          for (const obj of this.rangeStage.shootables) {
            _vecA.setFromMatrixPosition(obj.matrixWorld);
            if (_vecA.distanceTo(pos) <= radius) {
              hitTargets.add(obj);
            }
          }
          for (const obj of hitTargets) {
            const meta = this.rangeStage.registerHit(obj);
            if (meta) {
              this.targetsHit += 1;
              this.lastHitDistance = Math.round(distToCam * 10) / 10;
              this.lastHitZone = meta.kind;
              _vecA.setFromMatrixPosition(obj.matrixWorld);
              const tDist = _vecA.distanceTo(pos);
              const falloff = Math.pow(Math.max(0, 1 - tDist / radius), 1.15);
              const damage = Math.max(12, Math.round(TACTICALS.frag.maxDamage * falloff));
              this.pushDamagePopup(damage, false, false, _vecA);
            }
          }
        }

        // Multiplayer: blast damage with cover raycast check & friendly-fire skip
        for (const [targetId, avatar] of this.remoteAvatars.entries()) {
          if (!avatar.root.visible || this.isTeammate(targetId)) continue;
          _vecA.set(avatar.root.position.x, avatar.root.position.y + 1.0, avatar.root.position.z);
          const dist = pos.distanceTo(_vecA);
          if (dist > radius) continue;

          _rayOrigin.copy(pos).addScaledVector(_up, 0.25);
          _rayDir.copy(_vecA).sub(_rayOrigin);
          const rayDist = _rayDir.length();
          let blocked = false;
          if (rayDist > 0.2) {
            _rayDir.divideScalar(rayDist);
            this.raycaster.set(_rayOrigin, _rayDir);
            this.raycaster.far = rayDist - 0.3;
            const hits = this.raycaster.intersectObjects(visibleShootables, false);
            blocked = hits.length > 0;
          }
          if (blocked) continue;

          const falloff = Math.pow(Math.max(0, 1 - dist / radius), 1.15);
          const damage = Math.max(12, Math.round(TACTICALS.frag.maxDamage * falloff));
          this.mpClient?.sendTacticalHitClaim(targetId, 'frag', damage);
        }
      }
      return;
    }

    if (id === 'smoke') {
      ballisticAudio.playSmokePop(distToCam);
      const duration = TACTICALS.smoke.duration;
      while (this.smokeClouds.length >= 3) {
        this.smokeClouds.shift();
      }
      this.smokeClouds.push({
        pos: pos.clone().addScaledVector(_up, 1.55),
        life: duration,
        maxLife: duration,
        radius: TACTICALS.smoke.radius,
      });

      const puffCount = 7;
      for (let i = 0; i < puffCount; i++) {
        while (this.smokePuffs.length >= 18) {
          const oldest = this.smokePuffs.shift();
          if (!oldest) break;
          oldest.sprite.visible = false;
          oldest.mat.opacity = 0;
          this.smokeSpritePool.push({ sprite: oldest.sprite, mat: oldest.mat });
        }
        const slot = this.smokeSpritePool.pop();
        if (!slot) break;
        const angle = (i / puffCount) * Math.PI * 2 + Math.random() * 0.4;
        const spreadR = i === 0 ? 0 : 1.0 + Math.random() * 2.8;
        const hOff = 0.9 + Math.random() * 1.9;
        slot.sprite.position.set(
          pos.x + Math.cos(angle) * spreadR,
          pos.y + hOff,
          pos.z + Math.sin(angle) * spreadR
        );
        const startScale = 0.95;
        const peakScale = 3.4 + Math.random() * 1.1;
        slot.sprite.scale.setScalar(startScale);
        slot.mat.color.setHex(i % 2 === 0 ? 0xd2dae2 : 0xc0cad4);
        slot.mat.opacity = 0.25;
        slot.mat.rotation = Math.random() * Math.PI * 2;
        slot.sprite.visible = true;

        this.smokePuffs.push({
          sprite: slot.sprite,
          mat: slot.mat,
          vel: new THREE.Vector3(
            Math.cos(angle) * (0.28 + Math.random() * 0.24),
            0.12 + Math.random() * 0.14,
            Math.sin(angle) * (0.28 + Math.random() * 0.24)
          ),
          age: 0,
          maxAge: duration * (0.9 + Math.random() * 0.14),
          startScale,
          peakScale,
          rotSpeed: (Math.random() - 0.5) * 0.36,
        });
      }
      return;
    }

    // Flashbang ('flash')
    let flashIntensity = 0;
    if (this.viewMode === 'fps' && distToCam < TACTICALS.flash.radius) {
      const visibleShootables = this.activeShootables;

      _rayOrigin.copy(pos).addScaledVector(_up, 0.2);
      _rayDir.copy(this.camera.position).sub(_rayOrigin);
      const rayDist = _rayDir.length();
      let blocked = false;
      if (rayDist > 0.25) {
        _rayDir.divideScalar(rayDist);
        this.raycaster.set(_rayOrigin, _rayDir);
        this.raycaster.far = rayDist - 0.25;
        const hits = this.raycaster.intersectObjects(visibleShootables, false);
        blocked = hits.length > 0;
      }

      if (!blocked) {
        const camForward = _vecA.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
        const dirToFlash = _vecB.copy(pos).sub(this.camera.position).normalize();
        const dot = camForward.dot(dirToFlash);
        const facingMult = dot > 0.25 ? 1.0 : dot > -0.15 ? 0.6 : 0.32;
        const distMult = THREE.MathUtils.clamp(1 - distToCam / TACTICALS.flash.radius, 0, 1);
        flashIntensity = THREE.MathUtils.clamp(distMult * 1.45 * facingMult, 0, 1);
      } else if (distToCam < 5.0) {
        flashIntensity = 0.2;
      }
    }

    ballisticAudio.playFlashbang(distToCam, flashIntensity);
    if (flashIntensity > 0.04) {
      this.flashOverlayAlpha = Math.max(this.flashOverlayAlpha, flashIntensity);
      this.emitHud(true);
    }

    this.spawnBlastFlash(pos, 0xffffff, 0.26, 3.4, 26);
  }

  private clearTacticalEffects(): void {
    for (const p of this.thrownTacticals) {
      p.mesh.visible = false;
      this.projectileMeshPools[p.id].push(p.mesh);
    }
    this.thrownTacticals.length = 0;

    for (const b of this.blastFlashes) {
      b.mesh.visible = false;
      if (b.light) b.light.intensity = 0;
      this.blastFlashPool.push({ mesh: b.mesh, mat: b.mat });
    }
    this.blastFlashes.length = 0;

    for (const s of this.smokePuffs) {
      s.sprite.visible = false;
      s.mat.opacity = 0;
      this.smokeSpritePool.push({ sprite: s.sprite, mat: s.mat });
    }
    this.smokePuffs.length = 0;
    this.smokeClouds.length = 0;
    this.flashOverlayAlpha = 0;
    this.smokeBlindAlpha = 0;
    this.explosionShake = 0;
  }

  private updateTacticals(dt: number): void {
    const r = 0.07;
    const bounds = this.rangeStage.bounds;

    for (let i = this.thrownTacticals.length - 1; i >= 0; i--) {
      const t = this.thrownTacticals[i];
      t.fuse -= dt;
      if (t.fuse <= 0) {
        const detPos = t.mesh.position.clone();
        t.mesh.visible = false;
        this.projectileMeshPools[t.id].push(t.mesh);
        this.thrownTacticals.splice(i, 1);
        this.detonateTactical(t.id, detPos, t.isLocal);
        continue;
      }

      t.vel.y -= 21.5 * dt;
      const pos = t.mesh.position;
      t.mesh.rotation.x += t.angVel.x * dt;
      t.mesh.rotation.y += t.angVel.y * dt;
      t.mesh.rotation.z += t.angVel.z * dt;

      const stepDist = t.vel.length() * dt;
      const projSubSteps = Math.max(1, Math.min(10, Math.ceil(stepDist / 0.05)));
      const subDt = dt / projSubSteps;
      let bouncedNow = false;

      for (let s = 0; s < projSubSteps; s++) {
        pos.addScaledVector(t.vel, subDt);

        if (pos.x < bounds.minX + r) {
          pos.x = bounds.minX + r;
          t.vel.x = Math.abs(t.vel.x) * 0.45;
          bouncedNow = true;
        } else if (pos.x > bounds.maxX - r) {
          pos.x = bounds.maxX - r;
          t.vel.x = -Math.abs(t.vel.x) * 0.45;
          bouncedNow = true;
        }
        if (pos.z < bounds.minZ + r) {
          pos.z = bounds.minZ + r;
          t.vel.z = Math.abs(t.vel.z) * 0.45;
          bouncedNow = true;
        } else if (pos.z > bounds.maxZ - r) {
          pos.z = bounds.maxZ - r;
          t.vel.z = -Math.abs(t.vel.z) * 0.45;
          bouncedNow = true;
        }

        for (const box of this.rangeStage.colliders) {
          if (pos.y <= box.minY - r || pos.y >= box.maxY + r) continue;

          let nx = 0;
          let ny = 0;
          let nz = 0;
          let hit = false;

          if (box.radius !== undefined) {
            const cx = (box.minX + box.maxX) * 0.5;
            const cz = (box.minZ + box.maxZ) * 0.5;
            const dx = pos.x - cx;
            const dz = pos.z - cz;
            const distXZ = Math.hypot(dx, dz);
            const clampXZ = Math.min(distXZ, box.radius);
            const clx = distXZ > 1e-6 ? cx + (dx / distXZ) * clampXZ : cx;
            const clz = distXZ > 1e-6 ? cz + (dz / distXZ) * clampXZ : cz;
            const cly = THREE.MathUtils.clamp(pos.y, box.minY, box.maxY);

            const ex = pos.x - clx;
            const ey = pos.y - cly;
            const ez = pos.z - clz;
            const distSq = ex * ex + ey * ey + ez * ez;
            if (distSq < r * r) {
              hit = true;
              if (distSq > 1e-8) {
                const dist = Math.sqrt(distSq);
                nx = ex / dist;
                ny = ey / dist;
                nz = ez / dist;
                pos.set(clx + nx * r, cly + ny * r, clz + nz * r);
              } else {
                const penSide = box.radius + r - distXZ;
                const penTop = box.maxY + r - pos.y;
                const penBot = pos.y - (box.minY - r);
                const minPen = Math.min(penSide, penTop, penBot);
                if (minPen === penTop) {
                  ny = 1;
                  pos.y = box.maxY + r;
                } else if (minPen === penBot) {
                  ny = -1;
                  pos.y = box.minY - r;
                } else if (distXZ > 1e-6) {
                  nx = dx / distXZ;
                  nz = dz / distXZ;
                  pos.x = cx + nx * (box.radius + r);
                  pos.z = cz + nz * (box.radius + r);
                } else {
                  nx = 1;
                  pos.x = cx + box.radius + r;
                }
              }
            }
          } else if (box.yaw) {
            const cx = (box.minX + box.maxX) * 0.5;
            const cz = (box.minZ + box.maxZ) * 0.5;
            const hw = (box.maxX - box.minX) * 0.5;
            const hd = (box.maxZ - box.minZ) * 0.5;
            const cosY = Math.cos(box.yaw);
            const sinY = Math.sin(box.yaw);
            const dx = pos.x - cx;
            const dz = pos.z - cz;
            const lx = dx * cosY - dz * sinY;
            const lz = dx * sinY + dz * cosY;
            const clx = THREE.MathUtils.clamp(lx, -hw, hw);
            const cly = THREE.MathUtils.clamp(pos.y, box.minY, box.maxY);
            const clz = THREE.MathUtils.clamp(lz, -hd, hd);
            const ex = lx - clx;
            const ey = pos.y - cly;
            const ez = lz - clz;
            const distSq = ex * ex + ey * ey + ez * ez;
            if (distSq < r * r) {
              hit = true;
              let lnx = 0;
              let lny = 0;
              let lnz = 0;
              let plx = 0;
              let ply = 0;
              let plz = 0;
              if (distSq > 1e-8) {
                const dist = Math.sqrt(distSq);
                const push = r - dist;
                lnx = ex / dist;
                lny = ey / dist;
                lnz = ez / dist;
                plx = lnx * push;
                ply = lny * push;
                plz = lnz * push;
              } else {
                const pL = lx + hw;
                const pR = hw - lx;
                const pB = lz + hd;
                const pF = hd - lz;
                const pD = pos.y - box.minY;
                const pU = box.maxY - pos.y;
                const m = Math.min(pL, pR, pB, pF, pD, pU);
                if (m === pU) {
                  lny = 1;
                  ply = pU + r;
                } else if (m === pD) {
                  lny = -1;
                  ply = -(pD + r);
                } else if (m === pL) {
                  lnx = -1;
                  plx = -(pL + r);
                } else if (m === pR) {
                  lnx = 1;
                  plx = pR + r;
                } else if (m === pB) {
                  lnz = -1;
                  plz = -(pB + r);
                } else {
                  lnz = 1;
                  plz = pF + r;
                }
              }
              pos.x += plx * cosY + plz * sinY;
              pos.y += ply;
              pos.z += -plx * sinY + plz * cosY;
              nx = lnx * cosY + lnz * sinY;
              ny = lny;
              nz = -lnx * sinY + lnz * cosY;
            }
          } else {
            const clx = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
            const cly = THREE.MathUtils.clamp(pos.y, box.minY, box.maxY);
            const clz = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
            const ex = pos.x - clx;
            const ey = pos.y - cly;
            const ez = pos.z - clz;
            const distSq = ex * ex + ey * ey + ez * ez;
            if (distSq < r * r) {
              hit = true;
              if (distSq > 1e-8) {
                const dist = Math.sqrt(distSq);
                nx = ex / dist;
                ny = ey / dist;
                nz = ez / dist;
                pos.set(clx + nx * r, cly + ny * r, clz + nz * r);
              } else {
                const pL = pos.x - (box.minX - r);
                const pR = box.maxX + r - pos.x;
                const pD = pos.y - (box.minY - r);
                const pU = box.maxY + r - pos.y;
                const pB = pos.z - (box.minZ - r);
                const pF = box.maxZ + r - pos.z;
                const m = Math.min(pL, pR, pD, pU, pB, pF);
                if (m === pU) {
                  ny = 1;
                  pos.y = box.maxY + r;
                } else if (m === pD) {
                  ny = -1;
                  pos.y = box.minY - r;
                } else if (m === pL) {
                  nx = -1;
                  pos.x = box.minX - r;
                } else if (m === pR) {
                  nx = 1;
                  pos.x = box.maxX + r;
                } else if (m === pB) {
                  nz = -1;
                  pos.z = box.minZ - r;
                } else {
                  nz = 1;
                  pos.z = box.maxZ + r;
                }
              }
            }
          }

          if (hit) {
            const vn = t.vel.x * nx + t.vel.y * ny + t.vel.z * nz;
            if (vn < 0) {
              const restitution = ny > 0.5 ? 0.4 : 0.46;
              t.vel.x -= (1 + restitution) * vn * nx;
              t.vel.y -= (1 + restitution) * vn * ny;
              t.vel.z -= (1 + restitution) * vn * nz;
              if (ny > 0.5) {
                t.vel.x *= 0.78;
                t.vel.z *= 0.78;
              }
            }
            bouncedNow = true;
          }
        }

        const supportY = this.getSupportY(pos.x, pos.z, pos.y + 0.18, pos.y - r);
        if (pos.y - r <= supportY) {
          pos.y = supportY + r;
          if (t.vel.y < -0.5) {
            t.vel.y = Math.abs(t.vel.y) * 0.42;
            t.vel.x *= 0.74;
            t.vel.z *= 0.74;
            t.angVel.multiplyScalar(0.62);
            bouncedNow = true;
          } else {
            t.vel.y = 0;
            t.vel.x *= Math.max(0, 1 - subDt * 5.5);
            t.vel.z *= Math.max(0, 1 - subDt * 5.5);
            t.angVel.multiplyScalar(Math.max(0, 1 - subDt * 6));
          }
        }
      }

      if (bouncedNow && t.bounceCount < 5) {
        const speed = t.vel.length();
        if (speed > 1.2) {
          t.bounceCount += 1;
          ballisticAudio.playGrenadeBounce(pos.distanceTo(this.camera.position), speed);
        }
      }
    }

    for (let i = this.blastFlashes.length - 1; i >= 0; i--) {
      const b = this.blastFlashes[i];
      b.life -= dt;
      if (b.life <= 0) {
        b.mesh.visible = false;
        if (b.light) b.light.intensity = 0;
        this.blastFlashPool.push({ mesh: b.mesh, mat: b.mat });
        this.blastFlashes.splice(i, 1);
        continue;
      }
      const prog = 1 - b.life / b.maxLife;
      b.mesh.scale.setScalar(THREE.MathUtils.lerp(0.32, b.maxScale, prog));
      b.mat.opacity = Math.max(0, (1 - prog) * 0.92);
      if (b.light) {
        b.light.intensity = (1 - prog) * b.maxLightIntensity;
      }
    }

    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const s = this.smokePuffs[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.sprite.visible = false;
        s.mat.opacity = 0;
        this.smokeSpritePool.push({ sprite: s.sprite, mat: s.mat });
        this.smokePuffs.splice(i, 1);
        continue;
      }
      const expandT = Math.min(1, s.age / 1.35);
      const easeOut = 1 - Math.pow(1 - expandT, 3);
      s.sprite.position.addScaledVector(s.vel, dt * (1 - expandT * 0.72));
      s.mat.rotation += dt * s.rotSpeed;
      s.sprite.scale.setScalar(THREE.MathUtils.lerp(s.startScale, s.peakScale, easeOut));

      const remaining = s.maxAge - s.age;
      if (remaining < 2.2) {
        s.mat.opacity = Math.max(0, (remaining / 2.2) * 0.84);
      } else {
        s.mat.opacity = Math.min(0.84, 0.25 + expandT * 0.62);
      }
    }

    let maxSmokeCover = 0;
    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      const c = this.smokeClouds[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.smokeClouds.splice(i, 1);
        continue;
      }
      const dist = this.camera.position.distanceTo(c.pos);
      if (dist < c.radius * 0.82) {
        const lifeFade = Math.min(1, c.life / 2.2);
        const proximity = 1 - dist / (c.radius * 0.82);
        maxSmokeCover = Math.max(maxSmokeCover, proximity * 0.92 * lifeFade);
      }
    }
    this.smokeBlindAlpha = THREE.MathUtils.damp(this.smokeBlindAlpha, maxSmokeCover, 6, dt);
    if (maxSmokeCover === 0 && this.smokeBlindAlpha < 0.005) {
      this.smokeBlindAlpha = 0;
    }

    if (this.flashOverlayAlpha > 0) {
      this.flashOverlayAlpha = Math.max(0, this.flashOverlayAlpha - dt * 0.34);
      if (this.flashOverlayAlpha < 0.005) {
        this.flashOverlayAlpha = 0;
      }
    }
    if (this.explosionShake > 0) {
      this.explosionShake = Math.max(0, this.explosionShake - dt * 2.4);
    }
  }

  private updateVFX(dt: number): void {
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlashGroup.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shells.splice(i, 1);
        continue;
      }
      s.vel.y -= 9.8 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += s.angVel.x * dt;
      s.mesh.rotation.y += s.angVel.y * dt;
      s.mesh.rotation.z += s.angVel.z * dt;

      if (s.mesh.position.y <= 0.012) {
        s.mesh.position.y = 0.012;
        if (!s.bounced) {
          s.bounced = true;
          ballisticAudio.playShellTink();
        }
        s.vel.y = Math.abs(s.vel.y) * 0.35;
        s.vel.x *= 0.65;
        s.vel.z *= 0.65;
        s.angVel.multiplyScalar(0.5);
      }
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        this.sparkPool.push(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(Math.max(0.1, p.life * 3.5));
    }

    this.updateTacticals(dt);
  }

  private emitHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < 50) return;
    this.lastHudEmit = now;

    const spec = WEAPONS[this.currentWeaponId];
    const state = this.weaponStates.get(this.currentWeaponId)!;
    const opticSpec = OPTICS[state.loadout.optic];
    const gripSpec = GRIPS[state.loadout.grip];
    const muzzleSpec = MUZZLES[state.loadout.muzzle];
    const reloadDuration = spec.reloadTime * MAGAZINES[state.loadout.mag].reloadTimeMult;
    const reloadProgress =
      this.reloadTimer > 0 ? 1 - this.reloadTimer / reloadDuration : 0;

    const crouchSpreadMult =
      this.isCrouching && this.onGround && this.slideTimer <= 0 ? 0.72 : 1.0;
    const adsSpread =
      spec.adsSpread *
      opticSpec.spreadMult *
      gripSpec.spreadMult *
      muzzleSpec.spreadMult *
      crouchSpreadMult;
    const hipSpread =
      spec.hipSpread * gripSpec.spreadMult * muzzleSpec.spreadMult * crouchSpreadMult;

    const respawnRemaining =
      !this.localAlive && this.respawnAtMs > 0
        ? Math.max(0, (this.respawnAtMs - Date.now()) / 1000)
        : 0;

    if (this.hitmarker && Date.now() - this.hitmarker.time > 220) {
      this.hitmarker = null;
    }

    const nowMs = Date.now();
    if (this.damagePopups.length > 0) {
      this.damagePopups = this.damagePopups.filter((d) => nowMs - d.createdAt <= 820);
    }

    const spectateTarget =
      !this.localAlive && this.roomSnapshot?.gameMode === 'team'
        ? this.resolveSpectateTarget()
        : null;

    this.onHudUpdate({
      weaponId: this.currentWeaponId,
      equippedWeapons: [...this.equippedWeapons] as [WeaponId, WeaponId],
      equippedAmmo: [
        this.weaponStates.get(this.equippedWeapons[0])?.ammo ?? 0,
        this.weaponStates.get(this.equippedWeapons[1])?.ammo ?? 0,
      ],
      equippedTactical: this.equippedTactical,
      activeSlotIsTactical: this.activeSlotIsTactical,
      tacticalAmmo: this.tacticalAmmo,
      tacticalMax: this.tacticalMax,
      flashAlpha: this.flashOverlayAlpha,
      smokeBlindAlpha: this.smokeBlindAlpha,
      damageFlashAlpha: this.damageFlashAlpha,
      damageNumbers: this.damagePopups.map((d) => ({ ...d })),
      stageId: this.stageId,
      timeOfDay: this.timeOfDay,
      ammo: state.ammo,
      reserve: this.getWeaponReserveCount(this.currentWeaponId),
      magSize: getEffectiveMagSize(spec, state.loadout.mag),
      fireMode: state.fireMode,
      loadout: { ...state.loadout },
      isReloading: this.reloadTimer > 0,
      reloadProgress,
      isCyclingBolt: this.boltCycleTimer > 0,
      isAiming: this.isAiming,
      adsBlend: this.adsBlend,
      isCrouching: this.isCrouching,
      isInspecting: this.isInspecting,
      isPointerLocked: this.pointerLocked || this.freeAimActive,
      viewMode: this.viewMode,
      spreadAngle: (this.isAiming ? adsSpread : hipSpread) + this.spreadBoost,
      lastHitDistance: this.lastHitDistance,
      lastHitZone: this.lastHitZone,
      shotsFired: this.shotsFired,
      targetsHit: this.targetsHit,
      hp: this.localHp,
      shield: this.localShield,
      maxShield: this.localMaxShield,
      medkits: this.localMedkits,
      medkitHealRemaining: this.localMedkitHealRemaining,
      medkitHealTimeRemaining: this.localMedkitHealTimeLeft,
      invulnerableRemaining: this.localAlive
        ? Math.max(0, (this.localInvulnUntilMs - Date.now()) / 1000)
        : 0,
      alive: this.localAlive,
      respawnRemaining,
      killedBy: this.killedBy,
      spectatingPlayerId: spectateTarget?.id ?? null,
      spectatingPlayerName: spectateTarget?.name ?? null,
      hitmarker: this.hitmarker ? { ...this.hitmarker } : null,
      room: this.roomSnapshot,
      flashlightOn: this.flashlightOn,
      scopeVisionMode: this.scopeVisionMode,
      activePings: this.getProjectedPings(),
    });
  }

  private pushDamagePopup(
    damage: number,
    headshot: boolean,
    kill: boolean,
    worldPos: THREE.Vector3 | null,
    hitShield = false,
    shieldBroken = false
  ): void {
    let xPct = 50;
    let yPct = 44;
    if (worldPos) {
      this.camera.updateMatrixWorld();
      _vecC.copy(worldPos).project(this.camera);
      if (_vecC.z <= 1) {
        xPct = THREE.MathUtils.clamp((_vecC.x * 0.5 + 0.5) * 100, 12, 88);
        yPct = THREE.MathUtils.clamp((-_vecC.y * 0.5 + 0.5) * 100 - 2.2, 14, 82);
      }
    }
    this.damagePopups.push({
      id: ++this.nextDamagePopupId,
      damage: Math.round(damage),
      headshot,
      kill,
      hitShield,
      shieldBroken,
      xPct,
      yPct,
      jitterX: (Math.random() - 0.5) * 28,
      createdAt: Date.now(),
    });
    if (this.damagePopups.length > 8) {
      this.damagePopups.shift();
    }
  }

  public getMinimapFrameData(): MinimapFrameData {
    const stage = this.rangeStage;
    const isFps = this.viewMode === 'fps';
    const snapshot = this.roomSnapshot;
    const spectateTarget =
      isFps && !this.localAlive && snapshot?.gameMode === 'team'
        ? this.resolveSpectateTarget()
        : null;
    const spectateAvatar = spectateTarget ? this.remoteAvatars.get(spectateTarget.id) : undefined;

    _camEuler.setFromQuaternion(
      isFps ? this.camera.quaternion : this.savedFpsCamQuat,
      'YXZ'
    );
    const playerX = spectateTarget
      ? spectateAvatar
        ? spectateAvatar.root.position.x
        : spectateTarget.x
      : isFps
        ? this.camera.position.x
        : this.savedFpsCamPos.x;
    const playerZ = spectateTarget
      ? spectateAvatar
        ? spectateAvatar.root.position.z
        : spectateTarget.z
      : isFps
        ? this.camera.position.z
        : this.savedFpsCamPos.z;
    const playerYaw = spectateTarget
      ? spectateAvatar
        ? spectateAvatar.root.rotation.y
        : spectateTarget.yaw
      : _camEuler.y;

    const remotePlayers: MinimapFrameData['remotePlayers'] = [];
    const rebootCards: NonNullable<MinimapFrameData['rebootCards']> = [];
    if (snapshot) {
      const localPlayer = snapshot.players.find((pl) => pl.id === snapshot.localPlayerId);
      const localTeam = localPlayer?.team ?? null;
      for (const p of snapshot.players) {
        if (p.id === snapshot.localPlayerId || p.id === spectateTarget?.id) continue;
        const relation = this.getTeamRelation(p, localTeam);
        if (relation !== 'ally') continue;
        const avatar = this.remoteAvatars.get(p.id);
        const rx = avatar ? avatar.root.position.x : p.x;
        const rz = avatar ? avatar.root.position.z : p.z;
        remotePlayers.push({
          id: p.id,
          x: rx,
          z: rz,
          color: p.color,
          team: p.team,
          relation,
          alive: p.alive,
          inArmory: p.inArmory,
        });
      }
      if (snapshot.gameMode === 'team' && snapshot.rebootCards) {
        for (const c of snapshot.rebootCards) {
          if (!localTeam || c.team !== localTeam) continue;
          rebootCards.push({
            id: c.id,
            ownerId: c.ownerId,
            ownerName: c.ownerName,
            team: c.team,
            x: c.x,
            z: c.z,
            expiresAt: c.expiresAt,
          });
        }
      }
    }

    const soloTargets: MinimapFrameData['soloTargets'] = [];
    if (!snapshot) {
      for (const [obj, meta] of stage.targetMeta.entries()) {
        if (!obj.visible) continue;
        const me = obj.matrixWorld.elements;
        soloTargets.push({
          x: me[12],
          z: me[14],
          kind: meta.kind,
        });
      }
    }

    return {
      stageId: this.stageId,
      bounds: stage.bounds,
      colliders: stage.colliders,
      surfaces: stage.surfaces,
      playerX,
      playerZ,
      playerYaw,
      remotePlayers,
      soloTargets,
      rebootCards,
      pings: this.pings.filter((p) => p.expiresAt > Date.now()),
    };
  }

  private updateAimAssist(dt: number): void {
    if (this.recentLookTimer > 0) {
      this.recentLookTimer = Math.max(0, this.recentLookTimer - dt);
    }
    if (this.aimAssistLosTimer > 0) {
      this.aimAssistLosTimer = Math.max(0, this.aimAssistLosTimer - dt);
    }

    const canAssist =
      this.viewMode === 'fps' &&
      this.isCombatAllowed() &&
      !this.activeSlotIsTactical &&
      this.reloadTimer <= 0 &&
      !this.isInspecting &&
      this.smokeBlindAlpha < 0.45 &&
      (this.pointerLocked || this.freeAimActive);

    if (!canAssist) {
      this.aimAssistFriction = THREE.MathUtils.damp(this.aimAssistFriction, 1.0, 14, dt);
      this.aimAssistLosValid = false;
      this.aimAssistLosTargetKey = '';
      return;
    }

    _aimForward.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();

    const maxCone = this.isAiming
      ? this.preferTouchMode
        ? 0.08
        : 0.056
      : this.preferTouchMode
        ? 0.072
        : 0.044;
    const minRange = 1.2;
    const maxRange = 72;

    let bestAngle = maxCone;
    let bestDist = 0;
    let bestKey = '';

    if (this.roomSnapshot) {
      for (const [pid, avatar] of this.remoteAvatars.entries()) {
        if (!avatar.root.visible || this.isTeammate(pid)) continue;
        const playerState = this.roomSnapshot.players.find((pl) => pl.id === pid);
        if (playerState && !playerState.alive) continue;

        const baseX = avatar.root.position.x;
        const baseY = avatar.root.position.y;
        const baseZ = avatar.root.position.z;
        const chestY = playerState?.sliding ? 0.62 : playerState?.crouching ? 0.78 : 1.12;
        const headY = playerState?.sliding ? 1.08 : playerState?.crouching ? 1.25 : 1.6;

        for (let pass = 0; pass < 2; pass++) {
          const yOff = pass === 0 ? chestY : headY;
          _aimCandidatePos.set(baseX, baseY + yOff, baseZ);
          _aimToTarget.copy(_aimCandidatePos).sub(this.camera.position);
          const dist = _aimToTarget.length();
          if (dist < minRange || dist > maxRange) continue;
          _aimToTarget.divideScalar(dist);
          const angle = Math.acos(THREE.MathUtils.clamp(_aimForward.dot(_aimToTarget), -1, 1));
          if (angle < bestAngle) {
            bestAngle = angle;
            bestDist = dist;
            bestKey = `${pid}:${pass}`;
            _aimBestPos.copy(_aimCandidatePos);
          }
        }
      }
    } else {
      for (const [obj, meta] of this.rangeStage.targetMeta.entries()) {
        if (!obj.visible) continue;
        if (meta.kind === 'plate' && meta.hitTilt > 0.45) continue;
        obj.getWorldPosition(_aimCandidatePos);
        _aimToTarget.copy(_aimCandidatePos).sub(this.camera.position);
        const dist = _aimToTarget.length();
        if (dist < minRange || dist > maxRange) continue;
        _aimToTarget.divideScalar(dist);
        const angle = Math.acos(THREE.MathUtils.clamp(_aimForward.dot(_aimToTarget), -1, 1));
        if (angle < bestAngle) {
          bestAngle = angle;
          bestDist = dist;
          bestKey = `target:${obj.id}`;
          _aimBestPos.copy(_aimCandidatePos);
        }
      }
    }

    if (!bestKey) {
      this.aimAssistFriction = THREE.MathUtils.damp(this.aimAssistFriction, 1.0, 14, dt);
      this.aimAssistLosValid = false;
      this.aimAssistLosTargetKey = '';
      return;
    }

    if (bestKey !== this.aimAssistLosTargetKey || this.aimAssistLosTimer <= 0) {
      this.aimAssistLosTargetKey = bestKey;
      this.aimAssistLosTimer = 0.045;
      _rayOrigin.copy(this.camera.position);
      _rayDir.copy(_aimBestPos).sub(_rayOrigin).normalize();
      this.raycaster.set(_rayOrigin, _rayDir);
      this.raycaster.far = Math.max(0.2, bestDist - 0.35);
      const hits = this.raycaster.intersectObjects(this.activeShootables, false);
      this.aimAssistLosValid =
        hits.length === 0 || (!this.roomSnapshot && this.rangeStage.targetMeta.has(hits[0].object));
    }

    if (!this.aimAssistLosValid) {
      this.aimAssistFriction = THREE.MathUtils.damp(this.aimAssistFriction, 1.0, 14, dt);
      return;
    }

    const frictionAngle = this.isAiming ? 0.042 : 0.036;
    const frictionRatio = THREE.MathUtils.clamp(1 - bestAngle / frictionAngle, 0, 1);
    const targetFriction = 1 - frictionRatio * (this.isAiming ? 0.28 : 0.2);
    this.aimAssistFriction = THREE.MathUtils.damp(this.aimAssistFriction, targetFriction, 16, dt);

    const isActivelyEngaging = this.isAiming || this.isFiringHeld || this.recentLookTimer > 0;
    if (!isActivelyEngaging || bestAngle <= 0.0022) return;

    const dx = _aimBestPos.x - this.camera.position.x;
    const dy = _aimBestPos.y - this.camera.position.y;
    const dz = _aimBestPos.z - this.camera.position.z;
    const desiredYaw = Math.atan2(-dx, -dz);
    const desiredPitch = Math.asin(THREE.MathUtils.clamp(dy / bestDist, -0.999, 0.999));

    _camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
    let yawDiff = desiredYaw - _camEuler.y;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    const pitchDiff = desiredPitch - _camEuler.x;

    const coneWeight = THREE.MathUtils.clamp(1 - bestAngle / maxCone, 0, 1);
    const strength =
      (this.isAiming ? 3.1 : 1.45) * (this.preferTouchMode ? 1.28 : 1.0) * coneWeight;
    const alpha = 1 - Math.exp(-strength * dt);
    const maxStep = (this.isAiming ? 0.9 : 0.55) * dt;

    _camEuler.y += THREE.MathUtils.clamp(yawDiff * alpha, -maxStep, maxStep);
    _camEuler.x = THREE.MathUtils.clamp(
      _camEuler.x + THREE.MathUtils.clamp(pitchDiff * alpha, -maxStep, maxStep),
      -Math.PI / 2.1,
      Math.PI / 2.1
    );
    _camEuler.z = this.cameraRoll;
    this.camera.quaternion.setFromEuler(_camEuler);
  }

  private updateSpectatorCamera(dt: number): void {
    if (Math.abs(this.camera.fov - 70) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 70, 12, dt);
      this.camera.updateProjectionMatrix();
    }

    const target = this.resolveSpectateTarget();
    if (!target) {
      return;
    }

    const avatar = this.remoteAvatars.get(target.id);
    const tx = avatar ? avatar.root.position.x : target.x;
    const ty = avatar ? avatar.root.position.y : target.y;
    const tz = avatar ? avatar.root.position.z : target.z;
    const tYaw = avatar ? avatar.root.rotation.y : target.yaw;
    const lookH = target.sliding ? 0.88 : target.crouching ? 1.12 : 1.48;
    _aimCandidatePos.set(tx, ty + lookH, tz);

    const orbitYaw = tYaw + this.spectatorOrbitYaw;
    const orbitPitch = THREE.MathUtils.clamp(this.spectatorOrbitPitch, -0.2, 1.05);
    const cosP = Math.cos(orbitPitch);
    const dirX = Math.sin(orbitYaw) * cosP;
    const dirY = Math.sin(orbitPitch);
    const dirZ = Math.cos(orbitYaw) * cosP;

    _rayOrigin.copy(_aimCandidatePos);
    _rayDir.set(dirX, dirY, dirZ).normalize();
    this.raycaster.set(_rayOrigin, _rayDir);
    this.raycaster.far = 3.55;
    const hits = this.raycaster.intersectObjects(this.activeShootables, false);
    const safeDist = hits.length > 0 ? Math.max(0.75, hits[0].distance - 0.25) : 3.4;

    const bounds = this.rangeStage.bounds;
    const desiredX = THREE.MathUtils.clamp(
      _aimCandidatePos.x + _rayDir.x * safeDist,
      bounds.minX + 0.3,
      bounds.maxX - 0.3
    );
    const desiredY = Math.max(ty + 0.45, _aimCandidatePos.y + _rayDir.y * safeDist);
    const desiredZ = THREE.MathUtils.clamp(
      _aimCandidatePos.z + _rayDir.z * safeDist,
      bounds.minZ + 0.3,
      bounds.maxZ - 0.3
    );

    const alpha = 1 - Math.exp(-14 * dt);
    this.camera.position.lerp(_vecB.set(desiredX, desiredY, desiredZ), alpha);
    this.camera.lookAt(_aimCandidatePos);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const isWalking = this.updateMovement(dt);
    this.updateAimAssist(dt);
    if (this.viewMode === 'fps' && !this.localAlive && this.roomSnapshot?.gameMode === 'team') {
      this.weaponPivot.visible = false;
      this.updateSpectatorCamera(dt);
    } else {
      this.updateWeapon(dt, isWalking);
    }
    if (this.viewMode === 'fps') {
      this.rangeStage.update(dt);
      for (const avatar of this.remoteAvatars.values()) {
        avatar.update(dt);
      }
      for (const item of this.medkitDropMeshes.values()) {
        item.phase += dt * 2.6;
        item.group.rotation.y += dt * 1.4;
        item.group.position.y = item.baseY + Math.sin(item.phase) * 0.08;
      }
      for (const item of this.rebootCardMeshes.values()) {
        item.phase += dt * 3.1;
        item.card.rotation.y += dt * 2.1;
        item.card.position.y = 0.64 + Math.sin(item.phase) * 0.11;
        const pulse = 1 + Math.sin(item.phase * 1.6) * 0.14;
        item.ring.scale.set(pulse, pulse, 1);
      }
    }
    this.updateVFX(dt);

    if (this.localAlive && this.localMedkitHealRemaining > 0 && this.localMedkitHealTimeLeft > 0) {
      const stepSec = Math.min(dt, this.localMedkitHealTimeLeft);
      const tickHeal = (this.localMedkitHealRemaining * stepSec) / this.localMedkitHealTimeLeft;
      this.localMedkitHealRemaining = Math.max(0, this.localMedkitHealRemaining - tickHeal);
      this.localMedkitHealTimeLeft = Math.max(0, this.localMedkitHealTimeLeft - stepSec);
      if (!this.mpClient) {
        let remaining = tickHeal;
        if (this.localHp < 100) {
          const hpAdd = Math.min(100 - this.localHp, remaining);
          this.localHp += hpAdd;
          remaining -= hpAdd;
        }
        if (remaining > 0 && this.localShield < this.localMaxShield) {
          this.localShield = Math.min(this.localMaxShield, this.localShield + remaining);
        }
      }
      if (this.localMedkitHealTimeLeft <= 0 || this.localMedkitHealRemaining <= 0.01) {
        this.localMedkitHealRemaining = 0;
        this.localMedkitHealTimeLeft = 0;
      }
    }
    if (this.localInvulnUntilMs > 0 && Date.now() >= this.localInvulnUntilMs) {
      this.localInvulnUntilMs = 0;
      this.emitHud(true);
    }

    if (this.pings.length > 0) {
      const nowMs = Date.now();
      this.pings = this.pings.filter((p) => p.expiresAt > nowMs);
    }

    if (this.viewMode === 'fps') {
      // Bias directional shadow frustum ahead of look direction & snap on 0.5m grid
      if (!this.isSoftwareGl) {
        _rayDir.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
        const targetX = this.camera.position.x + _rayDir.x * 12;
        const targetZ = this.camera.position.z + _rayDir.z * 12;
        const sx = Math.round(targetX * 2) * 0.5;
        const sz = Math.round(targetZ * 2) * 0.5;
        this.sunLight.target.position.set(sx, 0, sz);
        this.sunLight.position.set(
          sx + this.sunLightOffset.x,
          this.sunLightOffset.y,
          sz + this.sunLightOffset.z
        );
      }

      // Tactical flashlight SpotLight & volumetric beam cone
      const lightActive = this.flashlightOn && this.localAlive && !this.activeSlotIsTactical;
      const isNight = this.timeOfDay === 'night';
      this.tacticalSpotLight.intensity = lightActive ? (isNight ? 52 : 8.5) : 0;
      this.tacticalBeamCone.visible = lightActive && this.adsBlend < 0.65;
      if (this.tacticalBeamCone.visible) {
        this.tacticalBeamUniforms.uOpacity.value = isNight ? 0.28 : 0.055;
      }

      // Night vision / thermal scope rendering
      this.applyScopeVisionFrame();
    } else if (!this.mapPreviewActive) {
      this.tacticalSpotLight.intensity = 0;
      this.tacticalBeamCone.visible = false;
    }

    if (this.mpClient) {
      const now = performance.now();
      const st = this.weaponStates.get(this.currentWeaponId)!;
      const suppressed = MUZZLES[st.loadout.muzzle].suppressed;
      const sliding = this.slideTimer > 0;
      const inArmory = this.viewMode === 'armory';
      const poseSig = `${this.currentWeaponId}|${suppressed ? 1 : 0}|${sliding ? 1 : 0}|${this.isCrouching ? 1 : 0}|${inArmory ? 1 : 0}|${this.localAlive ? 1 : 0}|${this.flashlightOn ? 1 : 0}`;
      if (poseSig !== this.lastPoseSig || (this.localAlive && now - this.lastPoseEmit >= 30)) {
        this.lastPoseEmit = now;
        this.lastPoseSig = poseSig;
        _camEuler.setFromQuaternion(
          this.viewMode === 'fps' ? this.camera.quaternion : this.savedFpsCamQuat,
          'YXZ'
        );
        const posX =
          this.viewMode === 'fps' ? this.camera.position.x : this.savedFpsCamPos.x;
        const posY =
          this.viewMode === 'fps' ? this.playerGroundY : Math.max(0, this.savedFpsCamPos.y - EYE_HEIGHT);
        const posZ =
          this.viewMode === 'fps' ? this.camera.position.z : this.savedFpsCamPos.z;
        this.mpClient.sendPose({
          x: posX,
          y: posY,
          z: posZ,
          yaw: _camEuler.y,
          pitch: _camEuler.x,
          weaponId: this.currentWeaponId,
          suppressed,
          sliding,
          crouching: this.isCrouching,
          inArmory,
          flashlight: this.flashlightOn,
        });
      }
    }

    if (this.damageFlashAlpha > 0) {
      this.damageFlashAlpha = Math.max(0, this.damageFlashAlpha - dt * 1.85);
      if (this.damageFlashAlpha < 0.004) {
        this.damageFlashAlpha = 0;
      }
    }

    if (
      this.reloadTimer > 0 ||
      this.boltCycleTimer > 0 ||
      this.spreadBoost > 0.001 ||
      (this.adsBlend > 0.01 && this.adsBlend < 0.99) ||
      !this.localAlive ||
      this.localMedkitHealTimeLeft > 0 ||
      this.localInvulnUntilMs > Date.now() ||
      this.hitmarker !== null ||
      this.damageFlashAlpha > 0.004 ||
      this.damagePopups.length > 0 ||
      this.pings.length > 0 ||
      this.flashOverlayAlpha > 0.002 ||
      this.smokeBlindAlpha > 0.002
    ) {
      this.emitHud(false);
    }

    if (this.skyDome.visible) {
      this.skyDome.position.copy(this.camera.position);
      this.skyUniforms.uTime.value = this.clock.elapsedTime;
    }
    this.renderer.render(this.scene, this.camera);
    this.frameId = requestAnimationFrame(this.tick);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.unbindEvents();
    this.controls.dispose();
    this.thumbRenderer?.dispose();
    this.clearRemoteAvatars();
    this.clearMedkitDrops();
    this.clearRebootCards();
    this.clearTacticalEffects();
    this.tacticalKit.dispose();
    for (const st of Object.values(this.stages)) {
      st.dispose();
    }
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.tacticalBeamCone.geometry.dispose();
    (this.tacticalBeamCone.material as THREE.Material).dispose();
    this.clearSoloTargetThermal();
    this.gunMats.dispose();
    this.shellGeo.dispose();
    this.shellMat.dispose();
    this.shotgunShellMat.dispose();
    this.decalGeo.dispose();
    this.decalMat.dispose();
    this.tracerGeo.dispose();
    this.tracerMat.dispose();
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
    this.blastSphereGeo.dispose();
    this.smokeSpriteTex.dispose();
    for (const b of this.blastFlashPool) b.mat.dispose();
    for (const s of this.smokeSpritePool) s.mat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
