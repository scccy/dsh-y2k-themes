import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startAvatarAssignment } from '../runtime.js'

const uploaded = { image: 'manual-picture' }
const pools = { bots: ['original', 'classic-qq'], rooms: ['original'] }

function fixture() {
  const state = { version: 1, bots: {}, rooms: {}, mainBotIds: [] }
  const saved = new Set()
  const adopted = new Set()
  const queued = []
  const warnings = []
  let loaded = true
  let enabled = true
  let locked = true
  let readOnly
  let now = 1_000
  let epoch = 0
  let durable
  const emitSaved = () => { for (const fn of saved) fn() }
  const rt = {
    state,
    currentReleaseVersion: () => '0.4.9',
    hasLoaded: () => loaded,
    readOnly: () => readOnly,
    isLocalAgentRef: value => value?.startsWith('local-') === true,
    teamWriteLease: () => ({ access: locked ? 'locked' : 'unlocked', epoch }),
    onSaved: fn => { saved.add(fn); return () => saved.delete(fn) },
    onAdopted: fn => { adopted.add(fn); return () => adopted.delete(fn) },
    warn: text => warnings.push(text),
    save: options => new Promise((resolve, reject) => queued.push({ options, resolve, reject })),
  }
  const start = (signatures = []) => startAvatarAssignment(rt, () => pools, () => enabled, { now: () => now, choose: length => length - 1, signatures })
  function put(kind, id, rest = {}) {
    state[kind][id] = { id, createdAt: now, ...rest }
    return state[kind][id]
  }
  function flush(inFlight = () => {}) {
    const { options, resolve, reject } = queued.shift()
    assert.equal(options.required, true)
    assert.equal(options.lease.access, 'locked')
    const verify = () => {
      if (!locked || options.lease.epoch !== epoch) throw Object.assign(new Error('lease lost'), { code: 'ELOCKLOST' })
      options.beforeCommit()
    }
    try {
      verify()
      const revert = options.stage()
      const snapshot = structuredClone(state)
      revert()
      inFlight(snapshot)
      verify()
      durable = snapshot
      options.commit()
      emitSaved()
      resolve()
    } catch (error) {
      reject(error)
    }
  }
  return {
    rt, start, put, emitSaved, flush, state, queued, saved, adopted, warnings,
    durable: () => durable,
    tick: () => { now += 1 },
    unlock: () => { locked = false },
    loseLease: () => { epoch += 1 },
    disable: () => { enabled = false },
    markReadOnly: () => { readOnly = 'read-only' },
    setLoaded: value => { loaded = value },
    adopt: () => { epoch += 1; for (const fn of adopted) fn() },
  }
}

test('first observed native Bot and room get a saved image from their respective pools', () => {
  const h = fixture()
  h.put('bots', 'old')
  h.put('rooms', 'old')
  h.start()
  h.tick()
  const bot = h.put('bots', 'bot', { avatar: { shape: 'cat' }, color: '#abc123' })
  const room = h.put('rooms', 'room', { name: 'my group' })
  h.emitSaved()
  h.emitSaved()
  assert.equal(h.queued.length, 2)
  h.flush(snapshot => {
    assert.equal(snapshot.bots.bot.avatar.image, 'classic-qq')
    assert.equal(bot.avatar.image, undefined, 'the image is not visible before the commit')
  })
  h.flush()
  assert.deepEqual(bot.avatar, { shape: 'cat', image: 'classic-qq' })
  assert.equal(bot.color, '#abc123')
  assert.deepEqual(room.avatar, { image: 'original' })
  assert.equal(h.durable().rooms.room.name, 'my group')
  assert.equal(h.state.bots.old.avatar, undefined)
  assert.equal(h.state.rooms.old.avatar, undefined)
  assert.equal(h.queued.length, 0)

  delete room.avatar
  delete bot.avatar
  h.emitSaved()
  assert.equal(h.queued.length, 0, 'removing the picture never triggers another draw')
})

test('photos, Main and local-agent Bots, and old or malformed records are skipped', () => {
  const h = fixture()
  h.tick()
  h.start()
  h.tick()
  const manualBot = h.put('bots', 'photo', { avatar: uploaded })
  const manualGroup = h.put('rooms', 'photo', { avatar: uploaded })
  h.put('bots', 'main')
  h.state.mainBotIds.push('main')
  h.put('bots', 'cli', { model: 'local-claude/auto' })
  h.put('bots', 'private', { private: true })
  h.put('bots', 'imported', { createdAt: 123 })
  h.put('rooms', 'future', { createdAt: Infinity })
  h.put('rooms', 'wrong-id', { id: 'different' })
  h.emitSaved()
  assert.equal(h.queued.length, 0)
  assert.equal(manualBot.avatar, uploaded)
  assert.equal(manualGroup.avatar, uploaded)
  delete manualBot.avatar
  h.emitSaved()
  assert.equal(h.queued.length, 0)
})

test('adoption and restart baseline the entire current roster without backfilling', () => {
  const h = fixture()
  h.setLoaded(false)
  const stop = h.start()
  h.put('rooms', 'adopted')
  h.adopt()
  h.setLoaded(true)
  h.emitSaved()
  assert.equal(h.queued.length, 0)
  h.put('rooms', 'later')
  h.emitSaved()
  h.flush()
  stop()
  h.put('bots', 'while-disabled')
  h.start()
  h.emitSaved()
  assert.equal(h.queued.length, 0)
  assert.deepEqual(h.state.rooms.later.avatar, { image: 'original' })
})

test('reject native compatibility mismatches before loading assets or registering', () => {
  const h = fixture()
  h.rt.currentReleaseVersion = () => '0.5.0'
  assert.throws(() => startAvatarAssignment(h.rt, () => assert.fail('must not load assets')), /require DS Bot 0\.4\.9/)
  assert.equal(h.saved.size, 0)
  assert.equal(h.adopted.size, 0)
})

for (const situation of ['upload', 'remove row', 'replace row', 'adopt', 'lose lease', 'dispose', 'disable', 'read-only']) {
  test(`skip the staged write when the target changes mid-commit: ${situation}`, async () => {
    const h = fixture()
    const stop = h.start()
    h.tick()
    const target = h.put('rooms', 'new')
    h.emitSaved()
    h.flush(() => {
      switch (situation) {
        case 'upload': target.avatar = uploaded; break
        case 'remove row': delete h.state.rooms.new; break
        case 'replace row': h.put('rooms', 'new'); break
        case 'adopt': h.adopt(); break
        case 'lose lease': h.loseLease(); break
        case 'dispose': stop(); break
        case 'disable': h.disable(); break
        case 'read-only': h.markReadOnly(); break
      }
    })
    await Promise.resolve()
    assert.equal(h.durable(), undefined)
    assert.equal(target.avatar, situation === 'upload' ? uploaded : undefined)
    assert.equal(h.warnings.length, 0)
    h.emitSaved()
    assert.equal(h.queued.length, 0)
    stop()
    assert.equal(h.saved.size, 0)
    assert.equal(h.adopted.size, 0)
  })
}

test('blank signature is filled independently of the photo, and existing labels stay untouched', () => {
  const h = fixture()
  const old = h.put('bots', 'old', { role: '' })
  h.start(['月光存檔', '✦ 雨夜回音'])
  h.tick()
  const customPhoto = h.put('bots', 'with-photo', { role: '', avatar: uploaded })
  const customLabel = h.put('bots', 'with-label', { role: 'Research' })
  const blank = h.put('bots', 'blank')
  const room = h.put('rooms', 'room')
  const main = h.put('bots', 'main', { role: '' })
  h.state.mainBotIds.push('main')
  const local = h.put('bots', 'local', { role: '', model: 'local-claude/auto' })
  const privateBot = h.put('bots', 'private', { role: '', private: true })
  h.emitSaved()
  assert.equal(h.queued.length, 5)
  while (h.queued.length) h.flush()
  assert.equal(h.durable().bots.blank.role, '✦ 雨夜回音')
  assert.equal(blank.avatar.image, 'classic-qq')
  assert.equal(customPhoto.avatar, uploaded)
  assert.equal(customPhoto.role, '✦ 雨夜回音')
  assert.equal(customLabel.role, 'Research')
  assert.equal(customLabel.avatar.image, 'classic-qq')
  for (const skipped of [old, main, local, privateBot]) assert.equal(skipped.role, '')
  assert.equal(Object.hasOwn(room, 'role'), false)
  blank.role = ''
  h.emitSaved()
  assert.equal(h.queued.length, 0)
})

test('a concurrent user label edit always wins without blocking the independent avatar write', () => {
  const h = fixture()
  h.start(['夜雨 · 舊相冊'])
  h.tick()
  const bot = h.put('bots', 'new', { role: '' })
  h.emitSaved()
  assert.equal(h.queued.length, 2)
  h.flush()
  h.flush(staged => {
    assert.equal(staged.bots.new.role, '夜雨 · 舊相冊')
    assert.equal(bot.role, '')
    bot.role = 'Manual role'
  })
  assert.equal(bot.avatar.image, 'classic-qq')
  assert.equal(bot.role, 'Manual role')
  assert.equal(h.durable().bots.new.role, '')
  assert.equal(h.queued.length, 0)
})

test('a concurrent manual avatar edit does not block the independent label write', () => {
  const h = fixture()
  h.start(['月光存檔'])
  h.tick()
  const bot = h.put('bots', 'new', { role: '', avatar: { shape: 'cat' } })
  h.emitSaved()
  h.flush(() => { bot.avatar.image = uploaded.image })
  h.flush()
  assert.equal(bot.role, '月光存檔')
  assert.equal(bot.avatar.image, uploaded.image)
  assert.equal(h.durable().bots.new.avatar.image, uploaded.image)
})

test('never use the host lockless fallback for optional avatar changes', () => {
  const h = fixture()
  h.start()
  h.unlock()
  h.put('rooms', 'new')
  h.emitSaved()
  assert.equal(h.queued.length, 0)
})

test('an unnamed new Bot gets the zangai frame; a named one keeps its own name', () => {
  const h = fixture()
  h.start()
  h.tick()
  const first = h.put('bots', 'first', { name: '新 Bot' })
  const second = h.put('bots', 'second', { name: '新 Bot 2' })
  const named = h.put('bots', 'named', { name: '数据规划执行者' })
  h.emitSaved()
  assert.equal(h.queued.length, 5)
  while (h.queued.length) h.flush()
  assert.equal(first.name, '★葬爱....  ヤ')
  assert.equal(second.name, '★葬爱.... 2 ヤ')
  assert.equal(named.name, '数据规划执行者')
  assert.equal(h.durable().bots.first.name, '★葬爱....  ヤ')
  assert.equal(h.durable().bots.second.name, '★葬爱.... 2 ヤ')
  named.name = '随手改名'
  h.emitSaved()
  assert.equal(h.queued.length, 0, 'a later rename belongs to the user')
})

test('a user rename staged mid-commit wins over the generated frame', () => {
  const h = fixture()
  h.start()
  h.tick()
  const bot = h.put('bots', 'new', { name: '新 Bot', avatar: uploaded })
  h.emitSaved()
  assert.equal(h.queued.length, 1)
  h.flush(() => { bot.name = '数据规划执行者' })
  assert.equal(bot.name, '数据规划执行者')
  assert.equal(h.durable(), undefined, 'the write is dropped rather than overwriting the user')
  h.emitSaved()
  assert.equal(h.queued.length, 0)
})
