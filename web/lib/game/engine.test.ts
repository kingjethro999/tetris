import { describe, expect, it } from "vitest";
import { Bag, seededRng } from "./bag";
import { fits } from "./board";
import { CLEAR_ANIM_MS, COLS, HIDDEN_ROWS, LOCK_DELAY_MS, TOTAL_ROWS, gravityIntervalMs } from "./constants";
import { Engine } from "./engine";
import { cellsOf, PIECE_TYPES } from "./pieces";
import { kicksFor } from "./rotation";
import type { ActivePiece, GameEvent, PieceType } from "./types";

function makeEngine(seed = 42) {
  const events: GameEvent[] = [];
  const engine = new Engine({ rng: seededRng(seed), onEvent: (e) => events.push(e) });
  engine.startGame();
  return { engine, events };
}

function place(engine: Engine, piece: Partial<ActivePiece> & { type: PieceType }): ActivePiece {
  const active: ActivePiece = { rotation: 0, x: 3, y: 10, ...piece };
  engine.active = active;
  return active;
}

function fillRowExcept(engine: Engine, rowFromBottom: number, gapCol = COLS - 1): void {
  const y = TOTAL_ROWS - rowFromBottom;
  engine.board[y] = Array.from({ length: COLS }, (_, x) => (x === gapCol ? null : "I"));
}

function dropVerticalI(engine: Engine): void {
  // Empty the well column first: leftover cells from an earlier clear
  // would otherwise block the fall and spoil repeated-clear setups.
  for (let y = 0; y < TOTAL_ROWS; y++) engine.board[y][COLS - 1] = null;
  // Vertical I has cells at box x+2; x=7 puts them in column 9 (the well gap).
  place(engine, { type: "I", rotation: 1, x: 7, y: TOTAL_ROWS - 8 });
  engine.hardDrop();
}

describe("bag", () => {
  it("contains all seven pieces per bag and is seed-reproducible", () => {
    const a = new Bag(seededRng(7));
    const b = new Bag(seededRng(7));
    for (let bag = 0; bag < 3; bag++) {
      const drawn = Array.from({ length: 7 }, () => a.next());
      expect([...drawn].sort()).toEqual([...PIECE_TYPES].sort());
      expect(drawn).toEqual(Array.from({ length: 7 }, () => b.next()));
    }
  });
});

describe("collision and movement", () => {
  it("stops at walls and floor", () => {
    const { engine } = makeEngine();
    place(engine, { type: "T", x: 0, y: 5 });
    expect(engine.move(-1)).toBe(false);
    expect(engine.move(1)).toBe(true);
    place(engine, { type: "T", x: COLS - 3, y: 5 });
    expect(engine.move(1)).toBe(false);
    place(engine, { type: "T", x: 3, y: TOTAL_ROWS - 2 });
    expect(engine.isGrounded()).toBe(true);
  });

  it("collides with stacked cells", () => {
    const { engine } = makeEngine();
    engine.board[TOTAL_ROWS - 1][4] = "J";
    place(engine, { type: "O", x: 3, y: TOTAL_ROWS - 4 });
    // O cells occupy rows y,y+1 at cols 4,5; column 4 has a block at the bottom.
    expect(engine.ghostY()).toBe(TOTAL_ROWS - 3);
  });
});

describe("rotation and wall kicks", () => {
  it("never leaves the piece colliding or out of bounds, for every piece/place", () => {
    const { engine } = makeEngine();
    for (const type of PIECE_TYPES) {
      for (const rotation of [0, 1, 2, 3] as const) {
        for (const x of [-1, 0, 7, 8]) {
          for (const dir of [1, -1] as const) {
            place(engine, { type, rotation, x, y: 6 });
            if (!fits(engine.board, engine.active!)) continue; // only valid placements
            engine.rotate(dir);
            if (engine.active) {
              expect(fits(engine.board, engine.active), `${type} r${rotation} x${x} dir${dir}`).toBe(true);
              for (const [cx] of cellsOf(engine.active.type, engine.active.rotation)) {
                expect(engine.active.x + cx).toBeGreaterThanOrEqual(0);
                expect(engine.active.x + cx).toBeLessThan(COLS);
              }
            }
          }
        }
      }
    }
  });

  it("kicks a vertical I away from the left wall instead of through it", () => {
    const { engine, events } = makeEngine();
    // Vertical I cells sit at box x+2, so x=-2 puts them in column 0.
    place(engine, { type: "I", rotation: 1, x: -2, y: 8 });
    expect(engine.rotate(1)).toBe(true);
    expect(engine.active?.x).toBe(0);
    expect(fits(engine.board, engine.active!)).toBe(true);
    expect(events.some((e) => e.type === "rotate" && e.kicked)).toBe(true);
  });

  it("kicks a flat T up off the floor", () => {
    const { engine, events } = makeEngine();
    place(engine, { type: "T", rotation: 0, x: 3, y: TOTAL_ROWS - 2 });
    expect(engine.rotate(1)).toBe(true);
    expect(events.some((e) => e.type === "rotate" && e.kicked)).toBe(true);
    expect(engine.active!.y).toBe(TOTAL_ROWS - 4);
  });

  it("kicks a flat I up off the floor", () => {
    const { engine } = makeEngine();
    place(engine, { type: "I", rotation: 0, x: 3, y: TOTAL_ROWS - 2 });
    expect(engine.rotate(1)).toBe(true);
    expect(fits(engine.board, engine.active!)).toBe(true);
  });

  it("does not rotate when every kick is blocked", () => {
    const { engine } = makeEngine();
    // Bury a T in a solid block except its own cells: no kick can help.
    place(engine, { type: "T", rotation: 0, x: 3, y: 10 });
    for (let y = 8; y < 16; y++) {
      for (let x = 1; x < 9; x++) engine.board[y][x] = "Z";
    }
    for (const [cx, cy] of cellsOf("T", 0)) engine.board[10 + cy][3 + cx] = null;
    const before = { ...engine.active! };
    expect(engine.rotate(1)).toBe(false);
    expect(engine.active).toEqual(before);
  });

  it("I kicks differ from JLSTZ kicks", () => {
    expect(kicksFor("I", 0, 1)).not.toEqual(kicksFor("T", 0, 1));
    expect(kicksFor("O", 0, 1)).toEqual([[0, 0]]);
  });
});

describe("gravity, soft drop, lock delay", () => {
  it("falls after one gravity interval", () => {
    const { engine } = makeEngine();
    const y0 = engine.active!.y;
    engine.update(gravityIntervalMs(1) - 1);
    expect(engine.active?.y).toBe(y0);
    engine.update(2);
    expect(engine.active?.y).toBe(y0 + 1);
  });

  it("soft drop is 20x gravity and scores per cell", () => {
    const { engine } = makeEngine();
    const y0 = engine.active!.y;
    engine.setSoftDrop(true);
    engine.update(gravityIntervalMs(1) / 20 - 1);
    expect(engine.active?.y).toBe(y0);
    engine.update(2);
    expect(engine.active?.y).toBe(y0 + 1);
    expect(engine.snapshot().score).toBeGreaterThanOrEqual(1);
  });

  it("locks after 500ms grounded, and moving resets (max 15 resets)", () => {
    const { engine } = makeEngine();
    place(engine, { type: "T", x: 3, y: TOTAL_ROWS - 2 });
    engine.update(LOCK_DELAY_MS - 1);
    expect(engine.snapshot().pieces).toBe(0);
    expect(engine.move(1)).toBe(true); // resets the timer
    engine.update(LOCK_DELAY_MS - 1);
    expect(engine.snapshot().pieces).toBe(0);
    engine.update(2);
    expect(engine.snapshot().pieces).toBe(1);

    // Reset budget: after 15 successful grounded nudges the timer stops resetting.
    const { engine: e2 } = makeEngine(5);
    place(e2, { type: "T", x: 3, y: TOTAL_ROWS - 2 });
    for (let i = 0; i < 15; i++) {
      e2.update(LOCK_DELAY_MS - 10);
      expect(e2.move(i % 2 === 0 ? 1 : -1)).toBe(true);
    }
    e2.update(LOCK_DELAY_MS - 10);
    expect(e2.move(1)).toBe(true); // 16th nudge: moves, but no reset
    e2.update(20);
    expect(e2.snapshot().pieces).toBe(1);
  });
});

describe("hold", () => {
  it("allows one swap per piece and restores it in spawn orientation", () => {
    const { engine } = makeEngine();
    const first = engine.active!.type;
    expect(engine.hold()).toBe(true);
    expect(engine.snapshot().hold).toBe(first);
    expect(engine.snapshot().canHold).toBe(false);
    expect(engine.hold()).toBe(false); // twice in one turn is refused
    engine.hardDrop(); // locks: hold budget restored
    expect(engine.snapshot().canHold).toBe(true);
    const afterLock = engine.active!.type;
    expect(engine.hold()).toBe(true);
    expect(engine.active?.type).toBe(first);
    expect(engine.active?.rotation).toBe(0);
    expect(engine.snapshot().hold).toBe(afterLock);
  });
});

describe("line clears and scoring", () => {
  it.each([
    [1, 100],
    [2, 300],
    [3, 500],
    [4, 800],
  ])("clears %i row(s) for %i points at level 1", (rows, points) => {
    const { engine, events } = makeEngine(3);
    for (let r = 1; r <= rows; r++) fillRowExcept(engine, r);
    const before = engine.snapshot().score;
    dropVerticalI(engine);
    const clear = events.find((e) => e.type === "lineClear");
    expect(clear).toMatchObject({ type: "lineClear", count: rows });
    // Hard-drop points (2/cell) are on top of the clear points.
    expect(engine.snapshot().score - before).toBeGreaterThanOrEqual(points);
    expect(engine.snapshot().lines).toBe(rows);
    expect(engine.status).toBe("clearing");
    engine.update(CLEAR_ANIM_MS);
    expect(engine.status).toBe("playing");
  });

  it("clears separated rows in one lock", () => {
    const { engine } = makeEngine(3);
    fillRowExcept(engine, 1);
    fillRowExcept(engine, 3);
    dropVerticalI(engine);
    const snap = engine.snapshot();
    expect(snap.lines).toBe(2);
    engine.update(CLEAR_ANIM_MS);
    // Rows above the separated clears settle down intact.
    expect(engine.board[TOTAL_ROWS - 1].every((c) => c === null || c === "I")).toBe(true);
  });

  it("combo rises on consecutive clears and resets on a miss", () => {
    const { engine, events } = makeEngine(3);
    fillRowExcept(engine, 1);
    dropVerticalI(engine);
    engine.update(CLEAR_ANIM_MS);
    fillRowExcept(engine, 1);
    const before = engine.snapshot().score;
    dropVerticalI(engine);
    const clears = events.filter((e) => e.type === "lineClear");
    expect(clears).toHaveLength(2);
    expect(clears[1]).toMatchObject({ combo: 1 });
    // 100 single + 50 combo (combo 1) + 8 hard-drop points (4 cells) at level 1.
    expect(engine.snapshot().score - before).toBe(158);
    engine.update(CLEAR_ANIM_MS);
    engine.hardDrop(); // no clear
    expect(engine.snapshot().combo).toBe(-1);
  });

  it("levels up every 10 rows, paying at the old level", () => {
    const { engine } = makeEngine(3);
    for (let i = 0; i < 10; i++) {
      fillRowExcept(engine, 1);
      const before = engine.snapshot().score;
      const levelBefore = engine.snapshot().level;
      dropVerticalI(engine);
      if (i === 9) {
        expect(levelBefore).toBe(1);
        expect(engine.snapshot().level).toBe(2);
        // 10th consecutive clear: combo 9. Paid at level 1: 100 + 450 + 8 drop.
        expect(engine.snapshot().score - before).toBe(558);
      }
      engine.update(CLEAR_ANIM_MS);
    }
    expect(engine.snapshot().lines).toBe(10);
  });
});

describe("game over", () => {
  it("ends when the spawn area is blocked", () => {
    const { engine } = makeEngine(3);
    for (const y of [HIDDEN_ROWS - 2, HIDDEN_ROWS - 1]) {
      engine.board[y] = Array<PieceType>(COLS).fill("I");
    }
    place(engine, { type: "T", x: 3, y: TOTAL_ROWS - 2 });
    expect(engine.hold()).toBe(true); // spawn attempt collides
    expect(engine.status).toBe("over");
  });

  it("ends when a piece locks entirely above the visible rows", () => {
    const { engine } = makeEngine(3);
    engine.board[HIDDEN_ROWS] = Array<PieceType>(COLS).fill("I");
    place(engine, { type: "T", x: 3, y: HIDDEN_ROWS - 2 });
    engine.hardDrop();
    expect(engine.status).toBe("over");
  });
});

describe("restart cleanliness", () => {
  it("startGame clears score, timers, combo and board with no duplicate events", () => {
    const { engine, events } = makeEngine(9);
    place(engine, { type: "T", x: 3, y: TOTAL_ROWS - 2 });
    engine.update(LOCK_DELAY_MS - 10); // partially charged lock timer
    engine.hardDrop();
    engine.startGame();
    const snap = engine.snapshot();
    expect(snap).toMatchObject({ status: "playing", score: 0, lines: 0, level: 1, combo: -1, pieces: 0 });
    expect(engine.board.flat().every((c) => c === null)).toBe(true);
    engine.update(16);
    expect(engine.snapshot().pieces).toBe(0); // no leftover lock timer fires
    const spawnsBefore = events.filter((e) => e.type === "spawn").length;
    engine.hardDrop();
    const spawns = events.filter((e) => e.type === "spawn").length;
    expect(spawns - spawnsBefore).toBe(1); // exactly one spawn per lock, no stacked listeners
  });
});
