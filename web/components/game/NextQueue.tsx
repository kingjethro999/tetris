import type { PieceType } from "@/lib/game/types";
import { MiniPiece } from "./MiniPiece";

interface NextQueueProps {
  next: PieceType[];
  pattern?: boolean;
  compact?: boolean;
}

export function NextQueue({ next, pattern = false, compact = false }: NextQueueProps) {
  const shown = next.slice(0, 3);
  return (
    <div className="glass flex w-full flex-col items-center gap-1.5 px-3 py-2">
      <span className="font-display text-[11px] font-bold tracking-[0.2em] text-muted uppercase">
        Next
      </span>
      {shown.map((type, i) => (
        <div key={`${type}-${i}`} className="flex h-9 items-center justify-center" style={{ opacity: 1 - i * 0.22 }}>
          <MiniPiece type={type} cell={compact ? 11 : 14} pattern={pattern} />
        </div>
      ))}
      {shown.length === 0 ? <span className="py-3 text-xs text-muted">—</span> : null}
    </div>
  );
}
