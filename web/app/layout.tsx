import type { Metadata } from "next";
import { Inter, Orbitron } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const orbitron = Orbitron({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "700", "800", "900"],
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stackfall — Stack fast. Clear rows. Chase your best.",
  description:
    "Stackfall is a fast neon falling-block puzzle. Clear rows, chain combos, climb from Rookie to Legend.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${orbitron.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-night font-sans text-ink">{children}</body>
    </html>
  );
}
