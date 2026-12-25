# Stackfall

A neon-arcade falling-block puzzle in Next.js (App Router), React 19,
TypeScript and Tailwind CSS 4, with GSAP motion, React Bits backgrounds
and fully synthesized Web Audio sound. The landing page lives at `/`;
the game at `/play`.

## Run

Packages are managed locally with [zyrk](https://github.com/kingjethro999/zyrk)
(the repo root version hook also mirrors the version into this package):

```sh
zyrk install
zyrk exec next dev        # http://localhost:3000 — / landing, /play game
```

Without zyrk, plain npm works too (CI uses it):

```sh
npm ci
npm run dev
```

`next.config.ts` applies the zyrk Turbopack adapter only when a ready
zyrk install-state exists, so npm builds get the stock config.

## Check

```sh
zyrk exec vitest run      # engine + progression suites (30 tests)
zyrk exec tsc --noEmit
NODE_PATH=$PWD/node_modules zyrk exec eslint app components hooks lib
zyrk exec next build
```

## Play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | ← → (hold: 170 ms delay, then repeat) | ← → buttons |
| Soft drop | ↓ | ↓ button |
| Rotate clockwise | ↑ or X | ⟳ button |
| Rotate back | Z | ⟲ button |
| Hard drop | Space | ⤓ button |
| Hold (once per piece) | C or Shift | Hold panel / ⇅ |
| Pause | P or Esc | ❚❚ button |

Seven-bag pieces, ghost piece, next 3, hold, 500 ms lock delay (15 move
resets), guideline scoring with combos, speed up every 10 rows. XP,
ranks (Rookie → Legend), five achievements and three seeded daily goals
persist in one versioned `localStorage` object (`stackfall:v1`) and keep
working when storage is unavailable. Calm mode and
`prefers-reduced-motion` disable shake, flashes, particles and
background motion. The tab auto-pauses when hidden.

## Layout

```
app/
  page.tsx          landing (server component) — Section 23
  play/page.tsx     server shell rendering <GameShell/>
  layout.tsx        Orbitron + Inter via next/font, metadata
lib/game/           pure engine: pieces, bag, board, SRS rotation, scoring
lib/progress/       storage, XP/ranks, achievements, daily goals
components/
  landing/          FallingBlocks field + landing hero
  game/             GameShell, canvas Board, panels, screens, backgrounds
  reactbits/        vendored React Bits TS-TW sources (Aurora, AcidSquares,
                    FaultyTerminal, SplitText, ShinyText, CountUp,
                    SpotlightCard, ClickSpark)
hooks/              useGameLoop, useControls, useSound, useProgress,
                    useSettings, useFocusTrap
```

Game rules and the full spec live in [AGENTS.md](AGENTS.md) (game) and
[AGENTS2.md](AGENTS2.md) (adds the Section 23 landing page).
