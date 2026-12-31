// Game rules and phase transitions. Pure state updates plus sound cues.

import {
  BURROW_COLS, BURROW_PAUSE, CROSSING_TIME, DEATH_DURATION, EXTRA_LIFE_EVERY, GAME_OVER_DURATION,
  GOAL_ROW, LEVEL_CLEAR_DURATION, MAX_LIVES, SCORE, SPEEDS, START_LIVES, TIMER_WARN,
} from "./config";
import { checkGoal, hitByVehicle, isOffscreen, platformUnder } from "./collision";
import { keyToDir, type KeyPress } from "./input";
import { buildLanes, isRiverRow, updateLanes } from "./lanes";
import { createPlayer, requestHop, ride, updatePlayer } from "./player";
import { insertScore, qualifies, saveHighScores } from "./scores";
import { saveSpeed, speedMul } from "./settings";
import type { Audio, DeathCause, GameState, HighScore } from "./types";

export function createGameState(highScores: HighScore[], speedIndex: number): GameState {
  return {
    phase: "title",
    paused: false,
    level: 1,
    score: 0,
    lives: START_LIVES,
    nextExtraLife: EXTRA_LIFE_EVERY,
    timeLeft: CROSSING_TIME,
    lanes: buildLanes(1),
    player: createPlayer(),
    burrows: BURROW_COLS.map(() => false),
    death: null,
    phaseTimer: 0,
    clock: 0,
    initials: "",
    highScores,
    lastEntryIndex: -1,
    speedIndex,
  };
}

function startGame(state: GameState, audio: Audio): void {
  Object.assign(state, createGameState(state.highScores, state.speedIndex), { phase: "playing", clock: state.clock });
  audio.play("select");
  audio.startMusic();
}

function resetCrossing(state: GameState): void {
  state.player = createPlayer();
  state.timeLeft = CROSSING_TIME;
}

function addScore(state: GameState, points: number, audio: Audio): void {
  state.score += points;
  while (state.score >= state.nextExtraLife) {
    state.nextExtraLife += EXTRA_LIFE_EVERY;
    if (state.lives < MAX_LIVES) {
      state.lives++;
      audio.play("extraLife");
    }
  }
}

function killPlayer(state: GameState, cause: DeathCause, audio: Audio): void {
  state.death = { cause, x: state.player.x, row: state.player.row };
  state.phase = "dying";
  state.phaseTimer = DEATH_DURATION;
  audio.play(cause === "sink" ? "sink" : "crash");
}

function reachBurrow(state: GameState, index: number, audio: Audio): void {
  state.burrows[index] = true;
  addScore(state, SCORE.burrow + Math.floor(state.timeLeft) * SCORE.timeBonusPerSecond, audio);
  if (state.burrows.every(Boolean)) {
    addScore(state, SCORE.levelClear, audio);
    state.phase = "levelClear";
    state.phaseTimer = LEVEL_CLEAR_DURATION;
    audio.play("levelClear");
  } else {
    state.phase = "burrowed";
    state.phaseTimer = BURROW_PAUSE;
    audio.play("burrow");
  }
}

function nextLevel(state: GameState): void {
  state.level++;
  state.lanes = buildLanes(state.level);
  state.burrows = BURROW_COLS.map(() => false);
  resetCrossing(state);
  state.phase = "playing";
}

function endGame(state: GameState, audio: Audio): void {
  audio.stopMusic();
  audio.play("gameOver");
  state.phase = "gameOver";
  state.phaseTimer = GAME_OVER_DURATION;
}

function afterGameOver(state: GameState): void {
  if (qualifies(state.highScores, state.score)) {
    state.phase = "enterInitials";
    state.initials = "";
  } else {
    state.phase = "title";
    state.lastEntryIndex = -1;
  }
}

function saveInitials(state: GameState, audio: Audio): void {
  const entry: HighScore = { initials: state.initials.padEnd(3, "-"), score: state.score, level: state.level };
  const [table, index] = insertScore(state.highScores, entry);
  state.highScores = table;
  state.lastEntryIndex = index;
  saveHighScores(table);
  audio.play("select");
  state.phase = "title";
}

/** Steps the speed setting left (-1) or right (+1) and remembers it. */
function changeSpeed(state: GameState, step: number, audio: Audio): void {
  const next = Math.max(0, Math.min(SPEEDS.length - 1, state.speedIndex + step));
  if (next === state.speedIndex) return;
  state.speedIndex = next;
  saveSpeed(next);
  audio.play("select");
}

const speedStep = (key: string): number =>
  key === "arrowleft" || key === "a" ? -1 : key === "arrowright" || key === "d" ? 1 : 0;

// ---------- Input ----------

export function handleKey(state: GameState, press: KeyPress, audio: Audio): void {
  const { key } = press;
  const inGame = state.phase === "playing" || state.phase === "dying" || state.phase === "burrowed" || state.phase === "levelClear";

  switch (state.phase) {
    case "title":
      if (key === "enter" || key === " ") startGame(state, audio);
      else if (key === "m") audio.toggleMute();
      else if (speedStep(key)) changeSpeed(state, speedStep(key), audio);
      return;
    case "gameOver":
      if ((key === "enter" || key === " ") && state.phaseTimer < GAME_OVER_DURATION - 1) afterGameOver(state);
      return;
    case "enterInitials":
      if (key === "backspace") state.initials = state.initials.slice(0, -1);
      else if (key === "enter" && state.initials.length > 0) saveInitials(state, audio);
      else if (/^[a-z0-9]$/.test(key) && state.initials.length < 3) {
        state.initials += key.toUpperCase();
        audio.play("hop");
      }
      return;
    default:
      break;
  }

  if (!inGame) return;
  if (key === "p" || key === "escape") {
    state.paused = !state.paused;
    audio.setPaused(state.paused);
    return;
  }
  if (key === "m") {
    audio.toggleMute();
    return;
  }
  if (state.paused) {
    // While paused, Left/Right changes the speed (sounds play once resumed).
    if (speedStep(key)) changeSpeed(state, speedStep(key), audio);
    return;
  }
  if (state.phase !== "playing" || press.repeat) return;
  const dir = keyToDir(key);
  if (dir && requestHop(state.player, dir)) onHop(state, audio);
}

function onHop(state: GameState, audio: Audio): void {
  audio.play("hop");
  const p = state.player;
  if (p.row < p.bestRow) {
    p.bestRow = p.row;
    if (p.row !== GOAL_ROW) addScore(state, SCORE.forwardRow, audio);
  }
}

// ---------- Update ----------

function updatePlaying(state: GameState, dt: number, audio: Audio): void {
  const p = state.player;
  const worldDt = dt * speedMul(state.speedIndex); // traffic and platforms only
  const platform = isRiverRow(p.row) ? platformUnder(p, state.lanes) : null;
  updateLanes(state.lanes, worldDt);
  ride(p, platform, worldDt);
  if (updatePlayer(p, dt)) onHop(state, audio);

  const before = Math.ceil(state.timeLeft);
  state.timeLeft -= dt;
  if (Math.ceil(state.timeLeft) < before && state.timeLeft > 0 && state.timeLeft <= TIMER_WARN) audio.play("tick");

  if (p.row === GOAL_ROW) {
    const goal = checkGoal(p, state.burrows);
    if (goal.kind === "burrow") reachBurrow(state, goal.index, audio);
    else killPlayer(state, "wall", audio);
    return;
  }
  if (state.timeLeft <= 0) return killPlayer(state, "timeout", audio);
  if (hitByVehicle(p, state.lanes)) return killPlayer(state, "hit", audio);
  if (isRiverRow(p.row)) {
    if (isOffscreen(p)) return killPlayer(state, "offscreen", audio);
    // Sinking is only checked once the hop has landed.
    if (p.hopT >= 0.09 && !platformUnder(p, state.lanes)) killPlayer(state, "sink", audio);
  }
}

export function update(state: GameState, dt: number, audio: Audio): void {
  if (state.paused) return;
  state.clock += dt;

  switch (state.phase) {
    case "title":
      updateLanes(state.lanes, dt * speedMul(state.speedIndex)); // attract mode previews the speed
      return;
    case "playing":
      updatePlaying(state, dt, audio);
      return;
    case "enterInitials":
      return;
    default:
      break;
  }

  updateLanes(state.lanes, dt * speedMul(state.speedIndex));
  state.phaseTimer -= dt;
  if (state.phaseTimer > 0) return;

  if (state.phase === "dying") {
    state.lives--;
    state.death = null;
    if (state.lives <= 0) endGame(state, audio);
    else {
      resetCrossing(state);
      state.phase = "playing";
    }
  } else if (state.phase === "burrowed") {
    resetCrossing(state);
    state.phase = "playing";
  } else if (state.phase === "levelClear") {
    nextLevel(state);
  } else if (state.phase === "gameOver") {
    afterGameOver(state);
  }
}
