import CountUp from "@/components/reactbits/CountUp";
import ShinyText from "@/components/reactbits/ShinyText";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import type { FinalStats } from "@/lib/game/types";
import { formatTime } from "../StatsPanel";
import { ArcadeButton } from "./shared";

interface GameOverProps {
  stats: FinalStats;
  xpGained: number;
  newBest: boolean;
  best: number;
  unlocks: string[];
  onRetry: () => void;
  onHome: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-muted">{label}</span>
      <span className="font-display font-bold tabular-nums">{value}</span>
    </div>
  );
}

export function GameOverScreen({ stats, xpGained, newBest, best, unlocks, onRetry, onHome }: GameOverProps) {
  const trapRef = useFocusTrap<HTMLDivElement>();
  return (
    <div ref={trapRef} data-gameover-card className="glass flex w-full max-w-sm flex-col gap-4 p-6" role="dialog" aria-label="Game over results">
      <div className="text-center">
        <h2 className="font-display text-3xl font-black tracking-tight">STACKED OUT</h2>
        {newBest ? (
          <ShinyText text="New high score!" color="#FFC247" shineColor="#FFF3D6" speed={1.6}
            className="mt-1 font-display text-sm font-bold" />
        ) : null}
        <CountUp
          to={stats.score}
          duration={1.1}
          separator=","
          trigger="load"
          className="mt-2 block font-display text-5xl font-black text-neon tabular-nums"
        />
        <div className="mt-1 text-xs text-muted tabular-nums">Best {Math.max(best, stats.score).toLocaleString()}</div>
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <Row label="Rows cleared" value={String(stats.lines)} />
        <Row label="Level reached" value={String(stats.level)} />
        <Row label="Best combo" value={`x${stats.bestCombo + 1}`} />
        <Row label="Pieces" value={String(stats.pieces)} />
        <Row label="Time" value={formatTime(stats.timeMs)} />
        <Row label="XP gained" value={`+${xpGained}`} />
      </div>
      {unlocks.length > 0 ? (
        <div>
          <div className="mb-1 text-[11px] font-bold tracking-[0.2em] text-muted uppercase">Unlocked</div>
          <ul className="flex flex-col gap-1 text-sm">
            {unlocks.map((u) => (
              <li key={u} className="flex gap-2">
                <span aria-hidden="true" className="text-amber-neon">★</span>
                <span>{u}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="flex gap-3">
        <ArcadeButton variant="primary" onClick={onRetry} autoFocus className="flex-1">Retry</ArcadeButton>
        <ArcadeButton onClick={onHome} className="flex-1">Home</ArcadeButton>
      </div>
    </div>
  );
}
