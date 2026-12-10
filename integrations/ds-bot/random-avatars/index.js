import { readFileSync } from 'node:fs'
import { startAvatarAssignment } from './runtime.js'
import { readPools } from './pool.js'
import { seedAvatarLibrary } from './library.js'
import { signatures } from './signatures.js'

const { name: packageName, version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)))
const id = 'y2k-random-avatars'

export const inject = ['dsBotPlugins']

export function apply(ctx) {
  ctx.effect(() => {
    let active = true
    const unregister = ctx.dsBotPlugins.registerPlugin({
      id,
      packageName,
      version,
      name: 'Random avatars',
      description: 'Give new Bots and groups random pictures, name an unnamed new Bot ★葬爱....  ヤ, fill empty new-Bot labels with retro signatures, and import pictures into the avatar library.',
      category: 'other',
      execution: 'trusted-worker',
      capabilities: ['entry'],
      supportsPerBot: false,
      locales: { zh: { name: '随机头像', description: '新建普通 Bot 或群聊时自动分配本地头像，把留空名称的新 Bot 命名为 ★葬爱....  ヤ，给留空的标签填入复古短签，首次启用时还会将图片导入头像库。' } },
      async mount(host) {
        const { rt } = host
        let mounted = true
        const isEnabled = () => active && mounted && rt.state.plugins?.enabled?.[id] !== false
        let pools
        const stop = startAvatarAssignment(rt, () => (pools = readPools()), isEnabled, { signatures })
        host.onDispose(() => { mounted = false; stop() })
        try {
          await seedAvatarLibrary(rt, host.pluginDataDir(), pools, isEnabled)
        } catch (error) {
          if (error?.code !== 'ELOCKLOST' && error?.code !== 'bot/read-only') {
            rt.warn?.('random avatars: automatic library import did not complete; manual import remains available')
          }
        }
      },
    })
    return () => {
      active = false
      return unregister()
    }
  }, 'DS Bot random avatars')
}