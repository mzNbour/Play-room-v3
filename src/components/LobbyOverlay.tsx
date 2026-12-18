import {
  ChevronLeft,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Shield,
  Swords,
  Target,
  Users,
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

  // Up to 4 side banner slots flanking the central player/create-room banner
  const leftRooms = [rooms[0] ?? null, rooms[1] ?? null];
  const rightRooms = [rooms[2] ?? null, rooms[3] ?? null];

  const renderSideBanner = (rm: PublicRoomListing | null, slotKey: string) => {
    if (!rm) {
      return (
        <button
          key={slotKey}
          type="button"
          onClick={handleOpenCodeInput}
          title="招待コードでルームに参加"
          className="hidden lg:flex flex-col items-center justify-center w-[170px] xl:w-[192px] h-[360px] border border-white/15 bg-gradient-to-b from-white/[0.04] to-transparent hover:from-white/[0.09] hover:border-white/30 transition-colors cursor-pointer group"
        >
          <div className="w-8 h-8 border border-white/25 group-hover:border-white/55 flex items-center justify-center text-white/60 group-hover:text-white transition-colors">
            <Plus className="w-4 h-4" />
          </div>
          <span className="mt-2.5 text-[10px] font-bold tracking-[0.18em] text-slate-400 group-hover:text-slate-200">
            コード参加
          </span>
        </button>
      );
    }

    const isFull = rm.playerCount >= rm.maxPlayers;
    const disabled = !validName || connecting || isFull;
    const rmMeta = STAGE_META[rm.stageId];

    return (
      <div key={rm.roomCode} className="hidden lg:flex flex-col items-center w-[178px] xl:w-[202px] shrink-0">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onJoinRoom(rm.roomCode)}
          className={`group w-full flex flex-col border transition-all duration-150 overflow-hidden ${
            rm.gameMode === 'team'
              ? 'border-cyan-300/45 bg-gradient-to-b from-[#163a5c]/90 via-[#102840]/92 to-[#0b1926]/95 hover:border-cyan-200/80'
              : 'border-emerald-300/45 bg-gradient-to-b from-[#14403d]/90 via-[#0f2c2b]/92 to-[#0a1b1b]/95 hover:border-emerald-200/80'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:-translate-y-1'}`}
        >
          <div className="h-[196px] w-full flex flex-col items-center justify-between p-3 relative overflow-hidden">
            <div className="text-[9px] font-mono-tabular font-extrabold tracking-[0.2em] text-cyan-200/90">
              {rm.gameMode === 'team' ? 'TEAM MATCH' : 'FREE FOR ALL'}
            </div>

            {/* Crest Emblem */}
            <div className="w-16 h-16 rotate-45 border-2 border-white/35 bg-white/10 flex items-center justify-center shadow-inner">
              <div className="-rotate-45">
                {rm.gameMode === 'team' ? (
                  <Shield className="w-7 h-7 text-cyan-200" />
                ) : (
                  <Swords className="w-7 h-7 text-emerald-200" />
                )}
              </div>
            </div>

            <div className="text-[10px] font-bold tracking-[0.16em] text-white/85">
              {isFull ? 'FULL' : 'OPEN ROOM'}
            </div>
          </div>

          {/* Signature Valorant White Nameplate Strip */}
          <div className="w-full bg-[#ece8e1] text-slate-950 px-2.5 py-1.5 text-center border-y border-white">
            <div className="text-xs font-black truncate">{rm.roomName}</div>
            <div className="text-[9px] font-bold text-slate-600 truncate">
              HOST: {rm.hostName}
            </div>
          </div>

          <div className="w-full px-2.5 py-2.5 text-center bg-[#0c1722]/90 flex flex-col gap-0.5">
            <div className="text-[11px] font-extrabold text-amber-300 truncate">
              {rmMeta?.label ?? rm.stageId}
            </div>
            <div className="text-[10px] font-mono-tabular text-slate-300">
              {rm.playerCount}/{rm.maxPlayers}人 ·{' '}
              {rm.gameMode === 'team'
                ? '全滅勝利'
                : rm.scoreLimit > 0
                  ? `${rm.scoreLimit}キル`
                  : '無制限'}
            </div>
            <div className="mt-1 text-[10px] font-extrabold tracking-[0.18em] text-[#4fd1c5] group-hover:text-white">
              {isFull ? '満員' : connecting ? '接続中' : '参加する →'}
            </div>
          </div>
        </button>

        {/* Pointed Pennant Tip */}
        <svg viewBox="0 0 180 34" className="w-full h-7 -mt-px pointer-events-none" aria-hidden="true">
          <polygon points="0,0 180,0 90,32" fill="#0c1722" fillOpacity="0.92" />
          <polyline
            points="0,0 90,32 180,0"
            fill="none"
            stroke="rgba(165, 243, 252, 0.35)"
            strokeWidth="1.2"
          />
        </svg>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between select-none overflow-y-auto touch-pan-y text-slate-100"
      style={{
        background:
          'radial-gradient(circle at 50% 34%, rgba(45, 130, 168, 0.22) 0%, rgba(15, 34, 46, 0.88) 46%, rgba(8, 16, 23, 0.96) 100%)',
      }}
    >
      {/* ==================== TOP BAR (Image 1 Layout) ==================== */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 pt-3.5 sm:pt-5 pb-2 border-b border-white/10">
        {/* Left: Mode Switcher */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-300">
            <ChevronLeft className="w-4 h-4 text-slate-400" />
            <span className="font-display text-sm sm:text-base font-black tracking-[0.16em] text-white">
              {gameMode === 'team' ? 'TEAM MATCH' : 'FREE FOR ALL'}
            </span>
          </div>
          <div className="flex items-center border border-white/20 bg-[#0d1923]/80 p-0.5">
            <button
              type="button"
              onClick={() => {
                setGameMode('team');
                if (maxPlayers === 3) setMaxPlayers(4);
              }}
              className={`px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                gameMode === 'team'
                  ? 'bg-[#ff4655] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              チーム戦
            </button>
            <button
              type="button"
              onClick={() => setGameMode('ffa')}
              className={`px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                gameMode === 'ffa'
                  ? 'bg-[#4fd1c5] text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              個人戦
            </button>
          </div>
        </div>

        {/* Center: Large Tabular Lobby Status */}
        <div className="text-center mx-auto sm:mx-0">
          <div className="font-display text-xl sm:text-2xl font-black font-mono-tabular tracking-[0.14em] text-white leading-none">
            {rooms.length > 0 ? `${rooms.length} ROOMS LIVE` : 'MULTIPLAYER'}
          </div>
          <div className="text-[10px] font-bold tracking-[0.22em] text-cyan-300/80 mt-0.5">
            LOBBY · READY
          </div>
        </div>

        {/* Right: Solo Practice + Player Chip */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onSoloPractice}
            disabled={connecting}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#122230]/85 hover:bg-[#1a3144] border border-white/20 text-xs font-bold text-slate-100 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Target className="w-3.5 h-3.5 text-amber-400" />
            <span>ソロ射撃練習</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 bg-[#0e1923]/85 border border-white/20 px-2.5 py-1">
            <span className="w-5 h-5 bg-[#ff4655] flex items-center justify-center text-[10px] font-black text-white">
              {(username.trim()[0] || 'P').toUpperCase()}
            </span>
            <span className="text-xs font-bold text-white max-w-[100px] truncate">
              {username.trim() || 'Guest'}
            </span>
          </div>
        </div>
      </header>

      {/* ==================== CENTER PARTY PENNANT BANNERS ==================== */}
      <main className="flex-1 flex flex-col items-center justify-center px-3 sm:px-6 py-3 gap-3">
        {error && (
          <div className="w-full max-w-xl px-4 py-2 bg-red-500/20 border border-red-400/50 text-xs font-bold text-red-200 text-center">
            {error}
          </div>
        )}

        <div className="w-full max-w-[1160px] flex items-start justify-center gap-3 xl:gap-4">
          {/* Left Flanking Room / Invite Banners */}
          {renderSideBanner(leftRooms[0], 'left-0')}
          {renderSideBanner(leftRooms[1], 'left-1')}

          {/* CENTER HERO BANNER: Local Player + Create Room Controls */}
          <div className="w-full max-w-[340px] sm:w-[320px] shrink-0 flex flex-col items-center">
            <div className="w-full border border-white/40 bg-[#0d1822]/92 shadow-[0_18px_50px_rgba(0,0,0,0.65)] overflow-hidden">
              {/* Radiant Top Emblem Artwork */}
              <div
                className="relative px-4 pt-4 pb-3 flex flex-col items-center justify-between gap-2"
                style={{
                  background:
                    'radial-gradient(circle at 50% 30%, rgba(251, 146, 60, 0.55) 0%, rgba(154, 52, 18, 0.45) 45%, rgba(15, 25, 35, 0.92) 100%)',
                }}
              >
                <div className="w-full flex items-center justify-between text-[10px] font-mono-tabular font-bold tracking-[0.18em] text-amber-200/90">
                  <span>HOST CARD</span>
                  <span>{validName ? 'READY' : 'NAME REQUIRED'}</span>
                </div>

                {/* Central Diamond Crest */}
                <div className="my-1 w-14 h-14 rotate-45 border-2 border-amber-300/80 bg-gradient-to-br from-amber-400/30 to-rose-500/30 flex items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.3)]">
                  <div className="-rotate-45 font-display text-xl font-black text-white">
                    {(username.trim()[0] || 'V').toUpperCase()}
                  </div>
                </div>

                <div className="text-[10px] font-extrabold tracking-[0.24em] text-white/90">
                  {validName ? 'READY TO DEPLOY' : 'プレイヤー名を入力'}
                </div>
              </div>

              {/* Signature White Nameplate Band (Username Input) */}
              <div className="bg-[#ece8e1] px-3 py-2 border-y border-white">
                <label htmlFor="fps-username-input" className="sr-only">
                  ユーザー名
                </label>
                <input
                  id="fps-username-input"
                  type="text"
                  maxLength={16}
                  value={username}
                  onChange={(e) => onUsernameChange(e.target.value)}
                  placeholder="プレイヤー名を入力..."
                  className="w-full bg-transparent text-center text-sm font-black text-slate-950 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              {/* Room Setup Fields */}
              <div className="p-3.5 flex flex-col gap-2.5 bg-[#0e1923]">
                <div>
                  <label
                    htmlFor="fps-room-name-input"
                    className="block text-[10px] font-bold tracking-wider text-slate-400 mb-1"
                  >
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
                    className="w-full bg-[#162432] border border-white/15 focus:border-[#4fd1c5] focus:outline-none px-2.5 py-1.5 text-xs font-bold text-white placeholder:text-slate-500"
                  />
                </div>

                {/* Dedicated Map Selection Launcher */}
                <div>
                  <div className="text-[10px] font-bold tracking-wider text-slate-400 mb-1">
                    マップ（別画面で選択）
                  </div>
                  <button
                    type="button"
                    onClick={onOpenMapSelect}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-[#162432] hover:bg-[#1e3144] border border-white/20 hover:border-amber-300/70 transition-colors cursor-pointer text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">
                        {activeStageMeta.label}
                      </div>
                      <div className="text-[10px] font-mono-tabular text-amber-300 truncate">
                        {activeStageMeta.englishName} · {TIME_OF_DAY_LABELS[timeOfDay]}
                      </div>
                    </div>
                    <span className="shrink-0 flex items-center gap-1 px-2 py-1 bg-white/10 text-[10px] font-extrabold text-cyan-300">
                      <MapPin className="w-3 h-3" />
                      <span>変更</span>
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">
                      最大人数
                    </label>
                    <select
                      value={maxPlayers}
                      onChange={(e) => setMaxPlayers(Number(e.target.value))}
                      className="w-full bg-[#162432] border border-white/15 px-2 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#4fd1c5]"
                    >
                      <option value={2}>2人 (1v1)</option>
                      {gameMode === 'ffa' && <option value={3}>3人 (個人)</option>}
                      <option value={4}>
                        {gameMode === 'team' ? '4人 (2v2)' : '4人 (個人)'}
                      </option>
                      <option value={6}>
                        {gameMode === 'team' ? '6人 (3v3)' : '6人 (個人)'}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">
                      勝利条件
                    </label>
                    {gameMode === 'team' ? (
                      <div className="w-full bg-[#162432] border border-amber-400/35 px-2 py-1.5 text-[10px] font-bold text-amber-200 truncate">
                        全滅 (カード1回)
                      </div>
                    ) : (
                      <select
                        value={scoreLimit}
                        onChange={(e) => setScoreLimit(Number(e.target.value))}
                        className="w-full bg-[#162432] border border-white/15 px-2 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#4fd1c5]"
                      >
                        <option value={10}>10 キル先取</option>
                        <option value={15}>15 キル先取</option>
                        <option value={20}>20 キル先取</option>
                        <option value={30}>30 キル先取</option>
                        <option value={0}>無制限</option>
                      </select>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Pointed Pennant Bottom Point */}
            <svg viewBox="0 0 320 38" className="w-full h-8 -mt-px pointer-events-none" aria-hidden="true">
              <polygon points="0,0 320,0 160,36" fill="#0e1923" />
              <polyline
                points="0,0 160,36 320,0"
                fill="none"
                stroke="rgba(255, 255, 255, 0.35)"
                strokeWidth="1.2"
              />
            </svg>
          </div>

          {/* Right Flanking Room / Invite Banners */}
          {renderSideBanner(rightRooms[0], 'right-0')}
          {renderSideBanner(rightRooms[1], 'right-1')}
        </div>

        {/* Mobile / Compact Active Room List (visible < lg, or when > 4 rooms exist) */}
        <div className={`w-full max-w-xl ${rooms.length > 4 ? 'block' : 'lg:hidden'}`}>
          <div className="bg-[#0d1822]/90 border border-white/15 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>参加可能なルーム ({rooms.length})</span>
              </span>
              <button
                type="button"
                onClick={() => roomDirectory.refreshNow()}
                className="flex items-center gap-1 px-2 py-0.5 bg-white/10 hover:bg-white/20 text-[10px] font-bold cursor-pointer"
              >
                <RefreshCw className="w-3 h-3 text-[#4fd1c5]" />
                <span>更新</span>
              </button>
            </div>
            {rooms.length === 0 ? (
              <div className="text-[11px] text-slate-400 py-2 text-center">
                現在公開ルームはありません。上のバナーから作成できます。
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
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-[#162432] hover:bg-[#1e3245] border border-white/15 text-left text-xs disabled:opacity-55 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-white truncate">{rm.roomName}</div>
                        <div className="text-[10px] text-slate-300 truncate">
                          {STAGE_META[rm.stageId]?.label ?? rm.stageId} · {rm.hostName}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-tabular font-bold text-[#4fd1c5]">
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

      {/* ==================== BOTTOM START ACTION & CODE JOIN ==================== */}
      <footer className="shrink-0 flex flex-col items-center gap-2.5 px-4 pb-4 sm:pb-6 pt-2 border-t border-white/10 bg-[#081018]/75">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {/* Framed Valorant START Button */}
          <div className="p-1 border border-white/25">
            <button
              type="button"
              disabled={!validName || connecting}
              onClick={() =>
                onCreateRoom({
                  roomName: effectiveRoomName,
                  gameMode,
                  stageId,
                  timeOfDay,
                  maxPlayers,
                  scoreLimit: gameMode === 'team' ? 0 : scoreLimit,
                })
              }
              className="flex items-center justify-center gap-2 px-10 py-2.5 bg-[#ff4655] hover:bg-[#ff5e6c] disabled:bg-slate-700/70 disabled:text-slate-400 text-white font-display font-black tracking-[0.22em] text-sm transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              {connecting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>START · ルーム作成</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => roomDirectory.refreshNow()}
            className="hidden lg:flex items-center gap-1.5 px-3 py-2.5 bg-[#12202d] hover:bg-[#1a2e40] border border-white/20 text-xs font-bold text-slate-200 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#4fd1c5]" />
            <span>一覧更新</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCodeBar((v) => !v)}
            className="px-3 py-2.5 bg-[#12202d] hover:bg-[#1a2e40] border border-white/20 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            招待コード参加
          </button>
        </div>

        {showCodeBar && (
          <div className="flex items-center gap-2 w-full max-w-sm">
            <input
              ref={codeInputRef}
              id="fps-room-code-input"
              type="text"
              maxLength={8}
              value={joinCode}
              onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
              placeholder="招待コード (例: K7P9M2)"
              className="flex-1 min-w-0 bg-[#12202d] border border-white/25 focus:border-amber-400 focus:outline-none px-3 py-1.5 text-xs font-mono-tabular font-extrabold tracking-widest text-amber-300 uppercase placeholder:tracking-normal placeholder:text-slate-500 placeholder:font-sans"
            />
            <button
              type="button"
              disabled={!validName || !validJoinCode || connecting}
              onClick={() => onJoinRoom(normalizeRoomCode(joinCode))}
              className="shrink-0 px-4 py-1.5 bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-extrabold text-xs cursor-pointer disabled:cursor-not-allowed"
            >
              参加
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
