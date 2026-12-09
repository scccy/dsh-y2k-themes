// Baseline JPEG decode + encode, zero dependencies.
//
// The classic QQ avatar sources are 600x600 baseline JPEGs (SOF0, 4:2:0); a theme may only
// inline images up to the 64 KiB CSS cap, so the local drop-in generator has to shrink them.
// Node ships no image codec, and this folder's rule is a script that runs on a bare `node`
// (no npm install, no system binary), so the codec lives here:
//
//   decodeJpeg(bytes)                 -> { width, height, data }  (RGB, 8 bit per channel)
//   encodeJpeg({ width, height, data }, { quality }) -> Uint8Array (baseline, 4:2:0)
//
// Both sides are deliberately plain: sequential DCT, Huffman, 8-bit samples, no arithmetic
// coding, no progressive scans, no restart markers in what we write. The decoder still skips
// restart markers so a source that has them reads cleanly. Quantization tables are taken from
// the source file and scaled, and the Huffman tables are built from the data being written,
// so no table is transcribed by hand; `assertKraft` checks the emitted table is decodable.

const ZIGZAG = new Int32Array([
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5,
  12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51,
  58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63,
])

// Same sniffing rules DS Bot's host/avatar.js uses, so "is this really a JPEG" is answered
// exactly the way the app answers it.
export function mimeOf(bytes) {
  const ascii = (from, to) => Buffer.from(bytes.subarray(from, to)).toString('latin1')
  if (bytes.length >= 8 && ascii(0, 8) === '\x89PNG\r\n\x1a\n') return 'image/png'
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 6 && /^GIF8[79]a$/.test(ascii(0, 6))) return 'image/gif'
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  return undefined
}

export class JpegError extends Error {}

const fail = message => {
  throw new JpegError(message)
}

// Orthonormal 8x8 DCT basis: A[u][x] = C(u) * cos((2x+1)u*pi/16) / 2, C(0) = 1/sqrt(2).
// Forward: F = A f A^T. Inverse: f = A^T F A. Both directions reuse this one table.
const BASIS = (() => {
  const out = []
  for (let u = 0; u < 8; u += 1) {
    const row = new Float64Array(8)
    const c = u === 0 ? Math.SQRT1_2 : 1
    for (let x = 0; x < 8; x += 1) row[x] = (c * Math.cos(((2 * x + 1) * u * Math.PI) / 16)) / 2
    out.push(row)
  }
  return out
})()

// ---- bit reader ------------------------------------------------------------------------

class BitReader {
  constructor(bytes, start) {
    this.bytes = bytes
    this.pos = start
    this.bits = 0
    this.count = 0
    this.hitMarker = false
  }

  refill() {
    while (this.count <= 24) {
      const byte = this.pos < this.bytes.length ? this.bytes[this.pos] : 0
      this.pos += 1
      if (byte === 0xff) {
        const next = this.pos < this.bytes.length ? this.bytes[this.pos] : 0
        if (next === 0x00) {
          this.pos += 1 // byte stuffing
        } else if (next >= 0xd0 && next <= 0xd7) {
          this.pos += 1 // restart marker: the scan loop resets on its own
        } else {
          this.hitMarker = true // another segment starts; zeros from here on
        }
      }
      this.bits = (this.bits << 8) | byte
      this.count += 8
    }
  }

  bit() {
    if (this.count === 0) this.refill()
    this.count -= 1
    return (this.bits >>> this.count) & 1
  }

  receive(length) {
    let value = 0
    for (let i = 0; i < length; i += 1) value = (value << 1) | this.bit()
    return value
  }

  // JPEG F.2.2.1: a magnitude of `length` bits is a signed value in two's complement.
  extend(length) {
    if (length === 0) return 0
    const value = this.receive(length)
    return value < 1 << (length - 1) ? value - (1 << length) + 1 : value
  }
}

// ---- Huffman tables --------------------------------------------------------------------

function canonicalCodes(counts, values) {
  const code = new Int32Array(256)
  let next = 0
  let k = 0
  for (let length = 1; length <= 16; length += 1) {
    for (let i = 0; i < counts[length - 1]; i += 1) {
      if (k >= values.length) fail('Huffman table has fewer values than its counts promise')
      code[values[k]] = next
      next += 1
      k += 1
    }
    next <<= 1
  }
  if (k !== values.length) fail('Huffman table has more values than its counts promise')
  return code
}

function decodeTable(counts, values) {
  const mincode = new Int32Array(17).fill(-1)
  const maxcode = new Int32Array(17).fill(-1)
  const valptr = new Int32Array(17)
  let code = 0
  let k = 0
  for (let length = 1; length <= 16; length += 1) {
    const count = counts[length - 1]
    if (count === 0) {
      maxcode[length] = -1
    } else {
      valptr[length] = k
      mincode[length] = code
      code += count
      k += count
      maxcode[length] = code - 1
    }
    code <<= 1 // the code space doubles with every extra bit, whether or not it is used
  }
  return { mincode, maxcode, valptr, values }
}

function decodeSymbol(reader, table) {
  let code = 0
  for (let length = 1; length <= 16; length += 1) {
    code = (code << 1) | reader.bit()
    if (table.maxcode[length] >= code && code >= table.mincode[length]) {
      return table.values[table.valptr[length] + code - table.mincode[length]]
    }
  }
  fail('Huffman code did not terminate within 16 bits')
}

// ---- IDCT / FDCT -----------------------------------------------------------------------

function idctBlock(coef) {
  // coef is the dequantized block in natural order; returns 8x8 samples, level shifted.
  const tmp = new Float64Array(64)
  const out = new Uint8Array(64)
  // coef[8 * v + u] holds vertical frequency v and horizontal frequency u, the same order the
  // zigzag table names. First pass runs the horizontal basis, second the vertical one.
  for (let x = 0; x < 8; x += 1) {
    for (let v = 0; v < 8; v += 1) {
      let sum = 0
      for (let u = 0; u < 8; u += 1) sum += BASIS[u][x] * coef[v * 8 + u]
      tmp[x * 8 + v] = sum
    }
  }
  for (let x = 0; x < 8; x += 1) {
    for (let y = 0; y < 8; y += 1) {
      let sum = 0
      for (let v = 0; v < 8; v += 1) sum += tmp[x * 8 + v] * BASIS[v][y]
      const value = Math.round((sum + 128) * 1)
      out[x * 8 + y] = value < 0 ? 0 : value > 255 ? 255 : value
    }
  }
  return out
}

function fdctBlock(samples) {
  // samples: 8x8 (natural order), already level shifted by -128.
  const tmp = new Float64Array(64)
  const out = new Float64Array(64)
  for (let v = 0; v < 8; v += 1) {
    for (let x = 0; x < 8; x += 1) {
      let sum = 0
      for (let y = 0; y < 8; y += 1) sum += BASIS[v][y] * samples[x * 8 + y]
      tmp[x * 8 + v] = sum
    }
  }
  for (let v = 0; v < 8; v += 1) {
    for (let u = 0; u < 8; u += 1) {
      let sum = 0
      for (let x = 0; x < 8; x += 1) sum += BASIS[u][x] * tmp[x * 8 + v]
      out[v * 8 + u] = sum
    }
  }
  return out
}

// ---- decoder ---------------------------------------------------------------------------

export function decodeJpeg(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8) fail('not a JPEG (no SOI)')

  const quant = new Map()
  const huffDc = new Map()
  const huffAc = new Map()
  let frame = null
  let restartInterval = 0
  let scan = null
  let pos = 2

  const u16 = at => (data[at] << 8) | data[at + 1]

  while (pos < data.length) {
    if (data[pos] !== 0xff) {
      pos += 1
      continue
    }
    const marker = data[pos + 1]
    if (marker === 0xff) {
      pos += 1
      continue
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pos += 2
      continue
    }
    if (marker === 0xd9) break
    const length = u16(pos + 2)
    const end = pos + 2 + length
    if (length < 2 || end > data.length) fail(`truncated JPEG segment 0x${marker.toString(16)}`)
    let at = pos + 4

    if (marker === 0xdb) {
      while (at < end) {
        const info = data[at]
        const precision = info >> 4
        const id = info & 15
        at += 1
        if (precision > 1) fail('16-bit quantization tables are not supported')
        const table = new Int32Array(64)
        for (let i = 0; i < 64; i += 1) {
          table[ZIGZAG[i]] = precision === 0 ? data[at + i] : u16(at + i * 2)
          if (precision === 1) at += 1
        }
        at += 64
        quant.set(id, table)
      }
    } else if (marker === 0xc4) {
      while (at < end) {
        const info = data[at]
        const cls = info >> 4
        const id = info & 15
        at += 1
        const counts = []
        for (let i = 0; i < 16; i += 1) counts.push(data[at + i])
        at += 16
        const total = counts.reduce((sum, n) => sum + n, 0)
        const values = data.slice(at, at + total)
        at += total
        const table = decodeTable(counts, Array.from(values))
        if (cls === 0) huffDc.set(id, table)
        else if (cls === 1) huffAc.set(id, table)
        else fail(`unknown Huffman table class ${cls}`)
      }
    } else if (marker === 0xc0 || marker === 0xc1) {
      const precision = data[at]
      if (precision !== 8) fail(`only 8-bit samples are supported, found ${precision}`)
      const height = u16(at + 1)
      const width = u16(at + 3)
      const count = data[at + 5]
      const components = []
      for (let i = 0; i < count; i += 1) {
        const base = at + 6 + i * 3
        components.push({ id: data[base], h: data[base + 1] >> 4, v: data[base + 1] & 15, tq: data[base + 2] })
      }
      frame = { width, height, components }
    } else if (marker === 0xc2) {
      fail('progressive JPEG is not supported')
    } else if (marker === 0xdd) {
      restartInterval = u16(at)
    } else if (marker === 0xda) {
      const count = data[at]
      const order = []
      for (let i = 0; i < count; i += 1) {
        const base = at + 1 + i * 2
        order.push({ id: data[base], td: data[base + 1] >> 4, ta: data[base + 1] & 15 })
      }
      scan = { order, start: end }
      break
    }
    pos = end
  }

  if (frame === null) fail('JPEG has no frame header')
  if (scan === null) fail('JPEG has no scan')

  const { width, height, components } = frame
  const hmax = Math.max(...components.map(c => c.h))
  const vmax = Math.max(...components.map(c => c.v))
  const mcusX = Math.ceil(width / (8 * hmax))
  const mcusY = Math.ceil(height / (8 * vmax))

  const planes = new Map()
  for (const component of components) {
    const quantity = quant.get(component.tq)
    if (quantity === undefined) fail(`component ${component.id} uses a missing quantization table`)
    planes.set(component.id, {
      component,
      quant: quantity,
      width: mcusX * component.h * 8,
      height: mcusY * component.v * 8,
      data: new Uint8Array(mcusX * component.h * 8 * mcusY * component.v * 8),
    })
  }

  const reader = new BitReader(data, scan.start)
  const byId = new Map(components.map(c => [c.id, c]))
  const dcState = new Map(components.map(c => [c.id, 0]))
  const coef = new Float64Array(64)
  let mcu = 0

  const writeBlock = (plane, bx, by, component, td, ta) => {
    const dcTable = huffDc.get(td)
    const acTable = huffAc.get(ta)
    if (dcTable === undefined || acTable === undefined) fail('scan uses a missing Huffman table')
    coef.fill(0)
    const category = decodeSymbol(reader, dcTable)
    const diff = reader.extend(category)
    const dc = (dcState.get(component.id) ?? 0) + diff
    dcState.set(component.id, dc)
    coef[0] = dc * plane.quant[0]
    let k = 1
    while (k < 64) {
      const symbol = decodeSymbol(reader, acTable)
      const size = symbol & 15
      const run = symbol >> 4
      if (size === 0) {
        if (run !== 15) break
        k += 16
        continue
      }
      k += run
      if (k > 63) fail('AC coefficient index ran past the block')
      coef[ZIGZAG[k]] = reader.extend(size) * plane.quant[ZIGZAG[k]]
      k += 1
    }
    const samples = idctBlock(coef)
    const stride = plane.width
    for (let y = 0; y < 8; y += 1) {
      const row = (by + y) * stride + bx
      for (let x = 0; x < 8; x += 1) plane.data[row + x] = samples[x * 8 + y]
    }
  }

  const restart = () => {
    if (restartInterval === 0) return
    // Byte-align and consume the RSTn marker so the next MCU starts on a clean boundary.
    reader.count = 0
    reader.bits = 0
    while (reader.pos < data.length - 1) {
      if (data[reader.pos] === 0xff && data[reader.pos + 1] >= 0xd0 && data[reader.pos + 1] <= 0xd7) {
        reader.pos += 2
        break
      }
      reader.pos += 1
    }
  }

  for (let my = 0; my < mcusY; my += 1) {
    for (let mx = 0; mx < mcusX; mx += 1) {
      if (restartInterval > 0 && mcu > 0 && mcu % restartInterval === 0) {
        restart()
        for (const id of dcState.keys()) dcState.set(id, 0)
      }
      for (const entry of scan.order) {
        const component = byId.get(entry.id)
        if (component === undefined) fail(`scan names component ${entry.id}, the frame does not`)
        const plane = planes.get(entry.id)
        for (let vy = 0; vy < component.v; vy += 1) {
          for (let hx = 0; hx < component.h; hx += 1) {
            writeBlock(plane, (mx * component.h + hx) * 8, (my * component.v + vy) * 8, component, entry.td, entry.ta)
          }
        }
      }
      mcu += 1
    }
  }

  // Upsample chroma with bilinear weights and convert YCbCr to RGB.
  const [yId, cbId, crId] = components.map(c => c.id)
  const y = planes.get(yId)
  const cb = planes.get(cbId)
  const cr = planes.get(crId)
  if (y === undefined || cb === undefined || cr === undefined) fail('JPEG is not 3-component YCbCr')
  const rgb = new Uint8Array(width * height * 3)
  // Pixel centres line up: a chroma sample sits at the middle of its 2x2 luma quad.
  const sample = (plane, component, x, y0) => {
    const sx = Math.max(0, Math.min(plane.width - 1, (x + 0.5) * (component.h / hmax) - 0.5))
    const sy = Math.max(0, Math.min(plane.height - 1, (y0 + 0.5) * (component.v / vmax) - 0.5))
    const x0 = Math.min(Math.floor(sx), plane.width - 1)
    const y0i = Math.min(Math.floor(sy), plane.height - 1)
    const x1 = Math.min(x0 + 1, plane.width - 1)
    const y1 = Math.min(y0i + 1, plane.height - 1)
    const fx = sx - x0
    const fy = sy - y0i
    const top = plane.data[y0i * plane.width + x0] * (1 - fx) + plane.data[y0i * plane.width + x1] * fx
    const bottom = plane.data[y1 * plane.width + x0] * (1 - fx) + plane.data[y1 * plane.width + x1] * fx
    return top * (1 - fy) + bottom * fy
  }
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const luma = y.data[row * y.width + col]
      const blue = sample(cb, cb.component, col, row) - 128
      const red = sample(cr, cr.component, col, row) - 128
      const r = luma + 1.402 * red
      const g = luma - 0.344136 * blue - 0.714136 * red
      const b = luma + 1.772 * blue
      const at = (row * width + col) * 3
      rgb[at] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r)
      rgb[at + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g)
      rgb[at + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b)
    }
  }

  return { width, height, data: rgb, quantTables: quant }
}

// ---- encoder ---------------------------------------------------------------------------

// Annex K.2 style: merge the two least frequent symbols, count how deep each one ends up,
// then keep every code within 16 bits (libjpeg's rebalancing loop) and hand the resulting
// length distribution to the canonical table writer. Symbols keep their relative order
// (shortest first) when the lengths are re-paired, so the table stays complete.
function huffmanLengths(frequencies) {
  const n = frequencies.length
  const freq = new Float64Array(n + 1)
  for (let i = 0; i < n; i += 1) freq[i] = frequencies[i]
  freq[n] = 1 // reserved code, so no code is all ones
  const size = new Int32Array(n + 1)
  const others = new Int32Array(n + 1).fill(-1)

  for (;;) {
    let first = -1
    let second = -1
    let lowFirst = Infinity
    let lowSecond = Infinity
    for (let i = 0; i <= n; i += 1) {
      const value = freq[i]
      if (value === 0) continue
      if (value <= lowFirst) {
        lowSecond = lowFirst
        second = first
        lowFirst = value
        first = i
      } else if (value <= lowSecond) {
        lowSecond = value
        second = i
      }
    }
    if (second < 0) break
    freq[first] += freq[second]
    freq[second] = 0
    size[first] += 1
    let walk = first
    while (others[walk] >= 0) {
      walk = others[walk]
      size[walk] += 1
    }
    others[walk] = second
    size[second] += 1
    walk = second
    while (others[walk] >= 0) {
      walk = others[walk]
      size[walk] += 1
    }
  }

  const bits = new Int32Array(260)
  for (let i = 0; i <= n; i += 1) if (size[i] > 0) bits[size[i]] += 1

  // Move a leaf pair from `length` up one level to keep every code within 16 bits.
  for (let length = 259; length > 16; length -= 1) {
    while (bits[length] > 0) {
      let j = length - 2
      while (j > 0 && bits[j] === 0) j -= 1
      if (j === 0) fail('Huffman length limiting ran out of levels')
      bits[length] -= 2
      bits[length - 1] += 1
      bits[j + 1] += 2
      bits[j] -= 1
    }
  }
  // Drop the reserved all-ones code: take one code off the longest length in use.
  let longest = 16
  while (longest > 0 && bits[longest] === 0) longest -= 1
  if (longest === 0) fail('Huffman table has no codes')
  bits[longest] -= 1

  const counts = []
  let total = 0
  for (let i = 1; i <= 16; i += 1) {
    counts.push(bits[i])
    total += bits[i]
  }
  const sorted = []
  for (let symbol = 0; symbol < n; symbol += 1) if (size[symbol] > 0) sorted.push(symbol)
  sorted.sort((a, b) => size[a] - size[b] || a - b)
  if (sorted.length !== total) {
    fail(`Huffman table covers ${total} codes but ${sorted.length} symbols are in use`)
  }
  const lengths = new Int32Array(n)
  const values = []
  let index = 0
  for (let length = 1; length <= 16; length += 1) {
    for (let i = 0; i < bits[length]; i += 1) {
      const symbol = sorted[index]
      if (symbol === undefined) fail('Huffman length distribution is inconsistent')
      lengths[symbol] = length
      values.push(symbol)
      index += 1
    }
  }
  return { counts, values, lengths }
}

function assertKraft(counts, label) {
  let sum = 0
  for (let i = 0; i < 16; i += 1) sum += counts[i] / 2 ** (i + 1)
  if (sum > 1 + 1e-9) fail(`${label} Huffman table is over-subscribed (Kraft sum ${sum.toFixed(4)})`)
  return sum
}

class BitWriter {
  constructor() {
    this.out = []
    this.acc = 0
    this.count = 0
  }

  write(value, length) {
    for (let i = length - 1; i >= 0; i -= 1) {
      this.acc = (this.acc << 1) | ((value >> i) & 1)
      this.count += 1
      if (this.count === 8) {
        this.out.push(this.acc & 0xff)
        if ((this.acc & 0xff) === 0xff) this.out.push(0x00)
        this.acc = 0
        this.count = 0
      }
    }
  }

  flush() {
    if (this.count > 0) {
      this.acc = (this.acc << (8 - this.count)) | ((1 << (8 - this.count)) - 1)
      this.out.push(this.acc & 0xff)
      if ((this.acc & 0xff) === 0xff) this.out.push(0x00)
      this.acc = 0
      this.count = 0
    }
    return this.out
  }
}

function magnitude(value) {
  return value === 0 ? 0 : Math.floor(Math.log2(Math.abs(value))) + 1
}

function toBits(value) {
  // Two's complement of the JPEG magnitude encoding: positive as-is, negative offset down.
  return value >= 0 ? value : value + (1 << magnitude(value)) - 1
}

const STD_LUMA = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
]
const STD_CHROMA = [
  17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99,
  24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
]

function scaledTable(base, quality) {
  const q = Math.min(100, Math.max(1, Math.round(quality)))
  const scale = q < 50 ? Math.floor(5000 / q) : 200 - q * 2
  const table = new Int32Array(64)
  for (let i = 0; i < 64; i += 1) {
    const value = Math.floor((base[ZIGZAG[i]] * scale + 50) / 100)
    table[ZIGZAG[i]] = Math.max(1, Math.min(255, value))
  }
  return table
}

export function encodeJpeg({ width, height, data }, { quality = 75, lumaTable = null, chromaTable = null } = {}) {
  if (width % 16 !== 0 || height % 16 !== 0) fail(`4:2:0 needs a multiple of 16, got ${width}x${height}`)
  const quantLuma = lumaTable ?? scaledTable(STD_LUMA, quality)
  const quantChroma = chromaTable ?? scaledTable(STD_CHROMA, quality)

  const blocksX = width / 8
  const blocksY = height / 8
  const luminance = new Float64Array(blocksX * blocksY * 64)
  const blue = new Float64Array((blocksX / 2) * (blocksY / 2) * 64)
  const red = new Float64Array((blocksX / 2) * (blocksY / 2) * 64)

  const sampleBlock = (channel, bx, by) => {
    const out = new Float64Array(64)
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        const at = ((by * 8 + y) * width + bx * 8 + x) * 3
        const r = data[at]
        const g = data[at + 1]
        const b = data[at + 2]
        const value = channel === 0 ? 0.299 * r + 0.587 * g + 0.114 * b
          : channel === 1 ? -0.168736 * r - 0.331264 * g + 0.5 * b + 128
            : 0.5 * r - 0.418688 * g - 0.081312 * b + 128
        out[x * 8 + y] = value - 128
      }
    }
    return out
  }
  const quantize = (samples, table) => {
    const coef = fdctBlock(samples)
    const out = new Int32Array(64)
    for (let i = 0; i < 64; i += 1) out[i] = Math.round(coef[i] / table[i])
    return out
  }

  for (let by = 0; by < blocksY; by += 1) {
    for (let bx = 0; bx < blocksX; bx += 1) {
      const coef = quantize(sampleBlock(0, bx, by), quantLuma)
      luminance.set(coef, (by * blocksX + bx) * 64)
    }
  }
  const chromaBlocksX = blocksX / 2
  const chromaBlocksY = blocksY / 2
  for (let by = 0; by < chromaBlocksY; by += 1) {
    for (let bx = 0; bx < chromaBlocksX; bx += 1) {
      // 2x2 box average of the two chroma planes, done straight from RGB.
      const avg = channel => {
        const out = new Float64Array(64)
        for (let y = 0; y < 8; y += 1) {
          for (let x = 0; x < 8; x += 1) {
            let sum = 0
            for (let sy = 0; sy < 2; sy += 1) {
              for (let sx = 0; sx < 2; sx += 1) {
                const at = (((by * 16 + y * 2 + sy) * width) + bx * 16 + x * 2 + sx) * 3
                const r = data[at]
                const g = data[at + 1]
                const b = data[at + 2]
                sum += channel === 1
                  ? -0.168736 * r - 0.331264 * g + 0.5 * b + 128
                  : 0.5 * r - 0.418688 * g - 0.081312 * b + 128
              }
            }
            out[x * 8 + y] = sum / 4 - 128
          }
        }
        return out
      }
      blue.set(quantize(avg(1), quantChroma), (by * chromaBlocksX + bx) * 64)
      red.set(quantize(avg(2), quantChroma), (by * chromaBlocksX + bx) * 64)
    }
  }

  // Block traversal has to match the scan order exactly: an MCU interleaves a 2x2 group of
  // luminance blocks, so the DC prediction walks blocks in MCU order, not in raster order.
  const orderLuma = []
  const orderChroma = []
  for (let my = 0; my < height / 16; my += 1) {
    for (let mx = 0; mx < width / 16; mx += 1) {
      for (let vy = 0; vy < 2; vy += 1) {
        for (let hx = 0; hx < 2; hx += 1) {
          orderLuma.push((((my * 2 + vy) * blocksX) + (mx * 2 + hx)) * 64)
        }
      }
      orderChroma.push((my * chromaBlocksX + mx) * 64)
    }
  }

  // ---- collect symbol statistics, build the four tables -------------------------------
  const dcFreq = [new Float64Array(256), new Float64Array(256)]
  const acFreq = [new Float64Array(256), new Float64Array(256)]
  const collect = (blocks, offsets, selector) => {
    let previous = 0
    for (const at of offsets) {
      const dc = blocks[at]
      dcFreq[selector][magnitude(dc - previous)] += 1
      previous = dc
      let run = 0
      for (let k = 1; k < 64; k += 1) {
        const value = blocks[at + ZIGZAG[k]]
        if (value === 0) {
          run += 1
          continue
        }
        while (run > 15) {
          acFreq[selector][0xf0] += 1
          run -= 16
        }
        acFreq[selector][(run << 4) | magnitude(value)] += 1
        run = 0
      }
      if (run > 0) acFreq[selector][0x00] += 1
    }
  }
  collect(luminance, orderLuma, 0)
  collect(blue, orderChroma, 1)
  collect(red, orderChroma, 1)

  const build = (freq, which) => {
    const { counts, values: order, lengths } = huffmanLengths(freq)
    assertKraft(counts, which)
    const codes = canonicalCodes(counts, order)
    return { counts, order, codes, lengths }
  }
  const dcTable = [0, 1].map(index => build(dcFreq[index], `DC${index}`))
  const acTable = [0, 1].map(index => build(acFreq[index], `AC${index}`))

  // ---- write the file ------------------------------------------------------------------
  const out = [0xff, 0xd8]
  const u16push = value => out.push((value >> 8) & 0xff, value & 0xff)
  const segment = (marker, payload) => {
    out.push(0xff, marker)
    u16push(payload.length + 2)
    for (const byte of payload) out.push(byte)
  }

  segment(0xe0, [0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00])
  const dqt = [0x00]
  for (let i = 0; i < 64; i += 1) dqt.push(quantLuma[ZIGZAG[i]] & 0xff)
  segment(0xdb, dqt)
  const dqtChroma = [0x01]
  for (let i = 0; i < 64; i += 1) dqtChroma.push(quantChroma[ZIGZAG[i]] & 0xff)
  segment(0xdb, dqtChroma)

  segment(0xc0, [
    0x08, (height >> 8) & 0xff, height & 0xff, (width >> 8) & 0xff, width & 0xff, 0x03,
    0x01, 0x22, 0x00,
    0x02, 0x11, 0x01,
    0x03, 0x11, 0x01,
  ])

  const dhtPayload = []
  const pushTable = (cls, id, table) => {
    dhtPayload.push((cls << 4) | id, ...table.counts, ...table.order)
  }
  pushTable(0, 0, dcTable[0])
  pushTable(1, 0, acTable[0])
  pushTable(0, 1, dcTable[1])
  pushTable(1, 1, acTable[1])
  segment(0xc4, dhtPayload)

  segment(0xda, [0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3f, 0x00])

  const writer = new BitWriter()
  const previous = [0, 0, 0]
  const encodeBlock = (blocks, at, selector, component) => {
    const dc = blocks[at]
    const diff = dc - previous[component]
    previous[component] = dc
    const category = magnitude(diff)
    const dcCode = dcTable[selector]
    writer.write(dcCode.codes[category], codeLength(dcCode, category))
    if (category > 0) writer.write(toBits(diff), category)
    let run = 0
    const acCode = acTable[selector]
    for (let k = 1; k < 64; k += 1) {
      const value = blocks[at + ZIGZAG[k]]
      if (value === 0) {
        run += 1
        continue
      }
      while (run > 15) {
        writer.write(acCode.codes[0xf0], codeLength(acCode, 0xf0))
        run -= 16
      }
      const size = magnitude(value)
      const symbol = (run << 4) | size
      writer.write(acCode.codes[symbol], codeLength(acCode, symbol))
      writer.write(toBits(value), size)
      run = 0
    }
    if (run > 0) writer.write(acCode.codes[0x00], codeLength(acCode, 0x00))
  }

  // A baseline scan interleaves every component inside each MCU: Y's four blocks, then Cb, then
  // Cr. Writing one plane after another instead would desynchronize any standard decoder.
  let mcuIndex = 0
  for (let my = 0; my < height / 16; my += 1) {
    for (let mx = 0; mx < width / 16; mx += 1) {
      for (let vy = 0; vy < 2; vy += 1) {
        for (let hx = 0; hx < 2; hx += 1) {
          encodeBlock(luminance, (((my * 2 + vy) * blocksX) + (mx * 2 + hx)) * 64, 0, 0)
        }
      }
      encodeBlock(blue, orderChroma[mcuIndex], 1, 1)
      encodeBlock(red, orderChroma[mcuIndex], 1, 2)
      mcuIndex += 1
    }
  }
  for (const byte of writer.flush()) out.push(byte)
  out.push(0xff, 0xd9)
  return Uint8Array.from(out)
}

// Length of the canonical code assigned to `symbol`: the position of the code inside the
// counts table plus one. Kept out of the per-block path as a small map.
function codeLength(table, symbol) {
  const length = table.lengths[symbol]
  if (length === 0) fail(`Huffman table has no code for symbol 0x${symbol.toString(16)}`)
  return length
}