import unittest

from tetris.engine import (
    COLS, HEIGHT, HIDDEN, LOCK_DELAY, ROWS, Engine, Piece, gravity_interval,
)
from tetris.pieces import cells


def place(engine, letter, state, x, y):
    engine.current = Piece(letter, state, x, y)
    engine._gravity_acc = 0.0
    engine._lock_timer = 0.0
    engine._lock_resets = 0
    return engine.current


def well(engine, rows_from_bottom, gap_col=COLS - 1):
    """Fill the last `rows_from_bottom` rows except one column."""
    for depth in range(1, rows_from_bottom + 1):
        engine.grid[HEIGHT - depth] = [
            None if col == gap_col else "I" for col in range(COLS)
        ]


class TestMovement(unittest.TestCase):
    def setUp(self):
        self.engine = Engine(seed=11)

    def test_fresh_engine(self):
        e = self.engine
        self.assertFalse(e.game_over)
        self.assertIsNotNone(e.current)
        self.assertEqual(len(e.visible_grid()), ROWS)
        self.assertGreaterEqual(len(e.queue), 5)
        self.assertEqual((e.score, e.lines, e.level), (0, 0, 1))

    def test_move_stops_at_walls(self):
        e = self.engine
        place(e, "T", 0, 5, 5)
        for _ in range(10):
            e.move(-1)
        self.assertEqual(e.current.x, 0)
        for _ in range(10):
            e.move(1)
        self.assertEqual(e.current.x, COLS - 3)

    def test_rotate_cycles_both_ways(self):
        e = self.engine
        place(e, "T", 0, 3, 5)
        for expected in (1, 2, 3, 0):
            self.assertTrue(e.rotate(1))
            self.assertEqual(e.current.state, expected)
        self.assertTrue(e.rotate(-1))
        self.assertEqual(e.current.state, 3)

    def test_floor_rotation_needs_kicks_but_works(self):
        e = self.engine
        for letter in "IOTSZJL":
            max_cy = max(cy for _, cy in cells(letter, 0))
            place(e, letter, 0, 3, HEIGHT - 1 - max_cy)
            self.assertTrue(e.rotate(1), letter)

    def test_wall_rotation_works(self):
        e = self.engine
        for letter in "IOTSZJL":
            place(e, letter, 1, 0, 10)
            self.assertTrue(e.rotate(1), letter)

    def test_ghost_y_on_empty_board(self):
        e = self.engine
        place(e, "T", 0, 3, 0)
        self.assertEqual(e.ghost_y(), HEIGHT - 2)

    def test_soft_drop_scores_and_stops_at_floor(self):
        e = self.engine
        place(e, "T", 0, 3, HEIGHT - 4)
        self.assertTrue(e.soft_drop())
        self.assertEqual(e.current.y, HEIGHT - 3)
        self.assertEqual(e.score, 1)
        place(e, "T", 0, 3, HEIGHT - 2)
        self.assertFalse(e.soft_drop())
        self.assertEqual(e.score, 1)

    def test_hard_drop_scores_locks_and_respawns(self):
        e = self.engine
        place(e, "T", 0, 3, 2)
        distance = e.hard_drop()
        self.assertEqual(distance, HEIGHT - 4)
        self.assertEqual(e.score, 2 * distance)
        self.assertEqual(e.pieces_locked, 1)
        self.assertTrue(e.can_hold)
        self.assertEqual(e.grid[HEIGHT - 1][3], "T")
        self.assertEqual(e.grid[HEIGHT - 2][4], "T")


class TestTiming(unittest.TestCase):
    def setUp(self):
        self.engine = Engine(seed=11)

    def test_gravity_interval_shrinks_and_floors(self):
        self.assertGreater(gravity_interval(1), gravity_interval(2))
        self.assertGreater(gravity_interval(2), gravity_interval(3))
        self.assertEqual(gravity_interval(200), 0.08)

    def test_piece_falls_after_one_interval(self):
        e = self.engine
        place(e, "T", 0, 3, 5)
        e.step(gravity_interval(1) * 0.4)
        self.assertEqual(e.current.y, 5)
        e.step(gravity_interval(1) * 1.2)
        self.assertEqual(e.current.y, 6)

    def test_lock_delay_before_locking(self):
        e = self.engine
        place(e, "T", 0, 3, HEIGHT - 2)
        e.step(LOCK_DELAY - 0.05)
        self.assertEqual(e.pieces_locked, 0)
        e.step(0.1)
        self.assertEqual(e.pieces_locked, 1)

    def test_moving_a_grounded_piece_restarts_lock_delay(self):
        e = self.engine
        place(e, "T", 0, 3, HEIGHT - 2)
        e.step(LOCK_DELAY - 0.1)
        self.assertTrue(e.move(1))
        e.step(LOCK_DELAY - 0.1)
        self.assertEqual(e.pieces_locked, 0)
        e.step(0.2)
        self.assertEqual(e.pieces_locked, 1)


class TestHold(unittest.TestCase):
    def test_hold_once_per_drop_and_swap_roundtrip(self):
        e = Engine(seed=11)
        original = e.current.letter
        self.assertTrue(e.hold())
        self.assertEqual(e.hold_letter, original)
        self.assertFalse(e.can_hold)
        self.assertFalse(e.hold())  # second hold before a lock is refused
        e.hard_drop()
        self.assertTrue(e.can_hold)
        after_lock = e.current.letter
        self.assertTrue(e.hold())
        self.assertEqual(e.current.letter, original)
        self.assertEqual(e.hold_letter, after_lock)

    def test_queue_stays_filled(self):
        e = Engine(seed=11)
        for _ in range(10):
            e.hard_drop()
        self.assertGreaterEqual(len(e.queue), 5)
        self.assertNotIn(None, e.queue)


class TestScoring(unittest.TestCase):
    def setUp(self):
        self.engine = Engine(seed=3)

    def drop_vertical_i(self, e):
        place(e, "I", 1, 7, HEIGHT - 8)
        return e.hard_drop()

    def test_single_clear_shifts_rows_above_down(self):
        e = self.engine
        well(e, 1)
        e.grid[HEIGHT - 2][0] = "J"
        place(e, "I", 1, 7, HEIGHT - 6)
        before = e.score
        e.hard_drop()
        self.assertEqual(e.last_clear, 1)
        self.assertEqual(e.last_clear_label, "SINGLE")
        self.assertEqual(e.lines, 1)
        self.assertEqual(e.score - before, 104)  # 100 points + 2x2 drop
        self.assertEqual(e.grid[HEIGHT - 1][0], "J")

    def test_tetris_then_back_to_back(self):
        e = self.engine
        well(e, 4)
        self.drop_vertical_i(e)
        self.assertEqual((e.last_clear, e.last_clear_label), (4, "TETRIS"))
        self.assertEqual(e.score, 808)  # 800 + 2x4 drop
        self.assertTrue(e.back_to_back)
        well(e, 4)
        before = e.score
        self.drop_vertical_i(e)
        # 1200 back-to-back + 50 combo + 8 drop points, all at level 1.
        self.assertEqual(e.score - before, 1258)
        self.assertEqual(e.combo, 1)

    def test_combo_resets_on_a_non_clearing_lock(self):
        e = self.engine
        well(e, 1)
        place(e, "I", 1, 7, HEIGHT - 6)
        e.hard_drop()
        self.assertEqual(e.combo, 0)
        e.hard_drop()  # drops whatever spawned next, clears nothing
        self.assertEqual(e.combo, -1)
        self.assertFalse(e.back_to_back)

    def test_level_up_uses_old_level_for_points(self):
        e = self.engine
        e.lines = 9
        well(e, 1)
        place(e, "I", 1, 7, HEIGHT - 6)
        before = e.score
        e.hard_drop()
        self.assertEqual(e.score - before, 104)
        self.assertEqual((e.lines, e.level), (10, 2))


class TestGameOver(unittest.TestCase):
    def test_blocked_spawn_ends_game(self):
        e = Engine(seed=3)
        for row in (HIDDEN - 2, HIDDEN - 1):
            e.grid[row] = ["I"] * COLS
        e._spawn("T")
        self.assertTrue(e.game_over)

    def test_locking_above_the_field_ends_game(self):
        e = Engine(seed=3)
        e.grid[HIDDEN] = ["I"] * COLS
        place(e, "T", 0, 3, HIDDEN - 2)
        e.hard_drop()
        self.assertTrue(e.game_over)

    def test_naive_play_ends_and_counts_pieces(self):
        e = Engine(seed=7)
        guard = 0
        while not e.game_over and guard < 500:
            e.hard_drop()
            guard += 1
        self.assertTrue(e.game_over)
        self.assertEqual(e.pieces_locked, guard)


if __name__ == "__main__":
    unittest.main()
