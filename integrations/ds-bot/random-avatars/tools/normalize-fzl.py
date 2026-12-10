#!/usr/bin/env python3
"""Normalize a verified local selection of 50 archived avatars without extracting archives."""

import argparse
from contextlib import ExitStack, contextmanager
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import re
import stat
import struct
import sys
import tempfile
import warnings
from zipfile import BadZipFile, ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo
import zlib

from PIL import Image, ImageOps

COUNT = 50
SIZE = 192
MAX_EDGE = 4096
MAX_SOURCE = 8 * 1024 * 1024
MAX_ZIP = 32 * 1024 * 1024
MAX_TOTAL = 64 * 1024 * 1024
MAX_OUTPUT = 119_982
EXPECTED_FIELDS = {"archive", "member", "sha256", "format", "width", "height"}
SAFE_HASH = re.compile(r"[a-f0-9]{64}\Z")
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"


class InvalidInput(ValueError):
    pass


@contextmanager
def read_regular(path, limit):
    # O_NOFOLLOW defends against a last-component link swapped in before open;
    # O_NONBLOCK prevents opening a replaced FIFO from blocking the tool.
    if not stat.S_ISREG(path.lstat().st_mode):
        raise InvalidInput("inputs must be regular files, not symbolic links")
    flags = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
    descriptor = os.open(path, flags | getattr(os, "O_BINARY", 0))
    with os.fdopen(descriptor, "rb") as stream:
        metadata = os.fstat(stream.fileno())
        if not stat.S_ISREG(metadata.st_mode) or not 0 < metadata.st_size <= limit:
            raise InvalidInput("an input is empty, too large, or not a regular file")
        yield stream


def safe_name(name):
    return (type(name) is str and bool(name)
            and not any(ord(c) < 32 or ord(c) == 127 or c in "\\:" for c in name)
            and all(part not in ("", ".", "..") for part in name.split("/")))


def index_archive(archive):
    infos = archive.infolist()
    if len(infos) > 512 or sum(info.file_size for info in infos) > MAX_TOTAL:
        raise InvalidInput("archive has too many members or too much uncompressed data")
    seen = set()
    images = {}
    for info in infos:
        # zipfile trims NULs; check the original name as well as the name it exposes.
        is_directory = info.is_dir()
        name = info.filename[:-1] if is_directory else info.filename
        kind = stat.S_IFMT(info.external_attr >> 16)
        allowed_type = stat.S_IFDIR if is_directory else stat.S_IFREG
        if (info.orig_filename != info.filename or not safe_name(name) or name in seen
                or kind not in (0, allowed_type) or info.flag_bits & 1
                or info.compress_type not in (ZIP_STORED, ZIP_DEFLATED)
                or info.file_size > MAX_SOURCE or (is_directory and info.file_size != 0)):
            raise InvalidInput("archive contains an unsafe, duplicate, encrypted, or oversized member")
        seen.add(name)
        if not is_directory:
            images[name] = info
    return images


def read_selection(path, archive_names):
    with read_regular(path, 64 * 1024) as stream:
        contents = stream.read(64 * 1024 + 1)
    if len(contents) > 64 * 1024:
        raise InvalidInput("selection manifest is too large")
    obj = json.loads(contents)
    if (type(obj) is not dict or set(obj) != {"version", "selected"}
            or type(obj["version"]) is not int or obj["version"] != 1
            or type(obj["selected"]) is not list or len(obj["selected"]) != COUNT):
        raise InvalidInput(f"selection must contain one ordered list of exactly {COUNT} images (version 1)")
    paths, hashes = set(), set()
    for row in obj["selected"]:
        if (type(row) is not dict or set(row) != EXPECTED_FIELDS
                or type(row["archive"]) is not str or row["archive"] not in archive_names
                or not safe_name(row["member"]) or Path(row["member"]).suffix.lower() not in (".jpg", ".jpeg", ".png")
                or type(row["sha256"]) is not str or not SAFE_HASH.fullmatch(row["sha256"])
                or row["format"] not in ("JPEG", "PNG")
                or any(type(row[key]) is not int or not 1 <= row[key] <= MAX_EDGE for key in ("width", "height"))):
            raise InvalidInput("selection contains an invalid image record")
        key = (row["archive"], row["member"])
        if key in paths or row["sha256"] in hashes:
            raise InvalidInput("selection contains duplicate members or source image bytes")
        paths.add(key)
        hashes.add(row["sha256"])
    return obj["selected"]


def png_chunk(kind, payload):
    return (struct.pack(">I", len(payload)) + kind + payload
            + struct.pack(">I", zlib.crc32(kind + payload)))


def to_indexed_png(raw, row):
    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)
        with Image.open(BytesIO(raw), formats=["JPEG", "PNG"]) as opened:
            if (opened.format != row["format"] or opened.size != (row["width"], row["height"])
                    or getattr(opened, "n_frames", 1) != 1):
                raise InvalidInput("image type or dimensions changed, or image is animated")
            opened.load()
            source = ImageOps.exif_transpose(opened).convert("RGBA")
    background = Image.new("RGBA", source.size, (18, 14, 22, 255))
    square = ImageOps.fit(Image.alpha_composite(background, source).convert("RGB"),
                          (SIZE, SIZE), Image.Resampling.LANCZOS)
    indexed = square.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    # Write just four chunks; none of the original metadata is carried over.
    pixels = indexed.tobytes()
    palette = bytes(indexed.getpalette())
    scanlines = b"".join(b"\x00" + pixels[i:i + SIZE] for i in range(0, len(pixels), SIZE))
    packed = (PNG_MAGIC + png_chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 3, 0, 0, 0))
              + png_chunk(b"PLTE", palette) + png_chunk(b"IDAT", zlib.compress(scanlines, 9))
              + png_chunk(b"IEND", b""))
    if len(packed) > MAX_OUTPUT:
        raise InvalidInput("the normalized image would exceed DS Bot's avatar limit")
    return packed, sha256(indexed.convert("RGB").tobytes()).digest()


def private_output(path):
    # Destinations may be a true temporary folder or the repository's ignored local
    # area, never the plugin source tree or a user's DS Bot configuration directory.
    parent = path.parent.resolve(strict=True)
    destination = parent / path.name
    local = Path(__file__).resolve().parents[2] / "local"
    temp = Path(tempfile.gettempdir()).resolve()
    in_local = parent.is_relative_to(local) and local.is_dir() and not local.is_symlink()
    if not (parent.is_relative_to(temp) or in_local):
        raise InvalidInput("output must be under the system temporary directory or integrations/ds-bot/local")
    if in_local:
        with read_regular(local / ".gitignore", 4096) as stream:
            if stream.read().decode("utf-8").strip() != "*\n!.gitignore":
                raise InvalidInput("the integration local directory is not ignored by Git")
    if destination.exists() or destination.is_symlink():
        raise InvalidInput("output directory already exists; choose a new path")
    return destination


def publish_pool(output, normalized):
    # Stage in the same validated parent. Cleanup only ever targets the private
    # TemporaryDirectory; neither an existing nor an imperfect output is removed.
    with tempfile.TemporaryDirectory(prefix=".normalize-fzl-", dir=output.parent) as directory:
        stage = Path(directory)
        for i, packed in enumerate(normalized, 1):
            with open(stage / f"{i:03d}.png", "xb", opener=lambda path, flags: os.open(path, flags, 0o600)) as stream:
                stream.write(packed)
        output.mkdir(mode=0o700)  # Exclusive, even if another tool made it after preflight.
        for file in sorted(stage.iterdir()):
            # Same-filesystem hardlink publishes each complete file without
            # replacing any existing entry. Incomplete output on disk I/O
            # failures is rejected by the installer builder's exact-file check.
            os.link(file, output / file.name, follow_symlinks=False)


def normalize(selection, archive_paths, output):
    output = private_output(output)
    paths = {p.name: p for p in archive_paths}
    if len(archive_paths) != 2 or len(paths) != 2 or any(not safe_name(n) or not n.lower().endswith(".zip") for n in paths):
        raise InvalidInput("give two different ZIP files, with unique base names")
    rows = read_selection(selection, paths)
    normalized = []
    pixels = set()
    with ExitStack() as stack:
        archives = {}
        for name, path in paths.items():
            stream = stack.enter_context(read_regular(path, MAX_ZIP))
            archive = stack.enter_context(ZipFile(stream))
            archives[name] = archive, index_archive(archive)
        for i, row in enumerate(rows, 1):
            try:
                archive, images = archives[row["archive"]]
                info: ZipInfo = images[row["member"]]
                with archive.open(info, "r") as stream:
                    raw = stream.read(MAX_SOURCE + 1)
                if len(raw) != info.file_size or len(raw) > MAX_SOURCE or sha256(raw).hexdigest() != row["sha256"]:
                    raise InvalidInput("archive bytes did not match their selected SHA-256")
                packed, image_hash = to_indexed_png(raw, row)
                if image_hash in pixels:
                    raise InvalidInput("duplicate decoded normalized picture")
                pixels.add(image_hash)
                normalized.append(packed)
            except (OSError, ValueError, KeyError, RuntimeError, SyntaxError, Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
                raise InvalidInput(f"cannot normalize selected image {i:03d}: {exc}") from exc
    publish_pool(output, normalized)
    return normalized


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--selection", type=Path, required=True)
    parser.add_argument("--archive", type=Path, action="append", required=True, help="supply exactly two archives")
    parser.add_argument("--output", type=Path, required=True, help="new directory under ignored local/ or system temp")
    options = parser.parse_args()
    try:
        result = normalize(options.selection, options.archive, options.output)
    except (OSError, ValueError, RuntimeError, BadZipFile) as exc:
        print(f"Non-mainstream normalization failed: {exc}", file=sys.stderr)
        return 1
    print(f"Normalized {len(result)} private {SIZE}x{SIZE} PNGs ({sum(map(len, result))} bytes). Do not redistribute.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
