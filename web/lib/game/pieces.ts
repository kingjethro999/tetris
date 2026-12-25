import type { PieceType } from "./types";

export interface PieceMeta {
  /** Box size (3 for most pieces, 4 for I). */
  box: number;
  /** Spawn-orientation cells inside the box, x right, y down. */
  cells: ReadonlyArray<readonly [number, number]>;
  color: string;
  /** Single-letter glyph for pattern mode, so pieces never rely on colour alone. */
  glyph: string;
}

export const PIECE_TYPES: PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

export const PIECES: Record<PieceType, PieceMeta> = {
  I: { box: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]], color: "#35E0FF", glyph: "I" },
  O: { box: 3, cells: [[1, 0], [2, 0], [1, 1], [2, 1]], color: "#FFC247", glyph: "O" },
  T: { box: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]], color: "#A78BFA", glyph: "T" },
  S: { box: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]], color: "#4ADE80", glyph: "S" },
  Z: { box: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]], color: "#FF5C72", glyph: "Z" },
  J: { box: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]], color: "#5B8CFF", glyph: "J" },
  L: { box: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]], color: "#FF9442", glyph: "L" },
};

export type RotationState = 0 | 1 | 2 | 3;

function rotateOnce(cells: ReadonlyArray<readonly [number, number]>, box: number): Array<readonly [number, number]> {
  return cells.map(([x, y]) => [box - 1 - y, x] as const).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

function buildRotations(type: PieceType): Array<Array<readonly [number, number]>> {
  const meta = PIECES[type];
  const states = [meta.cells.map((c) => [...c] as const)];
  if (type === "O") {
    return [states[0], states[0], states[0], states[0]];
  }
  for (let i = 0; i < 3; i++) {
    states.push(rotateOnce(states[i], meta.box));
  }
  return states;
}

export const ROTATIONS: Record<PieceType, Array<Array<readonly [number, number]>>> = {
  I: buildRotations("I"),
  O: buildRotations("O"),
  T: buildRotations("T"),
  S: buildRotations("S"),
  Z: buildRotations("Z"),
  J: buildRotations("J"),
  L: buildRotations("L"),
};

export function cellsOf(type: PieceType, rotation: number): Array<readonly [number, number]> {
  return ROTATIONS[type][((rotation % 4) + 4) % 4];
}

/** Box column a piece spawns at on a 10-wide board. */
export function spawnX(type: PieceType, cols = 10): number {
  if (type === "O") return Math.floor(cols / 2) - 1;
  return Math.floor(cols / 2) - 2;
}
