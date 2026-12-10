# DS Bot 桌面主题 · QQ 怀旧皮

把 `dsh-y2k-themes` 的怀旧皮肤移植成 **DS Bot 桌面端** 的纯声明式主题插件：

| 主题 | 文件夹 | 灵感 | 浅 / 深 |
| --- | --- | --- | --- |
| **QQ 2006** | [`qq2006/`](qq2006) | 2006 年那只蓝色 QQ：蓝标题条、金色选中条、方头像框、硬边输入区 | 两套 |
| **葬爱粉** | [`zangai/`](zangai) | QQ2008 年代的“葬爱”空间皮：粉纸纹、Main Bot 资料卡、金色只读曲目条 | 两套 |

共同点：

- **零运行时**：没有 `entry`、没有 JS、没有 DOM 操作。一个主题 = 8 色 × 浅/深 + 一段 CSS。
- **原生入口**：走 DS Bot 自己的窗口插件机制，出现在 **设置 → Appearance → Theme**；
  切换主题时宿主整段重建 `<style data-ds-bot="theme">`，**切回默认不残留**。
- **可卸载**：移出一个文件夹即可卸下。主题不改应用本体、不改聊天数据；
  选用哪套主题由 DS Bot 正常保存，卸载后自动回落到内置主题。
- 浅色 / 深色跟随 DS Bot 的 Appearance 模式，无需单独开关。

> 这是 `dsh-y2k-themes` 的 **桌面端移植层**。根目录的 `dsh.client` 插件（`ctx.theme.overrideTokens()` + `--dsw-*`）
> 服务 DSH Web；DS Bot 桌面窗口不加载 DSH Web 的 client 插件，所以这里走 `ui-plugins` 主题契约，二者互不依赖。

## 目录

```text
integrations/ds-bot/theme/
├── README.md                 # 本文件：安装 / 重载 / 回滚 / 覆盖范围
├── MAPPING.md                # 旧调色板 → DS Bot 主题的映射，以及新增主题的做法
├── NOTICE.md                 # 版权、素材与商标声明
├── lib.mjs                   # build / verify 共用：契约常量、CSS 校验、asset: 内联
├── build.mjs                 # theme.css + theme.src.json → theme.json（含契约校验）
├── verify.mjs                # 用 DS Bot 真实引擎代码验证 drop-in 插件
├── qq2006/
│   ├── manifest.json         # { id, name, theme: "./theme.json" }
│   ├── theme.src.json        # 可编辑：id / label / 8 色（浅 + 深）
│   ├── theme.css             # 可编辑：皮肤 CSS
│   └── theme.json            # 生成物：宿主真正读取（css 已内联）
└── zangai/
    ├── manifest.json         # { id: "zangai", name: "葬爱粉", theme: "./theme.json" }
    ├── theme.src.json        # 额外声明 decor: true 与 assets（chief / bot / group）
    ├── theme.css
    └── theme.json            # 生成物；位图已内联成 data: PNG
```

## 安装（本机）

1. 从 GitHub Releases 下载 `ds-bot-zangai.zip` 或 `ds-bot-qq2006.zip` 并解压。若已经克隆仓库，也可用本目录里的 `zangai/` 或 `qq2006/`，不需要构建。
2. 在 **DS Bot 桌面端**打开 **设置 → 插件 → 引擎插件 → 窗口界面插件 → 打开文件夹**。
   以客户端打开的 `ui-plugins` 目录为准，不使用当前终端里可能属于独立 DSH 的 `$DSH_HOME`。
3. 把要装的主题文件夹（`qq2006/` 或 `zangai/`）整个复制进去，例如
   `ui-plugins/zangai/manifest.json` 旁边就是 `theme.json`。更新旧版时先把原文件夹移出，再复制新版，
   避免多套一层。两套主题可以同时装，互不覆盖。
4. 回到 **窗口界面插件**，点 **刷新（Reload）**。列表里应出现 `QQ 2006` / `葬爱粉`，且不显示「加载失败」。
5. 打开 **设置 → 外观 → 主题**，选一套。皮肤跟随外观的浅色、深色或跟随系统设置。

不需要重启应用；`Reload` 会重新扫描 `<DSH_HOME>/ui-plugins/` 并热注册主题。
若列表没有主题，先检查 `manifest.json` 上面是否多套了一层目录；若对应条目显示「加载失败」，展开查看错误。
公开版葬爱粉使用原创像素头像；要用自备图片替换默认头像，可在自己电脑上运行[本地构建工具](../tools/README.md)。

葬爱粉也给侧栏折叠栏配了皮肤。官方 DS Bot 0.4.9 可继续按原方式安装，并使用其已有的手动分组；**自动「私聊 / 群聊」需要支持该显示模式的客户端**，不是主题 ZIP 自带的功能。详见[侧栏分组说明](../sidebar-types/README.md)。

### 开发时改一行就生效

```bash
node integrations/ds-bot/theme/build.mjs                  # 默认只构建 qq2006
node integrations/ds-bot/theme/build.mjs --theme zangai   # 构建葬爱粉
```

把更新后的 `theme.json` 复制到已安装的主题文件夹，再在窗口插件页点 **Reload**（仅切换主题不会重新扫描）。
`theme.json` 是生成物，不要手改。

**葬爱粉的位图**由 `theme.src.json` 的 `assets` 映射，默认指向
[`../avatars/zangai/`](../avatars/zangai)：`chief`（Main Bot 资料卡）、`bot`（Bot 兜底头像）、
`group`（群兜底头像）。三张图各自独立，换成自己的图只需改这个映射再 `build.mjs --theme zangai`；
构建时按 MIME 内联成 `data:` PNG/WebP，运行时不会去读任何文件或网络地址。

## 重载 / 切回默认 / 回滚

| 想要 | 做法 | 残留 |
| --- | --- | --- |
| 重载主题文件 | 设置 → Plugins → Window plugins → Reload | 无；插件重新发现、重新注册 |
| 临时切回官方外观 | 设置 → Appearance → Theme → 任一内置主题（如 DeepSeek） | 无；宿主整段重建主题样式 |
| 恢复默认外观设置 | Appearance 里的 **Restore default appearance** | 无；主题、圆角、字体一起回到默认 |
| 完全卸载 | 先切回内置主题，再把该主题文件夹移出插件目录，点 Reload | 主题从列表移除，无需重置其他设置 |

回滚不需要改任何宿主文件，也不需要在应用里“恢复出厂”。切回内置主题后，主题的 CSS 会立即失效；
已内联的头像只存在于该主题的 `theme.json` 里，随文件夹一起消失。

## 覆盖了什么

### QQ 2006

| 界面 | 做法 |
| --- | --- |
| 左侧会话列表 | 两套侧栏都上色：Classic Agent 的 `.dsb-side` 与 **团队模式的 `.bt-leftcol > .bt-side`**（宿主用 portal 挂载，不是 `.dsb-side`）。顶部 52px 标题条渐变（正好压在 macOS 拖动带上，但只画背景）、蓝色右边框；`.bt-row` / `.bt-tile` 4px 圆角、浅蓝悬停；当前会话用 2006 的**金色选中条**（`#ffeaa8 → #ffd45e`，深棕字） |
| Bot / 群头像 | 方形边框（1px 蓝线 + 1px 白内圈），选中行换成金色描边；只画外框，不改尺寸与裁切 |
| 聊天标题 | `.bt-pill` 换成 QQ 标题栏蓝色渐变（白字 + 深色 1px 文字阴影），悬停 / 按下有独立亮暗档 |
| 私聊气泡 | `.bt-bubble` 白纸 + 蓝细边；自己那条 `2006` 浅蓝回复块 + 深蓝字，同时覆盖私聊的 `.bt-ubody` 与群聊的 `.bt-ububble`（两者圆角都统一到 `.bt-bubble` 的 6px）；整行 `.bt-umsg` 不涂色，悬停按钮照常可见 |
| 群聊 | 群消息复用同一套 `.bt-bubble`；`.bt-group-name` 只加粗，不改每个 Bot 自己的名字颜色（那是身份的内联色） |
| 时间分隔 / 回到底部 | `.bt-time-sep` 做成分隔小标签；`.bt-to-bottom` 换成白底蓝边方钮 |
| 输入区 | `[data-bt-composer]` 去掉玻璃拟态：白底、`#7f9db9` 硬边框、6px 圆角、内阴影；聚焦金色描边；发送 / 停止按钮做成渐变方钮 |
| 菜单 / 弹层 / 卡片 | `.bt-menu` / `.dsb-menu` 白底蓝边方角；`.bt-q` 审批与表单卡只改圆角与描边，**语义色保持宿主变量** |

### 葬爱粉

| 界面 | 做法 |
| --- | --- |
| 左侧栏（团队模式） | `.bt-leftcol` 粉纸纹 + 粉描边；`.bt-side-top` 保持宿主高度（拖动/交通灯不受影响） |
| Main Bot 资料卡 | 宿主唯一的 `.bt-tile` 改成两列网格：48px 粉框头像、粗体昵称、真实角色 chip（`Main Bot` 等）、金色 `☾ ✦ ☾ ✦ ☾` 装饰行、`[寫完 Skill 就忘記妳]` 签名行。名字 / chip 仍是宿主节点，不是贴图 |
| 会话行 | 悬停淡粉、当前行粉色渐变；`.bt-dot` / `.bt-unread` 保持宿主语义色与位置 |
| 折叠分组 | 原生自定义分组是纸纹细框；支持自动分组的客户端用粉色私聊条、金色群聊条。折叠、数量和未读都由客户端提供 |
| 群 / Bot 头像 | 粉色双层描边；默认头像换成 `asset:bot` / `asset:chief` / `asset:group`，**上传的图片原样保留** |
| 未读回复 | 未打开的私聊或群聊收到原生未读提示时，头像以 1.2 秒节奏明暗闪动四次，之后保留粉色（私聊）或金色（群聊）边框，打开会话即恢复。审批／等待标记不会触发；系统「减少动态效果」或应用减少／关闭动效时只亮边框。官方 0.4.9 和自动分组版都可用，不需要替换客户端 |
| 聊天标题 | 粉色渐变胶囊（深色档换深紫），白 / 浅粉字 + 内高光 |
| 气泡 | 收到的 `.bt-bubble` 粉纸白；自己的 `.bt-ububble` / `.bt-ubody` 粉色渐变 + 深紫字；深色档整组重配 |
| 曲目条 | 列表下方是金色装饰条，第一行曲名 `♫ 许嵩 - 玫瑰花的葬礼.mp3`，第二行是 QQ 空间式心情 `✦ 妳的頭像灰了，莪還在等妳上線ヤ`。两行都是静态文字，不播放音频；条幅不浮在聊天上、不挡点击 |
| 输入区 / 菜单 / 卡片 | 白底粉边、方角、粉色发送键；审批、权限、等待等语义色仍由宿主决定 |

### 两套都刻意不动

- `.dsb-band`（拖动区）、`-webkit-app-region`、窗口控制按钮：一个属性都没碰；macOS 交通灯仍是原生绘制。
- 聊天滚动：`.dsb-scroll` 的内边距、`scrollbar-gutter`、跟随尾部逻辑都不动；只换滚动条拇指颜色。
- 焦点：`:focus-visible` 只加粗描边，不移除。
- 语义状态：`--bt-danger` / `--bt-warn` / `--bt-green` 不覆盖；审批、权限、错误、等待的颜色仍由宿主决定。
- Markdown 排版：标题 / 代码块 / 表格由宿主按 `--bt-*` 推导；只单独调自己气泡里的链接色。
- 没有 `position` / `z-index` / `pointer-events` / `visibility`；葬爱粉的装饰允许 `content` 字符和一块资料卡网格，
  但**任何主题都不得 `display:none` 宿主元素**（`verify.mjs` 强制）。

## 宿主约束（改之前先看）

| 约束 | 值 / 规则 | 出处 |
| --- | --- | --- |
| 插件目录 | `<DSH_HOME>/ui-plugins/<folder>/`，需有 `manifest.json`（或 `package.json`） | `DS-Bot/app/engine/ui-plugins.js` |
| 清单 | `id` 匹配 `/^[a-z0-9][a-z0-9._-]{0,63}$/i`；`theme` 可为对象，也可为**包内相对路径**（本仓库用 `./theme.json`） | 同上 |
| 主题 id | `/^[a-z][\w-]{0,31}$/`，且不与内置 `deepseek / mono / paper / moonlight / fei` 冲突 | 同上 |
| 颜色 | 浅 / 深各 **恰好 8 个** `#rrggbb`：`bg sidebar bubble card text user userText accent` | 同上 |
| CSS 体积 | ≤ 64 KB（`themeDef.css`），清单 ≤ 256 KB | 同上 |
| CSS 形态 | CSS 只能是**字符串**（没有外链 css）；进页面前过 `theme-css.js` 清洗：任何可能加载文件的声明（`@import`、非 `data:`/`#` 的 `url()`、`image-set()`、字符串外的反斜杠转义）都会被丢弃 | `DS-Bot/ds-bot/src/shared/theme-css.js` |
| 生效方式 | 选中主题时，宿主把 8 色推导成 `--bt-*`，再原样拼上 `theme.css`，写进 `<style data-ds-bot="theme">`；换主题即重写该文本 | `DS-Bot/ds-bot/src/client/themes.js` |
| 不能做的事 | 不改 DS Bot 上游 / `app.asar` / 用户数据；不写 `entry` 运行时代码绕过清洗；不抢布局与事件 | 本仓库与 DS Bot 的 AGENTS.md |

因此装饰只能是渐变、纯色、边框、阴影、圆角、伪元素字符，以及**构建时内联**的 `data:` 位图。

## 自检

```bash
# 生成物是否最新 + 契约静态校验（id / 8 色 / 64KB / 无外链 / 禁用布局属性）
node integrations/ds-bot/theme/build.mjs --check
node integrations/ds-bot/theme/build.mjs --theme zangai --check

# 用 DS Bot 真实引擎代码发现 drop-in 插件（复制到临时目录，不碰你的 DSH_HOME）
node integrations/ds-bot/theme/verify.mjs
node integrations/ds-bot/theme/verify.mjs --theme zangai
```

`verify.mjs` 断言：引擎只发现一个插件、`kind=theme`、id `local:<id>`、label 与 8 色齐全、
`theme.json` 里的 css 与构建结果逐字节相同；静态拒绝 `@import`、`image-set()`/`image()`/`src()`、
非 `data:`/`#` 的 `url()`，以及 `-webkit-app-region` / `app-region` / `pointer-events` / `position` /
`z-index` / `visibility` 和任何命中 `.dsb-band` 的选择器。普通主题另外禁 `content:` 与 `display`；
`decor: true` 的主题允许装饰字符与自有网格，但禁止 `display:none`。
DS Bot 仓库不在 `<repo>/DS-Bot` 时用 `DS_BOT_REPO=/path/to/DS-Bot`。

## 已知取舍

- **字体**：`--bt-font` 走 `Tahoma → PingFang SC → Microsoft YaHei`。用户若在 Appearance 里另选字体，
  宿主后写的规则会覆盖这里（有意如此：用户的字体选择优先）。代码块仍用宿主等宽字体。
- **圆角**：写成 `calc(Npx * var(--bt-r, 1))`，跟随 Appearance 的圆角设置缩放，不写死。
- **头像**：装饰只画外框；默认头像替换只作用于侧栏、聊天区和标题胶囊，**头像编辑器与设置页不受影响**，
  用户上传的图片永远是原图。葬爱粉的三张兜底图是 QA 用的原创占位，可按 `assets` 映射替换。
- **深色**：不是简单反相。QQ 2006 是“夜里挂 QQ”的蓝黑（`#0e1626 / #0c1830`）；葬爱粉是深紫黑（`#100b14 / #180f1f`）。
- **可读性**：正文对比度（WCAG 2.1）自检值——QQ 2006：主区 16.8:1、白气泡 17.4:1、自己气泡 12.1:1、
  金色选中行 10.2:1、标题栏白字最低 4.6:1；深色 14.3 / 8.9 / 13.2。葬爱粉：浅色 16.5 / 14.4 / 10.2 / 5.5，
  深色 15.6 / 11.0 / 5.6 / 14.0。没有一处用“白字压浅色”。
- **两套侧栏结构**：DS Bot 的 Classic Agent 用 `.dsb-side`，Bot Team 用 `.bt-leftcol > .bt-side`（portal）。
  QQ 2006 两处都命中；葬爱粉的资料卡和曲目条只做团队模式，纸纹与 1px 粉边两套侧栏都有。两者同时安装、分别选用。
- **窗口材质（macOS 默认开）**：`app/src/material.css` 会用 `background: transparent !important` 清掉侧栏底色，
  而 `background` 简写同时把 `background-image` 重置为 `none`。两个主题都用 `background-image … !important`
  加足够的特异性绕开它（QQ 2006 是三段渐变的最后一段不透明面板色；葬爱粉是斜纹重复渐变），
  所以材质开、关都能看到纸纹/蓝侧栏。用户自定义背景图时（`data-bt-bg`）主题让位，不盖用户的图。
- **1px 侧栏分界**：macOS 与 Windows 标题栏下，宿主用 `html[data-platform=darwin] .bt-leftcol{border-right:none}`
  （0,2,1）去掉侧栏右边线；主题用 `[data-left]` 把规则提到 0,3,2，重新画出 1px 粉边/蓝边。
- 以上都只改像素，不碰 `-webkit-app-region`、命中测试、`display` 或滚动容器；曲目条是页脚里的 flex 行
  （`box-sizing: border-box`、无负外边距），宽度跟着侧栏内边距走，不越过分界线。

## 换一台机器 / 给别人装

把主题文件夹整个拷进对方的 `<DSH_HOME>/ui-plugins/`，Reload，选主题即可。
不需要 Node，`theme.json` 已经是成品；只有要继续改皮肤、或替换葬爱粉的位图时才需要 `node build.mjs`。

## 许可与声明

主题的代码与 CSS 以仓库根 `LICENSE`（MIT）发布。葬爱粉的三张头像 PNG 是仓库内的原创占位图，
许可见 [`../avatars/zangai/LICENSE`](../avatars/zangai/LICENSE)。素材与商标说明见 [NOTICE.md](NOTICE.md)，
不要把第三方图片直接提交进本仓库。