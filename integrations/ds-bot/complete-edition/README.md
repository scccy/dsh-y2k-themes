# 完整版构建：葬爱粉 · 私聊/群聊分组 · 未读闪烁

一条命令，从上游 DS Bot（固定 commit）构建出**开箱即用**的客户端：默认皮肤就是葬爱粉，侧栏默认按「私聊 / 群聊」分组，未读头像会闪烁。不需要再装主题插件，也不需要手动打补丁。

不想自己构建？[`integrations/ds-bot/theme`](../theme) 和 [`integrations/ds-bot/avatars`](../avatars) 里的主题包可以直接装进官方 DS Bot；[`sidebar-types` 补丁](../sidebar-types) 则是只做分组的最小改动。

## 构建

需要 macOS / Windows / Linux 上的 Node 22+、git、rsync，以及第一次构建时的网络（拉取 DS Bot、Electron 和 Office 运行时报文）。

```sh
node integrations/ds-bot/complete-edition/build.mjs
```

产物在 `build tree/source/app/dist-pack/`（脚本末尾会打印路径、大小和 SHA-256，并写一份 `build-receipt.json`）。脚本全程只写自己的临时目录，**不会**碰已安装的 DS Bot 或它的数据。

常用参数：

| 参数 | 作用 |
| --- | --- |
| `--theme <theme.json>` | 换一个内建皮肤。默认 `integrations/ds-bot/theme/zangai/theme.json`（CC0 原创素材）；也可以指向你自己用 `theme.json` 格式写的主题 |
| `--source <checkout>` | 复用一份已经在固定 commit 上、且干净的 DS-Bot 检出，省一次 clone |
| `--runtime-cache <dir>` | Office 运行时报文缓存（node + python + wheels，约 110MB），避免重复下载 |
| `--no-package` | 只跑到 UI 构建，用于调主题（秒级） |
| `--platform` / `--arch` | 交叉目标；原生模块按本机 Node 安装，所以架构必须与本机一致 |

## 这条命令做了五件事

1. 取上游 `Fei-Craft/DS-Bot` 的 `26ea17e6f12b216b5e9c3ddc1e78042bd3cc3a70`（v0.4.9）。
2. 应用两个补丁：
   - [`patches/../sidebar-types/ds-bot-v0.4.9-sidebar-types.patch`](../sidebar-types/ds-bot-v0.4.9-sidebar-types.patch)：私聊/群聊分组视图（原生侧栏本体改动）；
   - [`patches/ds-bot-v0.4.9-complete-edition.patch`](patches/ds-bot-v0.4.9-complete-edition.patch)：把皮肤接成默认主题、默认侧栏视图改成按类型分组、把「自动更新」默认关掉（避免定制版被官方新版静默替换）、以及构建宿主上 `extract-zip` 卡死时改用系统 `unzip` 解 wheel 的修复。
3. 把 `theme.json` 编译成 `ds-bot/src/client/theme-bundled.js`（[embed-theme.mjs](embed-theme.mjs)）：校验 8 个颜色键、CSS 不超过引擎的 64 KiB 上限，图片只能是主题里内联的 `data:`。
4. 装依赖、把打过补丁的 `ds-bot/src` 同步进 `node_modules/ds-bot`，再 `vite build` 出 `ui/dist`。
5. `electron-builder` 打包（ad-hoc 签名），并装配 Office 运行时报文。

## 自己换皮肤

```sh
node integrations/ds-bot/complete-edition/build.mjs --theme ~/my-zangai/theme.json
```

`theme.json` 就是窗口主题插件的格式：`{ id, label, light: {8 colors}, dark: {8 colors}, css }`。你用经典头像做的那套主题也可以这样内建——**但请只在本机构建，不要把它推到公共仓库**：主题里的 `data:image/jpeg;base64` 会把那些图片一起带进去。

## 验过什么

把**构建出来的 app** 跑在隔离的 `DS_BOT_HOME` + mock 模型上（真实 Electron，脚本不随仓库发布，因为其中带有本机素材），5 项自动化断言：

- 全新配置、零操作就套上内建皮肤（含 `zz-avatar-unread` 动画，且不是官方 DeepSeek 主题）；
- 侧栏一打开就是「私聊 / 群聊」两段，`ds-bot.sidebar-list.v1` 存的默认值是 `mode: 'type'`；
- 行仍是原生标记，主 Bot 置顶，头像走原生回退；
- Bot 回复完成 / 群聊来消息时头像闪烁（opacity 1 → <0.4），点开后清除；
- 切到原始列表再切回来，所有行与当前会话都在。

## 说明与边界

- 内建皮肤只改观感：线上/离线、权限、未读都由原生逻辑决定，皮肤不伪造任何状态。
- 想自己复验：把 `DS_BOT_HOME`、`DS_BOT_WORKSPACE`、`DS_BOT_SHELL_DATA` 指向临时目录，用 `--remote-debugging-port` 启动构建出的 app，接 mock 模型发一条消息，检查主题样式表、侧栏默认视图与未读动画即可。
- 自动更新默认关闭；想跟随官方升级，可在设置里手动打开，但那样会被官方版本覆盖（皮肤和分组随之消失）。
- `ds-bot/client.js`（DSH Web/桌面端用的预构建包）不在这条流程里重新生成；桌面 app 的界面直接由 `ui/` + `ds-bot/src` 打包，所以完整版不受影响。要在 DSH 里用同一套主题，装 [`theme`](../theme) 里的窗口主题更合适。
- 代码 MIT，皮肤素材 CC0，见 [NOTICE](../../../integrations/ds-bot/theme/NOTICE.md) 与上游 DS Bot 的 Apache-2.0。