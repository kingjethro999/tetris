import os
import tempfile
import unittest
from unittest import mock

from tetris.scores import default_path, load_high, save_high


class TestScores(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = os.path.join(self.tmp.name, "nested", "highscore.txt")

    def test_missing_file_loads_as_zero(self):
        self.assertEqual(load_high(self.path), 0)

    def test_save_then_load(self):
        self.assertTrue(save_high(500, self.path))
        self.assertEqual(load_high(self.path), 500)

    def test_only_a_better_score_replaces(self):
        save_high(500, self.path)
        self.assertFalse(save_high(500, self.path))
        self.assertFalse(save_high(300, self.path))
        self.assertEqual(load_high(self.path), 500)
        self.assertTrue(save_high(900, self.path))
        self.assertEqual(load_high(self.path), 900)

    def test_corrupt_file_loads_as_zero_and_can_be_saved_over(self):
        os.makedirs(os.path.dirname(self.path))
        with open(self.path, "w") as handle:
            handle.write("not-a-number\n")
        self.assertEqual(load_high(self.path), 0)
        self.assertTrue(save_high(42, self.path))
        self.assertEqual(load_high(self.path), 42)

    def test_default_path_honours_xdg_data_home(self):
        with mock.patch.dict(os.environ, {"XDG_DATA_HOME": "/tmp/xdg-test"}):
            self.assertEqual(default_path(),
                             default_path().with_name("highscore.txt"))
            self.assertTrue(str(default_path()).startswith("/tmp/xdg-test/"))


if __name__ == "__main__":
    unittest.main()
