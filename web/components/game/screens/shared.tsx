import { gsap } from "gsap";
import { useRef, type ButtonHTMLAttributes, ReactNode } from "react";

interface ArcadeButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost";
  children: ReactNode;
}

export function ArcadeButton({ variant = "ghost", className = "", children, onPointerDown, onPointerUp, onPointerLeave, ...rest }: ArcadeButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const base =
    "flex min-h-12 items-center justify-center rounded-xl px-5 font-display text-sm font-bold tracking-wide transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-neon disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0";
  const styles =
    variant === "primary"
      ? "bg-neon text-night shadow-[0_0_24px_rgba(53,224,255,0.45)] hover:bg-neon/90"
      : "border border-white/[0.14] bg-white/[0.06] text-ink backdrop-blur-md hover:bg-white/[0.1]";
  return (
    <button
      ref={ref}
      type="button"
      className={`${base} ${styles} ${className}`}
      onPointerDown={(e) => {
        if (ref.current && !rest.disabled) gsap.to(ref.current, { scale: 0.96, duration: 0.1, ease: "power2.out" });
        onPointerDown?.(e);
      }}
      onPointerUp={(e) => {
        if (ref.current) gsap.to(ref.current, { scale: 1, duration: 0.12, ease: "power2.out" });
        onPointerUp?.(e);
      }}
      onPointerLeave={(e) => {
        if (ref.current) gsap.to(ref.current, { scale: 1, duration: 0.12, ease: "power2.out" });
        onPointerLeave?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
