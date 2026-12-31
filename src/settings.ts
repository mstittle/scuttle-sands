// Player preferences persisted in localStorage (falls back to defaults).

import { DEFAULT_SPEED, SPEEDS, SPEED_STORAGE_KEY } from "./config";

export function loadSpeed(): number {
  try {
    const n = Number(localStorage.getItem(SPEED_STORAGE_KEY));
    if (Number.isInteger(n) && n >= 0 && n < SPEEDS.length && localStorage.getItem(SPEED_STORAGE_KEY) !== null) return n;
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_SPEED;
}

export function saveSpeed(index: number): void {
  try {
    localStorage.setItem(SPEED_STORAGE_KEY, String(index));
  } catch {
    /* ignore */
  }
}

export const speedMul = (index: number): number => SPEEDS[index]?.mul ?? 1;
export const speedLabel = (index: number): string => SPEEDS[index]?.label ?? "NORMAL";
