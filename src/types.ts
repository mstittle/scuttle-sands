// Shared types used across modules.

export type Dir = "up" | "down" | "left" | "right";

export type LaneKind = "road" | "river";

export type EntityType =
  | "buggy"
  | "bike"
  | "caravan"
  | "truck"
  | "boulder"
  | "log"
  | "tumbleweed"
  | "skimmer";

export interface LaneDef {
  row: number;
  kind: LaneKind;
  type: EntityType;
  tiles: number; // length of each entity in tiles
  minTiles: number; // river platforms shrink no further than this
  speed: number; // px/s at level 1; sign is direction (+ = right)
  count: number; // entities per loop at level 1
  maxCount: number;
}

export interface Lane {
  row: number;
  kind: LaneKind;
  type: EntityType;
  width: number; // px of each entity
  loop: number; // px length of the wraparound track
  speed: number; // px/s for the current level
  shift: number; // accumulated movement
  offsets: number[]; // start position of each entity on the track
}

export interface Entity {
  x: number;
  w: number;
}

export interface Player {
  x: number; // left edge in px (fractional while riding)
  row: number;
  facing: Dir;
  hopT: number; // seconds since last hop started
  animDx: number; // visual offset at hop start, eases to 0
  animDy: number;
  bestRow: number; // furthest row reached this crossing
  queued: Dir | null; // one buffered move
}

export type DeathCause = "hit" | "sink" | "offscreen" | "timeout" | "wall";

export interface Death {
  cause: DeathCause;
  x: number;
  row: number;
}

export type Phase =
  | "title"
  | "playing"
  | "burrowed"
  | "dying"
  | "levelClear"
  | "gameOver"
  | "enterInitials";

export interface HighScore {
  initials: string;
  score: number;
  level: number;
}

export interface GameState {
  phase: Phase;
  paused: boolean;
  level: number;
  score: number;
  lives: number;
  nextExtraLife: number;
  timeLeft: number;
  lanes: Lane[];
  player: Player;
  burrows: boolean[];
  death: Death | null;
  phaseTimer: number;
  clock: number; // total seconds, drives idle animation
  initials: string;
  highScores: HighScore[];
  lastEntryIndex: number; // highlighted row on the title table, -1 = none
  speedIndex: number; // index into SPEEDS
}

export type SfxName =
  | "hop"
  | "crash"
  | "sink"
  | "burrow"
  | "levelClear"
  | "gameOver"
  | "extraLife"
  | "tick"
  | "select";

export interface Audio {
  unlock(): void;
  play(name: SfxName): void;
  startMusic(): void;
  stopMusic(): void;
  setPaused(paused: boolean): void;
  toggleMute(): boolean;
  isMuted(): boolean;
}
