"""Headless Tetris engine: board, physics, locking and piece flow.

Nothing here knows about curses. The UI feeds the engine elapsed time
with `step(dt)` and reads plain attributes (grid, current piece, score)
back out, which keeps every rule unit-testable without a terminal.
"""

from __future__ import annotations

from dataclasses import dataclass

from .pieces import Bag, cells, kicks_for, spawn_x

COLS = 10
ROWS = 20
HIDDEN = 4  # buffer rows above the visible field, for spawns and kicks
HEIGHT = ROWS + HIDDEN
LOCK_DELAY = 0.5
MAX_LOCK_RESETS = 15
QUEUE_SIZE = 5

# Guideline line-clear points, before the level multiplier.
LINE_POINTS = {1: 100, 2: 300, 3: 500, 4: 800}
CLEAR_NAMES = {1: "SINGLE", 2: "DOUBLE", 3: "TRIPLE", 4: "TETRIS"}


def gravity_interval(level):
    """Seconds per cell of fall at `level`. A relaxed curve: start gentle,
    keep speeding up, then floor out so high levels stay playable."""
    return max(0.08, 1.0 * (0.85 ** (level - 1)))


@dataclass
class Piece:
    letter: str
    state: int = 0
    x: int = 0
    y: int = 0

    def cells(self):
        return [(self.x + cx, self.y + cy) for cx, cy in cells(self.letter, self.state)]

    def moved(self, dx=0, dy=0, state=None):
        return Piece(self.letter, self.state if state is None else state,
                     self.x + dx, self.y + dy)


class Engine:
    def __init__(self, seed=None):
        self.bag = Bag(seed)
        self.grid = [[None] * COLS for _ in range(HEIGHT)]
        self.queue = []
        self._refill_queue()
        self.hold_letter = None
        self.can_hold = True
        self.current = None
        self.score = 0
        self.lines = 0
        self.level = 1
        self.combo = -1
        self.back_to_back = False
        self.pieces_locked = 0
        self.time = 0.0
        self.game_over = False
        self.last_clear = 0
        self.last_clear_label = ""
        self._gravity_acc = 0.0
        self._lock_timer = 0.0
        self._lock_resets = 0
        self._spawn()

    # -- setup ---------------------------------------------------------

    def _refill_queue(self):
        while len(self.queue) < QUEUE_SIZE + 1:
            self.queue.append(self.bag.next())

    def _spawn(self, letter=None):
        if letter is None:
            letter = self.queue.pop(0)
            self._refill_queue()
        top = min(cy for _, cy in cells(letter, 0))
        piece = Piece(letter, 0, spawn_x(letter, COLS), HIDDEN - 2 - top)
        self.current = piece
        self._gravity_acc = 0.0
        self._lock_timer = 0.0
        self._lock_resets = 0
        if not self._fits(piece):
            self.game_over = True

    # -- board queries -------------------------------------------------

    def _fits(self, piece):
        for ax, ay in piece.cells():
            if ax < 0 or ax >= COLS or ay >= HEIGHT:
                return False
            if ay >= 0 and self.grid[ay][ax] is not None:
                return False
        return True

    def visible_grid(self):
        """The 20 rows a player can see (hidden buffer rows excluded)."""
        return self.grid[HIDDEN:]

    def is_grounded(self):
        return not self._fits(self.current.moved(dy=1))

    def ghost_y(self):
        """Row the current piece would land on with a hard drop."""
        y = self.current.y
        while self._fits(self.current.moved(dy=y + 1 - self.current.y)):
            y += 1
        return y

    # -- movement ------------------------------------------------------

    def _touch_locked_piece(self, moved):
        if moved and self.is_grounded() and self._lock_resets < MAX_LOCK_RESETS:
            self._lock_timer = 0.0
            self._lock_resets += 1

    def move(self, dx):
        if self.game_over:
            return False
        candidate = self.current.moved(dx=dx)
        moved = self._fits(candidate)
        if moved:
            self.current = candidate
        self._touch_locked_piece(moved)
        return moved

    def rotate(self, direction=1):
        """Rotate clockwise (direction=1) or counter-clockwise (-1),
        trying wall-kick offsets until a placement fits."""
        if self.game_over:
            return False
        new_state = (self.current.state + direction) % 4
        for kx, ky in kicks_for(self.current.letter):
            candidate = self.current.moved(dx=kx, dy=ky, state=new_state)
            if self._fits(candidate):
                self.current = candidate
                self._touch_locked_piece(True)
                return True
        return False

    def soft_drop(self):
        """Move one cell down. Returns True if the piece moved."""
        if self.game_over or self.is_grounded():
            return False
        self.current = self.current.moved(dy=1)
        self._gravity_acc = 0.0
        self.score += 1
        return True

    def hard_drop(self):
        """Drop to the floor, lock, and return the distance travelled."""
        if self.game_over:
            return 0
        distance = self.ghost_y() - self.current.y
        self.current = self.current.moved(dy=distance)
        self.score += 2 * distance
        self._lock()
        return distance

    # -- hold -----------------------------------------------------------

    def hold(self):
        """Swap the current piece with the held one. Once per drop."""
        if self.game_over or not self.can_hold:
            return False
        current_letter = self.current.letter
        if self.hold_letter is None:
            self.hold_letter = current_letter
            self._spawn()
        else:
            held = self.hold_letter
            self.hold_letter = current_letter
            self._spawn(held)
        self.can_hold = False
        return True

    # -- timing ----------------------------------------------------------

    def step(self, dt):
        """Advance gravity and lock delay by dt seconds."""
        if self.game_over or dt <= 0:
            return
        self.time += dt
        if self.is_grounded():
            self._lock_timer += dt
            if self._lock_timer >= LOCK_DELAY:
                self._lock()
            return
        self._gravity_acc += dt
        interval = gravity_interval(self.level)
        while self._gravity_acc >= interval and not self.is_grounded():
            self.current = self.current.moved(dy=1)
            self._gravity_acc -= interval

    # -- locking and clears ---------------------------------------------

    def _lock(self):
        locked_out = False
        for ax, ay in self.current.cells():
            if ay < HIDDEN:
                locked_out = True
            if 0 <= ay < HEIGHT and 0 <= ax < COLS:
                self.grid[ay][ax] = self.current.letter
        self.pieces_locked += 1
        self.can_hold = True
        self.last_clear = self._clear_lines()
        self._award_clear(self.last_clear)
        if locked_out:
            self.game_over = True
            return
        self._spawn()

    def _award_clear(self, cleared):
        """Score a lock's line clears the guideline way.

        Points use the level before any level-up. Four lines in a row
        (a Tetris after a Tetris) pay one and a half times. Consecutive
        clearing locks build a combo worth 50 per step. A non-clearing
        lock resets the combo but leaves back-to-back alone.
        """
        self.last_clear_label = CLEAR_NAMES.get(cleared, "")
        if cleared == 0:
            self.combo = -1
            return
        points = LINE_POINTS[cleared] * self.level
        if cleared == 4 and self.back_to_back:
            points = points * 3 // 2
        self.back_to_back = cleared == 4
        self.combo += 1
        if self.combo > 0:
            points += 50 * self.combo * self.level
        self.score += points
        self.lines += cleared
        self.level = self.lines // 10 + 1

    def _clear_lines(self):
        kept = [row for row in self.grid if any(cell is None for cell in row)]
        cleared = HEIGHT - len(kept)
        if cleared:
            self.grid = [[None] * COLS for _ in range(cleared)] + kept
        return cleared


__all__ = [
    "COLS", "ROWS", "HIDDEN", "HEIGHT", "LINE_POINTS", "CLEAR_NAMES",
    "Piece", "Engine", "gravity_interval",
]
