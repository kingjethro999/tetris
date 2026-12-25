import { seededRng, type Rng } from "@/lib/game/bag";

export type GoalMetric =
  | "gamesToday"
  | "rowsToday"
  | "bestScoreToday"
  | "bestLevelToday"
  | "bestComboToday"
  | "quadsToday";

export interface GoalDef {
  id: string;
  label: string;
  metric: GoalMetric;
  target: number;
  /** "add" accumulates; "max" keeps the best single-game value. */
  mode: "add" | "max";
}

export const GOAL_POOL: GoalDef[] = [
  { id: "score-1500", label: "Score 1,500 in one game", metric: "bestScoreToday", target: 1500, mode: "max" },
  { id: "rows-30", label: "Clear 30 rows", metric: "rowsToday", target: 30, mode: "add" },
  { id: "games-3", label: "Play 3 games", metric: "gamesToday", target: 3, mode: "add" },
  { id: "level-5", label: "Reach level 5", metric: "bestLevelToday", target: 5, mode: "max" },
  { id: "quad-1", label: "Clear a QUAD", metric: "quadsToday", target: 1, mode: "add" },
  { id: "combo-3", label: "Chain a x3 combo", metric: "bestComboToday", target: 3, mode: "max" },
];

export interface StoredGoals {
  date: string; // YYYY-MM-DD, local
  ids: string[];
  progress: Partial<Record<GoalMetric, number>>;
}

export function todayString(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function seedForDate(date: string): number {
  let seed = 0;
  for (const ch of date) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  return seed;
}

/** Three deterministic goals for a date: same day, same goals, every device. */
export function goalsForDate(date: string, rng: Rng = seededRng(seedForDate(date))): GoalDef[] {
  const pool = [...GOAL_POOL];
  const picked: GoalDef[] = [];
  while (picked.length < 3 && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

export interface GoalStatus extends GoalDef {
  value: number;
  done: boolean;
}

export function freshGoals(date: string): StoredGoals {
  return { date, ids: goalsForDate(date).map((g) => g.id), progress: {} };
}

export function goalStatuses(stored: StoredGoals): GoalStatus[] {
  return stored.ids
    .map((id) => GOAL_POOL.find((g) => g.id === id))
    .filter((g): g is GoalDef => !!g)
    .map((def) => {
      const value = stored.progress[def.metric] ?? 0;
      return { ...def, value, done: value >= def.target };
    });
}
