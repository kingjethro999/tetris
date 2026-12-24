import unittest

from tetris.pieces import BOX, LETTERS, Bag, cells, kicks_for, spawn_x


class TestShapes(unittest.TestCase):
    def test_every_piece_has_four_cells_in_every_state(self):
        for letter in LETTERS:
            for state in range(4):
                self.assertEqual(len(cells(letter, state)), 4, (letter, state))

    def test_cells_stay_inside_the_box(self):
        for letter in LETTERS:
            for state in range(4):
                for cx, cy in cells(letter, state):
                    self.assertTrue(0 <= cx < BOX[letter], (letter, state))
                    self.assertTrue(0 <= cy < BOX[letter], (letter, state))

    def test_four_clockwise_turns_return_to_spawn(self):
        for letter in LETTERS:
            self.assertEqual(cells(letter, 4), cells(letter, 0), letter)
            self.assertEqual(cells(letter, 1), cells(letter, 5), letter)

    def test_non_o_pieces_have_four_distinct_states(self):
        for letter in LETTERS:
            if letter == "O":
                continue
            states = {frozenset(cells(letter, s)) for s in range(4)}
            self.assertEqual(len(states), 4, letter)

    def test_o_piece_never_changes(self):
        for state in range(4):
            self.assertEqual(cells("O", state), cells("O", 0))

    def test_spawn_orientations(self):
        self.assertEqual(cells("I", 0), ((0, 1), (1, 1), (2, 1), (3, 1)))
        self.assertEqual(cells("I", 1), ((2, 0), (2, 1), (2, 2), (2, 3)))
        self.assertIn((1, 0), cells("T", 0))  # T points up at spawn
        self.assertNotIn((1, 2), cells("T", 0))


class TestBag(unittest.TestCase):
    def test_each_bag_is_a_permutation(self):
        bag = Bag(seed=99)
        for _ in range(5):
            drawn = [bag.next() for _ in range(7)]
            self.assertEqual(sorted(drawn), sorted(LETTERS))

    def test_seeded_bag_is_reproducible(self):
        first = [Bag(seed=42).next() for _ in range(1)]
        a, b = Bag(seed=42), Bag(seed=42)
        self.assertEqual([a.next() for _ in range(14)],
                         [b.next() for _ in range(14)])
        self.assertTrue(first)


class TestKicksAndSpawn(unittest.TestCase):
    def test_i_has_wider_kicks_than_the_rest(self):
        self.assertIn((0, -2), kicks_for("I"))
        self.assertIn((-2, 0), kicks_for("I"))
        self.assertNotIn((0, -2), kicks_for("T"))

    def test_every_piece_spawns_inside_a_ten_wide_board(self):
        for letter in LETTERS:
            x = spawn_x(letter, cols=10)
            self.assertGreaterEqual(x, 0, letter)
            self.assertLessEqual(x + BOX[letter], 10, letter)


if __name__ == "__main__":
    unittest.main()
