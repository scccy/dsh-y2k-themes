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

## 相关项目

本仓库只做 **DeepSeek Harness 的窗口皮肤**。DS Bot 的皮肤与头像插件已经各自独立成仓库，装法互不相干：

| 项目 | 内容 | 怎么装 |
| --- | --- | --- |
| [ds-bot-y2k-themes](https://github.com/scccy/ds-bot-y2k-themes) | DS Bot 窗口主题（葬爱粉 / QQ2006）、原创 Bot 与群头像素材、完整版一键构建、侧栏按「私聊 / 群聊」分组 | 主题 zip 放进窗口界面插件目录，或用完整版脚本 |
| [ds-bot-random-avatars](https://github.com/scccy/ds-bot-random-avatars) | DS Bot 引擎插件：新建 Bot 随机头像、名称留空填 `★葬爱....  ヤ`、标签留空补一条原创签名 | 设置 → 插件 → 引擎插件 → 已安装插件 → 添加插件 → 填绝对路径 |
| [hellokaton/y2k-agent-themes](https://github.com/hellokaton/y2k-agent-themes) | 同系列其他终端皮肤（T3 Code、Codex Desktop） | 见该仓库 |

## 安装到 DeepSeek Harness

### 1. 安装插件到 DeepSeek Harness

**桌面端**：到设置里的「插件」页安装，在「包名或地址」里填：

```
github:scccy/dsh-y2k-themes
```

**DSH Web 或自己管理的 profile**：在终端里装，`desktop` profile 由桌面应用接管，命令行改不了它。

```bash
dsh plugin --profile web add github:scccy/dsh-y2k-themes
```

想改代码或跑构建时 clone 下来改用 link：

```bash
git clone https://github.com/scccy/dsh-y2k-themes.git
dsh plugin --profile web add link:"$(pwd)/dsh-y2k-themes"
```

皮肤默认不开启：装好后到 **设置 → 通用 → Y2K 怀旧皮肤** 选一套，或用界面右上角的换肤胶囊随时切换。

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
