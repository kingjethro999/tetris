"use client";

import { useEffect, useRef, useState } from "react";
import type { Engine } from "@/lib/game/engine";
import type { EngineSnapshot } from "@/lib/game/types";

export interface GameLoopOptions {
  /** Called every frame with the rAF timestamp (DAS auto-repeat ticks here). */
  onTick?: (now: number) => void;
  onSnapshot?: (snapshot: EngineSnapshot) => void;
  /** When false, frames still render but the engine does not advance (countdown, menus). */
  enabled?: () => boolean;
}

function signature(s: EngineSnapshot): string {
  return [
    s.status, s.score, s.lines, s.level, s.combo, s.pieces,
    Math.floor(s.timeMs / 1000), s.hold, s.canHold, s.next.join(""),
    s.active?.type ?? "", s.clearingRows.join(","),
  ].join("|");
}

/**
 * requestAnimationFrame driver: clamps frame delta to 100ms, advances the
 * engine, and publishes a snapshot into React state only when a panel
 * value actually changed (never setState per frame).
 */
export function useGameLoop(engine: Engine | null, options: GameLoopOptions = {}) {
  const [snapshot, setSnapshot] = useState<EngineSnapshot | null>(null);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    if (!engine) return;
    let raf = 0;
    let last = performance.now();
    let lastSignature = "";

    const publish = () => {
      const snap = engine.snapshot();
      const sig = signature(snap);
      if (sig !== lastSignature) {
        lastSignature = sig;
        setSnapshot(snap);
        optionsRef.current.onSnapshot?.(snap);
      }
    };
    publish();

    const frame = (now: number) => {
      const dt = Math.min(Math.max(now - last, 0), 100);
      last = now;
      if (optionsRef.current.enabled?.() ?? true) engine.update(dt);
      optionsRef.current.onTick?.(now);
      publish();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [engine]);

  return snapshot;
}
