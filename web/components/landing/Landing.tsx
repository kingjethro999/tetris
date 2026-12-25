"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import ClickSpark from "@/components/reactbits/ClickSpark";
import ShinyText from "@/components/reactbits/ShinyText";
import SplitText from "@/components/reactbits/SplitText";
import { useProgress } from "@/hooks/useProgress";
import { rankForXp } from "@/lib/progress/progression";
import { FallingBlocks } from "./FallingBlocks";

gsap.registerPlugin(useGSAP);

const AuroraBackground = dynamic(
  () => import("@/components/game/backgrounds/AuroraBackground").then((m) => m.AuroraBackground),
  { ssr: false },
);

export function Landing() {
  const rootRef = useRef<HTMLElement>(null);
  const playRef = useRef<HTMLAnchorElement>(null);
  const { data: progress } = useProgress();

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

  useGSAP(
    () => {
      if (prefersReduced) return;
      const mm = gsap.matchMedia();
      mm.add(
        {
          isDesktop: "(min-width: 1024px)",
          isMotionOK: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const { isMotionOK } = context.conditions as { isDesktop?: boolean; isMotionOK?: boolean };
          if (!isMotionOK) return;
          const timeline = gsap.timeline({ defaults: { ease: "back.out(1.4)" } });
          timeline
            .fromTo("[data-landing-fade]", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.12 }, 0.55);
          if (playRef.current) {
            gsap.to(playRef.current, {
              scale: 1.03,
              duration: 1.1,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
              delay: 1.35,
            });
          }
          return () => { timeline.kill(); };
        },
      );
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [prefersReduced] },
  );

  const titleClass = "font-display text-[clamp(2.5rem,11vw,7rem)] leading-none font-black tracking-tight";

  return (
    <main ref={rootRef} className="stackfall-root relative flex h-dvh flex-col overflow-hidden bg-night text-ink">
      {prefersReduced ? (
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.18),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(53,224,255,0.12),transparent_55%)]" />
      ) : (
        <AuroraBackground />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-night/45" />
      <FallingBlocks calm={prefersReduced} />

      <ClickSpark sparkColor="#35E0FF" sparkCount={10} sparkRadius={18} duration={450} className="absolute inset-0 z-10">
        <div className="pointer-events-none flex h-full flex-col items-center justify-center gap-5 px-4 text-center">
          <div>
            {prefersReduced ? (
              <h1 className={titleClass}>
                STACK<span className="text-neon">FALL</span>
              </h1>
            ) : (
              <h1 className={`${titleClass} flex justify-center`}>
                <SplitText tag="span" text="STACK" splitType="chars" className="text-ink"
                  from={{ y: 60, opacity: 0, rotate: 6 }} to={{ y: 0, opacity: 1, rotate: 0 }}
                  duration={0.7} ease="back.out(1.9)" threshold={0} rootMargin="-10% 0%" />
                <SplitText tag="span" text="FALL" splitType="chars" className="text-neon" delay={200}
                  from={{ y: 60, opacity: 0, rotate: -6 }} to={{ y: 0, opacity: 1, rotate: 0 }}
                  duration={0.7} ease="back.out(1.9)" threshold={0} rootMargin="-10% 0%" />
              </h1>
            )}
            <p data-landing-fade className="mt-3 text-base text-ink/85 sm:text-lg">
              Stack fast. Clear rows. Chase your best.
            </p>
          </div>

          {progress.best > 0 || progress.xp > 0 ? (
            <div data-landing-fade className="glass flex items-center gap-5 px-5 py-2 text-sm text-muted" aria-label="Your progress">
              {progress.best > 0 ? (
                <span>Best <span className="font-display font-bold text-ink tabular-nums">{progress.best.toLocaleString()}</span></span>
              ) : null}
              {progress.xp > 0 ? (
                <span>Rank <span className="font-display font-bold text-amber-neon">{rankForXp(progress.xp).name}</span></span>
              ) : null}
            </div>
          ) : null}

          <div data-landing-fade className="pointer-events-auto">
            <Link
              ref={playRef}
              href="/play"
              className="flex min-h-14 items-center justify-center rounded-2xl bg-neon px-12 font-display text-xl font-black tracking-wide text-night shadow-[0_0_36px_rgba(53,224,255,0.5)] transition hover:-translate-y-1 hover:rotate-[-1deg] focus-visible:outline-2 focus-visible:outline-neon active:scale-[0.96]"
            >
              <ShinyText text="Play" color="#0B0E1A" shineColor="#FFFFFF" speed={1.8} disabled={prefersReduced} />
            </Link>
          </div>

          <p data-landing-fade className="hidden max-w-md text-xs text-muted sm:block">
            ← → move · ↓ soft drop · ↑/X rotate · Z back · Space hard drop · C hold · P pause
          </p>
          <p data-landing-fade className="text-xs text-muted sm:hidden">
            Tap Play, then use the big on-screen buttons — hold ← → to slide.
          </p>
        </div>
      </ClickSpark>
    </main>
  );
}
