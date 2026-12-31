// Overlay screens: title, pause, level clear, game over, initials entry.

import { COLORS, HEIGHT, SPEEDS, WIDTH } from "./config";
import { drawText } from "./font";
import { drawLizard } from "./sprites";
import { speedLabel } from "./settings";
import type { GameState } from "./types";
import { rect } from "./utils";

const blink = (t: number, rate = 2): boolean => Math.floor(t * rate) % 2 === 0;

function dim(ctx: CanvasRenderingContext2D, alpha = 0.7): void {
  ctx.fillStyle = `rgba(27,16,36,${alpha})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function panel(ctx: CanvasRenderingContext2D, y: number, h: number): void {
  rect(ctx, 16, y, WIDTH - 32, h, COLORS.hud);
  rect(ctx, 16, y, WIDTH - 32, 1, COLORS.hudAccent);
  rect(ctx, 16, y + h - 1, WIDTH - 32, 1, COLORS.hudAccent);
}

function scoreTable(ctx: CanvasRenderingContext2D, state: GameState, y: number): void {
  drawText(ctx, "RANK  NAME   SCORE  LV", WIDTH / 2, y, COLORS.hudDim, 1, "center");
  state.highScores.forEach((h, i) => {
    const hot = i === state.lastEntryIndex;
    const color = hot ? (blink(state.clock, 3) ? COLORS.hudAccent : COLORS.hudText) : i === 0 ? COLORS.hudAccent : COLORS.hudText;
    const line = `${String(i + 1).padStart(2, " ")}.   ${h.initials.padEnd(3, " ")}  ${String(h.score).padStart(6, " ")}  ${String(h.level).padStart(2, " ")}`;
    drawText(ctx, line, WIDTH / 2, y + 10 + i * 8, color, 1, "center");
  });
}

/** "SPEED  < RELAXED >" with arrows hidden at either end of the range. */
function speedSelector(ctx: CanvasRenderingContext2D, state: GameState, y: number): void {
  const i = state.speedIndex;
  const label = speedLabel(i);
  drawText(ctx, "SPEED", WIDTH / 2 - 34, y, COLORS.hudDim, 1, "right");
  drawText(ctx, label, WIDTH / 2 + 10, y, i === SPEEDS.length - 1 ? COLORS.hudText : "#7ad15a", 1, "center");
  if (i > 0) drawText(ctx, "<", WIDTH / 2 - 24, y, COLORS.hudAccent);
  if (i < SPEEDS.length - 1) drawText(ctx, ">", WIDTH / 2 + 42, y, COLORS.hudAccent);
}

export function renderTitle(ctx: CanvasRenderingContext2D, state: GameState): void {
  dim(ctx, 0.82);
  drawText(ctx, "SCUTTLE", WIDTH / 2, 22, COLORS.hudAccent, 4, "center", "#5e2a10");
  drawText(ctx, "SANDS", WIDTH / 2, 46, "#f5d547", 4, "center", "#5e2a10");
  // A lizard scampering under the logo.
  const lx = ((state.clock * 40) % (WIDTH + 32)) - 16;
  drawLizard(ctx, lx, 70, "right", Math.floor(state.clock * 8) % 2 ? 1 : 0);
  scoreTable(ctx, state, 94);
  speedSelector(ctx, state, 186);
  if (blink(state.clock)) drawText(ctx, "PRESS ENTER OR SPACE", WIDTH / 2, 198, COLORS.hudText, 1, "center");
  drawText(ctx, "LEFT/RIGHT CHANGES SPEED", WIDTH / 2, 208, COLORS.hudDim, 1, "center");
  drawText(ctx, "FILL ALL 5 BURROWS. AVOID TRAFFIC.", WIDTH / 2, 218, COLORS.hudDim, 1, "center");
  drawText(ctx, "RIDE THE PLATFORMS. QUICKSAND SINKS!", WIDTH / 2, 226, COLORS.hudDim, 1, "center");
}

export function renderPause(ctx: CanvasRenderingContext2D, state: GameState): void {
  dim(ctx, 0.6);
  panel(ctx, 92, 64);
  drawText(ctx, "PAUSED", WIDTH / 2, 102, COLORS.hudAccent, 2, "center");
  speedSelector(ctx, state, 122);
  drawText(ctx, "LEFT/RIGHT CHANGES SPEED", WIDTH / 2, 132, COLORS.hudDim, 1, "center");
  if (blink(state.clock)) drawText(ctx, "PRESS P TO RESUME", WIDTH / 2, 144, COLORS.hudText, 1, "center");
}

export function renderLevelClear(ctx: CanvasRenderingContext2D, state: GameState): void {
  panel(ctx, 100, 44);
  drawText(ctx, `LEVEL ${state.level} CLEAR!`, WIDTH / 2, 110, "#f5d547", 2, "center");
  drawText(ctx, "+1000  FASTER NOW...", WIDTH / 2, 130, COLORS.hudText, 1, "center");
}

export function renderGameOver(ctx: CanvasRenderingContext2D, state: GameState): void {
  dim(ctx, 0.6);
  panel(ctx, 96, 52);
  drawText(ctx, "GAME OVER", WIDTH / 2, 106, COLORS.timerWarn, 3, "center", "#3a0a08");
  drawText(ctx, `SCORE ${state.score}   LEVEL ${state.level}`, WIDTH / 2, 132, COLORS.hudText, 1, "center");
}

export function renderInitials(ctx: CanvasRenderingContext2D, state: GameState): void {
  dim(ctx, 0.8);
  panel(ctx, 70, 110);
  drawText(ctx, "NEW HIGH SCORE!", WIDTH / 2, 80, "#f5d547", 2, "center");
  drawText(ctx, String(state.score), WIDTH / 2, 98, COLORS.hudAccent, 2, "center");
  drawText(ctx, "TYPE YOUR INITIALS", WIDTH / 2, 118, COLORS.hudText, 1, "center");
  for (let i = 0; i < 3; i++) {
    const x = WIDTH / 2 - 30 + i * 22;
    const ch = state.initials[i] ?? "";
    rect(ctx, x, 148, 16, 2, i === state.initials.length && blink(state.clock, 3) ? COLORS.hudAccent : COLORS.hudDim);
    if (ch) drawText(ctx, ch, x + 2, 132, COLORS.hudText, 4);
  }
  drawText(ctx, "ENTER TO SAVE   BACKSPACE TO FIX", WIDTH / 2, 164, COLORS.hudDim, 1, "center");
}
