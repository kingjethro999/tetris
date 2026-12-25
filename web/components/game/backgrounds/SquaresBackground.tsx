"use client";

import AcidSquares from "@/components/reactbits/AcidSquares";

/** Dim, slow gameplay backdrop so the board keeps full contrast. */
export function SquaresBackground({ paused = false }: { paused?: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden opacity-45">
      <AcidSquares
        color="#141B33"
        accentColor="#23315E"
        secondaryColor="#8B5CF6"
        tileSize={56}
        gap={3}
        speed={0.25}
        brightness={0.7}
        opacity={0.5}
        paused={paused}
        mouseInteraction={false}
        hoverEffect="none"
        pulseOnClick={false}
        className="h-full w-full"
      />
    </div>
  );
}
