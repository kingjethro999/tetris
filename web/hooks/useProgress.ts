"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  freshGoals,
  goalStatuses,
  todayString,
  type GoalMetric,
} from "@/lib/progress/goals";
import {
  getServerProgress,
  loadProgress,
  saveProgress,
  subscribeProgress,
} from "@/lib/progress/storage";

export interface GameResultSummary {
  xpGained: number;
  newBest: boolean;
  best: number;
}

/**
 * Persistent progress (best score, XP, achievements, daily goals) from the
 * versioned storage object. Hydration-safe via useSyncExternalStore; writes
 * silently keep working in-memory when storage is unavailable.
 */
export function useProgress() {
  const data = useSyncExternalStore(subscribeProgress, loadProgress, getServerProgress);

  const recordGame = useCallback((score: number): GameResultSummary => {
    const current = loadProgress();
    const xpGained = Math.floor(score / 100);
    const newBest = score > current.best;
    const best = Math.max(current.best, score);
    saveProgress({ ...current, best, xp: current.xp + xpGained });
    return { xpGained, newBest, best };
  }, []);

  const unlockAchievement = useCallback((id: string): boolean => {
    const current = loadProgress();
    if (current.achievements.includes(id)) return false;
    saveProgress({ ...current, achievements: [...current.achievements, id] });
    return true;
  }, []);

  /** Returns labels of goals this update newly completed. */
  const recordGoalEvent = useCallback(
    (metric: GoalMetric, value: number, mode: "add" | "max"): string[] => {
      const current = loadProgress();
      const today = todayString();
      const stored = current.goals && current.goals.date === today ? current.goals : freshGoals(today);
      const before = new Set(goalStatuses(stored).filter((g) => g.done).map((g) => g.id));
      const prev = stored.progress[metric] ?? 0;
      const nextValue = mode === "add" ? prev + value : Math.max(prev, value);
      const next = {
        ...current,
        goals: { ...stored, progress: { ...stored.progress, [metric]: nextValue } },
      };
      saveProgress(next);
      return goalStatuses(next.goals!)
        .filter((g) => g.done && !before.has(g.id))
        .map((g) => g.label);
    },
    [],
  );

  const goalLabels = (() => {
    if (!data.goals || data.goals.date !== todayString()) return [];
    return goalStatuses(data.goals).map((g) => `${g.label} (${Math.min(g.value, g.target)}/${g.target})`);
  })();

  return { data, recordGame, unlockAchievement, recordGoalEvent, goalLabels };
}
