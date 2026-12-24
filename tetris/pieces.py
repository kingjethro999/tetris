"""Tetromino definitions, rotation states, wall kicks and the 7-bag.

Coordinates are in a small bounding box per piece, x growing right and y
growing down. The I piece uses a 4x4 box and every other piece a 3x3 box,
matching the guideline spawn orientations. The O piece never changes shape
when rotated, so its four rotation states are identical on purpose.
"""

from __future__ import annotations

import random

LETTERS = ("I", "O", "T", "S", "Z", "J", "L")

# Base (spawn) cells inside each piece's bounding box.
_BASE = {
    "I": ((0, 1), (1, 1), (2, 1), (3, 1)),
    "J": ((0, 0), (0, 1), (1, 1), (2, 1)),
    "L": ((2, 0), (0, 1), (1, 1), (2, 1)),
    "O": ((1, 0), (2, 0), (1, 1), (2, 1)),
    "S": ((1, 0), (2, 0), (0, 1), (1, 1)),
    "T": ((1, 0), (0, 1), (1, 1), (2, 1)),
    "Z": ((0, 0), (1, 0), (1, 1), (2, 1)),
}

BOX = {"I": 4, "O": 3, "T": 3, "S": 3, "Z": 3, "J": 3, "L": 3}

# Display colour name per piece (the UI maps these to curses colour pairs).
COLORS = {
    "I": "cyan",
    "O": "yellow",
    "T": "magenta",
    "S": "green",
    "Z": "red",
    "J": "blue",
    "L": "orange",
}


def _rotate_once(cells, box):
    """Turn cells 90 degrees clockwise inside a box x box square."""
    return tuple(sorted((box - 1 - y, x) for x, y in cells))


def _build_rotations():
    rotations = {}
    for letter, base in _BASE.items():
        states = [tuple(sorted(base))]
        if letter == "O":
            rotations[letter] = states * 4
            continue
        for _ in range(3):
            states.append(_rotate_once(states[-1], BOX[letter]))
        rotations[letter] = states
    return rotations


# rotation state 0..3 (clockwise turns from spawn) -> tuple of (x, y) cells.
ROTATIONS = _build_rotations()


def cells(letter, state):
    """Cells of `letter` at rotation `state` (0-3), in box coordinates."""
    return ROTATIONS[letter][state % 4]


# Wall-kick offsets tried, in order, when a plain rotation collides.
# Deliberately a short, forgiving list rather than the full SRS tables:
# it rescues the common floor and wall cases without surprising anyone.
KICKS = (
    (0, 0),
    (-1, 0),
    (1, 0),
    (0, -1),
    (-1, -1),
    (1, -1),
    (-2, 0),
    (2, 0),
    (0, 1),
)

KICKS_I = (
    (0, 0),
    (-2, 0),
    (2, 0),
    (-1, 0),
    (1, 0),
    (0, -1),
    (0, -2),
    (0, 1),
    (-2, -1),
    (2, -1),
    (-1, -1),
    (1, -1),
    (-2, -2),
    (2, -2),
    (-1, -2),
    (1, -2),
)


def kicks_for(letter):
    return KICKS_I if letter == "I" else KICKS


def spawn_x(letter, cols=10):
    """Column of the piece box when it enters the board."""
    if letter == "O":
        return cols // 2 - 1
    if letter == "I":
        return cols // 2 - 2
    return cols // 2 - 2


class Bag:
    """Guideline 7-bag randomizer: every piece once per shuffled bag."""

    def __init__(self, seed=None):
        self._rng = random.Random(seed)
        self._pool = []

    def _refill(self):
        self._pool = list(LETTERS)
        self._rng.shuffle(self._pool)

    def next(self):
        if not self._pool:
            self._refill()
        return self._pool.pop()


__all__ = [
    "LETTERS",
    "BOX",
    "COLORS",
    "ROTATIONS",
    "KICKS",
    "KICKS_I",
    "cells",
    "kicks_for",
    "spawn_x",
    "Bag",
]
