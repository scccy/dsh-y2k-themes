#!/usr/bin/env node
// 生成「葬爱粉」主题（qq2008-zangai-pink）的三款原创像素头像：
// chief.png 主 Bot、bot.png 其他 Bot、group.png 群聊。
//
// 全部像素由本脚本画出：没有下载、没有位图模板、没有外部字体或贴图，也不含任何
// 第三方产品的图形、字体或标识（腾讯的默认头像一张都没有用上）。做法与上级目录的
// 头像包一致：先在 32×32 逻辑网格上作画，再最近邻放大 10 倍输出 320×320 调色板 PNG。
// 320 对 DS Bot 是安全尺寸——上传时居中裁 160×160 正好整数 2:1（src/client/avatar-library.js
// 的 avatarImage），inline 成 data URL 也只有 1 KB 上下，远低于 MAX_AVATAR_IMAGE 的 160000。
//
// 除了三张正式图，还会吐出一组 24px / 36px 缩略图：主题里这两个尺寸最常见（列表、
// 消息头像），用盒式平均从 320 缩下来，等于浏览器在 24/36 px 上的实际观感，
// 也留作可选的精确尺寸素材。
//
// 用法：node generate.mjs   （任意目录执行，产物写在本文件旁边）
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { deflateSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
const GRID = 32
const SCALE = 10
const OUT = GRID * SCALE

// ---------------------------------------------------------------- 画布

// 0 表示“还没画”。描边和背景都是后处理，靠 0 判断哪里是空的。
class Grid {
  constructor(n = GRID) {
    this.n = n
    this.d = new Uint8Array(n * n)
    this.colors = [null]
    this.lookup = new Map()
  }

  idOf(color) {
    let id = this.lookup.get(color)
    if (id === undefined) {
      id = this.colors.length
      this.colors.push(color)
      this.lookup.set(color, id)
    }
    return id
  }

  inside(x, y) { return x >= 0 && y >= 0 && x < this.n && y < this.n }
  get(x, y) { return this.inside(x, y) ? this.d[y * this.n + x] : 0 }
  px(x, y, v) { if (this.inside(x, y)) this.d[y * this.n + x] = v === 0 || v === undefined ? 0 : this.idOf(v) }

  rect(x, y, w, h, v) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, v)
  }

  hline(x0, x1, y, v) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.px(x, y, v) }
  vline(x, y0, y1, v) { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.px(x, y, v) }

  disc(cx, cy, r, v) {
    const rr = r * r + 0.2
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx
        const dy = y - cy
        if (dx * dx + dy * dy <= rr) this.px(x, y, v)
      }
    }
  }

  ellipse(cx, cy, rx, ry, v) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx
        const dy = (y - cy) / ry
        if (dx * dx + dy * dy <= 1.06) this.px(x, y, v)
      }
    }
  }

  // 圆角矩形。半径夹到不超过短边一半，小方块（发顶、领口）用大半径会算出负数高度。
  rrect(x, y, w, h, r, v) {
    r = Math.max(1, Math.min(r, Math.floor((h - 1) / 2), Math.floor((w - 1) / 2)))
    this.rect(x, y + r, w, h - 2 * r, v)
    this.rect(x + r, y, w - 2 * r, h, v)
    this.disc(x + r + 0.5, y + r + 0.5, r, v)
    this.disc(x + w - r - 1.5, y + r + 0.5, r, v)
    this.disc(x + r + 0.5, y + h - r - 1.5, r, v)
    this.disc(x + w - r - 1.5, y + h - r - 1.5, r, v)
  }

  // 只画上半部分的椭圆：发盖压在额头前时用它，不会糊住眼睛。
  ellipseUp(cx, cy, rx, ry, v, yMax) {
    for (let y = Math.floor(cy - ry); y <= Math.min(yMax, Math.ceil(cy + ry)); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx
        const dy = (y - cy) / ry
        if (dx * dx + dy * dy <= 1.06) this.px(x, y, v)
      }
    }
  }

  // 把非空像素的 4 邻域空位涂成墨色：统一 1px 硬边，小尺寸下轮廓靠它撑住。
  outline(v) {
    const copy = Uint8Array.from(this.d)
    for (let y = 0; y < this.n; y++) {
      for (let x = 0; x < this.n; x++) {
        if (copy[y * this.n + x] !== 0) continue
        const near = copy[y * this.n + x - 1] || copy[y * this.n + x + 1] ||
          (y > 0 && copy[(y - 1) * this.n + x]) || (y < this.n - 1 && copy[(y + 1) * this.n + x])
        if (near) this.d[y * this.n + x] = v
      }
    }
  }

  // 从四边往里灌背景色，只填还没画的像素，不会盖住主体。
  flood(v) {
    const seen = new Uint8Array(this.n * this.n)
    const stack = []
    for (let i = 0; i < this.n; i++) stack.push([i, 0], [i, this.n - 1], [0, i], [this.n - 1, i])
    while (stack.length) {
      const [x, y] = stack.pop()
      if (!this.inside(x, y)) continue
      const at = y * this.n + x
      if (seen[at] || this.d[at] !== 0) continue
      seen[at] = 1
      this.d[at] = v
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
    }
  }
}

// ---------------------------------------------------------------- PNG

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()

function crc32(bytes) {
  let c = 0xffffffff
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

function ihdr(width, height, colorType) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = colorType
  return header
}

// 调色板 PNG（色彩类型 3）：这种头像只有十来个颜色，比真彩小一个数量级。
// 不写 tRNS、不写任何文本块——没有需要带的元数据，也就没地方藏来源信息。
function encodePng(width, height, indices, palette) {
  const rows = Buffer.alloc((width + 1) * height)
  for (let y = 0; y < height; y++) {
    rows[y * (width + 1)] = 0
    indices.copy(rows, y * (width + 1) + 1, y * width, y * width + width)
  }
  const plte = Buffer.alloc(palette.length * 3)
  palette.forEach((rgb, at) => {
    plte[at * 3] = parseInt(rgb.slice(1, 3), 16)
    plte[at * 3 + 1] = parseInt(rgb.slice(3, 5), 16)
    plte[at * 3 + 2] = parseInt(rgb.slice(5, 7), 16)
  })
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', ihdr(width, height, 3)),
    chunk('PLTE', plte),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// 真彩 PNG（色彩类型 2），缩略图和预览图用。
function encodeRgb(width, height, rgb) {
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) {
    rows[y * (width * 3 + 1)] = 0
    Buffer.from(rgb.buffer, rgb.byteOffset + y * width * 3, width * 3).copy(rows, y * (width * 3 + 1) + 1)
  }
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', ihdr(width, height, 2)),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// 把 32×32 的色号网格放大成 320×320 的索引图，顺便把调色板裁成真正用到的颜色。
function raster(grid) {
  const all = grid.colors.slice(1)
  const indices = Buffer.alloc(OUT * OUT)
  for (let y = 0; y < OUT; y++) {
    for (let x = 0; x < OUT; x++) {
      indices[y * OUT + x] = Math.max(0, grid.get(Math.floor(x / SCALE), Math.floor(y / SCALE)) - 1)
    }
  }
  const used = [...new Set(indices)].sort((a, b) => a - b)
  const remap = new Map(used.map((id, at) => [id, at]))
  for (let i = 0; i < indices.length; i++) indices[i] = remap.get(indices[i])
  return { palette: used.map(id => all[id]), indices }
}

// 盒式平均缩图：等于浏览器在 24/36 px 上的平滑缩放结果。
function resample(palette, indices, size) {
  const step = OUT / size
  const rgb = new Uint8Array(size * size * 3)
  for (let y = 0; y < size; y++) {
    const y0 = Math.floor(y * step)
    const y1 = Math.max(y0 + 1, Math.floor((y + 1) * step))
    for (let x = 0; x < size; x++) {
      const x0 = Math.floor(x * step)
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * step))
      let r = 0, g = 0, b = 0, n = 0
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const color = palette[indices[sy * OUT + sx]]
          r += parseInt(color.slice(1, 3), 16)
          g += parseInt(color.slice(3, 5), 16)
          b += parseInt(color.slice(5, 7), 16)
          n++
        }
      }
      const to = (y * size + x) * 3
      rgb[to] = Math.round(r / n)
      rgb[to + 1] = Math.round(g / n)
      rgb[to + 2] = Math.round(b / n)
    }
  }
  return rgb
}// ---------------------------------------------------------------- 人物零件
// 构图：圆顶发 + 两侧长帘把 32 格铺满，脸退到中间，斜刘海从一头压低到另一头。
// 24 px 缩略里能留下的只有「大块头发 / 一只大眼 / 一颗星」，所以细节全堆在这三处：
// 头发靠三档同色深浅顶出体积，眼睛是 3×3 实心块加一格高光，星星 5~7 格宽。
const HEAD = { x: 8, y: 9, w: 16, h: 16, r: 5 }
const EYE_Y = 16
const MOUTH_Y = 21

// 五角星发饰。9×9 在 24 px 缩略里还有 7 px，是全图最容易认的特征——
// 缩略图里「粉头发 + 一点金黄」就是这套头像的记号。
const STAR9 = [
  '....X....',
  '...XXX...',
  '...XXX...',
  'XXXXXXXXX',
  '.XXXXXXX.',
  '..XXXXX..',
  '.XX...XX.',
  '.X.....X.',
  '.........',
]
const STAR5 = [
  '..X..',
  '.XXX.',
  'XXXXX',
  '.XXX.',
  '..X..',
]

function star(g, x, y, v, pattern = STAR9) {
  pattern.forEach((row, j) => {
    [...row].forEach((ch, i) => { if (ch === 'X') g.px(x + i, y + j, v) })
  })
}

// 小十字高光（四角星）：非主流头像总要闪两下。
function sparkle(g, x, y, v) {
  g.px(x, y, v)
  g.px(x - 1, y, v); g.px(x + 1, y, v)
  g.px(x, y - 1, v); g.px(x, y + 1, v)
}

// 一张葬爱人物。o.slant 是刘海往哪边低；被压低的那侧不画眼睛，
// 只在刘海边缘留一条眼影——斜刘海遮眼靠这一条读出来。// 一张葬爱人物。o.slant 是刘海往哪边低；被压低的那侧不画眼睛，
// 只在刘海边缘留一条眼影——斜刘海遮眼靠这一条读出来。
//
// 画法分四层：肩 → 头发剪影 → 用脸把剪影「挖」回来 → 刘海压在脸上。
// 反过来先画脸再补头发，下巴两侧会露出背景，脸像浮在半空。// 画法分四层：头发的大椭圆 → 用脸把中间「挖」回来 → 刘海压在脸上 → 肩和垂下来的发绺。
// 反过来先画脸再补头发，下巴两侧会露出背景，脸像浮在半空；发帘和圆顶同色连成一片，
// 整个人又会被读成一个粉色方块。所以头发是一个椭圆，不是「圆顶 + 两条帘子」。
function portrait(g, c, o) {
  const left = o.slant === 'left'
  const FACE = { x: 7, y: 8, w: 18, h: 16, r: 6 }
  // 1. 头发：外圈压暗、内圈本色，缩到 24 px 时这圈深浅就是发型的体积
  const ry = o.long ? 13 : 10
  g.ellipse(16, 13, 12, ry, c.hairShade)
  g.ellipse(16, 13, 11, ry - 1, c.hair)
  // 2. 脸：下巴用直边收到 y23，接住下面的肩
  g.rrect(FACE.x, FACE.y, FACE.w, FACE.h, FACE.r, c.skin)
  // 3. 露出来的那只眼：上眼线 + 3×4 实心 + 高光 + 向外挑起的眼尾
  const eyeX = left ? 18 : 10
  const wing = left ? 4 : -2
  g.hline(eyeX - 1, eyeX + 2, EYE_Y - 1, c.ink)
  g.rect(eyeX, EYE_Y, 3, 4, c.ink)
  g.px(eyeX + 1, EYE_Y + 1, c.white)
  g.px(eyeX + wing, EYE_Y - 1, c.ink)
  g.px(eyeX + wing, EYE_Y - 2, c.ink)
  // 嘴唇、泪痣、腮红
  g.hline(15, 17, MOUTH_Y, c.lip)
  g.px(16, MOUTH_Y + 1, c.skinShade)
  g.px(eyeX + (left ? 2 : 0), MOUTH_Y - 2, c.ink)
  g.rect(left ? 9 : 21, MOUTH_Y - 1, 2, 2, c.blush)
  // 4. 斜刘海：一条从高到低的斜边；压低那侧再垂一撮细的，把那只眼整根盖住
  const edgeAt = x => {
    const t = (x - FACE.x) / (FACE.w - 1)
    return Math.round(left ? 15 - 6 * t : 9 + 4 * t)
  }
  for (let x = FACE.x; x < FACE.x + FACE.w; x++) {
    for (let y = FACE.y; y <= edgeAt(x); y++) g.px(x, y, c.hair)
  }
  // 斜边挑一条浅色：斜线在 24 px 下就靠这条亮边被看见
  for (let x = FACE.x; x < FACE.x + FACE.w; x++) {
    if (x % 3 !== 0) g.px(x, edgeAt(x), c.hairHi)
  }
  // 鬓角：压低那侧的刘海顺着脸边一路落到下颌，脸才不会像被削掉一块。
  // 不在脸中间画发丝——缩到 24 px 会变成脸颊上一道钩子。
  const lockX = left ? FACE.x : FACE.x + FACE.w - 1
  for (let y = edgeAt(lockX); y <= 20; y++) g.px(lockX, y, c.hair)
  for (let y = edgeAt(lockX); y <= 16; y++) g.px(lockX + (left ? 1 : -1), y, c.hair)
  // 头顶两道短高光，别拉成一条（会被看成发带）
  g.hline(10, 13, 2, c.hairHi)
  g.hline(17, 20, 3, c.hairHi)
  // 5. 肩与领口画在头发之后：衣服压在身体前面
  g.rrect(5, 24, 22, 8, 6, c.cloth)
  g.hline(11, 20, 25, c.clothHi)
  g.px(15, 28, c.clothHi)
  g.px(16, 28, c.clothHi)
  // 长发再压回肩上：两绺，别把整个椭圆铺到衣服上
  if (o.long) {
    g.rect(3, 23, 3, 8, c.hairShade)
    g.rect(4, 23, 2, 8, c.hair)
    g.rect(26, 23, 3, 8, c.hairShade)
    g.rect(26, 23, 2, 8, c.hair)
  }
}

// 统一收尾：描边 → 灌背景 → 内框。留 1px 边再画细框，像老式头像。
function finish(grid, c) {
  grid.outline(c.ink)
  grid.flood(c.bg)
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (grid.get(x, y) === 0) grid.px(x, y, c.bg)
  for (let i = 1; i < GRID - 1; i++) {
    grid.px(i, 1, c.bgDark); grid.px(i, GRID - 2, c.bgDark)
    grid.px(1, i, c.bgDark); grid.px(GRID - 2, i, c.bgDark)
  }
}

function paint(spec) {
  const g = new Grid()
  spec.draw(g, spec.colors)
  finish(g, spec.colors)
  return g
}

// 调试用：把网格打成字符画（每个颜色一个字母），不写文件。
export function mapOf(grid) {
  const letters = 'abcdefghijklmnopqrstuvwxyz'
  const out = []
  for (let y = 0; y < grid.n; y++) {
    let row = ''
    for (let x = 0; x < grid.n; x++) {
      const id = grid.get(x, y)
      row += id === 0 ? '.' : letters[(id - 1) % letters.length]
    }
    out.push(row)
  }
  return out.join('\n')
}

// ---------------------------------------------------------------- 三款头像

// 主 Bot：粉长直发、斜刘海压低左侧（盖住左眼）、金色 7 格星发卡。
const CHIEF = {
  id: 'chief',
  name: '葬爱至尊',
  english: 'Zangai Chief',
  note: '主 Bot：粉长直发、斜刘海遮一眼、金星星发卡',
  colors: {
    bg: '#33112f', bgDark: '#1a0718', ink: '#150312',
    hairHi: '#ff7cc4', hair: '#e5177f', hairShade: '#94104f',
    skin: '#ffe3ee', skinShade: '#f3b0cd',
    lip: '#c0114f', blush: '#ff9ec8', star: '#ffe94a',
    cloth: '#3a1234', clothHi: '#ff5aa8', white: '#fff7ff',
  },
  draw(g, c) {
    portrait(g, c, { long: true, slant: 'left' })
    star(g, 9, 1, c.star)
    sparkle(g, 27, 15, c.white)
  },
}

// 次要 Bot：冰蓝短发（主色刻意避开主 Bot 的红粉）、斜刘海反向压低右侧、
// 紫色 5 格星贴在发侧，脸颊下还有一颗同为紫色的星痕。
const BOT = {
  id: 'bot',
  name: '葬爱冰瞳',
  english: 'Zangai Ice',
  note: '其他 Bot：冰蓝短发、反向斜刘海、紫星发饰与星痕',
  colors: {
    bg: '#111c3d', bgDark: '#070c1c', ink: '#07091a',
    hairHi: '#f0fbff', hair: '#93c9f6', hairShade: '#3d6ba6',
    skin: '#ffe6f0', skinShade: '#f4b8d2',
    lip: '#a52a78', blush: '#c3a0e8', star: '#b57bff',
    cloth: '#1b1546', clothHi: '#8b7bff', white: '#f6fcff',
  },
  draw(g, c) {
    portrait(g, c, { long: false, slant: 'right' })
    star(g, 17, 2, c.star, STAR5)
    sparkle(g, 6, 14, c.white)
    sparkle(g, 26, 26, c.star)
  },
}

// 群：两个叠在一起的气泡（前亮粉、后暗紫，各带一个小尾巴）+ 气泡里的金色星星。
const GROUP = {
  id: 'group',
  name: '葬爱聊天群',
  english: 'Zangai Room',
  note: '群聊：双气泡叠放，前粉后紫，气泡里一颗星',
  colors: {
    bg: '#2b0b26', bgDark: '#150412', ink: '#12030f',
    front: '#ff4ca6', frontHi: '#ffa6d8', frontShade: '#cf2380',
    back: '#7c2965', backHi: '#b0498f',
    star: '#ffe94a', white: '#fff6ff',
  },
  draw(g, c) {
    // 后气泡：右上，暗紫，尾巴朝右下
    g.rrect(16, 3, 11, 12, 6, c.back)
    g.hline(18, 23, 4, c.backHi)
    g.px(17, 5, c.backHi)
    g.rect(24, 14, 3, 1, c.back)
    g.rect(25, 15, 2, 1, c.back)
    g.rect(26, 16, 1, 1, c.back)
    // 前气泡：左下，亮粉，尾巴朝左下
    g.rrect(2, 9, 20, 16, 8, c.front)
    g.hline(6, 15, 10, c.frontHi)
    g.px(5, 11, c.frontHi)
    g.hline(5, 18, 23, c.frontShade)
    g.rect(5, 24, 4, 1, c.front)
    g.rect(4, 25, 3, 1, c.front)
    g.rect(3, 26, 2, 1, c.front)
    // 星：气泡里的主角。9 格宽在 36 px 缩略里还是一颗五角星
    star(g, 7, 11, c.star, STAR9)
    // 后气泡只留一点白，不画加号（缩略里会读成医疗十字）
    g.px(20, 6, c.white)
    g.px(21, 6, c.white)
    g.px(20, 7, c.white)
  },
}

const SPECS = [CHIEF, BOT, GROUP]

// ---------------------------------------------------------------- 预览页

function previewPage(manifest) {
  const cell = item => {
    const thumb = name => `<img src="thumb/${name}" width="${name.match(/-(\d+)\.png/)[1]}" height="${name.match(/-(\d+)\.png/)[1]}" alt="${item.name} ${name}">`
    return `    <figure class="cell">
      <div class="row">
        <img src="${item.file}" width="160" height="160" alt="${item.name}" class="big">
        <div class="stack">
          <span class="tag">36px</span>${thumb(`${item.id}-36.png`)}
          <span class="tag">24px</span>${thumb(`${item.id}-24.png`)}
        </div>
      </div>
      <figcaption><b>${item.name}</b> <span>${item.english}</span>
        <em>${item.note}</em>
        <code>${item.file}</code></figcaption>
    </figure>`
  }
  return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<title>葬爱粉 · 主题头像 · 预览</title>
<style>
  :root { color-scheme: dark }
  body { margin: 0; padding: 32px; background: #130c18; color: #efe2f5;
         font: 14px/1.6 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif }
  h1 { font-size: 20px; margin: 0 0 4px; color: #ffd6ef }
  p.lead { margin: 0 0 24px; color: #b393bd }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px }
  .cell { margin: 0; background: #180f1f; border: 1px solid #6b2654; border-radius: 10px; padding: 12px }
  .row { display: flex; gap: 14px; align-items: flex-start }
  .big { border-radius: 6px; image-rendering: pixelated }
  .stack { display: grid; grid-template-columns: auto auto; gap: 4px 8px; align-items: center; padding-top: 4px }
  .tag { color: #b393bd; font-size: 11px; letter-spacing: .04em }
  .stack img { image-rendering: auto; border-radius: 3px; display: block }
  figcaption { display: flex; flex-direction: column; gap: 2px; padding-top: 10px }
  figcaption span { color: #b393bd; font-size: 12px }
  figcaption em { color: #d9c2e6; font-size: 12px; font-style: normal }
  figcaption code { color: #8f6f9e; font-size: 11px }
  footer { margin-top: 32px; color: #8f6f9e; font-size: 12px }
</style>
<h1>葬爱粉 · 主题头像</h1>
<p class="lead">${manifest.items.length} 张 ${manifest.pixels}×${manifest.pixels} 索引色 PNG，纯色块手绘；右侧是 36px / 24px 的实际观感。全部原创，可离线内联，不含第三方素材。</p>
<div class="grid">
${manifest.items.map(cell).join('\n')}
</div>
<footer>素材以 CC0-1.0 释出，与仓库代码的 MIT 并存。由 <code>generate.mjs</code> 生成、<code>verify.mjs</code> 校验，不含外链。</footer>
</html>
`
}

// ---------------------------------------------------------------- 主流程

function main() {
  mkdirSync(join(ROOT, 'thumb'), { recursive: true })

  const manifest = {
    pack: 'dsbot-y2k-zangai-avatars',
    theme: 'qq2008-zangai-pink',
    version: 1,
    license: 'CC0-1.0',
    generator: 'generate.mjs',
    grid: GRID,
    scale: SCALE,
    pixels: OUT,
    items: [],
  }

  const painted = []
  for (const spec of SPECS) {
    const grid = paint(spec)
    const { palette, indices } = raster(grid)
    const file = `${spec.id}.png`
    const bytes = encodePng(OUT, OUT, indices, palette)
    writeFileSync(join(ROOT, file), bytes)
    const thumbs = {}
    for (const size of [24, 36]) {
      const name = `thumb/${spec.id}-${size}.png`
      const thumbBytes = encodeRgb(size, size, resample(palette, indices, size))
      writeFileSync(join(ROOT, name), thumbBytes)
      thumbs[size] = { file: name, bytes: thumbBytes.length }
    }
    manifest.items.push({
      id: spec.id,
      name: spec.name,
      english: spec.english,
      note: spec.note,
      file,
      pixels: `${OUT}x${OUT}`,
      colors: palette.length,
      bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      thumbs,
    })
    painted.push({ spec, grid })
  }

  writeFileSync(join(ROOT, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  writeFileSync(join(ROOT, 'preview.html'), previewPage(manifest))

  const total = manifest.items.reduce((sum, item) => sum + item.bytes, 0)
  console.log(`wrote ${manifest.items.length} avatars, ${total} B total (${(total / 1024).toFixed(1)} KB)`)
  for (const item of manifest.items) {
    const t = [24, 36].map(size => `${size}px:${item.thumbs[size].bytes}B`).join(' ')
    console.log(`  ${item.file}  ${String(item.bytes).padStart(5)} B  ${item.colors} colors  ${t}`)
  }
}

// `node generate.mjs --map` 只把网格打成字符画，不写文件：调构图时比看图快。
if (process.argv.includes('--map')) {
  for (const spec of SPECS) console.log(`\n=== ${spec.id} ===\n${mapOf(paint(spec))}`)
} else {
  main()
}