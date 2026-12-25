# Tetris

[![CI](https://github.com/kingjethro999/tetris/actions/workflows/ci.yml/badge.svg)](https://github.com/kingjethro999/tetris/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/kingjethro999/tetris?style=social)](https://github.com/kingjethro999/tetris/stargazers)

This repository holds two falling-block games sharing one version line:

- **Stackfall** (`web/`) — a neon-arcade web game (Next.js, React,
  TypeScript, Tailwind, GSAP, React Bits) with synthesized sound, XP
  ranks, achievements and daily goals. Landing page at `/`, game at
  `/play`. See [web/README.md](web/README.md).
- **Tetris** (below) — the dependency-free Python terminal original.

## Stackfall (web)

```sh
cd web
zyrk install          # or: npm ci
zyrk exec next dev    # or: npm run dev — then open http://localhost:3000/play
```

Keyboard (arrows, Up/X rotate, Z back, Space hard drop, C hold, P pause)
and large touch buttons on phones. Progress (best score, XP, ranks,
achievements, daily goals, settings) persists locally in one versioned
`stackfall:v1` object. Full controls, commands and layout notes live in
[web/README.md](web/README.md).

## Tetris (terminal)

**Tetris for the terminal.** A fast, dependency-free implementation in pure
Python (standard library curses only). Seven-bag pieces, a ghost landing
marker, hold and a five-deep next queue, guideline scoring with combos and
back-to-back Tetris, levels that keep speeding up, and a best score that
survives between runs. Nothing to install beyond Python 3.10+.

```sh
git clone https://github.com/kingjethro999/tetris.git
cd tetris
python3 -m tetris
# …or install it as a command:
pip install .
tetris
```

> **Honest limitations:** wall kicks are a short, forgiving offset list, not
> the full SRS kick tables, and there is no T-spin detection. The gravity
> curve is deliberately relaxed (it floors out instead of reaching guideline
> speeds) so high levels stay playable. Everything else follows the
> guideline rules below.

## Play

| Key | Action |
| --- | --- |
| `←` `h` / `→` `l` | Move (hold for auto-repeat, after a short delay) |
| `↓` `j` | Soft drop (hold to keep dropping, 1 point per cell) |
| `↑` `x` `k` | Rotate clockwise |
| `z` | Rotate counter-clockwise |
| `Space` | Hard drop (2 points per cell) |
| `c` | Hold piece (once per drop; failed holds dim in the HOLD panel) |
| `p` | Pause / resume |
| `r` | Restart (from pause or game over) |
| `q` or `Esc` | Quit |

A dimmed ghost piece shows exactly where the current piece will land. The
side panel tracks your held piece, the next five pieces, score, best score,
level, lines and time. Clear banners announce `SINGLE`, `DOUBLE`, `TRIPLE`
and `TETRIS`, plus combo and back-to-back extras.

## Scoring

Guideline single-player scoring. Line points are multiplied by the level
you were on **before** any level-up from that clear.

| Clear | Points (× level) |
| --- | --- |
| Single | 100 |
| Double | 300 |
| Triple | 500 |
| Tetris (4 lines) | 800 |
| Tetris right after a Tetris | 1.5× |

Consecutive locks that each clear lines build a combo worth
`50 × combo × level`. A lock that clears nothing resets the combo. Soft
drops pay 1 point per cell, hard drops 2. Every 10 lines raises the level
and speeds up gravity.

Other rules in play: the **7-bag** randomizer deals every piece exactly
once per seven; a grounded piece waits half a second before locking and
moving or rotating it fairly resets that timer (up to 15 resets).

## Options and scores

```sh
python3 -m tetris --seed 42   # reproducible piece sequence
python3 -m tetris --help
```

Your best score is kept in `~/.local/share/tetris/highscore.txt` (or
`$XDG_DATA_HOME/tetris/highscore.txt`) and saved automatically when a run
ends in game over, or when you quit mid-game with a new record.

## Development

No dependencies, no build step. The engine is headless and fully unit
tested; the curses interface is a thin shell over it.

```sh
python3 -m unittest discover -s tests -t .   # full suite
python3 -m tetris --seed 5                   # play a fixed-seed game
```

```
tetris/
  pieces.py   shapes, rotation states, wall kicks, 7-bag
  engine.py   board, gravity, lock delay, scoring, game state
  scores.py   best-score file (XDG data dir)
  app.py      curses interface: panels, ghost, overlays, DAS input
  __main__.py python3 -m tetris entry point
tests/        pieces, engine and scores suites (stdlib unittest)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for how changes land here: small,
atomic, conventional commits, one logical change each.

## License

MIT. See [LICENSE](LICENSE).
