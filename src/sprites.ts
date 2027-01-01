// Pixel-art sprites, drawn in code once and cached as offscreen canvases.

import { TILE } from "./config";
import type { Dir, EntityType } from "./types";
import { makeCanvas, rect, seededRandom } from "./utils";

type Sprite = HTMLCanvasElement;
const cache = new Map<string, Sprite>();

function cached(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Sprite {
  let s = cache.get(key);
  if (!s) {
    const [c, ctx] = makeCanvas(w, h);
    draw(ctx);
    cache.set(key, c);
    s = c;
  }
  return s;
}

/** Draws a string-art bitmap; '.' is transparent. */
function bitmap(ctx: CanvasRenderingContext2D, rows: string[], palette: Record<string, string>): void {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]!];
      if (color) rect(ctx, x, y, 1, 1, color);
    }
  });
}

// ---------- Cat ----------

// k is a pale rim, so a black cat shows up on the dark screens too.
const CAT_PALETTE = { k: "#e6ebff", b: "#25263c", s: "#4b4f72", w: "#fffaf0", g: "#a6d93a", e: "#120a06", p: "#ff8fa0" };

// Seen from the side facing right, from behind, and from the front. The second of each is mid-hop.
const CAT = {
  side0: [
    "................",
    ".........k...k..",
    ".kk.....kbk.kbk.",
    "kwwk....kbbkbbk.",
    "kwwk...kbbbbbbbk",
    "kbbk...kbbbgbbgk",
    ".kbbk..kbbbgbwgk",
    "..kbk..kbbbbwwpk",
    "..kbbkkkbbbwwwwk",
    "...kbbbbbbbwwwk.",
    "...kbbbbbbbwwk..",
    "...kbbbbbbbbbk..",
    "...kbbkkkkkbbk..",
    "...kbbk...kbbk..",
    "...kwwk...kwwk..",
    "....kk.....kk...",
  ],
  side1: [
    "................",
    ".........k...k..",
    ".kk.....kbk.kbk.",
    "kwwk....kbbkbbk.",
    "kwwk...kbbbbbbbk",
    "kbbk...kbbbgbbgk",
    ".kbbk..kbbbgbwgk",
    "..kbk..kbbbbwwpk",
    "..kbbkkkbbbwwwwk",
    "...kbbbbbbbwwwk.",
    "...kbbbbbbbwwk..",
    "...kbbbbbbbbbk..",
    "..kbbbkkkkkbbbk.",
    ".kbbkk.....kkbbk",
    "kwwk.........kwk",
    ".kk...........k.",
  ],
  back0: [
    "...k........k...",
    "..kbk......kbk..",
    "..kbbkkkkkkbbk..",
    "..kbbbbbbbbbbk..",
    "..kbssbbbbbbbk..",
    "..kbbbbbbbbbbk..",
    "...kbbbbbbbbk...",
    "....kbbbbbbk....",
    "...kbbbwwbbbk...",
    "..kbbbbwwbbbbk..",
    "..kbbbbssbbbbk..",
    "..kbbbbssbbbbk..",
    "..kbbbbssbbbbk..",
    "..kwwbkbbkbwwk..",
    "..kwwk.kk.kwwk..",
    "...kk......kk...",
  ],
  back1: [
    "...k........k...",
    "..kbk......kbk..",
    "..kbbkkkkkkbbk..",
    "..kbbbbbbbbbbk..",
    "..kbssbbbbbbbk..",
    "..kbbbbbbbbbbk..",
    "...kbbbbbbbbk...",
    ".kk.kbbbbbbk.kk.",
    "kwwkbbbwwbbbkwwk",
    ".kbbbbbwwbbbbbk.",
    "..kkbbbssbbbkk..",
    "...kbbbssbbbk...",
    "..kbbbbssbbbbk..",
    ".kwwbbkbbkbbwwk.",
    ".kwwkk.kk.kkwwk.",
    "..kk........kk..",
  ],
  front0: [
    "...k........k...",
    "..kbk......kbk..",
    "..kpbkkkkkkbpk..",
    "..kbbbbwwbbbbk..",
    "..kbggbwwbggbk..",
    "..kbgebwwbegbk..",
    "..kbbwwppwwbbk..",
    "...kbwwwwwwbk...",
    "....kbwwwwbk....",
    "...kbbwwwwbbk...",
    "..kbbbwwwwbbbk..",
    "..kbbbbwwbbbbk..",
    "..kbbbbwwbbbbk..",
    "..kbwwbkkbwwbk..",
    "..kwwwk..kwwwk..",
    "...kkk....kkk...",
  ],
  front1: [
    "...k........k...",
    "..kbk......kbk..",
    "..kpbkkkkkkbpk..",
    "..kbbbbwwbbbbk..",
    "..kbggbwwbggbk..",
    "..kbgebwwbegbk..",
    "..kbbwwppwwbbk..",
    "...kbwwwwwwbk...",
    ".kk.kbwwwwbk.kk.",
    "kwwkbbwwwwbbkwwk",
    ".kbbbbwwwwbbbbk.",
    "..kkbbbwwbbbkk..",
    "..kbbbbwwbbbbk..",
    ".kwwbbkkkkbbwwk.",
    ".kwwkk....kkwwk.",
    "..kk........kk..",
  ],
};

const VIEW = { up: "back", down: "front", left: "side", right: "side" } as const;

function catSprite(facing: Dir, frame: 0 | 1): Sprite {
  return cached(`cat-${facing}-${frame}`, TILE, TILE, (ctx) => {
    if (facing === "left") {
      ctx.translate(TILE, 0);
      ctx.scale(-1, 1);
    }
    bitmap(ctx, CAT[`${VIEW[facing]}${frame}`], CAT_PALETTE);
  });
}

export function drawCat(
  ctx: CanvasRenderingContext2D, x: number, y: number, facing: Dir, frame: 0 | 1, scale = 1,
): void {
  const size = TILE * scale;
  ctx.drawImage(catSprite(facing, frame), Math.round(x + size / 2) - size / 2, Math.round(y + size / 2) - size / 2, size, size);
}

// ---------- Vehicles (drawn facing right, flipped for left lanes) ----------

function drawBuggy(ctx: CanvasRenderingContext2D): void {
  for (const [x, y] of [[2, 1], [10, 1], [2, 12], [10, 12]] as const) {
    rect(ctx, x, y, 4, 3, "#1a1412");
    rect(ctx, x + 1, y + 1, 2, 1, "#4a3f3a");
  }
  rect(ctx, 1, 4, 14, 8, "#e8762b");
  rect(ctx, 1, 11, 14, 1, "#a34a14");
  rect(ctx, 1, 4, 14, 1, "#ffa25e");
  rect(ctx, 5, 5, 5, 6, "#3a2a20");
  rect(ctx, 5, 5, 1, 6, "#d8d8d8");
  rect(ctx, 9, 5, 1, 6, "#d8d8d8");
  rect(ctx, 6, 7, 3, 2, "#f1c27d"); // driver
  rect(ctx, 14, 5, 1, 2, "#fff59d");
  rect(ctx, 14, 9, 1, 2, "#fff59d");
  rect(ctx, 0, 7, 1, 2, "#5a5a5a");
}

function drawBike(ctx: CanvasRenderingContext2D): void {
  rect(ctx, 0, 7, 3, 2, "#1a1412");
  rect(ctx, 13, 7, 3, 2, "#1a1412");
  rect(ctx, 2, 6, 11, 4, "#2e7dd7");
  rect(ctx, 2, 6, 11, 1, "#6fb0ff");
  rect(ctx, 11, 3, 1, 10, "#8a8a8a");
  rect(ctx, 5, 5, 5, 6, "#f5f5f5"); // helmet
  rect(ctx, 9, 6, 1, 4, "#222831");
  rect(ctx, 6, 5, 3, 1, "#e04040");
}

function drawTruck(ctx: CanvasRenderingContext2D): void {
  for (const x of [3, 15, 26]) {
    rect(ctx, x, 0, 4, 1, "#1a1412");
    rect(ctx, x, 15, 4, 1, "#1a1412");
  }
  rect(ctx, 1, 1, 22, 14, "#d7ccc8");
  for (let x = 4; x < 22; x += 4) rect(ctx, x, 1, 1, 14, "#a1887f");
  rect(ctx, 1, 1, 22, 1, "#efe7e4");
  rect(ctx, 23, 6, 1, 4, "#555");
  rect(ctx, 24, 2, 7, 12, "#c62828");
  rect(ctx, 24, 2, 7, 1, "#ef5350");
  rect(ctx, 28, 3, 2, 10, "#9ad0ec");
  rect(ctx, 31, 3, 1, 2, "#fff59d");
  rect(ctx, 31, 11, 1, 2, "#fff59d");
}

function drawCaravan(ctx: CanvasRenderingContext2D): void {
  for (let i = 0; i < 3; i++) {
    const o = i * 16;
    if (i > 0) rect(ctx, o - 2, 7, 4, 1, "#6d4c2f"); // rope
    rect(ctx, o + 2, 5, 10, 6, "#c19a5b");
    rect(ctx, o + 2, 10, 10, 1, "#8f6a37");
    rect(ctx, o + 5, 4, 4, 8, "#a67c3d"); // hump
    rect(ctx, o + 5, 5, 4, 6, i === 0 ? "#2a7f9e" : "#b23a48"); // blanket
    rect(ctx, o + 6, 6, 2, 4, "#f2c94c");
    rect(ctx, o + 12, 6, 2, 4, "#c19a5b"); // neck
    rect(ctx, o + 13, 6, 3, 3, "#b08850"); // head
    rect(ctx, o + 15, 7, 1, 1, "#1a1412");
    rect(ctx, o + 1, 7, 1, 2, "#8f6a37"); // tail
  }
}

function drawBoulder(ctx: CanvasRenderingContext2D): void {
  const r = 7;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d > r * r) continue;
      const shade = x + y < -4 ? "#b5a196" : x + y > 4 ? "#5e4e46" : "#8a776c";
      rect(ctx, 8 + x, 8 + y, 1, 1, d > (r - 1) * (r - 1) ? "#3d322d" : shade);
    }
  }
  rect(ctx, 6, 5, 3, 1, "#3d322d");
  rect(ctx, 8, 6, 1, 3, "#3d322d");
  rect(ctx, 10, 10, 2, 1, "#3d322d");
}

const VEHICLE_W: Partial<Record<EntityType, number>> = { truck: 32, caravan: 48 };
const VEHICLE_DRAW: Partial<Record<EntityType, (ctx: CanvasRenderingContext2D) => void>> = {
  buggy: drawBuggy, bike: drawBike, truck: drawTruck, caravan: drawCaravan, boulder: drawBoulder,
};

export function vehicleSprite(type: EntityType, facingRight: boolean): Sprite {
  const w = VEHICLE_W[type] ?? TILE;
  return cached(`v-${type}-${facingRight}`, w, TILE, (ctx) => {
    if (!facingRight) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    VEHICLE_DRAW[type]?.(ctx);
  });
}

// ---------- River platforms ----------

function drawLog(ctx: CanvasRenderingContext2D, w: number): void {
  const rand = seededRandom(w);
  rect(ctx, 0, 3, w, 10, "#8d5a2b");
  rect(ctx, 0, 4, w, 2, "#b07a45");
  rect(ctx, 0, 11, w, 2, "#5d3a1a");
  for (let i = 0; i < w / 5; i++) rect(ctx, 3 + rand() * (w - 8), 6 + rand() * 4, 3, 1, "#6e4420");
  for (const x of [0, w - 3]) {
    rect(ctx, x, 3, 3, 10, "#d4a676");
    rect(ctx, x + 1, 6, 1, 4, "#8d5a2b");
  }
}

function drawTumbleweed(ctx: CanvasRenderingContext2D, ox: number, seed: number): void {
  const rand = seededRandom(seed);
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 6.5;
    const c = d > 5 ? "#9a7440" : rand() > 0.5 ? "#d9b26f" : "#b8904f";
    rect(ctx, ox + 8 + Math.cos(a) * d, 8 + Math.sin(a) * d, 1, 1, c);
  }
}

function drawSkimmer(ctx: CanvasRenderingContext2D, w: number): void {
  rect(ctx, 2, 3, w - 4, 10, "#1f8c80");
  rect(ctx, 1, 4, w - 2, 8, "#2bb3a3");
  rect(ctx, 0, 5, w, 6, "#2bb3a3");
  rect(ctx, 2, 4, w - 4, 1, "#6fe0d2");
  rect(ctx, 3, 7, w - 6, 2, "#f2e86d");
  for (let x = 8; x < w - 6; x += 16) rect(ctx, x, 5, 2, 6, "#156b62");
}

/** Platforms; tumbleweeds have 4 rolling frames. */
export function platformSprite(type: EntityType, width: number, frame = 0): Sprite {
  return cached(`p-${type}-${width}-${frame}`, width, TILE, (ctx) => {
    if (type === "log") drawLog(ctx, width);
    else if (type === "skimmer") drawSkimmer(ctx, width);
    else for (let x = 0; x < width; x += TILE) drawTumbleweed(ctx, x, 17 + frame * 31 + x);
  });
}

// ---------- Scenery ----------

export function drawCactus(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  rect(ctx, x + 6, y + 2, 4, 13, "#4f8f3a");
  rect(ctx, x + 7, y + 2, 1, 13, "#7fc25e");
  rect(ctx, x + 2, y + 6, 2, 5, "#4f8f3a");
  rect(ctx, x + 2, y + 10, 4, 2, "#4f8f3a");
  rect(ctx, x + 12, y + 4, 2, 5, "#4f8f3a");
  rect(ctx, x + 10, y + 8, 4, 2, "#4f8f3a");
  rect(ctx, x + 7, y + 1, 2, 1, "#ff6f91"); // flower
}

export function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  rect(ctx, x, y + 1, s, s - 1, "#7d6550");
  rect(ctx, x + 1, y, s - 2, 1, "#7d6550");
  rect(ctx, x + 1, y + 1, s - 2, 1, "#a68a6d");
}
