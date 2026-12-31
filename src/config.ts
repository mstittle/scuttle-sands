// Global constants: grid geometry, timings, scoring and palette.

export const TILE = 16;
export const COLS = 15;
export const ROWS = 13;
export const HUD_TOP = 16;
export const HUD_BOTTOM = 32;
export const WIDTH = COLS * TILE; // 240
export const HEIGHT = HUD_TOP + ROWS * TILE + HUD_BOTTOM; // 256

// Row layout, top to bottom.
export const GOAL_ROW = 0;
export const RIVER_FIRST = 1;
export const RIVER_LAST = 5;
export const SAFE_ROW = 6;
export const ROAD_FIRST = 7;
export const ROAD_LAST = 11;
export const START_ROW = 12;
export const START_COL = 7;

export const BURROW_COLS = [1, 4, 7, 10, 13] as const;
export const BURROW_TOLERANCE = 7; // px from burrow centre that still counts

export const START_LIVES = 3;
export const MAX_LIVES = 6;
export const EXTRA_LIFE_EVERY = 10_000;
export const CROSSING_TIME = 30; // seconds per crossing
export const TIMER_WARN = 5;

export const HOP_DURATION = 0.09;
export const DEATH_DURATION = 1.2;
export const LEVEL_CLEAR_DURATION = 2.5;
export const GAME_OVER_DURATION = 3;
export const BURROW_PAUSE = 0.5;

export const SCORE = {
  forwardRow: 10,
  burrow: 50,
  timeBonusPerSecond: 10,
  levelClear: 1000,
} as const;

export const MAX_HIGH_SCORES = 10;
export const STORAGE_KEY = "scuttle-sands-highscores";

export const COLORS = {
  hud: "#1b1024",
  hudText: "#f6e2b4",
  hudAccent: "#ff9e3d",
  hudDim: "#8a6f8f",
  cliff: "#7a4434",
  cliffDark: "#4e2a22",
  cliffLight: "#a3624a",
  burrow: "#1a0b08",
  burrowRim: "#c98a5c",
  quicksand: "#c47f3a",
  quicksandDark: "#a3652a",
  quicksandLight: "#dc9a52",
  safe: "#d9b77c",
  safeDark: "#b8945a",
  road: "#e3c48e",
  roadDark: "#c9a66d",
  roadLine: "#fff2cf",
  start: "#b08a5c",
  startDark: "#8a6842",
  cactus: "#4f8f3a",
  cactusDark: "#2f5f24",
  timer: "#7ad15a",
  timerWarn: "#ff4a3d",
} as const;

// Game speed options: scale how fast traffic and platforms move.
export const SPEEDS = [
  { label: "SLOW", mul: 0.5 },
  { label: "RELAXED", mul: 0.75 },
  { label: "NORMAL", mul: 1 },
] as const;
export const DEFAULT_SPEED = SPEEDS.length - 1;
export const SPEED_STORAGE_KEY = "scuttle-sands-speed";
