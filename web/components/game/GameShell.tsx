"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import ClickSpark from "@/components/reactbits/ClickSpark";
import { useSound } from "@/hooks/useSound";

gsap.registerPlugin(useGSAP);

const AuroraBackground = dynamic(() => import("./backgrounds/AuroraBackground").then((m) => m.AuroraBackground), { ssr: false });
const SquaresBackground = dynamic(() => import("./backgrounds/SquaresBackground").then((m) => m.SquaresBackground), { ssr: false });
const FaultyTerminalBackground = dynamic(() => import("./backgrounds/FaultyTerminalBackground").then((m) => m.FaultyTerminalBackground), { ssr: false });
import { useControls } from "@/hooks/useControls";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useProgress } from "@/hooks/useProgress";
import { useSettings } from "@/hooks/useSettings";
import { COLS, HIDDEN_ROWS, VISIBLE_ROWS } from "@/lib/game/constants";
import { Engine } from "@/lib/game/engine";
import { achievementName, earnedAchievements } from "@/lib/progress/achievements";
import { rankForXp, xpProgress } from "@/lib/progress/progression";
import { defaultProgress, saveProgress } from "@/lib/progress/storage";
import { Toasts, type Toast } from "./Toasts";
import type { FinalStats } from "@/lib/game/types";
import { Board } from "./Board";
import { HoldPanel } from "./HoldPanel";
import { NextQueue } from "./NextQueue";
import { StatsPanel } from "./StatsPanel";
import { TouchControls } from "./TouchControls";
import { GameOverScreen } from "./screens/GameOver";
import { HowToScreen } from "./screens/HowTo";
import { PauseScreen } from "./screens/Pause";
import { SettingsScreen } from "./screens/Settings";
import { StartScreen } from "./screens/Start";

type Screen = "start" | "countdown" | "playing" | "paused" | "over";
type Overlay = "howto" | "settings" | null;

interface Result {
  stats: FinalStats;
  xpGained: number;
  newBest: boolean;
  unlocks: string[];
}

export function GameShell() {
  const [engine] = useState(() => new Engine());
  const engineRef = useRef(engine);

  const { settings, update: updateSettings } = useSettings();
  const { data: progress, recordGame, unlockAchievement, recordGoalEvent, goalLabels } = useProgress();

  const [screen, setScreen] = useState<Screen>("start");
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [settingsFrom, setSettingsFrom] = useState<"start" | "pause">("start");
  const [countdown, setCountdown] = useState(3);
  const [result, setResult] = useState<Result | null>(null);
  const [danger, setDanger] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [popup, setPopup] = useState<{ id: number; text: string; color: string } | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const quadsThisGameRef = useRef(0);
  const unlockedThisGameRef = useRef<string[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const boardWrapRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const dangerRefEl = useRef<HTMLDivElement>(null);
  const countdownRef = useRef<HTMLSpanElement>(null);
  const particleLayerRef = useRef<HTMLDivElement>(null);
  const particlePoolRef = useRef<Array<HTMLSpanElement | null>>([]);
  const particleCursorRef = useRef(0);
  const popupTimerRef = useRef<number | null>(null);
  const introDoneRef = useRef(false);
  const sound = useSound(settings);
  const soundRef = useRef(sound);
  const calmRef = useRef(false);
  useEffect(() => {
    soundRef.current = sound;
  });
  const [reducedMotionQuery] = useState(() =>
    typeof window === "undefined" ? null : window.matchMedia("(prefers-reduced-motion: reduce)"),
  );
  const prefersReduced = useSyncExternalStore(
    useCallback(
      (onChange: () => void) => {
        reducedMotionQuery?.addEventListener("change", onChange);
        return () => reducedMotionQuery?.removeEventListener("change", onChange);
      },
      [reducedMotionQuery],
    ),
    useCallback(() => reducedMotionQuery?.matches ?? false, [reducedMotionQuery]),
    () => false,
  );
  const calmEffective = settings.calm || prefersReduced;
  const greyOutRef = useRef(0);

  const screenRef = useRef(screen);
  const overlayRef = useRef(overlay);
  useEffect(() => {
    screenRef.current = screen;
    overlayRef.current = overlay;
  });

  const pauseGame = useCallback(() => {
    if (screenRef.current !== "playing") return;
    engine.pause();
    setScreen("paused");
  }, [engine]);

  const resumeGame = useCallback(() => {
    if (screenRef.current !== "paused") return;
    engine.resume();
    setScreen("playing");
  }, [engine]);

  const controls = useControls(engine, {
    isActive: () => screenRef.current === "playing" && overlayRef.current === null,
    onPauseToggle: () => {
      if (screenRef.current === "playing") pauseGame();
      else if (screenRef.current === "paused") resumeGame();
    },
    dasDelayMs: settings.dasMs,
    arrMs: settings.arrMs,
  });
  const controlsRef = useRef(controls);
  useEffect(() => {
    controlsRef.current = controls;
  });

  const dangerRef = useRef(false);
  const snapshot = useGameLoop(engine, {
    enabled: () => screenRef.current === "playing" && overlayRef.current === null,
    onTick: (now) => controlsRef.current.tick(now),
    onSnapshot: () => {
      // Danger = stack reaches the top fifth of the visible well (row 16 of 20 from the floor).
      let top = VISIBLE_ROWS;
      for (let y = 0; y < VISIBLE_ROWS; y++) {
        if (engine.board[y + HIDDEN_ROWS].some((c) => c !== null)) {
          top = y;
          break;
        }
      }
      const next = top <= VISIBLE_ROWS - 16;
      if (next !== dangerRef.current) {
        dangerRef.current = next;
        setDanger(next);
      }
    },
  });

  useEffect(() => {
    calmRef.current = settings.calm || prefersReduced;
  }, [settings.calm, prefersReduced]);

  const pushToast = useCallback((title: string, description?: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, title, description }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
    setAnnounce(description ? `${title}: ${description}` : title);
  }, []);

  const showPopup = useCallback((text: string, color: string, durationMs = 1100) => {
    if (popupTimerRef.current) window.clearTimeout(popupTimerRef.current);
    setPopup({ id: Date.now(), text, color });
    popupTimerRef.current = window.setTimeout(() => setPopup(null), durationMs);
  }, []);

  const burst = useCallback((fracX: number, fracY: number, color: string, count: number) => {
    const layer = particleLayerRef.current;
    if (!layer || calmRef.current) return;
    for (let i = 0; i < count; i++) {
      const idx = particleCursorRef.current % particlePoolRef.current.length;
      particleCursorRef.current += 1;
      const el = particlePoolRef.current[idx];
      if (!el) continue;
      el.style.backgroundColor = color;
      el.style.left = `${fracX * 100}%`;
      el.style.top = `${fracY * 100}%`;
      gsap.fromTo(
        el,
        { x: 0, y: 0, opacity: 1, scale: 1 },
        {
          x: gsap.utils.random(-56, 56),
          y: gsap.utils.random(-46, 30),
          opacity: 0,
          scale: 0.35,
          duration: gsap.utils.random(0.35, 0.6),
          ease: "power2.out",
          overwrite: "auto",
        },
      );
    }
  }, []);

  const { contextSafe } = useGSAP({ scope: rootRef });

  // Intro panels, countdown pops and the game-over card spring, GSAP-managed
  // so tweens are killed/reverted on screen changes and unmount.
  useGSAP(
    () => {
      if (screen === "playing" && !introDoneRef.current) {
        introDoneRef.current = true;
        if (!calmRef.current) {
          gsap.fromTo(
            "[data-panel]",
            { opacity: 0, y: 26 },
            { opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.4)", stagger: 0.08, clearProps: "transform" },
          );
        }
      }
      if (screen === "countdown" && countdownRef.current && !calmRef.current) {
        gsap.fromTo(countdownRef.current, { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(2)" });
      }
      if (screen === "over" && !calmRef.current) {
        gsap.fromTo("[data-gameover-card]", { scale: 0.72, opacity: 0, y: 24 }, { scale: 1, opacity: 1, y: 0, duration: 0.55, ease: "back.out(1.3)" });
      }
    },
    { scope: rootRef, dependencies: [screen, countdown] },
  );

  // Danger edge pulse while the stack is high (killed when it drops or calm mode turns on).
  useEffect(() => {
    const el = dangerRefEl.current;
    if (!el || !danger || calmEffective) return;
    const tween = gsap.fromTo(el, { opacity: 0.25 }, { opacity: 0.75, duration: 0.8, ease: "sine.inOut", repeat: -1, yoyo: true });
    return () => {
      tween.kill();
      gsap.set(el, { opacity: 0 });
    };
  }, [danger, calmEffective]);

  // Engine events: results, announcements, sound and effects. Listeners never change engine state.
  // Effect functions are defined inside this effect so their ref access is legitimate.
  useEffect(() => {
    const fxHardDrop = contextSafe((columns: number[]) => {
      if (calmRef.current || !boardWrapRef.current) return;
      gsap.fromTo(
        boardWrapRef.current,
        { y: 0 },
        { keyframes: [{ y: 3, duration: 0.04, ease: "power3.out" }, { y: 0, duration: 0.08, ease: "power3.out" }] },
      );
      for (const col of columns) burst((col + 0.5) / COLS, 0.97, "rgba(244,247,255,0.9)", 2);
    });
    const fxLineClear = contextSafe((rowsAbs: number[], count: number, combo: number) => {
      if (flashRef.current && !calmRef.current) {
        gsap.fromTo(flashRef.current, { opacity: 0.85 }, { opacity: 0, duration: 0.35, ease: "expo.out", overwrite: "auto" });
      }
      for (const row of rowsAbs) {
        const fracY = (row - HIDDEN_ROWS + 0.5) / VISIBLE_ROWS;
        for (let i = 0; i < count; i++) burst(gsap.utils.random(0.08, 0.92), fracY, count === 4 ? "#FFC247" : "#F4F7FF", 2);
      }
      if (count === 4) {
        showPopup("QUAD!", "#FFC247", 1400);
        if (!calmRef.current && boardWrapRef.current) {
          gsap.fromTo(boardWrapRef.current, { scale: 1.025 }, { scale: 1, duration: 0.8, ease: "back.out(2)", overwrite: "auto" });
        }
      } else if (combo >= 1) {
        const hue = Math.min(320, 190 + combo * 24);
        showPopup(`x${combo + 1}`, `hsl(${hue} 95% 68%)`);
      }
    });
    const fxLevelUp = contextSafe((level: number) => {
      showPopup(`LEVEL ${level}`, "#35E0FF", 1200);
      if (!calmRef.current && sweepRef.current) {
        gsap.fromTo(
          sweepRef.current,
          { xPercent: -130, opacity: 0.9 },
          { xPercent: 130, opacity: 0, duration: 0.9, ease: "power2.inOut", overwrite: "auto" },
        );
      }
    });
    const fxGameOver = contextSafe(() => {
      const proxy = { v: greyOutRef.current };
      gsap.to(proxy, {
        v: 1, duration: calmRef.current ? 0.01 : 1, ease: "power2.out",
        onUpdate: () => { greyOutRef.current = proxy.v; },
      });
    });
    return engine.subscribe((event) => {
      soundRef.current.playEvent(event);
      if (event.type === "hardDrop") {
        fxHardDrop(event.columns);
      } else if (event.type === "lineClear") {
        fxLineClear(event.rows, event.count, event.combo);
        if (event.count === 4) quadsThisGameRef.current += 1;
        const snapNow = engine.snapshot();
        for (const id of earnedAchievements({
          clearedNow: event.count,
          comboMultiplier: event.combo + 1,
          linesThisGame: snapNow.lines,
          level: snapNow.level,
        })) {
          if (unlockAchievement(id)) {
            unlockedThisGameRef.current.push(achievementName(id));
            pushToast("Achievement unlocked", achievementName(id));
          }
        }
        for (const label of recordGoalEvent("bestComboToday", event.combo + 1, "max")) {
          pushToast("Daily goal complete", label);
        }
        if (event.count === 4) {
          for (const label of recordGoalEvent("quadsToday", 1, "add")) {
            pushToast("Daily goal complete", label);
          }
        }
      } else if (event.type === "levelUp") {
        if (unlockAchievement("double-digit")) {
          unlockedThisGameRef.current.push(achievementName("double-digit"));
          pushToast("Achievement unlocked", achievementName("double-digit"));
        }
        for (const label of recordGoalEvent("bestLevelToday", event.level, "max")) {
          pushToast("Daily goal complete", label);
        }
        setAnnounce(`Level ${event.level}.`);
        fxLevelUp(event.level);
      } else if (event.type === "gameOver") {
        const summary = recordGame(event.stats.score);
        const completed: string[] = [
          ...recordGoalEvent("gamesToday", 1, "add"),
          ...recordGoalEvent("rowsToday", event.stats.lines, "add"),
          ...recordGoalEvent("bestScoreToday", event.stats.score, "max"),
          ...recordGoalEvent("bestLevelToday", event.stats.level, "max"),
          ...recordGoalEvent("bestComboToday", event.stats.bestCombo + 1, "max"),
          ...(quadsThisGameRef.current > 0
            ? recordGoalEvent("quadsToday", quadsThisGameRef.current, "add")
            : []),
        ];
        for (const label of completed) pushToast("Daily goal complete", label);
        setResult({ stats: event.stats, ...summary, unlocks: [...unlockedThisGameRef.current] });
        setAnnounce(`Game over. Score ${event.stats.score.toLocaleString()}. Level ${event.stats.level}.`);
        controlsRef.current.clearHeld();
        fxGameOver();
        setScreen("over");
      }
    });
  }, [engine, recordGame, contextSafe, burst, showPopup, unlockAchievement, recordGoalEvent, pushToast]);

  // Countdown 3-2-1-GO, torn down cleanly on restart/unmount.
  useEffect(() => {
    if (screen !== "countdown") return;
    const timer = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 0) {
          window.clearInterval(timer);
          setScreen("playing");
          return 3;
        }
        return c - 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [screen]);

  // Auto-pause when the tab loses focus.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        pauseGame();
        gsap.globalTimeline.pause();
      } else {
        gsap.globalTimeline.resume();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [pauseGame]);

  const startPlay = useCallback(
    (withCountdown: boolean) => {
      controlsRef.current.clearHeld();
      if (boardWrapRef.current) gsap.killTweensOf(boardWrapRef.current);
      if (popupTimerRef.current) window.clearTimeout(popupTimerRef.current);
      setPopup(null);
      quadsThisGameRef.current = 0;
      unlockedThisGameRef.current = [];
      greyOutRef.current = 0;
      setResult(null);
      setOverlay(null);
      engine.startGame();
      if (withCountdown) {
        setCountdown(3);
        setScreen("countdown");
      } else {
        setScreen("playing");
      }
    },
    [engine],
  );

  const quitToMenu = useCallback(() => {
    controlsRef.current.clearHeld();
    engine.pause();
    setOverlay(null);
    setScreen("start");
  }, [engine]);

  const resetProgress = useCallback(() => {
    saveProgress(defaultProgress());
    window.location.reload();
  }, []);

  const best = progress.best;
  const snap = snapshot;
  const showBoard = screen !== "start";

  return (
    <div
      ref={rootRef}
      className="stackfall-root relative h-dvh overflow-hidden bg-night text-ink"
      data-calm={settings.calm || undefined}
    >
      {/* One animated background at a time, under a contrast overlay. Calm mode mounts none. */}
      {calmEffective ? (
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.16),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(53,224,255,0.10),transparent_55%)]" />
      ) : screen === "start" ? (
        <AuroraBackground />
      ) : screen === "over" ? (
        <FaultyTerminalBackground />
      ) : (
        <SquaresBackground />
      )}
      <div aria-hidden="true" className={`absolute inset-0 ${screen === "start" ? "bg-night/45" : "bg-night/65"}`} />

      <ClickSpark sparkColor="#35E0FF" sparkCount={10} sparkRadius={18} duration={450} className="h-full">
      <main className="relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col px-3 py-3 sm:px-4">
        {/* Mobile top bar */}
        {showBoard ? (
          <div data-panel className="mb-2 grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 lg:hidden">
            <HoldPanel hold={snap?.hold ?? null} canHold={snap?.canHold ?? true} pattern={settings.pattern} onHold={controls.hold} />
            <div className="glass flex min-w-28 flex-col items-center justify-center px-3 py-1.5">
              <span className="font-display text-lg leading-tight font-extrabold tabular-nums">{(snap?.score ?? 0).toLocaleString()}</span>
              <span className="text-[11px] text-muted tabular-nums">Lv {snap?.level ?? 1} · Best {best.toLocaleString()}</span>
            </div>
            <NextQueue next={snap?.next ?? []} pattern={settings.pattern} compact />
          </div>
        ) : null}

        <div className="flex min-h-0 flex-1 gap-4">
          {/* Desktop left column */}
          {showBoard ? (
            <div data-panel className="hidden w-44 flex-col gap-3 lg:flex xl:w-52">
              <HoldPanel hold={snap?.hold ?? null} canHold={snap?.canHold ?? true} pattern={settings.pattern} onHold={controls.hold} />
              {progress.best > 0 || progress.xp > 0 ? (
                <div className="glass px-4 py-3 text-sm text-muted">
                  <div className="flex items-baseline justify-between">
                    <span>Best</span>
                    <span className="font-display font-bold text-ink tabular-nums">{progress.best.toLocaleString()}</span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span>Rank</span>
                    <span className="font-display font-bold text-amber-neon">{rankForXp(progress.xp).name}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" aria-valuenow={Math.round(xpProgress(progress.xp).fraction * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Experience progress">
                    <div className="h-full rounded-full bg-gradient-to-r from-neon to-violet-neon" style={{ width: `${Math.round(xpProgress(progress.xp).fraction * 100)}%` }} />
                  </div>
                  <div className="mt-1 text-right text-[11px] tabular-nums">
                    Lv {xpProgress(progress.xp).level} · {xpProgress(progress.xp).intoLevel}/{xpProgress(progress.xp).needed} XP
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Board */}
          <div className="relative flex min-h-0 min-w-0 flex-1 items-stretch justify-center">
            <div
              ref={boardWrapRef}
              data-panel
              className={`glass relative w-full max-w-[520px] p-2 ${danger && screen === "playing" ? "border-danger/60 shadow-[0_0_0_1px_rgba(255,68,88,0.35),0_0_28px_rgba(255,68,88,0.25)]" : ""}`}
              style={{ aspectRatio: `${COLS} / ${VISIBLE_ROWS}` }}
            >
              <div ref={dangerRefEl} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 rounded-[16px] opacity-0 shadow-[inset_0_0_24px_rgba(255,68,88,0.55)]" />
              <div ref={flashRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 rounded-[16px] bg-white opacity-0" />
              <div ref={sweepRef} aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/3 -translate-x-[130%] bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent opacity-0" />
              <div ref={particleLayerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                {Array.from({ length: 28 }, (_, i) => (
                  <span
                    key={i}
                    ref={(el) => { particlePoolRef.current[i] = el; }}
                    className="absolute block h-2 w-2 rounded-full opacity-0"
                  />
                ))}
              </div>
              {popup ? (
                <div key={popup.id} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[38%] z-30 text-center">
                  <span className="font-display text-5xl font-black drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]" style={{ color: popup.color }}>
                    {popup.text}
                  </span>
                </div>
              ) : null}
              <Board
                engineRef={engineRef}
                pattern={settings.pattern}
                ghost={settings.ghost}
                calm={calmEffective}
                greyOutRef={greyOutRef}
                className="h-full w-full"
              />
              <button
                type="button"
                onClick={() => updateSettings({ muted: !settings.muted })}
                aria-label={settings.muted ? "Unmute sound" : "Mute sound"}
                aria-pressed={settings.muted}
                className="glass absolute top-3 left-3 z-20 flex h-12 w-12 items-center justify-center text-lg transition hover:-translate-y-0.5 active:scale-[0.96]"
              >
                <span aria-hidden="true" className={settings.muted ? "opacity-40 line-through" : undefined}>♪</span>
              </button>
              {screen === "playing" ? (
                <button
                  type="button"
                  onClick={pauseGame}
                  aria-label="Pause game"
                  className="glass absolute top-3 right-3 z-20 flex h-12 w-12 items-center justify-center font-display text-sm font-bold transition hover:-translate-y-0.5 active:scale-[0.96]"
                >
                  ❚❚
                </button>
              ) : null}
            </div>
          </div>

          {/* Desktop right column */}
          {showBoard ? (
            <div data-panel className="hidden w-44 flex-col gap-3 lg:flex xl:w-52">
              <NextQueue next={snap?.next ?? []} pattern={settings.pattern} />
              <StatsPanel
                score={snap?.score ?? 0}
                best={best}
                level={snap?.level ?? 1}
                lines={snap?.lines ?? 0}
                combo={snap?.combo ?? -1}
                timeMs={snap?.timeMs ?? 0}
              />
            </div>
          ) : null}
        </div>

        {/* Touch controls (small screens) */}
        {showBoard ? (
          <div className="flex justify-center lg:hidden">
            <TouchControls
              dirDown={controls.dirDown}
              dirUp={controls.dirUp}
              softDown={controls.softDown}
              softUp={controls.softUp}
              rotateCW={controls.rotateCW}
              rotateCCW={controls.rotateCCW}
              hardDrop={controls.hardDrop}
              hold={controls.hold}
            />
          </div>
        ) : null}
      </main>

      {/* Overlays */}
      {screen === "start" ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-night/55 p-4">
          <StartScreen
            calm={calmEffective}
            best={best}
            rankLabel={progress.xp > 0 ? rankForXp(progress.xp).name : null}
            goals={goalLabels}
            onPlay={() => startPlay(true)}
            onHowTo={() => setOverlay("howto")}
            onSettings={() => {
              setSettingsFrom("start");
              setOverlay("settings");
            }}
          />
        </div>
      ) : null}

      {screen === "countdown" ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-night/45" aria-live="polite">
          <span key={countdown} ref={countdownRef} className="font-display text-8xl font-black text-neon drop-shadow-[0_0_24px_rgba(53,224,255,0.6)]">
            {countdown === 0 ? "GO!" : countdown}
          </span>
        </div>
      ) : null}

      {screen === "paused" ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-night/70 p-4 backdrop-blur-[3px]">
          <PauseScreen
            onResume={resumeGame}
            onRestart={() => startPlay(false)}
            onSettings={() => {
              setSettingsFrom("pause");
              setOverlay("settings");
            }}
            onQuit={quitToMenu}
          />
        </div>
      ) : null}

      {screen === "over" && result ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-night/60 p-4">
          <GameOverScreen
            stats={result.stats}
            xpGained={result.xpGained}
            newBest={result.newBest}
            best={best}
            unlocks={result.unlocks}
            onRetry={() => startPlay(false)}
            onHome={quitToMenu}
          />
        </div>
      ) : null}

      {overlay === "howto" ? (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-night/70 p-4">
          <HowToScreen onClose={() => setOverlay(null)} />
        </div>
      ) : null}

      {overlay === "settings" ? (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-night/70 p-4">
          <SettingsScreen
            settings={settings}
            onChange={updateSettings}
            onResetProgress={resetProgress}
            onClose={() => setOverlay(null)}
            inGame={settingsFrom === "pause"}
          />
        </div>
      ) : null}

      </ClickSpark>

      <Toasts toasts={toasts} />

      <div className="sr-only" role="status" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}
