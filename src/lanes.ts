// Lane definitions, per-level difficulty and entity movement.

import { RIVER_FIRST, TILE, WIDTH } from "./config";
import type { Entity, Lane, LaneDef } from "./types";
import { mod, seededRandom } from "./utils";

// Top (river) to bottom (road). Directions alternate lane by lane.
export const LANE_DEFS: readonly LaneDef[] = [
  { row: 1, kind: "river", type: "log", tiles: 4, minTiles: 3, speed: -38, count: 3, maxCount: 3 },
  { row: 2, kind: "river", type: "tumbleweed", tiles: 3, minTiles: 2, speed: 48, count: 3, maxCount: 3 },
  { row: 3, kind: "river", type: "skimmer", tiles: 6, minTiles: 4, speed: -62, count: 2, maxCount: 2 },
  { row: 4, kind: "river", type: "log", tiles: 3, minTiles: 2, speed: 32, count: 3, maxCount: 3 },
  { row: 5, kind: "river", type: "tumbleweed", tiles: 3, minTiles: 2, speed: -44, count: 3, maxCount: 3 },
  { row: 7, kind: "road", type: "boulder", tiles: 1, minTiles: 1, speed: -92, count: 2, maxCount: 3 },
  { row: 8, kind: "road", type: "truck", tiles: 2, minTiles: 2, speed: 44, count: 2, maxCount: 4 },
  { row: 9, kind: "road", type: "caravan", tiles: 3, minTiles: 3, speed: -26, count: 2, maxCount: 3 },
  { row: 10, kind: "road", type: "bike", tiles: 1, minTiles: 1, speed: 58, count: 3, maxCount: 5 },
  { row: 11, kind: "road", type: "buggy", tiles: 1, minTiles: 1, speed: -40, count: 3, maxCount: 5 },
];

const ROAD_MIN_GAP = 2.5 * TILE; // always leaves room to slip through
const RIVER_MIN_GAP = 1.5 * TILE;

export interface Difficulty {
  speedMul: number;
  extraCount: number;
  shrink: number;
}

/** Endless ramp: faster and denser each level, capped so it stays playable. */
export function difficulty(level: number): Difficulty {
  const n = level - 1;
  return {
    speedMul: Math.min(1 + 0.12 * n, 2.3),
    extraCount: Math.min(Math.floor(n / 2), 2),
    shrink: Math.min(Math.floor(n / 3), 2),
  };
}

export function buildLane(def: LaneDef, level: number, rand: () => number): Lane {
  const d = difficulty(level);
  const tiles = def.kind === "river" ? Math.max(def.minTiles, def.tiles - d.shrink) : def.tiles;
  const count = def.kind === "road" ? Math.min(def.maxCount, def.count + d.extraCount) : def.count;
  const width = tiles * TILE;
  const gap = def.kind === "road" ? ROAD_MIN_GAP : RIVER_MIN_GAP;
  // The track must be long enough for an entity to leave the screen fully before wrapping.
  const loop = Math.max(WIDTH + width, count * (width + gap));
  const spacing = loop / count;
  const jitter = Math.max(0, spacing - width - gap);
  const offsets = Array.from({ length: count }, (_, i) => i * spacing + rand() * jitter * 0.5);
  return {
    row: def.row,
    kind: def.kind,
    type: def.type,
    width,
    loop,
    speed: def.speed * d.speedMul,
    shift: rand() * loop,
    offsets,
  };
}

export function buildLanes(level: number): Lane[] {
  const rand = seededRandom(level * 7919);
  return LANE_DEFS.map((def) => buildLane(def, level, rand));
}

export function updateLanes(lanes: Lane[], dt: number): void {
  for (const lane of lanes) lane.shift = mod(lane.shift + lane.speed * dt, lane.loop);
}

/** Current on-track positions; x ranges over [-width, loop - width). */
export function laneEntities(lane: Lane): Entity[] {
  return lane.offsets.map((o) => ({ x: mod(o + lane.shift, lane.loop) - lane.width, w: lane.width }));
}

export function laneAtRow(lanes: Lane[], row: number): Lane | undefined {
  return lanes.find((l) => l.row === row);
}

export const isRiverRow = (row: number): boolean => row >= RIVER_FIRST && row <= 5;
