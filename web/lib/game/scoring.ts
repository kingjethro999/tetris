import { COMBO_POINTS, LINE_POINTS } from "./constants";

export function pointsForClear(count: number, level: number, combo: number): number {
  const base = (LINE_POINTS[count] ?? 0) * level;
  const comboBonus = combo > 0 ? COMBO_POINTS * combo * level : 0;
  return base + comboBonus;
}

export function levelForLines(lines: number): number {
  return Math.floor(lines / 10) + 1;
}
