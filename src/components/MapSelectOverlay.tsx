import { ArrowLeft, Check, Crosshair, Sun } from 'lucide-react';
import type { StageId, TimeOfDay } from '../game/types';
import { STAGE_META, STAGE_OPTIONS, TIME_OF_DAY_OPTIONS } from '../game/weaponsData';

interface MapSelectOverlayProps {
  stageId: StageId;
  timeOfDay: TimeOfDay;
  canChange: boolean;
  confirmLabel: string;
  onSelectStage: (stageId: StageId) => void;
  onSelectTimeOfDay: (timeOfDay: TimeOfDay) => void;
  onConfirm: () => void;
  onEnterRange?: () => void;
  enterRangeLabel?: string;
}

export function MapSelectOverlay({
  stageId,
  timeOfDay,
  canChange,
  confirmLabel,
  onSelectStage,
  onSelectTimeOfDay,
  onConfirm,
  onEnterRange,
  enterRangeLabel,
}: MapSelectOverlayProps) {
  const meta = STAGE_META[stageId];

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between select-none overflow-hidden">
      {/* Atmospheric Directional Scrims over the Live 3D Aerial Stage Flyover */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(10, 18, 26, 0.72) 0%, rgba(10, 18, 26, 0.25) 45%, rgba(10, 18, 26, 0.42) 100%), linear-gradient(180deg, rgba(10, 18, 26, 0.42) 0%, rgba(10, 18, 26, 0) 35%, rgba(8, 14, 20, 0.86) 100%)',
        }}
      />

      {/* TOP BAR */}
      <header className="relative z-10 pointer-events-auto flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 pt-4 sm:pt-6">
        <button
          type="button"
          onClick={onConfirm}
          className="flex items-center gap-2 px-3 py-1.5 bg-[#0f1923]/75 hover:bg-white/15 border border-white/25 text-xs font-extrabold tracking-wider text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{confirmLabel}</span>
        </button>

        {/* Top-Right Time of Day + Valorant Square Emblem */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-[#0f1923]/80 border border-white/20 p-1">
            <Sun className="w-3.5 h-3.5 text-amber-300 mx-1.5 shrink-0" />
            {TIME_OF_DAY_OPTIONS.map((tod) => {
              const active = timeOfDay === tod.id;
              return (
                <button
                  key={tod.id}
                  type="button"
                  disabled={!canChange}
                  onClick={() => onSelectTimeOfDay(tod.id)}
                  className={`px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-amber-400 text-slate-950 font-extrabold'
                      : 'text-slate-200 hover:bg-white/10'
                  } ${!canChange ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {tod.label}
                </button>
              );
            })}
          </div>

          <div
            className="hidden sm:flex w-10 h-10 bg-[#0f1923]/85 border border-white/30 items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <div
              className="w-4 h-4 rotate-45 border-2"
              style={{ borderColor: meta.accentHex }}
            />
          </div>
        </div>
      </header>

      {/* HERO STAGE TYPOGRAPHY (Image 3 Split-Style Upper-Left Monumental Title) */}
      <div className="relative z-10 flex-1 flex flex-col justify-start px-6 sm:px-12 md:px-16 pt-4 sm:pt-8 md:pt-12 pointer-events-none">
        <div className="max-w-3xl">
          <h1
            className="font-display text-5xl sm:text-7xl md:text-[86px] font-black tracking-tight text-white leading-[0.98]"
            style={{ textShadow: '0 8px 32px rgba(0, 0, 0, 0.78)' }}
          >
            {meta.label}
          </h1>

          <div
            className="mt-4 sm:mt-5 font-mono-tabular text-xs sm:text-sm font-semibold tracking-[0.18em] text-slate-200"
            style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.9)' }}
          >
            {meta.coords}
          </div>

          <div
            className="mt-1 text-xs sm:text-sm font-semibold tracking-[0.12em] text-slate-200/95"
            style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.9)' }}
          >
            {meta.modeTag} · {meta.region}
          </div>

          <div className="mt-3 w-2.5 h-2.5 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.85)]" />

          <p
            className="mt-3 text-xs sm:text-sm text-slate-100/90 max-w-md leading-relaxed"
            style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.95)' }}
          >
            {meta.summary}
          </p>

          {!canChange && (
            <p className="mt-2 text-[11px] font-bold text-amber-300">
              ルーム参加中はホストのみマップを変更できます
            </p>
          )}
        </div>
      </div>

      {/* BOTTOM MAP SELECTION STRIP */}
      <footer className="relative z-10 pointer-events-auto px-4 sm:px-8 pb-4 sm:pb-6 flex flex-col gap-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {STAGE_OPTIONS.map((st) => {
            const m = STAGE_META[st.id];
            const active = stageId === st.id;
            return (
              <button
                key={st.id}
                type="button"
                disabled={!canChange}
                onClick={() => onSelectStage(st.id)}
                className={`group relative flex flex-col justify-between p-2.5 text-left border transition-all duration-150 ${
                  active
                    ? 'bg-white text-slate-950 border-white shadow-[0_0_24px_rgba(255,255,255,0.28)] -translate-y-0.5'
                    : 'bg-[#0f1923]/78 hover:bg-[#1a2938]/90 text-white border-white/20 hover:border-white/50'
                } ${!canChange ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-[9px] font-mono-tabular tracking-[0.14em] uppercase truncate ${
                      active ? 'text-slate-600 font-bold' : 'text-slate-400'
                    }`}
                  >
                    {m.englishName}
                  </span>
                  <span
                    className="w-2 h-2 shrink-0"
                    style={{ backgroundColor: active ? '#0f172a' : m.accentHex }}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-1.5 font-display text-sm sm:text-base font-black truncate">
                  {m.label}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onConfirm}
            className="flex items-center gap-2 px-5 py-2 bg-[#ece8e1] hover:bg-white text-slate-950 text-xs sm:text-sm font-extrabold tracking-[0.12em] border border-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            <span>{confirmLabel}</span>
          </button>

          {onEnterRange && (
            <button
              type="button"
              onClick={onEnterRange}
              className="flex items-center gap-2 px-6 py-2 bg-[#ff4655] hover:bg-[#ff5c69] text-white text-xs sm:text-sm font-extrabold tracking-[0.14em] border border-rose-300/60 shadow-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-4 h-4" />
              <span>{enterRangeLabel ?? '出撃'}</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
