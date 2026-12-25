import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Hand, HandCoins, RotateCw, X, Zap } from 'lucide-react';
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
  onCameraLook: (dx: number, dy: number) => void;
}

const JOY_RADIUS = 44;

function useMobileEnvironment() {
  const [state, setState] = useState(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const h = typeof window !== 'undefined' ? window.innerHeight : 900;
    const coarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    const forced =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('mobile') === '1';
    return {
      isMobileUI: coarse || forced || w < 1024,
      isPortrait: h > w && w < 900,
    };
  });

  useEffect(() => {
    const check = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const coarse =
        window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      const forced = new URLSearchParams(window.location.search).get('mobile') === '1';
      setState({
        isMobileUI: coarse || forced || w < 1024,
        isPortrait: h > w && w < 900,
      });
    };
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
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
  onCameraLook,
}: MobileControlsProps) {
  const { isMobileUI, isPortrait } = useMobileEnvironment();
  const [rotateDismissed, setRotateDismissed] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });

  // Clear movement cleanly when hidden
  useEffect(() => {
    if (!visible) {
      joyPointerId.current = null;
      lookPointerId.current = null;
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
    const clampedDist = Math.min(dist, JOY_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;
    setKnob({ x: kx, y: ky });

    const normMag = clampedDist / JOY_RADIUS;
    if (normMag < 0.14) {
      onMoveInput(0, 0);
    } else {
      // Forward (up on screen) maps to +Z in engine input space
      onMoveInput(kx / JOY_RADIUS, -ky / JOY_RADIUS);
    }
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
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

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    lookPointerId.current = e.pointerId;
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    // Smooth, restrained camera sensitivity for phones
    onCameraLook(dx * 0.9, dy * 0.72);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    lookPointerId.current = null;
  };

  const showInteract =
    phase === 'market' || Boolean(nearbyCampusLabel);
  const interactText =
    phase === 'market'
      ? nearbyMarketNpc
        ? 'Beg'
        : 'Shake'
      : 'Act';

  return (
    <div className="pointer-events-none fixed inset-0 z-15 touch-none select-none">
      {/* Right-half invisible camera look drag pad */}
      <div
        aria-label="Camera look area"
        className="pointer-events-auto absolute top-16 right-0 bottom-0 left-[44%] touch-none"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
      />

      {/* Non-blocking portrait rotate hint */}
      {isPortrait && !rotateDismissed && (
        <div className="pointer-events-auto absolute top-28 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-sm border border-[#93c5fd]/45 bg-[#0f2744]/95 px-3 py-1.5 text-[11px] font-medium text-[#f8fafc]">
          <RotateCw className="h-3.5 w-3.5 text-[#60a5fa] shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">Rotate for wider view</span>
          <button
            type="button"
            aria-label="Dismiss rotate suggestion"
            onClick={() => setRotateDismissed(true)}
            className="ml-1 flex h-5 w-5 items-center justify-center rounded-sm hover:bg-[#1e3a5f]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bottom-left Virtual Movement Joystick */}
      <div
        ref={joyRef}
        role="application"
        aria-label="Movement joystick"
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
        className="pointer-events-auto absolute bottom-5 left-5 flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#dbeafe]/40 bg-[#0f2744]/65 touch-none"
        style={{
          boxShadow: '0 6px 20px rgba(8, 22, 42, 0.45)',
          bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          left: 'max(1.25rem, env(safe-area-inset-left))',
        }}
      >
        <div className="h-16 w-16 rounded-full border border-[#dbeafe]/20" />
        <div
          className={`absolute h-12 w-12 rounded-full border-2 transition-colors ${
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
        className="pointer-events-auto absolute flex items-end gap-3"
        style={{
          bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          right: 'max(1.25rem, env(safe-area-inset-right))',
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
            className="flex h-15 w-15 flex-col items-center justify-center rounded-full border-2 border-[#dbeafe]/85 bg-[#2563eb] text-[#f8fafc] active:scale-95"
            style={{ boxShadow: '0 6px 18px rgba(8, 22, 42, 0.5)' }}
          >
            {phase === 'market' ? (
              <HandCoins className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Hand className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="mt-0.5 text-[10px] font-bold tracking-wider uppercase">
              {interactText}
            </span>
          </button>
        )}

        <div className="flex flex-col items-end gap-2.5">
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
            className={`flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 transition-colors active:scale-95 ${
              sprintLocked
                ? 'border-[#f8fafc] bg-[#2563eb] text-[#f8fafc]'
                : 'border-[#dbeafe]/55 bg-[#0f2744]/82 text-[#dbeafe]'
            }`}
            style={{ boxShadow: '0 4px 14px rgba(8, 22, 42, 0.45)' }}
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            <span className="text-[9px] font-bold tracking-wider uppercase">Run</span>
          </button>

          {/* Dedicated Jump Button */}
          <button
            type="button"
            aria-label="Jump"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#dbeafe]/75 bg-[#164e8a]/92 text-[#f8fafc] active:scale-95"
            style={{ boxShadow: '0 6px 18px rgba(8, 22, 42, 0.5)' }}
          >
            <ArrowUp className="h-6 w-6" aria-hidden="true" />
            <span className="text-[9px] font-bold tracking-wider uppercase">Jump</span>
          </button>
        </div>
      </div>
    </div>
  );
}
