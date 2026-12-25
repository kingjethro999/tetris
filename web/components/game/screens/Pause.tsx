import { ArcadeButton } from "./shared";

interface PauseProps {
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onQuit: () => void;
}

export function PauseScreen({ onResume, onRestart, onSettings, onQuit }: PauseProps) {
  return (
    <div className="glass flex w-full max-w-xs flex-col items-stretch gap-3 p-5">
      <h2 className="mb-1 text-center font-display text-2xl font-extrabold">Paused</h2>
      <ArcadeButton variant="primary" onClick={onResume} autoFocus>Resume</ArcadeButton>
      <ArcadeButton onClick={onRestart}>Restart</ArcadeButton>
      <ArcadeButton onClick={onSettings}>Settings</ArcadeButton>
      <ArcadeButton onClick={onQuit}>Quit to menu</ArcadeButton>
    </div>
  );
}
