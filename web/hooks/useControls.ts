"use client";

import { useCallback, useEffect, useRef } from "react";
import type { Engine } from "@/lib/game/engine";

export interface ControlsOptions {
  /** Gameplay input is only accepted while active (playing state). */
  isActive: () => boolean;
  onPauseToggle: () => void;
  dasDelayMs?: number;
  arrMs?: number;
}

const GAME_KEYS = new Set([
  "ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " ",
]);

/**
 * Keyboard + touch input with our own DAS timers (170ms delay, 50ms repeat
 * by default), never the OS key repeat. The shell calls tick(now) from its
 * frame loop so repeats share the loop's clock.
 */
export function useControls(engine: Engine | null, options: ControlsOptions) {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  const held = useRef<{ dir: -1 | 0 | 1; nextRepeatAt: number }>({ dir: 0, nextRepeatAt: 0 });
  const softHeld = useRef(false);

  const clearHeld = useCallback(() => {
    held.current.dir = 0;
    softHeld.current = false;
    engine?.setSoftDrop(false);
  }, [engine]);

  const dirDown = useCallback(
    (direction: -1 | 1) => {
      if (!engine || !optionsRef.current.isActive()) return;
      engine.move(direction);
      held.current = { dir: direction, nextRepeatAt: performance.now() + (optionsRef.current.dasDelayMs ?? 170) };
    },
    [engine],
  );

  const dirUp = useCallback(
    (direction: -1 | 1) => {
      if (held.current.dir === direction) held.current.dir = 0;
    },
    [],
  );

  const softDown = useCallback(() => {
    if (!engine || !optionsRef.current.isActive()) return;
    softHeld.current = true;
    engine.setSoftDrop(true);
  }, [engine]);

  const softUp = useCallback(() => {
    softHeld.current = false;
    engine?.setSoftDrop(false);
  }, [engine]);

  const rotateCW = useCallback(() => {
    if (engine && optionsRef.current.isActive()) engine.rotate(1);
  }, [engine]);

  const rotateCCW = useCallback(() => {
    if (engine && optionsRef.current.isActive()) engine.rotate(-1);
  }, [engine]);

  const hardDrop = useCallback(() => {
    if (engine && optionsRef.current.isActive()) engine.hardDrop();
  }, [engine]);

  const hold = useCallback(() => {
    if (engine && optionsRef.current.isActive()) engine.hold();
  }, [engine]);

  /** Frame-loop tick: drives DAS repeats on the loop clock. */
  const tick = useCallback(
    (now: number) => {
      if (!engine || !optionsRef.current.isActive()) return;
      const h = held.current;
      if (h.dir !== 0 && now >= h.nextRepeatAt) {
        engine.move(h.dir);
        h.nextRepeatAt = now + (optionsRef.current.arrMs ?? 50);
      }
    },
    [engine],
  );

  useEffect(() => {
    if (!engine) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const active = optionsRef.current.isActive();
      if (active && GAME_KEYS.has(e.key)) e.preventDefault();
      if (e.repeat) return;
      switch (e.key) {
        case "ArrowLeft":
          dirDown(-1);
          break;
        case "ArrowRight":
          dirDown(1);
          break;
        case "ArrowDown":
          softDown();
          break;
        case "ArrowUp":
        case "x":
        case "X":
          rotateCW();
          break;
        case "z":
        case "Z":
          rotateCCW();
          break;
        case " ":
          if (active) hardDrop();
          break;
        case "c":
        case "C":
          hold();
          break;
        case "Shift":
          hold();
          break;
        case "p":
        case "P":
        case "Escape":
          optionsRef.current.onPauseToggle();
          break;
        default:
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowLeft":
          dirUp(-1);
          break;
        case "ArrowRight":
          dirUp(1);
          break;
        case "ArrowDown":
          softUp();
          break;
        default:
          break;
      }
    };

    const onBlur = () => clearHeld();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      clearHeld();
    };
  }, [engine, dirDown, dirUp, softDown, softUp, rotateCW, rotateCCW, hardDrop, hold, clearHeld]);

  return { tick, clearHeld, dirDown, dirUp, softDown, softUp, rotateCW, rotateCCW, hardDrop, hold };
}
