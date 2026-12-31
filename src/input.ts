// Keyboard input: collects key presses into a queue the game drains each frame.

import type { Dir } from "./types";

export interface KeyPress {
  key: string;
  repeat: boolean;
}

const DIR_KEYS: Record<string, Dir> = {
  arrowup: "up", w: "up",
  arrowdown: "down", s: "down",
  arrowleft: "left", a: "left",
  arrowright: "right", d: "right",
};

const BLOCK_DEFAULT = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "backspace"]);

export const keyToDir = (key: string): Dir | undefined => DIR_KEYS[key];

export function createInput(target: Window, onFirstKey: () => void): () => KeyPress[] {
  let queue: KeyPress[] = [];
  target.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (BLOCK_DEFAULT.has(key)) e.preventDefault();
    onFirstKey();
    queue.push({ key, repeat: e.repeat });
  });
  return () => {
    const out = queue;
    queue = [];
    return out;
  };
}
