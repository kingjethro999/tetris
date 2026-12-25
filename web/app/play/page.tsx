import type { Metadata } from "next";
import { GameShell } from "@/components/game/GameShell";

export const metadata: Metadata = {
  title: "Play Stackfall",
  description: "Play Stackfall — stack fast, clear rows, chase your best.",
};

export default function PlayPage() {
  return <GameShell />;
}
