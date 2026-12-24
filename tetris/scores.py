"""Best-score persistence: one integer in a plain text file.

The file lives in the XDG data dir (``$XDG_DATA_HOME/tetris`` or
``~/.local/share/tetris``) unless a path is passed in, which tests do.
"""

from __future__ import annotations

import os
from pathlib import Path


def default_path():
    base = os.environ.get("XDG_DATA_HOME")
    root = Path(base) if base else Path.home() / ".local" / "share"
    return root / "tetris" / "highscore.txt"


def load_high(path=None):
    """Stored best score, or 0 when there is no usable file yet."""
    try:
        return int(Path(path or default_path()).read_text().strip())
    except (OSError, ValueError):
        return 0


def save_high(score, path=None):
    """Store `score` if it beats the best. Returns True on a new record."""
    target = Path(path or default_path())
    if score <= load_high(target):
        return False
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix(".txt.tmp")
    tmp.write_text(f"{score}\n")
    tmp.replace(target)
    return True


__all__ = ["default_path", "load_high", "save_high"]
