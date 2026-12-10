import { randomInt } from 'node:crypto'
import { isHostDefaultName, zangaiNameFor } from './names.js'

export const SUPPORTED_DS_BOT = '0.4.9'
const tables = ['bots', 'rooms']
const runtimeMethods = ['currentReleaseVersion', 'hasLoaded', 'readOnly', 'isLocalAgentRef', 'onSaved', 'onAdopted', 'teamWriteLease', 'save']

function eligible(rt, kind, id, entry) {
  if (entry?.id !== id) return false
  if (kind === 'rooms') return true
  return entry.private !== true && !rt.state.mainBotIds.includes(id) && !rt.isLocalAgentRef(entry.model ?? entry.appliedModel)
}

const emptyLabel = value => value === undefined || (typeof value === 'string' && value.trim() === '')

export function startAvatarAssignment(rt, loadPools, isEnabled = () => true, { now = Date.now, choose = randomInt, signatures = [] } = {}) {
  if (!runtimeMethods.every(method => typeof rt?.[method] === 'function') || rt.currentReleaseVersion() !== SUPPORTED_DS_BOT || rt.state?.version !== 1 || !Array.isArray(rt.state.mainBotIds)) {
    throw new Error(`Random avatars require DS Bot ${SUPPORTED_DS_BOT}; no avatars were changed.`)
  }
  const pools = loadPools()
  const startedAt = now()
  const seen = { bots: new Set(), rooms: new Set() }
  // Names already staged in this run: a write commits later, so the roster alone
  // would hand the same frame to two Bots created in one batch.
  const claimedNames = new Set()
  let adopted = 0
  let stopped = false

  function baseline() {
    adopted += 1
    for (const kind of tables) {
      for (const id of Object.keys(rt.state[kind])) seen[kind].add(id)
    }
  }
  baseline()

  function canWrite() {
    return !stopped && isEnabled() && rt.hasLoaded() && rt.readOnly() === undefined && rt.hostClosing?.() !== true
  }

  function assign(kind, id, entry, field, value, lease) {
    const epoch = adopted
    const initial = entry[field]
    const hadField = Object.hasOwn(entry, field)
    const guard = () => {
      if (!canWrite() || adopted !== epoch || rt.state[kind][id] !== entry || entry[field] !== initial
          || Object.hasOwn(entry, field) !== hadField || !eligible(rt, kind, id, entry)
          || (field === 'avatar' && entry.avatar?.image != null)) {
        throw Object.assign(new Error('The random profile field target changed; assignment skipped.'), { retryStage: true })
      }
    }
    // DS Bot 0.4.9 checks beforeCommit immediately before a locked sync rename.
    // Stage only for serialization, then restore the existing object until commit.
    const commit = () => { entry[field] = value }
    void rt.save({
      required: true,
      lease,
      beforeCommit: guard,
      stage() {
        guard()
        commit()
        return () => {
          if (hadField) entry[field] = initial
          else delete entry[field]
        }
      },
      commit,
    }).catch(error => {
      if (error?.retryStage !== true && error?.code !== 'ELOCKLOST' && error?.code !== 'bot/read-only') {
        rt.warn?.(`random avatars: could not save generated ${field === 'role' ? 'label' : field}`)
      }
    })
  }

  function afterSave() {
    const lease = canWrite() ? rt.teamWriteLease() : undefined
    const savedAt = now()
    for (const kind of tables) {
      const pool = pools[kind]
      for (const [id, entry] of Object.entries(rt.state[kind])) {
        if (seen[kind].has(id)) continue
        seen[kind].add(id)
        if (lease?.access !== 'locked' || !eligible(rt, kind, id, entry)) continue
        if (!Number.isSafeInteger(entry.createdAt) || entry.createdAt < startedAt || entry.createdAt > savedAt) continue
        if (entry.avatar?.image == null && pool.length > 0) {
          assign(kind, id, entry, 'avatar', { ...entry.avatar, image: pool[choose(pool.length)] }, lease)
        }
        if (kind === 'bots' && emptyLabel(entry.role) && signatures.length > 0) {
          assign(kind, id, entry, 'role', signatures[choose(signatures.length)], lease)
        }
        if (kind === 'bots' && isHostDefaultName(entry.name)) {
          const taken = Object.values(rt.state.bots).map(bot => bot.name).concat([...claimedNames])
          const name = zangaiNameFor(taken)
          claimedNames.add(name)
          assign(kind, id, entry, 'name', name, lease)
        }
      }
    }
  }
  const detachAdopted = rt.onAdopted(baseline)
  const detachSaved = rt.onSaved(afterSave)
  return () => {
    if (stopped) return
    stopped = true
    detachSaved()
    detachAdopted()
  }
}
