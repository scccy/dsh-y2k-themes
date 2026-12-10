import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { test, before, after } from 'node:test'
import { encodeJpeg, decodeJpeg } from '../../tools/lib/jpeg.mjs'
import { build, fixed, output, source, verifyBuild } from './build.mjs'
import { makeZip } from './zip.mjs'

const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const root = 'ds-bot-random-avatars'
let temp, fixture, album, normalized, builds

function name(n, ext) { return `${String(n).padStart(3, '0')}.${ext}` }
function variant(mode) { return join(builds, mode) }
function archive(mode) { return join(variant(mode), `${root}-${mode}.zip`) }

function fixtureJpeg(n) {
  const data = new Uint8Array(16 * 16 * 3)
  for (let i = 0; i < data.length; i += 3) data.set([n * 47 % 233 + 10, n * 71 % 233 + 10, (n * 29 + i) % 233 + 10], i)
  const jpg = Buffer.from(encodeJpeg({ width: 16, height: 16, data }))
  const comment = Buffer.from('fixture metadata, must not be copied')
  const block = Buffer.alloc(4)
  block.writeUInt16BE(0xfffe)
  block.writeUInt16BE(comment.length + 2, 2)
  return Buffer.concat([jpg.subarray(0, 2), block, comment, jpg.subarray(2)])
}

before(() => {
  const local = dirname(output)
  assert(lstatSync(local).isDirectory())
  assert.equal(readFileSync(join(local, '.gitignore'), 'utf8').trim(), '*\n!.gitignore')
  if (!readdirSync(local).includes(basename(output))) mkdirSync(output, { mode: 0o700 })
  const base = realpathSync(output)
  assert.equal(base, resolve(output))
  temp = mkdtempSync(join(base, '.pack-test-'))
  fixture = join(temp, 'source')
  album = join(temp, 'album')
  normalized = join(temp, 'normalized')
  builds = join(temp, 'builds')
  mkdirSync(album)
  mkdirSync(normalized)
  const paths = [...fixed, ...Array.from({ length: 50 }, (_, i) => `assets/pool/${name(i + 1, 'png')}`)]
  for (const path of paths) {
    mkdirSync(dirname(join(fixture, path)), { recursive: true })
    copyFileSync(join(source, path), join(fixture, path))
  }
  mkdirSync(join(fixture, 'assets/local'))
  writeFileSync(join(fixture, 'assets/local-index.json'), '{"version":1,"images":["local/001.jpg"]}')
  writeFileSync(join(fixture, 'assets/local/001.jpg'), fixtureJpeg(1))
  writeFileSync(join(fixture, 'unlisted'), 'never pack this text')
  for (let i = 1; i <= 50; i += 1) copyFileSync(join(fixture, 'assets/pool', name(51 - i, 'png')), join(normalized, name(i, 'png')))
  for (let i = 1; i <= 103; i += 1) writeFileSync(join(album, name(i, 'jpg')), fixtureJpeg(i))
  writeFileSync(join(album, 'unnumbered.jpg'), 'not part of the numbered photo set')
})

after(() => {
  if (temp !== undefined && dirname(temp) === resolve(output) && basename(temp).startsWith('.pack-test-') && realpathSync(temp) === temp) rmSync(temp, { recursive: true })
})

// Confirm actual local entries and central-directory names independently of makeZip().
function entries(bytes) {
  const end = bytes.length - 22
  assert.equal(bytes.readUInt32LE(end), 0x06054b50)
  assert.equal(bytes.readUInt16LE(end + 20), 0)
  const count = bytes.readUInt16LE(end + 10)
  const centralStart = bytes.readUInt32LE(end + 16)
  assert.equal(centralStart + bytes.readUInt32LE(end + 12), end)
  const files = new Map()
  let local = 0
  let central = centralStart
  for (let i = 0; i < count; i += 1) {
    assert.equal(bytes.readUInt32LE(local), 0x04034b50)
    assert.equal(bytes.readUInt16LE(local + 8), 0)
    assert.equal(bytes.readUInt16LE(local + 28), 0)
    const localNameSize = bytes.readUInt16LE(local + 26)
    const name = bytes.toString('ascii', local + 30, local + 30 + localNameSize)
    const size = bytes.readUInt32LE(local + 22)
    assert(!files.has(name))
    assert.equal(bytes.readUInt32LE(central), 0x02014b50)
    assert.equal(bytes.readUInt32LE(central + 42), local)
    assert.equal(bytes.readUInt32LE(central + 24), size)
    const centralNameSize = bytes.readUInt16LE(central + 28)
    assert.equal(bytes.toString('ascii', central + 46, central + 46 + centralNameSize), name)
    const start = local + 30 + localNameSize
    files.set(name, bytes.subarray(start, start + size))
    local = start + size
    central += 46 + centralNameSize
  }
  assert.equal(central, end)
  assert.equal(local, centralStart)
  return files
}

function checkBuild(mode, count) {
  const bytes = readFileSync(archive(mode))
  const files = entries(bytes)
  const { files: hashes, archiveSha256 } = verifyBuild(variant(mode), mode)
  assert.equal(files.size, count)
  assert.equal(archiveSha256, digest(bytes))
  for (const [path, data] of files) {
    assert.equal(digest(data), hashes[path])
    assert(data.equals(readFileSync(join(variant(mode), path))))
  }
  assert(!bytes.includes(Buffer.from(album)))
  return files
}

test('public archive only includes allowlisted and byte-pinned original assets', () => {
  const first = build({ src: fixture, destination: builds })
  const files = checkBuild('public', 65)
  assert([...files.keys()].every(path => !path.includes('/assets/local') && !path.endsWith('.jpg')))
  const manifest = JSON.parse(files.get(`${root}/package.json`))
  assert(manifest.files.every(path => !path.startsWith('assets/local')))
  const second = build({ src: fixture, destination: builds })
  assert.deepEqual(first, second)
  const names = ['001.png', '002.png'].map(name => join(fixture, 'assets/pool', name))
  const originals = names.map(path => readFileSync(path))
  try {
    // Both replacement PNGs have valid metadata-free structure but are not the approved bytes at these paths.
    for (let i = 0; i < names.length; i++) writeFileSync(names[i], originals[1 - i])
    assert.throws(() => build({ src: fixture, destination: builds }), /differ from the reviewed original pool/)
    assert.deepEqual(verifyBuild(variant('public'), 'public'), first)
  } finally {
    for (let i = 0; i < names.length; i++) writeFileSync(names[i], originals[i])
  }
})

test('private-fzl swaps the 50 room and Bot pool images without changing the public archive', () => {
  assert.throws(() => build({ src: fixture, destination: builds, fzlDir: normalized }), /requires the classic QQ album/)
  const publicBefore = verifyBuild(variant('public'), 'public')
  const first = build({ src: fixture, destination: builds, album, fzlDir: normalized })
  const files = checkBuild('private-fzl', 169)
  const base = `${root}/assets/`
  const groups = JSON.parse(files.get(`${base}index.json`))
  assert.deepEqual(groups.images, Array.from({ length: 50 }, (_, i) => `pool/${name(i + 1, 'png')}`))
  for (const path of groups.images) assert(files.get(base + path).equals(readFileSync(join(normalized, basename(path)))))
  assert.equal(JSON.parse(files.get(`${base}local-index.json`)).images.length, 103)
  assert.match(files.get(`${base}LICENSE`).toString(), /LOCAL-ONLY THIRD-PARTY AVATARS — DO NOT REDISTRIBUTE/)
  assert.equal(JSON.parse(files.get(`${root}/package.json`)).name, '@scccy/ds-bot-random-avatars')
  assert(!readFileSync(archive('private-fzl')).includes(Buffer.from(normalized)))
  assert.deepEqual(build({ src: fixture, destination: builds, album, fzlDir: normalized }), first)
  assert.deepEqual(verifyBuild(variant('public'), 'public'), publicBefore)

  const target = join(normalized, '050.png')
  copyFileSync(join(normalized, '001.png'), target)
  try {
    assert.throws(() => build({ src: fixture, destination: builds, album, fzlDir: normalized }), /duplicate normalized local image/)
    assert.deepEqual(verifyBuild(variant('private-fzl'), 'private-fzl'), first)
  } finally {
    copyFileSync(join(fixture, 'assets/pool/001.png'), target)
  }
})

test('private archive adds every numbered JPEG with new pixels and no original metadata', () => {
  const first = build({ src: fixture, destination: builds, album })
  const files = checkBuild('private', 169)
  const base = `${root}/assets/`
  const localIndex = JSON.parse(files.get(`${base}local-index.json`))
  assert.deepEqual(localIndex, { version: 1, images: Array.from({ length: 103 }, (_, i) => `local/${name(i + 1, 'jpg')}`) })
  const manifest = JSON.parse(files.get(`${root}/package.json`))
  assert.deepEqual(manifest.files.slice(-2), ['assets/local-index.json', 'assets/local/*.jpg'])
  assert.equal(manifest.name, '@scccy/ds-bot-random-avatars')
  for (const name of localIndex.images) {
    const jpeg = files.get(base + name)
    assert(!jpeg.includes(Buffer.from('fixture metadata')))
    assert(jpeg.length <= 119982)
    const { width, height } = decodeJpeg(jpeg)
    assert.equal(width, 160)
    assert.equal(height, 160)
  }
  assert.deepEqual(build({ src: fixture, destination: builds, album }), first)
  const broken = join(album, '075.jpg')
  writeFileSync(broken, 'bad JPEG')
  assert.throws(() => build({ src: fixture, destination: builds, album }), /Cannot prepare 075\.jpg: Missing JPEG/)
  assert.deepEqual(verifyBuild(variant('private'), 'private'), first)
})

test('replaces a verified managed package made before the two new runtimes', () => {
  const legacyBuilds = join(temp, 'legacy-builds')
  const previous = join(legacyBuilds, 'public')
  const files = entries(readFileSync(archive('public')))
  for (const module of ['library.js', 'signatures.js']) assert(files.delete(`${root}/${module}`))
  const pkg = JSON.parse(files.get(`${root}/package.json`))
  pkg.files = pkg.files.filter(path => !['library.js', 'signatures.js'].includes(path))
  files.set(`${root}/package.json`, Buffer.from(JSON.stringify(pkg) + '\n'))
  for (const [name, bytes] of files) {
    mkdirSync(dirname(join(previous, name)), { recursive: true })
    writeFileSync(join(previous, name), bytes)
  }
  const zip = makeZip(files)
  writeFileSync(join(previous, `${root}-public.zip`), zip)
  writeFileSync(join(previous, '.build.json'), JSON.stringify({
    version: 1, mode: 'public', packageId: pkg.name, archiveSha256: digest(zip),
    files: Object.fromEntries([...files].map(([name, bytes]) => [name, digest(bytes)])),
  }))
  assert.throws(() => verifyBuild(previous, 'public'), /unmanaged or missing/)
  const after = build({ src: fixture, destination: legacyBuilds })
  assert(after.files[`${root}/library.js`])
  assert.deepEqual(verifyBuild(previous, 'public'), after)
})

test('refuses unmanaged output, path traversal and symbolic links', () => {
  const notes = join(variant('public'), 'unmanaged.txt')
  writeFileSync(notes, 'keep me')
  assert.throws(() => build({ src: fixture, destination: builds }), /unmanaged/)
  assert.equal(readFileSync(notes, 'utf8'), 'keep me')
  assert.throws(() => makeZip(new Map([['folder/../../elsewhere', Buffer.from('unsafe')]])), /Unsafe ZIP path/)
  const other = join(temp, 'other-builds')
  symlinkSync(builds, other)
  assert.throws(() => build({ src: fixture, destination: other }), /Not a real directory/)
})
