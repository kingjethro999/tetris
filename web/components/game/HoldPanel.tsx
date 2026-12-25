import type { PieceType } from "@/lib/game/types";
import { MiniPiece } from "./MiniPiece";

interface HoldPanelProps {
  hold: PieceType | null;
  canHold: boolean;
  pattern?: boolean;
  onHold?: () => void;
}

export function HoldPanel({ hold, canHold, pattern = false, onHold }: HoldPanelProps) {
  return (
    <button
      type="button"
      onClick={onHold}
      disabled={!canHold || !hold}
      aria-label={hold ? `Hold piece ${hold}. ${canHold ? "Press C to swap." : "Hold used this turn."}` : "Hold slot empty"}
      className="glass flex min-h-12 w-full flex-col items-center gap-1.5 px-3 py-2 text-left transition hover:-translate-y-0.5 disabled:cursor-default disabled:opacity-70 enabled:active:scale-[0.96]"
    >
      <span className="font-display text-[11px] font-bold tracking-[0.2em] text-muted uppercase">
        Hold <span className="text-ink/50 normal-case">[C]</span>
      </span>
      <span className="flex h-9 items-center justify-center">
        {hold ? (
          <MiniPiece type={hold} dimmed={!canHold} pattern={pattern} />
        ) : (
          <span className="text-xs text-muted">Empty</span>
        )}
      </span>
    </button>
  );
}
