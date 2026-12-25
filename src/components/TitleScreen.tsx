import { useEffect } from 'react';
import { Play } from 'lucide-react';
import { CAMPUS_CONFIG } from '../game/content';
import type { GraphicsQuality } from '../game/content/types';

interface TitleScreenProps {
  graphicsQuality: GraphicsQuality;
  onGraphicsQualityChange: (q: GraphicsQuality) => void;
  onStart: () => void;
  onJumpMarket: () => void;
}

const QUALITY_OPTIONS: Array<{ value: GraphicsQuality; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Med' },
  { value: 'high', label: 'High' },
];

export function TitleScreen({
  graphicsQuality,
  onGraphicsQualityChange,
  onStart,
  onJumpMarket,
}: TitleScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-p sm:p-8 md:p-12 landscape-sm:py-3 landscape-sm:px-4"
    >
      <div className="relative z-10 flex max-w-4xl flex-col items-start gap-3 animate-fade-in-up sm:gap-4 landscape-sm:gap-2.5">
        <div className="flex max-w-full flex-nowrap items-center gap-2.5 sm:gap-4 landscape-sm:gap-2.5">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm border-2 border-[#164e8a] bg-white p-1 sm:h-24 sm:w-24 landscape-sm:h-14 landscape-sm:w-14"
            style={{ boxShadow: '0 8px 24px rgba(15, 39, 68, 0.35)' }}
          >
            <img
              src={CAMPUS_CONFIG.logoSrc}
              alt="Maulana Azad College of Engineering and Technology Logo"
              className="h-full w-full object-contain"
            />
          </div>

          <div
            className="min-w-0 overflow-hidden rounded-sm border-2 border-[#164e8a] bg-[#f8fafc]"
            style={{ boxShadow: '0 8px 24px rgba(15, 39, 68, 0.35)' }}
          >
            <img
              src={CAMPUS_CONFIG.bannerSrc}
              alt="Maulana Azad College of Engineering and Technology Banner"
              className="block h-14 w-auto max-w-full object-contain sm:h-24 landscape-sm:h-14"
            />
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2 pt-0.5 sm:gap-3 sm:pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-sm border border-[#dbeafe]/45 bg-[#164e8a] px-6 py-2.5 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#2563eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dbeafe] active:scale-[0.98] whitespace-nowrap cursor-pointer sm:px-8 sm:py-3.5 landscape-sm:min-h-[42px] landscape-sm:px-6 landscape-sm:py-2 landscape-sm:text-xl"
            style={{ boxShadow: '0 8px 24px rgba(15, 39, 68, 0.48)' }}
          >
            <Play className="h-5 w-5 fill-current landscape-sm:h-4 landscape-sm:w-4" aria-hidden="true" />
            Play
          </button>

          <button
            type="button"
            onClick={onJumpMarket}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-sm border border-[#dbeafe]/45 bg-[#0f2744]/90 px-4 py-2.5 font-display text-lg font-bold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#164e8a] active:scale-[0.98] whitespace-nowrap cursor-pointer sm:px-5 sm:py-3.5 landscape-sm:min-h-[42px] landscape-sm:px-4 landscape-sm:py-2 landscape-sm:text-base"
          >
            Skip to Ending
          </button>
        </div>

        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/85 p-1">
          <span className="px-2 text-[10px] font-semibold tracking-wider text-[#dbeafe] uppercase">
            Quality
          </span>
          {QUALITY_OPTIONS.map((opt) => {
            const active = graphicsQuality === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onGraphicsQualityChange(opt.value)}
                className={`min-h-[30px] rounded-sm px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2563eb] text-[#f8fafc]'
                    : 'text-[#dbeafe]/80 hover:bg-[#164e8a]/60 hover:text-[#f8fafc]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-medium tracking-wide text-[#f8fafc] hud-text-shadow sm:text-sm landscape-sm:text-[11px]">
        <span className="hidden lg:inline touch-device:hidden">
          WASD Move · Shift Run · Space Jump · Drag Look · E Interact · Esc Pause
        </span>
        <span className="lg:hidden touch-device:inline">
          Joystick Move · Drag Screen to Look · Tap Buttons to Act
        </span>
      </div>
    </div>
  );
}
