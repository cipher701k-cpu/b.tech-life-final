import type {
  BuildingRect,
  FloorZone,
  PropSpotDefinition,
  RoadSegmentDefinition,
  Vec3,
} from './types';

/**
 * Architectural Coordinate System:
 *   1 reference unit = 5.0 world meters (keeps exact relative layout while
 *   giving realistic walkable rooms, corridors, doorways, and stairwells).
 *   Forward (North) = -Z | Right (East) = +X | Left (West) = -X | Up = +Y
 */
export const ARCH_SCALE = 5.0;
export const FLOOR_HEIGHT = 3.8;
export const WALL_THICKNESS = 0.36;

export const CAMPUS_CONFIG = {
  title: 'CAMPUS',
  subtitle: 'THE ENGINEERING YEARS',
  /** Playable bounds (generous around the initial 10x10 reference core + right road) */
  bounds: { minX: -32, maxX: 66, minZ: -34, maxZ: 44 },
  playerSpawn: { x: 0, y: 0, z: 35.0 } satisfies Vec3,
  playerSpawnYaw: Math.PI, // Looking straight North (-Z) through the main gate
  gatePosition: { x: 0, y: 0, z: 24 } satisfies Vec3,
  gateTitle: 'MAULANA AZAD COLLEGE OF',
  gateSubtitle: 'ENGINEERING & TECHNOLOGY, PATNA',
  collegeShortName: 'MACET, Patna',
  logoSrc: '/assets/aistudio/college_logo_b7d5fba2.png',
  bannerSrc: '/assets/aistudio/college_banner_d79db075.png',
};

/**
 * Exact layout geometry for the two hero walkable buildings:
 *  - Academic Block (LEFT of main road, ~2 ref units past the gate)
 *  - Lecture Hall (end of the ~10-ref-unit right-turning road at the junction)
 */
export const ACADEMIC_BLOCK_SPEC = {
  id: 'academic_block',
  name: 'Academic Block',
  minX: -20.0,
  maxX: -5.0,
  minZ: -1.0,
  maxZ: 17.0,
  dividerX: -11.5, // West zone: stairwell atrium | East zone: Lobby / Seminar / Computer Lab
  floorHeight: FLOOR_HEIGHT,
  floors: 3,
  doorWidth: 3.4,
  doorHeight: 3.0,
  exteriorDoorCenterZ: 8.0, // East wall (+X) directly facing the main road!
  stairWidth: 3.0,
  flight1MinX: -19.0,
  flight1MaxX: -15.6,
  flight2MinX: -15.0,
  flight2MaxX: -11.8,
  stairStartZ: 13.5, // Ground / Floor 2 landing edge
  stairEndZ: 4.5, // Floor 1 landing edge
};

export const LECTURE_HALL_SPEC = {
  id: 'lecture_hall',
  name: 'Lecture Hall',
  minX: 41.0,
  maxX: 57.0,
  minZ: -18.0,
  maxZ: -4.0,
  height: 5.2,
  doorWidth: 3.6,
  doorHeight: 3.2,
  doorCenterZ: -11.0, // West wall (-X) directly facing the right-turning road!
};

/** Trigger zone covering the Lecture Hall approach portico, entrance, and full interior. */
export const LECTURE_HALL_AUDIO_ZONE = {
  src: '/assets/aistudio/class_kar_le_b605f900.mp3',
  minX: 35.0,
  maxX: 59.0,
  minZ: -20.0,
  maxZ: -2.0,
};

/** Road segments connecting Gate -> Academic Block -> Junction -> Forward & Right roads */
export const CAMPUS_ROADS: RoadSegmentDefinition[] = [
  // Main entrance & forward road (Gate z=24 -> past Academic Block -> Junction z=-11 -> Expansion z=-25)
  {
    id: 'main_road',
    center: { x: 0, z: 7.0 },
    width: 6.4,
    length: 64,
    orientation: 'ns',
    hasCenterLine: true,
  },
  // Right-turning road from Junction (x=0, z=-11) -> Lecture Hall entrance (x=41, z=-11)
  {
    id: 'lecture_hall_road',
    center: { x: 20.5, z: -11 },
    width: 6.4,
    length: 41,
    orientation: 'ew',
    hasCenterLine: true,
  },
];

/** Footprints for the corner minimap radar */
export const MINIMAP_BUILDINGS: BuildingRect[] = [
  {
    id: ACADEMIC_BLOCK_SPEC.id,
    label: 'ACAD',
    minX: ACADEMIC_BLOCK_SPEC.minX,
    maxX: ACADEMIC_BLOCK_SPEC.maxX,
    minZ: ACADEMIC_BLOCK_SPEC.minZ,
    maxZ: ACADEMIC_BLOCK_SPEC.maxZ,
  },
  {
    id: LECTURE_HALL_SPEC.id,
    label: 'HALL',
    minX: LECTURE_HALL_SPEC.minX,
    maxX: LECTURE_HALL_SPEC.maxX,
    minZ: LECTURE_HALL_SPEC.minZ,
    maxZ: LECTURE_HALL_SPEC.maxZ,
  },
];

/** Interior floor detection zones for minimal HUD context */
export const BUILDING_FLOOR_ZONES: FloorZone[] = [
  {
    id: 'acad_f0',
    buildingName: 'Academic Block',
    floorLabel: 'Ground Floor · Lobby & Submissions',
    minX: ACADEMIC_BLOCK_SPEC.minX,
    maxX: ACADEMIC_BLOCK_SPEC.maxX,
    minY: -0.5,
    maxY: 3.1,
    minZ: ACADEMIC_BLOCK_SPEC.minZ,
    maxZ: ACADEMIC_BLOCK_SPEC.maxZ,
  },
  {
    id: 'acad_f1',
    buildingName: 'Academic Block',
    floorLabel: '1st Floor · Seminar Hall',
    minX: ACADEMIC_BLOCK_SPEC.minX,
    maxX: ACADEMIC_BLOCK_SPEC.maxX,
    minY: 3.1,
    maxY: 6.9,
    minZ: ACADEMIC_BLOCK_SPEC.minZ,
    maxZ: ACADEMIC_BLOCK_SPEC.maxZ,
  },
  {
    id: 'acad_f2',
    buildingName: 'Academic Block',
    floorLabel: '2nd Floor · Computer Lab & Smart Class',
    minX: ACADEMIC_BLOCK_SPEC.minX,
    maxX: ACADEMIC_BLOCK_SPEC.maxX,
    minY: 6.9,
    maxY: 12.0,
    minZ: ACADEMIC_BLOCK_SPEC.minZ,
    maxZ: ACADEMIC_BLOCK_SPEC.maxZ,
  },
  {
    id: 'lecture_hall_f0',
    buildingName: 'Lecture Hall',
    floorLabel: 'Main Auditorium',
    minX: LECTURE_HALL_SPEC.minX,
    maxX: LECTURE_HALL_SPEC.maxX,
    minY: -0.5,
    maxY: 5.4,
    minZ: LECTURE_HALL_SPEC.minZ,
    maxZ: LECTURE_HALL_SPEC.maxZ,
  },
];

export const CAMPUS_PROPS: PropSpotDefinition[] = [
  // Campus directional sign at the road junction
  {
    id: 'junction_sign',
    kind: 'signpost',
    position: { x: 4.8, y: 0, z: -6.2 },
    rotationY: -0.45,
    label: 'LECTURE HALL →',
    sublabel: 'ACADEMIC BLOCK ←',
  },
  // Future expansion barrier at end of forward road
  {
    id: 'expansion_barrier',
    kind: 'barrier',
    position: { x: 0, y: 0, z: -24.5 },
    label: 'PHASE 2 EXPANSION',
    sublabel: 'HOSTEL & CANTEEN AHEAD',
  },

  // Chai tapri tucked neatly across from Academic Block entrance
  { id: 'chai_tapri', kind: 'chai_stall', position: { x: 7.4, y: 0, z: 12.0 }, rotationY: -Math.PI * 0.48 },

  // Notice board near Academic Block walkway
  { id: 'notice_1', kind: 'notice_board', position: { x: -4.2, y: 0, z: 14.5 }, rotationY: Math.PI * 0.5 },

  // Courtyard benches along the boulevard & right road
  { id: 'bench_1', kind: 'bench', position: { x: 4.4, y: 0, z: 16.5 }, rotationY: -Math.PI * 0.5 },
  { id: 'bench_2', kind: 'bench', position: { x: 4.4, y: 0, z: 4.0 }, rotationY: -Math.PI * 0.5 },
  { id: 'bench_3', kind: 'bench', position: { x: 18.0, y: 0, z: -6.6 }, rotationY: Math.PI },
  { id: 'bench_4', kind: 'bench', position: { x: 30.0, y: 0, z: -15.4 }, rotationY: 0 },

  // Parked commuter scooters near the gate & Lecture Hall
  { id: 'scooter_1', kind: 'scooter', position: { x: 7.8, y: 0, z: 20.0 }, rotationY: -0.4, color: 0xb83834 },
  { id: 'scooter_2', kind: 'scooter', position: { x: 9.8, y: 0, z: 20.0 }, rotationY: -0.35, color: 0x265f82 },
  { id: 'scooter_3', kind: 'scooter', position: { x: 11.8, y: 0, z: 20.0 }, rotationY: -0.42, color: 0x2a2c30 },
  { id: 'scooter_4', kind: 'scooter', position: { x: 37.5, y: 0, z: -5.2 }, rotationY: 0.25, color: 0xc28a2c },
  { id: 'scooter_5', kind: 'scooter', position: { x: 35.6, y: 0, z: -5.2 }, rotationY: 0.2, color: 0x35614e },

  // Streetlamps lining the main boulevard and right-side road
  { id: 'lamp_1', kind: 'lamp', position: { x: -5.6, y: 0, z: 27.6 } },
  { id: 'lamp_2', kind: 'lamp', position: { x: 5.6, y: 0, z: 27.6 } },
  { id: 'lamp_3', kind: 'lamp', position: { x: -3.9, y: 0, z: 18.0 } },
  { id: 'lamp_4', kind: 'lamp', position: { x: 3.9, y: 0, z: 18.0 } },
  { id: 'lamp_5', kind: 'lamp', position: { x: 3.9, y: 0, z: 0.5 } },
  { id: 'lamp_6', kind: 'lamp', position: { x: -3.9, y: 0, z: -16.0 } },
  { id: 'lamp_7', kind: 'lamp', position: { x: 12.0, y: 0, z: -6.9 } },
  { id: 'lamp_8', kind: 'lamp', position: { x: 24.0, y: 0, z: -6.9 } },
  { id: 'lamp_9', kind: 'lamp', position: { x: 36.0, y: 0, z: -6.9 } },
  { id: 'lamp_10', kind: 'lamp', position: { x: 18.0, y: 0, z: -15.1 } },
  { id: 'lamp_11', kind: 'lamp', position: { x: 30.0, y: 0, z: -15.1 } },
];

export const CAMPUS_TREES: Array<{ x: number; z: number; kind: 'palm' | 'shade'; scale: number }> = [
  // Main gate framing palms
  { x: -7.5, z: 28.0, kind: 'palm', scale: 1.04 },
  { x: 7.5, z: 28.0, kind: 'palm', scale: 0.96 },
  // Along right-side road to Lecture Hall
  { x: 12.5, z: -16.8, kind: 'palm', scale: 1.08 },
  { x: 25.5, z: -16.8, kind: 'palm', scale: 0.98 },
  { x: 37.0, z: -16.8, kind: 'palm', scale: 1.06 },
  { x: 13.5, z: -4.2, kind: 'shade', scale: 1.05 },
  { x: 27.5, z: -3.8, kind: 'shade', scale: 1.12 },
  // Natural green perimeter around Academic Block & Lecture Hall
  { x: -24.5, z: 16.0, kind: 'shade', scale: 1.2 },
  { x: -25.0, z: 2.0, kind: 'shade', scale: 1.15 },
  { x: -16.0, z: -12.0, kind: 'shade', scale: 1.25 },
  { x: -12.0, z: -24.0, kind: 'shade', scale: 1.1 },
  { x: 14.0, z: 19.0, kind: 'shade', scale: 1.2 },
  { x: 16.0, z: 6.0, kind: 'palm', scale: 1.05 },
  { x: 61.5, z: -18.0, kind: 'shade', scale: 1.22 },
  { x: 62.0, z: -4.0, kind: 'shade', scale: 1.12 },
  { x: 51.0, z: -24.0, kind: 'shade', scale: 1.18 },
  { x: 48.0, z: 2.5, kind: 'palm', scale: 1.02 },
];
