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
      {/* Top-Left: Blue-and-white Current Year & Objective */}
      {activeMission && (
        <div
          className="absolute top-3 left-3 max-w-[225px] rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 px-3 py-2 text-[#f8fafc] sm:top-5 sm:left-5 sm:max-w-[330px] sm:px-4 sm:py-3"
          style={{ boxShadow: '0 6px 20px rgba(8, 22, 42, 0.42)' }}
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono-tabular text-[10px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-[11px]">
              Year {activeMission.year} · {doneCount + 1}/{totalMissions}
            </span>
            <span className="font-mono-tabular text-[10px] text-[#dbeafe] sm:text-[11px]">
              {distanceToMission} m
            </span>
          </div>
          <h2 className="mt-0.5 font-display text-lg font-extrabold leading-tight tracking-wide text-[#f8fafc] uppercase sm:text-2xl">
            {activeMission.title}
          </h2>
          <p className="mt-0.5 hidden text-xs leading-snug text-[#dbeafe]/90 sm:block">
            {activeMission.objectiveText}
          </p>
          <div className="mt-2 flex gap-1">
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

      {/* Subtle Current Building / Floor Indicator */}
      {currentFloorLabel && (
        <div className="absolute top-3 left-1/2 hidden -translate-x-1/2 rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 px-4 py-1.5 font-mono-tabular text-[11px] font-semibold tracking-wider text-[#f8fafc] uppercase whitespace-nowrap md:block sm:top-5">
          {currentFloorLabel}
        </div>
      )}

      {/* Top-Right: Utility Controls & Compact Academic Stats */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5 sm:top-5 sm:right-5 sm:gap-2">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onMuteClick();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 text-[#f8fafc] transition-colors hover:bg-[#164e8a] cursor-pointer sm:h-10 sm:w-10"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart game"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestartClick();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 text-[#f8fafc] transition-colors hover:bg-[#164e8a] cursor-pointer sm:h-10 sm:w-10"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPauseClick();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#dbeafe]/35 bg-[#0f2744]/90 text-[#f8fafc] transition-colors hover:bg-[#164e8a] cursor-pointer sm:h-10 sm:w-10"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-end gap-1 rounded-sm border border-[#dbeafe]/30 bg-[#0f2744]/88 px-2.5 py-1.5 sm:px-3">
          <div className="flex items-center gap-2 text-[10px] text-[#f8fafc] font-mono-tabular sm:gap-3 sm:text-[11px]">
            <span>ATT {stats.attendance}%</span>
            <span className="text-[#93c5fd]/60" aria-hidden="true">·</span>
            <span>CGPA {stats.cgpa.toFixed(1)}</span>
            <span className="hidden text-[#93c5fd]/60 sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline">STR {stats.stress}%</span>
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
            <span className="text-[9px] font-semibold tracking-wider text-[#93c5fd] uppercase">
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
      </div>

      {/* Bottom-Left: Circular Campus Minimap (desktop only so mobile joystick stays clear) */}
      <div className="absolute bottom-5 left-5 hidden lg:block">
        <canvas
          ref={minimapRef}
          width={148}
          height={148}
          aria-label="Campus minimap"
          className="block rounded-full"
          style={{ boxShadow: '0 6px 20px rgba(8, 22, 42, 0.5)' }}
        />
      </div>

      {/* Short unobtrusive mission toast */}
      {toast && (
        <div
          className="absolute top-20 left-1/2 -translate-x-1/2 rounded-sm border border-[#93c5fd]/60 bg-[#0f2744]/95 px-4 py-1.5 font-display text-lg font-bold tracking-wider text-[#f8fafc] uppercase animate-fade-in-up whitespace-nowrap sm:top-24 sm:px-5 sm:py-2 sm:text-xl"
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
