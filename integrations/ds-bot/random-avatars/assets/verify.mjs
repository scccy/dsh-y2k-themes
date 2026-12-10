#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { inflateSync } from 'node:zlib'

const root = fileURLToPath(new URL('.', import.meta.url))
const expected = Array.from({ length: 50 }, (_, i) => `pool/${String(i+1).padStart(3,'0')}.png`)
const index = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8'))
assert.deepEqual(index, { version: 1, images: expected })
assert.deepEqual(readdirSync(join(root,'pool')).sort(), expected.map(path => path.slice(5)))

const signature = Buffer.from('89504e470d0a1a0a','hex')
const crcTable = Uint32Array.from({length:256},(_,x)=>{
  for(let i=0;i<8;i++) x = x & 1 ? 0xedb88320 ^ (x >>> 1) : x >>> 1
  return x
})
const crc = bytes => ((bytes.reduce((sum,b)=>crcTable[(sum^b)&255]^(sum>>>8), 0xffffffff)) ^ 0xffffffff) >>> 0
const sha = data => createHash('sha256').update(data).digest('hex')
const dataHashes = new Set(), pixelHashes = new Set(), sizes = []
const repo = process.env.DS_BOT_REPO
const validator = repo ? await import(pathToFileURL(join(repo, 'ds-bot/src/host/avatar.js')).href) : null

for (const path of expected) {
  const local = join(root,path)
  assert(lstatSync(local).isFile(), `${path}: not a regular file`)
  const data = readFileSync(local)
  assert(data.length <= 119_982 && data.length > 100, `${path}: unexpected byte length`)
  assert(data.subarray(0,8).equals(signature), `${path}: PNG signature`)
  const chunks = new Map()
  let pos = 8
  while (pos < data.length) {
    assert(pos + 12 <= data.length, `${path}: malformed chunk`)
    const length = data.readUInt32BE(pos), end = pos + 8 + length
    const type = data.toString('ascii',pos+4,pos+8)
    assert(end + 4 <= data.length && !chunks.has(type), `${path}: duplicate or overrun chunk`)
    assert.equal(data.readUInt32BE(end), crc(data.subarray(pos+4,end)), `${path}: CRC ${type}`)
    chunks.set(type, data.subarray(pos+8,end))
    pos = end + 4
  }
  assert.deepEqual([...chunks.keys()], ['IHDR','PLTE','IDAT','IEND'],`${path}: metadata or malformed layout`)
  const ihdr = chunks.get('IHDR'), pal = chunks.get('PLTE')
  assert.equal(ihdr.length, 13)
  assert.equal(ihdr.readUInt32BE(0),192)
  assert.equal(ihdr.readUInt32BE(4),192)
  assert.deepEqual([...ihdr.subarray(8)], [8,3,0,0,0],`${path}: not an 8-bit indexed PNG`)
  assert(pal.length % 3 === 0 && pal.length >= 24 && pal.length <= 768)
  assert.equal(chunks.get('IEND').length,0)
  const decoded = inflateSync(chunks.get('IDAT'), { maxOutputLength: 192*193 })
  assert.equal(decoded.length,192*193)
  const pixels = Buffer.alloc(192*192*3)
  let cursor = 0
  for(let y=0;y<192;y++) {
    assert.equal(decoded[y*193],0)
    for(let x=0;x<192;x++) {
      const i = decoded[y*193+x+1] * 3
      assert(i+2 < pal.length, `${path}: invalid palette index`)
      pixels[cursor++] = pal[i]; pixels[cursor++] = pal[i+1]; pixels[cursor++] = pal[i+2]
    }
  }
  dataHashes.add(sha(data)); pixelHashes.add(sha(pixels)); sizes.push(data.length)
  if (validator) {
    const url = `data:image/png;base64,${data.toString('base64')}`
    assert(url.length <= 160_000)
    assert.equal(validator.cleanAvatarImage(url),url)
  }
}
assert.equal(dataHashes.size,50,'duplicate file bytes')
assert.equal(pixelHashes.size,50,'duplicate decoded picture')
console.log(`Verified 50 unique 192×192 PNGs, no metadata; ${Math.min(...sizes)}–${Math.max(...sizes)} bytes each, ${sizes.reduce((a,b)=>a+b,0)} bytes total.`)
if (validator) console.log('DS Bot cleanAvatarImage accepted all 50 original files as PNG data URLs.')
