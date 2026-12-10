import { lstatSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// Keep the full data URL within DS Bot 0.4.9's 160,000 character bound.
const urlLimit = 160_000
const byteLimit = 119_982
const pngHeader = Buffer.from('89504e470d0a1a0a', 'hex')
const bundledName = /^pool\/[0-9]{3}\.png$/
const privateName = /^local\/[0-9]{3}\.jpg$/

function regularFile(url, limit) {
  const stat = lstatSync(url)
  if (!stat.isFile() || stat.size < 1 || stat.size > limit) throw new Error('Invalid file in random avatar package.')
  return readFileSync(url)
}

function readIndex(base, index, pattern, optional) {
  let contents
  try {
    contents = regularFile(new URL(index, base), 16 * 1024)
  } catch (error) {
    if (optional && error?.code === 'ENOENT') return []
    throw error
  }
  const { version, images } = JSON.parse(contents)
  if (version !== 1 || !Array.isArray(images) || images.length === 0 || images.length > 300 || new Set(images).size !== images.length || images.some(file => typeof file !== 'string' || !pattern.test(file))) {
    throw new Error('Invalid random avatar list.')
  }
  const hashes = new Set()
  return images.map(file => {
    const bytes = regularFile(new URL(file, base), byteLimit)
    const png = file.endsWith('.png')
    const valid = png
      ? bytes.length >= 45 && bytes.subarray(0, 8).equals(pngHeader) && bytes.toString('ascii', 12, 16) === 'IHDR' && bytes.toString('ascii', bytes.length - 8, bytes.length - 4) === 'IEND'
      : bytes.length >= 6 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9
    if (!valid) throw new Error('Invalid or unrecognized random avatar image.')
    const hash = createHash('sha256').update(bytes).digest('hex')
    if (hashes.has(hash)) throw new Error('Duplicate picture in the random avatar package.')
    hashes.add(hash)
    const url = `data:image/${png ? 'png' : 'jpeg'};base64,${bytes.toString('base64')}`
    if (url.length > urlLimit) throw new Error('Random avatar exceeds the DS Bot image limit.')
    return url
  })
}

export function readPools(base = new URL('./assets/', import.meta.url)) {
  const rooms = readIndex(base, 'index.json', bundledName, false)
  const local = readIndex(base, 'local-index.json', privateName, true)
  return { rooms, bots: [...rooms, ...local] }
}
