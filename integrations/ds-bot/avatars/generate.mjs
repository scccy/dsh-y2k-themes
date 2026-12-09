#!/usr/bin/env node
// 生成 DS Bot 用的原创像素头像：12 款 Bot、4 款群聊。
//
// 所有像素都由本脚本画出：没有下载、没有位图模板、没有外部字体或贴图，
// 也不含任何第三方产品的图形或标识。渲染流程是先在 32×32 的逻辑网格上作画，
// 再用最近邻放大 10 倍输出 320×320 的调色板 PNG。选 320 是因为 DS Bot 上传时
// 会把方图居中裁成 160×160（src/client/avatar-library.js 的 avatarImage），
// 320→160 正好是整数 2:1，像素不会糊也不会错位。
//
// 用法：node generate.mjs      （在任意目录执行都可以，输出写在本文件旁边）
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

// 0 表示还没有画。轮廓和背景都是后处理步骤，靠 0 判断“哪里是空的”。
class Grid {
  constructor(n = GRID) {
    this.n = n
    this.d = new Uint8Array(n * n)
    // 色号：0 是空，其余是颜色字符串在 colors 里的位置。作画时直接写 '#rrggbb'。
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

  hline(x0, x1, y, v) { for (let x = x0; x <= x1; x++) this.px(x, y, v) }
  vline(x, y0, y1, v) { for (let y = y0; y <= y1; y++) this.px(x, y, v) }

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

  // 圆角矩形：中间两条实心，四个角各补一块圆。chibi 脸蛋和肩膀都用它。
  // 半径夹到不超过短边一半：小尺寸方块（发顶、领口）用大半径会算出负数高度。
  rrect(x, y, w, h, r, v) {
    r = Math.max(1, Math.min(r, Math.floor((h - 1) / 2), Math.floor((w - 1) / 2)))
    this.rect(x, y + r, w, h - 2 * r, v)
    this.rect(x + r, y, w - 2 * r, h, v)
    this.disc(x + r + 0.5, y + r + 0.5, r, v)
    this.disc(x + w - r - 1.5, y + r + 0.5, r, v)
    this.disc(x + r + 0.5, y + h - r - 1.5, r, v)
    this.disc(x + w - r - 1.5, y + h - r - 1.5, r, v)
  }

  // 只画上半部分的椭圆：帽冠压在额头前面时用它，不会盖住眼睛。
  ellipseUp(cx, cy, rx, ry, v, yMax) {
    for (let y = Math.floor(cy - ry); y <= Math.min(yMax, Math.ceil(cy + ry)); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx
        const dy = (y - cy) / ry
        if (dx * dx + dy * dy <= 1.06) this.px(x, y, v)
      }
    }
  }

  // 等腰三角形（猫耳、恐龙刺）：顶点朝上，底边水平。
  tri(ax, by, halfW, height, v) {
    for (let j = 0; j < height; j++) {
      const half = Math.round((halfW * (j + 1)) / height)
      this.hline(ax - half, ax + half, by - height + j + 1, v)
    }
  }

  // 把非空像素的 4 邻域空位涂成墨色：统一 1px 硬边，是这套头像的“描边”。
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

  // 从四边往里灌背景色，只填还没画的像素，所以不会盖住主体。
  flood(v) {
    const seen = new Uint8Array(this.n * this.n)
    const stack = []
    for (let i = 0; i < this.n; i++) {
      stack.push([i, 0], [i, this.n - 1], [0, i], [this.n - 1, i])
    }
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

// 调色板 PNG（色彩类型 3）：像素头像本来就只有十几个颜色，比真彩小一个数量级。
// 每行前面那个 0 是过滤类型 None。
function encodePng(width, height, indices, palette) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 3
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
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('PLTE', plte),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// 把 32×32 的色号网格放大成 320×320 的索引图，顺便收集调色板。
function raster(grid) {
  // colors[0] 是占位的 null，PNG 调色板从 colors[1] 开始，所以色号要减一。
  const all = grid.colors.slice(1)
  const indices = Buffer.alloc(OUT * OUT)
  for (let y = 0; y < OUT; y++) {
    for (let x = 0; x < OUT; x++) {
      indices[y * OUT + x] = Math.max(0, grid.get(Math.floor(x / SCALE), Math.floor(y / SCALE)) - 1)
    }
  }
  // 有的颜色画上去又被后画的盖住了：按真正出现的颜色重建色板，
  // 这样 manifest 里的 colors 就是眼睛能数出来的色数。
  const used = [...new Set(indices)].sort((a, b) => a - b)
  const remap = new Map(used.map((id, at) => [id, at]))
  for (let i = 0; i < indices.length; i++) indices[i] = remap.get(indices[i])
  return { palette: used.map(id => all[id]), indices }
}

// ---------------------------------------------------------------- 人物零件

// 脸的窗口：留出上下的边给头发和刘海。眼睛压到 y13 一带，额头只留两行，
// 这是这类 Q 版头像显得“娃娃脸”的关键比例。
const FACE = { x: 6, y: 6, w: 20, h: 18, r: 7 }
const EYE_Y = 13
const MOUTH_Y = 19

function head(g, c) {
  g.rrect(FACE.x, FACE.y, FACE.w, FACE.h, FACE.r, c.skin)
}

function body(g, c, { cloth, collar }) {
  g.rect(14, 22, 4, 3, c.skinShade)
  g.rrect(7, 25, 18, 7, 4, cloth)
  // 领口：两道浅色，肩线更清楚
  if (collar) {
    g.hline(13, 18, 26, collar)
    g.px(15, 27, collar)
    g.px(16, 27, collar)
  }
  g.hline(8, 23, 30, c.cloth === undefined ? cloth : cloth)
}

// 眼睛：3×4 深色块 + 左上高光。三个变体够区分气质：
// dot 圆眼、happy 弯眼（开心）、line 眯眼（酷）。
function eyes(g, c, { style = 'dot', dy = 0 } = {}) {
  const top = EYE_Y + dy
  for (const x of [10, 19]) {
    if (style === 'line') {
      g.hline(x, x + 2, top + 1, c.ink)
      g.px(x, top, c.ink)
    } else if (style === 'happy') {
      g.px(x, top + 2, c.ink)
      g.px(x + 1, top + 1, c.ink)
      g.px(x + 2, top + 2, c.ink)
    } else {
      g.rect(x, top, 3, 4, c.ink)
      g.px(x + 1, top + 1, c.white)
    }
  }
}

function mouth(g, c, { style = 'smile', dy = 0 } = {}) {
  const y = MOUTH_Y + dy
  if (style === 'open') {
    g.rect(15, y, 3, 2, c.ink)
    g.px(16, y + 1, c.blush)
  } else if (style === 'cat') {
    g.px(14, y, c.ink)
    g.px(15, y + 1, c.ink)
    g.px(16, y, c.ink)
    g.px(17, y + 1, c.ink)
    g.px(18, y, c.ink)
  } else if (style === 'flat') {
    g.hline(15, 17, y + 1, c.ink)
  } else {
    g.px(14, y, c.ink)
    g.rect(15, y + 1, 2, 1, c.ink)
    g.px(17, y, c.ink)
  }
}

function blush(g, c, dy = 0) {
  g.rect(8, MOUTH_Y - 1 + dy, 2, 2, c.blush)
  g.rect(22, MOUTH_Y - 1 + dy, 2, 2, c.blush)
}

// 头发反光：两小段短线，整条横线会被看成发带。
function sheen(g, y, color) {
  g.hline(10, 13, y, color)
  g.hline(18, 21, y, color)
}

// 刘海：一整排头发压住额头，再往下探几个尖，做出碎发。
function fringe(g, c, { y = 10, dips = [9, 15, 21], depth = 2, color } = {}) {
  const v = color ?? c.hair
  for (const x of dips) g.rect(x, y + 1, 3, depth, v)
}

// 兜帽：比脸大一圈的同色环，脸画上去之后自然剩下一圈布边。
function hood(g, c, { cx = 16, cy = 16, rx = 13, ry = 12, color }) {
  g.ellipse(cx, cy, rx, ry, color)
}

// ---------------------------------------------------------------- 12 款 Bot

const BOTS = [
  {
    id: 'bot-01-aju',
    name: '阿橘',
    english: 'A-Ju',
    note: '橘猫耳，深蓝底',
    colors: {
      bg: '#3f6d8c', bgDark: '#31566f', ink: '#241a1a', white: '#fffdf4',
      skin: '#f7c9a0', skinShade: '#e0a377', hair: '#e8873a', hairLight: '#f6b264',
      cloth: '#2f4a63', collar: '#f2d35a', blush: '#e8836f', accent: '#f2d35a',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      // 猫耳先画，头压上去，耳根自然被脸挡住
      g.tri(10, 8, 4, 7, c.hair)
      g.tri(21, 8, 4, 7, c.hair)
      g.tri(10, 6, 2, 3, c.blush)
      g.tri(21, 6, 2, 3, c.blush)
      head(g, c)
      g.rrect(6, 5, 20, 7, 4, c.hair)
      sheen(g, 6, c.hairLight)
      fringe(g, c, { y: 10, dips: [8, 14, 20], depth: 2 })
      eyes(g, c, { style: 'dot' })
      blush(g, c)
      mouth(g, c, { style: 'cat' })
    },
  },
  {
    id: 'bot-02-whale',
    name: '蓝鲸',
    english: 'Whale',
    note: '鲸鱼兜帽，奶白底',
    colors: {
      bg: '#f2e3c9', bgDark: '#d8c3a0', ink: '#20262e', white: '#ffffff',
      skin: '#f8d2b0', skinShade: '#e0a884', hair: '#2f3a4a', hairLight: '#4d5b70',
      cloth: '#3d7fbd', collar: '#2a5f93', blush: '#e88f83', accent: '#9fd8f0',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      hood(g, c, { cy: 15, rx: 13, ry: 13, color: c.cloth })
      // 水柱：兜帽顶上喷出来的三格
      g.vline(16, 0, 3, c.accent)
      g.px(15, 1, c.accent)
      g.px(17, 1, c.accent)
      head(g, c)
      g.rrect(6, 5, 20, 7, 4, c.hair)
      sheen(g, 6, c.hairLight)
      fringe(g, c, { y: 10, dips: [9, 15, 21], depth: 2 })
      eyes(g, c, { style: 'dot' })
      blush(g, c)
      mouth(g, c, { style: 'smile' })
      // 抽绳
      g.px(11, 25, c.accent)
      g.px(20, 25, c.accent)
    },
  },
  {
    id: 'bot-03-berry',
    name: '莓莓',
    english: 'Berry',
    note: '玫红波波头，粉底',
    colors: {
      bg: '#f6d9e4', bgDark: '#dfb9c9', ink: '#2b1a24', white: '#fff6fb',
      skin: '#fbd7b8', skinShade: '#e6b191', hair: '#c2447c', hairLight: '#e07aa6',
      cloth: '#7d5a9e', collar: '#f3c3d7', blush: '#ee9d9d', accent: '#fff3f8',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      g.rrect(4, 9, 24, 15, 8, c.hair)
      head(g, c)
      g.rrect(5, 4, 22, 7, 5, c.hair)
      sheen(g, 5, c.hairLight)
      // 齐刘海
      g.rect(7, 10, 18, 2, c.hair)
      g.px(11, 12, c.hair)
      g.px(20, 12, c.hair)
      // 两侧发帘
      g.vline(5, 11, 20, c.hair)
      g.vline(6, 11, 21, c.hair)
      g.vline(25, 11, 20, c.hair)
      g.vline(24, 11, 21, c.hair)
      eyes(g, c, { style: 'dot' })
      blush(g, c)
      mouth(g, c, { style: 'open' })
      g.rect(20, 6, 2, 2, c.accent)
    },
  },
  {
    id: 'bot-04-mush',
    name: '菌菌',
    english: 'Mush',
    note: '蘑菇帽，草绿底',
    colors: {
      bg: '#cfe6b8', bgDark: '#aecb94', ink: '#2a1f1c', white: '#fffdf6',
      skin: '#f6cfae', skinShade: '#dda982', hair: '#5d4a3a', hairLight: '#7c6551',
      cloth: '#4b6b3f', cap: '#c9483f', capDark: '#a63a33', dot: '#f7efe0',
      blush: '#e59a86',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: '#e6dcc0' })
      // 伞盖先画在头后面，再把压在额头前的那半块补上
      g.ellipse(16, 9, 14, 9, c.cap)
      head(g, c)
      g.ellipseUp(16, 9, 14, 9, c.cap, 10)
      // 伞盖下沿的头发只留一条边
      g.rect(9, 12, 14, 1, c.hair)
      // 帽檐压在最前面
      g.rect(3, 10, 26, 2, c.cap)
      g.hline(4, 27, 11, c.capDark)
      for (const [x, y] of [[7, 4], [13, 2], [20, 3], [26, 6], [4, 7]]) g.disc(x, y, 1.2, c.dot)
      eyes(g, c, { style: 'dot', dy: 1 })
      blush(g, c)
      mouth(g, c, { style: 'smile', dy: 1 })
    },
  },
  {
    id: 'bot-05-glasses',
    name: '眼镜',
    english: 'Glasses',
    note: '绿发方框镜，米白底',
    colors: {
      bg: '#e7e2d0', bgDark: '#c9c2ab', ink: '#22201c', white: '#ffffff',
      skin: '#f3c9a4', skinShade: '#dba97f', hair: '#4a6b3a', hairLight: '#6a8c52',
      cloth: '#2c3e50', collar: '#c8d3dc', blush: '#e39a86', accent: '#7fb2d9',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      head(g, c)
      g.rrect(6, 5, 20, 6, 4, c.hair)
      for (const x of [8, 12, 17, 21]) g.tri(x, 5, 2, 4, c.hair)
      sheen(g, 6, c.hairLight)
      // 方框眼镜：镜片、瞳孔、鼻梁、镜腿
      for (const x of [9, 18]) {
        g.rect(x, 12, 5, 6, c.accent)
        g.rect(x + 1, 13, 3, 4, c.white)
        g.rect(x + 1, 14, 2, 2, c.ink)
      }
      g.hline(14, 17, 14, c.accent)
      g.px(8, 13, c.accent)
      g.px(23, 13, c.accent)
      blush(g, c)
      mouth(g, c, { style: 'flat' })
    },
  },
  {
    id: 'bot-06-star',
    name: '星星',
    english: 'Star',
    note: '紫色兜帽，别星形勋章',
    colors: {
      bg: '#4a3a6b', bgDark: '#382a52', ink: '#1d1730', white: '#fffbea',
      skin: '#f7cfb2', skinShade: '#dfa887', hair: '#3a2b52', hairLight: '#55406f',
      cloth: '#8a6fc0', collar: '#6b52a0', blush: '#e8989f', accent: '#ffd75e',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      hood(g, c, { cy: 15, rx: 13, ry: 13, color: c.cloth })
      head(g, c)
      g.rrect(6, 5, 20, 7, 4, c.hair)
      sheen(g, 6, c.hairLight)
      fringe(g, c, { y: 10, dips: [9, 15, 21], depth: 2 })
      eyes(g, c, { style: 'happy' })
      blush(g, c)
      mouth(g, c, { style: 'open' })
      // 胸前的星形勋章
      const sx = 11
      const sy = 26
      g.rect(sx - 2, sy, 5, 1, c.accent)
      g.rect(sx, sy - 2, 1, 5, c.accent)
      g.px(sx - 1, sy - 1, c.accent)
      g.px(sx + 1, sy - 1, c.accent)
      g.px(sx - 1, sy + 1, c.accent)
      g.px(sx + 1, sy + 1, c.accent)
    },
  },
  {
    id: 'bot-07-dino',
    name: '小龙',
    english: 'Dino',
    note: '小恐龙兜帽，麦黄底',
    colors: {
      bg: '#f0e0b8', bgDark: '#d6c396', ink: '#1f2a20', white: '#fffdf4',
      skin: '#f9d3b3', skinShade: '#e0ab86', hair: '#4a3a2e', hairLight: '#66503f',
      cloth: '#5aa860', collar: '#3f8046', spike: '#f2d35a', blush: '#e6a08c',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      // 背刺在兜帽后面，只露出尖
      for (const x of [9, 16, 23]) g.tri(x, 10, 3, 7, c.spike)
      hood(g, c, { cy: 16, rx: 13, ry: 12, color: c.cloth })
      head(g, c)
      g.rrect(6, 5, 20, 7, 4, c.hair)
      fringe(g, c, { y: 10, dips: [9, 15, 21], depth: 2 })
      eyes(g, c, { style: 'dot' })
      blush(g, c)
      mouth(g, c, { style: 'cat' })
    },
  },
  {
    id: 'bot-08-toffee',
    name: '奶糖',
    english: 'Toffee',
    note: '兔耳奶油发，湖蓝底',
    colors: {
      bg: '#7fa9c8', bgDark: '#628aa8', ink: '#2a2430', white: '#fffdf6',
      skin: '#fad6bb', skinShade: '#e4b191', hair: '#f7ecdc', hairShade: '#d9c3a6',
      cloth: '#c96a7a', collar: '#f7d9df', blush: '#eb9fa5',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      // 兔耳：细长的圆角条，内侧压一档深色
      g.rrect(7, 0, 5, 12, 2, c.hair)
      g.rrect(20, 0, 5, 12, 2, c.hair)
      g.vline(9, 2, 8, c.hairShade)
      g.vline(22, 2, 8, c.hairShade)
      head(g, c)
      g.rrect(6, 5, 20, 7, 4, c.hair)
      sheen(g, 6, c.hairShade)
      fringe(g, c, { y: 10, dips: [8, 14, 21], depth: 2 })
      eyes(g, c, { style: 'dot' })
      blush(g, c)
      mouth(g, c, { style: 'open' })
    },
  },
  {
    id: 'bot-09-radio',
    name: '电波',
    english: 'Radio',
    note: '方块机器人，深海蓝底',
    colors: {
      bg: '#1f3a4a', bgDark: '#162c39', ink: '#101b22', white: '#f2fbff',
      shell: '#9fb7c2', shellShade: '#7b939e', screen: '#2b4f5e',
      accent: '#5ff2d0', antenna: '#e0503f', blush: '#4a8a9e',
    },
    draw(g, c) {
      // 机器人没有肩膀，换成底座
      g.rect(14, 22, 4, 3, c.shellShade)
      g.rrect(8, 24, 16, 8, 3, c.screen)
      g.hline(11, 20, 26, c.accent)
      // 天线
      g.vline(16, 2, 7, c.shellShade)
      g.disc(16, 2, 2, c.antenna)
      // 方头 + 两侧耳机
      g.rrect(6, 7, 20, 17, 3, c.shell)
      g.rect(4, 13, 2, 5, c.shellShade)
      g.rect(26, 13, 2, 5, c.shellShade)
      g.rect(10, 11, 12, 9, c.screen)
      // 屏幕上的像素眼与笑
      g.rect(12, 13, 2, 3, c.accent)
      g.rect(18, 13, 2, 3, c.accent)
      g.hline(14, 17, 17, c.accent)
      g.px(13, 18, c.accent)
      g.px(18, 18, c.accent)
      g.hline(11, 15, 11, c.white)
    },
  },
  {
    id: 'bot-10-nightcat',
    name: '夜猫',
    english: 'Night',
    note: '黑猫兜帽，夜空底配月牙',
    colors: {
      bg: '#2b3a5c', bgDark: '#1f2c47', ink: '#0f1522', white: '#fffdf4',
      skin: '#e8c3a4', skinShade: '#c99a7c', hair: '#1b2436', hairLight: '#3d4d6b',
      cloth: '#42527a', collar: '#f2d35a', accent: '#f2d35a', blush: '#d08a7c',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      // 左上角月牙：两个圆相减，被脑袋压不到
      g.disc(6, 6, 4, c.accent)
      g.disc(8, 5, 3.4, c.bg)
      hood(g, c, { cy: 16, rx: 13, ry: 12, color: c.cloth })
      // 猫耳：先用浅色描一圈，深色背景上才看得见
      g.tri(10, 8, 4, 7, c.hairLight)
      g.tri(21, 8, 4, 7, c.hairLight)
      g.tri(10, 8, 2, 4, c.hair)
      g.tri(21, 8, 2, 4, c.hair)
      head(g, c)
      g.rrect(6, 5, 20, 7, 4, c.hair)
      sheen(g, 6, c.hairLight)
      fringe(g, c, { y: 10, dips: [9, 15, 21], depth: 2 })
      eyes(g, c, { style: 'dot' })
      g.hline(7, 9, 18, c.hairLight)
      g.hline(22, 24, 18, c.hairLight)
      mouth(g, c, { style: 'cat' })
    },
  },
  {
    id: 'bot-11-persimmon',
    name: '柿子',
    english: 'Persimmon',
    note: '柿红短发戴耳机，暖米底',
    colors: {
      bg: '#f6e7c8', bgDark: '#dbc7a0', ink: '#241a16', white: '#fffdf4',
      skin: '#f8cfae', skinShade: '#e0a884', hair: '#c0522f', hairLight: '#e07a4a',
      cloth: '#2f6b5e', collar: '#e8d6b0', blush: '#ec9a86', accent: '#3a3a3a',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      // 耳机头梁：沿发顶走一条 2px 的弧
      g.hline(8, 23, 2, c.accent)
      g.px(7, 3, c.accent)
      g.px(24, 3, c.accent)
      g.px(6, 4, c.accent)
      g.px(25, 4, c.accent)
      head(g, c)
      g.rrect(6, 5, 20, 6, 4, c.hair)
      for (const x of [8, 12, 17, 21]) g.tri(x, 5, 2, 4, c.hair)
      sheen(g, 6, c.hairLight)
      // 耳罩
      g.rect(4, 12, 3, 7, c.accent)
      g.rect(25, 12, 3, 7, c.accent)
      g.rect(5, 14, 1, 3, c.hairLight)
      g.rect(26, 14, 1, 3, c.hairLight)
      eyes(g, c, { style: 'dot' })
      blush(g, c)
      mouth(g, c, { style: 'smile' })
    },
  },
  {
    id: 'bot-12-cloud',
    name: '云朵',
    english: 'Cloud',
    note: '云朵卷发，雾蓝底',
    colors: {
      bg: '#7fb8c9', bgDark: '#649dae', ink: '#233038', white: '#ffffff',
      skin: '#f8d3b6', skinShade: '#e0ab8c', hair: '#f2f8fb', hairShade: '#c3d6e2',
      cloth: '#5d7fa8', collar: '#dfeaf2', blush: '#e9a3a0',
    },
    draw(g, c) {
      body(g, c, { cloth: c.cloth, collar: c.collar })
      // 云朵发：三团鼓包，先画深色底再压浅色，鼓包才有层次
      for (const [cx, cy, r] of [[9, 8, 5], [16, 6, 6], [23, 8, 5]]) g.disc(cx, cy, r, c.hairShade)
      head(g, c)
      for (const [cx, cy, r] of [[9, 8, 4.4], [16, 6, 5.4], [23, 8, 4.4]]) g.disc(cx, cy, r, c.hair)
      g.rect(7, 9, 18, 3, c.hair)
      g.hline(10, 21, 10, c.hairShade)
      eyes(g, c, { style: 'dot' })
      blush(g, c)
      mouth(g, c, { style: 'open' })
    },
  },
]

// ---------------------------------------------------------------- 4 款群聊

const GROUPS = [
  {
    id: 'group-01-squad',
    name: '群聊小队',
    english: 'Squad',
    note: '一前一后两只对话气泡',
    colors: {
      bg: '#2f5d7c', bgDark: '#244a63', ink: '#16202a', white: '#f7f1e2',
      bubble: '#f7f1e2', shade: '#cfc2a8', dot: '#2f5d7c', accent: '#f2a03f',
    },
    draw(g, c) {
      // 后面那只小气泡（橘色）
      g.rrect(16, 15, 13, 9, 3, c.accent)
      g.rect(25, 23, 2, 3, c.accent)
      for (const x of [19, 22, 25]) g.px(x, 19, c.bg)
      // 前面那只大气泡（米白）
      g.rrect(3, 6, 18, 13, 4, c.bubble)
      g.rect(7, 18, 3, 4, c.bubble)
      g.rect(6, 17, 18, 1, c.shade)
      for (const x of [7, 11, 15]) g.rect(x, 11, 2, 2, c.dot)
    },
  },
  {
    id: 'group-02-fm',
    name: '像素电台',
    english: 'Pixel FM',
    note: '双喇叭录音机',
    colors: {
      bg: '#e8d6b8', bgDark: '#cbb58f', ink: '#241c18', white: '#fffdf4',
      body: '#c9483f', bodyShade: '#a8362f', grill: '#3a3230', accent: '#f2d35a',
    },
    draw(g, c) {
      g.rrect(3, 10, 26, 16, 3, c.body)
      g.rect(3, 13, 26, 2, c.bodyShade)
      // 两个喇叭：同心圆，往两边靠，中间留出磁带仓
      for (const cx of [9, 23]) {
        g.disc(cx, 19, 4.5, c.grill)
        g.disc(cx, 19, 3.2, c.bodyShade)
        g.disc(cx, 19, 1.2, c.grill)
      }
      // 提手与天线
      g.rrect(10, 5, 12, 4, 2, c.grill)
      g.rect(11, 7, 10, 2, c.bg)
      g.vline(27, 2, 10, c.grill)
      g.px(26, 2, c.accent)
      // 磁带仓与按钮
      g.rect(14, 16, 4, 4, c.grill)
      g.rect(15, 17, 2, 1, c.bodyShade)
      g.rect(15, 22, 2, 1, c.accent)
      g.rect(15, 24, 2, 1, c.accent)
    },
  },
  {
    id: 'group-03-guild',
    name: '银河公会',
    english: 'Guild',
    note: '盾形徽章 + 星',
    colors: {
      bg: '#2b2440', bgDark: '#201a31', ink: '#141020', white: '#fff6cf',
      shield: '#f2d35a', shieldShade: '#bf9a30', star: '#fff6cf', ring: '#8a6fc0',
    },
    draw(g, c) {
      // 轨道环：两段弧压在盾后面
      g.ellipse(16, 14, 14, 6, c.ring)
      g.ellipse(16, 14, 11, 3.6, c.bg)
      // 盾：上沿平、两侧内收、下面收成尖
      g.rect(7, 6, 18, 8, c.shield)
      for (let i = 0; i < 9; i++) g.hline(7 + i, 24 - i, 14 + i, c.shield)
      g.hline(9, 22, 6, c.white)
      g.vline(16, 7, 15, c.shieldShade)
      // 星：四角长一点、对角补点，32 网格里最像星星的画法
      const sx = 16
      const sy = 12
      g.rect(sx - 5, sy, 11, 1, c.star)
      g.rect(sx, sy - 5, 1, 11, c.star)
      g.rect(sx - 2, sy - 2, 5, 5, c.star)
      g.px(sx - 4, sy - 4, c.star)
      g.px(sx + 4, sy - 4, c.star)
      g.px(sx - 4, sy + 4, c.star)
      g.px(sx + 4, sy + 4, c.star)
      g.px(sx - 3, sy - 3, c.shield)
      g.px(sx + 3, sy - 3, c.shield)
      g.px(sx - 3, sy + 3, c.shield)
      g.px(sx + 3, sy + 3, c.shield)
    },
  },
  {
    id: 'group-04-cafe',
    name: '网吧包间',
    english: 'Cyber Café',
    note: 'CRT 显示器 + 像素心',
    colors: {
      bg: '#1f3d3a', bgDark: '#17302d', ink: '#0f1a18', white: '#f2f7f2',
      shell: '#d8cfb8', shellShade: '#b3a891', screen: '#5ff2d0', heart: '#e0503f',
    },
    draw(g, c) {
      g.rrect(3, 4, 26, 20, 3, c.shell)
      g.rect(6, 7, 20, 14, c.screen)
      g.px(8, 9, c.white)
      g.px(9, 9, c.white)
      g.px(8, 10, c.white)
      // 像素心
      const hx = 16
      const hy = 14
      g.rect(hx - 4, hy - 1, 3, 2, c.heart)
      g.rect(hx + 2, hy - 1, 3, 2, c.heart)
      g.rect(hx - 5, hy + 1, 11, 2, c.heart)
      g.rect(hx - 4, hy + 3, 9, 1, c.heart)
      g.rect(hx - 3, hy + 4, 7, 1, c.heart)
      g.rect(hx - 2, hy + 5, 5, 1, c.heart)
      g.rect(hx - 1, hy + 6, 3, 1, c.heart)
      // 底座与键盘
      g.rect(13, 24, 6, 3, c.shellShade)
      g.rrect(5, 27, 22, 4, 1, c.shellShade)
      for (const x of [8, 11, 14, 17, 20, 23]) g.px(x, 29, c.screen)
    },
  },
]

// ---------------------------------------------------------------- 渲染

// 统一收尾：描边 → 灌背景 → 背景加内框和地面色带。
function finish(grid, c) {
  grid.outline(c.ink)
  grid.flood(c.bg)
  // 被主体围住的缝隙灌不进去（比如天线和头之间），统一补成底色，避免透明洞。
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (grid.get(x, y) === 0) grid.px(x, y, c.bg)
  // 内框：留 1px 空边再画，像老式头像的细边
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

// 预览图：把 160px 的最终显示尺寸拼成一张联络表，方便一眼看完。
function sheet(items, columns) {
  const cell = 160
  const gap = 16
  const rows = Math.ceil(items.length / columns)
  const width = columns * cell + (columns + 1) * gap
  const height = rows * cell + (rows + 1) * gap
  const canvas = new Uint8Array(width * height * 3).fill(0x1d)
  items.forEach((item, at) => {
    const { indices, palette } = raster(item.grid)
    const ox = gap + (at % columns) * (cell + gap)
    const oy = gap + Math.floor(at / columns) * (cell + gap)
    for (let y = 0; y < cell; y++) {
      for (let x = 0; x < cell; x++) {
        // 320 → 160 取最近的像素，正好就是 App 里的缩放结果
        const color = palette[indices[(y * 2) * OUT + x * 2]]
        const to = ((oy + y) * width + ox + x) * 3
        canvas[to] = parseInt(color.slice(1, 3), 16)
        canvas[to + 1] = parseInt(color.slice(3, 5), 16)
        canvas[to + 2] = parseInt(color.slice(5, 7), 16)
      }
    }
  })
  return { width, height, canvas }
}

// 真彩 PNG（色彩类型 2），只用于预览联络表。
function encodeRgb(width, height, rgb) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 2
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) {
    rows[y * (width * 3 + 1)] = 0
    Buffer.from(rgb.buffer, rgb.byteOffset + y * width * 3, width * 3).copy(rows, y * (width * 3 + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ---------------------------------------------------------------- 离线预览页
// 静态 HTML，只用相对路径引用包内 PNG：双击就能看，不给外链，也不联网。
function gallery(manifest) {
  const cell = item => `      <figure class="cell">
        <img src="../${item.file}" width="160" height="160" alt="${item.name} ${item.english}">
        <figcaption><b>${item.name}</b> <span>${item.english}</span>
          <em>${item.note}</em>
          <code>${item.file.split('/').pop()}</code></figcaption>
      </figure>`
  const row = kind => manifest.items.filter(item => item.kind === kind).map(cell).join('\n')
  return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<title>DS Bot 原创像素头像包 · 预览</title>
<style>
  :root { color-scheme: dark }
  body { margin: 0; padding: 32px; background: #12151c; color: #e8ecf4;
         font: 14px/1.6 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif }
  h1 { font-size: 20px; margin: 0 0 4px }
  h2 { font-size: 15px; margin: 32px 0 12px; color: #9fb4d0; font-weight: 600 }
  p.lead { margin: 0 0 8px; color: #8fa2bd }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px }
  .cell { margin: 0; background: #1b2029; border: 1px solid #2b3341; border-radius: 14px; padding: 10px }
  .cell img { display: block; width: 100%; height: auto; image-rendering: pixelated; border-radius: 10px }
  .cell figcaption { display: flex; flex-direction: column; gap: 2px; padding-top: 8px }
  .cell span { color: #7d8ea6; font-size: 12px }
  .cell em { color: #98a8bf; font-size: 12px; font-style: normal }
  .cell code { color: #6f7f96; font-size: 11px }
  footer { margin-top: 36px; color: #6f7f96; font-size: 12px }
  a { color: #7fb2ff }
</style>
<h1>DS Bot 原创像素头像包</h1>
<p class="lead">${manifest.items.length} 张 ${manifest.pixels}×${manifest.pixels} 索引色 PNG，全部原创，可离线使用。直接上传即可，不需要联网。</p>

<h2>Bot 头像 · ${manifest.items.filter(i => i.kind === 'bot').length} 款</h2>
<div class="grid">
${row('bot')}
</div>

<h2>群聊头像 · ${manifest.items.filter(i => i.kind === 'group').length} 款</h2>
<div class="grid">
${row('group')}
</div>

<footer>素材以 CC0-1.0 释出，与仓库代码的 MIT 并存。由 <code>generate.mjs</code> 生成，<code>verify.mjs</code> 校验；
不含任何第三方原图、标识或外链。完整说明见 <a href="../README.md">README.md</a>。</footer>
</html>
`
}
function main() {
  mkdirSync(join(ROOT, 'bot'), { recursive: true })
  mkdirSync(join(ROOT, 'group'), { recursive: true })
  mkdirSync(join(ROOT, 'preview'), { recursive: true })

  const manifest = {
    pack: 'dsbot-y2k-avatars',
    version: 1,
    license: 'CC0-1.0',
    generator: 'generate.mjs',
    grid: GRID,
    scale: SCALE,
    pixels: OUT,
    items: [],
  }

  const painted = []
  for (const spec of [...BOTS, ...GROUPS]) {
    const grid = paint(spec)
    const { palette, indices } = raster(grid)
    const file = spec.id.startsWith('bot-')
      ? join(ROOT, 'bot', `${spec.id}.png`)
      : join(ROOT, 'group', `${spec.id}.png`)
    const bytes = encodePng(OUT, OUT, indices, palette)
    writeFileSync(file, bytes)
    manifest.items.push({
      id: spec.id,
      kind: spec.id.startsWith('bot-') ? 'bot' : 'group',
      name: spec.name,
      english: spec.english,
      note: spec.note,
      file: file.slice(ROOT.length + 1),
      pixels: `${OUT}x${OUT}`,
      colors: palette.length,
      bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
    })
    painted.push({ spec, grid })
  }

  const bots = sheet(painted.filter(entry => entry.spec.id.startsWith('bot-')), 4)
  writeFileSync(join(ROOT, 'preview', 'bot-sheet.png'), encodeRgb(bots.width, bots.height, bots.canvas))
  const groups = sheet(painted.filter(entry => entry.spec.id.startsWith('group-')), 4)
  writeFileSync(join(ROOT, 'preview', 'group-sheet.png'), encodeRgb(groups.width, groups.height, groups.canvas))

  writeFileSync(join(ROOT, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  writeFileSync(join(ROOT, 'preview', 'index.html'), gallery(manifest))

  const total = manifest.items.reduce((sum, item) => sum + item.bytes, 0)
  console.log(`wrote ${manifest.items.length} avatars (${BOTS.length} bot, ${GROUPS.length} group), ${(total / 1024).toFixed(1)} KB total`)
  for (const item of manifest.items) console.log(`  ${item.file}  ${String(item.bytes).padStart(5)} B  ${item.colors} colors`)
}

main()