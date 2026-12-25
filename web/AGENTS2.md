# AGENTS.md: Stackfall

Instructions for any coding agent working in this repository.

## 1. Project

Stackfall is a falling-block puzzle game built in an existing Next.js app.
It should feel like a finished arcade game: fast, readable and rewarding.
The name, art and sounds are original. Do not use the Tetris name, logo,
music or official artwork anywhere in the product.

Priorities, in order:

1. Correct gameplay
2. Responsive input
3. Readability of the board
4. Visual delight
5. Extra features

When two goals conflict, the higher one wins.

## 2. Working rules

- Inspect the repository before writing code.
- Check `package.json` for the Next.js, React and Tailwind versions.
- Read the installed docs for APIs that differ between versions.
- Follow existing conventions for routing, naming, linting and imports.
- Use the package manager indicated by the lockfile.
- Keep existing pages and features working.
- Ask before removing files you did not create.
- Ask before adding a dependency that is not listed in this file.
- Make small, focused changes.
- Never claim something works without running it.

## 3. Stack

- Next.js (App Router assumed; follow the repo if it differs)
- React and TypeScript in strict mode
- Tailwind CSS
- `gsap` and `@gsap/react` for interface motion
- React Bits components for backgrounds and accents
- HTML canvas for the board
- Web Audio API for sound
- `localStorage` for saved progress
- The repo's test runner, or Vitest if there is none

## 4. Folder structure

Adjust the root to match the repo (`src/` or not).

```
app/play/page.tsx          server component, renders GameShell
components/game/
  GameShell.tsx            client root, owns screen state
  Board.tsx                canvas rendering
  HoldPanel.tsx
  NextQueue.tsx
  StatsPanel.tsx
  TouchControls.tsx
  Toasts.tsx
  screens/                 Start, Pause, Settings, GameOver, HowTo
  backgrounds/             wrappers around React Bits components
hooks/
  useGameLoop.ts
  useControls.ts
  useSound.ts
  useProgress.ts
  useSettings.ts
lib/game/
  types.ts
  constants.ts
  pieces.ts
  bag.ts
  board.ts
  rotation.ts
  scoring.ts
  engine.ts
lib/progress/
  storage.ts
  achievements.ts
  goals.ts
```

## 5. Architecture

- `lib/game` is pure TypeScript. No React, DOM, GSAP or audio imports.
- The engine takes actions and elapsed time, then updates state.
- Randomness is injectable so tests can use a fixed seed.
- The engine emits events. Effects, sound and progress listen to them.
- Listeners never change engine state.
- React renders panels and screens. The canvas renders moving pieces.
- Do not call `setState` on every animation frame.
- Publish panel data only when a value changes.

Events:

| Event       | Payload                      |
|-------------|------------------------------|
| `spawn`     | piece type                   |
| `move`      | direction                    |
| `rotate`    | direction, whether kicked    |
| `hold`      | piece type                   |
| `hardDrop`  | distance, columns            |
| `lock`      | cells                        |
| `lineClear` | rows, count, combo           |
| `levelUp`   | new level                    |
| `gameOver`  | final statistics             |

Game states: `idle`, `countdown`, `playing`, `clearing`, `paused`, `over`.
Ignore gameplay input in every state except `playing`.

## 6. Gameplay rules

### 6.1 Board

- 10 columns by 20 visible rows.
- Keep hidden rows above the visible area for spawning.
- Cells are either empty or hold a piece type.

### 6.2 Pieces

- Seven pieces made of four squares: I, O, T, S, Z, J, L.
- Use a shuffled bag containing one of each. Refill when empty.
- Spawn centered at the top.
- Show the next 3 pieces.

### 6.3 Movement

- Gravity pulls the active piece down over time.
- Soft drop is 20 times faster than current gravity.
- Hard drop moves to the landing row and locks at once.
- A ghost piece shows the landing position.

### 6.4 Rotation

- Rotate clockwise and counterclockwise.
- Use standard SRS wall kick tables, with a separate table for I.
- If every kick fails, the piece does not move.

### 6.5 Lock delay

- A grounded piece locks after 500 ms.
- A successful move or rotation resets the delay.
- Allow at most 15 resets per piece.

### 6.6 Hold

- One hold per piece.
- The held piece returns in its spawn orientation.
- The limit resets after a piece locks.

### 6.7 Game over

- A new piece cannot be placed at spawn, or
- a piece locks entirely above the visible rows.

## 7. Scoring and speed

| Action         | Points                  |
|----------------|-------------------------|
| 1 row          | 100 x level             |
| 2 rows         | 300 x level             |
| 3 rows         | 500 x level             |
| 4 rows         | 800 x level             |
| Combo          | 50 x combo x level      |
| Soft drop      | 1 per cell              |
| Hard drop      | 2 per cell              |

- Combo starts at 0 on the first clear and rises with each
  consecutive locking piece that clears rows.
- A lock with no clear resets the combo.
- Level starts at 1 and rises every 10 rows.
- Gravity interval in seconds: `(0.8 - (level-1)*0.007) ^ (level-1)`.
- Cap the speed curve at level 20.

## 8. Controls

| Action              | Keyboard          | Touch          |
|---------------------|-------------------|----------------|
| Move                | Left, Right       | Arrow buttons  |
| Soft drop           | Down              | Down button    |
| Hard drop           | Space             | Drop button    |
| Rotate clockwise    | Up, X             | Rotate button  |
| Rotate back         | Z                 | Second rotate  |
| Hold                | C, Shift          | Hold panel     |
| Pause               | P, Escape         | Pause button   |

- Delayed auto shift: 170 ms. Repeat interval: 50 ms.
- Use our own timers, not the operating system's key repeat.
- Prevent page scroll for game keys only while playing.
- Clear held keys on blur and pause.
- Remove all listeners on unmount.
- Touch targets are at least 48 px.

## 9. Next.js rules

- Keep `page.tsx` as a server component with page metadata.
- Add `"use client"` where browser APIs or hooks are used.
- Load WebGL backgrounds with `next/dynamic` and `ssr: false`,
  from inside a client component.
- Do not read `window` or `localStorage` during render.
- Server and first client render must match.
- Load fonts with `next/font`.
- Scope game styles so they do not leak into other pages.
- Clean up frames, timers, observers and audio on unmount.
- Effects must survive React Strict Mode running them twice.

## 10. Visual design

Direction: a midnight arcade cabinet. The board is the brightest,
sharpest thing on screen. Everything else supports it.

### 10.1 Color tokens

| Token          | Value                       |
|----------------|-----------------------------|
| `--bg`         | `#0B0E1A`                   |
| `--panel`      | `rgba(255,255,255,0.06)`    |
| `--border`     | `rgba(255,255,255,0.12)`    |
| `--text`       | `#F4F7FF`                   |
| `--muted`      | `#9AA4C7`                   |
| `--cyan`       | `#35E0FF`                   |
| `--violet`     | `#8B5CF6`                   |
| `--pink`       | `#FF4D9D`                   |
| `--amber`      | `#FFC247`                   |
| `--danger`     | `#FF4458`                   |

Piece colors: I `#35E0FF`, O `#FFC247`, T `#A78BFA`, S `#4ADE80`,
Z `#FF5C72`, J `#5B8CFF`, L `#FF9442`.

### 10.2 Type

- Display: Orbitron, for the title, scores and banners.
- Body: Inter, for everything else.
- Scale: 12, 14, 16, 20, 28, 40, 64 px.
- Use tabular numbers for changing values.
- Sentence case for labels and buttons.

### 10.3 Surfaces and spacing

- 4 px spacing scale.
- Panels: 16 px radius, 1 px border, 12 px backdrop blur.
- Buttons: 12 px radius.
- Grid lines: white at 5%.
- Blocks: beveled, light top edge, dark bottom edge, soft glow.
- Glow marks active or rewarding things only.

### 10.4 Component states

Every interactive element has default, hover, pressed, focus-visible
and disabled states. Hover lifts 2 px. Press scales to 0.96.

## 11. Layout

Desktop (1024 px and up):

```
+--------+----------------+-----------+
| Hold   |                | Next      |
| Goals  |     Board      | Score     |
| XP     |                | Level     |
+--------+----------------+-----------+
```

Mobile:

```
+--------------------------+
| Hold | Score/Level| Next |
|--------------------------|
|          Board           |
|--------------------------|
|      Touch controls      |
+--------------------------+
```

- No scrolling during play.
- Use `100dvh` and safe-area insets.
- Cell size is the largest that fits both width and height.
- Scale the canvas by `devicePixelRatio`.
- Support widths from 320 px.

## 12. Screens

### Start
Title, Play, How to play, Settings, best score, rank, daily goals.

### Countdown
3, 2, 1, Go. Each pops in from 1.6x scale.

### Playing
Score, level, rows, combo, time, hold, next 3, pause button.

### Pause
Blurred, dimmed board. Resume, Restart, Settings, Quit.
Hide the pieces enough that pausing gives no planning advantage.

### Settings
Music volume, effects volume, calm mode, ghost piece, repeat delay,
repeat speed, reset progress (with a confirmation step).

### Game over
Final score counts up, then rows, level, best combo, time, XP gained,
unlocks, Retry and Home. Retry has focus by default.

## 13. React Bits

- Source: https://reactbits.dev
- Install the TypeScript and Tailwind variant:
  `npx shadcn@latest add @react-bits/<Name>-TS-TW`
- Read each component's current props and dependencies first.
- Wrap each one in our own component so it can be swapped.

| Place                 | Component       |
|-----------------------|-----------------|
| Start background      | Aurora          |
| Gameplay background   | Squares         |
| Game over background  | Faulty Terminal |
| Title                 | SplitText       |
| New best score        | ShinyText       |
| Score count           | CountUp         |
| Menu clicks           | ClickSpark      |
| Stat panels           | SpotlightCard   |

- Only one animated background is mounted at a time.
- Put a dark overlay between the background and the interface.
- Keep the gameplay background slow and dim.
- Backgrounds ignore pointer events.
- If WebGL is unavailable, show a CSS gradient.

## 14. GSAP

- Use `useGSAP` with a scope ref.
- Wrap event-driven animations in `contextSafe`.
- Animate `transform` and `opacity` for DOM elements.
- Kill or reuse tweens on restart.
- Effects never delay or block input.
- Pause timelines when the game pauses.

| Moment          | Effect                        | Duration | Ease          |
|-----------------|-------------------------------|----------|---------------|
| Screen intro    | Panels enter, 0.08 s stagger  | 0.5 s    | back.out(1.4) |
| Button press    | Scale to 0.96                 | 0.1 s    | power2.out    |
| Piece lock      | Cell flash                    | 0.08 s   | none          |
| Hard drop       | Board shake, dust             | 0.12 s   | power3.out    |
| Row clear       | Flash, burst, rows settle     | 0.35 s   | expo.out      |
| Four rows       | "Quad!" banner, board zoom    | 0.8 s    | back.out(2)   |
| Combo           | Growing multiplier popup      | 0.5 s    | back.out(1.7) |
| Level up        | Light sweep, color shift      | 1.2 s    | power2.inOut  |
| Danger          | Pulsing red edge              | loop     | sine.inOut    |
| Game over       | Rows grey out, card springs   | 1.0 s    | back.out(1.3) |

Danger starts when the stack reaches row 16 of 20 and stops below it.
Cap particles at 150 and reuse them from a pool.

## 15. Sound

- Synthesize all sounds. No external audio files.
- Create or resume the audio context after a user gesture.
- Sounds: move, rotate, hold, drop, clear, quad, level up, game over.
- Raise clear pitch with each combo step.
- Music is optional, original and off by default.
- Save mute and volume settings.

## 16. Progression

- XP per game: `floor(score / 100)`.
- XP needed to go from level n to n+1: `500 * n`.
- Ranks by player level: Rookie 1, Builder 5, Stacker 10,
  Architect 20, Legend 35.

Achievements:

| Name         | Condition                  |
|--------------|----------------------------|
| First clear  | Clear one row              |
| Quad squad   | Clear four rows at once    |
| Chain five   | Reach a 5x combo           |
| Double digit | Reach game level 10        |
| Centurion    | Clear 100 rows in one game |

- Show three daily goals, chosen from the date as a seed.
- Queue toasts and keep them clear of the board.
- No streak penalties, paid items or pressure to return.

Storage:

- One key, `stackfall:v1`, with a `version` field.
- Holds best score, XP, achievements, goals and settings.
- Validate data on load and fall back to defaults.
- Wrap reads and writes in `try/catch`.

## 17. Accessibility

- All menus work with a keyboard.
- Visible focus rings.
- Dialogs trap focus and restore it on close.
- Announce level, score at game over and achievements politely.
- Offer a pattern option so pieces do not rely on color alone.
- Respect `prefers-reduced-motion`.
- Calm mode disables shake, flashes, particles and background motion.
- Never flash more than three times per second.

## 18. Performance

- Target 60 fps on a mid-range phone.
- Clamp frame delta to 100 ms.
- Auto-pause when the tab is hidden.
- Draw static grid layers once and reuse them.
- Lazy load screens and backgrounds that are not visible.
- Avoid allocations inside the frame loop where practical.

## 19. Code style

- No `any` without a comment explaining why.
- Named constants for timings, sizes and scores.
- One clear responsibility per file.
- Comments explain why, not what.
- No leftover console logs or dead code.

## 20. Testing

Unit tests for the engine:

- Each bag contains all seven pieces.
- Collision at walls, floor and stacked cells.
- Kicks for normal pieces and the I piece.
- Clearing 1, 2, 3 and 4 rows, including separated rows.
- Score, combo and level changes.
- Lock delay and its reset limit.
- Hold only once per piece.
- Both game over conditions.

Manual checks:

- Restart ten times: speed and sounds stay normal.
- Leave and return to `/play`: no duplicate input.
- Switch tabs mid-game: it pauses.
- Resize and rotate a phone: the board fits.
- Block storage: the game still runs.
- Turn on reduced motion: effects calm down.

## 21. Build order

1. Engine and tests.
2. Canvas board and keyboard controls.
3. Layout, screens and touch controls.
4. React Bits backgrounds.
5. GSAP effects and sound.
6. Progression and settings.
7. Accessibility and performance pass.

After each step, run lint, type check, tests and a production build.
Fix failures before continuing.

## 22. Definition of done

- A full game can be played with keyboard and with touch.
- All rules in sections 6 and 7 pass tests.
- No hydration warnings or console errors.
- The production build succeeds.
- The board stays readable over every background.
- Calm mode and reduced motion work.
- The final report lists what was built, what was checked and
  anything still unfinished.

## 23. Landing page (`/`)

A single responsive page that makes people want to press Play.
Build it after step 4 of the build order. If `/` already has content,
ask before replacing it.

### 23.1 Structure

One screen, `min-height: 100dvh`, no other sections or routes.

- Title "Stackfall", large and centered.
- One line: "Stack fast. Clear rows. Chase your best."
- A large Play button linking to `/play`.
- Best score and rank, shown only for returning players.
- A small controls hint: keyboard on desktop, touch on phones.
- Decorative falling blocks around the edges, never over text.

### 23.2 Next.js

- `app/page.tsx` is a server component with metadata.
- Interactive parts live in `components/landing/`.
- Play is a real `next/link` to `/play`, styled as a button, so it
  works with keyboard, new tab and before animations finish.
- The title and Play are in the server HTML.

### 23.3 React Bits

| Use                  | Component    |
|----------------------|--------------|
| Background           | Aurora       |
| Title entrance       | SplitText    |
| "Play" label shimmer | ShinyText    |
| Click sparks         | ClickSpark   |

Follow the install and wrapper rules in section 13.

### 23.4 GSAP

- Title letters drop like pieces and bounce into place (SplitText
  handles this; do not add a second tween on the same letters).
- Tagline and Play pop in next. The whole intro is under 1.5 s.
- Blocks drift down and rotate slowly, looping.
- Play pulses gently, then tilts and lifts on hover.
- Blocks shift slightly with the pointer on desktop.
- Pressing a falling block makes it burst. It reappears at the top.
- Use `gsap.matchMedia` for desktop, mobile and reduced motion.

### 23.5 Responsive

- Works from 320 px wide to large desktop, portrait and landscape.
- Title size: `clamp(2.5rem, 11vw, 7rem)`.
- Show 14 decorative blocks on desktop and 6 on phones.
- No horizontal scrolling. Play is visible without scrolling.

### 23.6 Done when

- Play opens `/play` by click, tap and Enter.
- Reduced motion shows a still page with everything visible.
- No hydration warnings, and no tweens left running after leaving.
