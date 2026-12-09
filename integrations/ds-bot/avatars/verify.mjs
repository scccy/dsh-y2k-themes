#!/usr/bin/env node
// Contract check for the original Y2K avatar pack, against the real DS Bot avatar code.
//
//   node integrations/ds-bot/avatars/verify.mjs
//
// What it proves, without launching the app:
//   1. Every file the manifest lists is a real 8-bit palette PNG (colour type 3) at
//      320x320, non-interlaced, and its bytes still match the manifest's size and
//      sha256 — the pack is reproducible from `node generate.mjs`.
//   2. DS Bot's own validator accepts each file: `readAvatar` (host/avatar.js), the
//      function behind create_bot / update_bot / create_group / update_group, reads
//      the file from disk into an `avatar.image` data URL under MAX_AVATAR_IMAGE, and
//      the bytes come back out unchanged. One PNG therefore works for a Bot and for a
//      group.
//   3. Both tools that set an avatar call that same validator, and the avatar library
//      would import the pack as 16 distinct photos (it keys each photo by sha256).
//   4. The preview sheets exist with the layout generate.mjs draws, and nothing in the
//      pack points at a file outside it (no links, no images fetched from the network).
//
// Point DS_BOT_REPO at a DS Bot checkout if it is not at <repo>/DS-Bot.

import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const DS_BOT = resolve(process.env.DS_BOT_REPO ?? join(HERE, '..', '..', '..', 'DS-Bot'))
const PIXELS = 320

const problems = []
let checks = 0
const expect = (ok, message) => {
  checks++
  if (!ok) problems.push(message)
}
const isFile = path => {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

// ---- 0. the DS Bot code this pack is validated against ------------------------------
const host = await import(pathToFileURL(join(DS_BOT, 'ds-bot/src/host/avatar.js')).href)
const { MAX_AVATAR_IMAGE } = await import(pathToFileURL(join(DS_BOT, 'ds-bot/src/host/constants.js')).href)
// Base64 is four characters per three bytes plus the mime prefix: host/avatar.js:13
const MAX_BYTES = Math.floor((MAX_AVATAR_IMAGE - 'data:image/jpeg;base64,'.length) / 4) * 3

// ---- 1. PNG structure ---------------------------------------------------------------
const ihdrOf = bytes => {
  const signature = '\x89PNG\r\n\x1a\n'
  if (bytes.length < 33 || bytes.subarray(0, 8).toString('latin1') !== signature) return undefined
  if (bytes.subarray(12, 16).toString('latin1') !== 'IHDR') return undefined
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    depth: bytes[24],
    colorType: bytes[25],
    interlace: bytes[28],
  }
}

// Decode a palette PNG back to its pixel indices: the five filter types of the PNG
// spec, one byte per pixel. Returns undefined when the file is not a clean 8-bit
// palette PNG.
const decodePalette = bytes => {
  const chunks = []
  let at = 8
  while (at + 8 <= bytes.length) {
    const length = bytes.readUInt32BE(at)
    const type = bytes.subarray(at + 4, at + 8).toString('latin1')
    chunks.push({ type, data: bytes.subarray(at + 8, at + 8 + length) })
    at += 12 + length
    if (type === 'IEND') break
  }
  const ihdr = chunks.find(chunk => chunk.type === 'IHDR')
  const plte = chunks.find(chunk => chunk.type === 'PLTE')
  if (!ihdr || !plte) return undefined
  if (ihdr.data[8] !== 8 || ihdr.data[9] !== 3) return undefined
  const width = ihdr.data.readUInt32BE(0)
  const height = ihdr.data.readUInt32BE(4)
  const raw = inflateSync(Buffer.concat(chunks.filter(chunk => chunk.type === 'IDAT').map(chunk => chunk.data)))
  const stride = width + 1
  if (raw.length !== stride * height) return undefined
  const out = Buffer.alloc(width * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * stride]
    const line = raw.subarray(y * stride + 1, y * stride + stride)
    const up = y > 0 ? out.subarray((y - 1) * width, y * width) : undefined
    const cur = out.subarray(y * width, (y + 1) * width)
    for (let x = 0; x < width; x++) {
      const a = x > 0 ? cur[x - 1] : 0
      const b = up === undefined ? 0 : up[x]
      const c = up === undefined || x === 0 ? 0 : up[x - 1]
      const value = line[x]
      const paeth = Math.abs(b - c) <= Math.abs(a - c) && Math.abs(b - c) <= Math.abs(a + b - 2 * c) ? a : Math.abs(a - c) <= Math.abs(a + b - 2 * c) ? b : c
      const add = [0, 0, a, Math.floor((a + b) / 2), paeth][filter]
      if (add === undefined) return undefined
      cur[x] = (value + add) & 0xff
    }
  }
  return { width, height, indices: out, paletteLength: plte.data.length / 3, transparent: chunks.some(chunk => chunk.type === 'tRNS') }
}

const manifestPath = join(HERE, 'manifest.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
expect(manifest.pack === 'dsbot-y2k-avatars', 'manifest pack must be dsbot-y2k-avatars')
expect(manifest.license === 'CC0-1.0', 'manifest license must be CC0-1.0')
expect(manifest.pixels === PIXELS, `manifest pixels must be ${PIXELS}`)
expect(Array.isArray(manifest.items), 'manifest items must be an array')

const bots = manifest.items.filter(item => item.kind === 'bot')
const groups = manifest.items.filter(item => item.kind === 'group')
expect(bots.length === 12, `want 12 Bot avatars, found ${bots.length}`)
expect(groups.length === 4, `want 4 group avatars, found ${groups.length}`)

const ids = new Set(manifest.items.map(item => item.id))
expect(ids.size === manifest.items.length, 'every avatar id must be unique')
const hashes = new Set(manifest.items.map(item => item.sha256))
expect(hashes.size === manifest.items.length, 'every avatar must be a different image')

const files = []
for (const item of manifest.items) {
  const path = join(HERE, item.file)
  if (!isFile(path)) {
    expect(false, `${item.file} is missing`)
    continue
  }
  files.push(item.file)
  const bytes = readFileSync(path)
  const head = ihdrOf(bytes)
  expect(head !== undefined, `${item.file} is not a PNG`)
  if (head) {
    expect(head.width === PIXELS && head.height === PIXELS, `${item.file} must be ${PIXELS}x${PIXELS}, got ${head.width}x${head.height}`)
    expect(head.depth === 8, `${item.file} must be 8-bit, got ${head.depth}`)
    expect(head.colorType === 3, `${item.file} must be a palette PNG, got colour type ${head.colorType}`)
    expect(head.interlace === 0, `${item.file} must not be interlaced`)
  }
  expect(bytes.length < MAX_BYTES, `${item.file} is ${bytes.length} B, over DS Bot's ${MAX_BYTES} B limit`)
  expect(item.bytes === bytes.length, `${item.file} is ${bytes.length} B, manifest says ${item.bytes} — rerun generate.mjs`)
  expect(item.sha256 === createHash('sha256').update(bytes).digest('hex'), `${item.file} sha256 differs from manifest — rerun generate.mjs`)
  expect(item.colors >= 2 && item.colors <= 64, `${item.file} should carry a small palette, manifest says ${item.colors} colors`)

  // The picture itself: 32x32 logical pixels, each drawn as an exact 10x10 block, so
  // DS Bot's 160x160 crop lands on block edges instead of smearing them.
  const decoded = decodePalette(bytes)
  expect(decoded !== undefined, `${item.file} does not decode as an 8-bit palette PNG`)
  if (decoded) {
    expect(decoded.width === PIXELS && decoded.height === PIXELS, `${item.file} decodes to ${decoded.width}x${decoded.height}`)
    expect(!decoded.transparent, `${item.file} must be opaque (no tRNS chunk)`)
    const block = PIXELS / manifest.grid
    expect(Number.isInteger(block), `${PIXELS} must split into ${manifest.grid} whole blocks`)
    const seen = new Set()
    let blocky = true
    for (let y = 0; y < PIXELS && blocky; y += block) {
      for (let x = 0; x < PIXELS && blocky; x += block) {
        const color = decoded.indices[y * PIXELS + x]
        seen.add(color)
        for (let dy = 0; dy < block && blocky; dy++) {
          for (let dx = 0; dx < block; dx++) {
            if (decoded.indices[(y + dy) * PIXELS + x + dx] !== color) {
              blocky = false
              break
            }
          }
        }
      }
    }
    expect(blocky, `${item.file} has pixels that do not fill a ${block}x${block} block — it would blur when scaled`)
    expect(seen.size === item.colors, `${item.file} uses ${seen.size} colors, manifest says ${item.colors}`)
    expect(decoded.paletteLength === item.colors, `${item.file} carries ${decoded.paletteLength} palette entries for ${seen.size} colors`)
    expect(Math.max(...seen) < decoded.paletteLength, `${item.file} uses a palette index past the table`)
  }
}

// No stray PNG in the two folders, and nothing outside them.
const onDisk = ['bot', 'group'].flatMap(dir =>
  readdirSync(join(HERE, dir))
    .filter(name => name.endsWith('.png'))
    .map(name => join(dir, name).split(sep).join('/')))
expect(onDisk.length === files.length, `${onDisk.length} PNG on disk but ${files.length} in the manifest`)
for (const name of onDisk) expect(files.includes(name), `${name} is on disk but not in the manifest`)

// ---- 2. DS Bot's own validator accepts every file, for a Bot and for a group --------
const readUrls = new Map()
for (const item of manifest.items) {
  const path = join(HERE, item.file)
  if (!isFile(path)) continue
  let url
  try {
    url = await host.readAvatar(path, { baseDir: HERE })
  } catch (error) {
    expect(false, `${item.file}: readAvatar refused the file — ${error?.message ?? error}`)
    continue
  }
  readUrls.set(item.id, url)
  expect(url.startsWith('data:image/png;base64,'), `${item.file}: readAvatar returned ${url.slice(0, 32)}…`)
  expect(url.length <= MAX_AVATAR_IMAGE, `${item.file}: data URL is ${url.length} chars, over MAX_AVATAR_IMAGE ${MAX_AVATAR_IMAGE}`)
  // The very same bytes come back out of the stored value: nothing is re-encoded.
  const back = host.avatarBytes(url)
  expect(back.mime === 'image/png', `${item.file}: stored type is ${back.mime}`)
  expect(createHash('sha256').update(back.bytes).digest('hex') === item.sha256, `${item.file}: stored bytes differ from the file`)
}

// ---- 3. one validator, both surfaces ----------------------------------------------
const tools = readFileSync(join(DS_BOT, 'ds-bot/src/host/tools.js'), 'utf8')
const blockOf = name => {
  const at = tools.indexOf(`name: '${name}'`)
  if (at < 0) return ''
  const next = tools.indexOf("name: '", at + 8)
  return tools.slice(at, next < 0 ? undefined : next)
}
// Every tool reads its avatar argument through readPhoto, which is readAvatar with the
// session folder as the base directory (host/tools.js:240).
expect(/const readPhoto = \(input, exec\) => readAvatar\(String\(input\)/.test(tools), 'readPhoto no longer wraps readAvatar')
for (const tool of ['create_bot', 'update_bot', 'create_group', 'update_group']) {
  const block = blockOf(tool)
  expect(block !== '', `${tool} is not in host/tools.js`)
  expect(block.includes('readPhoto('), `${tool} does not read its avatar through readPhoto/readAvatar`)
}
// The library keys a photo by the sha256 of its bytes, so the pack lands as 16 photos.
const library = readFileSync(join(DS_BOT, 'ds-bot/src/host/avatar-library.js'), 'utf8')
expect(library.includes('avatarBytes(item?.image)'), 'the avatar library no longer validates with avatarBytes')
expect(library.includes('createHash(\'sha256\').update(bytes)'), 'the avatar library no longer keys photos by sha256')
expect(library.includes('MAX_PHOTOS = 500'), 'the avatar library photo cap moved; check the README')
const libraryIds = new Set([...readUrls.values()].map(url => createHash('sha256').update(host.avatarBytes(url).bytes).digest('hex')))
expect(libraryIds.size === readUrls.size, 'two avatars would collapse into one library photo')

// The pack, imported for real through host/avatar-library.js into a throwaway data
// folder: this is the path behind the Library tab's "Import photos", and it is what
// makes the avatars selectable for a Bot and for a group afterwards.
const { install: installLibrary } = await import(pathToFileURL(join(DS_BOT, 'ds-bot/src/host/avatar-library.js')).href)
const sandbox = mkdtempSync(join(tmpdir(), 'y2k-avatars-'))
try {
  const rt = { home: sandbox }
  installLibrary(rt)
  const photos = manifest.items
    .filter(item => readUrls.has(item.id))
    .map(item => ({ name: basename(item.file), image: readUrls.get(item.id) }))
  const first = await rt.avatarLibraryImport(photos)
  expect(first.imported.length === photos.length, `the library imported ${first.imported.length} of ${photos.length} photos`)
  expect(first.failed.length === 0, `the library refused ${first.failed.length} photos: ${first.failed.map(f => f.message).join('; ')}`)
  expect(first.duplicates.length === 0, 'a fresh library should import every photo, not report duplicates')

  const index = JSON.parse(readFileSync(join(sandbox, 'avatars', 'index.json'), 'utf8'))
  expect(index.items.length === photos.length, `index.json holds ${index.items.length} entries`)
  for (const entry of index.items) {
    expect(existsSync(join(sandbox, 'avatars', 'files', `${entry.id}.png`)), `photo file ${entry.id}.png is missing`)
    expect(entry.mime === 'image/png', `${entry.name} was stored as ${entry.mime}`)
    expect(/^[0-9a-f]{64}$/.test(entry.id), `${entry.name} is keyed by something other than a sha256`)
  }
  const names = new Set(index.items.map(entry => entry.name))
  expect(names.size === photos.length, 'photo names should stay distinct in the library')

  // Importing the same pack again is a no-op: the library keys photos by sha256.
  const again = await rt.avatarLibraryImport(photos)
  expect(again.imported.length === 0 && again.duplicates.length === photos.length, 'a second import must only report duplicates')

  // One page shows the whole pack (PAGE = 24 in the client), and every photo comes back
  // as a data URL that the avatar field itself accepts — for a Bot or for a group.
  const view = await rt.avatarLibraryView({ offset: 0, limit: 24 })
  expect(view.total === photos.length, `the library reports ${view.total} photos`)
  expect(view.items.length === photos.length, 'one page should hold the whole pack')
  for (const entry of view.items) {
    expect(host.cleanAvatarImage(entry.image).startsWith('data:image/png;base64,'), `${entry.name}: the library image is not an avatar image`)
    expect(createHash('sha256').update(host.avatarBytes(entry.image).bytes).digest('hex') === entry.id, `${entry.name}: stored bytes do not match its id`)
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true })
}

// The client crops every picked file to this exact square before storing it.
const client = readFileSync(join(DS_BOT, 'ds-bot/src/client/avatar-library.js'), 'utf8')
expect(client.includes('const side = 160'), 'the client no longer crops to 160x160')
expect(client.includes('const CHUNK = 20'), 'the client import batch size moved; check the README')
expect(PIXELS % 160 === 0, `${PIXELS} must divide by the client crop, or the pixels would be resampled off-grid`)

// ---- 4. previews and self-containment ---------------------------------------------
const sheetOf = (count, columns) => {
  const cell = 160
  const gap = 16
  const rows = Math.ceil(count / columns)
  return { width: columns * cell + (columns + 1) * gap, height: rows * cell + (rows + 1) * gap }
}
for (const [name, count, columns] of [['bot-sheet.png', bots.length, 4], ['group-sheet.png', groups.length, 4]]) {
  const path = join(HERE, 'preview', name)
  if (!isFile(path)) {
    expect(false, `preview/${name} is missing`)
    continue
  }
  const bytes = readFileSync(path)
  const head = ihdrOf(bytes)
  const want = sheetOf(count, columns)
  expect(head !== undefined, `preview/${name} is not a PNG`)
  expect(head?.width === want.width && head?.height === want.height, `preview/${name} should be ${want.width}x${want.height}`)
}

const textFiles = ['README.md', 'LICENSE', 'preview/index.html', 'generate.mjs', 'verify.mjs', 'manifest.json']
for (const name of textFiles) {
  const path = join(HERE, name)
  if (!isFile(path)) {
    expect(false, `${name} is missing`)
    continue
  }
  const text = readFileSync(path, 'utf8')
  // A pack that must work offline never points at a file it does not ship, and never
  // loads an image from the network.
  expect(!/src\s*=\s*["']https?:/i.test(text), `${name} loads an image from the network`)
  expect(!/https?:\/\/[^\s)"']*\.(png|jpe?g|gif|webp)/i.test(text), `${name} references a remote image file`)
  // Relative links are resolved from the file that carries them (the preview page lives
  // one directory down), and only pages are scanned: generate.mjs builds its own paths.
  if (!['README.md', 'LICENSE', 'preview/index.html'].includes(name)) continue
  for (const match of text.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    const url = match[1]
    if (/^(https?:|data:|#|mailto:)/i.test(url)) continue
    const target = resolve(dirname(path), url)
    expect(target.startsWith(HERE + sep), `${name} points outside the pack: ${url}`)
    expect(isFile(target), `${name} points at a file that is not there: ${url}`)
  }
}

// ---- report ------------------------------------------------------------------------
if (problems.length === 0) {
  const total = manifest.items.reduce((sum, item) => sum + item.bytes, 0)
  console.log(`ok — ${bots.length} Bot + ${groups.length} group avatars, ${PIXELS}x${PIXELS} palette PNG, ${(total / 1024).toFixed(1)} KB total`)
  console.log(`     largest file ${Math.max(...manifest.items.map(item => item.bytes))} B of ${MAX_BYTES} B; stored data URL under ${MAX_AVATAR_IMAGE} chars`)
  console.log(`     ${checks} checks against ${relative(process.cwd(), DS_BOT) || '.'}/ds-bot/src/host/avatar.js and host/tools.js`)
  process.exit(0)
}
console.error(`failed — ${problems.length} of ${checks} checks:`)
for (const problem of problems) console.error(`  - ${problem}`)
process.exit(1)