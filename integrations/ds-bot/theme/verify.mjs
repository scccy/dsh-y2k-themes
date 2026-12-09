#!/usr/bin/env node
// Contract check for the QQ 2006 drop-in theme, against the real DS Bot desktop engine.
//
//   node integrations/ds-bot/theme/verify.mjs [--theme <folder>]
//
// What it proves, without launching the app:
//   1. `<DSH_HOME>/ui-plugins/<name>/manifest.json` + `theme.json` parse through DS Bot's
//      own discovery code (DS-Bot/app/engine/ui-plugins.js `discoverUiPlugins`): the plugin
//      is recognized as a theme, its id passes PLUGIN_ID_RE / THEME_ID_RE, both modes carry
//      exactly the eight colors as #rrggbb, and both byte caps hold.
//   2. The CSS reaches the page as the theme's own `css` string (it cannot be a linked
//      file), so `theme.json` must embed `theme.css` byte for byte.
//   3. The CSS stays inside the skin contract: no fetchable values (the client sanitizer
//      would drop them), and nothing that moves, hides or re-binds an element — in
//      particular it never touches the macOS drag band.
//
// Point DS_BOT_REPO at a DS Bot checkout if it is not at <repo>/DS-Bot.

import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { bytes, loadTheme } from './lib.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name)
  return at === -1 ? fallback : process.argv[at + 1]
}
const THEME_DIR = join(HERE, arg('--theme', 'qq2006'))
const DS_BOT = resolve(process.env.DS_BOT_REPO ?? join(HERE, '..', '..', '..', 'DS-Bot'))
const THEME_KEYS = ['bg', 'sidebar', 'bubble', 'card', 'text', 'user', 'userText', 'accent']

const problems = []
const expect = (ok, message) => {
  if (!ok) problems.push(message)
}

const manifest = JSON.parse(readFileSync(join(THEME_DIR, 'manifest.json'), 'utf8'))
const themeJson = JSON.parse(readFileSync(join(THEME_DIR, 'theme.json'), 'utf8'))
const built = loadTheme(THEME_DIR)
const src = built.src
const css = built.css
const themeId = themeJson.id
const themeLabel = themeJson.label

// ---- 1. manifest shape -------------------------------------------------------------
expect(manifest.id === themeId, `manifest id must be ${themeId}`)
expect(manifest.theme === './theme.json', 'manifest must point at ./theme.json')
expect(manifest.entry === undefined, 'a pure theme must not declare a runtime entry')

// ---- 2. theme object ---------------------------------------------------------------
expect(typeof themeId === 'string' && /^[a-z][\w-]{0,31}$/.test(themeId), 'theme.json id must match the theme id rule')
expect(typeof themeLabel === 'string' && themeLabel.trim() !== '', 'theme.json label must be a non-empty string')
expect(themeJson.css === css, 'theme.json css must embed the built theme.css byte for byte')
for (const mode of ['light', 'dark']) {
  const colors = themeJson[mode] ?? {}
  expect(Object.keys(colors).length === THEME_KEYS.length, `theme.json ${mode} must have exactly 8 keys`)
  for (const key of THEME_KEYS) expect(/^#[0-9a-f]{6}$/i.test(colors[key] ?? ''), `theme.json ${mode}.${key} must be #rrggbb`)
}

// ---- 3. skin contract --------------------------------------------------------------
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
expect(!/@import\b/i.test(bare), 'css must not use @import')
expect(!/\b(?:image-set|-webkit-image-set|image|src)\s*\(/i.test(bare), 'css must not use image-set()/image()/src()')
for (const match of bare.matchAll(/url\s*\(\s*(['"]?)([^'")]*)\1\s*\)/gi)) {
  const target = match[2].trim().toLowerCase()
  expect(target.startsWith('data:') || target.startsWith('#'), `css may only use data: or # urls, found url(${match[2].trim()})`)
}
// A theme with `"decor": true` may draw `content` ornaments. Nothing else opens up: layout
// properties, hit testing and the drag band stay out of reach for every theme.
const banned = ['-webkit-app-region', 'app-region', 'pointer-events', 'position', 'z-index', 'visibility']
if (src.decor !== true) banned.push('content:', 'display')
if (src.decor === true) expect(!/display\s*:\s*none/i.test(bare), 'a decorated theme may lay out its own ornament, never hide a host element')
for (const property of banned) {
  expect(!new RegExp(`(^|[;{\\s])${property.replace(/[-:]/g, '\\$&')}\\s*:`, 'm').test(bare), `css must not set ${property} — it would change layout or hit testing`)
}
expect(!/\.dsb-band/.test(bare), 'css must not target the macOS drag band')
expect(Buffer.byteLength(css, 'utf8') <= 64 * 1024, 'css must stay under 64 KB')

// ---- 4. the real engine ------------------------------------------------------------
let engineCheck = 'skipped (DS Bot checkout not found)'
try {
  const module = await import(pathToFileURL(join(DS_BOT, 'app', 'engine', 'ui-plugins.js')).href)
  const home = mkdtempSync(join(tmpdir(), 'dsbot-ui-plugins-'))
  try {
    cpSync(THEME_DIR, join(home, 'ui-plugins', themeId), { recursive: true })
    const { plugins } = await module.discoverUiPlugins({ uiPluginsDir: join(home, 'ui-plugins') })
    expect(plugins.length === 1, `engine must discover exactly one plugin, found ${plugins.length}`)
    const plugin = plugins[0] ?? {}
    expect(plugin.id === `local:${themeId}`, `engine id must be local:${themeId}, found ${plugin.id}`)
    expect(plugin.kind === 'theme', `engine kind must be theme, found ${plugin.kind}`)
    expect(plugin.theme?.id === themeId, `engine theme id must be ${themeId}`)
    expect(plugin.theme?.label === themeLabel, `engine theme label must be ${themeLabel}`)
    expect(plugin.theme?.css === css, 'engine theme css must equal theme.css')
    engineCheck = `ok — ${plugins.length} plugin, id ${plugin.id}, kind ${plugin.kind}`
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
} catch (error) {
  problems.push(`engine check failed to run: ${error.message}`)
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`  ✗ ${problem}`)
  console.error(`verify: ${problems.length} problem(s)`)
  process.exit(1)
}
console.log(`verify: ok — ${themeId} is a valid DS Bot desktop theme plugin (engine: ${engineCheck})`)
console.log(`        css ${bytes(css)} B, mode colors 8 light + 8 dark, no fetchable values, no banned layout rules${src.decor === true ? ', content ornaments + own grid allowed by this theme' : ''}`)