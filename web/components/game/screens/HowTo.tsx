import { useFocusTrap } from "@/hooks/useFocusTrap";
import { ArcadeButton } from "./shared";

const ROWS: Array<[string, string]> = [
  ["Move", "← →  or tap ← → (hold to repeat)"],
  ["Soft drop", "↓"],
  ["Rotate", "↑ or X clockwise · Z counterclockwise"],
  ["Hard drop", "Space"],
  ["Hold piece", "C (once per piece)"],
  ["Pause", "P or Esc"],
];

export function HowToScreen({ onClose }: { onClose: () => void }) {
  const trapRef = useFocusTrap<HTMLDivElement>();
  return (
    <div ref={trapRef} className="glass flex w-full max-w-sm flex-col gap-4 p-5" role="dialog" aria-label="How to play">
      <h2 className="font-display text-xl font-extrabold">How to play</h2>
      <p className="text-sm leading-relaxed text-muted">
        Guide falling pieces into rows. A full row clears and scores; clearing several at
        once — or chaining clears on consecutive pieces — scores much more. Speed rises
        every 10 rows. The game ends when a new piece cannot spawn.
      </p>
      <table className="w-full text-sm">
        <tbody>
          {ROWS.map(([action, keys]) => (
            <tr key={action} className="border-t border-white/[0.07]">
              <td className="py-2 pr-3 font-semibold">{action}</td>
              <td className="py-2 text-right text-muted">{keys}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ArcadeButton variant="primary" onClick={onClose} autoFocus>Got it</ArcadeButton>
    </div>
  );
}
