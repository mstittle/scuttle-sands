// Entry point: canvas setup, game loop and state restore across page reloads.

import { createAudio } from "./audio";
import { HEIGHT, WIDTH } from "./config";
import { createGameState, handleKey, update } from "./game";
import { createInput } from "./input";
import { renderPlayfield } from "./render";
import { loadHighScores } from "./scores";
import { loadSpeed } from "./settings";
import { renderGameOver, renderInitials, renderLevelClear, renderPause, renderTitle } from "./screens";
import type { GameState } from "./types";

interface Hot {
  ready(cb: (data: Record<string, unknown>) => void): void;
  snapshot(fn: () => unknown): void;
  data?: Record<string, unknown>;
}
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;

// Space taken by the page around the canvas: main padding, cabinet frame, hint line.
const CHROME_W = 44;
const CHROME_H = 76;

/** Scales the canvas as large as the window allows, keeping its aspect ratio. */
function fitCanvas(canvas: HTMLCanvasElement): void {
  const fit = Math.min((window.innerWidth - CHROME_W) / WIDTH, (window.innerHeight - CHROME_H) / HEIGHT);
  // Large screens snap to half steps (pixels stay even); small ones use the exact fit.
  const scale = Math.max(1, fit >= 3 ? Math.floor(fit * 2) / 2 : fit);
  canvas.style.width = `${WIDTH * scale}px`;
  canvas.style.height = `${HEIGHT * scale}px`;
}

function render(ctx: CanvasRenderingContext2D, state: GameState): void {
  renderPlayfield(ctx, state);
  if (state.phase === "title") renderTitle(ctx, state);
  else if (state.phase === "levelClear") renderLevelClear(ctx, state);
  else if (state.phase === "gameOver") renderGameOver(ctx, state);
  else if (state.phase === "enterInitials") renderInitials(ctx, state);
  if (state.paused) renderPause(ctx, state);
}

function restore(data: Record<string, unknown>): GameState {
  const saved = data.state as GameState | undefined;
  if (saved && typeof saved.phase === "string" && Array.isArray(saved.lanes)) {
    // Resume a game in progress paused, so a reload never costs a life.
    const inGame = saved.phase !== "title" && saved.phase !== "gameOver" && saved.phase !== "enterInitials";
    return { ...saved, speedIndex: saved.speedIndex ?? loadSpeed(), paused: inGame };
  }
  return createGameState(loadHighScores(), loadSpeed());
}

function start(data: Record<string, unknown>): void {
  const canvas = document.getElementById("game") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  ctx.imageSmoothingEnabled = false;

  const state = restore(data);
  const audio = createAudio();
  const drain = createInput(window, () => audio.unlock());
  hot?.snapshot(() => ({ state }));

  // Music resumes on the first key press after a restored, paused game.
  let musicStarted = state.phase === "title";
  fitCanvas(canvas);
  // The viewer frame can settle its size after load, so watch the page, not just window resizes.
  const resizer = new ResizeObserver(() => fitCanvas(canvas));
  resizer.observe(document.documentElement);
  window.addEventListener("resize", () => fitCanvas(canvas));

  let last = performance.now();
  const frame = (now: number): void => {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    for (const press of drain()) {
      handleKey(state, press, audio);
      if (!musicStarted && !state.paused) {
        musicStarted = true;
        audio.startMusic();
      }
    }
    update(state, dt, audio);
    render(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
