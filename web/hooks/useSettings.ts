"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getServerProgress,
  loadProgress,
  saveProgress,
  subscribeProgress,
  type Settings,
} from "@/lib/progress/storage";

/**
 * Settings slice of the versioned storage object, via useSyncExternalStore
 * so server and first client render agree (defaults) and later writes
 * re-render through the store. Reduced motion is handled in CSS.
 */
export function useSettings() {
  const progress = useSyncExternalStore(subscribeProgress, loadProgress, getServerProgress);

  const update = useCallback((patch: Partial<Settings>) => {
    const current = loadProgress();
    saveProgress({ ...current, settings: { ...current.settings, ...patch } });
  }, []);

  return { settings: progress.settings, update };
}
