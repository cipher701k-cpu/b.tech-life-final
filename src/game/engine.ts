import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import { buildCampusWorld, type CampusWorldAssets } from './builders/campusWorld';
import {
  buildCharacter,
  updateCharacterGait,
  type ArticulatedCharacter,
} from './builders/character';
import { buildMarketWorld, type MarketWorldAssets } from './builders/marketWorld';
import {
  BUILDING_FLOOR_ZONES,
  CAMPUS_CONFIG,
  CAMPUS_NPCS,
  CAMPUS_ROADS,
  LECTURE_HALL_AUDIO_ZONE,
  MARKET_PASSERSBY,
  MINIMAP_BUILDINGS,
  MISSION_TASKS,
} from './content';
import type {
  GamePhase,
  GraphicsQuality,
  MissionTaskDefinition,
  NpcDefinition,
} from './content/types';
import {
  clipCameraAgainstWalls,
  detectFloorZone,
  getSupportHeight,
  isPointInRectXZ,
  resolveVerticalSupport,
  resolveWallCollisions3D,
} from './physics';
import {
  clamp,
  computeMovementVector,
  distance2D,
  isWithinRadius,
  shortestAngleDelta,
  worldToMinimap,
} from './rules';
import { createContactShadowTexture, createSkyGradientTexture } from './textures';

export interface MarketNpcPrompt {
  id: string;
  name: string;
  role: string;
  donorLines?: string[];
  emptyLines?: string[];
}

export interface HudSnapshot {
  phase: GamePhase;
  activeMission: MissionTaskDefinition | null;
  distanceToMission: number;
  nearbyMission: MissionTaskDefinition | null;
  nearbyNpcLine: { speaker: string; line: string } | null;
  nearbyMarketNpc: MarketNpcPrompt | null;
  currentFloorLabel: string | null;
  playerX: number;
  playerY: number;
  playerZ: number;
  stamina: number;
  grounded: boolean;
  completedIds: string[];
  muted: boolean;
}

export interface EngineCallbacks {
  onHudChange: (snapshot: HudSnapshot) => void;
  onTriggerInteract: (mission: MissionTaskDefinition) => void;
  onTriggerReachMission: (mission: MissionTaskDefinition) => void;
  onTriggerNpcTalk: (npc: { speaker: string; line: string }) => void;
  onTriggerBeg: (npc: MarketNpcPrompt | null) => void;
  onPauseToggle: () => void;
  onMuteToggle: () => void;
  onRestartHotkey: () => void;
}

interface NpcRuntime {
  def: NpcDefinition;
  char: ArticulatedCharacter;
  waypointIndex: number;
  walkPhase: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pauseTimer?: number;
}

interface FlyingCoinState {
  mesh: THREE.Mesh;
  active: boolean;
  t: number;
  startX: number;
  startY: number;
  startZ: number;
}

const _dummy = new THREE.Object3D();
const _bowlTarget = new THREE.Vector3();

export class BTechGameEngine {
  private container: HTMLElement;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private callbacks: EngineCallbacks;
  private audio: GameAudio;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private campusScene: THREE.Scene;
  private marketScene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private campusAssets: CampusWorldAssets;
  private marketAssets: MarketWorldAssets;

  private player: ArticulatedCharacter;
  private marketPlayer: ArticulatedCharacter;
  private playerPos = {
    x: CAMPUS_CONFIG.playerSpawn.x,
    y: CAMPUS_CONFIG.playerSpawn.y,
    z: CAMPUS_CONFIG.playerSpawn.z,
  };
  private marketPlayerPos = { x: 0, y: 0.12, z: -0.1 };
  private marketPlayerYaw = 0;
  private marketPlayerVelX = 0;
  private marketPlayerVelZ = 0;
  private marketPlayerVelY = 0;
  private marketGrounded = true;
  private marketWalkPhase = 0;

  private playerVelX = 0;
  private playerVelZ = 0;
  private playerVelY = 0;
  private grounded = true;
  private stamina = 100;
  private playerYaw = CAMPUS_CONFIG.playerSpawnYaw;
  private playerWalkPhase = 0;
  private lastStepSign = 1;

  private cameraYaw = 0; // 0 looks North (-Z)
  private cameraPitch = 0.15;
  private cameraDist = 7.4;
  private marketCamYaw = 0.18;
  private marketCamPitch = 0.22;
  private marketCamDist = 6.2;
  private isDraggingLook = false;
  private lookPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private resizeTimers: number[] = [];
  private isCoarsePointer = false;
  private smoothCamPos = new THREE.Vector3(0, 4.4, 38.5);
  private smoothCamLook = new THREE.Vector3(0, 1.8, 25);

  private campusNpcs: NpcRuntime[] = [];
  private marketNpcs: NpcRuntime[] = [];

  private phase: GamePhase = 'title';
  private completedIds: string[] = [];
  private activeMissionId: string | null = MISSION_TASKS[0]?.id ?? null;
  private reachTriggeredIds = new Set<string>();
  private wasInLectureHallArea = false;
  private dialogLocked = false;
  private graphicsQuality: GraphicsQuality = 'medium';
  private sunKeyLight!: THREE.DirectionalLight;

  // Mobile / virtual touch input state
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprint = false;

  private bowlShakeTimer = 0;
  private bowlCoinsShown = 4;
  private flyingCoinStates: FlyingCoinState[] = [];

  private keysHeld = new Set<string>();
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private lastHudKey = '';
  private shadowTex: THREE.Texture;

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks,
    audio: GameAudio,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.audio = audio;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);

    const initW = container.clientWidth || window.visualViewport?.width || window.innerWidth;
    const initH = container.clientHeight || window.visualViewport?.height || window.innerHeight;
    const initAspect = initW / Math.max(1, initH);

    this.renderer.setSize(initW, initH);

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    this.camera = new THREE.PerspectiveCamera(
      this.computeTargetFov(initAspect),
      initAspect,
      0.18,
      260,
    );

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createContactShadowTexture();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // ---- CAMPUS SCENE (Crisp Blue-and-White Daytime Atmosphere) ----
    this.campusScene = new THREE.Scene();
    this.campusScene.background = createSkyGradientTexture('#1d5ca0', '#63a4e0', '#dcebf8');
    this.campusScene.fog = new THREE.Fog(0xd4e5f5, 62, 165);
    this.campusScene.environment = envTex;
    this.campusScene.environmentIntensity = 0.45;

    const campusHemi = new THREE.HemisphereLight(0xdbeafe, 0x94a3b8, 0.72);
    const sunKey = new THREE.DirectionalLight(0xfff5e4, 1.38);
    sunKey.position.set(28, 42, 26);
    if (!this.isSoftwareGl) {
      sunKey.castShadow = true;
      sunKey.shadow.mapSize.set(1024, 1024);
      sunKey.shadow.camera.near = 5;
      sunKey.shadow.camera.far = 140;
      sunKey.shadow.camera.left = -45;
      sunKey.shadow.camera.right = 65;
      sunKey.shadow.camera.top = 45;
      sunKey.shadow.camera.bottom = -45;
      sunKey.shadow.bias = -0.0005;
      sunKey.shadow.normalBias = 0.03;
    }
    this.sunKeyLight = sunKey;
    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.44);
    rimLight.position.set(-24, 18, -30);
    this.campusScene.add(campusHemi, sunKey, rimLight);

    this.campusAssets = buildCampusWorld(maxAniso);
    this.campusScene.add(this.campusAssets.root);

    // Hero Engineering Student Avatar
    this.player = buildCharacter({
      shirtColor: 0x164e8a,
      pantsColor: 0x222c38,
      skinColor: 0xb98258,
      hairColor: 0x181310,
      hasBackpack: true,
      hasSunglasses: true,
      shadowTexture: this.shadowTex,
    });
    this.player.group.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    this.player.group.rotation.y = this.playerYaw;
    this.campusScene.add(this.player.group);

    // Campus NPCs using 3D waypoints
    this.campusNpcs = CAMPUS_NPCS.map((def) => {
      const char = buildCharacter({
        shirtColor: def.shirtColor,
        pantsColor: def.pantsColor,
        skinColor: def.skinColor,
        hairColor: def.hairColor,
        hasBackpack: def.role === 'student',
        shadowTexture: this.shadowTex,
      });
      const start = def.waypoints[0];
      char.group.position.set(start.x, start.y, start.z);
      this.campusScene.add(char.group);
      return {
        def,
        char,
        waypointIndex: def.waypoints.length > 1 ? 1 : 0,
        walkPhase: Math.random() * Math.PI * 2,
        x: start.x,
        y: start.y,
        z: start.z,
        yaw: 0,
      };
    });

    // ---- MARKET SCENE (Four Years Later — Walkable Evening Bazaar) ----
    this.marketScene = new THREE.Scene();
    this.marketScene.background = createSkyGradientTexture('#0f2744', '#263859', '#5a433d');
    this.marketScene.fog = new THREE.Fog(0x283244, 18, 52);
    this.marketScene.environment = envTex;
    this.marketScene.environmentIntensity = 0.3;

    const marketHemi = new THREE.HemisphereLight(0x93c5fd, 0x5c4230, 0.56);
    const marketKey = new THREE.DirectionalLight(0xffcb90, 0.72);
    marketKey.position.set(8, 14, 10);
    this.marketScene.add(marketHemi, marketKey);

    this.marketAssets = buildMarketWorld(maxAniso, this.shadowTex);
    this.marketScene.add(this.marketAssets.root);

    // Standing Graduate holding the steel begging bowl freely inside the market!
    this.marketPlayerPos = { ...this.marketAssets.playerSpawn };
    this.marketPlayer = buildCharacter({
      shirtColor: 0x164e8a,
      pantsColor: 0x1e293b,
      skinColor: 0xb98258,
      hairColor: 0x181310,
      isGraduate: true,
      holdsBowl: true,
      shadowTexture: this.shadowTex,
    });
    this.marketPlayer.group.position.set(
      this.marketPlayerPos.x,
      this.marketPlayerPos.y,
      this.marketPlayerPos.z,
    );
    this.marketPlayer.group.rotation.y = this.marketPlayerYaw;
    this.marketScene.add(this.marketPlayer.group);

    this.flyingCoinStates = this.marketAssets.flyingCoins.map((mesh) => ({
      mesh,
      active: false,
      t: 0,
      startX: 0,
      startY: 0,
      startZ: 0,
    }));

    this.marketNpcs = MARKET_PASSERSBY.map((def) => {
      const char = buildCharacter({
        shirtColor: def.shirtColor,
        pantsColor: def.pantsColor,
        skinColor: def.skinColor,
        hairColor: def.hairColor,
        shadowTexture: this.shadowTex,
      });
      const start = def.waypoints[0];
      char.group.position.set(start.x, start.y, start.z);
      this.marketScene.add(char.group);
      return {
        def,
        char,
        waypointIndex: 1,
        walkPhase: Math.random() * 6,
        x: start.x,
        y: start.y,
        z: start.z,
        yaw: 0,
      };
    });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.campusScene, this.camera);
    }

    this.bindEvents();
    this.audio.preloadLectureHallClip(LECTURE_HALL_AUDIO_ZONE.src);
    this.lastTime = performance.now();
    this.updateBeaconVisibility();
    this.tick();
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
  }

  private computeTargetFov(aspect: number): number {
    // Keep horizontal FOV comfortable on narrow portrait phones instead of zooming into a telescope
    if (aspect < 1) {
      return clamp(52 + (1 - aspect) * 42, 52, 74);
    }
    return 52;
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const dpr = window.devicePixelRatio || 1;
    if (this.isSoftwareGl || quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.sunKeyLight.castShadow = false;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, this.isCoarsePointer ? 1.25 : 1.5));
      this.renderer.shadowMap.enabled = false;
      this.sunKeyLight.castShadow = false;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, this.isCoarsePointer ? 1.75 : 2));
      this.renderer.shadowMap.enabled = true;
      this.sunKeyLight.castShadow = true;
    }
    this.onResize();
  }

  public setTouchMoveInput(x: number, z: number): void {
    this.touchMoveX = clamp(x, -1, 1);
    this.touchMoveZ = clamp(z, -1, 1);
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public triggerJump(): void {
    if (this.dialogLocked) return;
    if (this.phase === 'playing' && this.grounded) {
      this.playerVelY = 6.5;
      this.grounded = false;
    } else if (this.phase === 'market' && this.marketGrounded) {
      this.marketPlayerVelY = 5.6;
      this.marketGrounded = false;
    }
  }

  public addCameraLookDelta(dx: number, dy: number): void {
    if (this.dialogLocked) return;
    if (this.phase === 'playing') {
      this.cameraYaw -= dx * 0.0052;
      this.cameraPitch = clamp(this.cameraPitch + dy * 0.0038, 0.08, 0.65);
    } else if (this.phase === 'market') {
      this.marketCamYaw -= dx * 0.0052;
      this.marketCamPitch = clamp(this.marketCamPitch + dy * 0.0038, 0.12, 0.62);
    }
  }

  public setDialogLocked(locked: boolean): void {
    this.dialogLocked = locked;
    if (locked) {
      this.keysHeld.clear();
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.touchSprint = false;
      this.playerVelX = 0;
      this.playerVelZ = 0;
      this.marketPlayerVelX = 0;
      this.marketPlayerVelZ = 0;
    }
  }

  public setPhase(phase: GamePhase): void {
    const prev = this.phase;
    this.phase = phase;
    this.keysHeld.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprint = false;
    if (phase === 'playing' && prev === 'title') {
      this.cameraYaw = 0;
      this.smoothCamPos.set(this.playerPos.x, 4.0, this.playerPos.z + this.cameraDist);
      this.smoothCamLook.set(this.playerPos.x, 1.7, this.playerPos.z - 5);
    }
    if (phase === 'market') {
      this.marketPlayerPos = { ...this.marketAssets.playerSpawn };
      this.marketPlayerYaw = 0;
      this.marketPlayerVelX = 0;
      this.marketPlayerVelZ = 0;
      this.marketPlayerVelY = 0;
      this.marketGrounded = true;
      this.marketPlayer.group.position.set(
        this.marketPlayerPos.x,
        this.marketPlayerPos.y,
        this.marketPlayerPos.z,
      );
      this.marketPlayer.group.rotation.y = this.marketPlayerYaw;
      this.marketCamYaw = 0.18;
      this.marketCamPitch = 0.22;
      this.smoothCamPos.set(1.2, 2.75, 5.8);
      this.smoothCamLook.set(0.0, 1.35, -0.1);
    }
    if (phase !== 'playing') {
      this.audio.stopLectureHallClip();
    }
    this.emitHud(true);
  }

  public syncMissionProgress(completedIds: string[], activeMissionId: string | null): void {
    this.completedIds = completedIds;
    this.activeMissionId = activeMissionId;
    this.updateBeaconVisibility();
    this.emitHud(true);
  }

  /** Optional helper for QA or future dev teleportation between campus landmarks */
  public teleportPlayer(x: number, y: number, z: number, yaw = Math.PI): void {
    this.playerPos = { x, y, z };
    this.playerVelX = 0;
    this.playerVelY = 0;
    this.playerVelZ = 0;
    this.playerYaw = yaw;
    this.cameraYaw = yaw + Math.PI;
    this.player.group.position.set(x, y, z);
    this.player.group.rotation.y = yaw;
    const zone = detectFloorZone(this.playerPos, BUILDING_FLOOR_ZONES);
    const dist = zone ? 3.55 : 5.4;
    const camY = zone ? Math.min(y + 1.95, zone.maxY - 0.85) : y + 2.4;
    this.smoothCamPos.set(
      x + Math.sin(this.cameraYaw) * dist,
      camY,
      z + Math.cos(this.cameraYaw) * dist,
    );
    this.smoothCamLook.set(x, y + 1.45, z);
    this.emitHud(true);
  }

  public resetCampus(): void {
    this.playerPos = {
      x: CAMPUS_CONFIG.playerSpawn.x,
      y: CAMPUS_CONFIG.playerSpawn.y,
      z: CAMPUS_CONFIG.playerSpawn.z,
    };
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerVelY = 0;
    this.grounded = true;
    this.playerYaw = CAMPUS_CONFIG.playerSpawnYaw;
    this.cameraYaw = 0;
    this.cameraPitch = 0.15;
    this.player.group.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    this.player.group.rotation.y = this.playerYaw;
    this.bowlCoinsShown = 4;
    this.refreshBowlCoins();
    this.keysHeld.clear();
    this.reachTriggeredIds.clear();
    this.wasInLectureHallArea = false;
    this.audio.stopLectureHallClip();
    this.dialogLocked = false;
    this.completedIds = [];
    this.activeMissionId = MISSION_TASKS[0]?.id ?? null;
    this.updateBeaconVisibility();
    this.smoothCamPos.set(this.playerPos.x, 4.0, this.playerPos.z + this.cameraDist);
    this.smoothCamLook.set(this.playerPos.x, 1.7, this.playerPos.z - 5);
    this.emitHud(true);
  }

  public triggerBegAnimation(earnedCoin: boolean): void {
    this.bowlShakeTimer = 0.55;
    const nearbyNpc = this.findNearbyMarketNpc();
    if (nearbyNpc) {
      // Turn the shopper/vendor to face the player briefly
      nearbyNpc.pauseTimer = 2.0;
      nearbyNpc.yaw = Math.atan2(
        this.marketPlayerPos.x - nearbyNpc.x,
        this.marketPlayerPos.z - nearbyNpc.z,
      );
      nearbyNpc.char.group.rotation.y = nearbyNpc.yaw;
    }

    if (earnedCoin) {
      this.audio.playCoinClink();
      this.bowlCoinsShown = Math.min(40, this.bowlCoinsShown + 2);
      this.refreshBowlCoins();

      const slot = this.flyingCoinStates.find((s) => !s.active);
      if (slot) {
        slot.active = true;
        slot.t = 0;
        if (nearbyNpc) {
          slot.startX = nearbyNpc.x;
          slot.startY = nearbyNpc.y + 1.35;
          slot.startZ = nearbyNpc.z;
        } else {
          slot.startX = this.marketPlayerPos.x + (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.2);
          slot.startY = this.marketPlayerPos.y + 1.75;
          slot.startZ = this.marketPlayerPos.z + (Math.random() > 0.5 ? 1 : -1) * 1.6;
        }
        slot.mesh.visible = true;
        slot.mesh.position.set(slot.startX, slot.startY, slot.startZ);
      }
    } else {
      this.audio.playEmptyShake();
    }
  }

  public interactCurrentContext(): void {
    if (this.dialogLocked) return;
    if (this.phase === 'market') {
      const npc = this.findNearbyMarketNpc();
      this.callbacks.onTriggerBeg(
        npc
          ? {
              id: npc.def.id,
              name: npc.def.name,
              role: npc.def.role,
              donorLines: npc.def.donorLines,
              emptyLines: npc.def.emptyLines,
            }
          : null,
      );
      return;
    }
    if (this.phase !== 'playing') return;

    const active = MISSION_TASKS.find((m) => m.id === this.activeMissionId) ?? null;
    if (
      active &&
      Math.abs(this.playerPos.y - active.location.y) < 2.2 &&
      isWithinRadius(
        this.playerPos.x,
        this.playerPos.z,
        active.location.x,
        active.location.z,
        active.interactionRadius,
      )
    ) {
      this.audio.playInteract();
      this.callbacks.onTriggerInteract(active);
      return;
    }

    const npc = this.findNearbyNpc();
    if (npc && npc.def.line) {
      this.audio.playInteract();
      this.callbacks.onTriggerNpcTalk({ speaker: npc.def.name, line: npc.def.line });
    }
  }

  private refreshBowlCoins(): void {
    const coins = this.marketPlayer.coinsMesh;
    if (!coins) return;
    for (let i = 0; i < 40; i++) {
      const ang = i * 2.39996;
      const rad = Math.min(0.16, 0.027 * Math.sqrt(i));
      const layer = Math.floor(i / 14);
      _dummy.position.set(Math.cos(ang) * rad, 0.04 + layer * 0.015, Math.sin(ang) * rad);
      _dummy.rotation.set(0.1 * ((i % 3) - 1), i * 0.6, 0.08 * ((i % 2) * 2 - 1));
      _dummy.scale.setScalar(i < this.bowlCoinsShown ? 1 : 0);
      _dummy.updateMatrix();
      coins.setMatrixAt(i, _dummy.matrix);
    }
    coins.instanceMatrix.needsUpdate = true;
  }

  private updateBeaconVisibility(): void {
    this.campusAssets.beacons.forEach((b, id) => {
      b.group.visible = id === this.activeMissionId;
    });
  }

  private findNearbyNpc(): NpcRuntime | null {
    for (const n of this.campusNpcs) {
      if (!n.def.line) continue;
      if (
        Math.abs(this.playerPos.y - n.y) < 1.8 &&
        isWithinRadius(this.playerPos.x, this.playerPos.z, n.x, n.z, 3.0)
      ) {
        return n;
      }
    }
    return null;
  }

  private findNearbyMarketNpc(): NpcRuntime | null {
    let closest: NpcRuntime | null = null;
    let bestDist = 3.5;
    for (const n of this.marketNpcs) {
      const d = distance2D(this.marketPlayerPos.x, this.marketPlayerPos.z, n.x, n.z);
      if (d < bestDist) {
        bestDist = d;
        closest = n;
      }
    }
    return closest;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;
    this.audio.unlock();

    if (code === 'KeyM') {
      this.callbacks.onMuteToggle();
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.callbacks.onPauseToggle();
      }
      return;
    }
    if (code === 'KeyR' && this.phase === 'playing' && !this.dialogLocked) {
      this.callbacks.onRestartHotkey();
      return;
    }
    if (code === 'KeyE' && (this.phase === 'playing' || this.phase === 'market')) {
      this.interactCurrentContext();
      return;
    }
    if (code === 'Space' && (this.phase === 'playing' || this.phase === 'market') && !this.dialogLocked) {
      this.triggerJump();
    }

    this.keysHeld.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private onBlur = () => {
    this.keysHeld.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprint = false;
    this.isDraggingLook = false;
    this.lookPointerId = null;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.target !== this.renderer.domElement) return;
    if (this.isDraggingLook && this.lookPointerId !== null) return;
    this.audio.unlock();
    this.isDraggingLook = true;
    this.lookPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDraggingLook || this.lookPointerId !== e.pointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    const scale = e.pointerType === 'touch' ? 0.92 : 1.0;
    this.addCameraLookDelta(dx * scale, dy * (e.pointerType === 'touch' ? 0.78 : 1.0));
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.lookPointerId !== null && e.pointerId !== this.lookPointerId) return;
    this.isDraggingLook = false;
    this.lookPointerId = null;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase === 'playing') {
      this.cameraDist = clamp(this.cameraDist + e.deltaY * 0.008, 4.2, 13);
    } else if (this.phase === 'market') {
      this.marketCamDist = clamp(this.marketCamDist + e.deltaY * 0.006, 3.8, 10.5);
    }
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.visualViewport?.width || window.innerWidth;
    const h = this.container.clientHeight || window.visualViewport?.height || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = this.computeTargetFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onOrientationChange = () => {
    this.onResize();
    // Mobile browsers sometimes update innerWidth/innerHeight asynchronously after rotating
    this.resizeTimers.forEach((id) => window.clearTimeout(id));
    this.resizeTimers = [
      window.setTimeout(this.onResize, 120),
      window.setTimeout(this.onResize, 350),
    ];
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onOrientationChange);
    window.visualViewport?.addEventListener('resize', this.onResize);
    window.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private unbindEvents(): void {
    this.resizeTimers.forEach((id) => window.clearTimeout(id));
    this.resizeTimers = [];
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('wheel', this.onWheel);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateNpcs(list: NpcRuntime[], dt: number): void {
    for (const n of list) {
      if (n.pauseTimer && n.pauseTimer > 0) {
        n.pauseTimer = Math.max(0, n.pauseTimer - dt);
        updateCharacterGait(n.char, n.walkPhase, 0, this.elapsed);
        continue;
      }
      if (n.def.speed <= 0 || n.def.waypoints.length < 2) {
        updateCharacterGait(n.char, 0, 0, this.elapsed);
        continue;
      }
      const target = n.def.waypoints[n.waypointIndex];
      const dx = target.x - n.x;
      const dz = target.z - n.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        n.waypointIndex = (n.waypointIndex + 1) % n.def.waypoints.length;
      } else {
        const move = Math.min(dist, n.def.speed * dt);
        n.x += (dx / dist) * move;
        n.z += (dz / dist) * move;
        n.y = target.y;
        const desiredYaw = Math.atan2(dx, dz);
        n.yaw += shortestAngleDelta(n.yaw, desiredYaw) * (1 - Math.exp(-8 * dt));
        n.walkPhase += move * 2.8;
        n.char.group.position.set(n.x, n.y, n.z);
        n.char.group.rotation.y = n.yaw;
        updateCharacterGait(n.char, n.walkPhase, 0.72, this.elapsed);
      }
    }
  }

  private updateCampus(dt: number): void {
    this.campusAssets.beacons.forEach((b) => {
      if (!b.group.visible) return;
      b.diamond.rotation.y += dt * 1.9;
      b.diamond.position.y = 1.9 + Math.sin(this.elapsed * 3.0) * 0.22;
      const pulse = 1 + Math.sin(this.elapsed * 3.5) * 0.08;
      b.ring.scale.set(pulse, pulse, 1);
    });

    this.updateNpcs(this.campusNpcs, dt);

    if (this.phase === 'title') {
      // Sweeping overview framing the Main Gate, Academic Block (left), and Junction + Lecture Hall road!
      // Pull back slightly on narrow portrait screens so the gate and buildings fit horizontally.
      const t = this.elapsed * 0.14;
      const portraitTitlePad = this.camera.aspect < 0.9 ? 11 : 0;
      const cx = (this.camera.aspect < 0.9 ? 4 : 8) + Math.sin(t) * (this.camera.aspect < 0.9 ? 8 : 14);
      const cz = 35 + portraitTitlePad + Math.cos(t * 0.8) * 4;
      this.camera.position.set(cx, 11.2 + (portraitTitlePad ? 2.4 : 0) + Math.sin(t * 1.2) * 1.0, cz);
      this.camera.lookAt(1, 3.2, 4);
      updateCharacterGait(this.player, 0, 0, this.elapsed);
      return;
    }

    if (this.phase === 'playing' && !this.dialogLocked) {
      let inX = this.touchMoveX;
      let inZ = this.touchMoveZ;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inZ += 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inZ -= 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inX -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inX += 1;
      const inLen = Math.hypot(inX, inZ);
      if (inLen > 1) {
        inX /= inLen;
        inZ /= inLen;
      }

      const wantsSprint =
        this.touchSprint ||
        this.keysHeld.has('ShiftLeft') ||
        this.keysHeld.has('ShiftRight');
      const moving = inLen > 0.08;
      const sprint = wantsSprint && moving && this.stamina > 6;
      if (sprint) {
        this.stamina = Math.max(0, this.stamina - 22 * dt);
      } else {
        this.stamina = Math.min(100, this.stamina + (moving ? 9 : 20) * dt);
      }

      const maxSpeed = sprint ? 9.6 : 5.8;
      const mv = computeMovementVector(inX, inZ, this.cameraYaw);

      // Smooth acceleration and deceleration
      const targetVx = mv.x * maxSpeed;
      const targetVz = mv.z * maxSpeed;
      const accel = moving ? 12.5 : 11.0;
      const blend = 1 - Math.exp(-accel * dt);
      this.playerVelX += (targetVx - this.playerVelX) * blend;
      this.playerVelZ += (targetVz - this.playerVelZ) * blend;

      const speedMag = Math.hypot(this.playerVelX, this.playerVelZ);
      if (speedMag > 0.04) {
        const nextXZ = resolveWallCollisions3D(
          {
            x: this.playerPos.x + this.playerVelX * dt,
            y: this.playerPos.y,
            z: this.playerPos.z + this.playerVelZ * dt,
          },
          0.42,
          1.72,
          this.campusAssets.colliders,
          CAMPUS_CONFIG.bounds,
        );
        const movedDist = Math.hypot(nextXZ.x - this.playerPos.x, nextXZ.z - this.playerPos.z);
        this.playerPos.x = nextXZ.x;
        this.playerPos.z = nextXZ.z;

        const targetYaw = Math.atan2(this.playerVelX, this.playerVelZ);
        this.playerYaw += shortestAngleDelta(this.playerYaw, targetYaw) * (1 - Math.exp(-13 * dt));
        this.playerWalkPhase += movedDist * (sprint ? 2.4 : 2.85);

        const stepSign = Math.sin(this.playerWalkPhase) >= 0 ? 1 : -1;
        if (stepSign !== this.lastStepSign && this.grounded) {
          this.audio.playFootstep();
        }
        this.lastStepSign = stepSign;

        updateCharacterGait(this.player, this.playerWalkPhase, clamp(speedMag / maxSpeed, 0.2, 1), this.elapsed);
      } else {
        updateCharacterGait(this.player, this.playerWalkPhase, 0, this.elapsed);
      }

      // Vertical floor / staircase support with anti-tunneling & step-down hysteresis
      const supportY = getSupportHeight(
        this.playerPos.x,
        this.playerPos.z,
        this.playerPos.y,
        this.campusAssets.surfaces,
        1.15,
      );
      const vert = resolveVerticalSupport(
        this.playerPos.y,
        this.playerVelY,
        this.grounded,
        supportY,
        dt,
      );
      this.playerPos.y = vert.y;
      this.playerVelY = vert.velY;
      this.grounded = vert.grounded;
      if (vert.landed) {
        this.audio.playFootstep();
      }

      this.player.group.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      this.player.group.rotation.y = this.playerYaw;
      this.player.contactShadow.position.y = 0.015;
      this.player.contactShadow.scale.setScalar(clamp(1 - (this.playerPos.y - supportY) * 0.22, 0.45, 1));

      // Check auto-complete 'reach' missions (e.g., walking through the Main Gate!)
      const active = MISSION_TASKS.find((m) => m.id === this.activeMissionId);
      if (
        active &&
        active.triggerType === 'reach' &&
        !this.reachTriggeredIds.has(active.id) &&
        Math.abs(this.playerPos.y - active.location.y) < 2.2 &&
        isWithinRadius(
          this.playerPos.x,
          this.playerPos.z,
          active.location.x,
          active.location.z,
          active.interactionRadius,
        )
      ) {
        this.reachTriggeredIds.add(active.id);
        this.audio.playMissionComplete();
        this.callbacks.onTriggerReachMission(active);
      }

      // Play Lecture Hall audio clip whenever the student enters the Lecture Hall area
      const inLectureHallArea = isPointInRectXZ(
        this.playerPos.x,
        this.playerPos.z,
        LECTURE_HALL_AUDIO_ZONE,
      );
      if (inLectureHallArea && !this.wasInLectureHallArea) {
        this.audio.playLectureHallClip(LECTURE_HALL_AUDIO_ZONE.src);
      }
      this.wasInLectureHallArea = inLectureHallArea;
    }

    // Smooth GTA-style third-person chase camera with interior room pull-in + portrait adaptation + WALL CLIPPING!
    const zone = detectFloorZone(this.playerPos, BUILDING_FLOOR_ZONES);
    const isPortrait = this.camera.aspect < 0.9;
    const portraitPad = isPortrait ? 1.4 : 0;
    const baseDist = this.cameraDist + portraitPad;
    const effectiveDist = zone ? Math.min(baseDist, 4.1) : baseDist;
    const effectivePitch = zone ? Math.min(this.cameraPitch, 0.16) : this.cameraPitch;
    // On portrait phones, aim slightly lower than the head so the student sits comfortably above bottom touch controls
    const anchor = {
      x: this.playerPos.x,
      y: this.playerPos.y + (isPortrait && !zone ? 1.25 : 1.52),
      z: this.playerPos.z,
    };
    const desired = {
      x: anchor.x + Math.sin(this.cameraYaw) * Math.cos(effectivePitch) * effectiveDist,
      y: Math.max(0.85, anchor.y + Math.sin(effectivePitch) * effectiveDist + (zone ? 0.25 : 0.5)),
      z: anchor.z + Math.cos(this.cameraYaw) * Math.cos(effectivePitch) * effectiveDist,
    };
    if (zone) {
      desired.y = Math.min(desired.y, zone.maxY - 0.78);
    }

    const clipped = clipCameraAgainstWalls(anchor, desired, this.campusAssets.colliders, 0.38);

    const damp = 1 - Math.exp(-10.0 * dt);
    this.smoothCamPos.x += (clipped.x - this.smoothCamPos.x) * damp;
    this.smoothCamPos.y += (clipped.y - this.smoothCamPos.y) * damp;
    this.smoothCamPos.z += (clipped.z - this.smoothCamPos.z) * damp;

    this.smoothCamLook.x += (anchor.x - this.smoothCamLook.x) * damp;
    this.smoothCamLook.y += (anchor.y - this.smoothCamLook.y) * damp;
    this.smoothCamLook.z += (anchor.z - this.smoothCamLook.z) * damp;

    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothCamLook);

    this.renderMinimap();
  }

  private updateMarket(dt: number): void {
    this.updateNpcs(this.marketNpcs, dt);

    let bowlShake = 0;
    if (this.bowlShakeTimer > 0) {
      this.bowlShakeTimer = Math.max(0, this.bowlShakeTimer - dt);
      bowlShake = Math.sin(this.elapsed * 38) * 0.085 * (this.bowlShakeTimer / 0.55);
    }

    if (this.phase === 'market' && !this.dialogLocked) {
      let inX = this.touchMoveX;
      let inZ = this.touchMoveZ;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inZ += 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inZ -= 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inX -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inX += 1;
      const inLen = Math.hypot(inX, inZ);
      if (inLen > 1) {
        inX /= inLen;
        inZ /= inLen;
      }

      const sprint =
        this.touchSprint ||
        this.keysHeld.has('ShiftLeft') ||
        this.keysHeld.has('ShiftRight');
      const maxSpeed = sprint ? 6.8 : 4.2;
      const mv = computeMovementVector(inX, inZ, this.marketCamYaw);

      const targetVx = mv.x * maxSpeed;
      const targetVz = mv.z * maxSpeed;
      const moving = inLen > 0.08;
      const blend = 1 - Math.exp(-(moving ? 11.5 : 10.5) * dt);
      this.marketPlayerVelX += (targetVx - this.marketPlayerVelX) * blend;
      this.marketPlayerVelZ += (targetVz - this.marketPlayerVelZ) * blend;

      const speedMag = Math.hypot(this.marketPlayerVelX, this.marketPlayerVelZ);
      if (speedMag > 0.04) {
        const nextXZ = resolveWallCollisions3D(
          {
            x: this.marketPlayerPos.x + this.marketPlayerVelX * dt,
            y: this.marketPlayerPos.y,
            z: this.marketPlayerPos.z + this.marketPlayerVelZ * dt,
          },
          0.42,
          1.72,
          this.marketAssets.colliders,
          this.marketAssets.bounds,
        );
        const movedDist = Math.hypot(
          nextXZ.x - this.marketPlayerPos.x,
          nextXZ.z - this.marketPlayerPos.z,
        );
        this.marketPlayerPos.x = nextXZ.x;
        this.marketPlayerPos.z = nextXZ.z;

        const targetYaw = Math.atan2(this.marketPlayerVelX, this.marketPlayerVelZ);
        this.marketPlayerYaw +=
          shortestAngleDelta(this.marketPlayerYaw, targetYaw) * (1 - Math.exp(-12 * dt));
        this.marketWalkPhase += movedDist * (sprint ? 2.5 : 2.95);

        const stepSign = Math.sin(this.marketWalkPhase) >= 0 ? 1 : -1;
        if (stepSign !== this.lastStepSign && this.marketGrounded) {
          this.audio.playFootstep();
        }
        this.lastStepSign = stepSign;

        updateCharacterGait(
          this.marketPlayer,
          this.marketWalkPhase,
          clamp(speedMag / maxSpeed, 0.2, 1),
          this.elapsed,
          true,
          bowlShake,
        );
      } else {
        updateCharacterGait(
          this.marketPlayer,
          this.marketWalkPhase,
          0,
          this.elapsed,
          true,
          bowlShake,
        );
      }

      const supportY = getSupportHeight(
        this.marketPlayerPos.x,
        this.marketPlayerPos.z,
        this.marketPlayerPos.y,
        this.marketAssets.surfaces,
        0.4,
      );
      const vert = resolveVerticalSupport(
        this.marketPlayerPos.y,
        this.marketPlayerVelY,
        this.marketGrounded,
        supportY,
        dt,
      );
      this.marketPlayerPos.y = vert.y;
      this.marketPlayerVelY = vert.velY;
      this.marketGrounded = vert.grounded;

      this.marketPlayer.group.position.set(
        this.marketPlayerPos.x,
        this.marketPlayerPos.y,
        this.marketPlayerPos.z,
      );
      this.marketPlayer.group.rotation.y = this.marketPlayerYaw;
    } else {
      updateCharacterGait(
        this.marketPlayer,
        this.marketWalkPhase,
        0,
        this.elapsed,
        true,
        bowlShake,
      );
    }

    // Track exact world position of player's held begging bowl for flying coins
    if (this.marketPlayer.bowlGroup) {
      this.marketPlayer.bowlGroup.getWorldPosition(_bowlTarget);
      _bowlTarget.y += 0.14;
    } else {
      _bowlTarget.set(this.marketPlayerPos.x, this.marketPlayerPos.y + 1.15, this.marketPlayerPos.z);
    }

    for (const fc of this.flyingCoinStates) {
      if (!fc.active) continue;
      fc.t += dt * 1.95;
      if (fc.t >= 1) {
        fc.active = false;
        fc.mesh.visible = false;
      } else {
        const u = fc.t;
        fc.mesh.position.x = fc.startX + (_bowlTarget.x - fc.startX) * u;
        fc.mesh.position.z = fc.startZ + (_bowlTarget.z - fc.startZ) * u;
        fc.mesh.position.y =
          fc.startY + (_bowlTarget.y - fc.startY) * u + Math.sin(u * Math.PI) * 0.85;
        fc.mesh.rotation.x += dt * 14;
        fc.mesh.rotation.y += dt * 11;
      }
    }

    // Smooth third-person chase camera in the market (slightly slower orbit on summary gameover screen)
    const camYaw = this.phase === 'gameover' ? this.marketCamYaw + Math.sin(this.elapsed * 0.3) * 0.2 : this.marketCamYaw;
    const isMarketPortrait = this.camera.aspect < 0.9;
    const dist = this.marketCamDist + (isMarketPortrait ? 1.2 : 0);
    const anchor = {
      x: this.marketPlayerPos.x,
      y: this.marketPlayerPos.y + (isMarketPortrait ? 1.25 : 1.48),
      z: this.marketPlayerPos.z,
    };
    const desired = {
      x: anchor.x + Math.sin(camYaw) * Math.cos(this.marketCamPitch) * dist,
      y: Math.max(1.0, anchor.y + Math.sin(this.marketCamPitch) * dist + 0.35),
      z: anchor.z + Math.cos(camYaw) * Math.cos(this.marketCamPitch) * dist,
    };
    const clipped = clipCameraAgainstWalls(anchor, desired, this.marketAssets.colliders, 0.45);
    const damp = 1 - Math.exp(-8.5 * dt);
    this.smoothCamPos.x += (clipped.x - this.smoothCamPos.x) * damp;
    this.smoothCamPos.y += (clipped.y - this.smoothCamPos.y) * damp;
    this.smoothCamPos.z += (clipped.z - this.smoothCamPos.z) * damp;
    this.smoothCamLook.x += (anchor.x - this.smoothCamLook.x) * damp;
    this.smoothCamLook.y += (anchor.y - this.smoothCamLook.y) * damp;
    this.smoothCamLook.z += (anchor.z - this.smoothCamLook.z) * damp;
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothCamLook);
  }

  private renderMinimap(): void {
    const c = this.minimapCanvas;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const size = c.width;
    const half = size / 2;
    const mapRange = 42;
    const scale = (half - 10) / mapRange;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 3, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#0f2744';
    ctx.fillRect(0, 0, size, size);

    // Draw exact campus road network (Main road + Right-turning road to Lecture Hall)
    ctx.fillStyle = 'rgba(219, 234, 254, 0.28)';
    for (const r of CAMPUS_ROADS) {
      const rw = r.orientation === 'ns' ? r.width : r.length;
      const rd = r.orientation === 'ns' ? r.length : r.width;
      const p1 = worldToMinimap(
        r.center.x - rw / 2,
        r.center.z - rd / 2,
        this.playerPos.x,
        this.playerPos.z,
        mapRange,
        size,
      );
      ctx.fillRect(p1.x, p1.y, rw * scale, rd * scale);
    }

    // Buildings (Academic Block & Lecture Hall)
    ctx.fillStyle = '#3b82f6';
    for (const b of MINIMAP_BUILDINGS) {
      const p1 = worldToMinimap(
        b.minX,
        b.minZ,
        this.playerPos.x,
        this.playerPos.z,
        mapRange,
        size,
      );
      ctx.fillRect(p1.x, p1.y, (b.maxX - b.minX) * scale, (b.maxZ - b.minZ) * scale);
    }

    // Active Mission Blip
    const active = MISSION_TASKS.find((m) => m.id === this.activeMissionId);
    if (active) {
      const mPos = worldToMinimap(
        active.location.x,
        active.location.z,
        this.playerPos.x,
        this.playerPos.z,
        mapRange,
        size,
      );
      ctx.fillStyle = `#${active.markerColor.toString(16).padStart(6, '0')}`;
      ctx.beginPath();
      ctx.arc(mPos.x, mPos.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f2744';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Player heading arrow
    ctx.translate(half, half);
    ctx.rotate(-this.playerYaw + Math.PI);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    ctx.strokeStyle = 'rgba(219, 234, 254, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, half - 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  private emitHud(force = false): void {
    const active = MISSION_TASKS.find((m) => m.id === this.activeMissionId) ?? null;
    const dist = active
      ? Math.round(distance2D(this.playerPos.x, this.playerPos.z, active.location.x, active.location.z))
      : 0;
    const nearbyMission =
      active &&
      active.triggerType === 'interact' &&
      Math.abs(this.playerPos.y - active.location.y) < 2.2 &&
      isWithinRadius(
        this.playerPos.x,
        this.playerPos.z,
        active.location.x,
        active.location.z,
        active.interactionRadius,
      )
        ? active
        : null;
    const npc = this.phase === 'playing' && !nearbyMission ? this.findNearbyNpc() : null;
    const nearbyNpcLine = npc && npc.def.line ? { speaker: npc.def.name, line: npc.def.line } : null;
    const marketNpc = this.phase === 'market' ? this.findNearbyMarketNpc() : null;
    const nearbyMarketNpc: MarketNpcPrompt | null = marketNpc
      ? {
          id: marketNpc.def.id,
          name: marketNpc.def.name,
          role: marketNpc.def.role,
          donorLines: marketNpc.def.donorLines,
          emptyLines: marketNpc.def.emptyLines,
        }
      : null;
    const floorZone = this.phase === 'playing' ? detectFloorZone(this.playerPos, BUILDING_FLOOR_ZONES) : null;
    const currentFloorLabel = floorZone ? `${floorZone.buildingName} · ${floorZone.floorLabel}` : null;
    const staminaInt = Math.round(this.stamina / 2) * 2;
    const px = this.phase === 'market' ? this.marketPlayerPos.x : this.playerPos.x;
    const py = this.phase === 'market' ? this.marketPlayerPos.y : this.playerPos.y;
    const pz = this.phase === 'market' ? this.marketPlayerPos.z : this.playerPos.z;
    const isGrounded = this.phase === 'market' ? this.marketGrounded : this.grounded;

    const key = `${this.phase}|${active?.id}|${dist}|${nearbyMission?.id}|${nearbyNpcLine?.speaker}|${nearbyMarketNpc?.id}|${currentFloorLabel}|${staminaInt}|${isGrounded}|${this.completedIds.length}|${this.audio.isMuted()}`;
    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.callbacks.onHudChange({
      phase: this.phase,
      activeMission: active,
      distanceToMission: dist,
      nearbyMission,
      nearbyNpcLine,
      nearbyMarketNpc,
      currentFloorLabel,
      playerX: Math.round(px),
      playerY: Number(py.toFixed(1)),
      playerZ: Math.round(pz),
      stamina: Math.round(this.stamina),
      grounded: isGrounded,
      completedIds: this.completedIds,
      muted: this.audio.isMuted(),
    });
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.phase !== 'paused') {
      this.elapsed += dt;
      if (this.phase === 'market' || this.phase === 'gameover') {
        this.updateMarket(dt);
        this.renderer.render(this.marketScene, this.camera);
      } else {
        this.updateCampus(dt);
        this.renderer.render(this.campusScene, this.camera);
      }
    } else if (this.activeMissionId === null) {
      this.renderer.render(this.marketScene, this.camera);
    } else {
      this.renderer.render(this.campusScene, this.camera);
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    this.audio.stopLectureHallClip();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    this.campusAssets.disposables.forEach((d) => d.dispose());
    this.marketAssets.disposables.forEach((d) => d.dispose());
    this.shadowTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
