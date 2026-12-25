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
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#08162a]/72 safe-p"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="modal-scroll max-h-[88dvh] w-full max-w-sm overflow-y-auto rounded-sm border border-[#93c5fd]/45 bg-[#0f2744] p-5 text-center text-[#f8fafc] sm:p-6 landscape-sm:max-w-md landscape-sm:p-4">
        <h2
          id="pause-title"
          className="font-display text-4xl font-extrabold tracking-wider uppercase landscape-sm:text-3xl"
        >
          Paused
        </h2>

        <div className="mt-3.5 rounded-sm border border-[#dbeafe]/20 bg-[#164e8a]/35 p-2.5 sm:p-3 landscape-sm:mt-2.5 landscape-sm:p-2">
          <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-[#93c5fd] uppercase">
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
                  className={`min-h-[36px] rounded-sm py-1.5 text-xs font-bold tracking-wider uppercase transition-colors cursor-pointer ${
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

        <div className="mt-4 flex flex-col gap-2 landscape-sm:mt-3 landscape-sm:grid landscape-sm:grid-cols-3 landscape-sm:gap-2">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[44px] w-full rounded-sm bg-[#2563eb] py-2.5 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase hover:bg-[#1d4ed8] cursor-pointer landscape-sm:text-lg"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] w-full rounded-sm border border-[#dbeafe]/30 bg-[#164e8a]/65 py-2.5 font-display text-xl font-bold tracking-wider text-[#f8fafc] uppercase hover:bg-[#164e8a] cursor-pointer landscape-sm:text-lg"
          >
            Restart Year 1
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="min-h-[44px] w-full rounded-sm border border-[#dbeafe]/20 py-2.5 font-display text-lg font-bold tracking-wider text-[#dbeafe] uppercase hover:bg-[#164e8a]/50 hover:text-[#f8fafc] cursor-pointer landscape-sm:text-base"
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
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#08162a]/82 safe-p text-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-title"
    >
      <div className="modal-scroll max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-sm border border-[#93c5fd]/55 bg-[#0f2744] p-5 text-[#f8fafc] animate-fade-in-up sm:p-7 landscape-sm:max-w-lg landscape-sm:p-4">
        <div className="mx-auto mb-2.5 flex h-14 w-14 items-center justify-center rounded-sm border-2 border-[#164e8a] bg-white p-1 sm:mb-3 sm:h-16 sm:w-16 landscape-sm:mb-1.5 landscape-sm:h-11 landscape-sm:w-11">
          <img
            src={CAMPUS_CONFIG.logoSrc}
            alt="Maulana Azad College of Engineering and Technology Logo"
            className="h-full w-full object-contain"
          />
        </div>
        <h2
          id="summary-title"
          className="font-display text-3xl font-extrabold tracking-wide text-[#f8fafc] uppercase sm:text-4xl landscape-sm:text-2xl"
        >
          {DEFAULT_ENDING.closingLine1}
        </h2>
        <p className="mt-1 font-display text-lg font-bold tracking-widest text-[#93c5fd] uppercase sm:text-xl landscape-sm:text-base">
          {DEFAULT_ENDING.closingLine2}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#dbeafe]/20 py-3.5 text-center sm:mt-5 sm:gap-3 sm:py-4 landscape-sm:mt-2.5 landscape-sm:py-2">
          <div>
            <div className="text-[10px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-[11px]">
              Final CGPA
            </div>
            <div className="font-mono-tabular mt-0.5 text-xl font-bold sm:text-2xl landscape-sm:text-lg">
              {stats.cgpa.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-[11px]">
              Attendance
            </div>
            <div className="font-mono-tabular mt-0.5 text-xl font-bold sm:text-2xl landscape-sm:text-lg">
              {stats.attendance}%
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-[11px]">
              Bowl Total
            </div>
            <div className="font-mono-tabular mt-0.5 text-xl font-bold text-[#fde047] sm:text-2xl landscape-sm:text-lg">
              ₹{bowlTotal}
            </div>
          </div>
        </div>

        <p className="mt-2.5 text-xs text-[#dbeafe]/85 landscape-sm:mt-1.5 landscape-sm:text-[11px]">
          Stress: {stats.stress}% · Backlogs: {stats.backlogs} · Times Asked: {begCount}
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:gap-2.5 landscape-sm:mt-3 landscape-sm:flex-row landscape-sm:gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="min-h-[44px] flex-1 rounded-sm bg-[#2563eb] py-2.5 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase hover:bg-[#1d4ed8] cursor-pointer landscape-sm:text-xl landscape-sm:py-2"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onBackToMarket}
            className="min-h-[44px] flex-1 rounded-sm border border-[#dbeafe]/35 bg-[#164e8a]/65 py-2.5 font-display text-xl font-bold tracking-wider text-[#f8fafc] uppercase hover:bg-[#164e8a] cursor-pointer landscape-sm:text-lg landscape-sm:py-2"
          >
            Stay in Market
          </button>
        </div>
      </div>
    </div>
  );
}
