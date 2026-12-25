export const COLS = 10;
export const VISIBLE_ROWS = 20;
export const HIDDEN_ROWS = 4;
export const TOTAL_ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const CLEAR_ANIM_MS = 350;
export const NEXT_COUNT = 3;
export const SOFT_DROP_FACTOR = 20;
export const MAX_GRAVITY_LEVEL = 20;
export const ROWS_PER_LEVEL = 10.

export const LINE_POINTS = [0, 100, 300, 500, 800] as const;
export const COMBO_POINTS = 50;
export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;

/** Seconds per row at a level: (0.8 - (level-1)*0.007) ^ (level-1), capped at level 20. */
export function gravityIntervalMs(level: number): number {
  const effective = Math.min(Math.max(level, 1), MAX_GRAVITY_LEVEL);
  const seconds = Math.pow(0.8 - (effective - 1) * 0.007, effective - 1);
  return seconds * 1000;
}
