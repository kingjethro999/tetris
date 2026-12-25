"use client";

import Aurora from "@/components/reactbits/Aurora";

export function AuroraBackground({ paused = false }: { paused?: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <Aurora
        colorStops={["#35E0FF", "#8B5CF6", "#FF4D9D"]}
        amplitude={1.15}
        blend={0.55}
        speed={0.65}
        opacity={0.55}
        paused={paused}
        mouseInteraction={false}
        className="h-full w-full"
      />
    </div>
  );
}
