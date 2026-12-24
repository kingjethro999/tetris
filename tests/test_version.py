import importlib.util
import pathlib
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("bump_version", ROOT / "scripts" / "bump_version.py")
bump_mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bump_mod)


class TestBumpRules(unittest.TestCase):
    def test_plain_patch_increment(self):
        self.assertEqual(bump_mod.bump("0.0.0"), "0.0.1")
        self.assertEqual(bump_mod.bump("1.2.3"), "1.2.4")

    def test_patch_rolls_to_minor_at_9(self):
        self.assertEqual(bump_mod.bump("0.0.9"), "0.1.0")
        self.assertEqual(bump_mod.bump("0.9.9"), "0.10.0")

    def test_minor_rolls_to_major_at_99(self):
        self.assertEqual(bump_mod.bump("0.99.9"), "1.0.0")
        self.assertEqual(bump_mod.bump("2.99.9"), "3.0.0")

    def test_invalid_versions_raise(self):
        for bad in ("", "1.2", "a.b.c", "1.2.3.4", "v1.2.3"):
            with self.assertRaises(ValueError, msg=bad):
                bump_mod.bump(bad)

    def test_sync_version_rewrites_mirrors(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            (root / "tetris").mkdir()
            init = root / "tetris" / "__init__.py"
            init.write_text('__version__ = "0.0.1"\n')
            project = root / "pyproject.toml"
            project.write_text('[project]\nversion = "0.0.1"\n')
            bump_mod.sync_version(root, "0.0.2")
            self.assertIn('"0.0.2"', init.read_text())
            self.assertIn('version = "0.0.2"', project.read_text())

    def test_repo_mirrors_agree_with_VERSION(self):
        version = (ROOT / "VERSION").read_text().strip()
        self.assertIn(f'__version__ = "{version}"',
                      (ROOT / "tetris" / "__init__.py").read_text())
        bumped = bump_mod.bump(version)
        self.assertNotEqual(bumped, version)


if __name__ == "__main__":
    unittest.main()
