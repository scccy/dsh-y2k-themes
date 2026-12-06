#!/usr/bin/env node
// Pure Node.js local asset hydrator (zero npm/Python dependencies).
// Fetches pinned retro bitmaps listed in scripts/assets.lock.json, verifies every SHA-256,
// and saves them into ~/.cache/y2k-agent-themes/upstream (shared with y2k-agent-themes).

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCK_PATH = path.join(__dirname, 'assets.lock.json');
const XDG = (process.env.XDG_CACHE_HOME || '').trim() || path.join(os.homedir(), '.cache');
const UP = (process.env.Y2K_THEMES_CACHE || '').trim() || path.join(XDG, 'y2k-agent-themes', 'upstream');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function isOk(dest, digest) {
  const full = path.join(UP, dest);
  if (!fs.existsSync(full)) return false;
  return sha256(fs.readFileSync(full)) === digest;
}

function saveChecked(dest, buf, digest, src) {
  const actual = sha256(buf);
  if (actual !== digest) {
    throw new Error(`SHA-256 mismatch for ${src}: expected ${digest}, got ${actual}`);
  }
  const full = path.join(UP, dest);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, buf);
}

async function fetchBuffer(url) {
  let lastErr;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'dsh-y2k-themes-hydrator' } });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw new Error(`Download failed: ${url}\n  ${lastErr?.message || lastErr}`);
}

// Minimal pure-JS ZIP Central Directory reader (handles UTF-8 & Windows GBK filenames).
function parseZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Invalid ZIP: EOCD signature not found');
  const cdSize = buf.readUInt32LE(eocd + 12);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  const gbk = new TextDecoder('gb18030');
  const entries = new Map();
  let off = cdOffset;
  const end = cdOffset + cdSize;
  while (off < end && buf.readUInt32LE(off) === 0x02014b50) {
    const flags = buf.readUInt16LE(off + 8);
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    const rawName = buf.subarray(off + 46, off + 46 + nameLen);
    const name = (flags & 0x800) ? rawName.toString('utf8') : gbk.decode(rawName);
    entries.set(name, { method, compSize, localOff });
    off += 46 + nameLen + extraLen + commentLen;
  }
  return {
    read(name) {
      const e = entries.get(name);
      if (!e) throw new Error(`ZIP member not found: ${name}`);
      const lfhNameLen = buf.readUInt16LE(e.localOff + 26);
      const lfhExtraLen = buf.readUInt16LE(e.localOff + 28);
      const dataStart = e.localOff + 30 + lfhNameLen + lfhExtraLen;
      const slice = buf.subarray(dataStart, dataStart + e.compSize);
      if (e.method === 0) return Buffer.from(slice);
      if (e.method === 8) return zlib.inflateRawSync(slice);
      throw new Error(`Unsupported ZIP compression method ${e.method} for ${name}`);
    },
  };
}

async function main() {
  const lock = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8'));
  const todo = lock.files.filter((f) => !isOk(f.dest, f.sha256));
  for (let i = 0; i < todo.length; i++) {
    const f = todo[i];
    process.stdout.write(`\rHydrating assets ${i + 1}/${todo.length}`);
    const data = await fetchBuffer(f.url);
    saveChecked(f.dest, data, f.sha256, f.url);
  }
  if (todo.length) process.stdout.write('\n');

  for (const z of lock.zips) {
    const allPresent = Object.entries(z.members).every(([d, m]) => isOk(d, m.sha256));
    if (allPresent) continue;
    console.log(`Downloading avatar pack ${z.repo} (~1.8 MB)...`);
    const data = await fetchBuffer(z.url);
    if (sha256(data) !== z.sha256) throw new Error(`ZIP SHA-256 mismatch: ${z.url}`);
    const zip = parseZip(data);
    for (const [dest, m] of Object.entries(z.members)) {
      saveChecked(dest, zip.read(m.name), m.sha256, m.name);
    }
  }
  console.log(`Local retro assets verified at ${UP}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
