#!/usr/bin/env node
// Build `theme.json` for a drop-in DS Bot desktop theme.
//
// The rules and the inlining live in `lib.mjs` (shared with verify.mjs). This script is the
// command line around them.
//
//   node integrations/ds-bot/theme/build.mjs                 # write theme.json (qq2006)
//   node integrations/ds-bot/theme/build.mjs --check         # fail if theme.json is stale
//   node integrations/ds-bot/theme/build.mjs --theme zangai  # another folder next to this file
//
// A theme may reference images as `url("asset:name")`; `assets` in its `theme.src.json` maps
// each name to a file inside integrations/ds-bot. They are inlined as data: URLs, so the
// built theme.json is one self-contained file.

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bytes, loadTheme, ThemeError } from './lib.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name)
  return at === -1 ? fallback : process.argv[at + 1]
}
const check = process.argv.includes('--check')
const themeDir = resolve(HERE, arg('--theme', 'qq2006'))

try {
  const built = loadTheme(themeDir)
  const target = join(themeDir, 'theme.json')
  if (check) {
    let current = ''
    try {
      current = readFileSync(target, 'utf8')
    } catch {
      console.error(`build-theme: ${target} is missing; run build.mjs`)
      process.exit(1)
    }
    if (current !== built.outText) {
      console.error('build-theme: theme.json is stale; run build.mjs')
      process.exit(1)
    }
    console.log(`build-theme: ok — ${built.theme.id}, css ${built.cssBytes} B, theme.json ${bytes(built.outText)} B`)
  } else {
    writeFileSync(target, built.outText)
    console.log(`build-theme: wrote ${target} (${built.theme.id}, css ${built.cssBytes} B, theme.json ${bytes(built.outText)} B)`)
  }
} catch (error) {
  if (error instanceof ThemeError) {
    console.error(`build-theme: ${error.message}`)
    process.exit(1)
  }
  throw error
}