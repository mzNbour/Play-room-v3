import {
  AlertTriangle,
  Crown,
  Eye,
  Flashlight,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Skull,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { HudControlId, HudControlPlacement, HudLayoutMap } from '../game/hudLayout';
import type { HudSnapshot, MinimapFrameData, WeaponId } from '../game/types';
import { TACTICALS, WEAPONS } from '../game/weaponsData';
import { Minimap } from './Minimap';
import { MobileControls } from './MobileControls';
import {
  MedkitRealisticIcon,
  TacticalRealisticIcon,
  WeaponSilhouette,
} from './WeaponSilhouette';

interface HUDProps {
  hud: HudSnapshot;
  weaponThumbnails: Partial<Record<WeaponId, string>>;
  mobileControlsEnabled: boolean;
  sensitivity: number;
  muted: boolean;
  hudLayout: HudLayoutMap;
  editingLayout: boolean;
  selectedControlId: HudControlId;
  onSelectControlId: (id: HudControlId) => void;
  onUpdateControlPlacement: (id: HudControlId, patch: Partial<HudControlPlacement>) => void;
  onResetHudLayout: () => void;
  onSetEditingLayout: (editing: boolean) => void;
  onSensitivityChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleMobileControls: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onSelectTacticalSlot: () => void;
  onMobileMove: (strafe: number, forward: number) => void;
  onMobileLookDelta: (dx: number, dy: number) => void;
  onMobileFiringChange: (firing: boolean, fromTouch?: boolean) => void;
  onMobileToggleAim: () => void;
  onMobileJump: () => void;
  onMobileSlide: () => void;
  onMobileCrouch: () => void;
  onMobileReload: () => void;
  onToggleFireMode?: () => void;
  onUseMedkit?: () => void;
  onPing?: () => void;
  onToggleFlashlight?: () => void;
  onCycleScopeVision?: () => void;
  onCycleSpectator?: () => void;
  onRematch?: () => void;
  onReturnToArmory?: () => void;
  onOpenMapSelect?: () => void;
  onLeaveRoom?: () => void;
  getMinimapData: () => MinimapFrameData | null;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function HUD({
  hud,
  weaponThumbnails,
  mobileControlsEnabled,
  sensitivity,
  muted,
  hudLayout,
  editingLayout,
  selectedControlId,
  onSelectControlId,
  onUpdateControlPlacement,
  onResetHudLayout,
  onSetEditingLayout,
  onSensitivityChange,
  onToggleMute,
  onToggleMobileControls,
  onSelectWeapon,
  onSelectTacticalSlot,
  onMobileMove,
  onMobileLookDelta,
  onMobileFiringChange,
  onMobileToggleAim,
  onMobileJump,
  onMobileSlide,
  onMobileCrouch,
  onMobileReload,
  onToggleFireMode,
  onUseMedkit,
  onPing,
  onToggleFlashlight,
  onCycleScopeVision,
  onCycleSpectator,
  onRematch,
  onReturnToArmory,
  onOpenMapSelect,
  onLeaveRoom,
  getMinimapData,
}: HUDProps) {
  const barDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);
  const barTouchTapRef = useRef<number>(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showLiveScoreboard, setShowLiveScoreboard] = useState(false);
  const [scoreboardTab, setScoreboardTab] = useState<'scoreboard' | 'summary'>('scoreboard');

  const hasActiveCards = Boolean(
    hud.room?.gameMode === 'team' &&
      !hud.room.winnerId &&
      (hud.room.rebootCards?.length ?? 0) > 0
  );

  useEffect(() => {
    if (!hasActiveCards) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 100);
    return () => window.clearInterval(id);
  }, [hasActiveCards]);

  useEffect(() => {
    if (hud.viewMode !== 'fps' || !hud.room || hud.room.winnerId) {
      setShowLiveScoreboard(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyV' && !e.repeat) {
        setShowLiveScoreboard((prev) => !prev);
      } else if (e.code === 'Escape') {
        setShowLiveScoreboard(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.viewMode, hud.room]);

  if (hud.viewMode !== 'fps') {
    return null;
  }

  const spec = WEAPONS[hud.weaponId];
  const fireModeLabel =
    hud.fireMode === 'auto'
      ? 'AUTO'
      : hud.fireMode === 'semi'
        ? 'SEMI'
        : hud.fireMode === 'bolt'
          ? 'BOLT'
          : 'PUMP';
  const gapPx = Math.round(6 + hud.spreadAngle * 420);

  const isHighZoomOptic = hud.loadout.optic === 'acog' || hud.loadout.optic === 'sniper';
  const vignetteStrength =
    isHighZoomOptic && hud.adsBlend > 0.72
      ? Math.min(1, (hud.adsBlend - 0.72) / 0.28)
      : 0;
  const scopeVisionBlend =
    hud.alive && hud.scopeVisionMode !== 'normal' && hud.adsBlend > 0.35
      ? Math.min(1, (hud.adsBlend - 0.35) / 0.25)
      : 0;
  const visionLabel =
    hud.scopeVisionMode === 'nv'
      ? '暗視 NV'
      : hud.scopeVisionMode === 'thermal'
        ? 'サーモ THM'
        : '通常';

  const room = hud.room;
  const isTeamMode = room?.gameMode === 'team';
  const sortedPlayers = room
    ? [...room.players].sort(
        (a, b) =>
          (isTeamMode ? Number(b.alive) - Number(a.alive) : 0) ||
          b.kills - a.kills ||
          a.deaths - b.deaths
      )
    : [];

  const localPlayer = room?.players.find((p) => p.id === room.localPlayerId) ?? null;
  const localTeam = localPlayer?.team ?? null;
  const spectatePlayer =
    !hud.alive && isTeamMode && hud.spectatingPlayerId
      ? room?.players.find((p) => p.id === hud.spectatingPlayerId) ?? null
      : null;

  const activeRebootCards = room?.rebootCards ?? [];
  const localCard = activeRebootCards.find((c) => c.ownerId === room?.localPlayerId) ?? null;
  const allyCardsToRescue =
    hud.alive && isTeamMode && localTeam
      ? activeRebootCards.filter((c) => c.team === localTeam && c.ownerId !== room?.localPlayerId)
      : [];

  const redPlayers = isTeamMode ? room!.players.filter((p) => p.team === 'red') : [];
  const bluePlayers = isTeamMode ? room!.players.filter((p) => p.team === 'blue') : [];
  const redAliveCount = redPlayers.filter((p) => p.alive).length;
  const blueAliveCount = bluePlayers.filter((p) => p.alive).length;

  const isLocalAlly = (p: NonNullable<HudSnapshot['room']>['players'][number]): boolean => {
    if (isTeamMode) {
      if (localTeam) return p.team === localTeam;
      return p.team === 'blue';
    }
    return p.id === room?.localPlayerId;
  };

  const allyScoreboardRows = sortedPlayers.filter((p) => isLocalAlly(p));
  const allyTeammates = isTeamMode
    ? allyScoreboardRows.filter((p) => p.id !== room?.localPlayerId)
    : [];
  const enemyScoreboardRows = sortedPlayers.filter((p) => !isLocalAlly(p));
  const orderedScoreboardRows = [...allyScoreboardRows, ...enemyScoreboardRows];

  const allyMatchScore = isTeamMode
    ? localTeam === 'red'
      ? room?.teamScores.red ?? 0
      : room?.teamScores.blue ?? 0
    : localPlayer?.kills ?? 0;
  const enemyMatchScore = isTeamMode
    ? localTeam === 'red'
      ? room?.teamScores.blue ?? 0
      : room?.teamScores.red ?? 0
    : Math.max(0, ...enemyScoreboardRows.map((p) => p.kills));

  const didLocalWin = room?.winnerId
    ? isTeamMode
      ? localTeam
        ? room.winnerTeam === localTeam
        : room.winnerTeam === 'blue'
      : room.winnerId === room.localPlayerId
    : false;

  const displayHp = spectatePlayer ? spectatePlayer.hp : hud.hp;
  const displayShield = spectatePlayer ? spectatePlayer.shield : hud.shield;

  const weaponBarPlacement = hudLayout.weaponBar;
  const tacticalSpec = TACTICALS[hud.equippedTactical];
  const canUseMedkit =
    hud.alive &&
    hud.medkits > 0 &&
    (hud.hp < 100 || hud.shield < hud.maxShield);

  const showCrosshair =
    hud.alive &&
    !editingLayout &&
    (hud.isPointerLocked || mobileControlsEnabled) &&
    !hud.isAiming &&
    hud.adsBlend < 0.25 &&
    !hud.isInspecting;

  return (
    <>
      {/* Subtle outer-edge peripheral vignette when scoped in with 4x/8x optics */}
      {vignetteStrength > 0 && scopeVisionBlend <= 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-[5]"
          style={{
            opacity: vignetteStrength,
            background:
              'radial-gradient(circle at center, transparent 36%, rgba(9, 10, 14, 0.58) 62%, rgba(5, 6, 9, 0.94) 88%)',
          }}
        />
      )}

      {/* Night Vision (NV) Scope Optical Overlay */}
      {scopeVisionBlend > 0 && hud.scopeVisionMode === 'nv' && (
        <div
          className="pointer-events-none fixed inset-0 z-[6]"
          style={{ opacity: scopeVisionBlend }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at center, rgba(36, 255, 118, 0.14) 0%, rgba(12, 92, 42, 0.28) 46%, rgba(1, 14, 6, 0.92) 72%, rgba(0, 4, 2, 0.98) 100%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(16, 255, 110, 0.18) 0px, rgba(16, 255, 110, 0.18) 1px, transparent 1px, transparent 3px)',
            }}
          />
          {/* Illuminated NV mil-dot crosshair */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <div className="absolute w-36 h-[1px] bg-emerald-300/65" />
              <div className="absolute h-36 w-[1px] bg-emerald-300/65" />
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-200 shadow-[0_0_8px_#4ade80]" />
              <div className="absolute -bottom-8 text-[10px] font-mono-tabular font-bold tracking-widest text-emerald-200/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                NV 暗視
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Thermal (THM) Scope Optical Overlay */}
      {scopeVisionBlend > 0 && hud.scopeVisionMode === 'thermal' && (
        <div
          className="pointer-events-none fixed inset-0 z-[6]"
          style={{ opacity: scopeVisionBlend }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at center, rgba(120, 165, 225, 0.08) 0%, rgba(16, 28, 52, 0.34) 48%, rgba(3, 6, 14, 0.94) 72%, rgba(1, 2, 6, 0.99) 100%)',
            }}
          />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <div className="absolute w-40 h-[1px] bg-amber-100/60" />
              <div className="absolute h-40 w-[1px] bg-amber-100/60" />
              <div className="w-6 h-6 border border-amber-200/70" />
              <div className="w-1 h-1 rounded-full bg-white shadow-[0_0_6px_#fbbf24]" />
              <div className="absolute -bottom-8 text-[10px] font-mono-tabular font-bold tracking-widest text-amber-200/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                THM サーモ
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Projected 3D Ally Warning / Enemy Ping Markers */}
      {hud.activePings.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[12] overflow-hidden">
          {hud.activePings.map((ping) => {
            const isEnemy = ping.kind === 'enemy';
            const distLabel = `${Math.max(1, Math.round(ping.distance))}m`;
            const fadeOpacity = Math.max(0.48, Math.min(1, ping.remainingFrac * 1.4));

            if (!ping.onScreen) {
              const fillColor = isEnemy ? '#d94854' : '#f59e0b';
              return (
                <div
                  key={ping.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 select-none"
                  style={{
                    left: `${ping.screenX}%`,
                    top: `${ping.screenY}%`,
                    opacity: fadeOpacity,
                  }}
                >
                  <div
                    className={`relative flex items-center justify-center w-9 h-9 ${isEnemy ? 'animate-pulse' : ''}`}
                    style={{
                      transform: `rotate(${ping.arrowAngleDeg}deg)`,
                      filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.9))',
                    }}
                  >
                    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
                      <path
                        d="M16 2 L28 24 L16 18 L4 24 Z"
                        fill={fillColor}
                        stroke="#ffffff"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div
                    className={`px-1.5 py-[1px] rounded-[2px] text-[10px] font-mono-tabular font-bold leading-tight whitespace-nowrap shadow-[0_1px_4px_rgba(0,0,0,0.9)] ${
                      isEnemy ? 'bg-[#d94854]/95 text-white' : 'bg-[#161e27]/92 text-amber-300'
                    }`}
                  >
                    {isEnemy ? '敵' : '警告'} {distLabel}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={ping.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 select-none"
                style={{
                  left: `${ping.screenX}%`,
                  top: `${ping.screenY}%`,
                  opacity: fadeOpacity,
                }}
              >
                <div
                  className={`flex items-center justify-center w-6 h-6 rounded-[3px] rotate-45 border shadow-[0_2px_10px_rgba(0,0,0,0.85)] ${
                    isEnemy
                      ? 'bg-[#d94854]/95 border-white text-white animate-pulse'
                      : 'bg-[#d49a2a]/95 border-white text-zinc-950'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 -rotate-45" strokeWidth={2.6} />
                </div>
                <div
                  className={`px-1.5 py-[1px] rounded-[2px] text-[10px] font-mono-tabular font-bold leading-tight whitespace-nowrap shadow-[0_1px_4px_rgba(0,0,0,0.9)] ${
                    isEnemy ? 'bg-[#d94854]/90 text-white' : 'bg-[#161e27]/90 text-amber-300'
                  }`}
                >
                  {isEnemy ? '敵' : '警告'} {distLabel}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inside Smoke Cloud Haze Overlay */}
      {hud.smokeBlindAlpha > 0.005 && (
        <div
          className="pointer-events-none fixed inset-0 z-[17]"
          style={{
            backgroundColor: `rgba(202, 212, 224, ${Math.min(0.92, hud.smokeBlindAlpha)})`,
          }}
        />
      )}

      {/* Flashbang Whiteout Overlay */}
      {hud.flashAlpha > 0.005 && (
        <div
          className="pointer-events-none fixed inset-0 z-[18]"
          style={{
            backgroundColor: `rgba(255, 255, 255, ${Math.min(1, hud.flashAlpha)})`,
          }}
        />
      )}

      {/* Red Screen-Edge Damage Vignette */}
      {hud.damageFlashAlpha > 0.004 && (
        <div
          className="pointer-events-none fixed inset-0 z-[16]"
          style={{
            background: `radial-gradient(ellipse at center, transparent 44%, rgba(220, 38, 38, ${0.38 * hud.damageFlashAlpha}) 76%, rgba(185, 28, 28, ${0.86 * hud.damageFlashAlpha}) 100%)`,
            boxShadow: `inset 0 0 ${Math.round(64 * hud.damageFlashAlpha)}px rgba(239, 68, 68, ${0.8 * hud.damageFlashAlpha})`,
          }}
        />
      )}

      {/* Center Dynamic Hip-Fire Crosshair */}
      {showCrosshair &&
        (hud.activeSlotIsTactical ? (
          <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
            <div className="w-5 h-5 rounded-full border border-amber-300/80 flex items-center justify-center">
              <div className="w-1 h-1 rounded-full bg-white" />
            </div>
          </div>
        ) : (
          <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
            <div className="relative w-1 h-1">
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 bg-white/90 rounded-full" />
              <div
                className="absolute left-1/2 -translate-x-1/2 w-[1.5px] h-2.5 bg-white/85"
                style={{ bottom: `${gapPx}px` }}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 w-[1.5px] h-2.5 bg-white/85"
                style={{ top: `${gapPx}px` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 h-[1.5px] w-2.5 bg-white/85"
                style={{ right: `${gapPx}px` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 h-[1.5px] w-2.5 bg-white/85"
                style={{ left: `${gapPx}px` }}
              />
            </div>
          </div>
        ))}

      {/* Center Hitmarker X when hitting an opponent */}
      {hud.hitmarker && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
            <g
              stroke={hud.hitmarker.headshot || hud.hitmarker.kill ? '#f43f5e' : '#ffffff'}
              strokeWidth={hud.hitmarker.headshot ? 2.8 : 2.1}
              strokeLinecap="round"
            >
              <line x1="7" y1="7" x2="14" y2="14" />
              <line x1="29" y1="7" x2="22" y2="14" />
              <line x1="7" y1="29" x2="14" y2="22" />
              <line x1="29" y1="29" x2="22" y2="22" />
            </g>
          </svg>
        </div>
      )}

      {/* Floating Damage Numbers on Hit */}
      {hud.damageNumbers.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[21] overflow-hidden">
          {hud.damageNumbers.map((d) => (
            <div
              key={d.id}
              className="absolute animate-dmg-pop select-none text-center"
              style={{
                left: `calc(${d.xPct}% + ${d.jitterX}px)`,
                top: `${d.yPct}%`,
              }}
            >
              <span
                className={`font-display font-black font-mono-tabular tracking-tight leading-none ${
                  d.kill
                    ? 'text-2xl sm:text-[28px] text-rose-400'
                    : d.headshot
                      ? 'text-xl sm:text-2xl text-amber-300'
                      : d.hitShield
                        ? 'text-lg sm:text-xl text-cyan-300'
                        : 'text-lg sm:text-xl text-white'
                }`}
                style={{
                  textShadow: '0 2px 6px rgba(0, 0, 0, 0.96), 0 0 2px rgba(0, 0, 0, 1)',
                }}
              >
                {d.damage}
              </span>
              {d.shieldBroken && (
                <span
                  className="block text-[9px] sm:text-[10px] font-extrabold tracking-wider text-cyan-200 leading-none mt-0.5"
                  style={{
                    textShadow: '0 1px 4px rgba(0, 0, 0, 0.98)',
                  }}
                >
                  BREAK
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Top-Center Stacked Banners: Live Score Bar + Invulnerability + Reboot Card Alerts */}
      {!editingLayout && (
        <div className="pointer-events-none fixed top-2.5 sm:top-3 left-1/2 -translate-x-1/2 z-[19] flex flex-col items-center gap-1.5">
          {room && !room.winnerId && !(!hud.alive && isTeamMode) && (
            <div className="flex items-center bg-[#131720]/88 border border-white/15 shadow-lg backdrop-blur-xs">
              {isTeamMode ? (
                <>
                  <div className="flex items-center gap-2 px-3 py-1 bg-[#3c6e68]/85 border-r border-white/12">
                    <span className="text-[10px] font-extrabold tracking-wider text-teal-100">
                      ALLY
                    </span>
                    <span className="font-display text-sm font-black font-mono-tabular text-white">
                      {localTeam === 'red' ? redAliveCount : blueAliveCount}
                    </span>
                  </div>
                  <div className="px-3 py-1 flex items-center gap-2 bg-[#161a24]/95">
                    <span className="font-display text-xs font-extrabold font-mono-tabular text-[#4fd1c5]">
                      {allyMatchScore}
                    </span>
                    <span className="text-[10px] font-extrabold tracking-widest text-slate-400">
                      VS
                    </span>
                    <span className="font-display text-xs font-extrabold font-mono-tabular text-rose-400">
                      {enemyMatchScore}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 bg-[#7f3e45]/85 border-l border-white/12">
                    <span className="font-display text-sm font-black font-mono-tabular text-white">
                      {localTeam === 'red' ? blueAliveCount : redAliveCount}
                    </span>
                    <span className="text-[10px] font-extrabold tracking-wider text-rose-100">
                      ENEMY
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-3 px-3.5 py-1">
                  <span className="text-[10px] font-extrabold tracking-wider text-[#4fd1c5]">
                    {room.roomName}
                  </span>
                  <span className="font-display text-xs font-black font-mono-tabular text-white">
                    {allyMatchScore} KILLS
                    {room.scoreLimit > 0 ? ` / ${room.scoreLimit}` : ''}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLiveScoreboard((prev) => !prev);
                }}
                className="pointer-events-auto px-2 py-1 border-l border-white/12 bg-white/5 hover:bg-white/12 text-[10px] font-mono-tabular font-bold text-slate-200 cursor-pointer"
              >
                [V]
              </button>
            </div>
          )}

          {hud.alive && hud.invulnerableRemaining > 0 && (
            <div className="flex items-center gap-2 bg-amber-500/20 border border-amber-300/75 px-3.5 py-1 shadow-lg backdrop-blur-xs">
              <ShieldCheck className="w-4 h-4 text-amber-300 animate-pulse" />
              <span className="text-xs font-extrabold tracking-wider text-amber-200">
                無敵モード
              </span>
              <span className="font-display text-sm font-black font-mono-tabular text-white">
                {hud.invulnerableRemaining.toFixed(1)}s
              </span>
            </div>
          )}

          {allyCardsToRescue.length > 0 && !room?.winnerId && (
            <div className="flex flex-col items-center gap-1">
              {allyCardsToRescue.map((card) => {
                const remSec = Math.max(0, (card.expiresAt - nowMs) / 1000);
                return (
                  <div
                    key={card.id}
                    className="flex items-center gap-2 bg-zinc-950/90 border border-amber-400/80 px-3 py-1 shadow-lg"
                  >
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-amber-300 animate-pulse shrink-0" />
                    <span className="text-[11px] sm:text-xs font-extrabold text-amber-100">
                      味方 {card.ownerName} のカードを回収せよ
                    </span>
                    <span className="font-display text-xs sm:text-sm font-black font-mono-tabular text-amber-300">
                      {remSec.toFixed(1)}s
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Top-Left Circular Tactical Minimap + Ally Squad HP / Shield */}
      {!editingLayout && (
        <div className="pointer-events-none fixed top-3 left-3 sm:top-4 sm:left-4 z-10 flex flex-col items-start gap-2 select-none">
          <Minimap room={room} getMinimapData={getMinimapData} />

          {isTeamMode && allyTeammates.length > 0 && !room?.winnerId && (
            <div className="w-[152px] sm:w-[196px] flex flex-col gap-1 bg-[#131822]/82 border border-white/15 p-1.5 shadow-lg">
              <div className="flex items-center justify-between text-[9px] font-extrabold tracking-[0.14em] text-[#6ee7b7] border-b border-white/10 pb-0.5">
                <span>味方ステータス</span>
                <span className="font-mono-tabular text-slate-300">
                  {allyTeammates.filter((p) => p.alive).length}/{allyTeammates.length}
                </span>
              </div>
              {allyTeammates.map((allyPlayer) => {
                const allyHp = Math.max(0, Math.ceil(allyPlayer.hp));
                const allyShield = Math.max(0, Math.ceil(allyPlayer.shield ?? 0));
                const hpPct = Math.max(0, Math.min(100, (allyHp / 100) * 100));
                const shPct = Math.max(0, Math.min(100, (allyShield / 50) * 100));
                const allyHasCard =
                  !allyPlayer.alive &&
                  !allyPlayer.eliminated &&
                  activeRebootCards.some((c) => c.ownerId === allyPlayer.id);
                return (
                  <div
                    key={allyPlayer.id}
                    className={`flex flex-col gap-1 px-1.5 py-1 bg-[#253b3a]/75 border-l-2 border-[#6ee7b7]/80 ${
                      !allyPlayer.alive ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] leading-none">
                      <span className="font-bold text-white truncate">{allyPlayer.name}</span>
                      {allyPlayer.alive ? (
                        <span className="font-mono-tabular text-[9px] sm:text-[10px] shrink-0 flex items-center gap-1">
                          <span className="text-sky-300 font-bold">SH {allyShield}</span>
                          <span className="text-white/40">/</span>
                          <span
                            className={`font-bold ${
                              allyHp <= 25
                                ? 'text-rose-300'
                                : allyHp <= 55
                                  ? 'text-amber-200'
                                  : 'text-emerald-300'
                            }`}
                          >
                            HP {allyHp}
                          </span>
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold text-rose-300 shrink-0">
                          {allyHasCard ? 'カード' : '脱落'}
                        </span>
                      )}
                    </div>

                    {allyPlayer.alive && (
                      <div className="flex flex-col gap-[2px]">
                        {/* Ally Shield Bar */}
                        <div className="h-[4px] w-full bg-[#1e2638] overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] transition-all duration-100"
                            style={{ width: `${shPct}%` }}
                          />
                        </div>
                        {/* Ally HP Bar */}
                        <div className="h-[5px] w-full bg-[#19281f] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-100 ${
                              allyHp <= 25
                                ? 'bg-rose-500'
                                : allyHp <= 55
                                  ? 'bg-amber-400'
                                  : 'bg-[#4ade80]'
                            }`}
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Desktop Bottom-Left Shield + HP Bars (Reference Style) */}
      {!mobileControlsEnabled && (
        <div className="pointer-events-none fixed z-10 bottom-5 left-5 flex flex-col gap-1.5 select-none">
          {hud.medkitHealTimeRemaining > 0 && (
            <div className="w-[228px] bg-zinc-950/85 border border-emerald-400/60 rounded px-2.5 py-1 shadow-md">
              <div className="flex items-center justify-between text-[10px] font-mono-tabular font-bold text-emerald-300 leading-none">
                <span>救急回復中 (超過分→SHIELD)</span>
                <span>{hud.medkitHealTimeRemaining.toFixed(1)}s</span>
              </div>
              <div className="mt-1 h-1 w-full bg-white/15 rounded-xs overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.medkitHealTimeRemaining / 20) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Shield Bar */}
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-white fill-white shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />
            <div className="relative w-[228px] h-[21px] bg-[#1e2638]/82 border border-white/12 rounded-[2px] overflow-hidden shadow-md">
              <div
                className="h-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] transition-all duration-100"
                style={{
                  width: `${
                    hud.maxShield > 0
                      ? Math.max(0, Math.min(100, (displayShield / hud.maxShield) * 100))
                      : 0
                  }%`,
                }}
              />
              <div
                className="absolute inset-0 flex items-center px-2 font-display text-[13px] font-black font-mono-tabular leading-none tracking-tight"
                style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.92)' }}
              >
                <span className="text-white">{Math.max(0, Math.ceil(displayShield))}</span>
                <span className="mx-1 text-white/60 font-semibold">|</span>
                <span className="text-white/80 text-[12px] font-bold">{hud.maxShield}</span>
              </div>
            </div>
          </div>

          {/* Health Bar */}
          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 16 16"
              className="w-4 h-4 text-white shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
              aria-hidden="true"
            >
              <path d="M6.2 2h3.6v4.2H14v3.6H9.8V14H6.2V9.8H2V6.2h4.2V2z" fill="currentColor" />
            </svg>
            <div className="relative w-[228px] h-[21px] bg-[#19281f]/82 border border-white/12 rounded-[2px] overflow-hidden shadow-md">
              <div
                className={`h-full transition-all duration-100 ${
                  displayHp <= 25
                    ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                    : displayHp <= 55
                      ? 'bg-gradient-to-r from-amber-500 to-lime-400'
                      : 'bg-gradient-to-r from-[#4ade80] to-[#65e856]'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, displayHp))}%` }}
              />
              <div
                className="absolute inset-0 flex items-center px-2 font-display text-[13px] font-black font-mono-tabular leading-none tracking-tight"
                style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.92)' }}
              >
                <span className="text-white">{Math.max(0, Math.ceil(displayHp))}</span>
                <span className="mx-1 text-white/60 font-semibold">|</span>
                <span className="text-white/80 text-[12px] font-bold">100</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multiplayer Combat HUD Elements */}
      {room && (
        <>
          {/* Top-Right Compact Scoreboard + Killfeed (Teal Allies vs Crimson Enemies) */}
          <div
            className={`pointer-events-none fixed right-2 sm:right-4 z-10 flex flex-col items-end gap-1.5 w-48 sm:w-64 ${
              mobileControlsEnabled ? 'top-13 sm:top-4' : 'top-2 sm:top-4'
            }`}
          >
            <div className="w-full bg-[#151822]/85 border border-white/15 p-1.5 sm:p-2 shadow-lg">
              <div className="flex items-center justify-between gap-1.5 bg-[#4a4358]/70 px-2 py-1 text-[10px] font-mono-tabular text-slate-200 mb-1">
                <span className="font-bold tracking-wider truncate">{room.roomName}</span>
                <span className="shrink-0 text-slate-300">
                  {isTeamMode
                    ? '全滅戦'
                    : room.scoreLimit > 0
                      ? `目標 ${room.scoreLimit}`
                      : 'FFA'}
                </span>
              </div>

              <div className="flex flex-col gap-[2px]">
                {orderedScoreboardRows.map((p) => {
                  const isMe = p.id === room.localPlayerId;
                  const ally = isLocalAlly(p);
                  const hasCard =
                    isTeamMode &&
                    !p.alive &&
                    !p.eliminated &&
                    activeRebootCards.some((c) => c.ownerId === p.id);
                  const allyHp = Math.max(0, Math.ceil(p.hp));
                  const allyShield = Math.max(0, Math.ceil(p.shield ?? 0));
                  return (
                    <div
                      key={p.id}
                      className={`flex flex-col gap-1 px-2 py-1 text-[11px] sm:text-xs border-l-2 ${
                        ally
                          ? 'bg-[#3c6e68]/82 border-[#6ee7b7]/80 text-white'
                          : 'bg-[#7f3e45]/82 border-rose-300/75 text-white'
                      } ${!p.alive && isTeamMode ? 'opacity-65' : ''} ${
                        isMe ? 'font-extrabold ring-1 ring-inset ring-white/25' : 'font-semibold'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2 h-2 shrink-0 border border-white/40"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="truncate">{p.name}</span>
                          {p.isHost && <Crown className="w-3 h-3 text-amber-300 shrink-0" />}
                          {isTeamMode && !p.alive && p.eliminated && (
                            <span className="text-[9px] px-1 bg-black/35 text-rose-200 font-bold shrink-0">
                              脱落
                            </span>
                          )}
                          {isTeamMode && hasCard && (
                            <span className="text-[9px] px-1 bg-amber-500/35 text-amber-200 font-bold shrink-0">
                              カード
                            </span>
                          )}
                          {isTeamMode && p.alive && p.hasUsedCardRevive && (
                            <span className="text-[9px] px-1 bg-cyan-500/30 text-cyan-100 font-bold shrink-0">
                              復活済
                            </span>
                          )}
                        </div>
                        <span className="font-mono-tabular text-[10px] sm:text-[11px] shrink-0">
                          {p.kills}K / {p.deaths}D
                        </span>
                      </div>

                      {isTeamMode && ally && p.alive && (
                        <div className="flex items-center gap-1.5 text-[9px] font-mono-tabular leading-none">
                          <span className="text-sky-200 shrink-0">SH {allyShield}</span>
                          <div className="flex-1 h-[3px] bg-black/35 overflow-hidden">
                            <div
                              className="h-full bg-sky-400"
                              style={{ width: `${Math.max(0, Math.min(100, (allyShield / 50) * 100))}%` }}
                            />
                          </div>
                          <span className="text-emerald-200 shrink-0">HP {allyHp}</span>
                          <div className="flex-1 h-[3px] bg-black/35 overflow-hidden">
                            <div
                              className={`h-full ${
                                allyHp <= 25
                                  ? 'bg-rose-400'
                                  : allyHp <= 55
                                    ? 'bg-amber-300'
                                    : 'bg-emerald-400'
                              }`}
                              style={{ width: `${Math.max(0, Math.min(100, allyHp))}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Desktop Killfeed under Top-Right Scoreboard */}
            {room.killFeed.length > 0 && (
              <div className="hidden sm:flex flex-col items-end gap-1 w-full">
                {room.killFeed.slice(0, 4).map((k) => (
                  <div
                    key={k.id}
                    className="bg-[#151822]/85 border border-white/12 px-2.5 py-1 text-[11px] flex items-center gap-1.5 max-w-full"
                  >
                    {k.eventType === 'card_revive' ? (
                      <>
                        <span className="font-bold text-cyan-300 truncate max-w-[78px]">
                          {k.killerName}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-300 shrink-0">
                          [カード復活]
                        </span>
                        <span className="text-slate-200 truncate max-w-[78px]">{k.victimName}</span>
                      </>
                    ) : k.eventType === 'card_expired' ? (
                      <>
                        <span className="font-bold text-slate-300 truncate max-w-[85px]">
                          {k.victimName}
                        </span>
                        <span className="text-[10px] font-bold text-rose-400 shrink-0">
                          カード期限切れ
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-bold text-slate-100 truncate max-w-[78px]">
                          {k.killerName}
                        </span>
                        <span className="font-mono-tabular text-[10px] text-amber-300 shrink-0">
                          [{k.tacticalId ? TACTICALS[k.tacticalId].shortName : WEAPONS[k.weaponId].japaneseName}]
                        </span>
                        {k.headshot && <span className="text-[10px] font-bold text-rose-400">HS</span>}
                        <span className="text-slate-400 truncate max-w-[78px]">{k.victimName}</span>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Mobile-only compact killfeed */}
            {room.killFeed.length > 0 && (
              <div className="flex sm:hidden flex-col items-end gap-0.5 w-full">
                {room.killFeed.slice(0, 2).map((k) => (
                  <div
                    key={k.id}
                    className="bg-[#151822]/85 border border-white/12 px-2 py-0.5 text-[10px] flex items-center gap-1 max-w-full"
                  >
                    {k.eventType === 'card_revive' ? (
                      <>
                        <span className="font-bold text-cyan-300 truncate max-w-[54px]">
                          {k.killerName}
                        </span>
                        <span className="text-[9px] font-bold text-emerald-300 shrink-0">
                          [復活]
                        </span>
                        <span className="text-slate-200 truncate max-w-[54px]">{k.victimName}</span>
                      </>
                    ) : k.eventType === 'card_expired' ? (
                      <>
                        <span className="font-bold text-slate-300 truncate max-w-[58px]">
                          {k.victimName}
                        </span>
                        <span className="text-[9px] font-bold text-rose-400 shrink-0">
                          カード切れ
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-bold text-slate-100 truncate max-w-[54px]">
                          {k.killerName}
                        </span>
                        <span className="font-mono-tabular text-[9px] text-amber-300 shrink-0">
                          [{k.tacticalId ? TACTICALS[k.tacticalId].shortName : WEAPONS[k.weaponId].japaneseName}]
                        </span>
                        <span className="text-slate-400 truncate max-w-[54px]">{k.victimName}</span>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* FFA Respawn Countdown Overlay */}
          {!hud.alive && !room.winnerId && !isTeamMode && (
            <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center bg-rose-950/35">
              <div className="bg-zinc-950/90 border border-rose-400/40 rounded-xl px-7 py-5 text-center">
                <div className="flex items-center justify-center gap-2 text-rose-400 text-xs font-bold tracking-wider">
                  <Skull className="w-4 h-4" />
                  <span>撃破された</span>
                </div>
                {hud.killedBy && (
                  <div className="mt-1 text-base font-bold text-white">{hud.killedBy} に倒された</div>
                )}
                <div className="mt-3 font-mono-tabular text-2xl font-extrabold text-amber-300">
                  {hud.respawnRemaining.toFixed(1)}s でリスポーン
                </div>
              </div>
            </div>
          )}

          {/* Team Mode Spectator Mode Overlay */}
          {!hud.alive && !room.winnerId && isTeamMode && (
            <>
              <div className="pointer-events-none fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-20 w-[92vw] max-w-md">
                <div className="bg-zinc-950/90 border border-white/20 rounded-xl px-4 py-2.5 text-center shadow-xl backdrop-blur-xs">
                  {localCard ? (
                    <>
                      <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-extrabold tracking-wider">
                        <Skull className="w-4 h-4 text-rose-400" />
                        <span>
                          {hud.killedBy ? `${hud.killedBy} に倒された` : '撃破された'} · 仲間のカード回収待ち
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-center gap-2">
                        <span className="font-mono-tabular text-xl font-black text-amber-300">
                          残り {Math.max(0, (localCard.expiresAt - nowMs) / 1000).toFixed(1)}s
                        </span>
                        <span className="text-[11px] font-bold text-slate-300">
                          （1分以内に味方が回収で復活・1回のみ）
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-center gap-2 text-rose-400 text-xs font-extrabold tracking-wider">
                        <Skull className="w-4 h-4" />
                        <span>復活不可 — 観戦モード</span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-slate-300">
                        {localPlayer?.hasUsedCardRevive
                          ? 'カードによる復活は1試合1回までのため、試合終了まで観戦します'
                          : '1分以内にカードが回収されなかったため復活できません'}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="pointer-events-auto fixed bottom-16 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 bg-zinc-950/90 border border-white/20 rounded-xl px-4 py-2.5 shadow-2xl max-w-[94vw]">
                <div className="flex items-center gap-2 pr-2 border-r border-white/15">
                  <Eye className="w-4 h-4 text-[#4fd1c5]" />
                  <div className="text-left">
                    <div className="text-[10px] font-bold text-slate-400 leading-none">
                      観戦モード
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white leading-tight">
                      {spectatePlayer ? spectatePlayer.name : '味方を探索中...'}
                    </div>
                  </div>
                </div>
                {onCycleSpectator && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCycleSpectator();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4fd1c5] hover:bg-[#6ae0d5] text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>視点切替 (Space)</span>
                  </button>
                )}
                {onLeaveRoom && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLeaveRoom();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-400/35 text-xs font-bold text-red-200 cursor-pointer"
                  >
                    退出
                  </button>
                )}
              </div>
            </>
          )}

          {/* Live Scoreboard Overlay (V Key) OR Match Complete Scoreboard (Valorant Split Teal/Crimson) */}
          {(room.winnerId || showLiveScoreboard) && (
            <div className="fixed inset-0 z-30 flex flex-col text-[#ebe7df] bg-[#161e27]/95 select-none">
              {/* Top Match Header Bar */}
              <div className="w-full h-11 bg-[#0b1019]/95 border-b border-white/12 flex items-center justify-center px-6 relative shrink-0">
                <span className="font-display text-xs sm:text-sm font-extrabold tracking-[0.14em] text-white">
                  {isTeamMode
                    ? `${localTeam === 'red' ? 'RED TEAM' : 'BLUE TEAM'}  VS  ${
                        localTeam === 'red' ? 'BLUE TEAM' : 'RED TEAM'
                      }`
                    : `${room.roomName}  VS  ALL PLAYERS`}
                </span>
                {!room.winnerId && (
                  <button
                    type="button"
                    onClick={() => setShowLiveScoreboard(false)}
                    className="absolute right-4 px-2.5 py-1 bg-white/8 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-slate-200 cursor-pointer"
                  >
                    閉じる [V]
                  </button>
                )}
              </div>

              {/* Center Scoreboard Container */}
              <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-4 sm:px-8 py-4 overflow-y-auto">
                {/* Result Headline + Team Scores */}
                <div className="flex flex-col items-center mb-4">
                  <div className="flex items-center gap-6 sm:gap-9">
                    <span className="font-display text-2xl sm:text-3xl font-black font-mono-tabular text-[#46c9b0]">
                      {allyMatchScore}
                    </span>
                    <div className="text-center">
                      {room.winnerId ? (
                        <h2 className="font-display text-3xl sm:text-5xl font-black tracking-[0.16em] text-[#f5f3e7] leading-none">
                          {didLocalWin ? 'VICTORY' : 'DEFEAT'}
                        </h2>
                      ) : (
                        <h2 className="font-display text-2xl sm:text-4xl font-black tracking-[0.16em] text-[#f5f3e7] leading-none">
                          MATCH LIVE
                        </h2>
                      )}
                    </div>
                    <span className="font-display text-2xl sm:text-3xl font-black font-mono-tabular text-[#e05260]">
                      {enemyMatchScore}
                    </span>
                  </div>

                  {room.winnerId && (
                    <p className="mt-1.5 text-xs font-bold tracking-wider text-slate-300">
                      {room.winnerName} の勝利
                      {isTeamMode ? '（相手チーム全員撃破）' : ''}
                    </p>
                  )}

                  {/* Valorant Sub-tabs */}
                  <div className="mt-3 flex items-center gap-8 border-b border-white/12 px-4">
                    <button
                      type="button"
                      onClick={() => setScoreboardTab('scoreboard')}
                      className={`relative pb-1.5 text-xs font-extrabold tracking-widest cursor-pointer transition-colors ${
                        scoreboardTab === 'scoreboard'
                          ? 'text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      スコアボード
                      {scoreboardTab === 'scoreboard' && (
                        <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-white" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setScoreboardTab('summary')}
                      className={`relative pb-1.5 text-xs font-extrabold tracking-widest cursor-pointer transition-colors ${
                        scoreboardTab === 'summary'
                          ? 'text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      戦闘詳細
                      {scoreboardTab === 'summary' && (
                        <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-white" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Split Teal / Crimson Scoreboard Table */}
                {scoreboardTab === 'scoreboard' ? (
                  <div className="w-full max-w-4xl border border-white/12 shadow-2xl overflow-hidden">
                    <div className="grid grid-cols-[minmax(140px,2.2fr)_0.85fr_1.1fr_0.85fr_0.9fr_0.9fr] items-center px-3 sm:px-4 py-2 bg-[#4c455b]/78 text-[10px] sm:text-[11px] font-bold tracking-wider text-slate-200 border-b border-white/15">
                      <span>プレイヤー</span>
                      <span className="text-center">スコア</span>
                      <span className="text-center">K / D</span>
                      <span className="text-center">K/D比</span>
                      <span className="text-center">状態</span>
                      <span className="text-center">陣営</span>
                    </div>

                    <div className="max-h-[46vh] overflow-y-auto divide-y divide-white/12">
                      {orderedScoreboardRows.map((p) => {
                        const isMe = p.id === room.localPlayerId;
                        const ally = isLocalAlly(p);
                        const score = Math.max(0, p.kills * 100 - p.deaths * 20);
                        const kdRatio =
                          p.deaths > 0 ? (p.kills / p.deaths).toFixed(2) : p.kills.toFixed(2);
                        const initial = (p.name.trim()[0] ?? 'P').toUpperCase();
                        return (
                          <div
                            key={p.id}
                            className={`grid grid-cols-[minmax(140px,2.2fr)_0.85fr_1.1fr_0.85fr_0.9fr_0.9fr] items-center px-3 sm:px-4 py-2 text-xs sm:text-sm transition-colors ${
                              ally
                                ? 'bg-[#3c6e68]/82 hover:bg-[#437b74]/88'
                                : 'bg-[#7f3e45]/82 hover:bg-[#8e464e]/88'
                            } ${isMe ? 'ring-1 ring-inset ring-white/40 font-extrabold' : 'font-semibold'}`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 pr-2">
                              <div
                                className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 flex items-center justify-center border border-white/35 text-[11px] font-black text-white shadow-inner"
                                style={{ backgroundColor: p.color }}
                              >
                                {initial}
                              </div>
                              <span className="truncate text-white">{p.name}</span>
                              {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                              {isMe && (
                                <span className="text-[10px] font-mono-tabular text-teal-100 shrink-0">
                                  (YOU)
                                </span>
                              )}
                            </div>
                            <span className="text-center font-mono-tabular font-bold text-white">
                              {score}
                            </span>
                            <span className="text-center font-mono-tabular text-white">
                              {p.kills} <span className="text-white/50">/</span> {p.deaths}
                            </span>
                            <span className="text-center font-mono-tabular text-white/95">
                              {kdRatio}
                            </span>
                            <span className="text-center text-[11px] font-bold">
                              {isTeamMode ? (
                                p.alive ? (
                                  <span className="text-emerald-200">生存</span>
                                ) : p.eliminated ? (
                                  <span className="text-rose-200">脱落</span>
                                ) : (
                                  <span className="text-amber-200">カード</span>
                                )
                              ) : (
                                <span className="text-white/85">戦闘中</span>
                              )}
                            </span>
                            <span className="text-center text-[11px] font-mono-tabular font-bold text-white/90">
                              {isTeamMode ? (p.team === 'red' ? 'RED' : 'BLUE') : ally ? 'YOU' : 'RIVAL'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="w-full max-w-4xl bg-[#181c28]/85 border border-white/12 p-4 shadow-2xl">
                    <div className="text-[11px] font-bold tracking-widest text-slate-300 mb-2">
                      RECENT COMBAT LOG
                    </div>
                    {room.killFeed.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        戦闘ログはまだありません。
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5 max-h-[38vh] overflow-y-auto">
                        {room.killFeed.map((k) => (
                          <div
                            key={k.id}
                            className="flex items-center justify-between px-3 py-1.5 bg-white/5 border border-white/8 text-xs"
                          >
                            {k.eventType === 'card_revive' ? (
                              <span>
                                <strong className="text-teal-300">{k.killerName}</strong> が{' '}
                                <strong>{k.victimName}</strong> をカード復活
                              </span>
                            ) : k.eventType === 'card_expired' ? (
                              <span>
                                <strong>{k.victimName}</strong> のカードが期限切れ
                              </span>
                            ) : (
                              <span>
                                <strong>{k.killerName}</strong> →{' '}
                                <span className="text-amber-300">
                                  [{k.tacticalId ? TACTICALS[k.tacticalId].shortName : WEAPONS[k.weaponId].japaneseName}]
                                </span>{' '}
                                {k.headshot && <span className="text-rose-400 font-bold">HS </span>}
                                → <strong>{k.victimName}</strong>
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom Action Strip */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {room.winnerId && room.isHost && onRematch && (
                    <button
                      type="button"
                      onClick={onRematch}
                      className="flex items-center gap-1.5 px-5 py-2 bg-[#46c9b0] hover:bg-[#5ce0c7] text-slate-950 text-xs font-extrabold tracking-wider cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>もう一戦する</span>
                    </button>
                  )}
                  {onReturnToArmory && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowLiveScoreboard(false);
                        onReturnToArmory();
                      }}
                      className="px-4 py-2 bg-[#252a38] hover:bg-[#32384b] border border-white/20 text-xs font-bold tracking-wider text-white cursor-pointer"
                    >
                      武器選択
                    </button>
                  )}
                  {onOpenMapSelect && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowLiveScoreboard(false);
                        onOpenMapSelect();
                      }}
                      className="px-4 py-2 bg-[#252a38] hover:bg-[#32384b] border border-white/20 text-xs font-bold tracking-wider text-white cursor-pointer"
                    >
                      マップ選択
                    </button>
                  )}
                  {onLeaveRoom && (
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="px-4 py-2 bg-[#7f3e45]/85 hover:bg-[#964951] border border-rose-300/35 text-xs font-bold tracking-wider text-white cursor-pointer"
                    >
                      ロビーへ戻る
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Mobile Touch Controls Overlay */}
      {mobileControlsEnabled && !room?.winnerId && onReturnToArmory && (
        <MobileControls
          alive={hud.alive}
          isAiming={hud.isAiming}
          isCrouching={hud.isCrouching}
          sensitivity={sensitivity}
          muted={muted}
          hudLayout={hudLayout}
          editingLayout={editingLayout}
          selectedControlId={selectedControlId}
          onSelectControlId={onSelectControlId}
          onUpdateControlPlacement={onUpdateControlPlacement}
          onResetHudLayout={onResetHudLayout}
          onSetEditingLayout={onSetEditingLayout}
          onSensitivityChange={onSensitivityChange}
          onToggleMute={onToggleMute}
          onToggleMobileControls={onToggleMobileControls}
          onMove={onMobileMove}
          onLookDelta={onMobileLookDelta}
          onFiringChange={onMobileFiringChange}
          onToggleAim={onMobileToggleAim}
          onJump={onMobileJump}
          onSlide={onMobileSlide}
          onCrouch={onMobileCrouch}
          onReload={onMobileReload}
          fireMode={hud.fireMode}
          canToggleFireMode={spec.availableFireModes.length > 1}
          onToggleFireMode={onToggleFireMode}
          medkits={hud.medkits}
          medkitHealTimeRemaining={hud.medkitHealTimeRemaining}
          canUseMedkit={canUseMedkit}
          onUseMedkit={onUseMedkit}
          onOpenArmory={onReturnToArmory}
        />
      )}

      {/* Mobile Bottom-Left Shield + HP and Bottom-Right Ammo */}
      {mobileControlsEnabled && (
        <>
          <div className="pointer-events-none fixed bottom-2.5 left-3 z-[15] flex flex-col items-start gap-1 select-none">
            {hud.medkitHealTimeRemaining > 0 && (
              <div className="w-[144px] bg-zinc-950/85 border border-emerald-400/70 rounded px-2 py-0.5 shadow-lg">
                <div className="flex items-center justify-between text-[9px] font-mono-tabular font-bold text-emerald-300 leading-none">
                  <span>回復</span>
                  <span>{hud.medkitHealTimeRemaining.toFixed(1)}s</span>
                </div>
                <div className="mt-0.5 h-1 w-full bg-white/15 rounded-xs overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-100"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.medkitHealTimeRemaining / 20) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-white fill-white shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />
              <div className="relative w-[134px] h-[16px] bg-[#1e2638]/85 border border-white/12 rounded-[2px] overflow-hidden shadow-md">
                <div
                  className="h-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] transition-all duration-100"
                  style={{
                    width: `${
                      hud.maxShield > 0
                        ? Math.max(0, Math.min(100, (displayShield / hud.maxShield) * 100))
                        : 0
                    }%`,
                  }}
                />
                <div
                  className="absolute inset-0 flex items-center px-1.5 font-display text-[10px] font-black font-mono-tabular leading-none"
                  style={{ textShadow: '0 1px 2px rgba(0, 0, 0, 0.92)' }}
                >
                  <span className="text-white">{Math.max(0, Math.ceil(displayShield))}</span>
                  <span className="mx-0.5 text-white/60">|</span>
                  <span className="text-white/80 text-[9px]">{hud.maxShield}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <svg
                viewBox="0 0 16 16"
                className="w-3.5 h-3.5 text-white shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                aria-hidden="true"
              >
                <path d="M6.2 2h3.6v4.2H14v3.6H9.8V14H6.2V9.8H2V6.2h4.2V2z" fill="currentColor" />
              </svg>
              <div className="relative w-[134px] h-[16px] bg-[#19281f]/85 border border-white/12 rounded-[2px] overflow-hidden shadow-md">
                <div
                  className={`h-full transition-all duration-100 ${
                    displayHp <= 25
                      ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                      : displayHp <= 55
                        ? 'bg-gradient-to-r from-amber-500 to-lime-400'
                        : 'bg-gradient-to-r from-[#4ade80] to-[#65e856]'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, displayHp))}%` }}
                />
                <div
                  className="absolute inset-0 flex items-center px-1.5 font-display text-[10px] font-black font-mono-tabular leading-none"
                  style={{ textShadow: '0 1px 2px rgba(0, 0, 0, 0.92)' }}
                >
                  <span className="text-white">{Math.max(0, Math.ceil(displayHp))}</span>
                  <span className="mx-0.5 text-white/60">|</span>
                  <span className="text-white/80 text-[9px]">100</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Bottom Weapon Switch Hotbar (Square Tiles + Realistic Color Artwork) */}
      {hud.alive && !room?.winnerId && (
        <div
          style={
            mobileControlsEnabled
              ? {
                  left: `${weaponBarPlacement.xPct}%`,
                  top: `${weaponBarPlacement.yPct}%`,
                  transform: `translate(-50%, -50%) scale(${weaponBarPlacement.scale})`,
                }
              : undefined
          }
          className={`pointer-events-auto fixed touch-none flex items-end gap-1.5 sm:gap-2 p-1 select-none ${
            mobileControlsEnabled
              ? editingLayout
                ? selectedControlId === 'weaponBar'
                  ? 'z-[24] ring-2 ring-amber-400 ring-offset-2 ring-offset-black/70 rounded-lg cursor-grab active:cursor-grabbing'
                  : 'z-[24] ring-1 ring-dashed ring-[#4fd1c5]/80 rounded-lg cursor-grab active:cursor-grabbing'
                : 'z-[24]'
              : 'z-[24] bottom-3.5 left-1/2 -translate-x-1/2'
          }`}
          onPointerDown={
            editingLayout
              ? (e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onSelectControlId('weaponBar');
                  barDragRef.current = {
                    pointerId: e.pointerId,
                    startX: e.clientX,
                    startY: e.clientY,
                    origXPct: weaponBarPlacement.xPct,
                    origYPct: weaponBarPlacement.yPct,
                  };
                }
              : undefined
          }
          onPointerMove={
            editingLayout
              ? (e) => {
                  const drag = barDragRef.current;
                  if (!drag || drag.pointerId !== e.pointerId) return;
                  e.stopPropagation();
                  const w = Math.max(window.innerWidth, 1);
                  const h = Math.max(window.innerHeight, 1);
                  onUpdateControlPlacement('weaponBar', {
                    xPct: clamp(drag.origXPct + ((e.clientX - drag.startX) / w) * 100, 10, 90),
                    yPct: clamp(drag.origYPct + ((e.clientY - drag.startY) / h) * 100, 10, 95),
                  });
                }
              : undefined
          }
          onPointerUp={
            editingLayout
              ? (e) => {
                  if (barDragRef.current?.pointerId === e.pointerId) {
                    barDragRef.current = null;
                  }
                }
              : undefined
          }
          onPointerCancel={
            editingLayout
              ? () => {
                  barDragRef.current = null;
                }
              : undefined
          }
        >
          {/* Clean White Ammo Readout Directly Above Weapon Bar */}
          <div
            className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 sm:mb-1.5 flex items-center justify-center whitespace-nowrap select-none"
            style={{ textShadow: '0 2px 6px rgba(0, 0, 0, 0.96), 0 0 2px rgba(0, 0, 0, 0.95)' }}
          >
            {hud.activeSlotIsTactical ? (
              <div className="flex items-center gap-1.5 font-display text-lg sm:text-[24px] font-bold font-mono-tabular leading-none tracking-tight">
                <span className={hud.tacticalAmmo === 0 ? 'text-red-400' : 'text-white'}>
                  {hud.tacticalAmmo}
                </span>
                <span
                  className="inline-block w-[1.5px] h-3.5 sm:h-[19px] bg-white/50 mx-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                  aria-hidden="true"
                />
                <span className="text-white/95">{hud.tacticalMax}</span>
                <svg
                  viewBox="0 0 20 20"
                  className="w-4 h-4 sm:w-5 sm:h-5 ml-0.5 text-white drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.95)]"
                  aria-hidden="true"
                >
                  <path
                    d="M8 2h4v2.5h1.5V6l-1.5.5v1.2a4.8 4.8 0 1 1-4 0V6.5L6.5 6V4.5H8V2z"
                    fill="currentColor"
                  />
                </svg>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-display text-lg sm:text-[24px] font-bold font-mono-tabular leading-none tracking-tight">
                <span
                  className={
                    hud.ammo === 0
                      ? 'text-red-400'
                      : hud.ammo <= Math.ceil(hud.magSize * 0.25)
                        ? 'text-amber-300'
                        : 'text-white'
                  }
                >
                  {hud.ammo}
                </span>
                <span
                  className="inline-block w-[1.5px] h-3.5 sm:h-[19px] bg-white/50 mx-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                  aria-hidden="true"
                />
                <span className="text-white/95">{hud.reserve}</span>
                {/* Three Slanted Ascending Bullets Icon */}
                <svg
                  viewBox="0 0 26 24"
                  className="w-[18px] h-[18px] sm:w-[22px] sm:h-[22px] ml-0.5 text-white drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.95)]"
                  aria-hidden="true"
                >
                  <g transform="rotate(11 13 12)" fill="currentColor">
                    <path d="M4.2 12.2 C4.2 10.6 5.2 9.4 5.8 9.4 C6.4 9.4 7.4 10.6 7.4 12.2 L7.4 19.8 L4.2 19.8 Z M4.0 20.4 L7.6 20.4 L7.6 21.4 L4.0 21.4 Z" />
                    <path d="M10.8 9.4 C10.8 7.8 11.8 6.6 12.4 6.6 C13.0 6.6 14.0 7.8 14.0 9.4 L14.0 17.0 L10.8 17.0 Z M10.6 17.6 L14.2 17.6 L14.2 18.6 L10.6 18.6 Z" />
                    <path d="M17.4 6.6 C17.4 5.0 18.4 3.8 19.0 3.8 C19.6 3.8 20.6 5.0 20.6 6.6 L20.6 14.2 L17.4 14.2 Z M17.2 14.8 L20.8 14.8 L20.8 15.8 L17.2 15.8 Z" />
                  </g>
                </svg>
              </div>
            )}
          </div>

          {hud.equippedWeapons.map((eqId, idx) => {
            const wSpec = WEAPONS[eqId];
            const active = !hud.activeSlotIsTactical && hud.weaponId === eqId;
            const thumbUrl = weaponThumbnails[eqId];
            const slotAmmo = hud.equippedAmmo[idx];
            return (
              <div key={`${eqId}-${idx}`} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  title={wSpec.japaneseName}
                  onTouchStart={
                    editingLayout
                      ? undefined
                      : (e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          barTouchTapRef.current = performance.now();
                          onSelectWeapon(eqId);
                        }
                  }
                  onClick={
                    editingLayout
                      ? undefined
                      : (e) => {
                          e.stopPropagation();
                          if (performance.now() - barTouchTapRef.current < 450) return;
                          onSelectWeapon(eqId);
                        }
                  }
                  className={`touch-none relative w-13 h-13 sm:w-[66px] sm:h-[66px] rounded-[4px] overflow-hidden flex items-center justify-center transition-all cursor-pointer select-none ${
                    active
                      ? 'bg-[#1c172e]/95 border-2 border-white shadow-[0_0_12px_rgba(255,255,255,0.42)] -translate-y-1 scale-[1.06]'
                      : 'bg-[#171324]/92 border border-white/18 hover:border-white/40'
                  }`}
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={wSpec.japaneseName}
                      draggable={false}
                      className="w-[92%] h-[78%] object-contain -rotate-12 pointer-events-none select-none drop-shadow-[0_3px_5px_rgba(0,0,0,0.85)]"
                    />
                  ) : (
                    <WeaponSilhouette
                      id={eqId}
                      active={false}
                      className="w-10 h-5 -rotate-12 shrink-0"
                    />
                  )}
                  <div
                    className="absolute bottom-1 right-1.5 flex items-center gap-0.5 font-display text-[11px] sm:text-[13px] font-black font-mono-tabular leading-none text-white"
                    style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.96)' }}
                  >
                    <span>{slotAmmo}</span>
                    <svg viewBox="0 0 8 12" className="w-2 h-2.5 text-white/90" aria-hidden="true">
                      <path d="M2 11h4V5L4 1 2 5v6z" fill="currentColor" />
                    </svg>
                  </div>
                </button>
                <span className="px-1.5 py-[1px] rounded-[3px] bg-zinc-950/90 border border-white/25 text-[9px] font-mono-tabular font-extrabold text-white/90 leading-none">
                  {idx + 1}
                </span>
              </div>
            );
          })}

          {/* Slot 3: Throwable Tactical Gear */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              title={tacticalSpec.name}
              onTouchStart={
                editingLayout
                  ? undefined
                  : (e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      barTouchTapRef.current = performance.now();
                      onSelectTacticalSlot();
                    }
              }
              onClick={
                editingLayout
                  ? undefined
                  : (e) => {
                      e.stopPropagation();
                      if (performance.now() - barTouchTapRef.current < 450) return;
                      onSelectTacticalSlot();
                    }
              }
              className={`touch-none relative w-13 h-13 sm:w-[66px] sm:h-[66px] rounded-[4px] overflow-hidden flex items-center justify-center transition-all cursor-pointer select-none ${
                hud.activeSlotIsTactical
                  ? 'bg-[#1c172e]/95 border-2 border-white shadow-[0_0_12px_rgba(255,255,255,0.42)] -translate-y-1 scale-[1.06]'
                  : hud.tacticalAmmo <= 0 && hud.room
                    ? 'bg-[#171324]/70 border border-white/10 opacity-60'
                    : 'bg-[#171324]/92 border border-white/18 hover:border-white/40'
              }`}
            >
              <TacticalRealisticIcon
                id={hud.equippedTactical}
                className="w-9 h-9 sm:w-11 sm:h-11 drop-shadow-[0_3px_5px_rgba(0,0,0,0.85)]"
              />
              <span
                className="absolute bottom-1 right-1.5 font-display text-[11px] sm:text-[13px] font-black font-mono-tabular leading-none text-white"
                style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.96)' }}
              >
                {hud.tacticalAmmo}
              </span>
            </button>
            <span className="px-1.5 py-[1px] rounded-[3px] bg-zinc-950/90 border border-white/25 text-[9px] font-mono-tabular font-extrabold text-white/90 leading-none">
              3
            </span>
          </div>

          {/* Slot 4: Medkit (H) */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              title="救急キット (H)"
              onTouchStart={
                editingLayout
                  ? undefined
                  : (e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      barTouchTapRef.current = performance.now();
                      onUseMedkit?.();
                    }
              }
              onClick={
                editingLayout
                  ? undefined
                  : (e) => {
                      e.stopPropagation();
                      if (performance.now() - barTouchTapRef.current < 450) return;
                      onUseMedkit?.();
                    }
              }
              className={`touch-none relative w-13 h-13 sm:w-[66px] sm:h-[66px] rounded-[4px] overflow-hidden flex items-center justify-center transition-all cursor-pointer select-none ${
                hud.medkitHealTimeRemaining > 0
                  ? 'bg-[#171324]/95 border-2 border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.45)]'
                  : hud.medkits <= 0
                    ? 'bg-[#171324]/70 border border-white/10 opacity-55'
                    : canUseMedkit
                      ? 'bg-[#171324]/92 border border-white/25 hover:border-white/55'
                      : 'bg-[#171324]/92 border border-white/18'
              }`}
            >
              <MedkitRealisticIcon className="w-9 h-9 sm:w-11 sm:h-11 drop-shadow-[0_3px_5px_rgba(0,0,0,0.85)]" />
              <span
                className="absolute bottom-1 right-1.5 font-display text-[11px] sm:text-[13px] font-black font-mono-tabular leading-none text-white"
                style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.96)' }}
              >
                {hud.medkits}
              </span>
            </button>
            <span className="px-1.5 py-[1px] rounded-[3px] bg-zinc-950/90 border border-white/25 text-[9px] font-mono-tabular font-extrabold text-white/90 leading-none">
              H
            </span>
          </div>
        </div>
      )}

      {/* Subtle Desktop Tactical Status / Key Hints */}
      {!mobileControlsEnabled && hud.alive && !room?.winnerId && (
        <div
          className="pointer-events-none fixed bottom-4 right-5 z-10 flex items-center gap-3 text-[11px] font-mono-tabular font-bold text-white/75 select-none"
          style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.95)' }}
        >
          <span className="text-amber-300/90">[Z] 警告</span>
          <span className={hud.flashlightOn ? 'text-amber-200' : 'text-white/50'}>
            [L] ライト{hud.flashlightOn ? 'ON' : 'OFF'}
          </span>
          <span
            className={
              hud.scopeVisionMode === 'nv'
                ? 'text-emerald-300'
                : hud.scopeVisionMode === 'thermal'
                  ? 'text-amber-300'
                  : 'text-white/55'
            }
          >
            [N] {visionLabel}
          </span>
          {!hud.activeSlotIsTactical && spec.availableFireModes.length > 1 && (
            <span>[B] {fireModeLabel}</span>
          )}
        </div>
      )}

      {/* Compact Mobile Buttons for Ping / Flashlight / Scope Vision */}
      {mobileControlsEnabled && !editingLayout && hud.alive && !room?.winnerId && (
        <div className="fixed top-[128px] sm:top-[188px] right-3 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPing?.();
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-[4px] bg-[#161e27]/88 border border-amber-400/60 text-amber-300 text-[10px] font-bold shadow-[0_2px_8px_rgba(0,0,0,0.65)] active:scale-95"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>警告</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFlashlight?.();
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-[4px] border text-[10px] font-bold shadow-[0_2px_8px_rgba(0,0,0,0.65)] active:scale-95 ${
              hud.flashlightOn
                ? 'bg-amber-400/90 border-amber-200 text-zinc-950'
                : 'bg-[#161e27]/88 border-white/25 text-white/80'
            }`}
          >
            <Flashlight className="w-3.5 h-3.5" />
            <span>ライト</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleScopeVision?.();
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-[4px] border text-[10px] font-bold shadow-[0_2px_8px_rgba(0,0,0,0.65)] active:scale-95 ${
              hud.scopeVisionMode === 'nv'
                ? 'bg-emerald-500/85 border-emerald-200 text-zinc-950'
                : hud.scopeVisionMode === 'thermal'
                  ? 'bg-amber-500/85 border-amber-100 text-zinc-950'
                  : 'bg-[#161e27]/88 border-white/25 text-white/80'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{visionLabel}</span>
          </button>
        </div>
      )}
    </>
  );
}

