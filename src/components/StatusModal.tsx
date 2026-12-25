import type { GraphicsQuality, PlayerStats } from '../game/content/types';
import { CAMPUS_CONFIG, DEFAULT_ENDING } from '../game/content';

interface PauseModalProps {
  graphicsQuality: GraphicsQuality;
  onGraphicsQualityChange: (q: GraphicsQuality) => void;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

const QUALITY_OPTIONS: Array<{ value: GraphicsQuality; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function PauseModal({
  graphicsQuality,
  onGraphicsQualityChange,
  onResume,
  onRestart,
  onTitle,
}: PauseModalProps) {
  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#08162a]/72 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-sm border border-[#93c5fd]/45 bg-[#0f2744] p-6 text-center text-[#f8fafc]">
        <h2
          id="pause-title"
          className="font-display text-4xl font-extrabold tracking-wider uppercase"
        >
          Paused
        </h2>

        <div className="mt-4 rounded-sm border border-[#dbeafe]/20 bg-[#164e8a]/35 p-3">
          <div className="mb-2 text-[10px] font-semibold tracking-wider text-[#93c5fd] uppercase">
            Graphics Quality
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {QUALITY_OPTIONS.map((opt) => {
              const active = graphicsQuality === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onGraphicsQualityChange(opt.value)}
                  className={`rounded-sm py-1.5 text-xs font-bold tracking-wider uppercase transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2563eb] text-[#f8fafc]'
                      : 'border border-[#dbeafe]/20 bg-[#0f2744] text-[#dbeafe] hover:bg-[#164e8a]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded-sm bg-[#2563eb] py-3 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase hover:bg-[#1d4ed8] cursor-pointer"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full rounded-sm border border-[#dbeafe]/30 bg-[#164e8a]/65 py-2.5 font-display text-xl font-bold tracking-wider text-[#f8fafc] uppercase hover:bg-[#164e8a] cursor-pointer"
          >
            Restart Year 1
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full rounded-sm border border-[#dbeafe]/20 py-2.5 font-display text-lg font-bold tracking-wider text-[#dbeafe] uppercase hover:bg-[#164e8a]/50 hover:text-[#f8fafc] cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

interface SummaryModalProps {
  stats: PlayerStats;
  bowlTotal: number;
  begCount: number;
  onBackToMarket: () => void;
  onPlayAgain: () => void;
}

export function SummaryModal({
  stats,
  bowlTotal,
  begCount,
  onBackToMarket,
  onPlayAgain,
}: SummaryModalProps) {
  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#08162a]/82 p-4 text-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-sm border border-[#93c5fd]/55 bg-[#0f2744] p-6 text-[#f8fafc] animate-fade-in-up sm:p-7">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-sm border-2 border-[#164e8a] bg-white p-1">
          <img
            src={CAMPUS_CONFIG.logoSrc}
            alt="Maulana Azad College of Engineering and Technology Logo"
            className="h-full w-full object-contain"
          />
        </div>
        <h2
          id="summary-title"
          className="font-display text-3xl font-extrabold tracking-wide text-[#f8fafc] uppercase sm:text-4xl"
        >
          {DEFAULT_ENDING.closingLine1}
        </h2>
        <p className="mt-1.5 font-display text-lg font-bold tracking-widest text-[#93c5fd] uppercase sm:text-xl">
          {DEFAULT_ENDING.closingLine2}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#dbeafe]/20 py-4 text-center">
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-[#93c5fd] uppercase">
              Final CGPA
            </div>
            <div className="font-mono-tabular mt-0.5 text-2xl font-bold">
              {stats.cgpa.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-[#93c5fd] uppercase">
              Attendance
            </div>
            <div className="font-mono-tabular mt-0.5 text-2xl font-bold">
              {stats.attendance}%
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-[#93c5fd] uppercase">
              Bowl Total
            </div>
            <div className="font-mono-tabular mt-0.5 text-2xl font-bold text-[#fde047]">
              ₹{bowlTotal}
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs text-[#dbeafe]/85">
          Stress: {stats.stress}% · Backlogs: {stats.backlogs} · Times Asked: {begCount}
        </p>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 rounded-sm bg-[#2563eb] py-3 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase hover:bg-[#1d4ed8] cursor-pointer"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onBackToMarket}
            className="flex-1 rounded-sm border border-[#dbeafe]/35 bg-[#164e8a]/65 py-3 font-display text-xl font-bold tracking-wider text-[#f8fafc] uppercase hover:bg-[#164e8a] cursor-pointer"
          >
            Stay in Market
          </button>
        </div>
      </div>
    </div>
  );
}
