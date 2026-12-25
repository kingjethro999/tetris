import { Bag, type Rng } from "./bag";
import { absoluteCells, createBoard, fits, fullRows, removeRows } from "./board";
import {
  CLEAR_ANIM_MS, HARD_DROP_POINTS, HIDDEN_ROWS, LOCK_DELAY_MS, MAX_LOCK_RESETS,
  NEXT_COUNT, SOFT_DROP_FACTOR, SOFT_DROP_POINTS, TOTAL_ROWS,
  gravityIntervalMs,
} from "./constants";
import { cellsOf, spawnX } from "./pieces";
import { kicksFor, nextRotation } from "./rotation";
import { levelForLines, pointsForClear } from "./scoring";
import type {
  ActivePiece, BoardGrid, EngineSnapshot, FinalStats, GameEvent,
  GameEventListener, GameStatus, PieceType, PlacedCell,
} from "./types";

export interface EngineOptions {
  rng?: Rng;
  onEvent?: GameEventListener;
}

/**
 * Pure falling-block engine. Owns rules and emits events; owns no timers,
 * DOM or audio, so restart is just a fresh startGame() with no leftovers.
 */
export class Engine {
  board: BoardGrid = createBoard();
  active: ActivePiece | null = null;
  status: GameStatus = "idle";

  private readonly bag: Bag;
  private upcoming: PieceType[] = [];
  private listeners = new Set<GameEventListener>();

  private holdType: PieceType | null = null;
  private canHold = true;
  private softDropping = false;

  private score = 0;
  private lines = 0;
  private level = 1;
  private combo = -1;
  private bestCombo = 0;
  private pieces = 0;
  private timeMs = 0;

  private fallAccMs = 0;
  private lockTimerMs = 0;
  private lockResets = 0;
  private clearingRows: number[] = [];
  private clearingMs = 0;
  private pausedFrom: GameStatus = "playing";

  constructor(options: EngineOptions = {}) {
    this.bag = new Bag(options.rng);
    if (options.onEvent) this.listeners.add(options.onEvent);
    // No bag draws here: construction must stay pure so a client component
    // wrapping the engine can prerender on the server. startGame() refills.
  }

  subscribe(listener: GameEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: GameEvent): void {
    for (const listener of [...this.listeners]) listener(event);
  }

  // -- lifecycle -------------------------------------------------------

  startGame(): void {
    this.board = createBoard();
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.bestCombo = 0;
    this.pieces = 0;
    this.timeMs = 0;
    this.holdType = null;
    this.canHold = true;
    this.softDropping = false;
    this.fallAccMs = 0;
    this.lockTimerMs = 0;
    this.lockResets = 0;
    this.clearingRows = [];
    this.clearingMs = 0;
    this.upcoming = [];
    this.refillQueue();
    this.status = "playing";
    this.spawnNext();
  }

  pause(): void {
    if (this.status === "playing" || this.status === "clearing") {
      this.pausedFrom = this.status;
      this.status = "paused";
      this.softDropping = false;
    }
  }

  resume(): void {
    if (this.status === "paused") {
      this.status = this.pausedFrom;
    }
  }

  // -- time ------------------------------------------------------------

  update(dtMs: number): void {
    if (dtMs <= 0 || (this.status !== "playing" && this.status !== "clearing")) return;
    this.timeMs += dtMs;

    if (this.status === "clearing") {
      this.clearingMs += dtMs;
      if (this.clearingMs >= CLEAR_ANIM_MS) this.collapseClearedRows();
      return;
    }

    if (!this.active) return;
    if (this.isGrounded()) {
      this.lockTimerMs += dtMs;
      if (this.lockTimerMs >= LOCK_DELAY_MS) this.lockPiece();
      return;
    }

    const gravity = gravityIntervalMs(this.level);
    const interval = this.softDropping ? gravity / SOFT_DROP_FACTOR : gravity;
    this.fallAccMs += dtMs;
    let guard = 0;
    while (this.fallAccMs >= interval && guard++ < 40) {
      if (this.isGrounded() || !this.active) break;
      this.active = { ...this.active, y: this.active.y + 1 };
      this.fallAccMs -= interval;
      if (this.softDropping) this.score += SOFT_DROP_POINTS;
    }
    if (this.active && this.isGrounded()) {
      this.fallAccMs = 0;
      this.lockTimerMs = 0;
    }
  }

  // -- actions ---------------------------------------------------------

  move(direction: -1 | 1): boolean {
    if (this.status !== "playing" || !this.active) return false;
    if (!fits(this.board, this.active, direction, 0)) return false;
    this.active = { ...this.active, x: this.active.x + direction };
    this.emit({ type: "move", direction });
    this.touchAfterMove();
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (this.status !== "playing" || !this.active) return false;
    const from = this.active.rotation;
    const to = nextRotation(from, direction);
    for (const [kx, ky] of kicksFor(this.active.type, from, to)) {
      if (fits(this.board, this.active, kx, ky, to)) {
        this.active = { ...this.active, x: this.active.x + kx, y: this.active.y + ky, rotation: to };
        this.emit({ type: "rotate", direction, kicked: kx !== 0 || ky !== 0 });
        this.touchAfterMove();
        return true;
      }
    }
    return false;
  }

  setSoftDrop(on: boolean): void {
    this.softDropping = on && this.status === "playing";
    if (on) this.fallAccMs = 0;
  }

  hardDrop(): number {
    if (this.status !== "playing" || !this.active) return 0;
    const ghost = this.ghostY();
    const distance = ghost - this.active.y;
    this.active = { ...this.active, y: ghost };
    this.score += HARD_DROP_POINTS * distance;
    const columns = [...new Set(absoluteCells(this.active).map((c) => c.x))].sort((a, b) => a - b);
    this.emit({ type: "hardDrop", distance, columns });
    this.lockPiece();
    return distance;
  }

  hold(): boolean {
    if (this.status !== "playing" || !this.active || !this.canHold) return false;
    const currentType = this.active.type;
    this.canHold = false;
    if (this.holdType === null) {
      this.holdType = currentType;
      this.emit({ type: "hold", piece: currentType });
      this.spawnNext();
    } else {
      const held = this.holdType;
      this.holdType = currentType;
      this.emit({ type: "hold", piece: held });
      this.spawnNext(held);
    }
    return true;
  }

  ghostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (fits(this.board, this.active, 0, y + 1 - this.active.y)) y++;
    return y;
  }

  isGrounded(): boolean {
    return !!this.active && !fits(this.board, this.active, 0, 1);
  }

  // -- internals ---------------------------------------------------------

  private touchAfterMove(): void {
    if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimerMs = 0;
      this.lockResets += 1;
    }
  }

  private refillQueue(): void {
    while (this.upcoming.length < NEXT_COUNT + 1) this.upcoming.push(this.bag.next());
  }

  private spawnY(type: PieceType): number {
    const minCy = Math.min(...cellsOf(type, 0).map(([, cy]) => cy));
    return HIDDEN_ROWS - 2 - minCy;
  }

  private spawnNext(type?: PieceType): void {
    const next = type ?? (this.upcoming.shift() as PieceType);
    this.refillQueue();
    this.active = { type: next, rotation: 0, x: spawnX(next), y: this.spawnY(next) };
    this.fallAccMs = 0;
    this.lockTimerMs = 0;
    this.lockResets = 0;
    if (!fits(this.board, this.active)) {
      this.gameOver();
      return;
    }
    this.emit({ type: "spawn", piece: next });
  }

  private lockPiece(): void {
    if (!this.active) return;
    const pieceType = this.active.type;
    const placed: PlacedCell[] = absoluteCells(this.active).map(({ x, y }) => ({ x, y, type: pieceType }));
    for (const { x, y, type } of placed) {
      if (y >= 0 && y < TOTAL_ROWS && x >= 0 && x < 10) this.board[y][x] = type;
    }
    this.pieces += 1;
    this.canHold = true;
    this.softDropping = false;
    this.emit({ type: "lock", cells: placed });

    const entirelyAbove = placed.every((c) => c.y < HIDDEN_ROWS);
    if (entirelyAbove) {
      this.gameOver();
      return;
    }

    const rows = fullRows(this.board);
    this.active = null;
    if (rows.length === 0) {
      this.combo = -1;
      this.spawnNext();
      return;
    }

    this.combo = this.combo < 0 ? 0 : this.combo + 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.score += pointsForClear(rows.length, this.level, this.combo);
    this.lines += rows.length;
    const newLevel = levelForLines(this.lines);
    this.emit({ type: "lineClear", rows, count: rows.length, combo: this.combo });
    if (newLevel > this.level) {
      this.level = newLevel;
      this.emit({ type: "levelUp", level: newLevel });
    }
    this.clearingRows = rows;
    this.clearingMs = 0;
    this.status = "clearing";
  }

  private collapseClearedRows(): void {
    this.board = removeRows(this.board, this.clearingRows);
    this.clearingRows = [];
    this.clearingMs = 0;
    this.status = "playing";
    this.spawnNext();
  }

  private gameOver(): void {
    this.status = "over";
    this.active = null;
    const stats: FinalStats = {
      score: this.score,
      lines: this.lines,
      level: this.level,
      bestCombo: this.bestCombo,
      pieces: this.pieces,
      timeMs: this.timeMs,
    };
    this.emit({ type: "gameOver", stats });
  }

  snapshot(): EngineSnapshot {
    return {
      status: this.status,
      score: this.score,
      lines: this.lines,
      level: this.level,
      combo: this.combo,
      bestCombo: this.bestCombo,
      pieces: this.pieces,
      timeMs: this.timeMs,
      hold: this.holdType,
      canHold: this.canHold,
      next: this.upcoming.slice(0, NEXT_COUNT),
      active: this.active ? { ...this.active } : null,
      clearingRows: [...this.clearingRows],
    };
  }
}
