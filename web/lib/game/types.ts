export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

export type Cell = PieceType | null;
export type BoardGrid = Cell[][];

export interface ActivePiece {
  type: PieceType;
  rotation: 0 | 1 | 2 | 3;
  x: number;
  y: number;
}

export interface PlacedCell {
  x: number;
  y: number;
  type: PieceType;
}

export type GameStatus = "idle" | "playing" | "clearing" | "paused" | "over";

export interface FinalStats {
  score: number;
  lines: number;
  level: number;
  bestCombo: number;
  pieces: number;
  timeMs: number;
}

export type GameEvent =
  | { type: "spawn"; piece: PieceType }
  | { type: "move"; direction: -1 | 1 }
  | { type: "rotate"; direction: 1 | -1; kicked: boolean }
  | { type: "hold"; piece: PieceType }
  | { type: "hardDrop"; distance: number; columns: number[] }
  | { type: "lock"; cells: PlacedCell[] }
  | { type: "lineClear"; rows: number[]; count: number; combo: number }
  | { type: "levelUp"; level: number }
  | { type: "gameOver"; stats: FinalStats };

export type GameEventListener = (event: GameEvent) => void;

/** Panel-facing view of the engine. Board itself is read per-frame by the canvas. */
export interface EngineSnapshot {
  status: GameStatus;
  score: number;
  lines: number;
  level: number;
  combo: number;
  bestCombo: number;
  pieces: number;
  timeMs: number;
  hold: PieceType | null;
  canHold: boolean;
  next: PieceType[];
  active: ActivePiece | null;
  clearingRows: number[];
}
