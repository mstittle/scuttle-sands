// Draws the playfield, entities, player, death effects and HUD.

import {
  BURROW_COLS, COLORS, CROSSING_TIME, DEATH_DURATION, GOAL_ROW, HEIGHT, HUD_TOP, RIVER_FIRST,
  RIVER_LAST, ROAD_FIRST, ROAD_LAST, ROWS, SAFE_ROW, START_ROW, TILE, TIMER_WARN, WIDTH,
} from "./config";
import { drawText } from "./font";
import { laneEntities } from "./lanes";
import { renderPos } from "./player";
import { topScore } from "./scores";
import { speedLabel } from "./settings";
import { drawCactus, drawLizard, drawRock, platformSprite, vehicleSprite } from "./sprites";
import type { Death, GameState, Lane } from "./types";
import { makeCanvas, rect, seededRandom } from "./utils";

const rowY = (row: number): number => HUD_TOP + row * TILE;

// ---------- Static background ----------

let background: HTMLCanvasElement | null = null;

function speckle(ctx: CanvasRenderingContext2D, y: number, h: number, color: string, n: number, rand: () => number): void {
  for (let i = 0; i < n; i++) rect(ctx, Math.floor(rand() * WIDTH), y + Math.floor(rand() * h), 1, 1, color);
}

function drawCliff(ctx: CanvasRenderingContext2D, rand: () => number): void {
  const y = rowY(GOAL_ROW);
  rect(ctx, 0, y, WIDTH, TILE, COLORS.cliff);
  for (let x = 0; x < WIDTH; x += 6) rect(ctx, x + Math.floor(rand() * 3), y + 2 + Math.floor(rand() * 10), 4, 2, COLORS.cliffLight);
  speckle(ctx, y, TILE, COLORS.cliffDark, 60, rand);
  rect(ctx, 0, y + TILE - 2, WIDTH, 2, COLORS.cliffDark);
  for (const col of BURROW_COLS) {
    const x = col * TILE;
    rect(ctx, x - 1, y + 1, TILE + 2, TILE - 1, COLORS.burrowRim);
    rect(ctx, x + 1, y + 2, TILE - 2, TILE - 2, COLORS.burrow);
    rect(ctx, x, y + 4, TILE, TILE - 4, COLORS.burrow);
    rect(ctx, x + 2, y + TILE - 3, TILE - 4, 1, "#2e1610");
  }
}

function drawGround(ctx: CanvasRenderingContext2D, rand: () => number): void {
  // Quicksand base (ripples are animated separately).
  rect(ctx, 0, rowY(RIVER_FIRST), WIDTH, (RIVER_LAST - RIVER_FIRST + 1) * TILE, COLORS.quicksand);
  // Safe strip with cacti.
  const sy = rowY(SAFE_ROW);
  rect(ctx, 0, sy, WIDTH, TILE, COLORS.safe);
  speckle(ctx, sy, TILE, COLORS.safeDark, 80, rand);
  rect(ctx, 0, sy, WIDTH, 1, COLORS.safeDark);
  for (const c of [0, 5, 9, 14]) drawCactus(ctx, c * TILE, sy);
  for (const c of [2, 7, 12]) drawRock(ctx, c * TILE + 4, sy + 9, 5);
  // Road lanes.
  for (let row = ROAD_FIRST; row <= ROAD_LAST; row++) {
    const y = rowY(row);
    rect(ctx, 0, y, WIDTH, TILE, COLORS.road);
    speckle(ctx, y, TILE, COLORS.roadDark, 50, rand);
    if (row < ROAD_LAST) for (let x = 2; x < WIDTH; x += 12) rect(ctx, x, y + TILE - 1, 6, 1, COLORS.roadLine);
  }
  // Start strip.
  const st = rowY(START_ROW);
  rect(ctx, 0, st, WIDTH, TILE, COLORS.start);
  speckle(ctx, st, TILE, COLORS.startDark, 90, rand);
  for (let i = 0; i < 9; i++) drawRock(ctx, rand() * (WIDTH - 6), st + 3 + rand() * 8, 3 + Math.floor(rand() * 3));
}

function getBackground(): HTMLCanvasElement {
  if (!background) {
    const [c, ctx] = makeCanvas(WIDTH, HEIGHT);
    const rand = seededRandom(2026);
    rect(ctx, 0, 0, WIDTH, HEIGHT, COLORS.hud);
    drawCliff(ctx, rand);
    drawGround(ctx, rand);
    background = c;
  }
  return background;
}

// ---------- Animated layers ----------

function drawQuicksand(ctx: CanvasRenderingContext2D, t: number): void {
  for (let row = RIVER_FIRST; row <= RIVER_LAST; row++) {
    const y = rowY(row);
    const drift = (row % 2 ? 1 : -1) * t * 6;
    for (let i = 0; i < 10; i++) {
      const x = (((i * 37 + row * 53 + drift) % WIDTH) + WIDTH) % WIDTH;
      const wave = Math.round(Math.sin(t * 2 + i + row) * 1.5);
      rect(ctx, x, y + 4 + ((i * 5) % 8) + wave, 5, 1, COLORS.quicksandDark);
      rect(ctx, x + 1, y + 3 + ((i * 5) % 8) + wave, 3, 1, COLORS.quicksandLight);
    }
  }
}

function drawLane(ctx: CanvasRenderingContext2D, lane: Lane, t: number): void {
  const y = rowY(lane.row);
  const right = lane.speed > 0;
  for (const e of laneEntities(lane)) {
    if (e.x >= WIDTH || e.x + e.w <= 0) continue;
    const x = Math.round(e.x);
    if (lane.kind === "river") {
      const frame = lane.type === "tumbleweed" ? Math.floor(t * 6) % 4 : 0;
      ctx.drawImage(platformSprite(lane.type, lane.width, frame), x, y);
    } else if (lane.type === "boulder") {
      // Rolling: rotate in quarter turns to keep pixels crisp.
      const quarter = Math.floor((e.x / 4) % 4);
      ctx.save();
      ctx.translate(x + 8, y + 8);
      ctx.rotate((quarter * Math.PI) / 2);
      ctx.drawImage(vehicleSprite("boulder", true), -8, -8);
      ctx.restore();
    } else {
      ctx.drawImage(vehicleSprite(lane.type, right), x, y);
    }
  }
}

function drawFilledBurrows(ctx: CanvasRenderingContext2D, burrows: boolean[]): void {
  burrows.forEach((full, i) => {
    if (full) drawLizard(ctx, BURROW_COLS[i]! * TILE, rowY(GOAL_ROW), "down", 0);
  });
}

function drawDeath(ctx: CanvasRenderingContext2D, death: Death, progress: number): void {
  const x = Math.round(death.x);
  const y = rowY(death.row);
  if (death.cause === "sink") {
    const r = 2 + progress * 7;
    ctx.globalAlpha = 1 - progress;
    drawLizard(ctx, x + 8 * progress * 0.5, y + 8 * progress * 0.5, "up", 0, 1 - progress * 0.5);
    ctx.globalAlpha = 1;
    for (let a = 0; a < 8; a++) {
      const ang = a * (Math.PI / 4) + progress * 4;
      rect(ctx, x + 8 + Math.cos(ang) * r, y + 8 + Math.sin(ang) * r, 2, 1, COLORS.quicksandDark);
    }
    return;
  }
  // Splat: a burst of pixels with a dazed star.
  const n = Math.min(3, Math.floor(progress * 6));
  const spread = 2 + n * 2;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    rect(ctx, x + 7 + Math.cos(ang) * spread, y + 7 + Math.sin(ang) * spread, 2, 2, i % 2 ? "#6cc644" : "#ff4a3d");
  }
  drawText(ctx, "*", x + 6, y + 5, "#fff59d");
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState): void {
  const p = state.player;
  const pos = renderPos(p);
  const hopping = pos.lift > 0.5;
  // Shadow when airborne.
  if (hopping) rect(ctx, pos.x + 4, rowY(0) + pos.y + 13, 8, 2, "rgba(0,0,0,0.25)");
  drawLizard(ctx, pos.x, rowY(0) + pos.y - pos.lift, p.facing, hopping ? 1 : 0);
}

// ---------- HUD ----------

const pad = (n: number, w: number): string => String(n).padStart(w, "0");

function drawHud(ctx: CanvasRenderingContext2D, state: GameState): void {
  drawText(ctx, "SCORE", 4, 2, COLORS.hudDim);
  drawText(ctx, pad(state.score, 6), 4, 9, COLORS.hudText);
  drawText(ctx, "HI", WIDTH / 2, 2, COLORS.hudDim, 1, "center");
  drawText(ctx, pad(Math.max(state.score, topScore(state.highScores)), 6), WIDTH / 2, 9, COLORS.hudAccent, 1, "center");
  drawText(ctx, "LEVEL", WIDTH - 4, 2, COLORS.hudDim, 1, "right");
  drawText(ctx, String(state.level), WIDTH - 4, 9, COLORS.hudText, 1, "right");

  const by = HUD_TOP + ROWS * TILE;
  // Lives as mini lizards.
  for (let i = 0; i < state.lives - 1; i++) drawLizard(ctx, 2 + i * 11, by + 4, "up", 0, 0.625);
  // Timer bar, emptying right to left.
  const frac = Math.max(0, state.timeLeft / CROSSING_TIME);
  const barW = 120;
  const bx = WIDTH - barW - 24;
  const warn = state.timeLeft <= TIMER_WARN;
  rect(ctx, bx - 1, by + 6, barW + 2, 6, "#3a2540");
  rect(ctx, bx + barW * (1 - frac), by + 7, Math.ceil(barW * frac), 4, warn ? COLORS.timerWarn : COLORS.timer);
  drawText(ctx, "TIME", WIDTH - 4, by + 7, warn ? COLORS.timerWarn : COLORS.hudText, 1, "right");
  // Status line.
  drawText(ctx, `SPEED ${speedLabel(state.speedIndex)}   P PAUSE   M MUTE`, WIDTH / 2, by + 20, COLORS.hudDim, 1, "center");
}

// ---------- Entry point ----------

export function renderPlayfield(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.drawImage(getBackground(), 0, 0);
  drawQuicksand(ctx, state.clock);
  for (const lane of state.lanes) if (lane.kind === "river") drawLane(ctx, lane, state.clock);
  drawFilledBurrows(ctx, state.burrows);
  const showPlayer = state.phase === "playing";
  if (showPlayer && state.player.row <= RIVER_LAST) drawPlayer(ctx, state);
  for (const lane of state.lanes) if (lane.kind === "road") drawLane(ctx, lane, state.clock);
  if (showPlayer && state.player.row > RIVER_LAST) drawPlayer(ctx, state);
  if (state.phase === "dying" && state.death) drawDeath(ctx, state.death, 1 - state.phaseTimer / DEATH_DURATION);
  drawHud(ctx, state);
}
