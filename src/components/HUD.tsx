import { Crown, Eye, RefreshCw, RotateCcw, Shield, ShieldCheck, Skull, Trophy } from 'lucide-react';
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
  onCycleSpectator?: () => void;
  onRematch?: () => void;
  onReturnToArmory?: () => void;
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
  onCycleSpectator,
  onRematch,
  onReturnToArmory,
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
      {vignetteStrength > 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-[5]"
          style={{
            opacity: vignetteStrength,
            background:
              'radial-gradient(circle at center, transparent 36%, rgba(9, 10, 14, 0.58) 62%, rgba(5, 6, 9, 0.94) 88%)',
          }}
        />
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

      {/* Invulnerability Mode Countdown Banner */}
      {hud.alive && hud.invulnerableRemaining > 0 && !editingLayout && (
        <div className="pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-[19]">
          <div className="flex items-center gap-2 bg-amber-500/20 border border-amber-300/75 rounded-lg px-3.5 py-1.5 shadow-lg backdrop-blur-xs">
            <ShieldCheck className="w-4 h-4 text-amber-300 animate-pulse" />
            <span className="text-xs font-extrabold tracking-wider text-amber-200">
              無敵モード
            </span>
            <span className="font-display text-sm font-black font-mono-tabular text-white">
              {hud.invulnerableRemaining.toFixed(1)}s
            </span>
          </div>
        </div>
      )}

      {/* Top-Left Circular Tactical Minimap */}
      {!editingLayout && (
        <div className="pointer-events-none fixed top-3 left-3 sm:top-4 sm:left-4 z-10">
          <Minimap room={room} getMinimapData={getMinimapData} />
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
          {/* Top-Right Compact Scoreboard + Killfeed */}
          <div
            className={`pointer-events-none fixed right-2 sm:right-4 z-10 flex flex-col items-end gap-1.5 w-44 sm:w-60 ${
              mobileControlsEnabled ? 'top-13 sm:top-4' : 'top-2 sm:top-4'
            }`}
          >
            <div className="w-full bg-zinc-950/82 border border-white/12 rounded-lg p-2 sm:p-2.5">
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono-tabular text-slate-400 pb-1 mb-1 border-b border-white/10">
                  <span className="font-bold text-[#4fd1c5] truncate">{room.roomName}</span>
                  <span className="shrink-0">
                    {isTeamMode
                      ? '全滅勝利'
                      : room.scoreLimit > 0
                        ? `目標 ${room.scoreLimit}`
                        : 'FFA'}
                  </span>
                </div>

                {isTeamMode && (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 mb-1.5 bg-black/40 border border-white/10 rounded-md px-2 py-0.5 sm:py-1">
                    <div className="flex items-center justify-between text-xs font-extrabold text-rose-400">
                      <span className="text-[10px]">RED</span>
                      <span className="font-mono-tabular text-[11px] sm:text-xs">
                        生存 {redAliveCount}/{redPlayers.length}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-slate-500">VS</span>
                    <div className="flex items-center justify-between text-xs font-extrabold text-blue-400">
                      <span className="font-mono-tabular text-[11px] sm:text-xs">
                        {blueAliveCount}/{bluePlayers.length} 生存
                      </span>
                      <span className="text-[10px]">BLUE</span>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-0.5 sm:gap-1">
                  {sortedPlayers.map((p) => {
                    const isMe = p.id === room.localPlayerId;
                    const hasCard =
                      isTeamMode &&
                      !p.alive &&
                      !p.eliminated &&
                      activeRebootCards.some((c) => c.ownerId === p.id);
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-[11px] sm:text-xs ${
                          isMe
                            ? 'bg-[#4fd1c5]/15 text-white font-bold'
                            : !p.alive && isTeamMode
                              ? 'text-slate-400 opacity-75'
                              : 'text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="truncate">{p.name}</span>
                          {p.isHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                          {isTeamMode && !p.alive && p.eliminated && (
                            <span className="text-[9px] px-1 rounded bg-rose-500/25 text-rose-300 font-bold shrink-0">
                              脱落
                            </span>
                          )}
                          {isTeamMode && hasCard && (
                            <span className="text-[9px] px-1 rounded bg-amber-500/25 text-amber-300 font-bold shrink-0">
                              カード
                            </span>
                          )}
                          {isTeamMode && p.alive && p.hasUsedCardRevive && (
                            <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-300 font-bold shrink-0">
                              復活済
                            </span>
                          )}
                        </div>
                        <span className="font-mono-tabular text-[10px] sm:text-[11px] shrink-0">
                          {p.kills}K / {p.deaths}D
                        </span>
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
                    className="bg-zinc-950/80 border border-white/10 rounded px-2.5 py-1 text-[11px] flex items-center gap-1.5 max-w-full"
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
                    className="bg-zinc-950/80 border border-white/10 rounded px-2 py-0.5 text-[10px] flex items-center gap-1 max-w-full"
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

          {/* Ally Reboot Card Pickup Alert (while alive in Team Mode) */}
          {allyCardsToRescue.length > 0 && !room.winnerId && !editingLayout && (
            <div className="pointer-events-none fixed top-14 sm:top-4 left-1/2 -translate-x-1/2 z-[19] flex flex-col items-center gap-1">
              {allyCardsToRescue.map((card) => {
                const remSec = Math.max(0, (card.expiresAt - nowMs) / 1000);
                return (
                  <div
                    key={card.id}
                    className="flex items-center gap-2 bg-zinc-950/90 border border-amber-400/80 rounded-lg px-3 py-1.5 shadow-lg"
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

          {/* Match Over Overlay */}
          {room.winnerId && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
              <div className="w-full max-w-lg bg-[#161224] border border-amber-400/40 rounded-2xl p-6 text-center shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-extrabold tracking-widest">
                  <Trophy className="w-5 h-5" />
                  <span>MATCH COMPLETE</span>
                </div>
                <h2
                  className={`mt-1.5 font-display text-3xl font-extrabold ${
                    room.winnerTeam === 'red'
                      ? 'text-rose-400'
                      : room.winnerTeam === 'blue'
                        ? 'text-blue-400'
                        : 'text-white'
                  }`}
                >
                  {room.winnerName} の勝利！
                </h2>
                {isTeamMode && (
                  <div className="mt-1 text-xs font-bold text-slate-300">
                    相手チーム全員撃破により決着
                  </div>
                )}
                {isTeamMode && (
                  <div className="mt-2 inline-flex items-center gap-3 px-4 py-1.5 rounded-lg bg-[#100d1b] border border-white/10 text-sm font-mono-tabular font-extrabold">
                    <span className="text-rose-400">RED {room.teamScores.red} キル</span>
                    <span className="text-slate-500">-</span>
                    <span className="text-blue-400">{room.teamScores.blue} キル BLUE</span>
                  </div>
                )}

                <div className="mt-4 bg-[#100d1b] border border-white/10 rounded-xl p-3 flex flex-col gap-1.5 max-h-[42vh] overflow-y-auto">
                  {sortedPlayers.map((p, idx) => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-sm ${
                        p.id === room.localPlayerId
                          ? 'bg-[#4fd1c5]/15 text-white font-bold'
                          : 'text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-tabular text-xs text-amber-300 w-5 text-left shrink-0">
                          #{idx + 1}
                        </span>
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="truncate">{p.name}</span>
                        {isTeamMode && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                              p.alive
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {p.alive ? '生存' : '脱落'}
                          </span>
                        )}
                      </div>
                      <span className="font-mono-tabular text-xs shrink-0">
                        <strong className="text-white">{p.kills}</strong> キル / {p.deaths} デス
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {room.isHost && onRematch && (
                    <button
                      type="button"
                      onClick={onRematch}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4fd1c5] hover:bg-[#6ae0d5] text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>もう一戦する</span>
                    </button>
                  )}
                  {onReturnToArmory && (
                    <button
                      type="button"
                      onClick={onReturnToArmory}
                      className="px-4 py-2 rounded-lg bg-[#231d37] hover:bg-[#2e2647] border border-white/15 text-xs font-bold text-white cursor-pointer"
                    >
                      武器カスタマイズ
                    </button>
                  )}
                  {onLeaveRoom && (
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-400/35 text-xs font-bold text-red-200 cursor-pointer"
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

      {/* Subtle Desktop Fire-Mode Hint when multi-mode weapon is equipped */}
      {!mobileControlsEnabled &&
        hud.alive &&
        !room?.winnerId &&
        !hud.activeSlotIsTactical &&
        spec.availableFireModes.length > 1 && (
          <div
            className="pointer-events-none fixed bottom-4 right-5 z-10 text-[11px] font-mono-tabular font-bold text-white/75 select-none"
            style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.95)' }}
          >
            [B] {fireModeLabel}
          </div>
        )}
    </>
  );
}

