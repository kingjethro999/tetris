import { COLS, TOTAL_ROWS } from "./constants";
import { cellsOf } from "./pieces";
import type { ActivePiece, BoardGrid, Cell } from "./types";

export function createBoard(): BoardGrid {
  return Array.from({ length: TOTAL_ROWS }, () => Array<Cell>(COLS).fill(null));
}

/** Absolute cells of a piece at a candidate placement. */
export function absoluteCells(piece: ActivePiece, dx = 0, dy = 0, rotation = piece.rotation): Array<{ x: number; y: number }> {
  return cellsOf(piece.type, rotation).map(([cx, cy]) => ({ x: piece.x + dx + cx, y: piece.y + dy + cy }));
}

/** True when every cell is inside the well horizontally, above the floor, and on an empty square. */
export function fits(board: BoardGrid, piece: ActivePiece, dx = 0, dy = 0, rotation = piece.rotation): boolean {
  for (const { x, y } of absoluteCells(piece, dx, dy, rotation)) {
    if (x < 0 || x >= COLS || y >= TOTAL_ROWS) return false;
    if (y >= 0 && board[y][x] !== null) return false;
  }
  return true;
}

export function fullRows(board: BoardGrid): number[] {
  const rows: number[] = [];
  for (let y = 0; y < TOTAL_ROWS; y++) {
    if (board[y].every((cell) => cell !== null)) rows.push(y);
  }
  return rows;
}

export function removeRows(board: BoardGrid, rows: number[]): BoardGrid {
  const removed = new Set(rows);
  const kept = board.filter((_, y) => !removed.has(y));
  const fresh = Array.from({ length: rows.length }, () => Array<Cell>(COLS).fill(null));
  return [...fresh, ...kept];
}
