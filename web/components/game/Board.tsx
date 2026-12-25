"use client";

import { useEffect, useRef, type RefObject } from "react";
import { absoluteCells } from "@/lib/game/board";
import { COLS, HIDDEN_ROWS, VISIBLE_ROWS } from "@/lib/game/constants";
import type { Engine } from "@/lib/game/engine";
import { PIECES } from "@/lib/game/pieces";
import type { PieceType } from "@/lib/game/types";

export interface BoardViewOptions {
  pattern: boolean;
  ghost: boolean;
  calm: boolean;
  /** 0..1 animated by GSAP on game over; rows grey from the bottom up. */
  greyOut: number;
  /** White lock-flash cells fading over ~80ms after a piece locks. */
  flashCells?: Array<{ x: number; y: number }>;
  flashAlpha?: number;
}

function shade(hex: string, factor: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  type: PieceType,
  mode: "solid" | "ghost" | "flash" | "grey",
  pattern: boolean,
): void {
  const pad = Math.max(1, size * 0.045);
  const px = x * size + pad;
  const py = y * size + pad;
  const w = size - pad * 2;
  const radius = Math.max(2, size * 0.16);
  ctx.beginPath();
  ctx.roundRect(px, py, w, w, radius);

  if (mode === "ghost") {
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fill();
    ctx.strokeStyle = PIECES[type].color;
    ctx.lineWidth = Math.max(1.5, size * 0.06);
    ctx.stroke();
    return;
  }

  if (mode === "flash") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    return;
  }

  const base = mode === "grey" ? "#596178" : PIECES[type].color;
  const gradient = ctx.createLinearGradient(px, py, px, py + w);
  gradient.addColorStop(0, shade(base, 1.28));
  gradient.addColorStop(0.45, base);
  gradient.addColorStop(1, shade(base, 0.62));
  ctx.fillStyle = gradient;
  ctx.fill();

  // Soft inner glow along the top edge (the bevel highlight).
  ctx.beginPath();
  ctx.roundRect(px + w * 0.14, py + w * 0.08, w * 0.72, w * 0.3, radius * 0.7);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(px, py, w, w, radius);
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();

  if (pattern) {
    ctx.fillStyle = "rgba(6,8,16,0.72)";
    ctx.font = `700 ${Math.round(size * 0.52)}px Orbitron, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(PIECES[type].glyph, px + w / 2, py + w / 2 + 1);
  }
}

/** Draws the current engine state. Called every frame by Board's own rAF, never via React state. */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  engine: Engine,
  view: BoardViewOptions,
  now: number,
): void {
  ctx.clearRect(0, 0, width, height);
  const size = Math.floor(Math.min(width / COLS, height / VISIBLE_ROWS));
  if (size <= 0) return;
  const ox = Math.floor((width - size * COLS) / 2);
  const oy = Math.floor((height - size * VISIBLE_ROWS) / 2);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.fillStyle = "rgba(8,11,22,0.78)";
  ctx.beginPath();
  ctx.roundRect(0, 0, size * COLS, size * VISIBLE_ROWS, 10);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < COLS; x++) {
    ctx.moveTo(x * size + 0.5, 0);
    ctx.lineTo(x * size + 0.5, size * VISIBLE_ROWS);
  }
  for (let y = 1; y < VISIBLE_ROWS; y++) {
    ctx.moveTo(0, y * size + 0.5);
    ctx.lineTo(size * COLS, y * size + 0.5);
  }
  ctx.stroke();

  const greyRows = Math.round(view.greyOut * VISIBLE_ROWS);
  const clearing = new Set(engine.snapshot().clearingRows);
  const flashAlpha = view.calm ? 0.55 : 0.45 + 0.4 * Math.sin(now / 60);

  for (let visY = 0; visY < VISIBLE_ROWS; visY++) {
    const absY = visY + HIDDEN_ROWS;
    for (let x = 0; x < COLS; x++) {
      const cell = engine.board[absY][x];
      if (!cell) continue;
      if (clearing.has(absY)) {
        drawCell(ctx, x, visY, size, cell, "flash", view.pattern);
        ctx.globalAlpha = flashAlpha;
        drawCell(ctx, x, visY, size, cell, "flash", view.pattern);
        ctx.globalAlpha = 1;
      } else {
        const grey = visY >= VISIBLE_ROWS - greyRows;
        drawCell(ctx, x, visY, size, cell, grey ? "grey" : "solid", view.pattern);
      }
    }
  }

  if (view.flashCells && view.flashAlpha && view.flashAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = view.flashAlpha;
    for (const c of view.flashCells) {
      if (c.y >= HIDDEN_ROWS) drawCell(ctx, c.x, c.y - HIDDEN_ROWS, size, "T", "flash", false);
    }
    ctx.restore();
  }

  if (engine.active && engine.status !== "over") {
    const ghostY = engine.ghostY();
    if (view.ghost && ghostY !== engine.active.y) {
      const ghost = { ...engine.active, y: ghostY };
      for (const c of absoluteCells(ghost)) {
        if (c.y >= HIDDEN_ROWS) drawCell(ctx, c.x, c.y - HIDDEN_ROWS, size, ghost.type, "ghost", false);
      }
    }
    for (const c of absoluteCells(engine.active)) {
      if (c.y >= HIDDEN_ROWS) {
        drawCell(ctx, c.x, c.y - HIDDEN_ROWS, size, engine.active.type, "solid", view.pattern);
      }
    }
  }
  ctx.restore();
}

interface BoardProps {
  engineRef: RefObject<Engine | null>;
  pattern: boolean;
  ghost: boolean;
  calm: boolean;
  greyOutRef?: RefObject<number>;
  className?: string;
}

export function Board({ engineRef, pattern, ghost, calm, greyOutRef, className }: BoardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef({ pattern, ghost, calm });
  const flashRef = useRef<{ cells: Array<{ x: number; y: number }>; at: number } | null>(null);
  useEffect(() => {
    viewRef.current = { pattern, ghost, calm };
  });

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    return engine.subscribe((event) => {
      if (event.type === "lock") {
        flashRef.current = { cells: event.cells, at: performance.now() };
      }
    });
  }, [engineRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const frame = (now: number) => {
      const engine = engineRef.current;
      if (engine && width > 0) {
        const flash = flashRef.current;
        const flashAlpha = flash ? Math.max(0, 1 - (now - flash.at) / 90) : 0;
        drawScene(ctx, width, height, engine, {
          ...viewRef.current,
          greyOut: greyOutRef?.current ?? 0,
          flashCells: flashAlpha > 0 ? flash!.cells : undefined,
          flashAlpha,
        }, now);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [engineRef, greyOutRef]);

  return <canvas ref={canvasRef} className={className} aria-label="Stackfall board" role="img" />;
}
