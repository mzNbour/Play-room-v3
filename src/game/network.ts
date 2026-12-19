import Peer, { type DataConnection } from 'peerjs';
import type {
  GameMode,
  KillFeedEntry,
  MedkitDrop,
  PingKind,
  PlayerMatchState,
  PublicRoomListing,
  RebootCard,
  RoomSnapshot,
  SpawnPoint,
  StageId,
  TacticalId,
  TeamId,
  TimeOfDay,
  WeaponId,
} from './types';
import { STAGE_SPAWNS, WEAPON_DAMAGE, WEAPONS } from './weaponsData';

const PEER_PREFIX = 'fps-arena-v1-';
const LOBBY_CHANNEL_NAME = 'tactical-range-3d-mzn-lobby';
const LOBBY_STORAGE_KEY = 'tactical_range_rooms_v1';
const LOBBY_HUB_PEER_ID = 'tactical-range-3d-mzn-hub-0';
const ROOM_TTL_MS = 10000;

const PLAYER_COLORS = ['#38bdf8', '#fb7185', '#facc15', '#4ade80', '#c084fc', '#fb923c'];
const TEAM_COLORS: Record<TeamId, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
};
const MAX_HP = 100;
const MAX_SHIELD = 50;
const INITIAL_MEDKITS = 3;
const RESPAWN_MEDKITS = 1;
const MEDKIT_HEAL_AMOUNT = 100;
const MEDKIT_HEAL_DURATION_SEC = 20;
const RESPAWN_INVULN_MS = 7000;
const REBOOT_CARD_DURATION_MS = 60000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

type DirectoryMessage =
  | { type: 'announce_room'; room: PublicRoomListing }
  | { type: 'remove_room'; roomCode: string }
  | { type: 'rooms_sync'; rooms: PublicRoomListing[] };

function createSharedPeer(peerId?: string): Peer {
  const opts = {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  };
  return peerId ? new Peer(peerId, opts) : new Peer(opts);
}

class RoomDirectoryService {
  private rooms = new Map<string, PublicRoomListing>();
  private listeners = new Set<(rooms: PublicRoomListing[]) => void>();
  private bc: BroadcastChannel | null = null;

  private hostedRoom: PublicRoomListing | null = null;
  private hostHeartbeatTimer: number | null = null;

  private peer: Peer | null = null;
  private isHub = false;
  private hubConn: DataConnection | null = null;
  private hubGuestConns = new Set<DataConnection>();
  private reconnectTimer: number | null = null;
  private pruneTimer: number | null = null;
  private connectingHub = false;

  public subscribe(listener: (rooms: PublicRoomListing[]) => void): () => void {
    this.listeners.add(listener);
    this.loadFromLocalStorage();
    this.ensureStarted();
    listener(this.getSortedRooms());

    return () => {
      this.listeners.delete(listener);
      this.stopIfIdle();
    };
  }

  public publishHostRoom(listing: PublicRoomListing): void {
    this.hostedRoom = { ...listing, updatedAt: Date.now() };
    this.ensureStarted();
    this.upsertRoom(this.hostedRoom);
    this.broadcastLocal({ type: 'announce_room', room: this.hostedRoom });
    this.sendToHub({ type: 'announce_room', room: this.hostedRoom });

    if (this.hostHeartbeatTimer === null) {
      this.hostHeartbeatTimer = window.setInterval(() => {
        if (!this.hostedRoom) return;
        this.hostedRoom = { ...this.hostedRoom, updatedAt: Date.now() };
        this.upsertRoom(this.hostedRoom);
        this.broadcastLocal({ type: 'announce_room', room: this.hostedRoom });
        this.sendToHub({ type: 'announce_room', room: this.hostedRoom });
      }, 2500);
    }
  }

  public unpublishHostRoom(roomCode: string): void {
    if (this.hostedRoom?.roomCode === roomCode) {
      this.hostedRoom = null;
    }
    if (this.hostHeartbeatTimer !== null) {
      clearInterval(this.hostHeartbeatTimer);
      this.hostHeartbeatTimer = null;
    }
    this.removeRoom(roomCode);
    this.broadcastLocal({ type: 'remove_room', roomCode });
    this.sendToHub({ type: 'remove_room', roomCode });
    this.stopIfIdle();
  }

  public reportStaleRoom(roomCode: string): void {
    this.removeRoom(roomCode);
    this.broadcastLocal({ type: 'remove_room', roomCode });
    this.sendToHub({ type: 'remove_room', roomCode });
  }

  public refreshNow(): void {
    this.loadFromLocalStorage();
    this.pruneExpired();
    if (this.hubConn?.open && this.hostedRoom) {
      this.hubConn.send({ type: 'announce_room', room: this.hostedRoom } satisfies DirectoryMessage);
    }
    if (!this.isHub && (!this.hubConn || !this.hubConn.open)) {
      this.scheduleConnect(50);
    }
    this.notifyListeners();
  }

  private getSortedRooms(): PublicRoomListing[] {
    const now = Date.now();
    return Array.from(this.rooms.values())
      .filter((r) => now - r.updatedAt <= ROOM_TTL_MS)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  private notifyListeners(): void {
    const list = this.getSortedRooms();
    for (const cb of this.listeners) {
      cb(list);
    }
  }

  private loadFromLocalStorage(): void {
    try {
      const raw = localStorage.getItem(LOBBY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, PublicRoomListing>;
      const now = Date.now();
      for (const [code, r] of Object.entries(parsed)) {
        if (r && now - r.updatedAt <= ROOM_TTL_MS) {
          const existing = this.rooms.get(code);
          if (!existing || r.updatedAt >= existing.updatedAt) {
            this.rooms.set(code, r);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveToLocalStorage(): void {
    try {
      const obj: Record<string, PublicRoomListing> = {};
      const now = Date.now();
      for (const [code, r] of this.rooms.entries()) {
        if (now - r.updatedAt <= ROOM_TTL_MS) {
          obj[code] = r;
        }
      }
      localStorage.setItem(LOBBY_STORAGE_KEY, JSON.stringify(obj));
    } catch {
      // ignore storage errors
    }
  }

  private upsertRoom(room: PublicRoomListing): void {
    const prev = this.rooms.get(room.roomCode);
    if (!prev || room.updatedAt >= prev.updatedAt) {
      this.rooms.set(room.roomCode, room);
      this.saveToLocalStorage();
      this.notifyListeners();
    }
  }

  private removeRoom(roomCode: string): void {
    if (this.rooms.delete(roomCode)) {
      this.saveToLocalStorage();
      this.notifyListeners();
    }
  }

  private pruneExpired(): boolean {
    const now = Date.now();
    let changed = false;
    for (const [code, r] of this.rooms.entries()) {
      if (this.hostedRoom?.roomCode === code) continue;
      if (now - r.updatedAt > ROOM_TTL_MS) {
        this.rooms.delete(code);
        changed = true;
      }
    }
    if (changed) {
      this.saveToLocalStorage();
      this.notifyListeners();
    }
    return changed;
  }

  private broadcastLocal(msg: DirectoryMessage): void {
    if (this.bc) {
      try {
        this.bc.postMessage(msg);
      } catch {
        // ignore closed channel
      }
    }
  }

  private sendToHub(msg: DirectoryMessage): void {
    if (this.isHub) {
      if (msg.type === 'announce_room') {
        this.upsertRoom(msg.room);
      } else if (msg.type === 'remove_room') {
        this.removeRoom(msg.roomCode);
      }
      this.broadcastHubSync();
      return;
    }
    if (this.hubConn && this.hubConn.open) {
      this.hubConn.send(msg);
    }
  }

  private broadcastHubSync(): void {
    if (!this.isHub) return;
    const msg: DirectoryMessage = { type: 'rooms_sync', rooms: this.getSortedRooms() };
    for (const c of this.hubGuestConns) {
      if (c.open) {
        c.send(msg);
      }
    }
  }

  private ensureStarted(): void {
    if (!this.bc && typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(LOBBY_CHANNEL_NAME);
      this.bc.onmessage = (ev: MessageEvent) => {
        const msg = ev.data as DirectoryMessage;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'announce_room') {
          this.upsertRoom(msg.room);
          if (this.isHub) this.broadcastHubSync();
        } else if (msg.type === 'remove_room') {
          this.removeRoom(msg.roomCode);
          if (this.isHub) this.broadcastHubSync();
        } else if (msg.type === 'rooms_sync') {
          for (const r of msg.rooms) this.upsertRoom(r);
        }
      };
    }

    if (this.pruneTimer === null) {
      this.pruneTimer = window.setInterval(() => {
        const changed = this.pruneExpired();
        if (changed && this.isHub) {
          this.broadcastHubSync();
        }
      }, 3000);
    }

    if (!this.peer && !this.connectingHub) {
      this.connectToHub();
    }
  }

  private stopIfIdle(): void {
    if (this.listeners.size > 0 || this.hostedRoom !== null) return;

    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pruneTimer !== null) {
      clearInterval(this.pruneTimer);
      this.pruneTimer = null;
    }
    if (this.bc) {
      this.bc.close();
      this.bc = null;
    }
    this.teardownPeer();
  }

  private teardownPeer(): void {
    this.connectingHub = false;
    this.isHub = false;
    if (this.hubConn) {
      this.hubConn.close();
      this.hubConn = null;
    }
    for (const c of this.hubGuestConns) {
      c.close();
    }
    this.hubGuestConns.clear();
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }

  private scheduleConnect(delayMs: number): void {
    if (this.listeners.size === 0 && this.hostedRoom === null) return;
    if (this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connectToHub();
    }, delayMs);
  }

  private connectToHub(): void {
    if (this.listeners.size === 0 && this.hostedRoom === null) return;
    if (this.connectingHub || this.isHub || this.hubConn?.open) return;

    this.teardownPeer();
    this.connectingHub = true;

    const peer = createSharedPeer();
    this.peer = peer;

    let settled = false;
    const timeout = window.setTimeout(() => {
      if (!settled && !this.hubConn?.open && !this.isHub) {
        settled = true;
        this.connectingHub = false;
        this.scheduleConnect(2500);
      }
    }, 5500);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      const conn = peer.connect(LOBBY_HUB_PEER_ID, { reliable: true });
      this.hubConn = conn;

      conn.on('open', () => {
        if (this.peer !== peer) return;
        settled = true;
        clearTimeout(timeout);
        this.connectingHub = false;
        if (this.hostedRoom) {
          this.hostedRoom = { ...this.hostedRoom, updatedAt: Date.now() };
          conn.send({ type: 'announce_room', room: this.hostedRoom } satisfies DirectoryMessage);
        }
      });

      conn.on('data', (raw) => {
        const msg = raw as DirectoryMessage;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'rooms_sync') {
          const incomingCodes = new Set(msg.rooms.map((r) => r.roomCode));
          for (const existingCode of Array.from(this.rooms.keys())) {
            if (this.hostedRoom?.roomCode !== existingCode && !incomingCodes.has(existingCode)) {
              this.rooms.delete(existingCode);
            }
          }
          for (const r of msg.rooms) {
            this.upsertRoom(r);
          }
          this.saveToLocalStorage();
          this.notifyListeners();
        }
      });

      conn.on('close', () => {
        if (this.peer !== peer) return;
        this.hubConn = null;
        this.connectingHub = false;
        this.scheduleConnect(300 + Math.random() * 650);
      });

      conn.on('error', () => {
        if (this.peer !== peer) return;
        this.hubConn = null;
        this.connectingHub = false;
        this.scheduleConnect(450 + Math.random() * 650);
      });
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      clearTimeout(timeout);
      this.connectingHub = false;
      if (err.type === 'peer-unavailable') {
        // No hub currently online: claim the well-known Hub Peer ID
        this.becomeHub();
      } else {
        this.scheduleConnect(2200);
      }
    });
  }

  private becomeHub(): void {
    if (this.listeners.size === 0 && this.hostedRoom === null) return;
    this.teardownPeer();
    this.connectingHub = true;

    const hubPeer = createSharedPeer(LOBBY_HUB_PEER_ID);
    this.peer = hubPeer;

    hubPeer.on('open', () => {
      if (this.peer !== hubPeer) return;
      this.connectingHub = false;
      this.isHub = true;
      if (this.hostedRoom) {
        this.upsertRoom({ ...this.hostedRoom, updatedAt: Date.now() });
      }
      this.broadcastHubSync();
    });

    hubPeer.on('connection', (conn) => {
      if (this.peer !== hubPeer) return;
      this.hubGuestConns.add(conn);

      conn.on('open', () => {
        conn.send({ type: 'rooms_sync', rooms: this.getSortedRooms() } satisfies DirectoryMessage);
      });

      conn.on('data', (raw) => {
        const msg = raw as DirectoryMessage;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'announce_room') {
          this.upsertRoom({ ...msg.room, updatedAt: Date.now() });
          this.broadcastHubSync();
        } else if (msg.type === 'remove_room') {
          this.removeRoom(msg.roomCode);
          this.broadcastHubSync();
        }
      });

      const drop = () => {
        this.hubGuestConns.delete(conn);
      };
      conn.on('close', drop);
      conn.on('error', drop);
    });

    hubPeer.on('error', (err) => {
      if (this.peer !== hubPeer) return;
      this.connectingHub = false;
      this.isHub = false;
      if (err.type === 'unavailable-id') {
        // Another peer claimed Hub right before us; connect as a client
        this.scheduleConnect(220 + Math.random() * 250);
      } else {
        this.scheduleConnect(1800);
      }
    });
  }
}

export const roomDirectory = new RoomDirectoryService();

export interface LocalPoseUpdate {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  weaponId: WeaponId;
  suppressed: boolean;
  sliding: boolean;
  crouching: boolean;
  inArmory: boolean;
  flashlight?: boolean;
}

export interface RemoteShotEvent {
  shooterId: string;
  weaponId: WeaponId;
  suppressed: boolean;
  hitPoint: [number, number, number];
}

export interface HitFeedbackEvent {
  targetId: string;
  headshot: boolean;
  kill: boolean;
  damage: number;
  hitShield?: boolean;
  shieldBroken?: boolean;
}

export interface RemoteTacticalEvent {
  throwerId: string;
  tacticalId: TacticalId;
  origin: [number, number, number];
  velocity: [number, number, number];
}

export interface RemotePingEvent {
  id: string;
  senderId: string;
  senderName: string;
  team: TeamId | null;
  kind: PingKind;
  x: number;
  y: number;
  z: number;
  durationMs: number;
}

export interface CompactPose {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  weaponId: WeaponId;
  sliding: boolean;
  crouching: boolean;
  inArmory: boolean;
  flashlight?: boolean;
}

type WireMessage =
  | { type: 'join_req'; playerId: string; name: string }
  | {
      type: 'join_ack';
      ok: boolean;
      error?: string;
      assignedSpawn?: SpawnPoint;
      snapshot?: RoomSnapshot;
    }
  | { type: 'pose_hello'; playerId: string }
  | { type: 'pose'; playerId: string; pose: LocalPoseUpdate }
  | { type: 'poses'; poses: CompactPose[] }
  | { type: 'switch_team'; playerId: string }
  | {
      type: 'shot';
      playerId: string;
      weaponId: WeaponId;
      suppressed: boolean;
      hitPoint: [number, number, number];
    }
  | {
      type: 'throw_tactical';
      playerId: string;
      tacticalId: TacticalId;
      origin: [number, number, number];
      velocity: [number, number, number];
    }
  | {
      type: 'hit_claim';
      attackerId: string;
      targetId: string;
      weaponId: WeaponId;
      headshot: boolean;
      bodyHits?: number;
      headHits?: number;
    }
  | {
      type: 'tactical_hit_claim';
      attackerId: string;
      targetId: string;
      tacticalId: TacticalId;
      damage: number;
    }
  | {
      type: 'hit_feedback';
      attackerId: string;
      targetId: string;
      headshot: boolean;
      kill: boolean;
      damage: number;
      hitShield?: boolean;
      shieldBroken?: boolean;
    }
  | { type: 'damage_taken'; targetId: string; attackerName: string; hp: number; shield: number }
  | { type: 'use_medkit'; playerId: string }
  | { type: 'medkit_pickup'; playerId: string; count: number; totalMedkits: number }
  | { type: 'card_revive'; ownerId: string; ownerName: string; saviorName: string }
  | { type: 'spawn_invuln'; playerId: string; durationMs: number }
  | { type: 'respawn'; playerId: string; spawn: SpawnPoint }
  | { type: 'rematch'; spawns: Record<string, SpawnPoint> }
  | {
      type: 'ping';
      id: string;
      playerId: string;
      kind: PingKind;
      x: number;
      y: number;
      z: number;
      senderName?: string;
      team?: TeamId | null;
      durationMs?: number;
    }
  | { type: 'snapshot'; snapshot: RoomSnapshot }
  | { type: 'leave'; playerId: string };

interface HostInternalPlayer extends PlayerMatchState {
  respawnAt: number | null;
  lastDamagedAt: number;
  invulnerableUntil: number;
  hasDeployed: boolean;
  hasUsedCardRevive: boolean;
  eliminated: boolean;
  healRemaining: number;
  healTimeLeft: number;
}

export interface MultiplayerCallbacks {
  onSnapshot: (snapshot: RoomSnapshot) => void;
  onRemotePoses?: (poses: CompactPose[]) => void;
  onSpawn: (spawn: SpawnPoint) => void;
  onRemoteShot: (ev: RemoteShotEvent) => void;
  onRemoteTactical?: (ev: RemoteTacticalEvent) => void;
  onRemotePing?: (ev: RemotePingEvent) => void;
  onHitFeedback: (ev: HitFeedbackEvent) => void;
  onDamageTaken: (hp: number, shield: number, attackerName: string) => void;
  onKilled: (killerName: string, respawnAtMs: number) => void;
  onMedkitPickup?: (count: number, totalMedkits: number) => void;
  onCardRevive?: (ev: { ownerId: string; ownerName: string; saviorName: string }) => void;
  onInvulnerableStart?: (durationMs: number) => void;
  onError: (msg: string) => void;
}

export class MultiplayerClient {
  public readonly localPlayerId: string;
  public readonly username: string;
  public readonly roomCode: string;
  public readonly roomName: string;
  public readonly gameMode: GameMode;
  public readonly isHost: boolean;

  private callbacks: MultiplayerCallbacks;
  private peer: Peer | null = null;
  private bc: BroadcastChannel | null = null;
  private hostConnections = new Map<string, DataConnection>(); // playerId -> conn (Host side)
  private hostPoseConnections = new Map<string, DataConnection>(); // playerId -> unreliable pose conn (Host side)
  private connToPlayerId = new Map<DataConnection, string>();
  private guestConn: DataConnection | null = null; // Guest side reliable conn
  private guestPoseConn: DataConnection | null = null; // Guest side unreliable pose conn
  private transport: 'webrtc' | 'local' = 'webrtc';
  private guestConnected = false;

  // Host authoritative state
  private stageId: StageId = 'factory';
  private timeOfDay: TimeOfDay = 'normal';
  private maxPlayers = 4;
  private scoreLimit = 15;
  private teamScores: { red: number; blue: number } = { red: 0, blue: 0 };
  private winnerTeam: TeamId | null = null;
  private hostPlayers = new Map<string, HostInternalPlayer>();
  private medkitDrops: MedkitDrop[] = [];
  private rebootCards: RebootCard[] = [];
  private killFeed: KillFeedEntry[] = [];
  private winnerId: string | null = null;
  private winnerName: string | null = null;
  private tickHandle: number | null = null;
  private lastTickAt = Date.now();

  // Shared latest snapshot
  private latestSnapshot: RoomSnapshot | null = null;
  private disposed = false;

  private constructor(
    username: string,
    roomCode: string,
    roomName: string,
    gameMode: GameMode,
    isHost: boolean,
    callbacks: MultiplayerCallbacks
  ) {
    this.localPlayerId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID().slice(0, 8)
        : Math.random().toString(36).slice(2, 10);
    this.username = username.trim().slice(0, 16) || 'Player';
    this.roomCode = normalizeRoomCode(roomCode);
    this.roomName = roomName.trim().slice(0, 24) || `${this.username}のルーム`;
    this.gameMode = gameMode;
    this.isHost = isHost;
    this.callbacks = callbacks;
  }

  public static async createRoom(params: {
    username: string;
    roomName?: string;
    gameMode?: GameMode;
    stageId: StageId;
    timeOfDay?: TimeOfDay;
    maxPlayers: number;
    scoreLimit: number;
    callbacks: MultiplayerCallbacks;
  }): Promise<MultiplayerClient> {
    const code = generateRoomCode();
    const safeName =
      params.roomName?.trim().slice(0, 24) || `${params.username.trim() || 'Player'}のルーム`;
    const mode: GameMode = params.gameMode ?? 'ffa';
    const client = new MultiplayerClient(params.username, code, safeName, mode, true, params.callbacks);
    client.stageId = params.stageId;
    client.timeOfDay = params.timeOfDay ?? 'normal';
    client.maxPlayers = Math.max(2, Math.min(6, params.maxPlayers));
    client.scoreLimit = params.scoreLimit;

    await client.initHost();
    return client;
  }

  public static async joinRoom(params: {
    username: string;
    roomCode: string;
    callbacks: MultiplayerCallbacks;
  }): Promise<MultiplayerClient> {
    const code = normalizeRoomCode(params.roomCode);
    if (code.length < 4) {
      throw new Error('ルームコードが短すぎます。');
    }
    const client = new MultiplayerClient(params.username, code, code, 'ffa', false, params.callbacks);
    await client.initGuest();
    return client;
  }

  public getSnapshot(): RoomSnapshot | null {
    return this.latestSnapshot;
  }

  private pickBalancedTeam(): TeamId {
    let red = 0;
    let blue = 0;
    for (const p of this.hostPlayers.values()) {
      if (p.team === 'red') red += 1;
      else if (p.team === 'blue') blue += 1;
    }
    return red > blue ? 'blue' : red < blue ? 'red' : 'blue';
  }

  private pickSpawnForPlayer(excludeId?: string, teamOverride?: TeamId | null): SpawnPoint {
    const spawns = STAGE_SPAWNS[this.stageId];
    const targetTeam =
      teamOverride !== undefined ? teamOverride : excludeId ? this.hostPlayers.get(excludeId)?.team : null;
    const others = Array.from(this.hostPlayers.values()).filter((p) => {
      if (p.id === excludeId || !p.alive || p.inArmory) return false;
      if (this.gameMode === 'team' && targetTeam && p.team === targetTeam) return false;
      return true;
    });
    if (others.length === 0) {
      if (this.gameMode === 'team' && targetTeam) {
        return targetTeam === 'red' ? spawns[0] : spawns[spawns.length - 1];
      }
      return spawns[Math.floor(Math.random() * spawns.length)];
    }

    let best = spawns[0];
    let bestMinDist = -1;
    for (const sp of spawns) {
      let minDist = Infinity;
      for (const op of others) {
        const d = Math.hypot(sp.x - op.x, sp.z - op.z);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        best = sp;
      }
    }
    return best;
  }

  private publishListing(): void {
    if (!this.isHost || this.disposed) return;
    roomDirectory.publishHostRoom({
      roomCode: this.roomCode,
      roomName: this.roomName,
      hostName: this.username,
      stageId: this.stageId,
      timeOfDay: this.timeOfDay,
      gameMode: this.gameMode,
      playerCount: this.hostPlayers.size,
      maxPlayers: this.maxPlayers,
      scoreLimit: this.scoreLimit,
      updatedAt: Date.now(),
    });
  }

  private async initHost(): Promise<void> {
    const firstSpawn = STAGE_SPAWNS[this.stageId][0];
    const hostTeam: TeamId | null = this.gameMode === 'team' ? 'red' : null;
    const hostPlayer: HostInternalPlayer = {
      id: this.localPlayerId,
      name: this.username,
      color: hostTeam ? TEAM_COLORS[hostTeam] : PLAYER_COLORS[0],
      team: hostTeam,
      isHost: true,
      kills: 0,
      deaths: 0,
      hp: MAX_HP,
      shield: MAX_SHIELD,
      medkits: INITIAL_MEDKITS,
      alive: true,
      invulnerable: false,
      inArmory: true,
      weaponId: 'm4',
      suppressed: false,
      sliding: false,
      crouching: false,
      x: firstSpawn.x,
      y: firstSpawn.y,
      z: firstSpawn.z,
      yaw: firstSpawn.yaw,
      pitch: 0,
      respawnAt: null,
      lastDamagedAt: 0,
      invulnerableUntil: 0,
      hasDeployed: false,
      hasUsedCardRevive: false,
      eliminated: false,
      healRemaining: 0,
      healTimeLeft: 0,
    };
    this.hostPlayers.set(this.localPlayerId, hostPlayer);

    // Same-origin BroadcastChannel (works instantly across browser tabs & offline)
    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(PEER_PREFIX + this.roomCode);
      this.bc.onmessage = (ev: MessageEvent) => {
        const packet = ev.data as { target?: string; fromId?: string; msg?: WireMessage };
        if (!packet || packet.fromId === this.localPlayerId || !packet.msg) return;
        if (packet.target && packet.target !== 'host' && packet.target !== this.localPlayerId) {
          return;
        }
        this.handleHostMessage(packet.msg, 'local');
      };
    }

    // PeerJS WebRTC Host
    await new Promise<void>((resolve) => {
      let settled = false;
      const peer = createSharedPeer(PEER_PREFIX + this.roomCode);
      this.peer = peer;

      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.transport = 'local';
          resolve();
        }
      }, 4500);

      peer.on('open', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          this.transport = 'webrtc';
          resolve();
        }
      });

      peer.on('connection', (conn) => {
        this.setupHostPeerConn(conn);
      });

      peer.on('error', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          this.transport = 'local';
          resolve();
        }
      });
    });

    this.callbacks.onSpawn(STAGE_SPAWNS[this.stageId][0]);
    this.broadcastSnapshot();
    this.publishListing();

    this.lastTickAt = Date.now();
    this.tickHandle = window.setInterval(() => {
      if (this.disposed) return;
      const now = Date.now();
      const dtSec = Math.min(0.2, Math.max(0, (now - this.lastTickAt) / 1000));
      this.lastTickAt = now;
      let changed = false;

      const beforeLen = this.killFeed.length;
      this.killFeed = this.killFeed.filter((k) => now - k.timestamp < 12000);
      if (this.killFeed.length !== beforeLen) changed = true;

      for (const p of this.hostPlayers.values()) {
        if (
          this.gameMode !== 'team' &&
          !p.alive &&
          p.respawnAt !== null &&
          now >= p.respawnAt &&
          this.winnerId === null
        ) {
          p.alive = true;
          p.hp = MAX_HP;
          p.shield = MAX_SHIELD;
          p.medkits = RESPAWN_MEDKITS;
          p.lastDamagedAt = 0;
          p.respawnAt = null;
          p.healRemaining = 0;
          p.healTimeLeft = 0;
          p.invulnerableUntil = now + RESPAWN_INVULN_MS;
          p.invulnerable = !p.inArmory;
          const sp = this.pickSpawnForPlayer(p.id, p.team);
          p.x = sp.x;
          p.y = sp.y;
          p.z = sp.z;
          p.yaw = sp.yaw;
          changed = true;
          this.sendToPlayer(p.id, { type: 'respawn', playerId: p.id, spawn: sp });
          this.sendToPlayer(p.id, {
            type: 'spawn_invuln',
            playerId: p.id,
            durationMs: RESPAWN_INVULN_MS,
          });
          continue;
        }

        const nextInvuln = p.alive && !p.inArmory && now < p.invulnerableUntil;
        if (p.invulnerable !== nextInvuln) {
          p.invulnerable = nextInvuln;
          changed = true;
        }

        if (p.alive && p.healRemaining > 0 && p.healTimeLeft > 0 && this.winnerId === null) {
          const prevHpInt = Math.ceil(p.hp);
          const prevShInt = Math.ceil(p.shield);
          const rate = p.healRemaining / Math.max(0.05, p.healTimeLeft);
          const tickAmt = Math.min(p.healRemaining, rate * dtSec);
          p.healRemaining = Math.max(0, p.healRemaining - tickAmt);
          p.healTimeLeft = Math.max(0, p.healTimeLeft - dtSec);

          let rem = tickAmt;
          if (p.hp < MAX_HP) {
            const toHp = Math.min(MAX_HP - p.hp, rem);
            p.hp += toHp;
            rem -= toHp;
          }
          if (rem > 0 && p.shield < MAX_SHIELD) {
            const toShield = Math.min(MAX_SHIELD - p.shield, rem);
            p.shield += toShield;
          }
          if (p.healTimeLeft <= 0 || (p.hp >= MAX_HP && p.shield >= MAX_SHIELD)) {
            p.healRemaining = 0;
            p.healTimeLeft = 0;
          }
          if (Math.ceil(p.hp) !== prevHpInt || Math.ceil(p.shield) !== prevShInt) {
            changed = true;
          }
        }
      }

      if (this.medkitDrops.length > 0 && this.winnerId === null) {
        for (let i = this.medkitDrops.length - 1; i >= 0; i--) {
          const drop = this.medkitDrops[i];
          for (const p of this.hostPlayers.values()) {
            if (!p.alive || p.inArmory) continue;
            const dx = p.x - drop.x;
            const dz = p.z - drop.z;
            const dy = Math.abs(p.y - drop.y);
            if (dx * dx + dz * dz <= 1.55 * 1.55 && dy <= 1.8) {
              p.medkits += drop.count;
              this.medkitDrops.splice(i, 1);
              changed = true;
              this.sendToPlayer(p.id, {
                type: 'medkit_pickup',
                playerId: p.id,
                count: drop.count,
                totalMedkits: p.medkits,
              });
              break;
            }
          }
        }
      }

      if (this.gameMode === 'team' && this.rebootCards.length > 0 && this.winnerId === null) {
        for (let i = this.rebootCards.length - 1; i >= 0; i--) {
          const card = this.rebootCards[i];
          if (now >= card.expiresAt) {
            this.rebootCards.splice(i, 1);
            const owner = this.hostPlayers.get(card.ownerId);
            if (owner && !owner.alive) {
              owner.eliminated = true;
              this.killFeed.unshift({
                id: `cexp-${now}-${Math.random().toString(36).slice(2, 6)}`,
                killerId: owner.id,
                killerName: owner.name,
                victimId: owner.id,
                victimName: owner.name,
                weaponId: owner.weaponId,
                headshot: false,
                eventType: 'card_expired',
                timestamp: now,
              });
              if (this.killFeed.length > 5) this.killFeed.length = 5;
              this.checkTeamWipe(owner.team);
            }
            changed = true;
            continue;
          }

          for (const p of this.hostPlayers.values()) {
            if (!p.alive || p.inArmory || p.team !== card.team || p.id === card.ownerId) {
              continue;
            }
            const dx = p.x - card.x;
            const dz = p.z - card.z;
            const dy = Math.abs(p.y - card.y);
            if (dx * dx + dz * dz <= 1.85 * 1.85 && dy <= 2.0) {
              this.rebootCards.splice(i, 1);
              const owner = this.hostPlayers.get(card.ownerId);
              if (owner && !owner.alive && !owner.eliminated && !owner.hasUsedCardRevive) {
                owner.hasUsedCardRevive = true;
                owner.eliminated = false;
                owner.alive = true;
                owner.hp = MAX_HP;
                owner.shield = MAX_SHIELD;
                owner.medkits = RESPAWN_MEDKITS;
                owner.lastDamagedAt = 0;
                owner.respawnAt = null;
                owner.healRemaining = 0;
                owner.healTimeLeft = 0;
                owner.invulnerableUntil = now + RESPAWN_INVULN_MS;
                owner.invulnerable = !owner.inArmory;
                const sp = this.pickSpawnForPlayer(owner.id, owner.team);
                owner.x = sp.x;
                owner.y = sp.y;
                owner.z = sp.z;
                owner.yaw = sp.yaw;

                this.sendToPlayer(owner.id, { type: 'respawn', playerId: owner.id, spawn: sp });
                this.sendToPlayer(owner.id, {
                  type: 'spawn_invuln',
                  playerId: owner.id,
                  durationMs: RESPAWN_INVULN_MS,
                });
                const reviveMsg: WireMessage = {
                  type: 'card_revive',
                  ownerId: owner.id,
                  ownerName: owner.name,
                  saviorName: p.name,
                };
                this.sendToPlayer(owner.id, reviveMsg);
                if (p.id !== owner.id) {
                  this.sendToPlayer(p.id, reviveMsg);
                }

                this.killFeed.unshift({
                  id: `crev-${now}-${Math.random().toString(36).slice(2, 6)}`,
                  killerId: p.id,
                  killerName: p.name,
                  victimId: owner.id,
                  victimName: owner.name,
                  weaponId: p.weaponId,
                  headshot: false,
                  eventType: 'card_revive',
                  timestamp: now,
                });
                if (this.killFeed.length > 5) this.killFeed.length = 5;
              }
              changed = true;
              break;
            }
          }
        }
      }

      if (changed) {
        this.broadcastSnapshot();
      } else if (this.hostPlayers.size > 1) {
        this.broadcastPoses();
      }
    }, 30);
  }

  private setupHostPeerConn(conn: DataConnection): void {
    const isPoseConn =
      (conn.metadata as { channel?: string } | undefined)?.channel === 'pose';

    conn.on('data', (raw) => {
      const msg = raw as WireMessage;
      if (!msg || typeof msg !== 'object') return;
      if (isPoseConn) {
        if (msg.type === 'pose_hello') {
          this.hostPoseConnections.set(msg.playerId, conn);
          return;
        }
        if (msg.type === 'pose') {
          if (!this.hostPoseConnections.has(msg.playerId)) {
            this.hostPoseConnections.set(msg.playerId, conn);
          }
          this.handleHostMessage(msg, 'webrtc', conn);
          return;
        }
      }
      this.handleHostMessage(msg, 'webrtc', conn);
    });

    const cleanup = () => {
      if (isPoseConn) {
        for (const [pid, pConn] of this.hostPoseConnections.entries()) {
          if (pConn === conn) {
            this.hostPoseConnections.delete(pid);
          }
        }
        return;
      }
      const pid = this.connToPlayerId.get(conn);
      this.connToPlayerId.delete(conn);
      if (pid) {
        this.hostConnections.delete(pid);
        const pConn = this.hostPoseConnections.get(pid);
        if (pConn) {
          this.hostPoseConnections.delete(pid);
          pConn.close();
        }
        const leavingTeam = this.hostPlayers.get(pid)?.team ?? null;
        this.hostPlayers.delete(pid);
        this.rebootCards = this.rebootCards.filter((c) => c.ownerId !== pid);
        this.checkTeamWipe(leavingTeam);
        this.broadcastSnapshot();
        this.publishListing();
      }
    };
    conn.on('close', cleanup);
    conn.on('error', cleanup);
  }

  private broadcastPoses(): void {
    const poses: CompactPose[] = [];
    for (const p of this.hostPlayers.values()) {
      poses.push({
        id: p.id,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        pitch: p.pitch,
        weaponId: p.weaponId,
        sliding: p.sliding,
        crouching: p.crouching,
        inArmory: p.inArmory,
        flashlight: Boolean(p.flashlight),
      });
    }
    const msg: WireMessage = { type: 'poses', poses };
    this.callbacks.onRemotePoses?.(poses);
    for (const [pid, relConn] of this.hostConnections.entries()) {
      const poseConn = this.hostPoseConnections.get(pid);
      if (poseConn && poseConn.open) {
        poseConn.send(msg);
      } else if (relConn.open) {
        relConn.send(msg);
      }
    }
    if (this.bc) {
      this.bc.postMessage({ target: 'all', fromId: this.localPlayerId, msg });
    }
  }

  private sendToPlayer(playerId: string, msg: WireMessage): void {
    if (playerId === this.localPlayerId) {
      this.handleLocalMessage(msg);
      return;
    }
    const conn = this.hostConnections.get(playerId);
    if (conn && conn.open) {
      conn.send(msg);
    }
    if (this.bc) {
      this.bc.postMessage({ target: playerId, fromId: this.localPlayerId, msg });
    }
  }

  private broadcastMessage(msg: WireMessage, exceptPlayerId?: string): void {
    for (const [pid, conn] of this.hostConnections.entries()) {
      if (pid !== exceptPlayerId && conn.open) {
        conn.send(msg);
      }
    }
    if (this.bc) {
      this.bc.postMessage({ target: 'all', fromId: this.localPlayerId, msg });
    }
  }

  private buildHostSnapshot(): RoomSnapshot {
    const now = Date.now();
    const players: PlayerMatchState[] = Array.from(this.hostPlayers.values()).map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      team: p.team,
      isHost: p.isHost,
      kills: p.kills,
      deaths: p.deaths,
      hp: Math.ceil(p.hp),
      shield: Math.ceil(p.shield),
      medkits: p.medkits,
      alive: p.alive,
      invulnerable: p.alive && !p.inArmory && now < p.invulnerableUntil,
      inArmory: p.inArmory,
      hasUsedCardRevive: p.hasUsedCardRevive,
      eliminated: p.eliminated,
      weaponId: p.weaponId,
      suppressed: p.suppressed,
      sliding: p.sliding,
      crouching: p.crouching,
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      pitch: p.pitch,
    }));

    return {
      roomCode: this.roomCode,
      roomName: this.roomName,
      gameMode: this.gameMode,
      teamScores: { ...this.teamScores },
      winnerTeam: this.winnerTeam,
      isHost: true,
      localPlayerId: this.localPlayerId,
      stageId: this.stageId,
      timeOfDay: this.timeOfDay,
      maxPlayers: this.maxPlayers,
      scoreLimit: this.scoreLimit,
      players,
      medkitDrops: this.medkitDrops.map((d) => ({ ...d })),
      rebootCards: this.rebootCards.map((c) => ({ ...c })),
      killFeed: [...this.killFeed],
      winnerId: this.winnerId,
      winnerName: this.winnerName,
      transport: this.transport,
    };
  }

  private broadcastSnapshot(): void {
    const snapshot = this.buildHostSnapshot();
    this.latestSnapshot = snapshot;
    this.callbacks.onSnapshot(snapshot);
    this.broadcastMessage({ type: 'snapshot', snapshot }, this.localPlayerId);
  }

  private applyDamage(
    target: HostInternalPlayer,
    rawDmg: number,
    bypassShield = false
  ): { hitShield: boolean; shieldBroken: boolean; actualDmg: number } {
    target.lastDamagedAt = Date.now();
    const dmg = rawDmg;
    if (bypassShield) {
      target.hp = Math.max(0, target.hp - dmg);
      return { hitShield: false, shieldBroken: false, actualDmg: dmg };
    }
    const prevShield = target.shield;
    const hitShield = prevShield > 0;
    let remaining = dmg;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, remaining);
      target.shield = Math.max(0, target.shield - absorbed);
      remaining -= absorbed;
    }
    const shieldBroken = hitShield && target.shield <= 0;
    if (remaining > 0) {
      target.hp = Math.max(0, target.hp - remaining);
    }
    return { hitShield, shieldBroken, actualDmg: dmg };
  }

  private applyDamageLegacy(
    target: HostInternalPlayer,
    dmg: number
  ): { hitShield: boolean; shieldBroken: boolean } {
    const res = this.applyDamage(target, dmg, false);
    return { hitShield: res.hitShield, shieldBroken: res.shieldBroken };
  }

  private checkTeamWipe(lostTeam: TeamId | null): boolean {
    if (this.gameMode !== 'team' || !lostTeam || this.winnerId !== null) return false;
    const teamPlayers = Array.from(this.hostPlayers.values()).filter((p) => p.team === lostTeam);
    if (teamPlayers.length === 0) return false;
    if (teamPlayers.every((p) => !p.alive)) {
      const winningTeam: TeamId = lostTeam === 'red' ? 'blue' : 'red';
      for (const p of teamPlayers) {
        p.eliminated = true;
        p.respawnAt = null;
      }
      this.rebootCards = [];
      this.winnerTeam = winningTeam;
      this.winnerId = `team:${winningTeam}`;
      this.winnerName = winningTeam === 'red' ? 'RED TEAM' : 'BLUE TEAM';
      return true;
    }
    return false;
  }

  private applyKillScoring(
    attacker: HostInternalPlayer,
    target: HostInternalPlayer,
    weaponId: WeaponId,
    headshot: boolean,
    tacticalId?: TacticalId
  ): void {
    const now = Date.now();
    target.alive = false;
    target.shield = 0;
    target.invulnerable = false;
    target.invulnerableUntil = 0;
    target.healRemaining = 0;
    target.healTimeLeft = 0;
    target.deaths += 1;
    target.respawnAt = this.gameMode === 'team' ? null : now + 3000;

    if (target.medkits > 0) {
      const dropCount = target.medkits;
      target.medkits = 0;
      this.medkitDrops.push({
        id: `mk-${now}-${Math.random().toString(36).slice(2, 6)}`,
        x: target.x,
        y: target.y,
        z: target.z,
        count: dropCount,
      });
      if (this.medkitDrops.length > 24) {
        this.medkitDrops.shift();
      }
    }

    if (attacker.id !== target.id) {
      attacker.kills += 1;
      if (this.gameMode === 'team' && attacker.team) {
        this.teamScores[attacker.team] += 1;
      }
    }

    this.killFeed.unshift({
      id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
      killerId: attacker.id,
      killerName: attacker.name,
      victimId: target.id,
      victimName: target.name,
      weaponId,
      tacticalId,
      headshot,
      eventType: 'kill',
      timestamp: now,
    });
    if (this.killFeed.length > 5) this.killFeed.length = 5;

    if (this.gameMode === 'team') {
      const wiped = this.checkTeamWipe(target.team);
      if (!wiped) {
        if (!target.hasUsedCardRevive && target.team) {
          target.eliminated = false;
          this.rebootCards = this.rebootCards.filter((c) => c.ownerId !== target.id);
          this.rebootCards.push({
            id: `card-${now}-${Math.random().toString(36).slice(2, 6)}`,
            ownerId: target.id,
            ownerName: target.name,
            team: target.team,
            x: target.x,
            y: target.y,
            z: target.z,
            createdAt: now,
            expiresAt: now + REBOOT_CARD_DURATION_MS,
          });
        } else {
          target.eliminated = true;
        }
      }
    } else if (this.scoreLimit > 0 && attacker.kills >= this.scoreLimit) {
      this.winnerTeam = null;
      this.winnerId = attacker.id;
      this.winnerName = attacker.name;
    }
  }

  private handleHostMessage(
    msg: WireMessage,
    via: 'webrtc' | 'local',
    conn?: DataConnection
  ): void {
    if (this.disposed) return;

    if (msg.type === 'join_req') {
      if (this.hostPlayers.size >= this.maxPlayers && !this.hostPlayers.has(msg.playerId)) {
        const rej: WireMessage = {
          type: 'join_ack',
          ok: false,
          error: 'ルームが満員です。',
        };
        if (via === 'webrtc' && conn?.open) conn.send(rej);
        else if (this.bc) this.bc.postMessage({ target: msg.playerId, fromId: this.localPlayerId, msg: rej });
        return;
      }

      if (via === 'webrtc' && conn) {
        this.hostConnections.set(msg.playerId, conn);
        this.connToPlayerId.set(conn, msg.playerId);
      }

      const assignedTeam: TeamId | null =
        this.gameMode === 'team' ? this.pickBalancedTeam() : null;
      const colorIdx = this.hostPlayers.size % PLAYER_COLORS.length;
      const spawn = this.pickSpawnForPlayer(msg.playerId, assignedTeam);
      const newPlayer: HostInternalPlayer = {
        id: msg.playerId,
        name: msg.name.trim().slice(0, 16) || 'Player',
        color: assignedTeam ? TEAM_COLORS[assignedTeam] : PLAYER_COLORS[colorIdx],
        team: assignedTeam,
        isHost: false,
        kills: 0,
        deaths: 0,
        hp: MAX_HP,
        shield: MAX_SHIELD,
        medkits: INITIAL_MEDKITS,
        alive: true,
        invulnerable: false,
        inArmory: true,
        weaponId: 'm4',
        suppressed: false,
        sliding: false,
        crouching: false,
        x: spawn.x,
        y: spawn.y,
        z: spawn.z,
        yaw: spawn.yaw,
        pitch: 0,
        respawnAt: null,
        lastDamagedAt: 0,
        invulnerableUntil: 0,
        hasDeployed: false,
        hasUsedCardRevive: false,
        eliminated: false,
        healRemaining: 0,
        healTimeLeft: 0,
      };
      this.hostPlayers.set(msg.playerId, newPlayer);

      const snapshot = this.buildHostSnapshot();
      const ack: WireMessage = {
        type: 'join_ack',
        ok: true,
        assignedSpawn: spawn,
        snapshot,
      };
      if (via === 'webrtc' && conn?.open) conn.send(ack);
      else if (this.bc) {
        this.bc.postMessage({ target: msg.playerId, fromId: this.localPlayerId, msg: ack });
      }
      this.broadcastSnapshot();
      this.publishListing();
      return;
    }

    if (msg.type === 'switch_team') {
      if (this.gameMode !== 'team') return;
      const p = this.hostPlayers.get(msg.playerId);
      if (!p || !p.alive || p.eliminated) return;
      const nextTeam: TeamId = p.team === 'red' ? 'blue' : 'red';
      p.team = nextTeam;
      p.color = TEAM_COLORS[nextTeam];
      const sp = this.pickSpawnForPlayer(p.id, nextTeam);
      p.x = sp.x;
      p.y = sp.y;
      p.z = sp.z;
      p.yaw = sp.yaw;
      this.sendToPlayer(p.id, { type: 'respawn', playerId: p.id, spawn: sp });
      this.broadcastSnapshot();
      return;
    }

    if (msg.type === 'use_medkit') {
      if (this.winnerId !== null) return;
      const p = this.hostPlayers.get(msg.playerId);
      if (!p || !p.alive || p.inArmory || p.medkits <= 0) return;
      if (p.hp >= MAX_HP && p.shield >= MAX_SHIELD) return;
      p.medkits -= 1;
      p.healRemaining += MEDKIT_HEAL_AMOUNT;
      p.healTimeLeft = MEDKIT_HEAL_DURATION_SEC;
      this.broadcastSnapshot();
      return;
    }

    if (msg.type === 'pose') {
      const p = this.hostPlayers.get(msg.playerId);
      if (!p) return;
      const discreteChanged =
        p.weaponId !== msg.pose.weaponId ||
        p.suppressed !== msg.pose.suppressed ||
        p.inArmory !== msg.pose.inArmory;
      if (p.alive) {
        p.x = msg.pose.x;
        p.y = msg.pose.y;
        p.z = msg.pose.z;
        p.yaw = msg.pose.yaw;
        p.pitch = msg.pose.pitch;
        p.weaponId = msg.pose.weaponId;
        p.suppressed = msg.pose.suppressed;
        p.sliding = msg.pose.sliding;
        p.crouching = Boolean(msg.pose.crouching);
        p.inArmory = msg.pose.inArmory;
        p.flashlight = Boolean(msg.pose.flashlight);
      }

      let invulnActivated = false;
      if (p.alive && !p.hasDeployed && !p.inArmory) {
        p.hasDeployed = true;
        p.invulnerableUntil = Date.now() + RESPAWN_INVULN_MS;
        p.invulnerable = true;
        invulnActivated = true;
        this.sendToPlayer(p.id, {
          type: 'spawn_invuln',
          playerId: p.id,
          durationMs: RESPAWN_INVULN_MS,
        });
      }

      if (discreteChanged || invulnActivated) {
        this.broadcastSnapshot();
      }
      return;
    }

    if (msg.type === 'ping') {
      const sender = this.hostPlayers.get(msg.playerId);
      if (!sender) return;
      const relayMsg: WireMessage = {
        type: 'ping',
        id: msg.id,
        playerId: sender.id,
        kind: msg.kind,
        x: msg.x,
        y: msg.y,
        z: msg.z,
        senderName: sender.name,
        team: sender.team,
        durationMs: 10000,
      };
      if (this.gameMode === 'team' && sender.team) {
        for (const tp of this.hostPlayers.values()) {
          if (tp.team !== sender.team || tp.id === sender.id) continue;
          if (tp.id === this.localPlayerId) {
            this.callbacks.onRemotePing?.({
              id: relayMsg.id,
              senderId: sender.id,
              senderName: sender.name,
              team: sender.team,
              kind: relayMsg.kind,
              x: relayMsg.x,
              y: relayMsg.y,
              z: relayMsg.z,
              durationMs: 10000,
            });
          } else {
            this.sendToPlayer(tp.id, relayMsg);
          }
        }
      }
      return;
    }

    if (msg.type === 'shot') {
      this.broadcastMessage(msg, msg.playerId);
      if (msg.playerId !== this.localPlayerId) {
        this.callbacks.onRemoteShot({
          shooterId: msg.playerId,
          weaponId: msg.weaponId,
          suppressed: msg.suppressed,
          hitPoint: msg.hitPoint,
        });
      }
      return;
    }

    if (msg.type === 'throw_tactical') {
      this.broadcastMessage(msg, msg.playerId);
      if (msg.playerId !== this.localPlayerId) {
        this.callbacks.onRemoteTactical?.({
          throwerId: msg.playerId,
          tacticalId: msg.tacticalId,
          origin: msg.origin,
          velocity: msg.velocity,
        });
      }
      return;
    }

    if (msg.type === 'tactical_hit_claim') {
      if (this.winnerId !== null) return;
      const attacker = this.hostPlayers.get(msg.attackerId);
      const target = this.hostPlayers.get(msg.targetId);
      if (!attacker || !target || !target.alive || target.inArmory) return;
      if (Date.now() < target.invulnerableUntil) return;

      const dmg = Math.max(1, Math.min(82, Math.round(msg.damage)));

      if (
        this.gameMode === 'team' &&
        attacker.team &&
        attacker.team === target.team &&
        attacker.id !== target.id
      ) {
        return;
      }

      const { hitShield, shieldBroken } = this.applyDamageLegacy(target, dmg);
      const isKill = target.hp <= 0;

      this.sendToPlayer(attacker.id, {
        type: 'hit_feedback',
        attackerId: attacker.id,
        targetId: target.id,
        headshot: false,
        kill: isKill,
        damage: dmg,
        hitShield,
        shieldBroken,
      });

      this.sendToPlayer(target.id, {
        type: 'damage_taken',
        targetId: target.id,
        attackerName: attacker.name,
        hp: Math.ceil(target.hp),
        shield: Math.ceil(target.shield),
      });

      if (isKill) {
        this.applyKillScoring(attacker, target, attacker.weaponId, false, msg.tacticalId);
      }

      this.broadcastSnapshot();
      return;
    }

    if (msg.type === 'hit_claim') {
      if (this.winnerId !== null) return;
      const attacker = this.hostPlayers.get(msg.attackerId);
      const target = this.hostPlayers.get(msg.targetId);
      if (!attacker || !target || !attacker.alive || !target.alive || target.inArmory) return;
      if (Date.now() < target.invulnerableUntil) return;

      const dmgSpec = WEAPON_DAMAGE[msg.weaponId];
      const maxPellets = WEAPONS[msg.weaponId]?.pellets ?? 1;
      const bodyHits = Math.max(0, Math.min(maxPellets, msg.bodyHits ?? (msg.headshot ? 0 : 1)));
      const headHits = Math.max(
        0,
        Math.min(maxPellets - bodyHits, msg.headHits ?? (msg.headshot ? 1 : 0))
      );

      const isShotgunWeapon =
        msg.weaponId === 'm870' ||
        msg.weaponId === 'mossberg500' ||
        msg.weaponId === 'ithaca37' ||
        msg.weaponId === 'benelli_m4';
      const isSpecialHeadshot = isShotgunWeapon && headHits > 0;
      const rawDmg = bodyHits * dmgSpec.body + headHits * dmgSpec.head;
      if (!isSpecialHeadshot && rawDmg <= 0) return;

      if (
        this.gameMode === 'team' &&
        attacker.team &&
        attacker.team === target.team &&
        attacker.id !== target.id
      ) {
        return;
      }

      let hitShield = false;
      let shieldBroken = false;
      let reportedDmg = rawDmg;
      if (isSpecialHeadshot) {
        const prevShield = target.shield;
        hitShield = prevShield > 0;
        shieldBroken = hitShield;
        target.shield = 0;
        target.lastDamagedAt = Date.now();
        const hpDmg = Math.round(MAX_HP * 0.8);
        target.hp = Math.max(0, target.hp - hpDmg);
        reportedDmg = Math.round(prevShield + hpDmg);
      } else {
        const res = this.applyDamageLegacy(target, rawDmg);
        hitShield = res.hitShield;
        shieldBroken = res.shieldBroken;
      }

      const isKill = target.hp <= 0;

      this.sendToPlayer(attacker.id, {
        type: 'hit_feedback',
        attackerId: attacker.id,
        targetId: target.id,
        headshot: msg.headshot,
        kill: isKill,
        damage: reportedDmg,
        hitShield,
        shieldBroken,
      });

      this.sendToPlayer(target.id, {
        type: 'damage_taken',
        targetId: target.id,
        attackerName: attacker.name,
        hp: Math.ceil(target.hp),
        shield: Math.ceil(target.shield),
      });

      if (isKill) {
        this.applyKillScoring(attacker, target, msg.weaponId, msg.headshot);
      }

      this.broadcastSnapshot();
      return;
    }

    if (msg.type === 'leave') {
      const leavingTeam = this.hostPlayers.get(msg.playerId)?.team ?? null;
      this.hostPlayers.delete(msg.playerId);
      this.rebootCards = this.rebootCards.filter((c) => c.ownerId !== msg.playerId);
      this.checkTeamWipe(leavingTeam);
      const poseConnToDrop = this.hostPoseConnections.get(msg.playerId);
      if (poseConnToDrop) {
        this.hostPoseConnections.delete(msg.playerId);
        poseConnToDrop.close();
      }
      const connToDrop = this.hostConnections.get(msg.playerId);
      if (connToDrop) {
        this.hostConnections.delete(msg.playerId);
        this.connToPlayerId.delete(connToDrop);
        connToDrop.close();
      }
      this.broadcastSnapshot();
      this.publishListing();
    }
  }

  private async initGuest(): Promise<void> {
    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(PEER_PREFIX + this.roomCode);
    }

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const fail = (message: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        roomDirectory.reportStaleRoom(this.roomCode);
        this.dispose();
        reject(new Error(message));
      };
      const succeed = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        resolve();
      };

      const timeout = window.setTimeout(() => {
        fail('ルームが見つかりません。ホストが終了したか、接続を確認してください。');
      }, 9000);

      // 1. Try local BroadcastChannel first / in parallel for same-origin tabs
      if (this.bc) {
        this.bc.onmessage = (ev: MessageEvent) => {
          const packet = ev.data as { target?: string; fromId?: string; msg?: WireMessage };
          if (!packet || packet.fromId === this.localPlayerId || !packet.msg) return;
          if (
            packet.target &&
            packet.target !== 'all' &&
            packet.target !== this.localPlayerId
          ) {
            return;
          }
          if (packet.msg.type === 'join_ack') {
            if (!packet.msg.ok) {
              fail(packet.msg.error || 'ルームへの参加に失敗しました。');
              return;
            }
            if (!this.guestConnected) {
              this.guestConnected = true;
              this.transport = 'local';
              if (this.guestConn) {
                this.guestConn.close();
                this.guestConn = null;
              }
              if (packet.msg.snapshot) {
                const snap: RoomSnapshot = {
                  ...packet.msg.snapshot,
                  isHost: false,
                  localPlayerId: this.localPlayerId,
                  transport: 'local',
                };
                this.latestSnapshot = snap;
                this.callbacks.onSnapshot(snap);
              }
              if (packet.msg.assignedSpawn) {
                this.callbacks.onSpawn(packet.msg.assignedSpawn);
              }
              succeed();
            }
            return;
          }
          if (this.transport === 'local') {
            this.handleGuestWireMessage(packet.msg);
          }
        };

        this.bc.postMessage({
          target: 'host',
          fromId: this.localPlayerId,
          msg: {
            type: 'join_req',
            playerId: this.localPlayerId,
            name: this.username,
          } satisfies WireMessage,
        });
      }

      // 2. PeerJS WebRTC Guest connection
      const peer = createSharedPeer();
      this.peer = peer;

      peer.on('open', () => {
        if (this.guestConnected || this.disposed) return;
        const conn = peer.connect(PEER_PREFIX + this.roomCode, { reliable: true });
        this.guestConn = conn;

        conn.on('open', () => {
          if (this.guestConnected) {
            conn.close();
            return;
          }
          conn.send({
            type: 'join_req',
            playerId: this.localPlayerId,
            name: this.username,
          } satisfies WireMessage);
        });

        conn.on('data', (raw) => {
          const msg = raw as WireMessage;
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'join_ack') {
            if (!msg.ok) {
              fail(msg.error || 'ルームへの参加に失敗しました。');
              return;
            }
            this.guestConnected = true;
            this.transport = 'webrtc';
            if (msg.snapshot) {
              const snap: RoomSnapshot = {
                ...msg.snapshot,
                isHost: false,
                localPlayerId: this.localPlayerId,
                transport: 'webrtc',
              };
              this.latestSnapshot = snap;
              this.callbacks.onSnapshot(snap);
            }
              if (msg.assignedSpawn) {
                this.callbacks.onSpawn(msg.assignedSpawn);
              }
              if (!this.guestPoseConn) {
                const poseConn = peer.connect(PEER_PREFIX + this.roomCode, {
                  reliable: false,
                  serialization: 'json',
                  metadata: { channel: 'pose' },
                });
                this.guestPoseConn = poseConn;
                poseConn.on('open', () => {
                  if (this.disposed || !this.guestConnected) {
                    poseConn.close();
                    return;
                  }
                  poseConn.send({
                    type: 'pose_hello',
                    playerId: this.localPlayerId,
                  } satisfies WireMessage);
                });
                poseConn.on('data', (rawPose) => {
                  const pMsg = rawPose as WireMessage;
                  if (pMsg && typeof pMsg === 'object' && pMsg.type === 'poses') {
                    this.handleGuestWireMessage(pMsg);
                  }
                });
                poseConn.on('close', () => {
                  if (this.guestPoseConn === poseConn) this.guestPoseConn = null;
                });
                poseConn.on('error', () => {
                  if (this.guestPoseConn === poseConn) this.guestPoseConn = null;
                });
              }
              succeed();
              return;
            }
            this.handleGuestWireMessage(msg);
          });

          conn.on('close', () => {
            if (!this.disposed && settled) {
              this.callbacks.onError('ホストとの接続が切断されました。');
            }
          });
      });

      peer.on('error', (err) => {
        if (err.type === 'peer-unavailable') {
          window.setTimeout(() => {
            if (!this.guestConnected) {
              fail('指定されたルームが見つかりません。ホストが終了した可能性があります。');
            }
          }, 600);
        }
      });
    });
  }

  private handleLocalMessage(msg: WireMessage): void {
    if (msg.type === 'hit_feedback' && msg.attackerId === this.localPlayerId) {
      this.callbacks.onHitFeedback({
        targetId: msg.targetId,
        headshot: msg.headshot,
        kill: msg.kill,
        damage: msg.damage ?? 0,
        hitShield: msg.hitShield,
        shieldBroken: msg.shieldBroken,
      });
    } else if (msg.type === 'damage_taken' && msg.targetId === this.localPlayerId) {
      this.callbacks.onDamageTaken(msg.hp, msg.shield ?? 0, msg.attackerName);
      if (msg.hp <= 0) {
        const activeMode = this.latestSnapshot?.gameMode ?? this.gameMode;
        this.callbacks.onKilled(msg.attackerName, activeMode === 'team' ? 0 : Date.now() + 3000);
      }
    } else if (msg.type === 'respawn' && msg.playerId === this.localPlayerId) {
      this.callbacks.onSpawn(msg.spawn);
    } else if (msg.type === 'medkit_pickup' && msg.playerId === this.localPlayerId) {
      this.callbacks.onMedkitPickup?.(msg.count, msg.totalMedkits);
    } else if (msg.type === 'card_revive') {
      this.callbacks.onCardRevive?.({
        ownerId: msg.ownerId,
        ownerName: msg.ownerName,
        saviorName: msg.saviorName,
      });
    } else if (msg.type === 'spawn_invuln' && msg.playerId === this.localPlayerId) {
      this.callbacks.onInvulnerableStart?.(msg.durationMs);
    }
  }

  private handleGuestWireMessage(msg: WireMessage): void {
    if (this.disposed) return;

    if (msg.type === 'poses') {
      this.callbacks.onRemotePoses?.(msg.poses);
      return;
    }

    if (msg.type === 'snapshot') {
      const snap: RoomSnapshot = {
        ...msg.snapshot,
        isHost: false,
        localPlayerId: this.localPlayerId,
        transport: this.transport,
      };
      this.latestSnapshot = snap;
      this.callbacks.onSnapshot(snap);
      return;
    }

    if (msg.type === 'shot' && msg.playerId !== this.localPlayerId) {
      this.callbacks.onRemoteShot({
        shooterId: msg.playerId,
        weaponId: msg.weaponId,
        suppressed: msg.suppressed,
        hitPoint: msg.hitPoint,
      });
      return;
    }

    if (msg.type === 'throw_tactical' && msg.playerId !== this.localPlayerId) {
      this.callbacks.onRemoteTactical?.({
        throwerId: msg.playerId,
        tacticalId: msg.tacticalId,
        origin: msg.origin,
        velocity: msg.velocity,
      });
      return;
    }

    if (msg.type === 'ping' && msg.playerId !== this.localPlayerId) {
      this.callbacks.onRemotePing?.({
        id: msg.id,
        senderId: msg.playerId,
        senderName: msg.senderName ?? '味方',
        team: msg.team ?? null,
        kind: msg.kind,
        x: msg.x,
        y: msg.y,
        z: msg.z,
        durationMs: msg.durationMs ?? 10000,
      });
      return;
    }

    if (msg.type === 'rematch') {
      const sp = msg.spawns[this.localPlayerId];
      if (sp) this.callbacks.onSpawn(sp);
      return;
    }

    this.handleLocalMessage(msg);
  }

  private sendToHost(msg: WireMessage): void {
    if (this.isHost) {
      this.handleHostMessage(msg, 'local');
      return;
    }
    if (this.transport === 'webrtc' && this.guestConn?.open) {
      this.guestConn.send(msg);
    } else if (this.transport === 'local' && this.bc) {
      this.bc.postMessage({ target: 'host', fromId: this.localPlayerId, msg });
    }
  }

  public sendPose(pose: LocalPoseUpdate): void {
    const msg: WireMessage = { type: 'pose', playerId: this.localPlayerId, pose };
    if (!this.isHost && this.transport === 'webrtc' && this.guestPoseConn?.open) {
      this.guestPoseConn.send(msg);
      return;
    }
    this.sendToHost(msg);
  }

  public sendSwitchTeam(): void {
    this.sendToHost({ type: 'switch_team', playerId: this.localPlayerId });
  }

  public sendShot(weaponId: WeaponId, suppressed: boolean, hitPoint: [number, number, number]): void {
    this.sendToHost({
      type: 'shot',
      playerId: this.localPlayerId,
      weaponId,
      suppressed,
      hitPoint,
    });
  }

  public sendHitClaim(
    targetId: string,
    weaponId: WeaponId,
    headshot: boolean,
    bodyHits = headshot ? 0 : 1,
    headHits = headshot ? 1 : 0
  ): void {
    this.sendToHost({
      type: 'hit_claim',
      attackerId: this.localPlayerId,
      targetId,
      weaponId,
      headshot,
      bodyHits,
      headHits,
    });
  }

  public sendTacticalThrow(
    tacticalId: TacticalId,
    origin: [number, number, number],
    velocity: [number, number, number]
  ): void {
    this.sendToHost({
      type: 'throw_tactical',
      playerId: this.localPlayerId,
      tacticalId,
      origin,
      velocity,
    });
  }

  public sendTacticalHitClaim(targetId: string, tacticalId: TacticalId, damage: number): void {
    this.sendToHost({
      type: 'tactical_hit_claim',
      attackerId: this.localPlayerId,
      targetId,
      tacticalId,
      damage,
    });
  }

  public sendUseMedkit(): void {
    this.sendToHost({
      type: 'use_medkit',
      playerId: this.localPlayerId,
    });
  }

  public sendPing(id: string, kind: PingKind, x: number, y: number, z: number): void {
    this.sendToHost({
      type: 'ping',
      id,
      playerId: this.localPlayerId,
      kind,
      x,
      y,
      z,
    });
  }

  public setStageAsHost(stageId: StageId): void {
    if (!this.isHost || this.stageId === stageId) return;
    this.stageId = stageId;
    this.medkitDrops = [];
    this.rebootCards = [];
    const now = Date.now();
    const spawns: Record<string, SpawnPoint> = {};
    for (const p of this.hostPlayers.values()) {
      const sp = this.pickSpawnForPlayer(p.id, p.team);
      p.x = sp.x;
      p.y = sp.y;
      p.z = sp.z;
      p.yaw = sp.yaw;
      p.hp = MAX_HP;
      p.shield = MAX_SHIELD;
      p.medkits = INITIAL_MEDKITS;
      p.healRemaining = 0;
      p.healTimeLeft = 0;
      p.lastDamagedAt = 0;
      p.alive = true;
      p.respawnAt = null;
      p.hasUsedCardRevive = false;
      p.eliminated = false;
      p.hasDeployed = !p.inArmory;
      p.invulnerableUntil = p.inArmory ? 0 : now + RESPAWN_INVULN_MS;
      p.invulnerable = !p.inArmory;
      spawns[p.id] = sp;
      if (!p.inArmory) {
        this.sendToPlayer(p.id, {
          type: 'spawn_invuln',
          playerId: p.id,
          durationMs: RESPAWN_INVULN_MS,
        });
      }
    }
    this.broadcastMessage({ type: 'rematch', spawns }, this.localPlayerId);
    const localSp = spawns[this.localPlayerId];
    if (localSp) this.callbacks.onSpawn(localSp);
    this.broadcastSnapshot();
    this.publishListing();
  }

  public setTimeOfDayAsHost(timeOfDay: TimeOfDay): void {
    if (!this.isHost || this.timeOfDay === timeOfDay) return;
    this.timeOfDay = timeOfDay;
    this.broadcastSnapshot();
    this.publishListing();
  }

  public requestRematchAsHost(): void {
    if (!this.isHost) return;

    this.winnerId = null;
    this.winnerName = null;
    this.winnerTeam = null;
    this.teamScores = { red: 0, blue: 0 };
    this.killFeed = [];
    this.medkitDrops = [];
    this.rebootCards = [];
    const now = Date.now();
    const spawns: Record<string, SpawnPoint> = {};
    for (const p of this.hostPlayers.values()) {
      p.kills = 0;
      p.deaths = 0;
      p.hp = MAX_HP;
      p.shield = MAX_SHIELD;
      p.medkits = INITIAL_MEDKITS;
      p.healRemaining = 0;
      p.healTimeLeft = 0;
      p.lastDamagedAt = 0;
      p.alive = true;
      p.respawnAt = null;
      p.hasUsedCardRevive = false;
      p.eliminated = false;
      p.hasDeployed = !p.inArmory;
      p.invulnerableUntil = p.inArmory ? 0 : now + RESPAWN_INVULN_MS;
      p.invulnerable = !p.inArmory;
      const sp = this.pickSpawnForPlayer(p.id, p.team);
      p.x = sp.x;
      p.y = sp.y;
      p.z = sp.z;
      p.yaw = sp.yaw;
      spawns[p.id] = sp;
      if (!p.inArmory) {
        this.sendToPlayer(p.id, {
          type: 'spawn_invuln',
          playerId: p.id,
          durationMs: RESPAWN_INVULN_MS,
        });
      }
    }
    this.broadcastMessage({ type: 'rematch', spawns }, this.localPlayerId);
    const localSp = spawns[this.localPlayerId];
    if (localSp) this.callbacks.onSpawn(localSp);
    this.broadcastSnapshot();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.tickHandle !== null) {
      clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
    if (this.isHost) {
      roomDirectory.unpublishHostRoom(this.roomCode);
    } else {
      this.sendToHost({ type: 'leave', playerId: this.localPlayerId });
    }
    if (this.guestPoseConn) {
      this.guestPoseConn.close();
      this.guestPoseConn = null;
    }
    if (this.guestConn) {
      this.guestConn.close();
      this.guestConn = null;
    }
    for (const conn of this.hostPoseConnections.values()) {
      conn.close();
    }
    this.hostPoseConnections.clear();
    for (const conn of this.hostConnections.values()) {
      conn.close();
    }
    this.hostConnections.clear();
    this.connToPlayerId.clear();
    if (this.bc) {
      this.bc.close();
      this.bc = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}
