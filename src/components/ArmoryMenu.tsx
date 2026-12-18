import {
  ArrowLeft,
  Check,
  Copy,
  Crosshair,
  LogOut,
  MapPin,
  Move,
  SlidersHorizontal,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { TacticalRealisticIcon, WeaponSilhouette } from './WeaponSilhouette';
import type {
  AttachmentSlot,
  GripId,
  HudSnapshot,
  MagId,
  MuzzleId,
  OpticId,
  SkinId,
  StockId,
  TacticalId,
  WeaponId,
  WeaponLoadout,
} from '../game/types';
import {
  getEffectiveMagSize,
  GRIP_ORDER,
  GRIPS,
  MAG_ORDER,
  MAGAZINES,
  MUZZLE_ORDER,
  MUZZLES,
  OPTIC_ORDER,
  OPTICS,
  SKIN_ORDER,
  SKINS,
  SLOT_ORDER,
  STAGE_META,
  STOCK_ORDER,
  STOCKS,
  TACTICAL_ORDER,
  TACTICALS,
  TIME_OF_DAY_LABELS,
  WEAPON_DAMAGE,
  WEAPONS,
} from '../game/weaponsData';

interface ArmoryMenuProps {
  hud: HudSnapshot;
  weaponThumbnails: Partial<Record<WeaponId, string>>;
  activeSlot: AttachmentSlot;
  onSelectSlot: (slot: AttachmentSlot) => void;
  sensitivity: number;
  muted: boolean;
  onToggleMute: () => void;
  onSensitivityChange: (val: number) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onSetEquippedSlot: (slotIndex: 0 | 1, id: WeaponId) => void;
  onSelectTactical: (id: TacticalId) => void;
  onOpenMapSelect: () => void;
  onSetAttachment: (
    weaponId: WeaponId,
    slot: keyof WeaponLoadout,
    value: SkinId | OpticId | StockId | GripId | MagId | MuzzleId
  ) => void;
  onEnterRange: () => void;
  onLeaveRoom?: () => void;
  onOpenLobby?: () => void;
  onSwitchTeam?: () => void;
  mobileControlsEnabled: boolean;
  onToggleMobileControls: () => void;
  onOpenHudCustomizer: () => void;
}

const SLOT_META: Record<AttachmentSlot, { jp: string; en: string }> = {
  skin: { jp: 'スキン', en: 'SKINS' },
  optic: { jp: 'スコープ', en: 'SCOPE' },
  stock: { jp: 'ストック', en: 'STOCK' },
  grip: { jp: 'グリップ', en: 'GRIP' },
  mag: { jp: 'マガジン', en: 'MAGAZINE' },
  muzzle: { jp: 'マズル', en: 'MUZZLE' },
};

const SIDEARM_IDS: WeaponId[] = ['glock17', 'm9'];
const SMG_IDS: WeaponId[] = ['m11a1', 'uzi', 'tommy', 'p90'];
const SHOTGUN_IDS: WeaponId[] = ['m870', 'mossberg500', 'ithaca37', 'benelli_m4'];
const RIFLE_IDS: WeaponId[] = ['m4', 'ak74', 'stg44'];
const SNIPER_IDS: WeaponId[] = ['kar98k', 'svd', 'm700', 'psg1'];

function AttachmentGlyph({ slot, id }: { slot: AttachmentSlot; id: string }) {
  const c = '#67e8f9';
  if (slot === 'optic') {
    if (id === 'none') {
      return (
        <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
          <path d="M4 14h20v2H4zM7 9h3v5H7zM18 9h3v5h-3zM13.5 10h1v4h-1z" fill="#94a3b8" />
        </svg>
      );
    }
    if (id === 'scope1x') {
      return (
        <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
          <rect x="6" y="13" width="16" height="3" rx="0.8" fill="#94a3b8" />
          <rect x="6" y="6" width="16" height="6.5" rx="1.6" fill={c} />
          <circle cx="14" cy="9.2" r="1.4" fill="#22c55e" />
        </svg>
      );
    }
    if (id === 'reddot') {
      return (
        <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
          <rect x="6" y="13" width="16" height="3" rx="1" fill="#cbd5e1" />
          <path d="M8 13V7c0-2 12-2 12 0v6" stroke="#cbd5e1" strokeWidth="2" fill="none" />
          <circle cx="14" cy="9.5" r="1.5" fill="#f43f5e" />
        </svg>
      );
    }
    if (id === 'acog') {
      return (
        <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
          <path d="M4 7h15l4-1.5v8L19 12H4V7z" fill={c} />
          <rect x="8" y="12" width="10" height="3.5" fill="#94a3b8" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
        <path d="M2 8h18l5-2v8l-5-2H2V8z" fill={c} />
        <rect x="12" y="5" width="3" height="3" fill="#facc15" />
        <rect x="7" y="12" width="2.5" height="4" fill="#94a3b8" />
        <rect x="16" y="12" width="2.5" height="4" fill="#94a3b8" />
      </svg>
    );
  }
  if (slot === 'stock') {
    return (
      <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
        <path
          d={
            id === 'lightweight'
              ? 'M4 6h18v10h-2V8H4V6zm0 4h14v2H4v-2z'
              : id === 'heavy'
                ? 'M4 6h19v11h-5l-6-4H4V6zm5-2h9v2H9V4z'
                : 'M4 6h18v10h-4l-6-4H4V6z'
          }
          fill={id === 'standard' ? '#94a3b8' : c}
        />
      </svg>
    );
  }
  if (slot === 'grip') {
    return (
      <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
        {id === 'none' ? (
          <rect x="4" y="8" width="20" height="3" rx="1" fill="#94a3b8" />
        ) : id === 'vertical' ? (
          <path d="M6 5h16v3H16.5v9h-5V8H6V5z" fill={c} />
        ) : (
          <path d="M4 5h20v3l-6 5H7l-3-5V5z" fill={c} />
        )}
      </svg>
    );
  }
  if (slot === 'mag') {
    return (
      <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
        {id === 'drum' ? (
          <>
            <rect x="11" y="3" width="6" height="7" fill={c} />
            <circle cx="9.5" cy="13" r="4.5" fill={c} />
            <circle cx="18.5" cy="13" r="4.5" fill={c} />
          </>
        ) : (
          <path
            d={id === 'extended' ? 'M10 2h7l-2 16H8l2-16z' : 'M10 4h7l-1.5 11H8.5L10 4z'}
            fill={id === 'standard' ? '#94a3b8' : c}
          />
        )}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
      {id === 'suppressor' ? (
        <rect x="3" y="6.5" width="22" height="7" rx="1.5" fill={c} />
      ) : id === 'compensator' ? (
        <path d="M5 6.5h17v7H5v-7zm4 2v3h2v-3H9zm5 0v3h2v-3h-2z" fill={c} />
      ) : (
        <rect x="7" y="7.5" width="14" height="5" rx="1" fill="#94a3b8" />
      )}
    </svg>
  );
}

export function ArmoryMenu({
  hud,
  weaponThumbnails,
  activeSlot,
  onSelectSlot,
  sensitivity,
  muted,
  onToggleMute,
  onSensitivityChange,
  onSelectWeapon,
  onSetEquippedSlot,
  onSelectTactical,
  onOpenMapSelect,
  onSetAttachment,
  onEnterRange,
  onLeaveRoom,
  onOpenLobby,
  onSwitchTeam,
  mobileControlsEnabled,
  onToggleMobileControls,
  onOpenHudCustomizer,
}: ArmoryMenuProps) {
  const [armoryView, setArmoryView] = useState<'collection' | 'customize'>('customize');
  const [targetEquipSlot, setTargetEquipSlot] = useState<0 | 1>(0);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const tapStartRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const lastTouchAtRef = useRef<number>(0);

  const makeTapProps = (action?: () => void, disabled = false) => ({
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      e.stopPropagation();
      if (disabled || !action) return;
      const t = e.changedTouches[0];
      if (t) {
        tapStartRef.current = { id: t.identifier, x: t.clientX, y: t.clientY };
      }
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
      e.stopPropagation();
      const start = tapStartRef.current;
      let matched: React.Touch | undefined;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const cand = e.changedTouches[i];
        if (!start || cand.identifier === start.id) {
          matched = cand;
          break;
        }
      }
      tapStartRef.current = null;
      if (disabled || !action || !matched) return;
      if (!start || Math.hypot(matched.clientX - start.x, matched.clientY - start.y) < 18) {
        e.preventDefault();
        lastTouchAtRef.current = performance.now();
        action();
      }
    },
    onTouchCancel: () => {
      tapStartRef.current = null;
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      if (disabled || !action) return;
      if (performance.now() - lastTouchAtRef.current < 650) return;
      action();
    },
  });

  const handleCopyInvite = () => {
    if (!hud.room) return;
    const url = new URL(window.location.href);
    url.searchParams.set('room', hud.room.roomCode);
    void navigator.clipboard?.writeText(url.toString());
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  };

  const handlePickWeaponFromGrid = (id: WeaponId) => {
    onSelectWeapon(id);
    const alreadyInSlot = hud.equippedWeapons.indexOf(id);
    if (alreadyInSlot === 0 || alreadyInSlot === 1) {
      setTargetEquipSlot(alreadyInSlot);
    } else {
      onSetEquippedSlot(targetEquipSlot, id);
    }
  };

  const activeSpec = WEAPONS[hud.weaponId];
  const activeOptic = OPTICS[hud.loadout.optic];
  const activeStock = STOCKS[hud.loadout.stock];
  const activeGrip = GRIPS[hud.loadout.grip];
  const activeMag = MAGAZINES[hud.loadout.mag];
  const activeMuzzle = MUZZLES[hud.loadout.muzzle];
  const activeSkin = SKINS[hud.loadout.skin];
  const activeDmg = WEAPON_DAMAGE[hud.weaponId];

  const effectiveMag = getEffectiveMagSize(activeSpec, hud.loadout.mag);
  const totalRecoilPct = Math.round(
    activeGrip.recoilMult * activeStock.recoilMult * activeMuzzle.recoilMult * 100
  );
  const totalAdsPct = Math.round(activeGrip.adsSpeedMult * activeStock.adsSpeedMult * 100);

  const isSlotCustomized = (slot: AttachmentSlot): boolean => {
    switch (slot) {
      case 'skin':
        return hud.loadout.skin !== 'standard';
      case 'optic':
        return hud.loadout.optic !== 'none';
      case 'stock':
        return hud.loadout.stock !== 'standard';
      case 'grip':
        return hud.loadout.grip !== 'none';
      case 'mag':
        return hud.loadout.mag !== 'standard';
      case 'muzzle':
        return hud.loadout.muzzle !== 'standard';
    }
  };

  const activeSlotDescription = (() => {
    switch (activeSlot) {
      case 'skin':
        return activeSkin.description;
      case 'optic':
        return activeOptic.description;
      case 'stock':
        return activeStock.description;
      case 'grip':
        return activeGrip.description;
      case 'mag':
        return activeMag.description;
      case 'muzzle':
        return activeMuzzle.description;
    }
  })();

  const renderCollectionCard = (id: WeaponId, heightClass: string) => {
    const w = WEAPONS[id];
    const dmg = WEAPON_DAMAGE[id];
    const selected = hud.weaponId === id;
    const equippedSlotIdx = hud.equippedWeapons.indexOf(id);
    const thumbUrl = weaponThumbnails[id];
    const isPellet = Boolean(w.pellets && w.pellets > 1);

    return (
      <div
        key={id}
        className={`group relative flex flex-col justify-between overflow-hidden border transition-all duration-150 ${heightClass} ${
          selected
            ? 'bg-gradient-to-b from-[#edf5fc]/30 via-[#c8dcec]/22 to-[#a4bed4]/24 border-[#7dd3fc]/85 shadow-[0_0_18px_rgba(79,209,197,0.22)]'
            : 'bg-gradient-to-b from-[#dce6f0]/18 via-[#b8c8d8]/12 to-[#8fa2b6]/14 border-white/18 hover:from-[#e6f0f9]/28 hover:to-[#c2d2e2]/22 hover:border-white/40'
        }`}
      >
        <button
          type="button"
          {...makeTapProps(() => handlePickWeaponFromGrid(id))}
          onDoubleClick={(e) => {
            e.stopPropagation();
            handlePickWeaponFromGrid(id);
            setArmoryView('customize');
          }}
          className="touch-manipulation relative flex-1 min-h-0 w-full flex items-center justify-center px-3 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4fd1c5]"
        >
          {thumbUrl ? (
            <img
              src={thumbUrl}
              alt={w.japaneseName}
              draggable={false}
              className="max-h-[86%] max-w-[86%] object-contain scale-x-[-1] pointer-events-none select-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.48)] transition-transform duration-150 group-hover:scale-x-[-1.05] group-hover:scale-y-[1.05]"
            />
          ) : (
            <WeaponSilhouette id={id} active={selected} className="w-24 h-10 opacity-90" />
          )}

          {/* Subtle top-left damage telemetry */}
          <span
            className={`absolute top-1 left-1.5 text-[9px] font-mono-tabular tracking-tight pointer-events-none transition-colors ${
              selected ? 'text-white font-semibold' : 'text-slate-200/70 group-hover:text-white/90'
            }`}
          >
            胴{dmg.body}
            {isPellet ? `×${w.pellets}` : ''} / 頭{dmg.head}
          </span>
        </button>

        {/* Top-right 1 / 2 quick slot assign buttons */}
        <div className="absolute top-1 right-1 flex items-center gap-0.5 z-10">
          {([0, 1] as const).map((idx) => {
            const isAssigned = equippedSlotIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                {...makeTapProps(() => {
                  onSelectWeapon(id);
                  onSetEquippedSlot(idx, id);
                  setTargetEquipSlot(idx);
                })}
                title={`持ち込み枠${idx + 1}にセット`}
                className={`touch-manipulation w-4.5 h-4.5 rounded-[2px] text-[9px] font-mono-tabular font-extrabold transition-colors cursor-pointer ${
                  isAssigned
                    ? idx === 0
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'bg-[#4fd1c5] text-slate-950 shadow-xs'
                    : 'bg-slate-950/45 text-slate-200/80 hover:bg-slate-950/80 hover:text-white border border-white/15'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Signature Valorant frosted bottom nameplate bar */}
        <button
          type="button"
          {...makeTapProps(() => handlePickWeaponFromGrid(id))}
          className={`touch-manipulation w-full px-2 py-0.5 text-center border-t transition-colors cursor-pointer shrink-0 ${
            selected
              ? 'bg-[#f1f5f9]/65 border-white/70 text-slate-950 font-extrabold'
              : 'bg-[#cbd5e1]/22 border-white/15 text-white/95 font-bold group-hover:bg-[#e2e8f0]/34'
          }`}
        >
          <span className="block text-[10px] sm:text-[11px] tracking-[0.12em] uppercase truncate">
            {w.japaneseName}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between select-none overflow-hidden transition-colors duration-200 ${
        armoryView === 'collection'
          ? 'pointer-events-auto bg-gradient-to-b from-[#364453]/88 via-[#445464]/84 to-[#26313e]/92 backdrop-blur-md'
          : 'pointer-events-none bg-gradient-to-b from-[#364453]/35 via-transparent to-[#26313e]/50 p-2.5 sm:p-4 md:p-5 gap-2'
      }`}
    >
      {/* ==================== VALORANT TOP NAVIGATION BAR ==================== */}
      <header
        className={`shrink-0 pointer-events-auto flex flex-wrap items-center justify-between gap-2 ${
          armoryView === 'collection'
            ? 'px-3 sm:px-6 py-2 border-b border-white/18 bg-[#1e2733]/78'
            : 'bg-[#1e2733]/82 backdrop-blur-md border border-white/18 rounded-xl px-3 py-2'
        }`}
      >
        {/* Zone 1: Room Status or Solo Lobby Link */}
        <div className="flex items-center gap-2 min-w-0">
          {hud.room ? (
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="text-xs font-extrabold text-white truncate max-w-[120px]">
                {hud.room.roomName}
              </span>
              <span className="text-[10px] font-bold text-[#4fd1c5] whitespace-nowrap">
                {hud.room.gameMode === 'team' ? 'チーム戦' : '個人戦'} · {hud.room.players.length}/
                {hud.room.maxPlayers}人
              </span>
              {hud.room.gameMode === 'team' && (() => {
                const me = hud.room.players.find((pl) => pl.id === hud.room?.localPlayerId);
                const isRed = me?.team === 'red';
                return (
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-extrabold whitespace-nowrap ${
                        isRed ? 'text-rose-400' : 'text-blue-400'
                      }`}
                    >
                      {isRed ? 'RED' : 'BLUE'}
                    </span>
                    {onSwitchTeam && (
                      <button
                        type="button"
                        {...makeTapProps(onSwitchTeam)}
                        className="touch-manipulation px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        チーム切替
                      </button>
                    )}
                  </div>
                );
              })()}
              <button
                type="button"
                {...makeTapProps(handleCopyInvite)}
                className="touch-manipulation flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-bold text-slate-100 cursor-pointer whitespace-nowrap"
              >
                {copiedInvite ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-300">完了</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#4fd1c5]" />
                    <span>招待</span>
                  </>
                )}
              </button>
              {onLeaveRoom && (
                <button
                  type="button"
                  {...makeTapProps(onLeaveRoom)}
                  title="ルームを退出"
                  className="touch-manipulation p-1 rounded bg-red-500/15 hover:bg-red-500/30 border border-red-400/30 text-red-300 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="font-display text-xs sm:text-sm font-extrabold tracking-[0.16em] text-white whitespace-nowrap shrink-0">
                ARSENAL
              </span>
              {onOpenLobby && (
                <button
                  type="button"
                  {...makeTapProps(onOpenLobby)}
                  className="touch-manipulation px-2.5 py-1 rounded bg-[#4fd1c5]/15 hover:bg-[#4fd1c5]/25 border border-[#4fd1c5]/50 text-[11px] font-bold text-[#4fd1c5] cursor-pointer whitespace-nowrap shrink-0"
                >
                  対戦ロビーへ
                </button>
              )}
            </div>
          )}
        </div>

        {/* Zone 2: Valorant-style Center Nav (COLLECTION / DEPLOY / CUSTOMIZE / MAP) */}
        <nav className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            {...makeTapProps(() => setArmoryView('collection'))}
            className={`touch-manipulation relative px-2 py-1 text-xs sm:text-sm font-extrabold tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              armoryView === 'collection'
                ? 'text-[#fef08a]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            武器選択
            {armoryView === 'collection' && (
              <span className="absolute left-0 right-0 -bottom-2 h-[2px] bg-[#fef08a]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            {...makeTapProps(onOpenMapSelect)}
            className="touch-manipulation relative flex items-center gap-1 px-2 py-1 text-xs sm:text-sm font-extrabold tracking-[0.14em] text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-300" />
            <span>マップ選択</span>
          </button>

          <button
            type="button"
            {...makeTapProps(onEnterRange)}
            className="touch-manipulation flex items-center gap-1.5 px-4 sm:px-6 py-1.5 bg-gradient-to-b from-[#f0f6fc] to-[#cbd7e3] hover:from-white hover:to-[#dce6f0] text-slate-950 font-extrabold text-xs sm:text-sm tracking-[0.14em] border border-white/80 shadow-[0_2px_12px_rgba(255,255,255,0.2)] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 -skew-x-12"
          >
            <span className="skew-x-12 flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5" />
              <span>{hud.room ? '戦闘へ出撃' : '射撃場へ出撃'}</span>
            </span>
          </button>

          <button
            type="button"
            {...makeTapProps(() => setArmoryView('customize'))}
            className={`touch-manipulation relative flex items-center gap-1.5 px-2 py-1 text-xs sm:text-sm font-extrabold tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              armoryView === 'customize'
                ? 'text-[#4fd1c5]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>3Dカスタム</span>
            {armoryView === 'customize' && (
              <span className="absolute left-0 right-0 -bottom-2 h-[2px] bg-[#4fd1c5]" aria-hidden="true" />
            )}
          </button>
        </nav>

        {/* Zone 3: Real Utility Controls (Touch / Sensitivity / Mute) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            {...makeTapProps(onToggleMobileControls)}
            aria-label="タッチ操作切替"
            title="モバイル用タッチ操作のON/OFF"
            className={`touch-manipulation flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mobileControlsEnabled
                ? 'bg-[#4fd1c5]/15 border-[#4fd1c5] text-[#4fd1c5]'
                : 'bg-white/5 border-white/15 text-slate-300 hover:border-white/30'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{mobileControlsEnabled ? 'タッチON' : 'タッチOFF'}</span>
          </button>

          {mobileControlsEnabled && (
            <button
              type="button"
              {...makeTapProps(onOpenHudCustomizer)}
              aria-label="ボタン配置編集"
              className="touch-manipulation flex items-center gap-1 px-2 py-1 rounded border bg-white/5 border-amber-400/45 text-amber-300 hover:bg-amber-400/15 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Move className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="flex items-center gap-1.5 bg-white/5 border border-white/15 rounded px-2 py-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#4fd1c5] shrink-0" />
            <input
              type="range"
              aria-label="マウス・視点感度"
              min={0.2}
              max={3.0}
              step={0.05}
              value={sensitivity}
              onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
              className="touch-pan-x w-12 sm:w-16 accent-[#4fd1c5] cursor-pointer"
            />
            <span className="text-[10px] font-mono-tabular text-slate-200 w-7 text-right">
              {sensitivity.toFixed(1)}x
            </span>
          </div>

          <button
            type="button"
            {...makeTapProps(onToggleMute)}
            aria-label={muted ? '音声オン' : 'ミュート'}
            className="touch-manipulation bg-white/5 hover:bg-white/15 border border-white/15 rounded p-1.5 text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* ==================== VIEW 1: VALORANT 4-COLUMN COLLECTION GRID ==================== */}
      {armoryView === 'collection' ? (
        <div className="flex-1 min-h-0 flex flex-col max-w-[1380px] w-full mx-auto px-3 sm:px-6 py-2 sm:py-3 gap-2.5 overflow-hidden">
          {/* Sub-bar: Equipped Slots (1 / 2 / 3) + Active Weapon Ballistics & Quick Customize */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/12">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="text-[10px] font-bold tracking-[0.14em] text-slate-300 mr-1">
                持ち込み装備:
              </span>
              {([0, 1] as const).map((slotIdx) => {
                const eqId = hud.equippedWeapons[slotIdx];
                const eqSpec = WEAPONS[eqId];
                const isTarget = targetEquipSlot === slotIdx;
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    {...makeTapProps(() => {
                      setTargetEquipSlot(slotIdx);
                      onSelectWeapon(eqId);
                    })}
                    className={`touch-manipulation flex items-center gap-2 px-2.5 py-1 border text-left transition-colors cursor-pointer whitespace-nowrap ${
                      isTarget
                        ? 'bg-[#e2edf7]/25 border-[#7dd3fc] text-white'
                        : 'bg-[#1e2733]/55 border-white/15 text-slate-200 hover:border-white/35'
                    }`}
                  >
                    <span
                      className={`font-mono-tabular text-[10px] font-extrabold px-1 rounded-[2px] ${
                        slotIdx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#4fd1c5] text-slate-950'
                      }`}
                    >
                      枠{slotIdx + 1}
                    </span>
                    <span className="text-[11px] font-bold">{eqSpec.japaneseName}</span>
                  </button>
                );
              })}

              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#1e2733]/55 border border-white/15 text-slate-200 whitespace-nowrap">
                <span className="font-mono-tabular text-[10px] font-extrabold text-slate-400">
                  枠3
                </span>
                <span className="text-[11px] font-bold">
                  {TACTICALS[hud.equippedTactical].shortName} ×{TACTICALS[hud.equippedTactical].maxCount}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-200">
                <span className="font-display font-extrabold text-white text-xs sm:text-sm">
                  {activeSpec.japaneseName}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-amber-300">
                  胴{activeDmg.body}
                  {activeSpec.pellets ? `×${activeSpec.pellets}` : ''} / 頭{activeDmg.head}
                </span>
                <span className="text-slate-400 hidden sm:inline">·</span>
                <span className="hidden sm:inline text-slate-300">装弾 {effectiveMag}発</span>
              </div>
              <button
                type="button"
                {...makeTapProps(() => setArmoryView('customize'))}
                className="touch-manipulation flex items-center gap-1.5 px-3 py-1 bg-[#4fd1c5]/20 hover:bg-[#4fd1c5]/35 border border-[#4fd1c5]/70 text-[#99f6e4] text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>スキン・パーツ設定</span>
              </button>
            </div>
          </div>

          {/* 4-Column Valorant Arsenal Grid */}
          <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 xl:gap-4 overflow-y-auto lg:overflow-y-auto pr-0.5">
            {/* COLUMN 1: SIDEARMS + STAGE & TIME SETTINGS */}
            <div className="flex flex-col gap-3 min-w-0">
              <section className="flex flex-col gap-1.5">
                <h2 className="text-[11px] font-extrabold tracking-[0.22em] text-white/90 text-center">
                  SIDEARMS
                </h2>
                <div className="flex flex-col gap-1.5">
                  {SIDEARM_IDS.map((id) =>
                    renderCollectionCard(id, 'h-[76px] xl:h-[92px]')
                  )}
                </div>
              </section>

              {/* Active Map Launch Card (Map Selection is separated into its own full-screen view) */}
              <section className="flex flex-col gap-2 mt-auto bg-[#1e2733]/60 border border-white/15 p-3">
                <div className="flex items-center justify-between text-[10px] font-extrabold tracking-[0.18em] text-slate-300 border-b border-white/12 pb-1">
                  <span>CURRENT MAP</span>
                  <span className="text-amber-300 font-mono-tabular">
                    {TIME_OF_DAY_LABELS[hud.timeOfDay]}
                  </span>
                </div>

                <div>
                  <div className="font-display text-base font-black text-white">
                    {STAGE_META[hud.stageId].label}
                  </div>
                  <div className="text-[10px] font-mono-tabular text-slate-300">
                    {STAGE_META[hud.stageId].englishName} · {STAGE_META[hud.stageId].coords}
                  </div>
                </div>

                <button
                  type="button"
                  {...makeTapProps(onOpenMapSelect)}
                  className="touch-manipulation w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-[#2a3644] hover:bg-[#38495c] border border-white/25 hover:border-amber-300/75 text-xs font-extrabold text-white transition-colors cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-300" />
                  <span>マップ選択画面を開く</span>
                </button>
              </section>
            </div>

            {/* COLUMN 2: SMGS + SHOTGUNS */}
            <div className="flex flex-col gap-3 min-w-0">
              <section className="flex flex-col gap-1.5">
                <h2 className="text-[11px] font-extrabold tracking-[0.22em] text-white/90 text-center">
                  SMGS
                </h2>
                <div className="flex flex-col gap-1.5">
                  {SMG_IDS.map((id) =>
                    renderCollectionCard(id, 'h-[58px] xl:h-[66px]')
                  )}
                </div>
              </section>

              <section className="flex flex-col gap-1.5">
                <h2 className="text-[11px] font-extrabold tracking-[0.22em] text-white/90 text-center">
                  SHOTGUNS
                </h2>
                <div className="flex flex-col gap-1.5">
                  {SHOTGUN_IDS.map((id) =>
                    renderCollectionCard(id, 'h-[58px] xl:h-[66px]')
                  )}
                </div>
              </section>
            </div>

            {/* COLUMN 3: RIFLES + SELECTED WEAPON LOADOUT SUMMARY */}
            <div className="flex flex-col gap-3 min-w-0">
              <section className="flex flex-col gap-1.5">
                <h2 className="text-[11px] font-extrabold tracking-[0.22em] text-white/90 text-center">
                  RIFLES
                </h2>
                <div className="flex flex-col gap-2">
                  {RIFLE_IDS.map((id) =>
                    renderCollectionCard(id, 'h-[92px] xl:h-[110px]')
                  )}
                </div>
              </section>

              {/* Selected Weapon Detail Card */}
              <section className="mt-auto bg-[#1e2733]/55 border border-white/15 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-1.5">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">
                      {activeSpec.japaneseName}
                    </div>
                    <div className="text-[10px] font-mono-tabular text-slate-300 truncate">
                      {activeSpec.category} · {activeSpec.caliber}
                    </div>
                  </div>
                  <button
                    type="button"
                    {...makeTapProps(() => setArmoryView('customize'))}
                    className="touch-manipulation shrink-0 px-2.5 py-1 bg-[#4fd1c5] hover:bg-[#81e6d9] text-slate-950 text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                  >
                    3Dカスタム
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] font-mono-tabular text-slate-200">
                  <div>
                    スキン: <span className="text-white font-bold">{activeSkin.name}</span>
                  </div>
                  <div>
                    照準器: <span className="text-white font-bold">{activeOptic.name}</span>
                  </div>
                  <div>
                    反動制御: <span className="text-[#4fd1c5] font-bold">{totalRecoilPct}%</span>
                  </div>
                  <div>
                    ADS速度: <span className="text-[#4fd1c5] font-bold">{totalAdsPct}%</span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-300/90 leading-relaxed line-clamp-2">
                  {activeSpec.description}
                </p>
              </section>
            </div>

            {/* COLUMN 4: SNIPERS + TACTICAL (MELEE POSITION) */}
            <div className="flex flex-col gap-3 min-w-0">
              <section className="flex flex-col gap-1.5">
                <h2 className="text-[11px] font-extrabold tracking-[0.22em] text-white/90 text-center">
                  SNIPERS
                </h2>
                <div className="flex flex-col gap-1.5">
                  {SNIPER_IDS.map((id) =>
                    renderCollectionCard(id, 'h-[70px] xl:h-[84px]')
                  )}
                </div>
              </section>

              <section className="flex flex-col gap-1.5 mt-auto">
                <h2 className="text-[11px] font-extrabold tracking-[0.22em] text-white/90 text-center">
                  TACTICAL
                </h2>
                <div className="grid grid-cols-3 gap-1.5">
                  {TACTICAL_ORDER.map((tid) => {
                    const tSpec = TACTICALS[tid];
                    const active = hud.equippedTactical === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        {...makeTapProps(() => onSelectTactical(tid))}
                        title={tSpec.description}
                        className={`touch-manipulation flex flex-col justify-between overflow-hidden border h-[82px] xl:h-[94px] transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-b from-[#edf5fc]/30 via-[#c8dcec]/22 to-[#a4bed4]/24 border-[#7dd3fc]/85 shadow-[0_0_16px_rgba(79,209,197,0.2)]'
                            : 'bg-gradient-to-b from-[#dce6f0]/18 via-[#b8c8d8]/12 to-[#8fa2b6]/14 border-white/18 hover:from-[#e6f0f9]/28 hover:to-[#c2d2e2]/22 hover:border-white/40'
                        }`}
                      >
                        <div className="flex-1 min-h-0 flex items-center justify-center p-1">
                          <TacticalRealisticIcon id={tid} className="w-10 h-10 drop-shadow" />
                        </div>
                        <div
                          className={`w-full px-1 py-0.5 text-center border-t ${
                            active
                              ? 'bg-[#f1f5f9]/65 border-white/70 text-slate-950 font-extrabold'
                              : 'bg-[#cbd5e1]/22 border-white/15 text-white/95 font-bold'
                          }`}
                        >
                          <span className="block text-[9px] sm:text-[10px] tracking-wider truncate">
                            {tSpec.shortName}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>

          {hud.room && (
            <div className="shrink-0 flex items-center gap-2 pt-1.5 border-t border-white/12 text-[10px] text-slate-300 overflow-x-auto">
              <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="shrink-0 font-bold">参加中:</span>
              {hud.room.players.map((p) => (
                <span
                  key={p.id}
                  className="px-2 py-0.5 bg-[#1e2733]/75 border border-white/15 text-[10px] font-semibold truncate max-w-[110px] shrink-0"
                >
                  {p.name}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ==================== VIEW 2: 3D CUSTOMIZATION STUDIO ==================== */
        <>
          <div className="flex-1 min-h-0 flex flex-col md:flex-row md:items-stretch justify-between gap-2 md:gap-4 overflow-hidden">
            {/* Left Compact Info + Back to Valorant Grid */}
            <div className="pointer-events-auto flex flex-col gap-2 w-full md:w-56 shrink-0">
              <button
                type="button"
                {...makeTapProps(() => setArmoryView('collection'))}
                className="touch-manipulation flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e2733]/82 hover:bg-[#2a3848] backdrop-blur-md border border-[#7dd3fc]/60 text-[#7dd3fc] text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>武器選択一覧へ戻る</span>
              </button>

              <div className="bg-[#1e2733]/82 backdrop-blur-md border border-white/18 rounded-xl p-2.5 flex flex-col gap-2">
                <div>
                  <div className="font-display text-base font-extrabold text-white truncate">
                    {activeSpec.japaneseName}
                  </div>
                  <div className="text-[10px] font-mono-tabular text-slate-300">
                    {activeSpec.category} · {activeSpec.caliber}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1 text-[10px] font-mono-tabular text-amber-300 border-t border-white/12 pt-1.5">
                  <span>胴 {activeDmg.body}{activeSpec.pellets ? `×${activeSpec.pellets}` : ''}</span>
                  <span>頭 {activeDmg.head}</span>
                  <span>装弾 {effectiveMag}発</span>
                  <span>反動 {totalRecoilPct}%</span>
                  <span>ADS {totalAdsPct}%</span>
                  <span>倍率 {activeOptic.zoomLabel}</span>
                </div>

                <div className="pt-1.5 border-t border-white/12 flex flex-col gap-1">
                  <div className="text-[10px] font-bold text-slate-300">持ち込み枠に登録</div>
                  <div className="grid grid-cols-2 gap-1">
                    {([0, 1] as const).map((idx) => {
                      const assigned = hud.equippedWeapons[idx] === hud.weaponId;
                      return (
                        <button
                          key={idx}
                          type="button"
                          {...makeTapProps(() => onSetEquippedSlot(idx, hud.weaponId))}
                          className={`touch-manipulation px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                            assigned
                              ? idx === 0
                                ? 'bg-amber-400 border-amber-200 text-slate-950 font-extrabold'
                                : 'bg-[#4fd1c5] border-[#99f6e4] text-slate-950 font-extrabold'
                              : 'bg-[#26313e]/80 border-white/18 text-slate-200 hover:bg-[#364453] hover:border-white/35'
                          }`}
                        >
                          {assigned ? `枠${idx + 1} 装備中` : `枠${idx + 1} にセット`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="hidden md:block px-1.5 text-[11px] text-slate-300/90 leading-snug line-clamp-3">
                {activeSpec.description}
              </div>
            </div>

            {/* Open Center 3D Viewport */}
            <div className="flex-1 min-h-[100px] min-w-0 flex flex-col items-center justify-end self-stretch pb-1">
              <div className="text-[10px] sm:text-[11px] text-slate-200/90 tracking-wide text-center px-2">
                <span className="hidden md:inline">
                  ドラッグで360°回転 · ホイールでズーム · 3Dパーツをクリックして部位選択
                </span>
                <span className="md:hidden">
                  スワイプで360°回転 · ピンチでズーム · パーツをタップで選択
                </span>
              </div>
            </div>

            {/* Right Vertical Slot Options Drawer */}
            <div className="pointer-events-auto w-full md:w-60 lg:w-64 shrink-0 md:self-center bg-[#1e2733]/82 backdrop-blur-md border border-white/18 rounded-xl p-2 sm:p-3 flex flex-col max-h-[24vh] sm:max-h-[28vh] md:max-h-full min-h-0">
              <div className="flex items-center justify-between pb-1.5 sm:pb-2 mb-1.5 sm:mb-2 border-b border-white/12">
                <span className="font-display text-[11px] sm:text-xs font-extrabold tracking-widest text-[#4fd1c5]">
                  {SLOT_META[activeSlot].en} / {SLOT_META[activeSlot].jp}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:flex md:flex-col gap-1.5 sm:gap-2 overflow-y-auto touch-pan-y pr-0.5">
                {activeSlot === 'skin' &&
                  SKIN_ORDER.map((skinId) => {
                    const skin = SKINS[skinId];
                    const active = hud.loadout.skin === skinId;
                    return (
                      <button
                        key={skinId}
                        type="button"
                        {...makeTapProps(() => onSetAttachment(hud.weaponId, 'skin', skinId))}
                        className={`touch-manipulation flex items-center gap-3 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#edf5fc]/22 via-[#c8dcec]/16 to-[#2a3644]/90 border-[#7dd3fc] text-white shadow-[0_0_12px_rgba(79,209,197,0.18)]'
                            : 'bg-[#26313e]/75 border-white/15 text-slate-200 hover:bg-[#324254]/85 hover:border-white/35'
                        }`}
                      >
                        <div
                          className="w-11 h-9 rounded-md border border-white/25 shrink-0"
                          style={{ background: skin.swatchCss }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{skin.name}</div>
                          <div className="text-[10px] font-mono-tabular text-slate-400 truncate">
                            {skin.englishName}
                          </div>
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                        )}
                      </button>
                    );
                  })}

                {activeSlot === 'optic' &&
                  OPTIC_ORDER.map((optId) => {
                    const opt = OPTICS[optId];
                    const active = hud.loadout.optic === optId;
                    return (
                      <button
                        key={optId}
                        type="button"
                        {...makeTapProps(() => onSetAttachment(hud.weaponId, 'optic', optId))}
                        className={`touch-manipulation flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#edf5fc]/22 via-[#c8dcec]/16 to-[#2a3644]/90 border-[#7dd3fc] text-white shadow-[0_0_12px_rgba(79,209,197,0.18)]'
                            : 'bg-[#26313e]/75 border-white/15 text-slate-200 hover:bg-[#324254]/85 hover:border-white/35'
                        }`}
                      >
                        <AttachmentGlyph slot="optic" id={optId} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{opt.name}</div>
                          <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">
                            倍率 {opt.zoomLabel}
                          </div>
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                        )}
                      </button>
                    );
                  })}

                {activeSlot === 'stock' &&
                  STOCK_ORDER.map((stockId) => {
                    const stock = STOCKS[stockId];
                    const active = hud.loadout.stock === stockId;
                    const recPct = Math.round((stock.recoilMult - 1) * 100);
                    const adsPct = Math.round((stock.adsSpeedMult - 1) * 100);
                    return (
                      <button
                        key={stockId}
                        type="button"
                        {...makeTapProps(() => onSetAttachment(hud.weaponId, 'stock', stockId))}
                        className={`touch-manipulation flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#edf5fc]/22 via-[#c8dcec]/16 to-[#2a3644]/90 border-[#7dd3fc] text-white shadow-[0_0_12px_rgba(79,209,197,0.18)]'
                            : 'bg-[#26313e]/75 border-white/15 text-slate-200 hover:bg-[#324254]/85 hover:border-white/35'
                        }`}
                      >
                        <AttachmentGlyph slot="stock" id={stockId} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{stock.name}</div>
                          <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">
                            {stockId === 'standard'
                              ? '標準バランス'
                              : `${recPct < 0 ? `反動${recPct}%` : `ADS+${adsPct}%`}`}
                          </div>
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                        )}
                      </button>
                    );
                  })}

                {activeSlot === 'grip' &&
                  GRIP_ORDER.map((gripId) => {
                    const grip = GRIPS[gripId];
                    const active = hud.loadout.grip === gripId;
                    const redPct = Math.round((1 - grip.recoilMult) * 100);
                    return (
                      <button
                        key={gripId}
                        type="button"
                        {...makeTapProps(() => onSetAttachment(hud.weaponId, 'grip', gripId))}
                        className={`touch-manipulation flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#edf5fc]/22 via-[#c8dcec]/16 to-[#2a3644]/90 border-[#7dd3fc] text-white shadow-[0_0_12px_rgba(79,209,197,0.18)]'
                            : 'bg-[#26313e]/75 border-white/15 text-slate-200 hover:bg-[#324254]/85 hover:border-white/35'
                        }`}
                      >
                        <AttachmentGlyph slot="grip" id={gripId} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{grip.name}</div>
                          <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">
                            {redPct > 0 ? `反動-${redPct}%` : '標準'}
                          </div>
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                        )}
                      </button>
                    );
                  })}

                {activeSlot === 'mag' &&
                  MAG_ORDER.map((magId) => {
                    const mag = MAGAZINES[magId];
                    const cap = getEffectiveMagSize(activeSpec, magId);
                    const active = hud.loadout.mag === magId;
                    return (
                      <button
                        key={magId}
                        type="button"
                        {...makeTapProps(() => onSetAttachment(hud.weaponId, 'mag', magId))}
                        className={`touch-manipulation flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#edf5fc]/22 via-[#c8dcec]/16 to-[#2a3644]/90 border-[#7dd3fc] text-white shadow-[0_0_12px_rgba(79,209,197,0.18)]'
                            : 'bg-[#26313e]/75 border-white/15 text-slate-200 hover:bg-[#324254]/85 hover:border-white/35'
                        }`}
                      >
                        <AttachmentGlyph slot="mag" id={magId} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{mag.name}</div>
                          <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">{cap}発</div>
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                        )}
                      </button>
                    );
                  })}

                {activeSlot === 'muzzle' &&
                  MUZZLE_ORDER.map((muzzleId) => {
                    const muzzle = MUZZLES[muzzleId];
                    const active = hud.loadout.muzzle === muzzleId;
                    const redPct = Math.round((1 - muzzle.recoilMult) * 100);
                    return (
                      <button
                        key={muzzleId}
                        type="button"
                        {...makeTapProps(() => onSetAttachment(hud.weaponId, 'muzzle', muzzleId))}
                        className={`touch-manipulation flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#edf5fc]/22 via-[#c8dcec]/16 to-[#2a3644]/90 border-[#7dd3fc] text-white shadow-[0_0_12px_rgba(79,209,197,0.18)]'
                            : 'bg-[#26313e]/75 border-white/15 text-slate-200 hover:bg-[#324254]/85 hover:border-white/35'
                        }`}
                      >
                        <AttachmentGlyph slot="muzzle" id={muzzleId} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{muzzle.name}</div>
                          <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">
                            {muzzle.suppressed
                              ? `消音 · 反動-${redPct}%`
                              : redPct > 0
                                ? `反動-${redPct}%`
                                : '標準'}
                          </div>
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                        )}
                      </button>
                    );
                  })}
              </div>

              <div className="hidden md:block mt-2.5 pt-2 border-t border-white/12 text-[11px] text-slate-300 leading-snug">
                {activeSlotDescription}
              </div>
            </div>
          </div>

          {/* Bottom Bar for 3D Customize View */}
          <div className="shrink-0 flex items-center justify-between gap-2 sm:gap-3">
            <button
              type="button"
              {...makeTapProps(onEnterRange)}
              className="touch-manipulation flex shrink-0 pointer-events-auto items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg bg-gradient-to-b from-[#f0f6fc] to-[#cbd7e3] hover:from-white hover:to-[#dce6f0] border border-white/80 text-slate-950 font-extrabold text-xs sm:text-sm shadow-[0_2px_12px_rgba(255,255,255,0.2)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{hud.room ? '戦闘へ出撃' : '射撃場へ出撃'}</span>
            </button>

            <div className="pointer-events-auto mx-auto flex items-center gap-1 sm:gap-1.5 overflow-x-auto max-w-full touch-pan-x bg-[#1e2733]/82 backdrop-blur-md border border-white/18 rounded-xl p-1 sm:p-1.5 shadow-xl">
              {SLOT_ORDER.map((slot) => {
                const active = activeSlot === slot;
                const customized = isSlotCustomized(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    {...makeTapProps(() => onSelectSlot(slot))}
                    className={`touch-manipulation shrink-0 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs tracking-wide transition-colors cursor-pointer whitespace-nowrap -skew-x-6 ${
                      active
                        ? 'bg-[#4fd1c5] text-slate-950 font-extrabold'
                        : 'text-slate-200 hover:bg-[#364453]/70 font-semibold'
                    }`}
                  >
                    <span className="skew-x-6 flex items-center gap-1.5">
                      <span>{SLOT_META[slot].jp}</span>
                      {customized && (
                        <span
                          className={`w-1.5 h-1.5 rounded-xs ${
                            active ? 'bg-slate-950' : 'bg-emerald-400'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block w-68 text-right text-[11px] font-mono-tabular text-slate-200/80">
              1/2・Q 切替 · H 回復 · C しゃがみ · Shift スライド · Tab 射撃場
            </div>
          </div>
        </>
      )}
    </div>
  );
}
