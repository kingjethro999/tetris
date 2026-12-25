"use client";

import FaultyTerminal from "@/components/reactbits/FaultyTerminal";

/** Low-intensity glitch backdrop for the game-over screen. */
export function FaultyTerminalBackground({ paused = false }: { paused?: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden opacity-50">
      <FaultyTerminal
        scale={1.6}
        gridMul={[2, 1]}
        digitSize={1.4}
        timeScale={0.55}
        pause={paused}
        scanlineIntensity={0.55}
        glitchAmount={0.35}
        flickerAmount={0.25}
        noiseAmp={0.7}
        chromaticAberration={0.6}
        dither={false}
        tint="#8B5CF6"
        mouseReact={false}
        brightness={0.62}
        glow={0.5}
        vignette={0.45}
        clickEffect="none"
        pageLoadAnimation={false}
        dpr={1}
        className="h-full w-full"
      />
    </div>
  );
}
