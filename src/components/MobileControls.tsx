import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Hand, HandCoins, Zap } from 'lucide-react';
import type { GamePhase } from '../game/content/types';
import type { MarketNpcPrompt } from '../game/engine';

interface MobileControlsProps {
  phase: GamePhase;
  visible: boolean;
  nearbyCampusLabel: string | null;
  nearbyMarketNpc: MarketNpcPrompt | null;
  onMoveInput: (x: number, z: number) => void;
  onSprintChange: (active: boolean) => void;
  onJump: () => void;
  onInteract: () => void;
}

function useMobileEnvironment() {
  const read = () => {
    if (typeof window === 'undefined') {
      return { isMobileUI: false, isCompactLandscape: false };
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const coarse =
      window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    const forced = new URLSearchParams(window.location.search).get('mobile') === '1';
    return {
      isMobileUI: coarse || forced || w < 1024,
      isCompactLandscape: w > h && h <= 520,
    };
  };

  const [state, setState] = useState(read);

  useEffect(() => {
    let t1: number | undefined;
    const check = () => setState(read());
    const onOrient = () => {
      check();
      window.clearTimeout(t1);
      t1 = window.setTimeout(check, 180);
    };
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', onOrient);
    window.visualViewport?.addEventListener('resize', check);
    return () => {
      window.clearTimeout(t1);
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', onOrient);
      window.visualViewport?.removeEventListener('resize', check);
    };
  }, []);

  return state;
}

export function MobileControls({
  phase,
  visible,
  nearbyCampusLabel,
  nearbyMarketNpc,
  onMoveInput,
  onSprintChange,
  onJump,
  onInteract,
}: MobileControlsProps) {
  const { isMobileUI, isCompactLandscape } = useMobileEnvironment();
  const [sprintLocked, setSprintLocked] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });

  const joyRadius = isCompactLandscape ? 35 : 44;

  // Clear movement cleanly when hidden
  useEffect(() => {
    if (!visible) {
      joyPointerId.current = null;
      setJoyActive(false);
      setKnob({ x: 0, y: 0 });
      onMoveInput(0, 0);
      setSprintLocked(false);
      onSprintChange(false);
    }
  }, [visible, onMoveInput, onSprintChange]);

  if (!isMobileUI || !visible) return null;

  const updateJoystick = (clientX: number, clientY: number) => {
    const dx = clientX - joyOrigin.current.x;
    const dy = clientY - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, joyRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;
    setKnob({ x: kx, y: ky });

    const normMag = clampedDist / joyRadius;
    if (normMag < 0.14) {
      onMoveInput(0, 0);
    } else {
      // Forward (up on screen) maps to +Z in engine input space
      onMoveInput(kx / joyRadius, -ky / joyRadius);
    }
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unsupported
    }
    const rect = joyRef.current?.getBoundingClientRect();
    joyPointerId.current = e.pointerId;
    joyOrigin.current = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: e.clientX, y: e.clientY };
    setJoyActive(true);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setJoyActive(false);
    setKnob({ x: 0, y: 0 });
    onMoveInput(0, 0);
  };

  const showInteract = phase === 'market' || Boolean(nearbyCampusLabel);
  const interactText =
    phase === 'market'
      ? nearbyMarketNpc
        ? 'Beg'
        : 'Shake'
      : 'Act';

  return (
    <div className="pointer-events-none fixed inset-0 z-15 touch-none select-none">
      {/* Bottom-left Virtual Movement Joystick (compact in landscape) */}
      <div
        ref={joyRef}
        role="application"
        aria-label="Movement joystick"
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
        className="pointer-events-auto absolute flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#dbeafe]/40 bg-[#0f2744]/60 backdrop-blur-[2px] touch-none landscape-sm:h-[92px] landscape-sm:w-[92px]"
        style={{
          boxShadow: '0 6px 20px rgba(8, 22, 42, 0.45)',
          bottom: isCompactLandscape
            ? 'max(0.75rem, env(safe-area-inset-bottom))'
            : 'max(1.25rem, env(safe-area-inset-bottom))',
          left: isCompactLandscape
            ? 'max(1rem, env(safe-area-inset-left))'
            : 'max(1.25rem, env(safe-area-inset-left))',
        }}
      >
        {/* Subtle cardinal direction ticks */}
        <span className="pointer-events-none absolute top-2 h-1.5 w-1.5 rounded-full bg-[#dbeafe]/35" />
        <span className="pointer-events-none absolute bottom-2 h-1.5 w-1.5 rounded-full bg-[#dbeafe]/35" />
        <span className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full bg-[#dbeafe]/35" />
        <span className="pointer-events-none absolute right-2 h-1.5 w-1.5 rounded-full bg-[#dbeafe]/35" />

        <div className="h-16 w-16 rounded-full border border-[#dbeafe]/20 landscape-sm:h-12 landscape-sm:w-12" />
        <div
          className={`pointer-events-none absolute h-12 w-12 rounded-full border-2 transition-colors landscape-sm:h-10 landscape-sm:w-10 ${
            joyActive
              ? 'border-[#f8fafc] bg-[#2563eb]'
              : 'border-[#dbeafe]/80 bg-[#164e8a]/90'
          }`}
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.35)',
          }}
        />
      </div>

      {/* Bottom-right Finger-Sized Action Buttons */}
      <div
        className="pointer-events-auto absolute flex items-end gap-2.5 landscape-sm:gap-2"
        style={{
          bottom: isCompactLandscape
            ? 'max(0.75rem, env(safe-area-inset-bottom))'
            : 'max(1.25rem, env(safe-area-inset-bottom))',
          right: isCompactLandscape
            ? 'max(1rem, env(safe-area-inset-right))'
            : 'max(1.25rem, env(safe-area-inset-right))',
        }}
      >
        {/* Contextual Interact / Beg Button */}
        {showInteract && (
          <button
            type="button"
            aria-label={
              phase === 'market'
                ? nearbyMarketNpc
                  ? `Beg from ${nearbyMarketNpc.name}`
                  : 'Shake begging bowl'
                : nearbyCampusLabel ?? 'Interact'
            }
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className="flex h-15 w-15 flex-col items-center justify-center rounded-full border-2 border-[#dbeafe]/85 bg-[#2563eb] text-[#f8fafc] active:scale-95 landscape-sm:h-[52px] landscape-sm:w-[52px]"
            style={{ boxShadow: '0 6px 18px rgba(8, 22, 42, 0.5)' }}
          >
            {phase === 'market' ? (
              <HandCoins className="h-5 w-5 landscape-sm:h-4 landscape-sm:w-4" aria-hidden="true" />
            ) : (
              <Hand className="h-5 w-5 landscape-sm:h-4 landscape-sm:w-4" aria-hidden="true" />
            )}
            <span className="mt-0.5 text-[10px] font-bold tracking-wider uppercase landscape-sm:text-[9px]">
              {interactText}
            </span>
          </button>
        )}

        <div className="flex flex-col items-end gap-2 landscape-sm:flex-row landscape-sm:items-end landscape-sm:gap-2">
          {/* Sprint Toggle Button */}
          <button
            type="button"
            aria-label={sprintLocked ? 'Stop sprinting' : 'Toggle sprint'}
            aria-pressed={sprintLocked}
            onPointerDown={(e) => {
              e.stopPropagation();
              setSprintLocked((prev) => {
                const next = !prev;
                onSprintChange(next);
                return next;
              });
            }}
            className={`flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 transition-colors active:scale-95 landscape-sm:h-11 landscape-sm:w-11 ${
              sprintLocked
                ? 'border-[#f8fafc] bg-[#2563eb] text-[#f8fafc]'
                : 'border-[#dbeafe]/55 bg-[#0f2744]/82 text-[#dbeafe]'
            }`}
            style={{ boxShadow: '0 4px 14px rgba(8, 22, 42, 0.45)' }}
          >
            <Zap className="h-4 w-4 landscape-sm:h-3.5 landscape-sm:w-3.5" aria-hidden="true" />
            <span className="text-[9px] font-bold tracking-wider uppercase landscape-sm:text-[8px]">
              Run
            </span>
          </button>

          {/* Dedicated Jump Button */}
          <button
            type="button"
            aria-label="Jump"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#dbeafe]/75 bg-[#164e8a]/92 text-[#f8fafc] active:scale-95 landscape-sm:h-[54px] landscape-sm:w-[54px]"
            style={{ boxShadow: '0 6px 18px rgba(8, 22, 42, 0.5)' }}
          >
            <ArrowUp className="h-6 w-6 landscape-sm:h-5 landscape-sm:w-5" aria-hidden="true" />
            <span className="text-[9px] font-bold tracking-wider uppercase landscape-sm:text-[8px]">
              Jump
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
