// High-score table persisted in localStorage (falls back to memory).

import { MAX_HIGH_SCORES, STORAGE_KEY } from "./config";
import type { HighScore } from "./types";

const DEFAULTS: HighScore[] = [
  { initials: "SUN", score: 5000, level: 3 },
  { initials: "DUN", score: 4000, level: 3 },
  { initials: "GEK", score: 3000, level: 2 },
  { initials: "SKN", score: 2500, level: 2 },
  { initials: "IGU", score: 2000, level: 2 },
  { initials: "MOL", score: 1500, level: 1 },
  { initials: "AGA", score: 1000, level: 1 },
  { initials: "ANO", score: 750, level: 1 },
  { initials: "CHU", score: 500, level: 1 },
  { initials: "TEG", score: 250, level: 1 },
];

function isHighScore(v: unknown): v is HighScore {
  const h = v as HighScore;
  return typeof h?.initials === "string" && typeof h.score === "number" && typeof h.level === "number";
}

export function loadHighScores(): HighScore[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(isHighScore)) return sortScores(parsed);
    }
  } catch {
    /* storage unavailable or corrupt: use defaults */
  }
  return DEFAULTS.map((h) => ({ ...h }));
}

export function saveHighScores(scores: HighScore[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    /* ignore: scores live for this session only */
  }
}

const sortScores = (s: HighScore[]): HighScore[] =>
  [...s].sort((a, b) => b.score - a.score).slice(0, MAX_HIGH_SCORES);

export function qualifies(scores: HighScore[], score: number): boolean {
  if (score <= 0) return false;
  return scores.length < MAX_HIGH_SCORES || score > scores[scores.length - 1]!.score;
}

/** Inserts an entry; returns the new table and the entry's index. */
export function insertScore(scores: HighScore[], entry: HighScore): [HighScore[], number] {
  const next = sortScores([...scores, entry]);
  return [next, next.indexOf(entry)];
}

export const topScore = (scores: HighScore[]): number => scores[0]?.score ?? 0;
