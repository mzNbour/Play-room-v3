import type * as THREE from 'three';

export type WeaponId =
  | 'm4'
  | 'ak74'
  | 'm11a1'
  | 'kar98k'
  | 'glock17'
  | 'm870'
  | 'stg44'
  | 'uzi'
  | 'tommy'
  | 'm9'
  | 'p90'
  | 'svd'
  | 'm700'
  | 'psg1'
  | 'mossberg500'
  | 'ithaca37'
  | 'benelli_m4';

export type FireMode = 'auto' | 'semi' | 'bolt' | 'pump';

export type SkinId = 'standard' | 'tactical_od' | 'desert_fde' | 'frostbite' | 'carbon' | 'voltage';
export type OpticId = 'none' | 'scope1x' | 'reddot' | 'acog' | 'sniper';
export type StockId = 'standard' | 'lightweight' | 'heavy';
export type GripId = 'none' | 'vertical' | 'angled';
export type MagId = 'standard' | 'extended' | 'drum';
export type MuzzleId = 'standard' | 'compensator' | 'suppressor';
export type TacticalId = 'frag' | 'smoke' | 'flash';

export type AttachmentSlot = 'skin' | 'optic' | 'stock' | 'grip' | 'mag' | 'muzzle';

export interface TacticalSpec {
  id: TacticalId;
  name: string;
  shortName: string;
  englishName: string;
  fuseTime: number;
  maxCount: number;
  radius: number;
  maxDamage: number;
  duration: number;
  description: string;
}

export interface WeaponLoadout {
  skin: SkinId;
  optic: OpticId;
  stock: StockId;
  grip: GripId;
  mag: MagId;
  muzzle: MuzzleId;
}

export interface SkinSpec {
  id: SkinId;
  name: string;
  englishName: string;
  swatchCss: string;
  description: string;
}

export interface OpticSpec {
  id: OpticId;
  name: string;
  zoomLabel: string;
  adsFov: number;
  spreadMult: number;
  sightOffsetY: number;
  adsZOffset: number;
  description: string;
}

export interface StockSpec {
  id: StockId;
  name: string;
  recoilMult: number;
  adsSpeedMult: number;
  moveSpeedMult: number;
  description: string;
}

export interface GripSpec {
  id: GripId;
  name: string;
  recoilMult: number;
  spreadMult: number;
  adsSpeedMult: number;
  description: string;
}

export interface MagOptionSpec {
  id: MagId;
  name: string;
  reloadTimeMult: number;
  description: string;
}

export interface MuzzleSpec {
  id: MuzzleId;
  name: string;
  recoilMult: number;
  spreadMult: number;
  suppressed: boolean;
  flashScale: number;
  lengthOffsetZ: number;
  description: string;
}

export interface WeaponSpec {
  id: WeaponId;
  slot: number;
  name: string;
  japaneseName: string;
  category: string;
  caliber: string;
  country: string;
  rpm: number;
  magSize: number;
  extendedMagSize: number;
  drumMagSize: number;
  reserveMax: number;
  reloadTime: number;
  boltCycleTime: number;
  defaultFireMode: FireMode;
  availableFireModes: FireMode[];
  muzzleVelocity: number;
  hipPos: [number, number, number];
  adsPos: [number, number, number];
  adsFov: number;
  opticRailY: number;
  opticRailZ: number;
  recoilKickZ: number;
  recoilPitch: number;
  recoilYaw: number;
  cameraRecoilPitch: number;
  cameraRecoilYaw: number;
  hipSpread: number;
  adsSpread: number;
  pellets?: number;
  pumpAction?: boolean;
  shellType: '556' | '545' | '380' | '792' | '9mm' | '12ga' | '792k' | '45acp' | '57';
  description: string;
}

export interface ArticulatedWeapon {
  root: THREE.Group;
  bolt: THREE.Object3D;
  boltRestPos: THREE.Vector3;
  boltTravelZ: number;
  boltHandle?: THREE.Object3D;
  trigger: THREE.Object3D;
  magazine: THREE.Object3D;
  magRestPos: THREE.Vector3;
  magDropOffset: THREE.Vector3;
  magMeshes?: {
    standard: THREE.Object3D;
    extended: THREE.Object3D;
    drum: THREE.Object3D;
  };
  opticMount: THREE.Group;
  opticRestPos: THREE.Vector3;
  opticRailBridge?: THREE.Object3D;
  carryHandle?: THREE.Object3D;
  gripMount: THREE.Group;
  gripRestPos: THREE.Vector3;
  stockMount: THREE.Group;
  stockRestPos: THREE.Vector3;
  stockStandardMesh?: THREE.Object3D;
  muzzleMount: THREE.Group;
  muzzleRestPos: THREE.Vector3;
  muzzleStandardMesh?: THREE.Object3D;
  dustCover?: THREE.Object3D;
  chargingHandle?: THREE.Object3D;
  pumpForend?: THREE.Object3D;
  pumpRestZ?: number;
  muzzlePoint: THREE.Object3D;
  ejectionPoint: THREE.Object3D;
  chamberRound?: THREE.Object3D;
  lockSlideOnEmpty?: boolean;
}

export type StageId =
  | 'factory'
  | 'urban'
  | 'ruined_city'
  | 'shinjuku_ruins'
  | 'mountain'
  | 'desert';

export type TimeOfDay = 'normal' | 'morning' | 'night';

export type PingKind = 'alert' | 'enemy';
export type ScopeVisionMode = 'normal' | 'nv' | 'thermal';

export interface TacticalPing {
  id: string;
  senderId: string;
  senderName: string;
  team: TeamId | null;
  kind: PingKind;
  x: number;
  y: number;
  z: number;
  createdAt: number;
  expiresAt: number;
}

export interface ProjectedPing {
  id: string;
  senderName: string;
  kind: PingKind;
  distance: number;
  screenX: number;
  screenY: number;
  onScreen: boolean;
  arrowAngleDeg: number;
  remainingFrac: number;
}

export type GameMode = 'ffa' | 'team';
export type TeamId = 'red' | 'blue';

export interface PublicRoomListing {
  roomCode: string;
  roomName: string;
  hostName: string;
  stageId: StageId;
  timeOfDay?: TimeOfDay;
  gameMode: GameMode;
  playerCount: number;
  maxPlayers: number;
  scoreLimit: number;
  updatedAt: number;
}

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface PlayerMatchState {
  id: string;
  name: string;
  color: string;
  team: TeamId | null;
  isHost: boolean;
  kills: number;
  deaths: number;
  hp: number;
  shield: number;
  medkits: number;
  alive: boolean;
  invulnerable: boolean;
  inArmory: boolean;
  hasUsedCardRevive?: boolean;
  eliminated?: boolean;
  weaponId: WeaponId;
  suppressed: boolean;
  sliding: boolean;
  crouching: boolean;
  flashlight?: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export interface MedkitDrop {
  id: string;
  x: number;
  y: number;
  z: number;
  count: number;
}

export interface RebootCard {
  id: string;
  ownerId: string;
  ownerName: string;
  team: TeamId;
  x: number;
  y: number;
  z: number;
  createdAt: number;
  expiresAt: number;
}

export interface KillFeedEntry {
  id: string;
  killerId: string;
  killerName: string;
  victimId: string;
  victimName: string;
  weaponId: WeaponId;
  tacticalId?: TacticalId;
  headshot: boolean;
  eventType?: 'kill' | 'card_revive' | 'card_expired';
  timestamp: number;
}

export interface RoomSnapshot {
  roomCode: string;
  roomName: string;
  gameMode: GameMode;
  teamScores: { red: number; blue: number };
  winnerTeam: TeamId | null;
  isHost: boolean;
  localPlayerId: string;
  stageId: StageId;
  timeOfDay?: TimeOfDay;
  maxPlayers: number;
  scoreLimit: number;
  players: PlayerMatchState[];
  medkitDrops: MedkitDrop[];
  rebootCards?: RebootCard[];
  killFeed: KillFeedEntry[];
  winnerId: string | null;
  winnerName: string | null;
  transport: 'webrtc' | 'local';
}

export interface HitmarkerSnapshot {
  headshot: boolean;
  kill: boolean;
  time: number;
}

export interface DamageNumberEvent {
  id: number;
  damage: number;
  headshot: boolean;
  kill: boolean;
  hitShield?: boolean;
  shieldBroken?: boolean;
  xPct: number;
  yPct: number;
  jitterX: number;
  createdAt: number;
}

export interface MinimapFrameData {
  stageId: StageId;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: ReadonlyArray<{
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
    yaw?: number;
    radius?: number;
  }>;
  surfaces: ReadonlyArray<{
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    maxY: number;
    yaw?: number;
  }>;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  remotePlayers: Array<{
    id: string;
    x: number;
    z: number;
    color: string;
    team: TeamId | null;
    relation: 'ally' | 'enemy' | null;
    alive: boolean;
    inArmory: boolean;
  }>;
  soloTargets: Array<{
    x: number;
    z: number;
    kind: 'bullseye' | 'plate';
  }>;
  rebootCards?: Array<{
    id: string;
    ownerId: string;
    ownerName: string;
    team: TeamId;
    x: number;
    z: number;
    expiresAt: number;
  }>;
  pings?: TacticalPing[];
}

export interface HudSnapshot {
  weaponId: WeaponId;
  equippedWeapons: [WeaponId, WeaponId];
  equippedAmmo: [number, number];
  equippedTactical: TacticalId;
  activeSlotIsTactical: boolean;
  tacticalAmmo: number;
  tacticalMax: number;
  flashAlpha: number;
  smokeBlindAlpha: number;
  damageFlashAlpha: number;
  damageNumbers: DamageNumberEvent[];
  stageId: StageId;
  timeOfDay: TimeOfDay;
  ammo: number;
  reserve: number;
  magSize: number;
  fireMode: FireMode;
  loadout: WeaponLoadout;
  isReloading: boolean;
  reloadProgress: number;
  isCyclingBolt: boolean;
  isAiming: boolean;
  isCrouching: boolean;
  adsBlend: number;
  isInspecting: boolean;
  isPointerLocked: boolean;
  viewMode: 'fps' | 'armory';
  spreadAngle: number;
  lastHitDistance: number | null;
  lastHitZone: 'bullseye' | 'plate' | 'target' | null;
  shotsFired: number;
  targetsHit: number;
  hp: number;
  shield: number;
  maxShield: number;
  medkits: number;
  medkitHealRemaining: number;
  medkitHealTimeRemaining: number;
  invulnerableRemaining: number;
  alive: boolean;
  respawnRemaining: number;
  killedBy: string | null;
  spectatingPlayerId?: string | null;
  spectatingPlayerName?: string | null;
  hitmarker: HitmarkerSnapshot | null;
  flashlightOn: boolean;
  scopeVisionMode: ScopeVisionMode;
  activePings: ProjectedPing[];
  room: RoomSnapshot | null;
}

