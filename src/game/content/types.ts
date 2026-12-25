/**
 * Central extensible type definitions for CAMPUS — The Engineering Years.
 * Adding a new building, floor, room template, NPC, or mission only requires
 * editing the data files inside `src/game/content/`.
 */

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'timeskip'
  | 'market'
  | 'gameover';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type Vec2 = {
  x: number;
  z: number;
};

export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

/** 3D axis-aligned solid wall/obstacle collider */
export interface BoxCollider3D {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  /** If true, camera also clips forward to avoid sitting outside/behind this wall */
  blocksCamera?: boolean;
}

/** Walkable horizontal floor or sloped staircase surface */
export interface WalkSurface {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  kind: 'floor' | 'stair';
  /** Flat floor height (when kind === 'floor') */
  y?: number;
  /** Ramp parameters (when kind === 'stair') */
  slopeAxis?: 'x' | 'z';
  startCoord?: number;
  endCoord?: number;
  startY?: number;
  endY?: number;
}

export interface FloorZone {
  id: string;
  buildingName: string;
  floorLabel: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface PlayerStats {
  attendance: number; // 0..100%
  cgpa: number; // 0..10
  stress: number; // 0..100%
  stamina: number; // 0..100%
  rupees: number; // ₹
  backlogs: number;
}

export interface MissionChoice {
  label: string;
  feedback: string;
  statDelta?: Partial<PlayerStats>;
}

export type MissionTriggerType = 'interact' | 'reach';

export interface MissionTaskDefinition {
  id: string;
  order: number;
  year: 1 | 2 | 3 | 4;
  yearTitle: string;
  title: string;
  shortLabel: string;
  locationLabel: string;
  objectiveText: string;
  location: Vec3;
  interactionRadius: number;
  triggerType: MissionTriggerType;
  markerColor: number;
  promptLabel: string;
  speaker: string;
  dialogue: string;
  miniTaskHeading: string;
  choices: MissionChoice[];
  rewardDelta: Partial<PlayerStats>;
  completionToast: string;
}

export interface RoadSegmentDefinition {
  id: string;
  center: Vec2;
  width: number;
  length: number;
  orientation: 'ns' | 'ew';
  hasCenterLine?: boolean;
}

export interface PropSpotDefinition {
  id: string;
  kind: 'bench' | 'lamp' | 'scooter' | 'chai_stall' | 'notice_board' | 'signpost' | 'barrier';
  position: Vec3;
  rotationY?: number;
  color?: number;
  label?: string;
  sublabel?: string;
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: 'student' | 'professor' | 'vendor' | 'passerby';
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  waypoints: Vec3[];
  speed: number;
  line?: string;
  /** Optional contextual quotes when begging from this NPC in the market scene */
  donorLines?: string[];
  emptyLines?: string[];
}

export interface MarketStallDefinition {
  id: string;
  name: string;
  signText: string;
  position: Vec3;
  rotationY: number;
  awningColorA: number;
  awningColorB: number;
  counterColor: number;
}

export interface EndingConfig {
  id: string;
  timeSkipTitle: string;
  timeSkipSubtitle: string;
  timeSkipTagline: string;
  closingLine1: string;
  closingLine2: string;
  signLine1: string;
  signLine2: string;
  signLine3: string;
  donorQuotes: string[];
  emptyQuotes: string[];
  baseCoinRange: [number, number];
}

export interface BuildingRect {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
