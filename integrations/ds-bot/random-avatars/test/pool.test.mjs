import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readPools } from '../pool.js'
import { cleanAvatarImage } from '../../../../DS-Bot/ds-bot/src/host/avatar.js'

const image = readFileSync(new URL('../../avatars/zangai/chief.png', import.meta.url))

function fixture(t) {
  const path = mkdtempSync(join(tmpdir(), 'ds-bot-random-pool-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  const dir = pathToFileURL(`${path}/`)
  const index = (name = 'index.json', images = ['pool/001.png']) => writeFileSync(new URL(name, dir), JSON.stringify({ version: 1, images }))
  mkdirSync(new URL('pool/', dir))
  writeFileSync(new URL('pool/001.png', dir), image)
  index()
  return { dir, index }
}

test('bundled PNG is accepted by native DS Bot and can serve both pools', t => {
  const { dir } = fixture(t)
  const { rooms, bots } = readPools(dir)
  assert.equal(rooms.length, 1)
  assert.equal(bots.length, 1)
  assert.equal(rooms[0], bots[0])
  assert.equal(rooms[0], cleanAvatarImage(rooms[0]))
})

test('private entries cannot escape the package or mix into the room pool', t => {
  const { dir, index } = fixture(t)
  index('local-index.json', ['../001.jpg'])
  assert.throws(() => readPools(dir), /Invalid random avatar list/)
  index('local-index.json', ['pool/001.png'])
  assert.throws(() => readPools(dir), /Invalid random avatar list/)
})

test('malformed, duplicate and symlinked bundles fail before enabling', t => {
  const { dir, index } = fixture(t)
  writeFileSync(new URL('pool/002.png', dir), image)
  index('index.json', ['pool/001.png', 'pool/002.png'])
  assert.throws(() => readPools(dir), /Duplicate picture/)
  writeFileSync(new URL('pool/002.png', dir), Buffer.from('not an image'))
  assert.throws(() => readPools(dir), /Invalid or unrecognized random avatar image/)
  symlinkSync(new URL('pool/001.png', dir), new URL('pool/003.png', dir))
  index('index.json', ['pool/003.png'])
  assert.throws(() => readPools(dir), /Invalid file/)
})
