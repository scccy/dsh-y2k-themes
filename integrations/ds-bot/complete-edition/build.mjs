// Builds the complete DS Bot desktop app: the stock app at a pinned commit, plus the sidebar
// typing patch and the bundled skin, with the grouped sidebar and that skin as the defaults.
//
//   node build.mjs                       # build for this Mac, arm64 or Intel, into a temp dir
//   node build.mjs --theme my/theme.json # bundle another window theme as the default skin
//   node build.mjs --no-package          # stop after the UI build (fast, for theme work)
//
// Nothing is installed or written outside --work (default: a fresh temp directory), so a build
// never touches an installed DS Bot or its data. The result is `work/source/app/dist-pack/`.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir, arch as hostArch, platform as hostPlatform } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DSBOT_URL = 'https://github.com/Fei-Craft/DS-Bot.git'
// The release this edition is built and verified against.
const PINNED = '26ea17e6f12b216b5e9c3ddc1e78042bd3cc3a70'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../../..')
const options = parse(process.argv.slice(2))

const work = resolve(options.work ?? join(tmpdir(), `dsbot-complete-${Date.now().toString(36)}`))
const source = join(work, 'source')
const app = join(source, 'app')
const installed = join(app, 'node_modules', 'ds-bot')
const themeFile = resolve(options.theme ?? join(repo, 'integrations/ds-bot/theme/zangai/theme.json'))
const patches = [
  join(repo, 'integrations/ds-bot/sidebar-types/ds-bot-v0.4.9-sidebar-types.patch'),
  join(here, 'patches/ds-bot-v0.4.9-complete-edition.patch'),
]

console.log(`work tree: ${work}`)
console.log(`skin:      ${themeFile}`)
mkdirSync(work, { recursive: true })
const receipt = { builtAt: new Date().toISOString(), pinned: PINNED, theme: themeFile, patches: [] }

step('source', () => {
  if (options.source) {
    if (!existsSync(join(options.source, 'app', 'package.json'))) throw new Error(`--source ${options.source} is not a DS-Bot checkout`)
    if (git(options.source, 'rev-parse', 'HEAD').trim() !== PINNED) throw new Error(`--source must be at ${PINNED}`)
    if (git(options.source, 'status', '--porcelain').trim() !== '') throw new Error('--source has uncommitted changes')
    syncTree(options.source, source)
    return 'copied from --source'
  }
  git(work, 'init', '-q', source)
  git(source, 'remote', 'add', 'origin', DSBOT_URL)
  git(source, 'fetch', '-q', '--depth', '1', 'origin', PINNED)
  git(source, 'checkout', '-q', 'FETCH_HEAD')
  return `fetched ${PINNED.slice(0, 9)} from upstream`
})

step('patches', () => {
  for (const patch of patches) {
    if (!existsSync(patch)) throw new Error(`missing patch ${patch}`)
    git(source, 'apply', '--check', patch)
    git(source, 'apply', patch)
    receipt.patches.push({ file: patch.slice(repo.length + 1), sha256: sha256(patch) })
  }
  return `${patches.length} patches applied`
})

step('skin', () => {
  const out = join(source, 'ds-bot', 'src', 'client', 'theme-bundled.js')
  run('node', [join(here, 'embed-theme.mjs'), themeFile, out])
  receipt.skin = { file: themeFile.slice(repo.length + 1), sha256: sha256(themeFile) }
  return out.slice(source.length + 1)
})

step('dependencies', () => {
  const lock = join(app, 'package-lock.json')
  // postinstall scripts of these packages only fetch their own binaries; electron-builder
  // downloads Electron itself, so skipping them keeps a build reproducible.
  run('npm', [existsSync(lock) ? 'ci' : 'install', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: app })
  return 'app dependencies installed'
})

step('plugin source', () => {
  // App dependencies carry a copy of ds-bot, so the patched client sources must replace it,
  // otherwise the packaged app keeps the stock skin registry.
  run('rsync', ['-a', '--delete', `${join(source, 'ds-bot', 'src')}/`, `${join(installed, 'src')}/`])
  return 'ds-bot/src synced into node_modules'
})

step('ui build', () => {
  run('npm', ['run', 'build'], { cwd: app })
  const dist = join(app, 'ui', 'dist')
  if (!existsSync(join(dist, 'index.html'))) throw new Error('the UI build produced no ui/dist/index.html')
  return `ui/dist ${dirSize(dist)} bytes`
})

if (options.package === false) {
  finish('UI built; packaging skipped (--no-package)')
} else {
  step('package', () => {
    const env = { ...process.env, HOME: join(work, 'build-home'), TMPDIR: work }
    const cache = resolve(options['runtime-cache'] ?? join(repo, 'integrations/ds-bot/local/runtime-cache'))
    if (existsSync(cache)) env.DS_BOT_RUNTIME_CACHE = cache
    mkdirSync(env.HOME, { recursive: true })
    const args = ['scripts/dist.mjs', ...target(options)]
    run('node', args, { cwd: app, env })
    const out = join(app, 'dist-pack')
    return `artifacts in ${out.slice(work.length + 1)}: ${readdirSync(out).filter(name => !name.startsWith('mac') && !name.startsWith('win') && !name.startsWith('linux')).join(', ')}`
  })
  const appBundle = join(app, 'dist-pack', bundleName())
  if (existsSync(appBundle)) receipt.app = { path: appBundle.slice(work.length + 1), bytes: dirSize(appBundle) }
  const zip = readdirSync(join(app, 'dist-pack')).find(name => name.endsWith('.zip'))
  if (zip) {
    const file = join(app, 'dist-pack', zip)
    receipt.artifact = { file: zip, bytes: statSync(file).size, sha256: sha256(file) }
  }
  writeFileSync(join(work, 'build-receipt.json'), `${JSON.stringify(receipt, null, 2)}\n`)
  finish(`built ${receipt.app?.path ?? 'package'}${receipt.artifact ? `, ${receipt.artifact.file} ${receipt.artifact.sha256}` : ''}`)
}

// ---------------------------------------------------------------------------------------------

function parse(argv) {
  const out = {}
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (!arg.startsWith('--')) throw new Error(`unexpected argument ${arg}`)
    const name = arg.slice(2)
    if (name === 'no-package') out.package = false
    else if (name === 'theme' || name === 'work' || name === 'source' || name === 'runtime-cache' || name === 'arch' || name === 'platform') {
      const value = argv[index + 1]
      if (value === undefined || value.startsWith('--')) throw new Error(`--${name} needs a value`)
      out[name] = value
      index += 1
    } else throw new Error(`unknown option --${name}`)
  }
  return out
}

function target() {
  const flag = { darwin: '--mac', mac: '--mac', win32: '--win', win: '--win', linux: '--linux' }[options.platform ?? hostPlatform()]
  if (flag === undefined) throw new Error('--platform must be mac, win or linux')
  const arch = options.arch ?? hostArch()
  // The app packs native modules as npm installed them, so they fit this Node's architecture only.
  if (arch !== hostArch()) throw new Error(`this host (${hostArch()}) can only build a ${hostArch()} app`)
  return [flag, `--${arch}`]
}

function bundleName() {
  return hostPlatform() === 'darwin' ? join('mac-' + hostArch(), 'DS Bot.app') : ''
}

function step(name, body) {
  const started = Date.now()
  process.stdout.write(`\n== ${name}\n`)
  const note = body()
  console.log(`-- ${name} ok (${Math.round((Date.now() - started) / 1000)}s)${note ? `: ${note}` : ''}`)
}

function finish(message) {
  console.log(`\n${message}`)
  console.log(`build tree: ${work}`)
}

function run(command, args, { cwd = process.cwd(), env = process.env } = {}) {
  const result = spawnSync(command, args, { cwd, env, stdio: ['ignore', 'inherit', 'inherit'] })
  if (result.error) throw new Error(`${command} failed to start: ${result.error.message}`)
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} exited with ${result.status}`)
}

function git(cwd, ...args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (result.error) throw new Error(`git failed to start: ${result.error.message}`)
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr.trim()}`)
  return result.stdout
}

function syncTree(from, to) {
  mkdirSync(to, { recursive: true })
  run('rsync', ['-a', '--delete', '--exclude', 'node_modules', '--exclude', 'dist-pack', `${from}/`, `${to}/`])
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

function dirSize(path) {
  let total = 0
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.isDirectory()) total += dirSize(join(path, entry.name))
    else if (entry.isFile()) total += statSync(join(path, entry.name)).size
  }
  return total
}