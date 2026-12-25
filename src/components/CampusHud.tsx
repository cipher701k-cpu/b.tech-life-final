import { useEffect, useRef } from 'react';
import { Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { MissionTaskDefinition, PlayerStats } from '../game/content/types';
import { MISSION_TASKS } from '../game/content';

interface CampusHudProps {
  stats: PlayerStats;
  stamina: number;
  activeMission: MissionTaskDefinition | null;
  distanceToMission: number;
  nearbyMission: MissionTaskDefinition | null;
  nearbyNpcLine: { speaker: string; line: string } | null;
  currentFloorLabel: string | null;
  completedIds: string[];
  muted: boolean;
  toast: string | null;
  onInteractClick: () => void;
  onMuteClick: () => void;
  onPauseClick: () => void;
  onRestartClick: () => void;
  onBindMinimap: (canvas: HTMLCanvasElement | null) => void;
}

export function CampusHud({
  stats,
  stamina,
  activeMission,
  distanceToMission,
  nearbyMission,
  nearbyNpcLine,
  currentFloorLabel,
  completedIds,
  muted,
  toast,
  onInteractClick,
  onMuteClick,
  onPauseClick,
  onRestartClick,
  onBindMinimap,
}: CampusHudProps) {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    onBindMinimap(minimapRef.current);
    return () => onBindMinimap(null);
  }, [onBindMinimap]);

  const totalMissions = MISSION_TASKS.length;
  const doneCount = completedIds.length;

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      {/* Top-Left: Blue-and-white Current Year & Objective + Mobile Floor Indicator */}
      <div className="safe-top safe-left absolute flex flex-col items-start gap-1.5">
        {activeMission && (
          <div
            className="max-w-[190px] rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 px-2.5 py-2 text-[#f8fafc] sm:max-w-[300px] sm:px-3.5 sm:py-2.5 landscape-sm:max-w-[230px] landscape-sm:px-2.5 landscape-sm:py-1.5"
            style={{ boxShadow: '0 6px 20px rgba(8, 22, 42, 0.42)' }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono-tabular text-[9px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-[11px] landscape-sm:text-[9px]">
                Year {activeMission.year} · {doneCount + 1}/{totalMissions}
              </span>
              <span className="font-mono-tabular text-[9px] text-[#dbeafe] sm:text-[11px] landscape-sm:text-[9px]">
                {distanceToMission} m
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-base font-extrabold leading-tight tracking-wide text-[#f8fafc] uppercase sm:text-2xl landscape-sm:text-base">
              {activeMission.title}
            </h2>
            <p className="mt-0.5 hidden text-xs leading-snug text-[#dbeafe]/90 sm:block landscape-sm:hidden">
              {activeMission.objectiveText}
            </p>
            <div className="mt-1.5 flex gap-1 landscape-sm:mt-1">
              {MISSION_TASKS.map((m) => {
                const done = completedIds.includes(m.id);
                const curr = activeMission.id === m.id;
                return (
                  <div
                    key={m.id}
                    className="h-1 flex-1 rounded-xs"
                    style={{
                      backgroundColor: done
                        ? '#38bdf8'
                        : curr
                          ? '#f8fafc'
                          : 'rgba(219, 234, 254, 0.2)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {currentFloorLabel && (
          <div className="max-w-[190px] truncate rounded-sm border border-[#dbeafe]/30 bg-[#0f2744]/85 px-2 py-0.5 font-mono-tabular text-[9px] font-semibold tracking-wider text-[#93c5fd] uppercase md:hidden">
            {currentFloorLabel}
          </div>
        )}
      </div>

      {/* Subtle Current Building / Floor Indicator (tablet/desktop top-center) */}
      {currentFloorLabel && (
        <div className="safe-top absolute left-1/2 hidden -translate-x-1/2 rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 px-3.5 py-1 font-mono-tabular text-[11px] font-semibold tracking-wider text-[#f8fafc] uppercase whitespace-nowrap md:block landscape-sm:px-2.5 landscape-sm:py-0.5 landscape-sm:text-[9px]">
          {currentFloorLabel}
        </div>
      )}

      {/* Top-Right: Utility Controls & Compact Academic Stats */}
      <div className="safe-top safe-right absolute flex flex-col items-end gap-1.5 sm:gap-2 landscape-sm:gap-1">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onMuteClick();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 text-[#f8fafc] transition-colors hover:bg-[#164e8a] active:scale-95 cursor-pointer sm:h-10 sm:w-10 landscape-sm:h-8 landscape-sm:w-8"
          >
            {muted ? <VolumeX className="h-4 w-4 landscape-sm:h-3.5 landscape-sm:w-3.5" /> : <Volume2 className="h-4 w-4 landscape-sm:h-3.5 landscape-sm:w-3.5" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart game"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestartClick();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 text-[#f8fafc] transition-colors hover:bg-[#164e8a] active:scale-95 cursor-pointer sm:h-10 sm:w-10 landscape-sm:h-8 landscape-sm:w-8"
          >
            <RotateCcw className="h-4 w-4 landscape-sm:h-3.5 landscape-sm:w-3.5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPauseClick();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 text-[#f8fafc] transition-colors hover:bg-[#164e8a] active:scale-95 cursor-pointer sm:h-10 sm:w-10 landscape-sm:h-8 landscape-sm:w-8"
          >
            <Pause className="h-4 w-4 landscape-sm:h-3.5 landscape-sm:w-3.5" />
          </button>
        </div>

        <div className="flex flex-col items-end gap-1 rounded-sm border border-[#dbeafe]/30 bg-[#0f2744]/88 px-2 py-1 sm:px-3 sm:py-1.5 landscape-sm:px-2 landscape-sm:py-1">
          <div className="flex items-center gap-1.5 text-[9px] text-[#f8fafc] font-mono-tabular sm:gap-2.5 sm:text-[11px] landscape-sm:text-[9px] landscape-sm:gap-1.5">
            <span>ATT {stats.attendance}%</span>
            <span className="text-[#93c5fd]/60" aria-hidden="true">·</span>
            <span>CG {stats.cgpa.toFixed(1)}</span>
            <span className="hidden text-[#93c5fd]/60 sm:inline landscape-sm:hidden" aria-hidden="true">·</span>
            <span className="hidden sm:inline landscape-sm:hidden">STR {stats.stress}%</span>
            <span className="text-[#93c5fd]/60" aria-hidden="true">·</span>
            <span className="text-[#93c5fd]">₹{stats.rupees}</span>
            {stats.backlogs > 0 && (
              <>
                <span className="text-[#93c5fd]/60" aria-hidden="true">·</span>
                <span className="text-[#fca5a5]">BL {stats.backlogs}</span>
              </>
            )}
          </div>
          {/* Compact Stamina Bar */}
          <div className="flex w-full items-center gap-1.5">
            <span className="text-[8px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-[9px]">
              STM
            </span>
            <div className="h-1 flex-1 overflow-hidden rounded-xs bg-[#dbeafe]/20">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, stamina))}%`,
                  backgroundColor: stamina < 25 ? '#93c5fd' : '#38bdf8',
                }}
              />
            </div>
          </div>
        </div>

        {/* Single circular Campus Minimap: flows right below stats on mobile/tablet, fixed bottom-left on desktop */}
        <div className="pointer-events-none mt-1 h-[68px] w-[68px] landscape-sm:mt-0.5 landscape-sm:h-[58px] landscape-sm:w-[58px] lg:fixed lg:bottom-5 lg:left-5 lg:mt-0 lg:h-[148px] lg:w-[148px]">
          <canvas
            ref={minimapRef}
            width={148}
            height={148}
            aria-label="Campus minimap"
            className="block h-full w-full rounded-full"
            style={{ boxShadow: '0 6px 20px rgba(8, 22, 42, 0.5)' }}
          />
        </div>
      </div>

      {/* Short unobtrusive mission toast */}
      {toast && (
        <div
          className="absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+5.2rem)] left-1/2 -translate-x-1/2 rounded-sm border border-[#93c5fd]/60 bg-[#0f2744]/95 px-3.5 py-1.5 font-display text-base font-bold tracking-wider text-[#f8fafc] uppercase animate-fade-in-up whitespace-nowrap sm:top-24 sm:px-5 sm:py-2 sm:text-xl landscape-sm:top-[calc(max(0.75rem,env(safe-area-inset-top))+2.25rem)] landscape-sm:text-sm landscape-sm:py-1 landscape-sm:px-3"
          style={{ boxShadow: '0 6px 18px rgba(8, 22, 42, 0.45)' }}
        >
          {toast}
        </div>
      )}

      {/* Desktop Interaction Prompt (mobile uses contextual button in MobileControls) */}
      {(nearbyMission || nearbyNpcLine) && (
        <div className="pointer-events-auto absolute bottom-8 left-1/2 hidden -translate-x-1/2 lg:block">
          <button
            type="button"
            onClick={onInteractClick}
            className="flex items-center gap-3 rounded-sm border border-[#93c5fd]/75 bg-[#0f2744]/94 px-5 py-3 text-left text-[#f8fafc] transition-colors hover:bg-[#164e8a] cursor-pointer whitespace-nowrap"
            style={{ boxShadow: '0 8px 22px rgba(8, 22, 42, 0.52)' }}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-[#2563eb] font-mono-tabular text-sm font-bold text-[#f8fafc]">
              E
            </span>
            <span className="font-display text-xl font-bold tracking-wide uppercase">
              {nearbyMission
                ? nearbyMission.promptLabel.replace(/^Press E to /i, '')
                : `Talk to ${nearbyNpcLine?.speaker}`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
