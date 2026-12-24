# Contributing

Tetris is a dependency-free Python package. If it runs with the standard
library on Python 3.10+, it belongs here. Anything that needs a download
does not.

## Run it, test it

```sh
python3 -m tetris                       # play
python3 -m unittest discover -s tests -t .   # full suite (36 tests)
```

The engine (`tetris/engine.py`, `tetris/pieces.py`) is headless: every rule
lives there and is unit tested. The curses shell (`tetris/app.py`) only
draws and forwards keys. Put new rules in the engine and cover them in
`tests/`; keep the UI free of game logic.

## Commits: atomic, conventional, one change each

History here is squashed never and padded never: **one logical change per
commit**, in Conventional Commits form modelled on the author's other
repos (Darling, LocaMask):

```
type(scope): short lowercase imperative summary

Optional body: what changed and why, wrapped near 72 columns.
```

Types in use: `feat`, `fix`, `test`, `docs`, `ci`, `chore`.
Scopes name the area: `pieces`, `engine`, `ui`, `score`, `readme`,
`repo`, `package`, `workflow`.

Real examples from this repository's history:

```
feat(pieces): define tetrominoes, rotations, wall kicks and the 7-bag
feat(engine): add board, collision, gravity, lock delay and locking
feat(engine): score line clears, combos, back-to-back Tetris and levels
fix(pieces): let a flat I rotate upright on the floor
test(engine): cover timing, hold, scoring, levels and game over
docs(readme): proper README with controls, scoring and limits
```

Rules:

- A commit does one thing. Scoring landed in its own commit after the
  movement/locking core; the flat-I kick fix landed separately from the
  tests that cover it.
- `git add` only the files that change belongs to. Never commit build
  output, venvs, or the best-score file (see `.gitignore`).
- The subject says what, the body says why. Skip the body for trivial
  changes; write one when the reason is not obvious from the diff.
- Tests for a change travel in their own `test(scope):` commit right
  after the change they cover, or alongside it when the change is
  test-only.
- Keep Python >= 3.10 compatibility and the standard library only.

## Versioning: every commit bumps

Versions follow the author's every-commit scheme (Darling, LocaMask):
`VERSION` at the root is the source of truth and the pre-commit hook in
`.githooks/` bumps it by one step on **every** commit — patch + 1,
carrying when it passes 9 (`0.0.9 -> 0.1.0`, `0.99.9 -> 1.0.0`; commit 1
from `0.0.0` is `0.0.1`, commit 10 is `0.1.0`). The bump is mirrored
into `tetris/__init__.py` and `pyproject.toml` and staged automatically,
so it lands inside the commit that triggered it. Never edit the version
by hand. Run `./scripts/install-hooks.sh` once after cloning; without
it your commits will not bump and the mirrors will drift.

## Pull requests

Open the smallest pull request that makes its point, with the commits
above left intact (no squashing). Say how you verified: tests run, a
seeded game played, a pty drive of the UI, whatever fits the change.
