#!/usr/bin/env python3
"""Offline CLI regressions with generated avatars; no personal archive access."""

from hashlib import sha256
from io import BytesIO
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import re
import stat
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
import warnings
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import zlib

from PIL import Image, ImageDraw, PngImagePlugin

SCRIPT = Path(__file__).with_name("normalize-fzl.py")
sys.dont_write_bytecode = True


class NormalizerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = []
        for i in range(50):
            mode = "JPEG" if i % 2 else "PNG"
            image = Image.new("RGB", (210 + i, 214), ((31 * i) % 255, (41 * i) % 255, (17 * i) % 255))
            ImageDraw.Draw(image).ellipse((21 + i, 19, 125 + i, 172), fill=(255, 23, 221))
            data = BytesIO()
            metadata = PngImagePlugin.PngInfo()
            metadata.add_text("Comment", "never copy this marker")
            image.save(data, mode, **({"pnginfo": metadata} if mode == "PNG" else {"comment": b"never copy this marker"}))
            cls.fixture.append((data.getvalue(), mode, image.size))

    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name)
        self.zips = [self.path / "local-source-a.zip", self.path / "local-source-b.zip"]
        self.manifest = self.path / "selection.json"
        self.out = self.path / "new-pool"
        selected = []
        for j, filename in enumerate(self.zips):
            with ZipFile(filename, "w", ZIP_DEFLATED) as archive:
                for i, (picture, mode, size) in enumerate(self.fixture[j * 25:j * 25 + 25], 1):
                    name = f"子目录/{i:03d}.{'png' if mode == 'PNG' else 'jpg'}"
                    archive.writestr(name, picture)
                    selected.append({"archive": filename.name, "member": name, "sha256": sha256(picture).hexdigest(),
                                     "format": mode, "width": size[0], "height": size[1]})
        self.selected = selected
        self.save_selection()

    def save_selection(self):
        self.manifest.write_text(json.dumps({"version": 1, "selected": self.selected}, ensure_ascii=False), encoding="utf-8")

    def run_cli(self):
        return subprocess.run([sys.executable, str(SCRIPT), "--selection", str(self.manifest), "--archive", str(self.zips[0]),
                               "--archive", str(self.zips[1]), "--output", str(self.out)], capture_output=True, text=True, check=False)

    def test_success_is_metadata_free_byte_reproducible_and_read_only(self):
        inputs = [sha256(path.read_bytes()).digest() for path in [*self.zips, self.manifest]]
        result = self.run_cli()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Normalized 50 private", result.stdout)
        self.assertEqual([p.name for p in sorted(self.out.iterdir())], [f"{i:03d}.png" for i in range(1, 51)])
        self.assertEqual(self.out.stat().st_mode & 0o777, 0o700)
        self.assertEqual(list(self.path.glob('.normalize-fzl-*')), [])
        first = []
        for p in sorted(self.out.iterdir()):
            self.assertEqual(p.stat().st_mode & 0o777, 0o600)
            raw = p.read_bytes()
            first.append(sha256(raw).digest())
            self.assertTrue(raw.startswith(b"\x89PNG\r\n\x1a\n"))
            self.assertNotIn(b"never copy this marker", raw)
            self.assertEqual(struct.unpack_from(">IIBBBBB", raw, 16), (192, 192, 8, 3, 0, 0, 0))
            offset, chunks = 8, []
            while offset < len(raw):
                size, kind = struct.unpack_from(">I4s", raw, offset)
                end = offset + 8 + size
                self.assertEqual(zlib.crc32(raw[offset + 4:end]), struct.unpack_from(">I", raw, end)[0])
                chunks.append(kind)
                offset = end + 4
            self.assertEqual(chunks, [b"IHDR", b"PLTE", b"IDAT", b"IEND"])
            with Image.open(BytesIO(raw)) as output:
                output.load()
                self.assertEqual(output.mode, "P")
        self.assertEqual(len(set(first)), 50)
        self.assertEqual([sha256(path.read_bytes()).digest() for path in [*self.zips, self.manifest]], inputs)
        self.assertRegex(self.run_cli().stderr, re.compile("output directory already exists"))
        self.assertEqual([sha256(p.read_bytes()).digest() for p in sorted(self.out.iterdir())], first)
        self.assertEqual(list(self.path.glob('.normalize-fzl-*')), [])
        self.out = self.path / "new-pool-again"
        result = self.run_cli()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual([sha256(p.read_bytes()).digest() for p in sorted(self.out.iterdir())], first)

    def expect_failure(self, message):
        result = self.run_cli()
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertIn(message, result.stderr)
        self.assertFalse(self.out.exists())

    def test_publication_does_not_replace_a_destination_created_after_preflight(self):
        spec = spec_from_file_location('fzl_normalizer', SCRIPT)
        normalizer = module_from_spec(spec)
        spec.loader.exec_module(normalizer)
        self.out.mkdir()
        note = self.out / 'keep-me.txt'
        note.write_text('user data', encoding='utf-8')
        with self.assertRaises(FileExistsError):
            normalizer.publish_pool(self.out, [b'fixture'])
        self.assertEqual(note.read_text(encoding='utf-8'), 'user data')
        self.assertEqual(list(self.out.iterdir()), [note])
        self.assertEqual(list(self.path.glob('.normalize-fzl-*')), [])

    def test_hash_mismatch_leaves_no_output(self):
        self.selected[-1]["sha256"] = "0" * 64
        self.save_selection()
        self.expect_failure("did not match their selected SHA-256")

    def test_pillow_dimensions_rechecked(self):
        self.selected[0]["width"] -= 1
        self.save_selection()
        self.expect_failure("image type or dimensions changed")

    def test_duplicate_selection_rejected(self):
        self.selected[-1] = self.selected[0]
        self.save_selection()
        self.expect_failure("duplicate members or source image bytes")

    def test_traversal_rejected_even_when_entry_not_selected(self):
        with ZipFile(self.zips[1], "a", ZIP_DEFLATED) as archive:
            archive.writestr("../never-extract.jpg", b"do not extract")
        self.expect_failure("unsafe, duplicate, encrypted, or oversized member")
        self.assertFalse((self.path.parent / "never-extract.jpg").exists())

    def test_symlink_rejected_even_when_entry_not_selected(self):
        info = ZipInfo("symlink.jpg")
        info.create_system = 3
        info.external_attr = (stat.S_IFLNK | 0o777) << 16
        with ZipFile(self.zips[1], "a", ZIP_DEFLATED) as archive:
            archive.writestr(info, "other.jpg")
        self.expect_failure("unsafe, duplicate, encrypted, or oversized member")

    def test_duplicate_archive_name_rejected(self):
        with warnings.catch_warnings(), ZipFile(self.zips[1], "a", ZIP_DEFLATED) as archive:
            warnings.simplefilter("ignore", UserWarning)
            archive.writestr(self.selected[-1]["member"], b"collision")
        self.expect_failure("unsafe, duplicate, encrypted, or oversized member")


if __name__ == "__main__":
    unittest.main()
