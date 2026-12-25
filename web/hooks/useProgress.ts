"use client";

import { useCallback, useSyncExternalStore } from "react";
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
 * Persistent progress (best score, XP, achievements) from the versioned
 * storage object. Hydration-safe via useSyncExternalStore; writes silently
 * keep working in-memory when storage is unavailable.
 */
export function useProgress() {
  const data = useSyncExternalStore(subscribeProgress, loadProgress, getServerProgress);

  const recordGame = useCallback((score: number): GameResultSummary => {
    const current = loadProgress();
    const xpGained = Math.floor(score / 100);
    const newBest = score > current.best;
    saveProgress({
      ...current,
      best: Math.max(current.best, score),
      xp: current.xp + xpGained,
    });
    return { xpGained, newBest, best: Math.max(current.best, score) };
  }, []);

  const unlockAchievement = useCallback((id: string): boolean => {
    const current = loadProgress();
    if (current.achievements.includes(id)) return false;
    saveProgress({ ...current, achievements: [...current.achievements, id] });
    return true;
  }, []);

  return { data, recordGame, unlockAchievement };
}
