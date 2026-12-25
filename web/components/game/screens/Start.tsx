import SplitText from "@/components/reactbits/SplitText";
import { ArcadeButton } from "./shared";

interface StartProps {
  best: number;
  rankLabel: string | null;
  goals: string[];
  calm?: boolean;
  onPlay: () => void;
  onHowTo: () => void;
  onSettings: () => void;
}

export function StartScreen({ best, rankLabel, goals, calm = false, onPlay, onHowTo, onSettings }: StartProps) {
  const titleClass = "font-display text-[clamp(2.75rem,11vw,5.5rem)] leading-none font-black tracking-tight";
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div>
        {calm ? (
          <h1 className={titleClass}>
            STACK<span className="text-neon">FALL</span>
          </h1>
        ) : (
          <h1 className={`${titleClass} flex justify-center`}>
            <SplitText tag="span" text="STACK" splitType="chars" className="text-ink"
              from={{ y: 44, opacity: 0, rotate: 5 }} to={{ y: 0, opacity: 1, rotate: 0 }}
              duration={0.65} ease="back.out(1.8)" threshold={0} rootMargin="-10% 0%" />
            <SplitText tag="span" text="FALL" splitType="chars" className="text-neon" delay={180}
              from={{ y: 44, opacity: 0, rotate: -5 }} to={{ y: 0, opacity: 1, rotate: 0 }}
              duration={0.65} ease="back.out(1.8)" threshold={0} rootMargin="-10% 0%" />
          </h1>
        )}
        <p className="mt-2 text-base text-muted">Stack fast. Clear rows. Chase your best.</p>
      </div>

      {best > 0 ? (
        <div className="glass flex items-center gap-6 px-5 py-2.5" aria-label="Your progress">
          <span className="text-sm text-muted">
            Best <span className="font-display font-bold text-ink tabular-nums">{best.toLocaleString()}</span>
          </span>
          {rankLabel ? (
            <span className="text-sm text-muted">
              Rank <span className="font-display font-bold text-amber-neon">{rankLabel}</span>
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex w-full max-w-xs flex-col gap-3">
        <ArcadeButton variant="primary" onClick={onPlay} autoFocus className="min-h-14 text-base">
          Play
        </ArcadeButton>
        <div className="flex gap-3">
          <ArcadeButton onClick={onHowTo} className="flex-1">How to play</ArcadeButton>
          <ArcadeButton onClick={onSettings} className="flex-1">Settings</ArcadeButton>
        </div>
      </div>

      {goals.length > 0 ? (
        <div className="glass w-full max-w-xs px-4 py-3 text-left">
          <div className="mb-1.5 text-[11px] font-bold tracking-[0.2em] text-muted uppercase">Daily goals</div>
          <ul className="flex flex-col gap-1 text-sm">
            {goals.map((goal) => (
              <li key={goal} className="flex gap-2">
                <span aria-hidden="true" className="text-neon">▸</span>
                <span>{goal}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="hidden text-xs text-muted sm:block">
        ← → move · ↓ soft drop · ↑/X rotate · Z back · Space drop · C hold · P pause
      </p>
      <p className="text-xs text-muted sm:hidden">Use the on-screen buttons — hold ← → to slide.</p>
    </div>
  );
}
