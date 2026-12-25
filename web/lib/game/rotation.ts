import type { PieceType } from "./types";

export type Kick = readonly [number, number];

/**
 * Standard SRS wall-kick tables in screen coordinates (y grows downward,
 * so the classic y-up table values have their y sign flipped).
 * Keyed `${from}>>${to}` for adjacent rotation states only.
 */
const KICKS_JLSTZ: Record<string, Kick[]> = {
  "0>>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "1>>0": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "1>>2": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "2>>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "2>>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "3>>2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "3>>0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "0>>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const KICKS_I: Record<string, Kick[]> = {
  "0>>1": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "1>>0": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "1>>2": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  "2>>1": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "2>>3": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "3>>2": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "3>>0": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "0>>3": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function kicksFor(type: PieceType, from: number, to: number): Kick[] {
  if (type === "O") return [[0, 0]];
  const table = type === "I" ? KICKS_I : KICKS_JLSTZ;
  return table[`${from}>>${to}`] ?? [[0, 0]];
}

export function nextRotation(rotation: number, direction: 1 | -1): 0 | 1 | 2 | 3 {
  return (((rotation + direction) % 4) + 4) % 4 as 0 | 1 | 2 | 3;
}
