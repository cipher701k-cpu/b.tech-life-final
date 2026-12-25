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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 md:p-12">
      <div className="relative z-10 flex max-w-4xl flex-col items-start gap-4 animate-fade-in-up">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm border-2 border-[#164e8a] bg-white p-1 sm:h-24 sm:w-24"
            style={{ boxShadow: '0 8px 24px rgba(15, 39, 68, 0.35)' }}
          >
            <img
              src={CAMPUS_CONFIG.logoSrc}
              alt="Maulana Azad College of Engineering and Technology Logo"
              className="h-full w-full object-contain"
            />
          </div>

          <div
            className="overflow-hidden rounded-sm border-2 border-[#164e8a] bg-[#f8fafc]"
            style={{ boxShadow: '0 8px 24px rgba(15, 39, 68, 0.35)' }}
          >
            <img
              src={CAMPUS_CONFIG.bannerSrc}
              alt="Maulana Azad College of Engineering and Technology Banner"
              className="block h-16 w-auto object-contain sm:h-24"
            />
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="inline-flex items-center gap-2.5 rounded-sm border border-[#dbeafe]/45 bg-[#164e8a] px-7 py-3 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#2563eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dbeafe] whitespace-nowrap cursor-pointer sm:px-8 sm:py-3.5"
            style={{ boxShadow: '0 8px 24px rgba(15, 39, 68, 0.48)' }}
          >
            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            Play
          </button>

          <button
            type="button"
            onClick={onJumpMarket}
            className="inline-flex items-center gap-2 rounded-sm border border-[#dbeafe]/45 bg-[#0f2744]/90 px-4 py-3 font-display text-lg font-bold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#164e8a] whitespace-nowrap cursor-pointer sm:px-5 sm:py-3.5"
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
                className={`rounded-sm px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase transition-colors cursor-pointer ${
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

      <div className="relative z-10 flex items-center justify-between text-xs font-medium tracking-wide text-[#f8fafc] hud-text-shadow sm:text-sm">
        <span className="hidden sm:inline">
          WASD Move · Shift Run · Space Jump · Drag Look · E Interact · Esc Pause
        </span>
        <span className="sm:hidden">
          Joystick Move · Drag Right Side to Look · Tap Buttons to Act
        </span>
      </div>
    </div>
  );
}
