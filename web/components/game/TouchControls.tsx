"use client";

import type { PointerEvent, ReactNode } from "react";

interface TouchHandlers {
  dirDown: (direction: -1 | 1) => void;
  dirUp: (direction: -1 | 1) => void;
  softDown: () => void;
  softUp: () => void;
  rotateCW: () => void;
  rotateCCW: () => void;
  hardDrop: () => void;
  hold: () => void;
}

interface TouchButtonProps {
  label: string;
  onPointerDown?: () => void;
  onPointerUp?: () => void;
  onClick?: () => void;
  children: ReactNode;
  accent?: boolean;
}

function TouchButton({ label, onPointerDown, onPointerUp, onClick, children, accent = false }: TouchButtonProps) {
  const end = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onPointerUp?.();
  };
  return (
    <button
      type="button"
      aria-label={label}
      className={`flex h-14 min-w-12 flex-1 touch-none items-center justify-center rounded-xl border text-xl transition select-none focus-visible:outline-2 focus-visible:outline-neon active:scale-[0.96] ${
        accent
          ? "border-neon/50 bg-neon/15 text-neon"
          : "border-white/[0.12] bg-white/[0.06] text-ink backdrop-blur-md"
      }`}
      onPointerDown={(e) => {
        e.preventDefault();
        onPointerDown?.();
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={end}
      onContextMenu={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** Large phone controls; left/right hold to repeat through the same DAS timers as the keyboard. */
export function TouchControls(handlers: TouchHandlers) {
  return (
    <div className="flex w-full max-w-md flex-col gap-2 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" aria-label="Touch controls">
      <div className="flex gap-2">
        <TouchButton label="Hold piece" onClick={handlers.hold}>⇅</TouchButton>
        <TouchButton label="Rotate counterclockwise" onClick={handlers.rotateCCW}>⟲</TouchButton>
        <TouchButton label="Hard drop" accent onClick={handlers.hardDrop}>⤓</TouchButton>
        <TouchButton label="Rotate clockwise" onClick={handlers.rotateCW}>⟳</TouchButton>
      </div>
      <div className="flex gap-2">
        <TouchButton
          label="Move left (hold to repeat)"
          onPointerDown={() => handlers.dirDown(-1)}
          onPointerUp={() => handlers.dirUp(-1)}
        >
          ←
        </TouchButton>
        <TouchButton label="Soft drop" onPointerDown={handlers.softDown} onPointerUp={handlers.softUp}>
          ↓
        </TouchButton>
        <TouchButton
          label="Move right (hold to repeat)"
          onPointerDown={() => handlers.dirDown(1)}
          onPointerUp={() => handlers.dirUp(1)}
        >
          →
        </TouchButton>
      </div>
    </div>
  );
}
