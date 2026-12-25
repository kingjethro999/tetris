import { PIECE_TYPES } from "./pieces";
import type { PieceType } from "./types";

export type Rng = () => number;

/** Deterministic mulberry32 PRNG for tests and seeded games. */
export function seededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shuffled bag of all seven pieces; refill when empty so droughts stay short. */
export class Bag {
  private pool: PieceType[] = [];
  private readonly rng: Rng;

  constructor(rng: Rng = Math.random) {
    this.rng = rng;
  }

  next(): PieceType {
    if (this.pool.length === 0) {
      this.pool = [...PIECE_TYPES];
      for (let i = this.pool.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [this.pool[i], this.pool[j]] = [this.pool[j], this.pool[i]];
      }
    }
    return this.pool.pop() as PieceType;
  }
}
