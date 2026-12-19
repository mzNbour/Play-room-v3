import {
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Swords,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { normalizeRoomCode, roomDirectory } from '../game/network';
import type { GameMode, PublicRoomListing, StageId, TimeOfDay } from '../game/types';
import { STAGE_META, TIME_OF_DAY_LABELS } from '../game/weaponsData';

interface LobbyOverlayProps {
  username: string;
  onUsernameChange: (name: string) => void;
  stageId: StageId;
  timeOfDay: TimeOfDay;
  onOpenMapSelect: () => void;
  initialRoomCode: string;
  connecting: boolean;
  error: string | null;
  onCreateRoom: (opts: {
    roomName: string;
    gameMode: GameMode;
    stageId: StageId;
    timeOfDay: TimeOfDay;
    maxPlayers: number;
    scoreLimit: number;
  }) => void;
  onJoinRoom: (roomCode: string) => void;
  onSoloPractice: () => void;
}

export function LobbyOverlay({
  username,
  onUsernameChange,
  stageId,
  timeOfDay,
  onOpenMapSelect,
  initialRoomCode,
  connecting,
  error,
  onCreateRoom,
  onJoinRoom,
  onSoloPractice,
}: LobbyOverlayProps) {
  const [roomName, setRoomName] = useState<string>('');
  const [gameMode, setGameMode] = useState<GameMode>('team');
  const [maxPlayers, setMaxPlayers] = useState<number>(4);
  const [scoreLimit, setScoreLimit] = useState<number>(20);
  const [joinCode, setJoinCode] = useState<string>(initialRoomCode);
  const [showCodeBar, setShowCodeBar] = useState<boolean>(Boolean(initialRoomCode));
  const [rooms, setRooms] = useState<PublicRoomListing[]>([]);
  const codeInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = roomDirectory.subscribe((list) => {
      setRooms(list);
    });
    return unsub;
  }, []);

  const validName = username.trim().length >= 1;
  const validJoinCode = normalizeRoomCode(joinCode).length >= 4;
  const effectiveRoomName = roomName.trim() || `${username.trim() || 'Player'}のルーム`;
  const activeStageMeta = STAGE_META[stageId];

  const handleOpenCodeInput = () => {
    setShowCodeBar(true);
    window.setTimeout(() => codeInputRef.current?.focus(), 40);
  };

  const handleCreate = () => {
    if (!validName || connecting) {
      nameInputRef.current?.focus();
      return;
    }
    onCreateRoom({
      roomName: effectiveRoomName,
      gameMode,
      stageId,
      timeOfDay,
      maxPlayers,
      scoreLimit: gameMode === 'team' ? 0 : scoreLimit,
    });
  };

  const handleSelectMode = (mode: GameMode) => {
    setGameMode(mode);
    if (mode === 'team' && maxPlayers === 3) {
      setMaxPlayers(4);
    }
  };

  // Flanking 4 party-banner slots around the central local player card
  const leftRooms = [rooms[0] ?? null, rooms[1] ?? null];
  const rightRooms = [rooms[2] ?? null, rooms[3] ?? null];

  const renderSideSlot = (rm: PublicRoomListing | null, slotKey: string) => {
    if (!rm) {
      return (
        <button
          key={slotKey}
          type="button"
          onClick={handleOpenCodeInput}
          aria-label="招待コードでルームに参加"
          className="hidden lg:flex flex-col items-center justify-center w-[172px] xl:w-[196px] h-[332px] xl:h-[364px] border border-[#324152] bg-[#1d2733] hover:bg-[#24303f] hover:border-[#4b5f75] transition-colors duration-150 cursor-pointer group shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ebe7df]"
        >
          <div className="w-11 h-11 border border-[#445569] group-hover:border-[#89a0b8] bg-[#24303f] group-hover:bg-[#2d3b4d] flex items-center justify-center text-[#9db0c4] group-hover:text-[#ebe7df] transition-colors duration-150">
            <Plus className="w-5 h-5" />
          </div>
          <span className="mt-3 text-[11px] font-semibold tracking-[0.12em] text-[#96a8bb] group-hover:text-[#ebe7df] transition-colors whitespace-nowrap">
            コード参加
          </span>
        </button>
      );
    }

    const isFull = rm.playerCount >= rm.maxPlayers;
    const disabled = !validName || connecting || isFull;
    const rmMeta = STAGE_META[rm.stageId];
    const isTeam = rm.gameMode === 'team';

    return (
      <div
        key={rm.roomCode}
        className="hidden lg:flex flex-col items-center w-[180px] xl:w-[202px] shrink-0"
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => onJoinRoom(rm.roomCode)}
          className={`group w-full flex flex-col border transition-transform duration-150 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ebe7df] ${
            isTeam
              ? 'border-[#4a7c8c] hover:border-[#79b3c4]'
              : 'border-[#457868] hover:border-[#74b09d]'
          } ${disabled ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer hover:-translate-y-1'}`}
        >
          {/* Solid Harmonious Banner Surface */}
          <div
            className={`relative w-full h-[218px] xl:h-[248px] flex flex-col items-center justify-center ${
              isTeam ? 'bg-[#213644]' : 'bg-[#203833]'
            }`}
          >
            <div className="absolute inset-3 border border-white/10 pointer-events-none" />
            <div
              className={`w-16 h-16 rotate-45 border flex items-center justify-center ${
                isTeam ? 'border-[#79b3c4]/55 bg-[#2a4557]' : 'border-[#74b09d]/55 bg-[#284740]'
              }`}
            >
              <div className="-rotate-45">
                {isTeam ? (
                  <Shield className="w-7 h-7 text-[#9ad0de]" />
                ) : (
                  <Swords className="w-7 h-7 text-[#97cdb9]" />
                )}
              </div>
            </div>

            <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold tracking-wide text-[#dbe4ec]">
              <span>{isTeam ? 'チーム戦' : '個人戦'}</span>
              <span className="font-mono-tabular">
                {rm.playerCount}/{rm.maxPlayers}
              </span>
            </div>
          </div>

          {/* Signature Off-White Nameplate Band */}
          <div className="w-full bg-[#ebe7df] text-[#161e27] px-3 py-2 text-center border-y border-[#d8d2c7]">
            <div className="text-xs font-bold truncate leading-tight">{rm.roomName}</div>
            <div className="text-[11px] font-medium text-[#526071] truncate mt-0.5">
              {rm.hostName}
            </div>
          </div>

          {/* Lower Metadata Band */}
          <div className="w-full px-3 py-2.5 bg-[#1d2733] flex flex-col items-center gap-0.5">
            <div className="text-[11px] font-semibold text-[#d4a96a] truncate max-w-full">
              {rmMeta?.label ?? rm.stageId}
            </div>
            <div className="text-[11px] font-mono-tabular text-[#b4c2d1]">
              {rm.gameMode === 'team'
                ? '全滅勝利'
                : rm.scoreLimit > 0
                  ? `${rm.scoreLimit}キル先取`
                  : '無制限'}
            </div>
            <div className="mt-1 text-[11px] font-bold tracking-[0.08em] text-[#72b8b3] group-hover:text-[#ebe7df] transition-colors">
              {isFull ? '満員' : connecting ? '接続中' : '参加する'}
            </div>
          </div>
        </button>

        {/* Pointed Pennant Chevron */}
        <svg
          viewBox="0 0 180 28"
          className="w-full h-6 -mt-px pointer-events-none"
          aria-hidden="true"
        >
          <polygon points="0,0 180,0 90,26" fill="#1d2733" />
          <polyline
            points="0,0 90,26 180,0"
            fill="none"
            stroke={isTeam ? '#4a7c8c' : '#457868'}
            strokeWidth="1.2"
          />
        </svg>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between select-none overflow-y-auto lg:overflow-hidden touch-pan-y text-[#ebe7df] bg-[#161e27]">
      {/* Subtle Solid-Color Framing Hairlines (no photos or gradients) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="hidden md:block absolute inset-x-0 top-[20%] h-px bg-[#263240]" />
        <div className="hidden md:block absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-[560px] border-x border-[#212c39]" />
      </div>

      {/* ==================== TOP BAR (Single Row, Clean 3-Zone) ==================== */}
      <header className="relative z-10 shrink-0 flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8 h-14 bg-[#1d2733] border-b border-[#2e3d4f]">
        {/* Zone 1: Single wordmark */}
        <div className="font-display text-sm sm:text-base font-bold tracking-[0.22em] text-[#ebe7df] whitespace-nowrap shrink-0">
          ARSENAL
        </div>

        {/* Zone 2: Valorant-style clean text mode tabs */}
        <nav
          aria-label="ロビーモード選択"
          className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar h-full"
        >
          <button
            type="button"
            onClick={() => handleSelectMode('team')}
            className={`relative h-full flex items-center text-xs sm:text-sm font-semibold tracking-[0.1em] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-[#ebe7df] ${
              gameMode === 'team' ? 'text-[#ebe7df]' : 'text-[#9db0c4] hover:text-[#ebe7df]'
            }`}
          >
            チーム戦
            {gameMode === 'team' && (
              <span
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#d94854]"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSelectMode('ffa')}
            className={`relative h-full flex items-center text-xs sm:text-sm font-semibold tracking-[0.1em] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-[#ebe7df] ${
              gameMode === 'ffa' ? 'text-[#ebe7df]' : 'text-[#9db0c4] hover:text-[#ebe7df]'
            }`}
          >
            個人戦
            {gameMode === 'ffa' && (
              <span
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#d94854]"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMapSelect}
            className="h-full flex items-center text-xs sm:text-sm font-semibold tracking-[0.1em] text-[#9db0c4] hover:text-[#ebe7df] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-[#ebe7df]"
          >
            マップ選択
          </button>

          <button
            type="button"
            onClick={onSoloPractice}
            disabled={connecting}
            className="h-full flex items-center text-xs sm:text-sm font-semibold tracking-[0.1em] text-[#9db0c4] hover:text-[#ebe7df] transition-colors duration-150 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-[#ebe7df]"
          >
            射撃練習
          </button>
        </nav>

        {/* Zone 3: Single utility action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => (showCodeBar ? setShowCodeBar(false) : handleOpenCodeInput())}
            className="px-4 py-2 text-xs font-semibold tracking-[0.06em] border border-[#3d4f63] bg-[#24303f] hover:bg-[#2d3b4d] hover:border-[#60768f] text-[#ebe7df] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ebe7df]"
          >
            招待コード参加
          </button>
        </div>
      </header>

      {/* ==================== CENTER PARTY PENNANT STAGE ==================== */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-4 sm:px-8 py-4 gap-4">
        {/* Clean unboxed lobby heading */}
        <div className="text-center">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.16em] text-[#ebe7df]">
            {gameMode === 'team' ? 'チーム戦' : '個人戦'}
          </h1>
          <div className="mt-1 flex items-center justify-center gap-2 text-xs font-medium text-[#a8b8c8] tracking-wide">
            <span>{activeStageMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span>{TIME_OF_DAY_LABELS[timeOfDay]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {rooms.length > 0 ? `公開ルーム ${rooms.length}件` : '公開ルームなし'}
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="w-full max-w-xl px-4 py-2.5 bg-[#3b2026] border border-[#8f3d47] text-xs font-semibold text-[#f4cfd3] text-center"
          >
            {error}
          </div>
        )}

        {/* 5-Slot Valorant Party Pennant Row */}
        <div className="w-full max-w-[1180px] flex items-center justify-center gap-3 xl:gap-4">
          {renderSideSlot(leftRooms[0], 'left-0')}
          {renderSideSlot(leftRooms[1], 'left-1')}

          {/* CENTER HERO: Local Player Card (Clean Solid Slate) */}
          <div className="w-full max-w-[272px] sm:w-[244px] xl:w-[264px] shrink-0 flex flex-col items-center">
            <div className="w-full border border-[#56687d] bg-[#1d2733] overflow-hidden">
              {/* Solid Harmonious Player Emblem Surface */}
              <div className="relative w-full h-[236px] sm:h-[258px] xl:h-[288px] bg-[#2a3646] flex flex-col items-center justify-center">
                <div className="absolute inset-4 border border-white/12 pointer-events-none" />
                <div className="w-20 h-20 rotate-45 border-2 border-[#d4a96a] bg-[#222d3b] flex items-center justify-center">
                  <span className="-rotate-45 font-display text-3xl font-bold text-[#ebe7df]">
                    {(username.trim()[0] || 'P').toUpperCase()}
                  </span>
                </div>

                <div className="absolute top-3 left-3.5 right-3.5 flex items-center justify-between text-[11px] font-semibold tracking-[0.08em] text-[#ebe7df]">
                  <span>ホスト</span>
                  <span className={validName ? 'text-[#d4a96a]' : 'text-[#e58c94]'}>
                    {validName ? '準備完了' : '名前を入力'}
                  </span>
                </div>
              </div>

              {/* Signature Off-White Editable Nameplate Strip */}
              <div className="relative bg-[#ebe7df] border-y border-[#d8d2c7] px-3 py-2.5 flex items-center">
                <label htmlFor="fps-username-input" className="sr-only">
                  プレイヤー名
                </label>
                <input
                  ref={nameInputRef}
                  id="fps-username-input"
                  type="text"
                  maxLength={16}
                  value={username}
                  onChange={(e) => onUsernameChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && validName) handleCreate();
                  }}
                  placeholder="プレイヤー名を入力"
                  className="w-full bg-transparent text-center text-sm font-bold text-[#161e27] placeholder:text-[#687687] focus:outline-none pr-4"
                />
                <button
                  type="button"
                  onClick={() => nameInputRef.current?.focus()}
                  aria-label="プレイヤー名を編集"
                  className="absolute right-2.5 text-[#526071] hover:text-[#161e27] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Clean compact footer strip inside card */}
              <div className="bg-[#1d2733] px-3 py-2.5 text-center flex items-center justify-center gap-2 text-[11px] font-medium text-[#b4c2d1]">
                <span className="truncate">{activeStageMeta.label}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular whitespace-nowrap">
                  {gameMode === 'team'
                    ? `${maxPlayers / 2}v${maxPlayers / 2}`
                    : `${maxPlayers}人`}
                </span>
              </div>
            </div>

            {/* Signature Pointed Pennant Bottom Chevron */}
            <svg
              viewBox="0 0 264 32"
              className="w-full h-7 -mt-px pointer-events-none"
              aria-hidden="true"
            >
              <polygon points="0,0 264,0 132,30" fill="#1d2733" />
              <polyline
                points="0,0 132,30 264,0"
                fill="none"
                stroke="#56687d"
                strokeWidth="1.2"
              />
            </svg>
          </div>

          {renderSideSlot(rightRooms[0], 'right-0')}
          {renderSideSlot(rightRooms[1], 'right-1')}
        </div>

        {/* Mobile / Compact Active Room List (visible < lg, or when > 4 rooms exist) */}
        <div className={`w-full max-w-xl ${rooms.length > 4 ? 'block' : 'lg:hidden'}`}>
          <div className="bg-[#1d2733] border border-[#324152] p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#dbe4ec]">
              <span className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-[#72b8b3]" />
                <span className="font-mono-tabular">公開ルーム {rooms.length}件</span>
              </span>
              <button
                type="button"
                onClick={() => roomDirectory.refreshNow()}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-[#24303f] hover:bg-[#2d3b4d] text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>更新</span>
              </button>
            </div>

            {rooms.length === 0 ? (
              <div className="text-xs text-[#9db0c4] py-2 text-center">
                現在公開ルームはありません。下のボタンから作成できます。
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto space-y-1.5">
                {rooms.map((rm) => {
                  const isFull = rm.playerCount >= rm.maxPlayers;
                  const disabled = !validName || connecting || isFull;
                  return (
                    <button
                      key={rm.roomCode}
                      type="button"
                      disabled={disabled}
                      onClick={() => onJoinRoom(rm.roomCode)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2 bg-[#24303f] hover:bg-[#2d3b4d] border border-[#334254] text-left text-xs disabled:opacity-55 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#ebe7df] truncate">{rm.roomName}</div>
                        <div className="text-[11px] text-[#a8b8c8] truncate">
                          {STAGE_META[rm.stageId]?.label ?? rm.stageId} · {rm.hostName}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tabular font-semibold text-[#72b8b3]">
                        {rm.playerCount}/{rm.maxPlayers} · {isFull ? '満員' : '参加'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ==================== BOTTOM MATCH CONFIG BAR & START BUTTON ==================== */}
      <footer className="relative z-10 shrink-0 flex flex-col items-center gap-3 px-4 sm:px-8 pb-5 pt-2">
        {/* Invite Code Join Bar (toggled smoothly) */}
        {showCodeBar && (
          <div className="w-full max-w-md flex items-center gap-2 bg-[#1d2733] border border-[#3d4f63] p-2">
            <label htmlFor="fps-room-code-input" className="sr-only">
              招待コード
            </label>
            <input
              ref={codeInputRef}
              id="fps-room-code-input"
              type="text"
              maxLength={8}
              value={joinCode}
              onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && validName && validJoinCode && !connecting) {
                  onJoinRoom(normalizeRoomCode(joinCode));
                }
              }}
              placeholder="招待コード (例: K7P9M2)"
              className="flex-1 min-w-0 bg-[#24303f] border border-[#334254] focus:border-[#d94854] focus:outline-none px-3 py-2 text-xs font-mono-tabular font-semibold tracking-widest text-[#ebe7df] uppercase placeholder:tracking-normal placeholder:text-[#8699ad] placeholder:font-sans"
            />
            <button
              type="button"
              disabled={!validName || !validJoinCode || connecting}
              onClick={() => onJoinRoom(normalizeRoomCode(joinCode))}
              className="shrink-0 px-5 py-2 bg-[#ebe7df] hover:bg-white disabled:bg-[#324152] disabled:text-[#7f92a6] text-[#161e27] font-bold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              参加
            </button>
            <button
              type="button"
              onClick={() => setShowCodeBar(false)}
              aria-label="閉じる"
              className="shrink-0 p-2 text-[#9db0c4] hover:text-[#ebe7df] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Sleek Horizontal Match Config Dock */}
        <div className="w-full max-w-[940px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.1fr_0.78fr_0.85fr_auto] gap-2.5 bg-[#1d2733] border border-[#324152] p-3">
          {/* Map Launcher */}
          <button
            type="button"
            onClick={onOpenMapSelect}
            className="flex items-center justify-between gap-2 px-3 py-2 bg-[#24303f] hover:bg-[#2d3b4d] border border-[#36475a] hover:border-[#5b7189] transition-colors cursor-pointer text-left min-h-[44px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ebe7df]"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#9db0c4]">マップ</div>
              <div className="text-xs font-bold text-[#ebe7df] truncate">
                {activeStageMeta.label} · {TIME_OF_DAY_LABELS[timeOfDay]}
              </div>
            </div>
            <MapPin className="w-4 h-4 text-[#d4a96a] shrink-0" />
          </button>

          {/* Room Name */}
          <div className="flex flex-col justify-center px-3 py-1.5 bg-[#24303f] border border-[#36475a] focus-within:border-[#6f87a0] min-h-[44px]">
            <label htmlFor="fps-room-name-input" className="text-[11px] font-medium text-[#9db0c4]">
              ルーム名
            </label>
            <input
              id="fps-room-name-input"
              type="text"
              maxLength={24}
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder={
                username.trim() ? `${username.trim()}のルーム` : '例: ランク練習部屋'
              }
              className="w-full bg-transparent text-xs font-semibold text-[#ebe7df] placeholder:text-[#7f92a6] focus:outline-none"
            />
          </div>

          {/* Max Players */}
          <div className="flex flex-col justify-center px-3 py-1.5 bg-[#24303f] border border-[#36475a] focus-within:border-[#6f87a0] min-h-[44px]">
            <label htmlFor="fps-max-players" className="text-[11px] font-medium text-[#9db0c4]">
              人数
            </label>
            <select
              id="fps-max-players"
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="w-full bg-transparent text-xs font-semibold text-[#ebe7df] focus:outline-none cursor-pointer"
            >
              <option value={2} className="bg-[#1d2733]">
                2人 (1v1)
              </option>
              {gameMode === 'ffa' && (
                <option value={3} className="bg-[#1d2733]">
                  3人 (個人)
                </option>
              )}
              <option value={4} className="bg-[#1d2733]">
                {gameMode === 'team' ? '4人 (2v2)' : '4人 (個人)'}
              </option>
              <option value={6} className="bg-[#1d2733]">
                {gameMode === 'team' ? '6人 (3v3)' : '6人 (個人)'}
              </option>
            </select>
          </div>

          {/* Win Condition */}
          <div className="flex flex-col justify-center px-3 py-1.5 bg-[#24303f] border border-[#36475a] focus-within:border-[#6f87a0] min-h-[44px]">
            <label htmlFor="fps-score-limit" className="text-[11px] font-medium text-[#9db0c4]">
              勝利条件
            </label>
            {gameMode === 'team' ? (
              <div className="text-xs font-semibold text-[#d4a96a] truncate">
                全滅 (カード1回)
              </div>
            ) : (
              <select
                id="fps-score-limit"
                value={scoreLimit}
                onChange={(e) => setScoreLimit(Number(e.target.value))}
                className="w-full bg-transparent text-xs font-semibold text-[#ebe7df] focus:outline-none cursor-pointer"
              >
                <option value={10} className="bg-[#1d2733]">
                  10キル先取
                </option>
                <option value={15} className="bg-[#1d2733]">
                  15キル先取
                </option>
                <option value={20} className="bg-[#1d2733]">
                  20キル先取
                </option>
                <option value={30} className="bg-[#1d2733]">
                  30キル先取
                </option>
                <option value={0} className="bg-[#1d2733]">
                  無制限
                </option>
              </select>
            )}
          </div>

          {/* Refresh public rooms */}
          <button
            type="button"
            onClick={() => roomDirectory.refreshNow()}
            aria-label="ルーム一覧を更新"
            title="ルーム一覧を更新"
            className="hidden lg:flex items-center justify-center px-3.5 bg-[#24303f] hover:bg-[#2d3b4d] border border-[#36475a] hover:border-[#5b7189] text-[#b4c2d1] hover:text-[#ebe7df] transition-colors cursor-pointer min-h-[44px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ebe7df]"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Primary Double-Framed START Action Row */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onSoloPractice}
            disabled={connecting}
            className="flex items-center gap-2 px-5 py-3 bg-[#24303f] hover:bg-[#2d3b4d] border border-[#3d4f63] hover:border-[#60768f] text-xs font-bold tracking-[0.08em] text-[#ebe7df] transition-colors duration-150 cursor-pointer disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ebe7df]"
          >
            <Target className="w-4 h-4 text-[#d4a96a]" />
            <span>ソロ射撃練習</span>
          </button>

          <div className="p-1 border border-[#56687d] bg-[#1d2733]">
            <button
              type="button"
              disabled={!validName || connecting}
              onClick={handleCreate}
              className="flex items-center justify-center gap-2.5 px-12 sm:px-16 py-2.5 bg-[#d94854] hover:bg-[#e35a65] active:scale-[0.99] disabled:bg-[#324152] disabled:text-[#8fa2b6] text-[#f7f4ef] font-display font-bold tracking-[0.22em] text-sm sm:text-base transition-all duration-150 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe7df]"
              style={{
                clipPath:
                  'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))',
              }}
            >
              {connecting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{connecting ? '接続中' : 'スタート'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
