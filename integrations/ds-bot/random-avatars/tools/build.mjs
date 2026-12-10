#!/usr/bin/env node
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decodeJpeg, encodeJpeg } from '../../tools/lib/jpeg.mjs'
import { resampleRgb } from '../../tools/lib/raster.mjs'
import { crc32, makeZip } from './zip.mjs'

export const source = fileURLToPath(new URL('..', import.meta.url))
export const output = fileURLToPath(new URL('../../local/random-avatars-builds', import.meta.url))
const root = 'ds-bot-random-avatars'
const packageId = `@scccy/${root}`
const buildRecord = '.build.json'
const maxImageBytes = 119_982
const jpegSize = 160
export const fixed = Object.freeze([
  'package.json', 'README.md', 'LICENSE', 'index.js', 'runtime.js', 'pool.js', 'library.js', 'signatures.js', 'names.js',
  'cordis.patch.yml', 'icon.svg', 'locale/en.json', 'locale/zh.json',
  'assets/index.json', 'assets/LICENSE',
])
const publicPatterns = [
  'index.js', 'runtime.js', 'pool.js', 'library.js', 'signatures.js', 'names.js', 'cordis.patch.yml', 'icon.svg', 'locale/*.json',
  'assets/LICENSE', 'assets/index.json', 'assets/pool/*.png',
]
const privatePatterns = ['assets/local-index.json', 'assets/local/*.jpg']
const localFzlNotice = `LOCAL-ONLY THIRD-PARTY AVATARS — DO NOT REDISTRIBUTE

The 50 PNGs in pool/ were prepared from offline archives supplied by the user.
The optional classic JPEGs in local/ were also supplied by the user.
No redistribution license is claimed or granted for those images. This local
bundle is not the redistributable original artwork release. Do not commit,
publish, share, or attach this bundle or its images to a public release.
The MIT license for the plugin code does not cover these images.
`
const numbered = (dir, n, ext) => Array.from({ length: n }, (_, i) => `${dir}/${String(i + 1).padStart(3, '0')}.${ext}`)
const artwork = numbered('pool', 50, 'png')
const classic = numbered('local', 103, 'jpg')
const signature = Buffer.from('89504e470d0a1a0a', 'hex')
const jfif = Buffer.from('4a46494600010100000100010000', 'hex')
// SHA-256 of the concatenated SHA-256 digests, in index order, of the reviewed
// original pool. A renamed PNG with private pixels must not pass the public filter.
const originalPoolSha256 = 'c65521620ff56f4a937c672572418f965a718b4fd77fb88d721d5bf8cdc33f39'
const json = value => Buffer.from(JSON.stringify(value, null, 2) + '\n')
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const archiveName = mode => `${root}-${mode}.zip`
const isPrivate = mode => mode === 'private' || mode === 'private-fzl'
const namesFor = mode => [...fixed, ...artwork.map(path => `assets/${path}`), ...(isPrivate(mode) ? ['assets/local-index.json', ...classic.map(path => `assets/${path}`)] : [])].sort()

function statOrMissing(path) {
  try { return lstatSync(path) } catch (error) { if (error.code !== 'ENOENT') throw error }
}

function directory(path) {
  if (!lstatSync(path).isDirectory()) throw new Error(`Not a real directory: ${basename(path)}`)
}

function ensureDirectory(path) {
  if (!statOrMissing(path)) mkdirSync(path, { mode: 0o700 })
  directory(path)
}

function read(rootDir, path, limit) {
  let file = rootDir
  const pieces = path.split('/')
  for (const part of pieces.slice(0, -1)) {
    file = join(file, part)
    directory(file)
  }
  file = join(file, pieces.at(-1))
  const stat = lstatSync(file)
  if (!stat.isFile() || stat.size === 0 || stat.size > limit) throw new Error(`Not a regular, non-empty file of at most ${limit} bytes: ${path}`)
  const bytes = readFileSync(file)
  if (bytes.length === 0 || bytes.length > limit) throw new Error(`Invalid file length: ${path}`)
  return bytes
}

function pngIsOriginalFormat(bytes) {
  // Both pools use the same indexed PNG format without ancillary chunks or metadata.
  if (bytes.length < 45 || !bytes.subarray(0, 8).equals(signature)) return false
  const chunks = []
  for (let i = 8; i < bytes.length;) {
    if (bytes.length - i < 12) return false
    const size = bytes.readUInt32BE(i)
    const end = i + 8 + size
    if (end + 4 > bytes.length) return false
    const type = bytes.toString('ascii', i + 4, i + 8)
    if (crc32(bytes.subarray(i + 4, end)) !== bytes.readUInt32BE(end)) return false
    if (type === 'IHDR' && (size !== 13 || bytes.readUInt32BE(i + 8) !== 192 || bytes.readUInt32BE(i + 12) !== 192 || !bytes.subarray(i + 16, i + 21).equals(Buffer.from([8, 3, 0, 0, 0])))) return false
    if (type === 'PLTE' && (size === 0 || size % 3 !== 0 || size > 768)) return false
    if (type === 'IDAT' && size === 0) return false
    if (type === 'IEND' && size !== 0) return false
    chunks.push(type)
    i = end + 4
  }
  return same(chunks, ['IHDR', 'PLTE', 'IDAT', 'IEND'])
}

function checkJpeg(bytes, cleaned = false) {
  if (bytes.length < 12 || bytes.readUInt16BE(0) !== 0xffd8 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) throw new Error('Missing JPEG start or end marker')
  let dimensions
  let jfifSeen = false
  for (let i = 2; i + 4 <= bytes.length - 2;) {
    if (bytes[i++] !== 0xff) throw new Error('Invalid JPEG header')
    while (bytes[i] === 0xff) i++
    const marker = bytes[i++]
    if (i + 2 > bytes.length - 2) throw new Error('Truncated JPEG header')
    const size = bytes.readUInt16BE(i)
    if (size < 2 || i + size > bytes.length - 2) throw new Error('Invalid JPEG header length')
    const segment = bytes.subarray(i + 2, i + size)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (marker !== 0xc0 || dimensions || segment.length !== 15 || segment[0] !== 8 || segment[5] !== 3) throw new Error('Use an 8-bit, three-component baseline JPEG (not progressive JPEG)')
      const height = segment.readUInt16BE(1), width = segment.readUInt16BE(3)
      if (width !== height || width < 1 || width > 2048 || (cleaned && width !== jpegSize)) throw new Error('Unexpected JPEG dimensions (input must be square, at most 2048 px)')
      const components = [7, 10, 13].map(offset => [segment[offset] >> 4, segment[offset] & 15])
      if (components.flat().some(n => n < 1 || n > 2)) throw new Error('Unsupported JPEG component sampling')
      dimensions = width
    }
    if (cleaned && marker === 0xe0) {
      if (jfifSeen || !segment.equals(jfif)) throw new Error('Unexpected JFIF metadata')
      jfifSeen = true
    } else if (cleaned && ![0xc0, 0xc4, 0xdb, 0xda].includes(marker)) {
      throw new Error('Unexpected metadata or marker in cleaned JPEG')
    }
    if (marker === 0xda) {
      if (!dimensions || segment[0] !== 3 || segment.length !== 10 || (cleaned && !jfifSeen)) throw new Error('Incomplete JPEG scan header')
      return
    }
    i += size
  }
  throw new Error('Missing JPEG image scan')
}

function addPrivate(files, album) {
  directory(album)
  const expected = classic.map(path => basename(path))
  const actual = readdirSync(album).filter(name => /^\d+\.jpe?g$/i.test(name)).sort()
  if (!same(actual, expected)) {
    const missing = expected.filter(name => !actual.includes(name))
    const extra = actual.filter(name => !expected.includes(name))
    throw new Error(`Expected exactly 001.jpg–103.jpg. Missing: ${missing.join(', ') || 'none'}. Extra numbered JPGs: ${extra.join(', ') || 'none'}.`)
  }
  const distinct = new Set()
  for (const path of classic) {
    const name = basename(path)
    try {
      const input = read(album, name, 8 * 1024 * 1024)
      checkJpeg(input)
      const image = decodeJpeg(input)
      const bytes = Buffer.from(encodeJpeg(resampleRgb(image, jpegSize), { quality: 76 }))
      checkJpeg(bytes, true)
      const out = decodeJpeg(bytes)
      if (out.width !== jpegSize || out.height !== jpegSize || bytes.length > maxImageBytes) throw new Error('Cleaned JPEG exceeds the image dimensions or DS Bot byte limit')
      const digest = hash(bytes)
      if (distinct.has(digest)) throw new Error('Duplicate re-encoded portrait')
      distinct.add(digest)
      files.set(`assets/${path}`, bytes)
    } catch (error) {
      throw new Error(`Cannot prepare ${name}: ${error.message.replaceAll(album, '<album>')}`)
    }
  }
  files.set('assets/local-index.json', json({ version: 1, images: classic }))
}

function collect(src, mode, album, fzlDir) {
  directory(src)
  const files = new Map(fixed.map(path => [path, read(src, path, 512 * 1024)]))
  const manifest = JSON.parse(files.get('package.json'))
  if (manifest.name !== packageId || manifest.version !== '1.0.0' || manifest.private !== true || !Array.isArray(manifest.files) || !same([...manifest.files].sort(), [...publicPatterns].sort())) throw new Error('Unexpected package ID, version or public npm allowlist')
  if (isPrivate(mode)) files.set('package.json', json({ ...manifest, files: [...manifest.files, ...privatePatterns] }))
  const index = JSON.parse(files.get('assets/index.json'))
  if (index.version !== 1 || !same(Object.keys(index).sort(), ['images', 'version']) || !same(index.images, artwork)) throw new Error('Original pool index must list pool/001.png–pool/050.png in order')
  const fzl = mode === 'private-fzl'
  if (fzl) {
    directory(fzlDir)
    if (!same(readdirSync(fzlDir).sort(), artwork.map(path => basename(path)))) throw new Error('The normalized pool must contain exactly 001.png–050.png')
    files.set('assets/LICENSE', Buffer.from(localFzlNotice))
  }
  const provenance = createHash('sha256')
  const distinct = new Set()
  for (const path of artwork) {
    const bytes = fzl ? read(fzlDir, basename(path), maxImageBytes) : read(src, `assets/${path}`, maxImageBytes)
    const digest = hash(bytes)
    if (!pngIsOriginalFormat(bytes) || distinct.has(digest)) throw new Error(`Invalid or duplicate ${fzl ? 'normalized local image' : 'original artwork'}: ${path}`)
    distinct.add(digest)
    provenance.update(Buffer.from(digest, 'hex'))
    files.set(`assets/${path}`, bytes)
  }
  if (!fzl && provenance.digest('hex') !== originalPoolSha256) throw new Error('Artwork bytes differ from the reviewed original pool')
  if (isPrivate(mode)) addPrivate(files, album)
  if (!same([...files.keys()].sort(), namesFor(mode))) throw new Error('Unexpected package file set')
  return files
}

function snapshot(path, prefix = '') {
  directory(path)
  const names = []
  for (const ent of readdirSync(path, { withFileTypes: true })) {
    const name = prefix + ent.name
    if (ent.isDirectory()) names.push(`${name}/`, ...snapshot(join(path, ent.name), `${name}/`))
    else if (ent.isFile()) names.push(name)
    else throw new Error(`Non-regular entry in previous build: ${name}`)
  }
  return names.sort()
}

function expectedTree(files) {
  const result = new Set(files)
  for (const path of files) {
    for (let slash = path.indexOf('/'); slash >= 0; slash = path.indexOf('/', slash + 1)) result.add(path.slice(0, slash + 1))
  }
  return [...result].sort()
}

export function verifyBuild(path, mode, { allowLegacy = false } = {}) {
  if (mode !== 'public' && !isPrivate(mode)) throw new Error('Unknown build mode')
  let fileNames = namesFor(mode).map(name => `${root}/${name}`)
  const zipName = archiveName(mode)
  const tree = snapshot(path)
  // Earlier builds may be replaced only after validating their exact old file
  // set, receipt and archive. New builds always need every runtime module.
  if (allowLegacy) {
    for (const module of ['library.js', 'signatures.js', 'names.js']) {
      const entry = `${root}/${module}`
      if (!tree.includes(entry)) fileNames = fileNames.filter(name => name !== entry)
    }
  }
  if (!same(tree, expectedTree([...fileNames, zipName, buildRecord]))) throw new Error('Previous build contains unmanaged or missing entries; move it aside before rebuilding')
  const receipt = JSON.parse(read(path, buildRecord, 32 * 1024))
  const files = new Map(fileNames.map(name => [name, read(path, name, 512 * 1024)]))
  const archive = read(path, zipName, 24 * 1024 * 1024)
  if (!same(receipt, receiptFor(mode, files, archive)) || !archive.equals(makeZip(files))) throw new Error('Previous build was modified or ZIP members differ; move it aside before rebuilding')
  return receipt
}

function receiptFor(mode, files, zip) {
  return { version: 1, mode, packageId, archiveSha256: hash(zip), files: Object.fromEntries([...files].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([path, bytes]) => [path, hash(bytes)])) }
}

export function build({ src, destination, album, fzlDir }) {
  if (fzlDir !== undefined && album === undefined) throw new Error('A normalized non-mainstream pool requires the classic QQ album as well')
  const mode = fzlDir !== undefined ? 'private-fzl' : album === undefined ? 'public' : 'private'
  ensureDirectory(destination)
  const target = join(destination, mode)
  const lock = join(destination, `.${mode}-build.lock`)
  mkdirSync(lock, { mode: 0o700 }) // exclusive; never take over a stale lock automatically
  let stage
  try {
    const previous = statOrMissing(target) ? verifyBuild(target, mode, { allowLegacy: true }) : undefined
    const contents = collect(src, mode, album, fzlDir)
    const files = new Map([...contents].map(([path, bytes]) => [`${root}/${path}`, bytes]))
    const zip = makeZip(files)
    const receipt = receiptFor(mode, files, zip)
    stage = mkdtempSync(join(destination, `.${mode}-build-`))
    const next = join(stage, 'next')
    mkdirSync(next, { mode: 0o700 })
    for (const [name, bytes] of files) {
      const path = join(next, name)
      mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
      writeFileSync(path, bytes, { flag: 'wx', mode: 0o600 })
    }
    writeFileSync(join(next, archiveName(mode)), zip, { flag: 'wx', mode: 0o600 })
    writeFileSync(join(next, buildRecord), json(receipt), { flag: 'wx', mode: 0o600 })
    verifyBuild(next, mode)
    // Until all validation and staging succeeds, the existing build has not changed.
    const backup = join(stage, 'previous')
    const current = statOrMissing(target) ? verifyBuild(target, mode, { allowLegacy: true }) : undefined
    if (!same(current, previous)) throw new Error('Build destination changed during staging; refusing to replace it')
    if (previous) renameSync(target, backup)
    try {
      renameSync(next, target)
    } catch (error) {
      if (previous) {
        try { renameSync(backup, target) } catch {
          const recoverable = stage
          stage = undefined // keep the backup when a concurrent outside change prevents restore
          throw new Error(`Could not restore the previous build; it is preserved under ${basename(recoverable)}/previous`, { cause: error })
        }
      }
      throw error
    }
    return receipt
  } finally {
    if (stage && dirname(stage) === resolve(destination) && basename(stage).startsWith(`.${mode}-build-`) && statOrMissing(stage)?.isDirectory()) rmSync(stage, { recursive: true })
    rmdirSync(lock)
  }
}

function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log('Usage: node integrations/ds-bot/random-avatars/tools/build.mjs [--qq-dir <directory> [--fzl-dir <normalized directory>]]')
    return
  }
  const paths = new Map()
  for (let i = 0; i < args.length; i += 2) {
    const [flag, value] = args.slice(i, i + 2)
    if (!['--qq-dir', '--fzl-dir'].includes(flag) || paths.has(flag) || !value || value.startsWith('-')) throw new Error('Use --qq-dir <directory> with optional --fzl-dir <normalized directory>, or no arguments for a public build')
    paths.set(flag, resolve(value))
  }
  const parent = dirname(output)
  directory(parent)
  if (read(parent, '.gitignore', 1024).toString().trim() !== '*\n!.gitignore') throw new Error('The local build parent must be ignored by Git')
  const receipt = build({ src: resolve(source), destination: resolve(output), album: paths.get('--qq-dir'), fzlDir: paths.get('--fzl-dir') })
  const roleCounts = receipt.mode === 'public' ? '50 original'
    : receipt.mode === 'private' ? '50 original + 103 local JPEGs; do not distribute'
      : '50 local non-mainstream PNGs + 103 local classic JPEGs; do not distribute'
  console.log(`${receipt.mode}: ${roleCounts}`)
  console.log(`integrations/ds-bot/local/random-avatars-builds/${receipt.mode}/${archiveName(receipt.mode)}`)
  console.log(`SHA-256 ${receipt.archiveSha256}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)) } catch (error) {
    // Remove machine-local input paths from routine diagnostics, including fs errors.
    let message = error.message
    for (const [flag, placeholder] of [['--qq-dir', '<album>'], ['--fzl-dir', '<normalized pool>']]) {
      const i = process.argv.indexOf(flag)
      if (i !== -1 && process.argv[i + 1]) message = message.replaceAll(resolve(process.argv[i + 1]), placeholder)
    }
    console.error(`Random avatar build failed: ${message}`)
    process.exitCode = 1
  }
}
