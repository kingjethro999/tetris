import { cellsOf, PIECES } from "@/lib/game/pieces";
import type { PieceType } from "@/lib/game/types";

interface MiniPieceProps {
  type: PieceType;
  /** Cell size in px. */
  cell?: number;
  dimmed?: boolean;
  pattern?: boolean;
}

/** Tiny static render of a piece for hold/next panels (DOM blocks, four cells). */
export function MiniPiece({ type, cell = 14, dimmed = false, pattern = false }: MiniPieceProps) {
  const cells = cellsOf(type, 0);
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  const width = (Math.max(...cells.map(([x]) => x)) - minX + 1) * cell;
  const height = (Math.max(...cells.map(([, y]) => y)) - minY + 1) * cell;
  const color = PIECES[type].color;

  return (
    <div
      className="relative"
      style={{ width, height, opacity: dimmed ? 0.35 : 1 }}
      aria-hidden="true"
    >
      {cells.map(([cx, cy], i) => (
        <div
          key={i}
          className="absolute flex items-center justify-center rounded-[3px]"
          style={{
            left: (cx - minX) * cell + 1,
            top: (cy - minY) * cell + 1,
            width: cell - 2,
            height: cell - 2,
            background: `linear-gradient(180deg, ${color} 0%, ${color} 55%, rgba(0,0,0,0.35) 130%)`,
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
            color: "rgba(6,8,16,0.75)",
            fontSize: cell * 0.62,
          }}
        >
          {pattern ? PIECES[type].glyph : null}
        </div>
      ))}
    </div>
  );
}
