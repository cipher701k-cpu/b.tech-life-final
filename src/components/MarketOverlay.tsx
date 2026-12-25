import { HandCoins, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_ENDING } from '../game/content';
import type { PlayerStats } from '../game/content/types';
import type { MarketNpcPrompt } from '../game/engine';

interface TimeSkipOverlayProps {
  onProceed: () => void;
}

export function TimeSkipOverlay({ onProceed }: TimeSkipOverlayProps) {
  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#08162a] safe-p text-center"
      role="dialog"
      aria-modal="true"
      aria-label="Four years later"
    >
      <div className="flex max-w-xl flex-col items-center gap-3 animate-fade-in-up sm:gap-4 landscape-sm:gap-2">
        <span className="font-mono-tabular text-xs font-semibold tracking-[0.28em] text-[#93c5fd] uppercase">
          {DEFAULT_ENDING.timeSkipTagline}
        </span>
        <h1 className="font-display text-5xl font-extrabold tracking-wide text-[#f8fafc] uppercase sm:text-8xl landscape-sm:text-5xl">
          {DEFAULT_ENDING.timeSkipTitle}
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-[#dbeafe]/90 sm:text-base landscape-sm:text-xs">
          {DEFAULT_ENDING.timeSkipSubtitle}
        </p>
        <button
          type="button"
          onClick={onProceed}
          className="mt-3 min-h-[46px] rounded-sm bg-[#2563eb] px-8 py-3 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#1d4ed8] active:scale-[0.98] cursor-pointer landscape-sm:mt-2 landscape-sm:py-2 landscape-sm:text-xl"
        >
          See Where You Ended Up
        </button>
      </div>
    </div>
  );
}

interface MarketOverlayProps {
  stats: PlayerStats;
  bowlTotal: number;
  begCount: number;
  lastQuote: string | null;
  nearbyMarketNpc: MarketNpcPrompt | null;
  floatingGain: { id: number; text: string } | null;
  muted: boolean;
  onBeg: () => void;
  onShowSummary: () => void;
  onReplay: () => void;
  onMuteClick: () => void;
}

export function MarketOverlay({
  stats,
  bowlTotal,
  begCount,
  lastQuote,
  nearbyMarketNpc,
  floatingGain,
  muted,
  onBeg,
  onShowSummary,
  onReplay,
  onMuteClick,
}: MarketOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      {/* Top-Left: Scene Title & Mobile Summary Trigger */}
      <div className="safe-top safe-left absolute flex flex-col items-start gap-1.5">
        <div
          className="rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 px-3 py-1.5 text-[#f8fafc] sm:px-4 sm:py-2.5 landscape-sm:px-2.5 landscape-sm:py-1.5"
          style={{ boxShadow: '0 6px 18px rgba(8, 22, 42, 0.45)' }}
        >
          <span className="font-mono-tabular text-[9px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-[11px] landscape-sm:text-[9px]">
            4 Years Later
          </span>
          <h2 className="font-display text-lg font-extrabold leading-none tracking-wide uppercase whitespace-nowrap sm:text-3xl landscape-sm:text-lg">
            Main Market Square
          </h2>
        </div>

        {/* Mobile Summary trigger tucked safely away from joystick & action buttons */}
        <button
          type="button"
          onClick={onShowSummary}
          className="pointer-events-auto min-h-[34px] rounded-sm border border-[#dbeafe]/45 bg-[#0f2744]/92 px-3 py-1 font-display text-sm font-bold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#164e8a] active:scale-95 cursor-pointer whitespace-nowrap lg:hidden"
        >
          Degree Summary
        </button>
      </div>

      {/* Top-Right: Bowl Total & Utility Controls */}
      <div className="safe-top safe-right pointer-events-auto absolute flex items-center gap-1.5 sm:gap-2">
        <div className="rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 px-2.5 py-1 text-right sm:px-4 sm:py-2 landscape-sm:px-2.5 landscape-sm:py-1 whitespace-nowrap">
          <div className="text-[9px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-[10px]">
            In Bowl
          </div>
          <div className="font-mono-tabular text-base font-bold leading-tight text-[#fde047] sm:text-2xl landscape-sm:text-base">
            ₹{bowlTotal}
          </div>
        </div>

        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          onClick={(e) => {
            e.currentTarget.blur();
            onMuteClick();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 text-[#f8fafc] transition-colors hover:bg-[#164e8a] active:scale-95 cursor-pointer sm:h-11 sm:w-11 landscape-sm:h-8 landscape-sm:w-8"
        >
          {muted ? <VolumeX className="h-4 w-4 landscape-sm:h-3.5 landscape-sm:w-3.5" /> : <Volume2 className="h-4 w-4 landscape-sm:h-3.5 landscape-sm:w-3.5" />}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Replay college life"
          onClick={(e) => {
            e.currentTarget.blur();
            onReplay();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 text-[#f8fafc] transition-colors hover:bg-[#164e8a] active:scale-95 cursor-pointer sm:h-11 sm:w-11 landscape-sm:h-8 landscape-sm:w-8"
        >
          <RotateCcw className="h-4 w-4 landscape-sm:h-3.5 landscape-sm:w-3.5" />
        </button>
      </div>

      {/* Floating Coin Reward Text */}
      {floatingGain && (
        <div
          key={floatingGain.id}
          className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 font-display text-4xl font-extrabold tracking-wide text-[#fde047] hud-text-shadow animate-coin-float"
        >
          {floatingGain.text}
        </div>
      )}

      {/* Bottom Dock: positioned cleanly above mobile joystick/buttons on portrait & between controls in landscape */}
      <div className="absolute right-0 bottom-[calc(max(4.25rem,env(safe-area-inset-bottom)+3.75rem)+8.5rem)] left-0 mx-auto flex w-full max-w-[calc(100vw-2rem)] flex-col items-center gap-1.5 sm:max-w-md landscape-sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] landscape-sm:max-w-[calc(100vw-21rem)] lg:bottom-5 lg:max-w-2xl">
        {lastQuote && (
          <div className="max-w-full rounded-sm border border-[#93c5fd]/45 bg-[#0f2744]/92 px-3 py-1.5 text-center text-xs text-[#f8fafc] sm:max-w-md sm:px-3.5 sm:py-2 sm:text-sm landscape-sm:text-[11px] landscape-sm:py-1">
            {lastQuote}
          </div>
        )}

        <div className="pointer-events-auto hidden flex-wrap items-center justify-center gap-2 lg:flex">
          <button
            type="button"
            onClick={onBeg}
            className="inline-flex items-center gap-2 rounded-sm border border-[#dbeafe]/45 bg-[#2563eb] px-6 py-3 font-display text-xl font-extrabold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#1d4ed8] cursor-pointer whitespace-nowrap"
            style={{ boxShadow: '0 8px 22px rgba(8, 22, 42, 0.5)' }}
          >
            <HandCoins className="h-5 w-5" aria-hidden="true" />
            {nearbyMarketNpc ? `Ask ${nearbyMarketNpc.name} (E)` : 'Shake Bowl (E)'}
          </button>

          <button
            type="button"
            onClick={onShowSummary}
            className="rounded-sm border border-[#dbeafe]/45 bg-[#0f2744]/92 px-5 py-3 font-display text-xl font-bold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#164e8a] cursor-pointer whitespace-nowrap"
          >
            Degree Summary
          </button>
        </div>

        <div className="hidden text-xs tracking-wide text-[#f8fafc]/90 hud-text-shadow lg:block">
          WASD Walk · Approach shoppers & vendors to beg · CGPA {stats.cgpa.toFixed(1)} · Stress {stats.stress}% · Asked {begCount}
        </div>
        {nearbyMarketNpc && (
          <div className="rounded-sm border border-[#93c5fd]/45 bg-[#0f2744]/88 px-3 py-1 text-[11px] font-semibold text-[#dbeafe] lg:hidden">
            Near {nearbyMarketNpc.name} — tap Beg
          </div>
        )}
      </div>
    </div>
  );
}
