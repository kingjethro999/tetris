export interface Toast {
  id: number;
  title: string;
  description?: string;
}

/** Unlock/goal popups stacked clear of the board (top-right, pointer-transparent). */
export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-40 flex w-64 flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="glass translate-y-0 px-4 py-3 opacity-100 shadow-[0_8px_30px_rgba(0,0,0,0.45)] transition-all duration-500"
        >
          <div className="font-display text-xs font-extrabold tracking-wide text-amber-neon uppercase">
            {toast.title}
          </div>
          {toast.description ? <div className="mt-0.5 text-sm">{toast.description}</div> : null}
        </div>
      ))}
    </div>
  );
}
