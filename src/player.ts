// The lizard: creation, hopping and riding platforms.

import { GOAL_ROW, HOP_DURATION, START_COL, START_ROW, TILE, WIDTH } from "./config";
import { isRiverRow } from "./lanes";
import type { Dir, Lane, Player } from "./types";
import { clamp } from "./utils";

const STEP: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export function createPlayer(): Player {
  return {
    x: START_COL * TILE,
    row: START_ROW,
    facing: "up",
    hopT: HOP_DURATION,
    animDx: 0,
    animDy: 0,
    bestRow: START_ROW,
    queued: null,
  };
}

export const isHopping = (p: Player): boolean => p.hopT < HOP_DURATION;

/** Starts a hop. Returns false if the move is blocked by the screen edge. */
export function hop(p: Player, dir: Dir): boolean {
  p.facing = dir;
  const [dx, dy] = STEP[dir];
  const row = clamp(p.row + dy, GOAL_ROW, START_ROW);
  let x = clamp(p.x + dx * TILE, 0, WIDTH - TILE);
  // Off the quicksand, snap to the grid so road lanes line up.
  if (!isRiverRow(row)) x = Math.round(x / TILE) * TILE;
  if (row === p.row && x === p.x) return false;
  p.animDx = p.x - x;
  p.animDy = (p.row - row) * TILE;
  p.x = x;
  p.row = row;
  p.hopT = 0;
  return true;
}

/** Queues a move; executes immediately unless mid-hop. Returns true if a hop began. */
export function requestHop(p: Player, dir: Dir): boolean {
  if (isHopping(p)) {
    p.queued = dir;
    return false;
  }
  return hop(p, dir);
}

/** Advances the hop animation and fires a buffered move. Returns true if a new hop began. */
export function updatePlayer(p: Player, dt: number): boolean {
  p.hopT += dt;
  if (!isHopping(p) && p.queued) {
    const dir = p.queued;
    p.queued = null;
    return hop(p, dir);
  }
  return false;
}

export function ride(p: Player, platform: Lane | null, dt: number): void {
  if (platform) p.x += platform.speed * dt;
}

/** Visual position, eased over the hop. */
export function renderPos(p: Player): { x: number; y: number; lift: number } {
  const t = Math.min(1, p.hopT / HOP_DURATION);
  const k = 1 - t;
  return { x: p.x + p.animDx * k, y: p.row * TILE + p.animDy * k, lift: Math.sin(t * Math.PI) * 3 };
}

export const centerX = (p: Player): number => p.x + TILE / 2;
