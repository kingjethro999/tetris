"""Curses terminal interface for Tetris.

Controls: arrows or h/l to move, down/j soft drop, up/x/k rotate
clockwise, z counter-clockwise, space hard drop, c hold, p pause,
r restart, q quit.
"""

from __future__ import annotations

import argparse
import curses
import time

from .engine import COLS, HIDDEN, ROWS, Engine, Piece
from .pieces import COLORS, cells as piece_cells
from .scores import load_high, save_high

DAS = 0.14  # seconds holding a direction before auto-repeat starts
ARR = 0.04  # seconds between auto-repeat moves
SOFT_INTERVAL = 0.02
BLOCK = "██"
GHOST_BLOCK = "░░"

_COLOR_CONSTANTS = {
    "cyan": curses.COLOR_CYAN,
    "yellow": curses.COLOR_YELLOW,
    "magenta": curses.COLOR_MAGENTA,
    "green": curses.COLOR_GREEN,
    "red": curses.COLOR_RED,
    "blue": curses.COLOR_BLUE,
}

_pair_for = {}


def _init_colors():
    curses.use_default_colors()
    if curses.can_change_color():
        # curses has no orange; define one in RGB like the other repos do.
        try:
            curses.init_color(8, 1000, 600, 0)
            _COLOR_CONSTANTS["orange"] = 8
        except curses.error:
            _COLOR_CONSTANTS["orange"] = curses.COLOR_RED
    else:
        _COLOR_CONSTANTS["orange"] = curses.COLOR_RED
    for index, letter in enumerate(COLORS, start=1):
        curses.init_pair(index, _COLOR_CONSTANTS[COLORS[letter]], -1)
        _pair_for[letter] = curses.color_pair(index)


def _put(stdscr, y, x, text, attr=0):
    try:
        stdscr.addstr(y, x, text, attr)
    except curses.error:
        pass


def _box(stdscr, top, left, height, width, title=None):
    _put(stdscr, top, left, "┌" + "─" * (width - 2) + "┐")
    for row in range(top + 1, top + height - 1):
        _put(stdscr, row, left, "│")
        _put(stdscr, row, left + width - 1, "│")
    _put(stdscr, top + height - 1, left, "└" + "─" * (width - 2) + "┘")
    if title:
        _put(stdscr, top, left + 2, f" {title} ", curses.A_BOLD)


def _draw_mini(stdscr, top, left, width, letter, dim=False):
    cells = piece_cells(letter, 0)
    xs = [cx for cx, _ in cells]
    ys = [cy for _, cy in cells]
    span_x = max(xs) - min(xs) + 1
    origin_x = left + max(0, (width - 2 - span_x * 2) // 2) - min(xs) * 2
    origin_y = top + 1 + (1 if max(ys) - min(ys) <= 1 else 0) - min(ys)
    attr = _pair_for[letter] | (curses.A_DIM if dim else 0)
    for cx, cy in cells:
        _put(stdscr, origin_y + cy, origin_x + cx * 2, BLOCK, attr)


def _fmt_time(seconds):
    total = int(seconds)
    return f"{total // 60:02d}:{total % 60:02d}"


def _overlay(stdscr, lines):
    height, width = stdscr.getmaxyx()
    box_w = min(42, width - 4)
    box_h = len(lines) + 2
    top = max(0, (height - box_h) // 2)
    left = max(0, (width - box_w) // 2)
    for row in range(top, top + box_h):
        _put(stdscr, row, left, " " * box_w, curses.A_REVERSE)
    for offset, text in enumerate(lines):
        _put(stdscr, top + 1 + offset, left + max(0, (box_w - len(text)) // 2),
             text, curses.A_REVERSE | curses.A_BOLD)


def _draw(stdscr, engine, high, paused, banner_until, now):
    stdscr.erase()
    height, width = stdscr.getmaxyx()
    board_outer_w = COLS * 2 + 2
    panel_w = 28
    total_w = board_outer_w + 2 + panel_w
    need_h = ROWS + 12
    if width < total_w + 4 or height < need_h:
        _put(stdscr, height // 2, max(0, (width - 34) // 2),
             "Terminal too small for Tetris.", curses.A_BOLD)
        _put(stdscr, height // 2 + 1, max(0, (width - 40) // 2),
             f"Needs at least {total_w + 4}x{need_h}. Press q to quit.")
        stdscr.refresh()
        return
    ox = (width - total_w) // 2
    oy = 2
    _put(stdscr, 0, ox, "TETRIS", curses.A_BOLD)
    if now < banner_until and engine.last_clear_label:
        text = engine.last_clear_label
        if engine.combo > 0:
            text += f"  COMBO x{engine.combo}"
        if engine.back_to_back and engine.last_clear == 4:
            text += "  BACK-TO-BACK"
        _put(stdscr, 0, ox + board_outer_w // 2 - len(text) // 2,
             text, curses.A_BOLD | _pair_for.get("O", 0))
    _box(stdscr, oy, ox, ROWS + 2, board_outer_w)

    def cell_xy(letter, ax, ay):
        return oy + 1 + (ay - HIDDEN), ox + 1 + ax * 2

    for row in range(ROWS):
        for col in range(COLS):
            letter = engine.visible_grid()[row][col]
            if letter:
                _put(stdscr, oy + 1 + row, ox + 1 + col * 2, BLOCK, _pair_for[letter])

    if not engine.game_over and engine.current is not None:
        ghost = Piece(engine.current.letter, engine.current.state,
                      engine.current.x, engine.ghost_y())
        current_cells = {(ax, ay) for ax, ay in engine.current.cells()}
        for ax, ay in ghost.cells():
            if ay >= HIDDEN and (ax, ay) not in current_cells:
                y, x = cell_xy(ghost.letter, ax, ay)
                _put(stdscr, y, x, GHOST_BLOCK,
                     _pair_for[ghost.letter] | curses.A_DIM)
        for ax, ay in engine.current.cells():
            if ay >= HIDDEN:
                y, x = cell_xy(engine.current.letter, ax, ay)
                _put(stdscr, y, x, BLOCK, _pair_for[engine.current.letter])

    px = ox + board_outer_w + 2
    _box(stdscr, oy, px, 4, panel_w, "HOLD  [c]")
    if engine.hold_letter:
        _draw_mini(stdscr, oy, px + 1, panel_w - 2, engine.hold_letter,
                   dim=not engine.can_hold)
    _box(stdscr, oy + 5, px, 17, panel_w, "NEXT")
    for index, letter in enumerate(engine.queue[:5]):
        _draw_mini(stdscr, oy + 5 + index * 3 + 1, px + 1, panel_w - 2, letter)
    stats_top = oy + 23
    for offset, (label, value) in enumerate((
        ("SCORE", f"{engine.score:,}"),
        ("BEST", f"{max(high, engine.score):,}"),
        ("LEVEL", str(engine.level)),
        ("LINES", str(engine.lines)),
        ("TIME", _fmt_time(engine.time)),
    )):
        _put(stdscr, stats_top + offset, px, label, curses.A_DIM)
        _put(stdscr, stats_top + offset, px + 10, value, curses.A_BOLD)

    help_y = stats_top + 6
    _put(stdscr, help_y, ox,
         "←→ move · ↓ soft · ↑/x rotate · z undo · space drop · "
         "c hold · p pause · r restart · q quit"[:width - 1],
         curses.A_DIM)

    if paused:
        _overlay(stdscr, ["PAUSED", "p  resume    r  restart    q  quit"])
    elif engine.game_over:
        lines = ["GAME OVER", f"Score  {engine.score:,}"]
        if engine.score >= high and engine.score > 0:
            lines.append("New best score!")
        else:
            lines.append(f"Best   {high:,}")
        lines.append("r  play again    q  quit")
        _overlay(stdscr, lines)
    stdscr.refresh()


def _game(stdscr, seed=None):
    _init_colors()
    curses.curs_set(0)
    stdscr.keypad(True)
    try:
        curses.set_escdelay(100)
    except (AttributeError, curses.error):
        pass
    stdscr.timeout(16)
    engine = Engine(seed)
    high = load_high()
    saved = False
    paused = False
    banner_until = 0.0
    locked_seen = 0
    held_dir = 0
    held_since = 0.0
    last_key_at = 0.0
    soft_held = False
    last = time.monotonic()

    while True:
        now = time.monotonic()
        dt = now - last
        last = now
        key = stdscr.getch()
        restart = False

        if key in (ord("q"), ord("Q"), 27):
            break
        if key in (ord("p"), ord("P")) and not engine.game_over:
            paused = not paused
            held_dir = 0
            soft_held = False
            last = now
        elif key in (ord("r"), ord("R")) and (engine.game_over or paused):
            restart = True
        elif not paused and not engine.game_over:
            if key in (curses.KEY_LEFT, ord("h")):
                engine.move(-1)
                held_dir, held_since, last_key_at = -1, now, now
            elif key in (curses.KEY_RIGHT, ord("l")):
                engine.move(1)
                held_dir, held_since, last_key_at = 1, now, now
            elif key in (curses.KEY_DOWN, ord("j")):
                engine.soft_drop()
                soft_held, held_since, last_key_at = True, now, now
            elif key in (curses.KEY_UP, ord("x"), ord("k")):
                engine.rotate(1)
            elif key == ord("z"):
                engine.rotate(-1)
            elif key == ord(" "):
                engine.hard_drop()
            elif key == ord("c"):
                engine.hold()

        if restart:
            engine = Engine(seed)
            paused = False
            saved = False
            held_dir = 0
            soft_held = False
            locked_seen = 0
            last = now

        if key == -1:
            if held_dir and now - held_since > DAS and now - last_key_at > ARR:
                engine.move(held_dir)
                last_key_at = now
            if soft_held and now - last_key_at > SOFT_INTERVAL:
                engine.soft_drop()
                last_key_at = now
            if now - last_key_at > 0.25:
                held_dir = 0
                soft_held = False

        if not paused and not engine.game_over:
            engine.step(dt)
        if engine.pieces_locked != locked_seen:
            locked_seen = engine.pieces_locked
            if engine.last_clear > 0:
                banner_until = now + 1.4
        if engine.game_over and not saved:
            saved = save_high(engine.score)
            high = load_high()
            saved = True

        _draw(stdscr, engine, high, paused, banner_until, now)

    if not saved:
        save_high(engine.score)


def main(argv=None):
    parser = argparse.ArgumentParser(prog="tetris", description="Tetris for the terminal.")
    parser.add_argument("--seed", type=int, default=None,
                        help="seed the piece bag for a reproducible game")
    args = parser.parse_args(argv)
    curses.wrapper(lambda stdscr: _game(stdscr, args.seed))


if __name__ == "__main__":
    main()
