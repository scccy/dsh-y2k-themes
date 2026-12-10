import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { install } from '../../../../DS-Bot/ds-bot/src/host/avatar-library.js'
import { seedAvatarLibrary } from '../library.js'
import { readPools } from '../pool.js'

const enabled = () => true
const hash = (image) => createHash('sha256').update(Buffer.from(image.split(',')[1], 'base64')).digest('hex')
const pools = readPools()
const receiptName = 'library-import-v1.json'

async function fixture(t) {
  const home = await mkdtemp(join(tmpdir(), 'ds-bot-avatar-import-test-'))
  t.after(() => rm(home, { recursive: true, force: true }))
  let owner = true
  let writable = true
  const warnings = []
  const rt = {
    home,
    hasLoaded: () => true,
    readOnly: () => writable ? undefined : 'read-only',
    teamWriteLease: () => ({ access: owner ? 'locked' : 'unlocked' }),
    assertTeamWriteLease: () => {
      if (!owner || !writable) throw Object.assign(new Error('lock lost'), { code: 'ELOCKLOST' })
    },
    warn: text => warnings.push(text),
  }
  install(rt)
  return {
    rt, dir: join(home, 'plugin-data', 'y2k-random-avatars'), warnings,
    loseLock: () => { owner = false },
    setReadOnly: () => { writable = false },
  }
}

function subset(rooms, extra = []) {
  return { rooms, bots: [...rooms, ...extra] }
}

async function library(rt) {
  const items = []
  let offset = 0
  while (true) {
    const page = await rt.avatarLibraryView({ offset })
    items.push(...page.items)
    if (page.next >= page.total) return items
    offset = page.next
  }
}

test('native import deduplicates, preserves existing names, and does not restore a deleted photo', async t => {
  const h = await fixture(t)
  const custom = 'the user’s library name'
  const existing = pools.rooms[0]
  await h.rt.avatarLibraryImport([{ image: existing, name: custom }])
  const old = (await library(h.rt))[0]
  await seedAvatarLibrary(h.rt, h.dir, pools, enabled)
  const first = await library(h.rt)
  assert.equal(first.length, 50)
  assert.deepEqual(first.find(item => item.id === old.id), old)
  const remove = hash(pools.rooms[1])
  assert.equal(await h.rt.avatarLibraryDelete(remove), true)
  await seedAvatarLibrary(h.rt, h.dir, pools, enabled)
  assert.equal((await library(h.rt)).length, 49)
  assert.equal((await library(h.rt)).some(item => item.id === remove), false)
  const receipt = JSON.parse(await readFile(join(h.dir, receiptName), 'utf8'))
  assert.equal(receipt.version, 1)
  assert.equal(receipt.attempted.length, 50)
  assert.ok(receipt.attempted.every(id => /^[a-f0-9]{64}$/.test(id)))
})

test('a different pack imports only new photos and includes both random pools in the library', async t => {
  const { rt, dir } = await fixture(t)
  const [first, group, bot] = pools.rooms
  await seedAvatarLibrary(rt, dir, subset([first]), enabled)
  await rt.avatarLibraryDelete(hash(first))
  await seedAvatarLibrary(rt, dir, subset([first, group], [bot]), enabled)
  const items = await library(rt)
  assert.equal(items.length, 2)
  assert.equal(items.find(item => item.id === hash(bot)).name, 'Classic QQ 001')
  assert.equal(items.find(item => item.id === hash(group)).name, 'Retro avatar 002')
})

test('disabled, read-only, and lockless hosts do not import or write plugin data', async t => {
  const h = await fixture(t)
  await seedAvatarLibrary(h.rt, h.dir, pools, () => false)
  h.loseLock()
  await seedAvatarLibrary(h.rt, h.dir, pools, enabled)
  h.setReadOnly()
  await seedAvatarLibrary(h.rt, h.dir, pools, enabled)
  assert.equal((await library(h.rt)).length, 0)
  await assert.rejects(readFile(join(h.dir, receiptName)), { code: 'ENOENT' })
})

test('stops starting batches after disable; a later enable processes only untouched batches', async t => {
  const { rt, dir } = await fixture(t)
  const importPhotos = rt.avatarLibraryImport
  let active = true
  rt.avatarLibraryImport = async (items) => {
    assert.equal(items.length, 20)
    const result = await importPhotos(items)
    active = false
    return result
  }
  await seedAvatarLibrary(rt, dir, pools, () => active)
  assert.equal((await library(rt)).length, 20)
  await rt.avatarLibraryDelete(hash(pools.rooms[0]))
  rt.avatarLibraryImport = importPhotos
  await seedAvatarLibrary(rt, dir, pools, enabled)
  assert.equal((await library(rt)).length, 49)
})

test('an interrupted attempted batch is never silently retried after restart', async t => {
  const { rt, dir } = await fixture(t)
  const importPhotos = rt.avatarLibraryImport
  rt.avatarLibraryImport = async () => { throw new Error('interrupted') }
  await assert.rejects(seedAvatarLibrary(rt, dir, pools, enabled), /interrupted/)
  rt.avatarLibraryImport = importPhotos
  await seedAvatarLibrary(rt, dir, pools, enabled)
  assert.equal((await library(rt)).length, 30)
})

test('native rejection does not trigger an unattended retry', async t => {
  const { rt, dir, warnings } = await fixture(t)
  let calls = 0
  rt.avatarLibraryImport = async items => {
    calls += 1
    return { failed: items, imported: [], duplicates: [] }
  }
  const two = subset(pools.rooms.slice(0, 2))
  await seedAvatarLibrary(rt, dir, two, enabled)
  await seedAvatarLibrary(rt, dir, two, enabled)
  assert.equal(calls, 1)
  assert.equal(warnings.length, 1)
})

test('does not overwrite an invalid receipt or repeatedly import in that state', async t => {
  const { rt, dir } = await fixture(t)
  await seedAvatarLibrary(rt, dir, subset(pools.rooms.slice(0, 1)), enabled)
  await writeFile(join(dir, receiptName), '{"version":2}')
  await assert.rejects(seedAvatarLibrary(rt, dir, pools, enabled), /Invalid avatar import receipt/)
  assert.equal(await readFile(join(dir, receiptName), 'utf8'), '{"version":2}')
  assert.equal((await library(rt)).length, 1)
})
