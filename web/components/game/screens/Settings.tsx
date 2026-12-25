"use client";

import { useState } from "react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import type { Settings } from "@/lib/progress/storage";
import { ArcadeButton } from "./shared";

interface SettingsProps {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
  /** True when opened mid-game; closing returns to pause instead of the menu. */
  inGame: boolean;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-6 w-11 cursor-pointer appearance-none rounded-full border border-white/[0.2] bg-white/[0.08] transition checked:bg-neon/70 focus-visible:outline-2 focus-visible:outline-neon"
        style={{ backgroundImage: checked ? "radial-gradient(circle at 78% 50%, #0b0e1a 34%, transparent 36%)" : undefined }}
      />
    </label>
  );
}

function Slider({
  label, value, min, max, step, display, onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex min-h-12 flex-col justify-center gap-1 text-sm">
      <span className="flex items-baseline justify-between">
        <span>{label}</span>
        <span className="text-muted tabular-nums">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#35e0ff] focus-visible:outline-2 focus-visible:outline-neon"
      />
    </label>
  );
}

export function SettingsScreen({ settings, onChange, onResetProgress, onClose, inGame }: SettingsProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const trapRef = useFocusTrap<HTMLDivElement>();
  return (
    <div ref={trapRef} className="glass flex max-h-full w-full max-w-sm flex-col gap-1 overflow-y-auto p-5" role="dialog" aria-label="Settings">
      <h2 className="mb-2 font-display text-xl font-extrabold">Settings</h2>
      <Toggle label="Mute all sound" checked={settings.muted} onChange={(v) => onChange({ muted: v })} />
      <Slider label="Effects volume" value={settings.sfxVolume} min={0} max={1} step={0.05}
        display={`${Math.round(settings.sfxVolume * 100)}%`} onChange={(v) => onChange({ sfxVolume: v })} />
      <Slider label="Music volume" value={settings.musicVolume} min={0} max={1} step={0.05}
        display={`${Math.round(settings.musicVolume * 100)}%`} onChange={(v) => onChange({ musicVolume: v })} />
      <Toggle label="Calm mode (no shake, flashes or background motion)" checked={settings.calm}
        onChange={(v) => onChange({ calm: v })} />
      <Toggle label="Ghost piece" checked={settings.ghost} onChange={(v) => onChange({ ghost: v })} />
      <Toggle label="Letter patterns on blocks" checked={settings.pattern} onChange={(v) => onChange({ pattern: v })} />
      <Slider label="Repeat delay" value={settings.dasMs} min={80} max={400} step={10}
        display={`${settings.dasMs} ms`} onChange={(v) => onChange({ dasMs: v })} />
      <Slider label="Repeat speed" value={settings.arrMs} min={20} max={150} step={5}
        display={`${settings.arrMs} ms`} onChange={(v) => onChange({ arrMs: v })} />

      {confirmReset ? (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3">
          <p className="text-sm">Erase best score, XP and achievements? This cannot be undone.</p>
          <div className="flex gap-2">
            <ArcadeButton className="flex-1" onClick={() => { onResetProgress(); setConfirmReset(false); }}>
              Yes, erase
            </ArcadeButton>
            <ArcadeButton variant="primary" className="flex-1" onClick={() => setConfirmReset(false)} autoFocus>
              Keep my progress
            </ArcadeButton>
          </div>
        </div>
      ) : (
        <ArcadeButton className="mt-3" onClick={() => setConfirmReset(true)}>Reset progress</ArcadeButton>
      )}
      <ArcadeButton variant="primary" onClick={onClose} className="mt-2" autoFocus={!confirmReset}>
        {inGame ? "Back to pause" : "Done"}
      </ArcadeButton>
    </div>
  );
}
