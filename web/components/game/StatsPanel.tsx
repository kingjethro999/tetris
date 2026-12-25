import type { ReactNode } from "react";
import CountUp from "@/components/reactbits/CountUp";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

interface StatsPanelProps {
  score: number;
  best: number;
  level: number;
  lines: number;
  combo: number;
  timeMs: number;
}

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">{label}</span>
      <span className="font-display text-base font-bold tabular-nums">{children}</span>
    </div>
  );
}

export function StatsPanel({ score, best, level, lines, combo, timeMs }: StatsPanelProps) {
  return (
    <SpotlightCard spotlightColor="rgba(53,224,255,0.16)" className="glass flex w-full flex-col gap-1.5 px-4 py-3">
      <div className="mb-1" aria-label="Game statistics">
        <div className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Score</div>
        <CountUp
          to={score}
          duration={0.45}
          separator=","
          trigger="load"
          className="font-display text-[28px] leading-none font-extrabold tabular-nums text-neon"
        />
        <div className="mt-1 text-xs text-muted tabular-nums">Best {best.toLocaleString()}</div>
      </div>
      <Stat label="Level">{level}</Stat>
      <Stat label="Rows">{lines}</Stat>
      <Stat label="Combo">{combo >= 0 ? `x${combo + 1}` : "—"}</Stat>
      <Stat label="Time">{formatTime(timeMs)}</Stat>
    </SpotlightCard>
  );
}
