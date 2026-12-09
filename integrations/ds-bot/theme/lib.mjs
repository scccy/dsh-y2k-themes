// Shared build rules for the drop-in DS Bot desktop themes in this folder.
//
// A DS Bot theme plugin under `<DSH_HOME>/ui-plugins/<name>/` keeps its CSS in a string
// inside the theme object (`themeDef.css`); the engine reads no separate stylesheet. So the
// editable source is `theme.css` + `theme.src.json`, and `build.mjs` inlines both into
// `theme.json` — the file the drop-in manifest points at.
//
// The checks below mirror the desktop engine and the client-side CSS sanitizer so a broken
// theme fails here, before it ever reaches the app:
//   DS-Bot/app/engine/ui-plugins.js        — ids, 8 colors per mode, CSS/manifest byte caps
//   DS-Bot/ds-bot/src/shared/theme-css.js  — no declaration may load a file
//
// `theme.src.json` may add:
//   "assets": { "chief": "../avatars/zangai/chief.png" }
//     `url("asset:chief")` in theme.css becomes a base64 `data:image/png` URL at build time,
//     so the built `theme.json` is one self-contained file with no remote assets.
//   "decor": true
//     the theme draws `content` ornaments (streaks, stars, a signature line). It still may
//     not set display/visibility/position/z-index/pointer-events or touch the drag band.

import { readFileSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const THEME_ID_RE = /^[a-z][\w-]{0,31}$/
export const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i
export const THEME_KEYS = ['bg', 'sidebar', 'bubble', 'card', 'text', 'user', 'userText', 'accent']
export const MAX_THEME_CSS_BYTES = 64 * 1024
export const MAX_MANIFEST_BYTES = 256 * 1024
export const ASSET_ROOT = fileURLToPath(new URL('..', import.meta.url)) // integrations/ds-bot
const MIME = { '.png': 'image/png', '.webp': 'image/webp' }

export class ThemeError extends Error {}

const fail = message => { throw new ThemeError(message) }
export const bytes = text => Buffer.byteLength(text, 'utf8')

// The sanitizer drops any declaration whose value can fetch, and treats a backslash escape
// outside a string as a fetch. Reject those shapes outright.
export function assertNoFetch(source) {
  // Comments never reach the sanitizer; scan the declarations only.
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '')
  if (/@import\b/i.test(css)) fail('theme.css must not use @import')
  if (/\b(?:image-set|-webkit-image-set|image|src)\s*\(/i.test(css)) fail('theme.css must not use image-set()/image()/src()')
  const urlPattern = /url\s*\(\s*(['"]?)([^'")]*)\1\s*\)/gi
  for (const match of css.matchAll(urlPattern)) {
    const target = match[2].trim().toLowerCase()
    if (target.startsWith('data:') || target.startsWith('#')) continue
    fail(`theme.css may only use data: or # urls, found url(${match[2].trim()})`)
  }
  // A backslash outside a quoted string counts as a fetch attempt in the sanitizer.
  let quote = ''
  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i]
    if (quote !== '') {
      if (ch === '\\') i += 1
      else if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '\\') fail(`theme.css has a backslash escape outside a string at offset ${i}`)
  }
}

function assertTheme(theme) {
  if (theme === null || typeof theme !== 'object') fail('theme.src.json must be an object')
  if (typeof theme.id !== 'string' || !THEME_ID_RE.test(theme.id)) fail(`theme id must match ${THEME_ID_RE}`)
  if (typeof theme.label !== 'string' || theme.label.trim() === '') fail('theme label must be a non-empty string')
  if (theme.label.length > 40) fail('theme label must be at most 40 characters')
  for (const mode of ['light', 'dark']) {
    const colors = theme[mode]
    if (colors === null || typeof colors !== 'object') fail(`theme.${mode} must be an object`)
    const keys = Object.keys(colors).sort()
    if (keys.length !== THEME_KEYS.length || THEME_KEYS.some(key => !keys.includes(key))) {
      fail(`theme.${mode} must have exactly these keys: ${THEME_KEYS.join(', ')}`)
    }
    for (const key of THEME_KEYS) {
      if (!HEX_COLOR_RE.test(colors[key])) fail(`theme.${mode}.${key} must be #rrggbb, found ${JSON.stringify(colors[key])}`)
    }
  }
  if (theme.assets !== undefined) {
    if (theme.assets === null || typeof theme.assets !== 'object' || Array.isArray(theme.assets)) fail('theme.assets must be an object of name → file path')
    for (const [name, path] of Object.entries(theme.assets)) {
      if (!/^[a-z][a-z0-9-]*$/.test(name)) fail(`asset name ${JSON.stringify(name)} must be lowercase words`)
      if (typeof path !== 'string' || path.trim() === '') fail(`asset ${name} needs a file path`)
      if (isAbsolute(path)) fail(`asset ${name} must be a relative path inside integrations/ds-bot`)
    }
  }
}

// Replace `url("asset:name")` with a base64 data URL. Nothing else is rewritten, so the
// built CSS is the source CSS plus its images.
export function inlineAssets(css, assets, themeDir) {
  for (const match of css.matchAll(/asset:([a-z][a-z0-9-]*)/g)) {
    const name = match[1]
    if (assets === undefined || assets[name] === undefined) fail(`theme.css uses asset:${name}, but theme.src.json declares no such asset`)
  }
  let out = css
  for (const [name, path] of Object.entries(assets ?? {})) {
    const file = resolve(themeDir, path)
    const rel = relative(ASSET_ROOT, file)
    if (rel.startsWith('..') || isAbsolute(rel)) fail(`asset ${name} must stay inside integrations/ds-bot, found ${path}`)
    const ext = path.slice(path.lastIndexOf('.')).toLowerCase()
    const mime = MIME[ext]
    if (mime === undefined) fail(`asset ${name} must be a .png or .webp, found ${path}`)
    const data = readFileSync(file).toString('base64')
    out = out.replaceAll(`asset:${name}`, `data:${mime};base64,${data}`)
  }
  return out
}

/** Read, inline and validate one theme folder. Returns the built theme and its text. */
export function loadTheme(themeDir) {
  const srcText = readFileSync(resolve(themeDir, 'theme.src.json'), 'utf8')
  const cssSource = readFileSync(resolve(themeDir, 'theme.css'), 'utf8')

  let src
  try {
    src = JSON.parse(srcText)
  } catch (error) {
    fail(`theme.src.json is not valid JSON: ${error.message}`)
  }
  assertTheme(src)

  const cssText = inlineAssets(cssSource, src.assets, themeDir)
  assertNoFetch(cssText)

  const cssBytes = bytes(cssText)
  if (cssBytes > MAX_THEME_CSS_BYTES) fail(`theme.css is ${cssBytes} bytes; the engine accepts at most ${MAX_THEME_CSS_BYTES}`)

  // Key order matches the docs example: id, label, light, dark, css.
  const theme = {
    id: src.id,
    label: src.label,
    light: Object.fromEntries(THEME_KEYS.map(key => [key, src.light[key].toLowerCase()])),
    dark: Object.fromEntries(THEME_KEYS.map(key => [key, src.dark[key].toLowerCase()])),
    css: cssText,
  }
  const outText = `${JSON.stringify(theme, null, 2)}\n`
  if (bytes(outText) > MAX_MANIFEST_BYTES) fail(`theme.json is ${bytes(outText)} bytes; manifests cap at ${MAX_MANIFEST_BYTES}`)
  return { src, cssSource, css: cssText, theme, outText, cssBytes }
}