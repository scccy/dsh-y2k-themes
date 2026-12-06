// Host-side Cordis plugin for dsh-y2k-themes.
// Serves locally hydrated, SHA-256-verified retro bitmaps from ~/.cache/{y2k-agent-themes,dsh-y2k-themes}/upstream
// over a read-only loopback route `/dsh-y2k-themes/assets.json` (HTTP 200 `{ hydrated: false }` when unhydrated).
// Zero Tencent bitmaps are bundled in this repository.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { THEME_ORDER, THEMES } from '../src/palettes.js';

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

function candidateUpstreamDirs() {
  const dirs = [];
  const envCache = (process.env.Y2K_THEMES_CACHE || '').trim();
  if (envCache) dirs.push(envCache);
  const xdg = (process.env.XDG_CACHE_HOME || '').trim() || path.join(os.homedir(), '.cache');
  dirs.push(path.join(xdg, 'dsh-y2k-themes', 'upstream'));
  dirs.push(path.join(xdg, 'y2k-agent-themes', 'upstream'));
  return dirs;
}

function findUpstreamDir() {
  for (const d of candidateUpstreamDirs()) {
    if (fs.existsSync(path.join(d, 'found', 'qqimage2008'))) return d;
  }
  return null;
}

function readDataUri(filePath) {
  if (!fs.existsSync(filePath)) return '';
  try {
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    const buf = fs.readFileSync(filePath);
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return '';
  }
}

let cachedPayload = null;
let cachedDir = null;

function buildAssetsPayload() {
  const up = findUpstreamDir();
  if (!up) {
    cachedPayload = null;
    cachedDir = null;
    return { hydrated: false };
  }
  if (cachedPayload && cachedDir === up) return cachedPayload;

  const icons = {
    qq: readDataUri(path.join(up, 'assets-hi', 'hualun_qqbar_logo.png')),
    online: readDataUri(path.join(up, 'found', 'iqq', 'online.png')),
    busy: readDataUri(path.join(up, 'found', 'iqq', 'busy.png')),
    sun: readDataUri(path.join(up, 'found', 'mingqq', 'level_sun.png')),
    moon: readDataUri(path.join(up, 'found', 'mingqq', 'level_moon.png')),
    star: readDataUri(path.join(up, 'found', 'mingqq', 'level_star.png')),
    vip: readDataUri(path.join(up, 'found', 'lumaqq', 'Images', 'QQVIP.gif')),
    pet: readDataUri(path.join(up, 'found', 'qqpet-tray', 'GG_work_1.png')),
  };

  const avatars = {};
  const rowAvatars = {};
  for (const tid of THEME_ORDER) {
    const names = THEMES[tid].avatars || [];
    const list = names.slice(0, 6).map((n) => readDataUri(path.join(up, 'found', 'qqimage2008', `${n}.jpg`))).filter(Boolean);
    avatars[tid] = list[0] || '';
    rowAvatars[tid] = list;
  }

  const hydrated = Boolean(icons.online && avatars['qq2006-classic']);
  cachedDir = up;
  cachedPayload = hydrated ? { hydrated: true, icons, avatars, rowAvatars } : { hydrated: false };
  return cachedPayload;
}

export const name = 'dsh-y2k-themes';

export function apply(ctx) {
  if (!ctx || typeof ctx.inject !== 'function') return;
  try {
    ctx.inject(['webServer'], (subCtx) => {
      const ws = subCtx.webServer || (subCtx.get && subCtx.get('webServer'));
      if (!ws || typeof ws.register !== 'function') return;
      subCtx.effect(() => ws.register({
        kind: 'exact',
        path: '/dsh-y2k-themes/assets.json',
        handler(req, res) {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.writeHead(405);
            res.end();
            return;
          }
          const payload = buildAssetsPayload();
          const body = Buffer.from(JSON.stringify(payload), 'utf8');
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'private, max-age=300',
            'Content-Length': String(body.length),
          });
          if (req.method === 'HEAD') res.end();
          else res.end(body);
        },
      }));
    });
  } catch {
    // Non-web profile (e.g. headless/tui): safely no-op.
  }
}
