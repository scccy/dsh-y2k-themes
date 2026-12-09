// Small raster helpers for the local drop-in generator: area-average downscaling and a
// couple of statistics. Zero dependencies, RGB buffers only ({ width, height, data }).

/** Weights for one axis: each output pixel covers a fractional span of the source. */
function axisWeights(source, target) {
  const ratio = source / target
  const weightRows = []
  for (let out = 0; out < target; out += 1) {
    const from = out * ratio
    const to = from + ratio
    const first = Math.floor(from)
    const last = Math.min(Math.ceil(to), source) - 1
    const spans = []
    let total = 0
    for (let index = first; index <= last; index += 1) {
      const left = Math.max(from, index)
      const right = Math.min(to, index + 1)
      const weight = right - left
      if (weight <= 0) continue
      spans.push([index, weight])
      total += weight
    }
    weightRows.push(spans.map(([index, weight]) => [index, weight / total]))
  }
  return weightRows
}

/**
 * Area-average resample of an RGB image to `size` x `size`.
 * Each output sample is the exact mean of the source rectangle it covers, so shrinking a
 * 600x600 photo to 160x160 keeps its palette instead of picking single pixels.
 */
export function resampleRgb(image, size) {
  const { width, height, data } = image
  const horizontal = axisWeights(width, size)
  const vertical = axisWeights(height, size)
  const middle = new Float64Array(size * height * 3)
  for (let row = 0; row < height; row += 1) {
    for (let outX = 0; outX < size; outX += 1) {
      let r = 0
      let g = 0
      let b = 0
      for (const [index, weight] of horizontal[outX]) {
        const at = (row * width + index) * 3
        r += data[at] * weight
        g += data[at + 1] * weight
        b += data[at + 2] * weight
      }
      const to = (row * size + outX) * 3
      middle[to] = r
      middle[to + 1] = g
      middle[to + 2] = b
    }
  }
  const out = new Uint8Array(size * size * 3)
  for (let outY = 0; outY < size; outY += 1) {
    for (let outX = 0; outX < size; outX += 1) {
      let r = 0
      let g = 0
      let b = 0
      for (const [index, weight] of vertical[outY]) {
        const at = (index * size + outX) * 3
        r += middle[at] * weight
        g += middle[at + 1] * weight
        b += middle[at + 2] * weight
      }
      const to = (outY * size + outX) * 3
      out[to] = Math.round(r)
      out[to + 1] = Math.round(g)
      out[to + 2] = Math.round(b)
    }
  }
  return { width: size, height: size, data: out }
}

/** Mean colour of a buffer, as [r, g, b] integers. */
export function meanColor(image) {
  const { data } = image
  let r = 0
  let g = 0
  let b = 0
  const pixels = data.length / 3
  for (let at = 0; at < data.length; at += 3) {
    r += data[at]
    g += data[at + 1]
    b += data[at + 2]
  }
  return [Math.round(r / pixels), Math.round(g / pixels), Math.round(b / pixels)]
}

/** Share of pixels whose hue leans warm (red over blue) — a cheap sanity check for picks. */
export function warmShare(image) {
  const { data } = image
  let warm = 0
  const pixels = data.length / 3
  for (let at = 0; at < data.length; at += 3) if (data[at] > data[at + 2] + 12) warm += 1
  return warm / pixels
}