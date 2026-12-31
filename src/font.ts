// A tiny 3x5 bitmap font so all text stays crisp pixel art.

import { rect } from "./utils";

const GLYPHS: Record<string, string> = {
  "0": "111101101101111", "1": "010110010010111", "2": "111001111100111",
  "3": "111001111001111", "4": "101101111001001", "5": "111100111001111",
  "6": "111100111101111", "7": "111001010010010", "8": "111101111101111",
  "9": "111101111001111", A: "010101111101101", B: "110101110101110",
  C: "011100100100011", D: "110101101101110", E: "111100110100111",
  F: "111100110100100", G: "011100101101011", H: "101101111101101",
  I: "111010010010111", J: "001001001101010", K: "101101110101101",
  L: "100100100100111", M: "101111111101101", N: "110101101101101",
  O: "010101101101010", P: "110101110100100", Q: "010101101110011",
  R: "110101110101101", S: "011100010001110", T: "111010010010010",
  U: "101101101101111", V: "101101101101010", W: "101101111111101",
  X: "101101010101101", Y: "101101010010010", Z: "111001010100111",
  " ": "000000000000000", "-": "000000111000000", ".": "000000000000010",
  ":": "000010000010000", "!": "010010010000010", "/": "001001010100100",
  _: "000000000000111", ">": "100010001010100", "<": "001010100010001",
  "'": "010010000000000", "=": "000111000111000", "?": "110001010000010",
  ",": "000000000010100", "+": "000010111010000", "(": "010100100100010",
  ")": "010001001001010", "*": "000101010101000",
};

export const CHAR_W = 4; // 3px glyph + 1px gap
export const CHAR_H = 5;

export type Align = "left" | "center" | "right";

export function textWidth(text: string, scale = 1): number {
  return text.length === 0 ? 0 : (text.length * CHAR_W - 1) * scale;
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
  align: Align = "left",
  shadow?: string,
): void {
  if (shadow) drawText(ctx, text, x + scale, y + scale, shadow, scale, align);
  const w = textWidth(text, scale);
  let cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  cx = Math.round(cx);
  for (const ch of text.toUpperCase()) {
    const g = GLYPHS[ch] ?? GLYPHS["?"]!;
    for (let i = 0; i < 15; i++) {
      if (g[i] === "1") {
        rect(ctx, cx + (i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale, color);
      }
    }
    cx += CHAR_W * scale;
  }
}
