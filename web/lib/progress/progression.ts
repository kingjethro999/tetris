/** XP curve: level n needs 500*n XP to leave. Rank names by player level. */

export const XP_PER_LEVEL_STEP = 500;

export function xpToLeaveLevel(level: number): number {
  return XP_PER_LEVEL_STEP * Math.max(1, level);
}

/** Total XP needed to reach `level` from level 1. */
export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let n = 1; n < level; n++) total += xpToLeaveLevel(n);
  return total;
}

export function levelForXp(xp: number): number {
  let level = 1;
  let spent = 0;
  while (xp - spent >= xpToLeaveLevel(level)) {
    spent += xpToLeaveLevel(level);
    level += 1;
  }
  return level;
}

/** Progress 0..1 through the current level, plus whole-level XP values. */
export function xpProgress(xp: number): { level: number; intoLevel: number; needed: number; fraction: number } {
  const level = levelForXp(xp);
  const base = totalXpForLevel(level);
  const needed = xpToLeaveLevel(level);
  const intoLevel = Math.max(0, xp - base);
  return { level, intoLevel, needed, fraction: Math.min(1, intoLevel / needed) };
}

export interface Rank {
  name: string;
  minLevel: number;
}

export const RANKS: Rank[] = [
  { name: "Rookie", minLevel: 1 },
  { name: "Builder", minLevel: 5 },
  { name: "Stacker", minLevel: 10 },
  { name: "Architect", minLevel: 20 },
  { name: "Legend", minLevel: 35 },
];

export function rankForLevel(level: number): Rank {
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (level >= rank.minLevel) current = rank;
  }
  return current;
}

export function rankForXp(xp: number): Rank {
  return rankForLevel(levelForXp(xp));
}
