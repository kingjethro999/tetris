import { describe, expect, it } from "vitest";
import { earnedAchievements } from "./achievements";
import { freshGoals, goalStatuses, goalsForDate } from "./goals";
import { levelForXp, rankForLevel, rankForXp, totalXpForLevel, xpProgress } from "./progression";
import { validateProgress } from "./storage";

describe("xp curve", () => {
  it("level n needs 500*n and totals accumulate", () => {
    expect(totalXpForLevel(1)).toBe(0);
    expect(totalXpForLevel(2)).toBe(500);
    expect(totalXpForLevel(3)).toBe(1500);
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(499)).toBe(1);
    expect(levelForXp(500)).toBe(2);
    expect(levelForXp(1499)).toBe(2);
    expect(levelForXp(1500)).toBe(3);
    expect(xpProgress(750)).toEqual({ level: 2, intoLevel: 250, needed: 1000, fraction: 0.25 });
  });

  it("ranks switch at their level thresholds", () => {
    expect(rankForLevel(1).name).toBe("Rookie");
    expect(rankForLevel(4).name).toBe("Rookie");
    expect(rankForLevel(5).name).toBe("Builder");
    expect(rankForLevel(10).name).toBe("Stacker");
    expect(rankForLevel(20).name).toBe("Architect");
    expect(rankForLevel(35).name).toBe("Legend");
    expect(rankForXp(totalXpForLevel(10)).name).toBe("Stacker");
  });
});

describe("achievements", () => {
  it("earns each id at its condition and not before", () => {
    const base = { clearedNow: 0, comboMultiplier: 0, linesThisGame: 0, level: 1 };
    expect(earnedAchievements(base)).toEqual([]);
    expect(earnedAchievements({ ...base, clearedNow: 1 })).toContain("first-clear");
    expect(earnedAchievements({ ...base, clearedNow: 4 })).toContain("quad-squad");
    expect(earnedAchievements({ ...base, comboMultiplier: 5 })).toContain("chain-five");
    expect(earnedAchievements({ ...base, comboMultiplier: 4 })).not.toContain("chain-five");
    expect(earnedAchievements({ ...base, level: 10 })).toContain("double-digit");
    expect(earnedAchievements({ ...base, linesThisGame: 100 })).toContain("centurion");
  });
});

describe("daily goals", () => {
  it("are deterministic per date and pick three unique goals", () => {
    for (const date of ["2026-12-25", "2026-01-01", "2027-06-15"]) {
      const a = goalsForDate(date).map((g) => g.id);
      const b = goalsForDate(date).map((g) => g.id);
      expect(a).toEqual(b);
      expect(new Set(a).size).toBe(3);
    }
  });

  it("reports progress and completion from stored metrics", () => {
    const stored = freshGoals("2026-12-25");
    stored.progress = { gamesToday: 3, rowsToday: 12 };
    const statuses = goalStatuses(stored);
    for (const s of statuses) {
      if (s.metric === "gamesToday") expect(s.done).toBe(true);
      if (s.metric === "rowsToday") expect(s.done).toBe(s.value >= s.target);
    }
  });
});

describe("storage validation", () => {
  it("falls back to defaults on corrupt or foreign data", () => {
    expect(validateProgress(null).best).toBe(0);
    expect(validateProgress({ version: 99, best: 500 }).best).toBe(0);
    expect(validateProgress({ version: 1, best: "x" }).best).toBe(0);
    expect(validateProgress({ version: 1, settings: { sfxVolume: 9 } }).settings.sfxVolume).toBe(1);
  });

  it("keeps valid goals and tolerates saves without them", () => {
    const withGoals = validateProgress({
      version: 1,
      best: 10,
      goals: { date: "2026-12-25", ids: ["games-3", 42], progress: { gamesToday: 2 } },
    });
    expect(withGoals.goals?.progress.gamesToday).toBe(2);
    expect(withGoals.goals?.ids).toEqual(["games-3"]);
    expect(validateProgress({ version: 1, best: 10 }).goals).toBeUndefined();
  });
});
