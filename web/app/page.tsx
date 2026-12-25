import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "Stackfall — Stack fast. Clear rows. Chase your best.",
  description:
    "Stackfall is a fast neon falling-block puzzle. Press Play: arrows to move, Space to drop, combos to climb from Rookie to Legend.",
};

export default function HomePage() {
  return <Landing />;
}
