"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import ClickSpark from "@/components/reactbits/ClickSpark";

const AuroraBackground = dynamic(() => import("./backgrounds/AuroraBackground").then((m) => m.AuroraBackground), { ssr: false });
const SquaresBackground = dynamic(() => import("./backgrounds/SquaresBackground").then((m) => m.SquaresBackground), { ssr: false });
const FaultyTerminalBackground = dynamic(() => import("./backgrounds/FaultyTerminalBackground").then((m) => m.FaultyTerminalBackground), { ssr: false });
import { useControls } from "@/hooks/useControls";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useProgress } from "@/hooks/useProgress";
import { useSettings } from "@/hooks/useSettings";
import { COLS, HIDDEN_ROWS, VISIBLE_ROWS } from "@/lib/game/constants";
import { Engine } from "@/lib/game/engine";
import { defaultProgress, saveProgress } from "@/lib/progress/storage";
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
  const { data: progress, recordGame } = useProgress();

  const [screen, setScreen] = useState<Screen>("start");
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [settingsFrom, setSettingsFrom] = useState<"start" | "pause">("start");
  const [countdown, setCountdown] = useState(3);
  const [result, setResult] = useState<Result | null>(null);
  const [danger, setDanger] = useState(false);
  const [announce, setAnnounce] = useState("");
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

  // Engine events: results, announcements, input cleanup. Audio/GSAP/progression listeners
  // attach here in later steps without ever mutating engine state.
  useEffect(() => {
    return engine.subscribe((event) => {
      if (event.type === "gameOver") {
        const summary = recordGame(event.stats.score);
        setResult({ stats: event.stats, ...summary, unlocks: [] });
        setAnnounce(`Game over. Score ${event.stats.score.toLocaleString()}. Level ${event.stats.level}.`);
        controlsRef.current.clearHeld();
        setScreen("over");
      } else if (event.type === "levelUp") {
        setAnnounce(`Level ${event.level}.`);
      }
    });
  }, [engine, recordGame]);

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
      if (document.hidden) pauseGame();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [pauseGame]);

  const startPlay = useCallback(
    (withCountdown: boolean) => {
      controlsRef.current.clearHeld();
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
  const calmEffective = settings.calm || prefersReduced;

  return (
    <div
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
          <div className="mb-2 grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 lg:hidden">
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
            <div className="hidden w-44 flex-col gap-3 lg:flex xl:w-52">
              <HoldPanel hold={snap?.hold ?? null} canHold={snap?.canHold ?? true} pattern={settings.pattern} onHold={controls.hold} />
              {progress.best > 0 ? (
                <div className="glass px-4 py-3 text-sm text-muted">
                  Best <span className="font-display font-bold text-ink tabular-nums">{progress.best.toLocaleString()}</span>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Board */}
          <div className="relative flex min-h-0 min-w-0 flex-1 items-stretch justify-center">
            <div
              className={`glass relative w-full max-w-[520px] p-2 ${danger && screen === "playing" ? "border-danger/60 shadow-[0_0_0_1px_rgba(255,68,88,0.35),0_0_28px_rgba(255,68,88,0.25)]" : ""}`}
              style={{ aspectRatio: `${COLS} / ${VISIBLE_ROWS}` }}
            >
              <Board
                engineRef={engineRef}
                pattern={settings.pattern}
                ghost={settings.ghost}
                calm={calmEffective}
                greyOutRef={greyOutRef}
                className="h-full w-full"
              />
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
            <div className="hidden w-44 flex-col gap-3 lg:flex xl:w-52">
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
            rankLabel={null}
            goals={[]}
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
          <span key={countdown} className="font-display text-8xl font-black text-neon drop-shadow-[0_0_24px_rgba(53,224,255,0.6)]">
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

      <div className="sr-only" role="status" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}
