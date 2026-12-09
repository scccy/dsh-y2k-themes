#!/usr/bin/env node
// Contract check for the local-only 葬爱粉 variant built by build-local-theme.mjs.
//
//   node integrations/ds-bot/tools/verify-local-theme.mjs
//
// What it proves, without launching the app:
//   1. the drop-in folder holds exactly `manifest.json` + `theme.json`, and DS Bot's own
//      discovery code (DS-Bot/app/engine/ui-plugins.js `discoverUiPlugins`) accepts it as a
//      theme plugin with its own id — next to the stock 葬爱粉 theme, not instead of it;
//   2. the CSS reaches the page as the theme's `css` string, stays inside the 64 KB cap and
//      carries only data: URLs, so the client sanitizer has nothing to drop: every avatar URL
//      survives `themeCssValueFetches`, and the whole sheet survives `themeCssLoadsRemoteFiles`;
//   3. each inlined avatar is a real JPEG (magic number, square, decodable) inside the DS Bot
//      avatar caps, so the same bytes would also be accepted as an uploaded avatar;
//   4. the ZIP unpacks to `<id>/manifest.json` + `<id>/theme.json` byte for byte;
//   5. the base theme and the shared avatar pack were not touched: the base theme.json and
//      theme.src.json still hash to what the build recorded, and the base CSS still inlines
//      the three PNG avatars from integrations/ds-bot/avatars/zangai.
//
// Nothing here writes to a DS Bot install, to ~/.dsh, or to the user's data: the engine check
// runs against a throwaway `<tmp>/ui-plugins` directory.

import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, mkdirSync, cpSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { inflateRawSync } from 'node:zlib'
import { decodeJpeg, mimeOf } from './lib/jpeg.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const INTEGRATIONS = resolve(HERE, '..')
const DS_BOT = resolve(process.env.DS_BOT_REPO ?? join(INTEGRATIONS, '..', '..', 'DS-Bot'))

const VARIANT_ID = 'zangai-classic-avatars'
const VARIANT_LABEL = '葬爱粉 · 经典头像'
const DROP_IN = join(INTEGRATIONS, 'local', VARIANT_ID)
const ZIP_PATH = join(INTEGRATIONS, 'local', `${VARIANT_ID}.zip`)
const BASE_THEME_DIR = join(INTEGRATIONS, 'theme', 'zangai')
const AVATAR_DIR = join(INTEGRATIONS, 'avatars', 'zangai')

const THEME_KEYS = ['bg', 'sidebar', 'bubble', 'card', 'text', 'user', 'userText', 'accent']
const MAX_THEME_CSS_BYTES = 64 * 1024
const MAX_AVATAR_IMAGE = 160_000
const MAX_AVATAR_BYTES = Math.floor((MAX_AVATAR_IMAGE - 'data:image/jpeg;base64,'.length) / 4) * 3

const checks = { passed: 0, failed: 0 }
const problems = []
const expect = (ok, message) => {
  if (ok) checks.passed += 1
  else {
    checks.failed += 1
    problems.push(message)
  }
}

const sha256 = buffer => createHash('sha256').update(buffer).digest('hex')
const read = path => readFileSync(path)
const json = path => JSON.parse(read(path).toString('utf8'))

// ---- 0. the build is there ----------------------------------------------------------------
expect(existsSync(DROP_IN), `${DROP_IN} is missing; run build-local-theme.mjs first`)
expect(existsSync(ZIP_PATH), `${ZIP_PATH} is missing; run build-local-theme.mjs first`)
if (problems.length > 0) {
  for (const problem of problems) console.error(`  ✗ ${problem}`)
  process.exit(1)
}

const manifest = json(join(DROP_IN, 'manifest.json'))
const theme = json(join(DROP_IN, 'theme.json'))
const css = theme.css
const receipt = existsSync(join(INTEGRATIONS, 'local', 'build-receipt.json')) ? json(join(INTEGRATIONS, 'local', 'build-receipt.json')) : null

// ---- 1. drop-in shape and the real engine --------------------------------------------------
const entries = readdirSync(DROP_IN).sort()
expect(entries.join() === 'manifest.json,theme.json', `the drop-in must hold exactly manifest.json + theme.json, found ${entries.join(', ')}`)
expect(manifest.id === VARIANT_ID, `manifest id must be ${VARIANT_ID}`)
expect(manifest.theme === './theme.json', 'manifest must point at ./theme.json')
expect(manifest.entry === undefined, 'a pure theme must not declare a runtime entry')
expect(typeof manifest.name === 'string' && manifest.name.includes('葬爱粉'), 'manifest name must say 葬爱粉')
expect(theme.id === VARIANT_ID, `theme id must be ${VARIANT_ID} — it is the key the client registers the theme under`)
expect(theme.id !== json(join(BASE_THEME_DIR, 'theme.json')).id, 'the variant must not reuse the base theme id, or the two would overwrite each other')
expect(theme.label === VARIANT_LABEL, `theme label must be ${VARIANT_LABEL}`)
for (const mode of ['light', 'dark']) {
  const colors = theme[mode] ?? {}
  expect(Object.keys(colors).length === THEME_KEYS.length, `theme ${mode} must carry exactly ${THEME_KEYS.length} colors`)
  for (const key of THEME_KEYS) expect(/^#[0-9a-f]{6}$/i.test(colors[key] ?? ''), `theme ${mode}.${key} must be #rrggbb`)
}
const cssBytes = Buffer.byteLength(css, 'utf8')
expect(cssBytes <= MAX_THEME_CSS_BYTES, `css is ${cssBytes} B, over the ${MAX_THEME_CSS_BYTES} B cap`)

// ---- 2. CSS contract and the client sanitizer ----------------------------------------------
let sanitizer = null
try {
  sanitizer = await import(pathToFileURL(join(DS_BOT, 'ds-bot', 'src', 'shared', 'theme-css.js')).href)
} catch (error) {
  problems.push(`the client sanitizer could not be loaded from ${DS_BOT}: ${error.message}`)
  checks.failed += 1
}
if (sanitizer) {
  expect(sanitizer.themeCssLoadsRemoteFiles(css) === false, 'the client sanitizer must find no remote fetch in the css')
  expect(sanitizer.themeCssWithoutImports(css) === css, 'the css must contain no @import for the sanitizer to strip')
  const urls = [...css.matchAll(/url\s*\(\s*(['"]?)([^'")]*)\1\s*\)/gi)].map(match => match[2].trim())
  expect(urls.length >= 3, `the css must carry at least the three avatar urls, found ${urls.length}`)
  for (const url of urls) {
    expect(url.startsWith('data:') || url.startsWith('#'), `css may only use data: or # urls, found ${url.slice(0, 40)}`)
    if (url.startsWith('data:')) {
      expect(sanitizer.themeCssValueFetches(url) === false, `the sanitizer must keep this data url, it was treated as a fetch: ${url.slice(0, 40)}…`)
    }
  }
  expect(!/https?:\/\//i.test(css), 'the css must not mention the network')
}

// ---- 3. every inlined avatar is a real JPEG inside the avatar caps ---------------------------
const dataUrls = [...new Set([...css.matchAll(/data:image\/([a-z]+);base64,([A-Za-z0-9+/=]+)/g)].map(match => match[0]))]
const jpegUrls = dataUrls.filter(url => url.startsWith('data:image/jpeg;base64,'))
expect(jpegUrls.length === 3, `the variant must inline exactly three JPEG avatars, found ${jpegUrls.length}`)
expect(!dataUrls.some(url => url.startsWith('data:image/png;base64,')), 'the variant must not keep the base PNG avatars')
const roleOfUrl = new Map()
if (receipt?.frames) {
  for (const [role, frame] of Object.entries(receipt.frames)) roleOfUrl.set(frame.urlSha256, role)
  for (const role of ['chief', 'bot', 'group']) {
    expect(typeof receipt.frames[role]?.urlSha256 === 'string', `the receipt must record which bytes went into ${role}`)
    expect(jpegUrls.some(url => sha256(Buffer.from(url, 'utf8')) === receipt.frames[role]?.urlSha256), `the ${role} avatar from the receipt is not in the css`)
  }
}
const avatarReport = []
for (const url of jpegUrls) {
  const bytes = Buffer.from(url.slice('data:image/jpeg;base64,'.length), 'base64')
  expect(mimeOf(bytes) === 'image/jpeg', 'an inlined avatar is not a JPEG by its magic number')
  expect(bytes.length <= MAX_AVATAR_BYTES, `an inlined avatar is ${bytes.length} B, over the ${MAX_AVATAR_BYTES} B cap`)
  expect(url.length <= MAX_AVATAR_IMAGE, `an inlined avatar url is ${url.length} chars, over the ${MAX_AVATAR_IMAGE} char cap`)
  const image = decodeJpeg(bytes)
  expect(image.width === image.height, `an inlined avatar is ${image.width}x${image.height}, not square`)
  avatarReport.push({ role: roleOfUrl.get(sha256(Buffer.from(url, 'utf8'))) ?? '', bytes: bytes.length, size: `${image.width}x${image.height}`, chars: url.length })
}
const sizes = new Set(avatarReport.map(item => item.size))
expect(sizes.size === 1, `all three avatars should share one frame size, found ${[...sizes].join('/')}`)
expect(avatarReport.every(item => Number(item.size.split('x')[0]) >= 96), 'avatars must stay at least 96 px so they hold up at 48 px and on 2x screens')

// ---- 4. the ZIP unpacks to exactly the drop-in --------------------------------------------
function readZip(path) {
  const buffer = read(path)
  let eocd = -1
  for (let at = buffer.length - 22; at >= 0; at -= 1) {
    if (buffer.readUInt32LE(at) === 0x06054b50) {
      eocd = at
      break
    }
  }
  if (eocd < 0) throw new Error('no end of central directory record')
  const count = buffer.readUInt16LE(eocd + 10)
  let offset = buffer.readUInt32LE(eocd + 16)
  const out = []
  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('bad central directory entry')
    const method = buffer.readUInt16LE(offset + 10)
    const crc = buffer.readUInt32LE(offset + 16)
    const packedSize = buffer.readUInt32LE(offset + 20)
    const rawSize = buffer.readUInt32LE(offset + 24)
    const nameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const localAt = buffer.readUInt32LE(offset + 42)
    const name = buffer.subarray(offset + 46, offset + 46 + nameLength).toString('utf8')
    const localNameLength = buffer.readUInt16LE(localAt + 26)
    const localExtraLength = buffer.readUInt16LE(localAt + 28)
    const start = localAt + 30 + localNameLength + localExtraLength
    const packedBytes = buffer.subarray(start, start + packedSize)
    const data = method === 8 ? inflateRawSync(packedBytes) : Buffer.from(packedBytes)
    out.push({ name, data, rawSize, crc })
    offset += 46 + nameLength + extraLength + commentLength
  }
  return out
}

let zipEntries = []
try {
  zipEntries = readZip(ZIP_PATH)
} catch (error) {
  expect(false, `the zip could not be read: ${error.message}`)
}
const names = zipEntries.map(entry => entry.name).sort()
expect(names.join() === `${VARIANT_ID}/manifest.json,${VARIANT_ID}/theme.json`, `the zip must hold only ${VARIANT_ID}/manifest.json + ${VARIANT_ID}/theme.json, found ${names.join(', ')}`)
for (const name of ['manifest.json', 'theme.json']) {
  const entry = zipEntries.find(item => item.name === `${VARIANT_ID}/${name}`)
  if (!entry) continue
  const onDisk = read(join(DROP_IN, name))
  expect(entry.data.equals(onDisk), `${entry.name} in the zip differs from the drop-in file`)
  expect(onDisk.length === entry.rawSize, `${entry.name} size in the zip header is wrong`)
}

// ---- 5. the base theme and the shared avatar pack are untouched ---------------------------
const baseThemeBytes = read(join(BASE_THEME_DIR, 'theme.json'))
const baseSrcBytes = read(join(BASE_THEME_DIR, 'theme.src.json'))
if (receipt) {
  expect(receipt.variant === VARIANT_ID, `the build receipt is for ${receipt.variant}`)
  expect(sha256(baseThemeBytes) === receipt.builtFrom?.['theme.json'], 'the base theme.json changed since this variant was built; rerun build-local-theme.mjs')
  expect(sha256(baseSrcBytes) === receipt.builtFrom?.['theme.src.json'], 'the base theme.src.json changed since this variant was built; rerun build-local-theme.mjs')
  expect(sha256(read(join(DROP_IN, 'theme.json'))) === receipt.themeSha256, 'the drop-in theme.json does not match the receipt')
  expect(sha256(read(ZIP_PATH)) === receipt.zipSha256, 'the zip does not match the receipt')
} else {
  expect(false, 'integrations/ds-bot/local/build-receipt.json is missing; rerun build-local-theme.mjs')
}
const baseTheme = JSON.parse(baseThemeBytes.toString('utf8'))
for (const name of ['chief', 'bot', 'group']) {
  const png = read(join(AVATAR_DIR, `${name}.png`))
  expect(png.length > 0 && mimeOf(png) === 'image/png', `avatars/zangai/${name}.png is no longer a PNG`)
  const url = `data:image/png;base64,${png.toString('base64')}`
  expect(baseTheme.css.includes(url), `the base 葬爱粉 theme no longer inlines avatars/zangai/${name}.png`)
}

// ---- 6. the base theme and the variant coexist in one ui-plugins folder -------------------
let engineCheck = 'skipped (DS Bot checkout not found)'
try {
  const module = await import(pathToFileURL(join(DS_BOT, 'app', 'engine', 'ui-plugins.js')).href)
  const home = mkdtempSync(join(tmpdir(), 'dsbot-local-theme-'))
  try {
    const pluginsDir = join(home, 'ui-plugins')
    mkdirSync(pluginsDir, { recursive: true })
    cpSync(DROP_IN, join(pluginsDir, VARIANT_ID), { recursive: true })
    cpSync(BASE_THEME_DIR, join(pluginsDir, 'zangai'), { recursive: true })
    // The other shipped theme joins in too: the three must coexist, not collide.
    cpSync(join(INTEGRATIONS, 'theme', 'qq2006'), join(pluginsDir, 'qq2006'), { recursive: true })
    // The base folder carries build inputs (theme.css, theme.src.json, *.mjs); the engine only
    // reads the manifest, so leaving them in place is the same situation as a developer box.
    const { plugins } = await module.discoverUiPlugins({ uiPluginsDir: pluginsDir })
    expect(plugins.length === 3, `the engine must discover qq2006, 葬爱粉 and the variant, found ${plugins.length}`)
    const variant = plugins.find(plugin => plugin.id === `local:${VARIANT_ID}`)
    const base = plugins.find(plugin => plugin.id === 'local:zangai')
    expect(variant !== undefined, `the engine did not discover local:${VARIANT_ID}`)
    expect(base !== undefined, 'the engine did not discover the stock 葬爱粉 theme next to the variant')
    expect(plugins.some(plugin => plugin.id === 'local:qq2006'), 'the engine did not discover qq2006 next to the variant')
    expect(variant?.kind === 'theme', `the variant must be a theme, found ${variant?.kind}`)
    expect(variant?.theme?.id === VARIANT_ID, `the engine theme id must be ${VARIANT_ID}`)
    expect(variant?.theme?.label === VARIANT_LABEL, `the engine theme label must be ${VARIANT_LABEL}`)
    expect(variant?.theme?.css === css, 'the engine must receive the css string from theme.json unchanged')
    expect(variant?.theme?.css !== base?.theme?.css, 'the variant css must differ from the base css in the avatars')
    engineCheck = `ok — ${plugins.map(plugin => plugin.id).sort().join(', ')}, css ${cssBytes} B`
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
} catch (error) {
  checks.failed += 1
  problems.push(`the engine check failed to run: ${error.message}`)
}

// ---- report -------------------------------------------------------------------------------
if (problems.length > 0) {
  for (const problem of problems) console.error(`  ✗ ${problem}`)
  console.error(`verify: ${problems.length} problem(s), ${checks.passed} check(s) passed`)
  process.exit(1)
}
console.log(`verify: ok — ${checks.passed} checks passed`)
console.log(`  drop-in   ${DROP_IN}`)
console.log(`  zip       ${ZIP_PATH} (${statSync(ZIP_PATH).size} B → ${VARIANT_ID}/manifest.json + ${VARIANT_ID}/theme.json)`)
console.log(`  css       ${cssBytes} B of ${MAX_THEME_CSS_BYTES} B, only data: urls, no remote fetch, survives the client sanitizer`)
const ordered = avatarReport.slice().sort((a, b) => ['chief', 'bot', 'group'].indexOf(a.role) - ['chief', 'bot', 'group'].indexOf(b.role))
console.log(`  avatars   ${ordered.map(item => `${item.role} ${item.size} ${item.bytes} B (data url ${item.chars} chars)`).join(', ')}`)
console.log(`  engine    ${engineCheck}`)
console.log(`  base      theme.json + theme.src.json unchanged since the build; avatars/zangai still inlined there`)