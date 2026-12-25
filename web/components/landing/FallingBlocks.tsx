"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { useRef } from "react";
import { MiniPiece } from "@/components/game/MiniPiece";
import { seededRng } from "@/lib/game/bag";
import { PIECE_TYPES } from "@/lib/game/pieces";
import type { PieceType } from "@/lib/game/types";

gsap.registerPlugin(useGSAP);

interface BlockSpec {
  type: PieceType;
  leftPct: number;
  cell: number;
  depth: number;
  extraHiddenOnMobile: boolean;
}

// Deterministic layout (seeded) so server and first client render agree.
function buildSpecs(): BlockSpec[] {
  const rng = seededRng(20261225);
  const types = [...PIECE_TYPES];
  const specs: BlockSpec[] = [];
  for (let i = 0; i < 14; i++) {
    const type = types[Math.floor(rng() * types.length)];
    const leftSide = i < 7;
    specs.push({
      type,
      leftPct: leftSide ? 1 + rng() * 15 : 80 + rng() * 17,
      cell: 10 + Math.floor(rng() * 6),
      depth: 0.4 + rng() * 0.9,
      extraHiddenOnMobile: i >= 6,
    });
  }
  return specs;
}

const SPECS = buildSpecs();

/**
 * Decorative tetrominoes drifting down the page edges (never over text).
 * Desktop-only pointer parallax; clicking a block bursts it back to the top.
 */
export function FallingBlocks({ calm = false }: { calm?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container || calm) return;
      const mm = gsap.matchMedia();

      const startFall = (el: Element) => {
        const distance = container.clientHeight + 340;
        const duration = gsap.utils.random(10, 18);
        const fall = gsap.fromTo(el, { y: -190 }, { y: distance, duration, ease: "none", repeat: -1 });
        fall.progress(gsap.utils.random(0, 0.85));
        gsap.to(el, { rotation: gsap.utils.random(70, 160) * (Math.random() > 0.5 ? 1 : -1), duration: duration / 2, ease: "sine.inOut", repeat: -1, yoyo: true });
        return fall;
      };

      const blocks = gsap.utils.toArray<HTMLElement>("[data-block]", container);
      const falls = blocks.map((el) => startFall(el));

      const onPointerMove = (e: PointerEvent) => {
        const center = window.innerWidth / 2;
        const offset = (e.clientX - center) / center;
        for (const el of blocks) {
          const depth = Number(el.dataset.depth ?? 0.6);
          gsap.to(el, { x: offset * 26 * depth, duration: 0.9, ease: "power2.out", overwrite: "auto" });
        }
      };

      const burst = (el: HTMLElement, index: number) => {
        gsap.killTweensOf(el);
        falls[index]?.kill();
        gsap.timeline()
          .to(el, { scale: 1.55, opacity: 0, duration: 0.22, ease: "power2.out" })
          .set(el, { y: -190, x: 0, scale: 1, opacity: 1, rotation: gsap.utils.random(-24, 24) })
          .add(() => { falls[index] = startFall(el); });
      };

      const cleanups: Array<() => void> = [];
      blocks.forEach((el, i) => {
        const handler = () => burst(el, i);
        el.addEventListener("pointerdown", handler);
        cleanups.push(() => el.removeEventListener("pointerdown", handler));
      });

      mm.add("(min-width: 1024px)", () => {
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        return () => window.removeEventListener("pointermove", onPointerMove);
      });

      const onVisibility = () => {
        if (document.hidden) gsap.globalTimeline.pause();
        else gsap.globalTimeline.resume();
      };
      document.addEventListener("visibilitychange", onVisibility);
      cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

      return () => {
        mm.revert();
        cleanups.forEach((fn) => fn());
      };
    },
    { scope: containerRef, dependencies: [calm] },
  );

  return (
    <div ref={containerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {SPECS.map((spec, i) => (
        <div
          key={i}
          data-block
          data-depth={spec.depth}
          className={`pointer-events-auto absolute top-0 cursor-pointer touch-none select-none ${spec.extraHiddenOnMobile ? "hidden sm:block" : ""}`}
          style={{ left: `${spec.leftPct}%`, filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.45))" }}
        >
          <MiniPiece type={spec.type} cell={spec.cell} />
        </div>
      ))}
    </div>
  );
}
