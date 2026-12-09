#!/usr/bin/env node
// Build a *local only* variant of the 葬爱粉 desktop theme that swaps its three default
// avatars for three frames picked out of a folder of classic QQ-era portraits.
//
//   node integrations/ds-bot/tools/build-local-theme.mjs --source-dir ~/Downloads/<album>
//   node integrations/ds-bot/tools/build-local-theme.mjs --source-dir <album> --chief 029 --bot 055 --group 064
//   node integrations/ds-bot/tools/build-local-theme.mjs --source-dir <album> --size 192 --quality 76
//
// The base theme (integrations/ds-bot/theme/zangai) is read, never written. Everything this
// script produces lands in integrations/ds-bot/local/, which is git-ignored on purpose: the
// pictures come from the user's own album, so they are not ours to commit, publish or push
// into a shared avatar library.
//
// What it does, in order:
//   1. reads the built base theme.json and finds the exact data: URL of each of the three
//      avatar assets (chief / bot / group) through theme.src.json, so nothing is replaced by
//      guesswork and no other byte of the CSS is touched;
//   2. decodes the three chosen JPEGs, box-filters them down to a square `--size` frame and
//      re-encodes them as baseline JPEG (`--quality`), because a 600x600 30 KB portrait blows
//      the 64 KB CSS cap when base64'd;
//   3. validates the new URLs (magic number, decoded size, byte and URL length caps) and the
//      finished CSS (still under 64 KB, still no fetchable value);
//   4. writes the drop-in folder `manifest.json` + `theme.json` and a ZIP that unpacks to
//      exactly that folder.
//
// The theme id has to differ from the base one: the client registers themes by
// `ctx.theme(theme.id, theme)`, so two themes sharing an id would overwrite each other.

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateRawSync } from 'node:zlib'
import { decodeJpeg, encodeJpeg, mimeOf } from './lib/jpeg.mjs'
import { resampleRgb } from './lib/raster.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const INTEGRATIONS = resolve(HERE, '..')
const BASE_THEME_DIR = join(INTEGRATIONS, 'theme', 'zangai')
const LOCAL_DIR = join(INTEGRATIONS, 'local')

const VARIANT_ID = 'zangai-classic-avatars'
const VARIANT_LABEL = '葬爱粉 · 经典头像'
const VARIANT_NOTE = '葬爱粉 · 经典头像（仅本地）'

// Caps the DS Bot side enforces. A theme image is not an avatar upload, but keeping both
// limits in force means the built URLs are also usable as avatars without re-encoding.
const MAX_AVATAR_IMAGE = 160_000
const MAX_AVATAR_BYTES = Math.floor((MAX_AVATAR_IMAGE - 'data:image/jpeg;base64,'.length) / 4) * 3
const MAX_THEME_CSS_BYTES = 64 * 1024

const DEFAULTS = { chief: '028', bot: '055', group: '064' }

class BuildError extends Error {}

const fail = message => {
  throw new BuildError(message)
}

function readOptions(args) {
  const allowed = new Set(['--source-dir', '--chief', '--bot', '--group', '--size', '--quality'])
  const options = new Map()
  for (let i = 0; i < args.length; i += 2) {
    const [name, value] = [args[i], args[i + 1]]
    if (!allowed.has(name)) fail(`unknown option ${name}`)
    if (options.has(name)) fail(`${name} must only be specified once`)
    if (!value || value.startsWith('--')) fail(`${name} needs a value`)
    options.set(name, value)
  }
  return options
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex')
}

// ---- picking frames ----------------------------------------------------------------------

function frameNumber(raw, role) {
  const cleaned = String(raw).replace(/^.*\//, '').replace(/\.jpe?g$/i, '')
  if (!/^\d{3}$/.test(cleaned)) fail(`--${role} must be a three digit frame number such as 028, got ${raw}`)
  return cleaned
}

function readFrame(dir, number, role) {
  const path = join(dir, `${number}.jpg`)
  if (!existsSync(path)) fail(`--${role} ${number}: ${path} does not exist`)
  const bytes = readFileSync(path)
  if (mimeOf(bytes) !== 'image/jpeg') fail(`--${role} ${number}: ${path} is not a JPEG`)
  const image = decodeJpeg(bytes)
  if (image.width !== image.height) fail(`--${role} ${number}: ${path} is ${image.width}x${image.height}, not square`)
  return { number, bytes, image }
}

// ---- theme assembly ----------------------------------------------------------------------

function baseTheme() {
  const themePath = join(BASE_THEME_DIR, 'theme.json')
  const srcPath = join(BASE_THEME_DIR, 'theme.src.json')
  for (const path of [themePath, srcPath]) if (!existsSync(path)) fail(`${path} is missing; build the base theme first`)
  const themeBytes = readFileSync(themePath)
  const theme = JSON.parse(themeBytes.toString('utf8'))
  const src = JSON.parse(readFileSync(srcPath, 'utf8'))
  if (typeof theme.css !== 'string' || theme.css === '') fail('the base theme.json carries no css')
  const assets = src.assets ?? {}
  const urls = {}
  for (const role of ['chief', 'bot', 'group']) {
    const rel = assets[role]
    if (typeof rel !== 'string') fail(`theme.src.json must map an asset named ${role}`)
    const path = resolve(BASE_THEME_DIR, rel)
    if (!existsSync(path)) fail(`base asset ${role} is missing at ${path}`)
    const url = `data:image/png;base64,${readFileSync(path).toString('base64')}`
    if (!theme.css.includes(url)) fail(`the base css does not inline the ${role} asset; was theme.json built from theme.src.json?`)
    urls[role] = url
  }
  return { themePath, theme, themeBytes, urls }
}

function swapAvatar(css, needle, replacement, role) {
  const parts = css.split(needle)
  if (parts.length < 2) fail(`the base css never shows the ${role} avatar`)
  return { css: parts.join(replacement), occurrences: parts.length - 1 }
}

function avatarUrl(frame, size, quality) {
  const small = resampleRgb(frame.image, size)
  const jpeg = encodeJpeg(small, { quality })
  if (mimeOf(jpeg) !== 'image/jpeg') fail(`frame ${frame.number} did not encode to a JPEG`)
  if (jpeg.length > MAX_AVATAR_BYTES) fail(`frame ${frame.number} is ${jpeg.length} B, over the ${MAX_AVATAR_BYTES} B avatar cap; lower --size or --quality`)
  const url = `data:image/jpeg;base64,${Buffer.from(jpeg).toString('base64')}`
  if (url.length > MAX_AVATAR_IMAGE) fail(`frame ${frame.number} URL is ${url.length} chars, over the ${MAX_AVATAR_IMAGE} char cap`)
  return { url, jpeg, size }
}

function checkCss(css) {
  const cssBytes = Buffer.byteLength(css, 'utf8')
  if (cssBytes > MAX_THEME_CSS_BYTES) {
    fail(`css is ${cssBytes} B, over the ${MAX_THEME_CSS_BYTES} B cap; lower --size or --quality`)
  }
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
  if (/@import\b/i.test(bare)) fail('css must not use @import')
  if (/\b(?:image-set|-webkit-image-set|image|src)\s*\(/i.test(bare)) fail('css must not use image-set()/image()/src()')
  for (const match of bare.matchAll(/url\s*\(\s*(['"]?)([^'")]*)\1\s*\)/gi)) {
    const target = match[2].trim().toLowerCase()
    if (!target.startsWith('data:') && !target.startsWith('#')) fail(`css may only use data: or # urls, found url(${match[2].trim()})`)
    if (target.startsWith('data:') && !/^data:image\/(png|jpeg);base64,[a-z0-9+/=]+$/.test(target)) {
      fail(`css carries an unexpected data url: ${target.slice(0, 40)}…`)
    }
  }
  const http = css.match(/https?:\/\//i)
  if (http) fail(`css must not reference the network, found ${http[0]}`)
  return cssBytes
}

// ---- ZIP (stored or deflated), so the drop-in unpacks into one folder ----------------------

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()

function crc32(buffer) {
  let crc = -1
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ -1) >>> 0
}

function zip(entries, folder) {
  const packed = entries.map(entry => {
    const name = Buffer.from(`${folder}/${entry.name}`, 'utf8')
    const raw = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8')
    const deflated = deflateRawSync(raw, { level: 9 })
    return { name, raw, deflated, crc: crc32(raw) }
  })
  const parts = []
  let offset = 0
  const offsets = []
  for (const item of packed) {
    offsets.push(offset)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4) // version needed
    local.writeUInt16LE(0x0800, 6) // names are UTF-8
    local.writeUInt16LE(8, 8) // deflate
    local.writeUInt16LE(0, 10) // time
    local.writeUInt16LE(0x21, 12) // 1980-01-01, so the archive is reproducible
    local.writeUInt32LE(item.crc, 14)
    local.writeUInt32LE(item.deflated.length, 18)
    local.writeUInt32LE(item.raw.length, 22)
    local.writeUInt16LE(item.name.length, 26)
    local.writeUInt16LE(0, 28)
    parts.push(local, item.name, item.deflated)
    offset += local.length + item.name.length + item.deflated.length
  }
  const centralStart = offset
  packed.forEach((item, index) => {
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4) // version made by
    central.writeUInt16LE(20, 6) // version needed
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(8, 10)
    central.writeUInt16LE(0, 12)
    central.writeUInt16LE(0x21, 14)
    central.writeUInt32LE(item.crc, 16)
    central.writeUInt32LE(item.deflated.length, 20)
    central.writeUInt32LE(item.raw.length, 24)
    central.writeUInt16LE(item.name.length, 28)
    central.writeUInt16LE(0, 30) // extra
    central.writeUInt16LE(0, 32) // comment
    central.writeUInt16LE(0, 34) // disk
    central.writeUInt16LE(0, 36) // internal attributes
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38) // regular file, rw-r--r--
    central.writeUInt32LE(offsets[index], 42)
    parts.push(central, item.name)
  })
  const centralBytes = Buffer.concat(parts.slice(packed.length * 3)).length
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(packed.length, 8)
  eocd.writeUInt16LE(packed.length, 10)
  eocd.writeUInt32LE(centralBytes, 12)
  eocd.writeUInt32LE(centralStart, 16)
  eocd.writeUInt16LE(0, 20)
  parts.push(eocd)
  return Buffer.concat(parts)
}

// ---- main --------------------------------------------------------------------------------

const outDir = join(LOCAL_DIR, VARIANT_ID)
const zipPath = join(LOCAL_DIR, `${VARIANT_ID}.zip`)

try {
  const options = readOptions(process.argv.slice(2))
  if (!options.has('--source-dir')) fail('--source-dir is required: point it at the folder holding the 001.jpg… album')
  const sourceDir = resolve(options.get('--source-dir'))
  const size = Number(options.get('--size') ?? '176')
  const quality = Number(options.get('--quality') ?? '72')
  if (!existsSync(sourceDir) || !statSync(sourceDir).isDirectory()) fail(`--source-dir ${sourceDir} is not a directory`)
  if (!Number.isInteger(size) || size < 96 || size > 320) fail('--size must be an integer between 96 and 320')
  if (size % 16 !== 0) fail('--size must be a multiple of 16 (the encoder works on whole 16x16 MCUs)')
  if (!Number.isInteger(quality) || quality < 40 || quality > 95) fail('--quality must be an integer between 40 and 95')

  const picks = {
    chief: frameNumber(options.get('--chief') ?? DEFAULTS.chief, 'chief'),
    bot: frameNumber(options.get('--bot') ?? DEFAULTS.bot, 'bot'),
    group: frameNumber(options.get('--group') ?? DEFAULTS.group, 'group'),
  }
  if (new Set(Object.values(picks)).size !== 3) fail('the three roles must use three different frames')

  const frames = {}
  for (const [role, number] of Object.entries(picks)) frames[role] = readFrame(sourceDir, number, role)

  const base = baseTheme()
  let css = base.theme.css
  const built = {}
  for (const role of ['chief', 'bot', 'group']) {
    const swap = avatarUrl(frames[role], size, quality)
    const updated = swapAvatar(css, base.urls[role], swap.url, role)
    css = updated.css
    built[role] = { ...swap, occurrences: updated.occurrences }
  }
  const cssBytes = checkCss(css)

  const theme = { ...base.theme, id: VARIANT_ID, label: VARIANT_LABEL, css }
  const themeText = `${JSON.stringify(theme, null, 2)}\n`
  const manifest = { id: VARIANT_ID, name: VARIANT_NOTE, theme: './theme.json' }
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`

  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'manifest.json'), manifestText)
  writeFileSync(join(outDir, 'theme.json'), themeText)
  mkdirSync(dirname(zipPath), { recursive: true })
  writeFileSync(zipPath, zip([{ name: 'manifest.json', data: manifestText }, { name: 'theme.json', data: themeText }], VARIANT_ID))

  // A receipt next to the drop-in (git-ignored with the rest of local/) so verify.mjs can tell
  // whether the base theme moved on since this variant was built.
  const receipt = {
    variant: VARIANT_ID,
    builtFrom: { 'theme.json': sha256(base.themeBytes), 'theme.src.json': sha256(readFileSync(join(BASE_THEME_DIR, 'theme.src.json')) ) },
    frames: Object.fromEntries(Object.entries(frames).map(([role, frame]) => [role, {
      number: frame.number,
      sourceSha256: sha256(frame.bytes),
      urlSha256: sha256(Buffer.from(built[role].url, 'utf8')),
      occurrences: built[role].occurrences,
    }])),
    size,
    quality,
    cssBytes,
    themeSha256: sha256(Buffer.from(themeText, 'utf8')),
    zipSha256: sha256(readFileSync(zipPath)),
  }
  const receiptPath = join(dirname(outDir), 'build-receipt.json')
  writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`)

  const kb = value => `${(value / 1024).toFixed(1)} KB`
  console.log(`built ${VARIANT_ID} — ${VARIANT_LABEL}`)
  for (const role of ['chief', 'bot', 'group']) {
    const item = built[role]
    console.log(`  ${role.padEnd(5)} frame ${frames[role].number}.jpg → ${item.size}x${item.size} JPEG ${item.jpeg.length} B, data URL ${item.url.length} chars, ${item.occurrences}× in css`)
  }
  console.log(`  css          ${cssBytes} B (${kb(cssBytes)}) of the ${MAX_THEME_CSS_BYTES} B cap`)
  console.log(`  drop-in      ${outDir}`)
  console.log(`  receipt      ${receiptPath}`)
  console.log(`  zip          ${zipPath} (${statSync(zipPath).size} B, unpacks to ${VARIANT_ID}/manifest.json + ${VARIANT_ID}/theme.json)`)
  console.log(`  install      copy the folder into <DSH_HOME>/ui-plugins/ — see integrations/ds-bot/tools/README.md`)
} catch (error) {
  if (error instanceof BuildError) {
    console.error(`build-local-theme: ${error.message}`)
    process.exit(1)
  }
  throw error
}