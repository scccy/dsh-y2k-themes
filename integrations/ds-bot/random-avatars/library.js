import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { lstat, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const receiptName = 'library-import-v1.json'
const batchSize = 20
const maxReceiptBytes = 1024 * 1024
const hashPattern = /^[a-f0-9]{64}$/

async function readReceipt(path) {
  try {
    const info = await lstat(path)
    if (!info.isFile() || info.size > maxReceiptBytes) throw new Error('Unexpected avatar import receipt.')
    const { version, attempted } = JSON.parse(await readFile(path, 'utf8'))
    if (version !== 1 || !Array.isArray(attempted) || attempted.some(id => typeof id !== 'string' || !hashPattern.test(id))) {
      throw new Error('Invalid avatar import receipt.')
    }
    return new Set(attempted)
  } catch (error) {
    if (error?.code === 'ENOENT') return new Set()
    throw error
  }
}

function writeReceipt(dir, receipt, attempted, guard) {
  guard()
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const temp = join(dir, `${receiptName}.${randomUUID()}.tmp`)
  const bytes = JSON.stringify({ version: 1, attempted: [...attempted].sort() })
  if (Buffer.byteLength(bytes) > maxReceiptBytes) throw new Error('Avatar import receipt exceeds its limit.')
  writeFileSync(temp, bytes, { flag: 'wx', mode: 0o600 })
  try {
    guard()
    renameSync(temp, receipt)
  } catch (error) {
    try { unlinkSync(temp) } catch { /* leave only our staging file if cleanup fails */ }
    throw error
  }
}

function photoEntries({ rooms, bots }) {
  const entries = new Map()
  for (const [images, name] of [[rooms, 'Retro avatar'], [bots.slice(rooms.length), 'Classic QQ']]) {
    for (const [i, image] of images.entries()) {
      // Match the native library's identity, not the package variant or filename.
      const id = createHash('sha256').update(Buffer.from(image.slice(image.indexOf(',') + 1), 'base64')).digest('hex')
      if (!entries.has(id)) entries.set(id, { name: `${name} ${String(i + 1).padStart(3, '0')}`, image })
    }
  }
  return entries
}

export async function seedAvatarLibrary(rt, dir, pools, isEnabled) {
  if (!isEnabled() || !rt.hasLoaded() || rt.readOnly() !== undefined || rt.hostClosing?.() === true) return
  if (typeof rt.avatarLibraryImport !== 'function' || typeof rt.assertTeamWriteLease !== 'function') {
    throw new Error('Native avatar library is unavailable.')
  }
  const lease = rt.teamWriteLease()
  if (lease?.access !== 'locked') return
  const guard = () => rt.assertTeamWriteLease(lease, 'random-avatar library import')
  const receipt = join(dir, receiptName)
  const attempted = await readReceipt(receipt)
  const pending = [...photoEntries(pools)].filter(([id]) => !attempted.has(id))
  let rejected = 0
  for (let at = 0; at < pending.length; at += batchSize) {
    if (!isEnabled() || rt.hostClosing?.() === true) break
    guard()
    const batch = pending.slice(at, at + batchSize)
    // Record before calling the importer. Even an interruption must not cause
    // a later restart to restore a picture that a user subsequently deleted.
    for (const [id] of batch) attempted.add(id)
    writeReceipt(dir, receipt, attempted, guard)
    const result = await rt.avatarLibraryImport(batch.map(([, photo]) => photo))
    if (!Array.isArray(result?.failed) || !Array.isArray(result.imported) || !Array.isArray(result.duplicates)
        || result.failed.length + result.imported.length + result.duplicates.length !== batch.length) {
      throw new Error('Unexpected result from the native avatar library.')
    }
    rejected += result.failed.length
  }
  if (rejected > 0) rt.warn?.(`random avatars: the library did not accept ${rejected} package photo(s); manual import remains available`)
}
