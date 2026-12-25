export interface Settings {
  muted: boolean;
  sfxVolume: number;
  musicVolume: number;
  calm: boolean;
  ghost: boolean;
  pattern: boolean;
  dasMs: number;
  arrMs: number;
}

export interface ProgressData {
  version: 1;
  best: number;
  xp: number;
  achievements: string[];
  settings: Settings;
  /** Daily-goal state; optional so older v1 saves still validate. */
  goals?: StoredGoals;
}

import type { StoredGoals } from "./goals";

export const STORAGE_KEY = "stackfall:v1";

export const DEFAULT_SETTINGS: Settings = {
  muted: false,
  sfxVolume: 0.8,
  musicVolume: 0.0,
  calm: false,
  ghost: true,
  pattern: false,
  dasMs: 170,
  arrMs: 50,
};

export function defaultProgress(): ProgressData {
  return { version: 1, best: 0, xp: 0, achievements: [], settings: { ...DEFAULT_SETTINGS } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function clamp01(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;
}

/** Validate whatever is stored; fall back to defaults field by field. Never throws. */
export function validateProgress(raw: unknown): ProgressData {
  const base = defaultProgress();
  if (!isRecord(raw) || raw.version !== 1) return base;
  const savedSettings = isRecord(raw.settings) ? raw.settings : {};
  const savedGoals = isRecord(raw.goals) ? raw.goals : null;
  const goals: StoredGoals | undefined =
    savedGoals && typeof savedGoals.date === "string" && Array.isArray(savedGoals.ids)
      ? {
          date: savedGoals.date,
          ids: savedGoals.ids.filter((g): g is string => typeof g === "string"),
          progress: isRecord(savedGoals.progress)
            ? (savedGoals.progress as StoredGoals["progress"])
            : {},
        }
      : undefined;
  return {
    ...(goals ? { goals } : {}),
    version: 1,
    best: typeof raw.best === "number" && raw.best > 0 ? Math.floor(raw.best) : 0,
    xp: typeof raw.xp === "number" && raw.xp > 0 ? Math.floor(raw.xp) : 0,
    achievements: Array.isArray(raw.achievements)
      ? raw.achievements.filter((a): a is string => typeof a === "string")
      : [],
    settings: {
      muted: typeof savedSettings.muted === "boolean" ? savedSettings.muted : base.settings.muted,
      sfxVolume: clamp01(savedSettings.sfxVolume, base.settings.sfxVolume),
      musicVolume: clamp01(savedSettings.musicVolume, base.settings.musicVolume),
      calm: typeof savedSettings.calm === "boolean" ? savedSettings.calm : base.settings.calm,
      ghost: typeof savedSettings.ghost === "boolean" ? savedSettings.ghost : base.settings.ghost,
      pattern: typeof savedSettings.pattern === "boolean" ? savedSettings.pattern : base.settings.pattern,
      dasMs: typeof savedSettings.dasMs === "number" ? savedSettings.dasMs : base.settings.dasMs,
      arrMs: typeof savedSettings.arrMs === "number" ? savedSettings.arrMs : base.settings.arrMs,
    },
  };
}

const SERVER_DEFAULT: ProgressData = defaultProgress();

let cache: ProgressData | null = null;
const listeners = new Set<() => void>();

export function loadProgress(): ProgressData {
  if (cache) return cache;
  let parsed: ProgressData = defaultProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) parsed = validateProgress(JSON.parse(raw) as unknown);
  } catch {
    parsed = defaultProgress();
  }
  cache = parsed;
  return parsed;
}

/** Server snapshot for useSyncExternalStore: stable, never reads storage. */
export function getServerProgress(): ProgressData {
  return SERVER_DEFAULT;
}

export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function saveProgress(data: ProgressData): void {
  cache = data;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage unavailable (private mode, quota): keep playing in-memory.
  }
  for (const listener of [...listeners]) listener();
}
