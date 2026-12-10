# Build the DS Bot random-avatar bundle

From the repository root (Node 22 or newer; no npm install):

```sh
# Original artwork only; safe to redistribute with the bundled licenses
node integrations/ds-bot/random-avatars/tools/build.mjs

# Optional local-only variant: specify the directory containing 001.jpg through 103.jpg
node integrations/ds-bot/random-avatars/tools/build.mjs --qq-dir /path/to/your/album

# Test with generated JPEG fixtures (never reads your album)
node --test integrations/ds-bot/random-avatars/tools/test.mjs
```

### Private non-mainstream archives

The `private-fzl` build substitutes 50 selected local archive images for the 50 original PNGs. Those 50 images supply the group-chat pool; new ordinary Bots draw from them plus the 103 local classic QQ JPGs. These are user-provided third-party images, not licensed original art. Do not distribute this build. It is never included in the public build.

Use a Python 3.10+ runtime with Pillow and a private `selection.json`. The manifest has the shape `{"version":1,"selected":[...]}` with exactly 50 ordered objects. Each object has the ZIP's exact basename in `archive`, exact member filename in `member`, lowercase `sha256` of the source image bytes, `format` (`JPEG` or `PNG`), and integer `width` and `height` before EXIF rotation. The tool reads images directly from the two ZIPs without extracting their paths, verifies selected bytes, rotates/crops to square, and writes 50 indexed 192×192 PNGs with no source metadata to a **new** directory under the system temporary directory or the repository's ignored integration `local/`.

```sh
# Use a Python executable with Pillow; folder parent must already exist.
python3 integrations/ds-bot/random-avatars/tools/normalize-fzl.py \
  --selection /path/to/private/selection.json \
  --archive /path/to/first.zip --archive /path/to/second.zip \
  --output integrations/ds-bot/local/normalized-fzl

node integrations/ds-bot/random-avatars/tools/build.mjs \
  --qq-dir /path/to/your/classic/album \
  --fzl-dir integrations/ds-bot/local/normalized-fzl

# CLI and adversarial-archive tests with generated pictures only
python3 integrations/ds-bot/random-avatars/tools/test-normalize-fzl.py -v
```

### Installer output

All builds are below the Git-ignored `integrations/ds-bot/local/random-avatars-builds/`. Choose the `public`, `private`, or `private-fzl` subdirectory and its `ds-bot-random-avatars-<variant>.zip`. Each ZIP extracts to a single `ds-bot-random-avatars` directory with `package.json` directly inside. The unpacked directory, with the same contents, is next to the ZIP. All variants use the same package identity and version; uninstall the old variant before installing the other. Follow the [plugin installation guide](../README.md).

- The public build takes only the listed runtime/license/locale files and 50 byte-pinned original PNGs. Source-local indexes, private JPEGs, tests, build tools and preview sheets are never included. When intentionally changing the artwork, verify the generator, review the new art, and update the ordered artwork digest in the builder.
- The private build additionally reads exactly the numbered baseline JPGs `001.jpg`–`103.jpg` from the named directory. Supply square, three-component baseline JPEGs of at most 2048 px per side; unnumbered contact sheets are not inputs. Each JPEG is re-encoded to 160×160 without original EXIF, comments or ancillary metadata. Do not distribute the private build or any of its images. The plugin's room pool remains the 50 original pictures; the 103 local images extend its Bot pool only.
- The builder never edits the input album, the plugin source, or any installed DS Bot. It validates inputs and stages/verifies the new directory and ZIP before replacing a prior, unmodified managed build. If a prior directory was changed or contains unmanaged files, move it aside before rebuilding. Only one build of a given variant can run at a time; if an interrupted process leaves `.public-build.lock`, `.private-build.lock`, or `.private-fzl-build.lock`, first confirm that process has stopped before removing the empty lock directory. The `.build.json` sidecar records relative entry hashes and the archive hash, not the album path.
- All archive entries are sorted with fixed timestamps and contain validated local bytes. Rebuilding with identical inputs on the same Node runtime yields the same ZIP SHA-256; an independent `unzip -t` can verify the archive CRCs.
