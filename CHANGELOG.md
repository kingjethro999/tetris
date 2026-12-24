# Changelog

All notable changes are recorded here. Version numbers bump by `0.0.1`
on every commit (see `CONTRIBUTING.md`): `0.0.9 -> 0.1.0`,
`0.99.9 -> 1.0.0`. `git log --oneline` is the complete, commit-level
history; this file only narrates what a stretch of commits added.

## [Unreleased]

### Added

- Terminal Tetris in pure Python stdlib curses: `python3 -m tetris` or,
  after `pip install .`, a plain `tetris` command.
- Pieces: guideline spawn shapes, precomputed rotation states, a
  forgiving wall-kick list (with wider I-piece kicks, including the
  floor kicks a flat I needs) and the 7-bag randomizer.
- Headless engine: 10x20 well with hidden buffer rows, collision,
  gravity with a half-second lock delay (capped move/rotate resets),
  ghost-piece math, hold and a five-piece next queue, soft/hard drops.
- Guideline scoring: 100/300/500/800 line points times level, combo
  bonus, back-to-back Tetris at 1.5x, drop points, level-up every
  10 lines feeding a relaxed gravity curve that floors out.
- Curses interface: coloured blocks with a dimmed ghost marker,
  hold/next panels, score/best/level/lines/time readouts, clear
  banners, pause and game-over overlays, DAS auto-repeat movement,
  a message on undersized terminals.
- Best-score persistence in the XDG data dir
  (`~/.local/share/tetris/highscore.txt`), written atomically.
- Every-commit versioning hook (`scripts/bump_version.py`,
  `.githooks/pre-commit`), PEP 621 packaging, CI on Python 3.10-3.13,
  and the unit test suites (pieces, engine, scores, bump rules).

### Known limitations

- Wall kicks are a short offset list, not the full SRS tables.
- No T-spin detection.
