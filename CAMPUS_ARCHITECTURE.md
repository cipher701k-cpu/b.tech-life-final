# CAMPUS — The Engineering Years: Architecture & Extension Guide

## 1. Coordinate System & Scale Adjustments
- **Direction convention:** North / Forward = `-Z`, East / Right = `+X`, West / Left = `-X`, Up = `+Y`.
- **Reference scale:** `1 reference unit = 5.0 meters` (world units).
  - Keeps the exact relative campus layout requested while giving realistic, walkable room sizes, corridors, door clearances (`3.4m–3.6m` wide), and stairwells (`3.0m–3.4m` wide).
- **Floor-to-floor height:** `3.8m` (Ground `0.0m`, 1st Floor `3.8m`, 2nd Floor `7.6m`).

## 2. Campus Layout Map
| Landmark | World Position | Notes |
| --- | --- | --- |
| Player Spawn | `(0, 0, 31.5)` | Outside the main entrance, facing North (`-Z`). |
| Main Entrance Gate | `(0, 0, 24.0)` | Two solid pillars + overhead sign + wing walls. |
| **Academic Block** (Left) | `x: -20 to -5`, `z: -1 to 17` | 3 true walkable floors, entrance facing `+X` road. |
| Road Junction | `(0, 0, -11.0)` | Connects forward road + right-turning road. |
| Forward Expansion Road | `x: 0`, `z: -11 to -25` | Open route ending at Phase 2 expansion barrier. |
| Right Road to Lecture Hall | `x: 0 to 41`, `z: -11` | ~8–10 reference units leading to Lecture Hall. |
| **Lecture Hall** | `x: 41 to 57`, `z: -18 to -4` | Single walkable hall, entrance facing `-X` road. |

## 3. Walkable Academic Block Floor Plan
- **Ground Floor (`y = 0.04m`):** East entrance lobby, reception & assignment submission desk, waiting bench, open archway to west stairwell.
- **1st Floor (`y = 3.8m`):** Stair Flight 1 arrives at north landing (`z: -1 to 4.5`). Walk east through the doorway into the **Seminar Hall** (stage, projection screen, auditorium rows).
- **2nd Floor / Top Floor (`y = 7.6m`):** Stair Flight 2 arrives at south landing (`z: 13.5 to 17`). Walk east through the doorway into the **Computer Lab & Smart Classroom** (workstations, monitors, smartboard).

## 4. Module Responsibilities
- `src/game/content/types.ts` — Shared TypeScript interfaces.
- `src/game/content/campus.ts` — Coordinates for roads, gates, buildings, props, trees, floor zones.
- `src/game/content/missions.ts` — Data-driven 4-year story missions (Years 1–4).
- `src/game/content/npcs.ts` — Campus NPCs and market passersby with 3D waypoints.
- `src/game/content/market.ts` — "FOUR YEARS LATER..." marketplace stalls and ending copy.
- `src/game/physics.ts` — Pure 3D wall collisions, floor/stair support height, camera wall clipping, floor zone detection.
- `src/game/builders/interiors.ts` — Reusable multi-floor building builder syncing visual meshes and collision data.
- `src/game/builders/campusWorld.ts` — Assembles roads, gates, walkable buildings, props, beacons.
- `src/game/builders/marketWorld.ts` — Assembles the evening Indian street market ending scene.
- `src/game/engine.ts` — Three.js loop, player controller, camera follow/pull-in, minimap canvas.

## 5. How to Expand Later
- **Add a Mission:** Append a new object to `MISSION_TASKS` in `src/game/content/missions.ts` with the next `order` number and its `{ x, y, z }` coordinates.
- **Add a Building / Interior:** Use `BuildingBuilder` inside `src/game/builders/interiors.ts` to add slabs, walls with doorway cutouts, stair flights, and furniture, then register its rectangle in `MINIMAP_BUILDINGS` and floor labels in `BUILDING_FLOOR_ZONES`.
- **Add More NPCs:** Append a new `NpcDefinition` to `CAMPUS_NPCS` in `src/game/content/npcs.ts`.
