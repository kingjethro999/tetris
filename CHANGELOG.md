# Changelog

All notable changes to Tetris are recorded here, following
[Keep a Changelog](https://keepachangelog.com/) and
[Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-24

The first playable release.

### Added

- Terminal Tetris in pure Python stdlib curses: `python3 -m tetris` or,
  after `pip install .`, a plain `tetris` command.
- Pieces module: guideline spawn shapes, precomputed rotation states, a
  forgiving wall-kick list (with wider I-piece kicks, including the floor
  kicks a flat I needs) and the 7-bag randomizer.
- Headless engine: 10x20 well with hidden buffer rows, collision, gravity
  with a half-second lock delay (capped move/rotate resets), ghost-piece
  math, hold and a five-piece next queue, soft and hard drops.
- Guideline scoring: 100/300/500/800 line points times level, combo bonus,
  back-to-back Tetris at 1.5x, drop points, and a level-up every 10 lines
  feeding a relaxed gravity curve that floors out at high levels.
- Curses interface: coloured blocks with a dimmed ghost marker, hold/next
  panels, score/best/level/lines/time readouts, clear banners, pause and
  game-over overlays, DAS auto-repeat movement, and a message on
  undersized terminals.
- Best-score persistence in the XDG data dir
  (`~/.local/share/tetris/highscore.txt`), written atomically.
- `--seed N` for a reproducible piece sequence.
- 36 unit tests across pieces, engine and scores (stdlib unittest),
  a proper README, CONTRIBUTING with the atomic-commit convention, and
  PEP 621 packaging in `pyproject.toml`.

### Known limitations

- Wall kicks are a short offset list, not the full SRS tables.
- No T-spin detection.
