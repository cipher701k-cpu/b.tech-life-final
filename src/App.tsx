import { useCallback, useEffect, useRef, useState } from 'react';
import { GameAudio } from './game/audio';
import {
  DEFAULT_ENDING,
  INITIAL_PLAYER_STATS,
  MISSION_TASKS,
} from './game/content';
import type {
  GamePhase,
  GraphicsQuality,
  MissionChoice,
  MissionTaskDefinition,
  PlayerStats,
} from './game/content/types';
import { BTechGameEngine, type HudSnapshot, type MarketNpcPrompt } from './game/engine';
import { applyStatDelta, computeBegOutcome, getActiveMission } from './game/rules';
import { TitleScreen } from './components/TitleScreen';
import { CampusHud } from './components/CampusHud';
import { MissionModal } from './components/MissionModal';
import { MarketOverlay, TimeSkipOverlay } from './components/MarketOverlay';
import { PauseModal, SummaryModal } from './components/StatusModal';
import { MobileControls } from './components/MobileControls';

const STORAGE_BEST_BOWL = 'campus_best_bowl';
const STORAGE_QUALITY = 'campus_graphics_quality';

function loadInitialQuality(): GraphicsQuality {
  try {
    const saved = localStorage.getItem(STORAGE_QUALITY);
    if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
  } catch {
    // ignore storage errors
  }
  return 'medium';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BTechGameEngine | null>(null);
  const audioRef = useRef<GameAudio>(new GameAudio());

  const [phase, setPhase] = useState<GamePhase>('title');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(loadInitialQuality);
  const [stats, setStats] = useState<PlayerStats>(INITIAL_PLAYER_STATS);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [activeDialogMission, setActiveDialogMission] = useState<MissionTaskDefinition | null>(null);
  const [choiceFeedback, setChoiceFeedback] = useState<string | null>(null);
  const [npcDialog, setNpcDialog] = useState<{ speaker: string; line: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  const [bowlTotal, setBowlTotal] = useState(10);
  const [begCount, setBegCount] = useState(0);
  const [lastQuote, setLastQuote] = useState<string | null>(null);
  const [floatingGain, setFloatingGain] = useState<{ id: number; text: string } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    phase: 'title',
    activeMission: MISSION_TASKS[0] ?? null,
    distanceToMission: 12,
    nearbyMission: null,
    nearbyNpcLine: null,
    nearbyMarketNpc: null,
    currentFloorLabel: null,
    playerX: 0,
    playerY: 0,
    playerZ: 31,
    stamina: 100,
    grounded: true,
    completedIds: [],
    muted: false,
  });

  const phaseRef = useRef(phase);
  const completedRef = useRef(completedIds);
  const activeDialogRef = useRef(activeDialogMission);
  const npcDialogRef = useRef(npcDialog);

  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => {
    completedRef.current = completedIds;
  }, [completedIds]);

  useEffect(() => {
    activeDialogRef.current = activeDialogMission;
    npcDialogRef.current = npcDialog;
    engineRef.current?.setDialogLocked(Boolean(activeDialogMission || npcDialog));
  }, [activeDialogMission, npcDialog]);

  const handleGraphicsQualityChange = useCallback((q: GraphicsQuality) => {
    setGraphicsQuality(q);
    engineRef.current?.setGraphicsQuality(q);
    try {
      localStorage.setItem(STORAGE_QUALITY, q);
    } catch {
      // ignore storage errors
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const transitionToPhase = useCallback((next: GamePhase) => {
    setPhase(next);
    engineRef.current?.setPhase(next);
  }, []);

  const completeMissionById = useCallback(
    (mission: MissionTaskDefinition) => {
      const nextCompleted = completedRef.current.includes(mission.id)
        ? completedRef.current
        : [...completedRef.current, mission.id];
      setCompletedIds(nextCompleted);

      const nextMission = getActiveMission(MISSION_TASKS, nextCompleted);
      engineRef.current?.syncMissionProgress(nextCompleted, nextMission?.id ?? null);

      if (nextMission) {
        showToast(mission.completionToast);
      } else {
        audioRef.current.playTimeSkipBoom();
        transitionToPhase('timeskip');
      }
    },
    [showToast, transitionToPhase],
  );

  const handleToggleMute = useCallback(() => {
    const next = !audioRef.current.isMuted();
    audioRef.current.setMuted(next);
    setMuted(next);
  }, []);

  const handlePauseToggle = useCallback(() => {
    if (activeDialogRef.current || npcDialogRef.current) {
      setActiveDialogMission(null);
      setChoiceFeedback(null);
      setNpcDialog(null);
      return;
    }
    const curr = phaseRef.current;
    if (curr === 'playing') {
      transitionToPhase('paused');
    } else if (curr === 'paused') {
      transitionToPhase('playing');
    }
  }, [transitionToPhase]);

  const handleStart = useCallback(() => {
    audioRef.current.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    engineRef.current?.resetCampus();
    setStats(INITIAL_PLAYER_STATS);
    setCompletedIds([]);
    setActiveDialogMission(null);
    setChoiceFeedback(null);
    setNpcDialog(null);
    setBowlTotal(10);
    setBegCount(0);
    setLastQuote(null);
    transitionToPhase('playing');
  }, [transitionToPhase]);

  const handleRestart = useCallback(() => {
    handleStart();
  }, [handleStart]);

  const handleJumpMarket = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playTimeSkipBoom();
    setActiveDialogMission(null);
    setChoiceFeedback(null);
    setNpcDialog(null);
    setBowlTotal(10);
    setBegCount(0);
    setLastQuote(null);
    transitionToPhase('timeskip');
  }, [transitionToPhase]);

  const handleProceedToMarket = useCallback(() => {
    audioRef.current.unlock();
    transitionToPhase('market');
  }, [transitionToPhase]);

  const handleBeg = useCallback((npc?: MarketNpcPrompt | null) => {
    audioRef.current.unlock();
    const donorPool =
      npc?.donorLines && npc.donorLines.length > 0
        ? npc.donorLines
        : DEFAULT_ENDING.donorQuotes;
    const emptyPool =
      npc?.emptyLines && npc.emptyLines.length > 0
        ? npc.emptyLines
        : DEFAULT_ENDING.emptyQuotes;
    const outcome = computeBegOutcome(
      Math.random(),
      DEFAULT_ENDING.baseCoinRange,
      donorPool,
      emptyPool,
    );
    setBegCount((c) => c + 1);
    setLastQuote(npc ? `${npc.name}: ${outcome.quote}` : outcome.quote);
    engineRef.current?.triggerBegAnimation(outcome.earned > 0);
    if (outcome.earned > 0) {
      setStats((prev) => applyStatDelta(prev, { rupees: outcome.earned }));
      setBowlTotal((prev) => {
        const next = prev + outcome.earned;
        try {
          const best = Number(localStorage.getItem(STORAGE_BEST_BOWL) || 0);
          if (next > best) localStorage.setItem(STORAGE_BEST_BOWL, String(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
      setFloatingGain({ id: Date.now() + Math.random(), text: `+₹${outcome.earned}` });
    } else {
      setFloatingGain({ id: Date.now() + Math.random(), text: '₹0' });
    }
  }, []);

  const begRef = useRef(handleBeg);
  const pauseRef = useRef(handlePauseToggle);
  const muteRef = useRef(handleToggleMute);
  const restartRef = useRef(handleRestart);
  const reachRef = useRef(completeMissionById);
  useEffect(() => {
    begRef.current = handleBeg;
    pauseRef.current = handlePauseToggle;
    muteRef.current = handleToggleMute;
    restartRef.current = handleRestart;
    reachRef.current = completeMissionById;
  }, [handleBeg, handlePauseToggle, handleToggleMute, handleRestart, completeMissionById]);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new BTechGameEngine(
      mountRef.current,
      {
        onHudChange: (snapshot) => setHud(snapshot),
        onTriggerInteract: (mission) => {
          setChoiceFeedback(null);
          setActiveDialogMission(mission);
        },
        onTriggerReachMission: (mission) => {
          reachRef.current(mission);
        },
        onTriggerNpcTalk: (npc) => {
          setNpcDialog(npc);
        },
        onTriggerBeg: (npc) => begRef.current(npc),
        onPauseToggle: () => pauseRef.current(),
        onMuteToggle: () => muteRef.current(),
        onRestartHotkey: () => restartRef.current(),
      },
      audioRef.current,
    );
    engine.setGraphicsQuality(loadInitialQuality());
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    const qaLoc = params.get('qa');
    if (params.get('scene') === 'market') {
      engine.setPhase('market');
      setPhase('market');
    } else if (qaLoc) {
      engine.setPhase('playing');
      setPhase('playing');
      if (qaLoc === 'acad_f0') engine.teleportPlayer(-7.8, 0.04, 8.0, -Math.PI * 0.5);
      else if (qaLoc === 'acad_f1') engine.teleportPlayer(-8.2, 3.8, 12.2, Math.PI);
      else if (qaLoc === 'acad_f2') engine.teleportPlayer(-8.2, 7.6, 13.0, Math.PI);
      else if (qaLoc === 'lecture') engine.teleportPlayer(44.6, 0.04, -11.0, Math.PI * 0.5);
      else if (qaLoc === 'junction') engine.teleportPlayer(0, 0, -11.0, Math.PI * 0.65);
    } else if (params.get('autostart') === '1') {
      engine.setPhase('playing');
      setPhase('playing');
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleBindMinimap = useCallback((canvas: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(canvas);
  }, []);

  const handleMoveInput = useCallback((x: number, z: number) => {
    engineRef.current?.setTouchMoveInput(x, z);
  }, []);

  const handleSprintChange = useCallback((active: boolean) => {
    engineRef.current?.setTouchSprint(active);
  }, []);

  const handleJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);

  const handleInteractContext = useCallback(() => {
    engineRef.current?.interactCurrentContext();
  }, []);

  const handleCameraLook = useCallback((dx: number, dy: number) => {
    engineRef.current?.addCameraLookDelta(dx, dy);
  }, []);

  const handleSelectChoice = useCallback(
    (choice: MissionChoice) => {
      if (!activeDialogMission) return;
      audioRef.current.playMissionComplete();
      setStats((prev) => {
        const withReward = applyStatDelta(prev, activeDialogMission.rewardDelta);
        return applyStatDelta(withReward, choice.statDelta);
      });
      setChoiceFeedback(choice.feedback);
    },
    [activeDialogMission],
  );

  const handleContinueAfterMission = useCallback(() => {
    if (!activeDialogMission) return;
    const finished = activeDialogMission;
    setActiveDialogMission(null);
    setChoiceFeedback(null);
    completeMissionById(finished);
  }, [activeDialogMission, completeMissionById]);

  const dialogLocked = Boolean(activeDialogMission || npcDialog);
  const showMobileControls = (phase === 'playing' || phase === 'market') && !dialogLocked;
  const nearbyCampusLabel = hud.nearbyMission
    ? hud.nearbyMission.promptLabel.replace(/^Press E to /i, '')
    : hud.nearbyNpcLine
      ? `Talk to ${hud.nearbyNpcLine.speaker}`
      : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0f2744] touch-none">
      <div ref={mountRef} className="fixed inset-0 h-full w-full touch-none" />

      {phase === 'title' && (
        <TitleScreen
          graphicsQuality={graphicsQuality}
          onGraphicsQualityChange={handleGraphicsQualityChange}
          onStart={handleStart}
          onJumpMarket={handleJumpMarket}
        />
      )}

      {phase === 'playing' && (
        <CampusHud
          stats={stats}
          stamina={hud.stamina}
          activeMission={hud.activeMission}
          distanceToMission={hud.distanceToMission}
          nearbyMission={hud.nearbyMission}
          nearbyNpcLine={hud.nearbyNpcLine}
          currentFloorLabel={hud.currentFloorLabel}
          completedIds={completedIds}
          muted={muted}
          toast={toast}
          onInteractClick={handleInteractContext}
          onMuteClick={handleToggleMute}
          onPauseClick={handlePauseToggle}
          onRestartClick={handleRestart}
          onBindMinimap={handleBindMinimap}
        />
      )}

      <MobileControls
        phase={phase}
        visible={showMobileControls}
        nearbyCampusLabel={nearbyCampusLabel}
        nearbyMarketNpc={hud.nearbyMarketNpc}
        onMoveInput={handleMoveInput}
        onSprintChange={handleSprintChange}
        onJump={handleJump}
        onInteract={handleInteractContext}
        onCameraLook={handleCameraLook}
      />

      {activeDialogMission && phase === 'playing' && (
        <MissionModal
          mission={activeDialogMission}
          resultFeedback={choiceFeedback}
          onSelectChoice={handleSelectChoice}
          onContinue={handleContinueAfterMission}
        />
      )}

      {npcDialog && phase === 'playing' && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-end justify-center p-5 sm:p-6"
          onClick={() => setNpcDialog(null)}
          role="dialog"
          aria-label={`Dialogue with ${npcDialog.speaker}`}
        >
          <div className="w-full max-w-md rounded-sm border border-[#93c5fd]/55 bg-[#0f2744]/95 p-5 text-[#f8fafc]">
            <div className="text-xs font-semibold tracking-wider text-[#93c5fd] uppercase">
              {npcDialog.speaker}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#dbeafe]">
              “{npcDialog.line}”
            </p>
            <button
              type="button"
              onClick={() => setNpcDialog(null)}
              className="mt-4 rounded-sm bg-[#2563eb] px-5 py-2 font-display text-lg font-bold tracking-wider text-[#f8fafc] uppercase hover:bg-[#1d4ed8] cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {phase === 'timeskip' && (
        <TimeSkipOverlay onProceed={handleProceedToMarket} />
      )}

      {phase === 'market' && (
        <MarketOverlay
          stats={stats}
          bowlTotal={bowlTotal}
          begCount={begCount}
          lastQuote={lastQuote}
          nearbyMarketNpc={hud.nearbyMarketNpc}
          floatingGain={floatingGain}
          muted={muted}
          onBeg={() => handleBeg(hud.nearbyMarketNpc)}
          onShowSummary={() => transitionToPhase('gameover')}
          onReplay={handleStart}
          onMuteClick={handleToggleMute}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          graphicsQuality={graphicsQuality}
          onGraphicsQualityChange={handleGraphicsQualityChange}
          onResume={() => transitionToPhase('playing')}
          onRestart={handleRestart}
          onTitle={() => {
            engineRef.current?.resetCampus();
            transitionToPhase('title');
          }}
        />
      )}

      {phase === 'gameover' && (
        <SummaryModal
          stats={stats}
          bowlTotal={bowlTotal}
          begCount={begCount}
          onBackToMarket={() => transitionToPhase('market')}
          onPlayAgain={handleStart}
        />
      )}
    </div>
  );
}
