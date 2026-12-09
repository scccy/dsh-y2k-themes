// 葬爱粉主题头像的校验。跑法：
//
//   node integrations/ds-bot/avatars/zangai/verify.mjs
//
// 它证明四件事：
//   1. chief.png / bot.png / group.png 是干净的 320×320 8-bit 索引色 PNG：没有 alpha、
//      没有文本块、每个 32×32 网格单元被原样放大 10 倍（没有插值），字节数与 sha256
//      和 manifest.json 一致。
//   2. DS Bot 自己的校验接受这三份文件：host/avatar.js 的 readAvatar 能读成 data URL、
//      avatarBytes 能读回同一批字节、长度在 MAX_AVATAR_IMAGE 以内。Bot 与群用的是同一个
//      readPhoto（host/tools.js:240），所以这一条同时覆盖两者的原生头像入口。
//   3. 三张头像彼此可区分（底色冷／暖不同），配色落在葬爱粉主题的色域里。
//   4. 把三张真的导入一次头像库（界面上「导入照片」走的路），再导一次全是「已在库中」。
//   5. 本次没有动原头像包：../manifest.json 里那 16 张的 sha256 全部未变。
//
// DS_BOT_REPO 指向别的 DS Bot checkout 也行。

import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PARENT = resolve(HERE, '..')
const DS_BOT = resolve(process.env.DS_BOT_REPO ?? join(HERE, '..', '..', '..', '..', 'DS-Bot'))
const PIXELS = 320
const CELL = 10

const problems = []
let checks = 0
const expect = (ok, message) => {
  checks++
  if (!ok) problems.push(message)
}
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

const manifest = JSON.parse(readFileSync(join(HERE, 'manifest.json'), 'utf8'))
expect(Array.isArray(manifest.items) && manifest.items.length === 3, 'manifest.json should list three avatars')
expect(manifest.theme === 'qq2008-zangai-pink', `manifest theme is ${manifest.theme}`)
expect(manifest.license === 'CC0-1.0', `manifest license is ${manifest.license}`)

const host = await import(pathToFileURL(join(DS_BOT, 'ds-bot/src/host/avatar.js')).href)
const { MAX_AVATAR_IMAGE } = await import(pathToFileURL(join(DS_BOT, 'ds-bot/src/host/constants.js')).href)
// Base64 is four characters per three bytes plus the mime prefix: host/avatar.js:13
const MAX_BYTES = Math.floor((MAX_AVATAR_IMAGE - 'data:image/jpeg;base64,'.length) / 4) * 3

// ---- PNG 结构 ----------------------------------------------------------------------
const crc32 = buffer => {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1
  }
  return (crc ^ 0xffffffff) >>> 0
}

// 逐块走一遍，顺带核对每个 chunk 的 CRC：索引色文件不该有 gamma、文本、时间戳这类
// 会被不同解码器解释成别样东西的附加块。
const readChunks = bytes => {
  const chunks = []
  let at = 8
  while (at + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(at)
    const type = bytes.subarray(at + 4, at + 8).toString('latin1')
    const data = bytes.subarray(at + 8, at + 8 + length)
    const stored = bytes.readUInt32BE(at + 8 + length)
    const crcOk = crc32(bytes.subarray(at + 4, at + 8 + length)) === stored
    chunks.push({ type, data, crcOk })
    at += 12 + length
    if (type === 'IEND') break
  }
  return chunks
}

// 解回索引：五种滤波，一字节一像素。
const decodePalette = chunks => {
  const ihdr = chunks.find(chunk => chunk.type === 'IHDR')
  const plte = chunks.find(chunk => chunk.type === 'PLTE')
  if (!ihdr || !plte) return undefined
  const width = ihdr.data.readUInt32BE(0)
  const height = ihdr.data.readUInt32BE(4)
  const raw = inflateSync(Buffer.concat(chunks.filter(chunk => chunk.type === 'IDAT').map(chunk => chunk.data)))
  if (raw.length !== (width + 1) * height) return undefined
  const index = Buffer.alloc(width * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (width + 1)]
    const line = raw.subarray(y * (width + 1) + 1, (y + 1) * (width + 1))
    const up = y > 0 ? index.subarray((y - 1) * width, y * width) : undefined
    const cur = index.subarray(y * width, (y + 1) * width)
    for (let x = 0; x < width; x++) {
      const a = x > 0 ? cur[x - 1] : 0
      const b = up === undefined ? 0 : up[x]
      const c = up === undefined || x === 0 ? 0 : up[x - 1]
      let value = line[x]
      if (filter === 1) value += a
      else if (filter === 2) value += b
      else if (filter === 3) value += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a)
        const pb = Math.abs(p - b)
        const pc = Math.abs(p - c)
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      cur[x] = value & 0xff
    }
  }
  const palette = []
  for (let at = 0; at + 2 < plte.data.length; at += 3) {
    palette.push([plte.data[at], plte.data[at + 1], plte.data[at + 2]])
  }
  return { width, height, index, palette }
}

const rgbOf = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))
const nearest = (palette, hex) => {
  const [r, g, b] = rgbOf(hex)
  return Math.min(...palette.map(([pr, pg, pb]) => Math.max(Math.abs(pr - r), Math.abs(pg - g), Math.abs(pb - b))))
}

// ---- 1. 三个文件：结构、字节数、可复现 -------------------------------------------
const decoded = new Map()
for (const item of manifest.items) {
  const path = join(HERE, item.file)
  if (!existsSync(path)) {
    expect(false, `${item.file} is missing`)
    continue
  }
  const bytes = readFileSync(path)
  expect(bytes.length === item.bytes, `${item.file} is ${bytes.length} B, manifest says ${item.bytes} B`)
  expect(sha256(bytes) === item.sha256, `${item.file} does not match its manifest sha256`)
  expect(bytes.length < MAX_BYTES, `${item.file} is ${bytes.length} B, over DS Bot's ${MAX_BYTES} B limit`)
  expect(statSync(path).size === item.bytes, `${item.file} size on disk is stale`)

  expect(bytes.subarray(0, 8).toString('latin1') === '\x89PNG\r\n\x1a\n', `${item.file} is not a PNG`)
  const chunks = readChunks(bytes)
  expect(chunks.every(chunk => chunk.crcOk), `${item.file} has a chunk with a bad CRC`)
  expect(chunks.at(-1).type === 'IEND', `${item.file} does not end with IEND`)
  const ihdr = chunks.find(chunk => chunk.type === 'IHDR')
  expect(ihdr !== undefined, `${item.file} has no IHDR`)
  if (ihdr) {
    expect(ihdr.data.readUInt32BE(0) === PIXELS && ihdr.data.readUInt32BE(4) === PIXELS, `${item.file} is not ${PIXELS}×${PIXELS}`)
    expect(ihdr.data[8] === 8, `${item.file} is ${ihdr.data[8]} bits per pixel`)
    expect(ihdr.data[9] === 3, `${item.file} color type is ${ihdr.data[9]}, not palette`)
    expect(ihdr.data[12] === 0, `${item.file} is interlaced`)
  }
  // 只允许 IDAT/PLTE 和 IHDR/IEND：没有 tRNS（透明度）、tEXt/iTXt（作者信息）、
  // tIME（时间戳，会让重跑不可复现）。
  const allowed = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND'])
  for (const chunk of chunks) {
    if (!allowed.has(chunk.type)) expect(false, `${item.file} carries an unexpected ${chunk.type} chunk`)
  }

  const image = decodePalette(chunks)
  expect(image !== undefined, `${item.file} did not decode as an 8-bit palette PNG`)
  if (!image) continue
  decoded.set(item.id, image)
  expect(image.palette.length === item.colors, `${item.file} has ${image.palette.length} colors, manifest says ${item.colors}`)
  expect(Math.max(...image.index) < image.palette.length, `${item.file} uses an index outside its palette`)
  // 每个 10×10 单元必须是同一个颜色：这就是「32 网格原样放大」，浏览器缩到 24/36 px
  // 时才不会出现半透明毛边。
  let mixed = 0
  for (let cellY = 0; cellY < PIXELS / CELL; cellY++) {
    for (let cellX = 0; cellX < PIXELS / CELL; cellX++) {
      const first = image.index[cellY * CELL * PIXELS + cellX * CELL]
      for (let y = 0; y < CELL; y++) {
        for (let x = 0; x < CELL; x++) {
          if (image.index[(cellY * CELL + y) * PIXELS + cellX * CELL + x] !== first) mixed++
        }
      }
    }
  }
  expect(mixed === 0, `${item.file} has ${mixed} pixels that break the 10× upscale`)

  // 缩略图：generate.mjs 用盒式平均做出来的 24/36 px 实际观感。
  for (const size of ['24', '36']) {
    const thumb = item.thumbs?.[size]
    expect(thumb !== undefined, `${item.file} has no ${size}px thumb in the manifest`)
    if (!thumb) continue
    const thumbPath = join(HERE, thumb.file)
    expect(existsSync(thumbPath), `${thumb.file} is missing`)
    if (!existsSync(thumbPath)) continue
    expect(statSync(thumbPath).size === thumb.bytes, `${thumb.file} is ${statSync(thumbPath).size} B, manifest says ${thumb.bytes} B`)
    const thumbBytes = readFileSync(thumbPath)
    expect(thumbBytes.readUInt32BE(16) === Number(size), `${thumb.file} is not ${size} px wide`)
  }
}

const files = readdirSync(HERE).filter(name => name.endsWith('.png')).sort()
const listed = manifest.items.map(item => item.file).sort()
expect(files.join(',') === listed.join(','), `PNG on disk (${files.join(',')}) differ from the manifest (${listed.join(',')})`)

// ---- 2. DS Bot 的头像校验接受它 ----------------------------------------------------
const readUrls = new Map()
for (const item of manifest.items) {
  const path = join(HERE, item.file)
  if (!existsSync(path)) continue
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
  const back = host.avatarBytes(url)
  expect(back.mime === 'image/png', `${item.file}: stored type is ${back.mime}`)
  expect(sha256(back.bytes) === item.sha256, `${item.file}: stored bytes differ from the file`)
  expect(host.cleanAvatarImage(url) === url, `${item.file}: cleanAvatarImage changed the value`)
  // 主题内联的是同一条 data URL；这条断言保证内联后仍然过校验。
  expect(host.cleanAvatarImage(url).length === url.length, `${item.file}: inline value would be truncated`)
}
expect(readUrls.size === manifest.items.length, `only ${readUrls.size} of ${manifest.items.length} avatars passed readAvatar`)

// Bot 与群走的是同一个 readPhoto（host/tools.js:240），所以上面这一轮同时覆盖两者。
const tools = readFileSync(join(DS_BOT, 'ds-bot/src/host/tools.js'), 'utf8')
expect(/const readPhoto = \(input, exec\) => readAvatar\(String\(input\)/.test(tools), 'readPhoto no longer wraps readAvatar')
const blockOf = name => {
  const at = tools.indexOf(`name: '${name}'`)
  if (at < 0) return ''
  const next = tools.indexOf("name: '", at + 8)
  return tools.slice(at, next < 0 ? undefined : next)
}
for (const tool of ['create_bot', 'update_bot', 'create_group', 'update_group']) {
  expect(blockOf(tool).includes('readPhoto('), `${tool} does not read its avatar through readPhoto/readAvatar`)
}
// 库里按 sha256 去重：三张不同图必须落成三张照片，不能并成一张。
const digests = new Set(manifest.items.map(item => item.sha256))
expect(digests.size === 3, 'two avatars share bytes and would collapse into one library photo')

// ---- 3. 彼此可区分、配得上主题 -----------------------------------------------------
const chief = decoded.get('chief')
const bot = decoded.get('bot')
const group = decoded.get('group')
expect(chief !== undefined && bot !== undefined && group !== undefined, 'a portrait did not decode')
if (chief && bot && group) {
  // chief 与 bot 的主色（背景色 = 画布灌底色）不能相同，否则缩略图分不出主 Bot 和普通 Bot。
  const bgOf = image => {
    const counts = new Map()
    for (const value of image.index) counts.set(value, (counts.get(value) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
  }
  const hexOf = (image, index) => `#${image.palette[index].map(v => v.toString(16).padStart(2, '0')).join('')}`
  const chiefBg = hexOf(chief, bgOf(chief))
  const botBg = hexOf(bot, bgOf(bot))
  expect(chiefBg !== botBg, `chief and bot both use ${chiefBg} as their canvas`)
  // 主 Bot 偏暖（红多于蓝），普通 Bot 偏冷：缩略成一团时靠这个区分。
  expect(rgbOf(chiefBg)[0] > rgbOf(chiefBg)[2], `chief canvas ${chiefBg} is not the warm plum the theme uses`)
  expect(rgbOf(botBg)[2] > rgbOf(botBg)[0], `bot canvas ${botBg} is not the cool navy that sets it apart`)
  // 葬爱粉的强调色是 #ff2e93 一族：主 Bot 与群标都要有一色落在附近，否则就只是"粉色图"。
  const ACCENT = '#ff2e93'
  for (const [id, image] of [['chief', chief], ['group', group]]) {
    expect(nearest(image.palette, ACCENT) <= 64, `${id} has no color near the theme accent ${ACCENT}`)
  }
  // 普通 Bot 另起一色，但粉底仍在：皮肤、唇、腮红要接近主题的浅粉。
  expect(nearest(bot.palette, '#ffe3ee') <= 64, 'bot lost the pale skin tone the theme pairs with')
  // 群头像不该有脸：它得一眼是"聊天群"，不是第四个人。
  expect(group.palette.length <= chief.palette.length, 'the group mark uses more colors than the chief portrait')
}

// ---- 3.5 真导入一次头像库（界面上「导入照片」走的就是这条路）------------------------
// 写进临时目录，跑完就删：不碰任何真实 DSH_HOME 和用户数据。
const { install: installLibrary } = await import(pathToFileURL(join(DS_BOT, 'ds-bot/src/host/avatar-library.js')).href)
const sandbox = mkdtempSync(join(tmpdir(), 'y2k-zangai-'))
try {
  const rt = { home: sandbox }
  installLibrary(rt)
  const photos = manifest.items
    .filter(item => readUrls.has(item.id))
    .map(item => ({ name: item.file, image: readUrls.get(item.id) }))
  const first = await rt.avatarLibraryImport(photos)
  expect(first.imported.length === photos.length, `the library imported ${first.imported.length} of ${photos.length} photos`)
  expect(first.failed.length === 0, `the library refused: ${first.failed.map(f => f.message).join('; ')}`)
  expect(first.duplicates.length === 0, 'a fresh library should import every photo')
  const index = JSON.parse(readFileSync(join(sandbox, 'avatars', 'index.json'), 'utf8'))
  expect(index.items.length === photos.length, `index.json holds ${index.items.length} entries`)
  for (const entry of index.items) {
    expect(entry.mime === 'image/png', `${entry.name} was stored as ${entry.mime}`)
    expect(existsSync(join(sandbox, 'avatars', 'files', `${entry.id}.png`)), `photo file ${entry.id}.png is missing`)
  }
  // 同一批再导一次：全是「已在库中」，不会重复占位。
  const second = await rt.avatarLibraryImport(photos)
  expect(second.imported.length === 0 && second.duplicates.length === photos.length, 're-importing the same files did not deduplicate')
  const view = await rt.avatarLibraryView({ offset: 0, limit: 24 })
  expect(view.total === photos.length, `the library lists ${view.total} photos`)
  for (const entry of view.items) {
    expect(host.cleanAvatarImage(entry.image).startsWith('data:image/png;base64,'), `${entry.name}: the stored image is not a valid avatar`)
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true })
}

// ---- 5. 原头像包没被动过 -----------------------------------------------------------
const parentManifestPath = join(PARENT, 'manifest.json')
expect(existsSync(parentManifestPath), 'the parent avatar pack manifest is gone')
if (existsSync(parentManifestPath)) {
  const parent = JSON.parse(readFileSync(parentManifestPath, 'utf8'))
  expect(parent.items.length === 16, `the parent pack should still hold 16 avatars, found ${parent.items.length}`)
  for (const item of parent.items) {
    const path = join(PARENT, item.file)
    if (!existsSync(path)) {
      expect(false, `the parent pack lost ${item.file}`)
      continue
    }
    expect(sha256(readFileSync(path)) === item.sha256, `the parent pack file ${item.file} changed`)
  }
  // 父包的 README/LICENSE 也还在。
  for (const name of ['README.md', 'LICENSE']) {
    expect(existsSync(join(PARENT, name)), `the parent pack lost ${name}`)
  }
}

// ---- 6. 没有外链：预览页和说明都得能离线打开 ---------------------------------------
for (const name of ['preview.html', 'README.md']) {
  const path = join(HERE, name)
  expect(existsSync(path), `${name} is missing`)
  if (!existsSync(path)) continue
  const text = readFileSync(path, 'utf8')
  expect(!/https?:\/\//i.test(text), `${name} contains an external URL`)
  expect(!/(src|href)="\/\//i.test(text), `${name} loads something over the network`)
  if (name === 'preview.html') {
    for (const [, target] of text.matchAll(/(?:src|href)="([^"]+)"/g)) {
      expect(!target.includes('..'), `${name} points outside the folder: ${target}`)
      expect(existsSync(join(HERE, target)), `${name} references a missing file: ${target}`)
    }
  }
}

// ---- 结果 ---------------------------------------------------------------------------
if (problems.length > 0) {
  console.error(`${problems.length} of ${checks} checks failed:`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}
const total = manifest.items.reduce((sum, item) => sum + item.bytes, 0)
console.log(`ok ${checks} checks`)
for (const item of manifest.items) {
  console.log(`  ${item.file.padEnd(10)} ${String(item.bytes).padStart(4)} B  ${item.colors} colors  sha256 ${item.sha256.slice(0, 12)}…`)
}
console.log(`  total ${total} B of ${MAX_BYTES} B per-avatar DS Bot limit; data URLs ${[...readUrls.values()].map(url => url.length).join('/')} chars`)