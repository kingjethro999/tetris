export interface AchievementDef {
  id: string;
  name: string;
  description: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-clear", name: "First Clear", description: "Clear one row" },
  { id: "quad-squad", name: "Quad Squad", description: "Clear four rows at once" },
  { id: "chain-five", name: "Chain Five", description: "Reach a x5 combo" },
  { id: "double-digit", name: "Double Digit", description: "Reach game level 10" },
  { id: "centurion", name: "Centurion", description: "Clear 100 rows in one game" },
];

export function achievementName(id: string): string {
  return ACHIEVEMENTS.find((a) => a.id === id)?.name ?? id;
}

export interface AchievementContext {
  /** Rows cleared by the current lock (0 when not a clear). */
  clearedNow: number;
  /** Combo multiplier (combo counter + 1) on this lock, 0 when no clear. */
  comboMultiplier: number;
  /** Total rows cleared this game after this lock. */
  linesThisGame: number;
  /** Current game level after this lock. */
  level: number;
}

/** Ids whose conditions the context satisfies (caller filters already-owned). */
export function earnedAchievements(ctx: AchievementContext): string[] {
  const earned: string[] = [];
  if (ctx.clearedNow >= 1) earned.push("first-clear");
  if (ctx.clearedNow >= 4) earned.push("quad-squad");
  if (ctx.comboMultiplier >= 5) earned.push("chain-five");
  if (ctx.level >= 10) earned.push("double-digit");
  if (ctx.linesThisGame >= 100) earned.push("centurion");
  return earned;
}
