// Hit tests: vehicles, platforms, screen edges and burrows.

import { BURROW_COLS, BURROW_TOLERANCE, TILE, WIDTH } from "./config";
import { laneAtRow, laneEntities } from "./lanes";
import { centerX } from "./player";
import type { Lane, Player } from "./types";

const PLAYER_INSET = 3; // forgiving-but-fair hitbox edge

export function hitByVehicle(p: Player, lanes: Lane[]): boolean {
  const lane = laneAtRow(lanes, p.row);
  if (!lane || lane.kind !== "road") return false;
  const left = p.x + PLAYER_INSET;
  const right = p.x + TILE - PLAYER_INSET;
  return laneEntities(lane).some((e) => right > e.x + 1 && left < e.x + e.w - 1);
}

/** The river lane carrying the player, or null if standing on quicksand. */
export function platformUnder(p: Player, lanes: Lane[]): Lane | null {
  const lane = laneAtRow(lanes, p.row);
  if (!lane || lane.kind !== "river") return null;
  const cx = centerX(p);
  return laneEntities(lane).some((e) => cx >= e.x + 2 && cx <= e.x + e.w - 2) ? lane : null;
}

export const isOffscreen = (p: Player): boolean => centerX(p) < 0 || centerX(p) > WIDTH;

export type GoalResult = { kind: "burrow"; index: number } | { kind: "filled" } | { kind: "wall" };

export function checkGoal(p: Player, burrows: boolean[]): GoalResult {
  const cx = centerX(p);
  const index = BURROW_COLS.findIndex((c) => Math.abs(c * TILE + TILE / 2 - cx) <= BURROW_TOLERANCE);
  if (index < 0) return { kind: "wall" };
  return burrows[index] ? { kind: "filled" } : { kind: "burrow", index };
}
