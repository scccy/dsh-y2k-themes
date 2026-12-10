# dsh-y2k-themes

把 2026 的 **DeepSeek Harness (`dsh`)** 开回 2006–2010 年的网吧：9 套经典 QQ / QQ 空间 / 非主流 / QQ 农场 / QQ 宠物完整皮肤，支持 **Desktop 与 Web UI**，浅色与深色双模式原生联动。

## 特性

- **官方 Cordis 插件，零侵入**：不修改 `DeepSeek Harness.app`、`app.asar` 或应用签名，安装后重启持久生效，卸载即 100% 恢复官方原版。
- **9 套经典皮肤 × 浅深双色**：
  - `QQ2006 经典`、`QQ2007 华伦`、`QQ2008 天空蓝`
  - `QQ空间 葬爱`、`非主流 糖果`、`葬爱红`、`葬爱粉`
  - `QQ农场`、`QQ宠物`
- **双通道联动**：
  - 通过官方 `ctx.theme.overrideTokens()` 覆写 45+ `--dsw-alias-*` / `--dsw-specific-*` 语义色板，原生跟随 `浅色 / 深色 / 跟随系统`；
  - 作用域完整视觉层（`html.y2k-dsh-skin`）：42px 贯通光泽 QQ 标题栏（兼容 macOS 交通灯与折叠侧栏）、QQ 个人资料卡（实时 `在线 / 忙碌中` 状态灯 + VIP + 太阳月亮星星 + 火星文昵称签名）、好友分组条、侧栏经典头像、顶部非重叠提示/音乐条、QQ 农场/宠物挂件、复古硬边输入区、聊天泡泡与弹出菜单。
- **双入口即时切换**：界面右上角换肤胶囊，以及原生 **设置 → 通用 → Y2K 怀旧皮肤**（支持 3×3 预览卡、实时改昵称与一键转火星文）。
- **零依赖 & 版权安全**：仓库内不含任何腾讯原版位图（自带原创像素 SVG 兜底头像，开箱即用）；运行 `npm run hydrate` 可在本机从锁定 commit 下载并逐个校验 SHA-256 的经典 QQ2008 头像与图标素材，宿主插件自动通过本机回环路由加载。

## DS Bot 独立桌面端

**葬爱粉**（黑粉斜纹、主 Bot 资料卡、原创 Bot 与群头像）和 **QQ 2006**（经典蓝）提供独立的窗口主题，浅深双色均在 DS Bot 0.4.9 上验证过。它们不使用下方的 `dsh plugin` 安装命令。

- 从 GitHub 仓库右侧的 **Releases** 下载 `ds-bot-zangai.zip` 或 `ds-bot-qq2006.zip`，解压后把对应的 `zangai` 或 `qq2006` 文件夹放进 **设置 → 插件 → 引擎插件 → 窗口界面插件 → 打开文件夹** 打开的目录。
- 回到 **窗口界面插件** 点 **刷新**，再到 **设置 → 外观 → 主题** 选择。无需安装 Node 或重启 DS Bot。
- 已设置的 Bot、群头像不会被覆盖。主题公开包只含原创素材；想用自己的图片做主题默认头像，请用[本地构建工具](integrations/ds-bot/tools/README.md)。更多安装与卸载步骤见 [DS Bot 主题指南](integrations/ds-bot/theme/README.md)。
- 想要**开箱即用**：用[完整版构建脚本](integrations/ds-bot/complete-edition/README.md)一条命令从上游固定 commit 构建客户端——默认就是葬爱粉皮肤、侧栏默认按「私聊 / 群聊」分组、未读头像会闪烁，自动更新默认关闭以免被官方版覆盖。只想要分组、不想重建客户端时，用 [sidebar-types 源码补丁](integrations/ds-bot/sidebar-types/README.md)。
- 可另行构建[「随机头像」插件](integrations/ds-bot/random-avatars/README.md)：用原来的「＋」新建时保存随机头像、把名称留空的新 Bot 命名为 `★葬爱....  ヤ`、给留空的新 Bot 标签补一条原创非主流签名，并在插件首次启用时把图池导入原生头像库。它通过「已安装插件」添加，不在窗口主题目录里。

## 安装到 DeepSeek Harness

### 1. 安装插件到 DeepSeek Harness

```bash
# 从 GitHub 直接克隆并链接安装（支持 Desktop 与 Web UI）
git clone https://github.com/hellokaton/dsh-y2k-themes.git
dsh plugin --profile desktop add link:"$(pwd)/dsh-y2k-themes"
dsh plugin --profile web add link:"$(pwd)/dsh-y2k-themes"
```

### 2. （可选）本机拉取经典 QQ2008 头像与等级图标

```bash
cd dsh-y2k-themes
npm run hydrate
```

素材按 `scripts/assets.lock.json` 锁定 commit 校验 SHA-256 后缓存在 `~/.cache/y2k-agent-themes/upstream`，重启 DeepSeek Harness 或刷新 `dsh web` 即自动升级为经典位图。

> 相关项目：[hellokaton/y2k-agent-themes](https://github.com/hellokaton/y2k-agent-themes)（同系列 9 套 Y2K 皮肤，含 T3 Code、Codex Desktop 与官网实时体验 [y2k-agent-themes.hellokaton.me](https://y2k-agent-themes.hellokaton.me)）。

### 3. 卸载

```bash
dsh plugin --profile desktop remove dsh-y2k-themes
dsh plugin --profile web remove dsh-y2k-themes
```

## 开发与构建

```bash
npm run build   # 零依赖打包 src/ -> lib/client.js，并自动执行语法、隐私与零位图检查
npm run check   # 校验 lib/index.js 与 lib/client.js 语法
```

## 版权与许可

- 本仓库原创代码采用 [MIT](LICENSE) 许可，**仓库内不含任何腾讯原版位图素材**。
- `npm run hydrate` 在用户本机拉取的经典位图版权归腾讯所有，仅供个人怀旧使用，请勿再分发或商用。
- 本项目为粉丝怀旧开源作品，与腾讯及 DeepSeek 官方无关。
