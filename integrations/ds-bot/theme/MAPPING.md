# 映射：旧皮肤调色板 → DS Bot 桌面主题

这份映射说明两件事：

1. 现有 Web 皮肤 `src/palettes.js` 里的 QQ2006 调色板，是怎么落到 DS Bot 主题的 8 个颜色槽和 `--bt-*` 变量上的；
2. 以后再移植 QQ2007 / QQ2008 / 葬爱……时，哪些要换、哪些不用动。

## 1. 主题的 8 个颜色槽

`theme.src.json` 的 `light` / `dark` 各只能有这 8 个键（DS Bot 引擎校验，多一个少一个都会拒绝加载）：

| 键 | 宿主变量 | 在界面上管什么 |
| --- | --- | --- |
| `bg` | `--bt-main` | 聊天区底色、`.dsb-main` |
| `sidebar` | `--bt-sidebar` | 左侧会话栏底色 |
| `bubble` | `--bt-bubble` | 收到的消息气泡底色 |
| `card` | `--bt-card` | 菜单、卡片、设置页、浮层等“浮起来”的表面 |
| `text` | `--bt-ink` | 主文字；同时推导 `--bt-ink-2`（60%）、`--bt-ink-3`（36%）、`--bt-line`（8%）、`--bt-line-2`（15%） |
| `user` | `--bt-user` | 自己发的气泡底色 |
| `userText` | `--bt-user-ink` | 自己气泡里的文字色（宿主会自动算输入按钮上的对比色） |
| `accent` | `--bt-accent` | 链接、选中、发送键、焦点环；文字压在上面的颜色由宿主按对比度自动选白或近黑 |

`theme.css` 在此之上补一批宿主没覆盖的 token（`--bt-hover`、`--bt-active`、`--bt-line`、`--bt-tag-*`、
`--bt-glass-*`、`--bt-card-shadow`、`--bt-dialog-shadow`、`--bt-btn-shadow`、`--bt-font`），
以及 QQ 自己的 `--qq-*` 变量（描边、金色选中条、圆角基数）。装饰只用渐变/纯色/边框/阴影/圆角。

## 2. QQ2006 调色板逐项映射

来源：`src/palettes.js` 的 `qq2006`（浅色）；括号里是本主题实际落到的值（有微调，原因写在备注）。

| 旧调色板键 | 旧值 | 落到 | 备注 |
| --- | --- | --- | --- |
| `title-bg` | `linear-gradient(… #73a7db → #5eb0f5)` | `.dsb-head .bt-pill` 的蓝色渐变 | 中段压深到 `#1a6dbb`，保证白字 ≥ 4.6:1 |
| `frame` | `#4f9ae8` | `--qq-frame`：侧栏右边框、弹层描边 | |
| `frame`（深） | — | `--qq-frame-deep` `#154692`：标题胶囊 1px 边 | |
| `paper` | `#ffffff` | `bubble` = `#ffffff`，`card` = `#ffffff` | |
| `paper-border` | `#356faf` | 不用作气泡边（改用更浅的 `--qq-line`），保留在金色条的对比里 | 1px `#356faf` 在 2026 的屏幕上太重 |
| `text` | `#000000` | `text` = `#0d1b28` | 纯黑在深色模式里不通用；统一成近黑蓝 |
| `muted` | `#5a6f87` | `--qq-muted` = `#4a6480`（`.bt-row-preview`、`.bt-time-sep`） | 压深以过 5.7:1 |
| `side-bg` | `#f4faff` | `sidebar` = `#f2f9ff` | |
| `side-border` | `#5b9ae0` | `--qq-line-strong`：头像描边、输入悬停边 | |
| `group-bg` / `group-border` / `group-fg` | 渐变 / `#8cb8ea` / `#071e81` | `.bt-sec-head`（分组标题） | 只上字色 + 悬停底，保留宿主的计数/堆叠头像 |
| `row-hover-bg` | `#d9ecff` | `--bt-hover` = `#dcefff`；`.bt-row:hover` | |
| `sel-bg` / `sel-border` / `sel-fg` | `#ffeaa8→#ffd45e` / `#e59a1a` / `#3a2600` | `--qq-gold-1/2`、`--qq-gold-line`、`--qq-gold-ink`；`.bt-row[aria-current=page]` | 整套金色选中条原样保留，这是 2006 最认得出的一处 |
| `input-bg` / `input-border` | `#ffffff` / `#7f9db9` | `[data-bt-composer]` 的背景 / 边框 | 用 `!important` 盖掉宿主的玻璃卡（宿主本身也是 `!important`） |
| `btn-bg` / `btn-border` | `#ffffff→#9fd4ff` / `#00558e` | `.dsb-send` 渐变 + 边 | |
| `menu-bg` / `menu-border` | `#ffffff` / `#0a56b8` | `.bt-menu` / `.dsb-menu` | 旧值偏艳，取 `--qq-line-strong` 的蓝 |
| `code-bg` / `code-border` | `#f3f9ff` / `#9cc4f0` | **不映射** | 宿主代码块由 `--bt-ink` 混合推导；硬套会在自己气泡（浅蓝底）里失去对比度 |
| `icon` / `acc` | `#1f6fd2` / `#2182da` | `accent` = `#1f6fd2` | 取更深的那个，链接在白色气泡上 4.9:1 |
| `avatar-ring` | `#5b9ae0` | 头像 `box-shadow` 描边 | 外加 1px 白内圈 + 1px 投影，形成 2006 的方头像框 |
| `radius` | `3px` | `--qq-r: calc(6px * var(--bt-r,1))`；列表 4px、气泡 6px | 用 `--bt-r` 让 Appearance 的圆角设置仍然有效 |
| `infobar-bg` / `infobar-border` / `infobar-fg` | 渐变 / `#84a6c6` / `#071e81` | `.bt-time-sep` 时间分隔小标签 | |

深色档不是取反：`palettes.js` 的 `qq2006` 深色（`#0b2347 / #0f1f38 / #dbe6f5`）被重新排成
`bg #0e1626`、`sidebar #0c1830`、`bubble #16233c`、`card #12203a`，金色选中条换成深蓝
`#2a5da8 → #1d4f8f`，气泡文字 `#dbe6f5`（14.3:1）。

## 3. 葬爱粉：团队模式的装饰主题

`src/palettes.js` 里的 `qq2008-zangai-pink` 是**另一套结构**的皮肤：它画的是团队模式的左侧栏
（`.bt-leftcol`，不是 Classic Agent 的 `.dsb-side`），并且带资料卡、曲目条和默认头像位图。

### 3.1 颜色槽（`zangai/theme.src.json`）

| 槽 | 浅色 | 深色 | 说明 |
| --- | --- | --- | --- |
| `bg` | `#fffafd` | `#100b14` | 聊天纸张；粉纸纹用 `repeating-linear-gradient` 叠在 `.dsb-main` 上 |
| `sidebar` | `#f9e8f3` | `#180f1f` | `.bt-leftcol` 底色 |
| `bubble` | `#fffafd` | `#1d1226` | 收到的气泡 |
| `card` | `#fffafd` | `#1d1226` | 菜单 / 卡片 / 设置 |
| `text` | `#2b1233` | `#efe2f5` | 主文字（深紫黑 / 浅粉白） |
| `user` | `#f7c9e4` | `#4b1544` | 自己的气泡 |
| `userText` | `#4a0e3a` | `#ffd9ee` | 自己气泡里的字 |
| `accent` | `#c4147a` | `#ff2e93` | 链接、选中、发送键 |

### 3.2 调色板逐项映射

| 旧键 | 落到 |
| --- | --- |
| `title-bg` / `title-fg` / `title-border` / `title-hi` | `.bt-pill` 的粉色渐变、字色、深边、内高光（深色档换深紫） |
| `frame` / `paper` / `paper-border` | `--zz-frame-deep`、纸张底、`.bt-bubble` 的粉边 |
| `paper-deco` | `.dsb-main` / `.bt-leftcol` / `.bt-side` 的 45° 细纹，`body:not([data-bt-bg])` 时才画 |
| `text` / `muted` | `--bt-ink` 系 / `--zz-muted`（`.bt-row-preview`、时间戳） |
| `side-bg` / `side-border` | `.bt-leftcol` 底色 / 右边框 |
| `group-bg` / `group-fg` | `.bt-sec-head` 分组标题 |
| `row-hover` / `sel-bg` / `sel-border` / `sel-fg` | `.bt-row:hover` / `[aria-current=page]` 的粉色渐变、边、字 |
| `strip-bg` / `strip-fg` | 资料卡的 `☾ ✦ ☾ ✦ ☾` 行与曲目条的 `--zz-strip-*` |
| `input-bg` / `input-border` | `[data-bt-composer]`（`!important` 盖玻璃卡） |
| `btn-primary` | `.dsb-send` 的粉色三段渐变 |
| `menu-bg` / `menu-border` | 菜单、卡片、设置页描边 |
| `icon` / `acc` | `accent`（`#c4147a` / `#ff2e93`） |
| `avatar-ring` | 头像双层粉描边 |
| `infobar-bg` / `infobar-border` / `infobar-fg` | 金色只读曲目条（`--zz-gold-*`） |

### 3.3 装饰与位图（`decor: true`）

普通主题被禁止 `content:` 与 `display`；`theme.src.json` 里声明 `"decor": true` 后允许：

- 用 `::before` / `::after` 的 `content` 画字符装饰（资料卡等级行、签名行、曲目条文字）。
  曲目条是 `.bt-leftcol-foot::before` 的一个 flex 行（`flex:1 0 100%`，父级 `flex-wrap:wrap`），
  不 `position:absolute`、不浮在聊天上、不挡点击。
- 用 `display:grid` 把 `.bt-tile` 排成资料卡（`grid-template-columns:48px minmax(0,1fr)`，
  `grid-template-rows:24px 24px auto auto`，areas `"ava name" "ava chip" "lvl lvl" "sign sign"`）。
- **仍然禁止** `display:none`（不许藏宿主元素）、`position` / `z-index` / `pointer-events` / `visibility` /
  `app-region`，也禁止命中 `.dsb-band`。`verify.mjs` 会逐条拒绝。

位图走 `theme.src.json` 的 `assets`，路径**相对主题文件夹**且必须留在 `integrations/ds-bot/` 内：

```json
"assets": { "chief": "../../avatars/zangai/chief.png", "bot": "../../avatars/zangai/bot.png", "group": "../../avatars/zangai/group.png" }
```

CSS 里写 `url("asset:chief")`，构建时转成 `data:image/png;base64,…`；只允许 `.png` / `.webp`，
不允许绝对路径、`..` 逃出 `integrations/ds-bot`、或远程 URL。当前成品里有 **3 张图、4 处引用**
（`asset:bot` 用在兜底和空群两处），构建后 css 23 KB，远低于 64 KB 上限。

头像替换的作用域（这是语义边界，不是审美）：只替换**侧栏 / 聊天区 / 标题胶囊**里的默认头像，
头像编辑器和设置页保持宿主原样；群头像只在真实群行、群标题、群消息头部的 `.bt-cluster` 上替换，
不看群成员是否上传了照片；Main Bot 只在 `.bt-tile` 和带 `.bt-badge-main` 徽标的外层 mark 上换图。

## 4. 再移植一套皮肤（以 QQ2008 为例）

1. 复制文件夹：

   ```bash
   cd integrations/ds-bot/theme
   cp -R qq2006 qq2008
   ```

2. 改 `qq2008/theme.src.json` 的 `id` / `label` / 8 色（`id` 必须 `/^[a-z][\w-]{0,31}$/`，且全局唯一；
   它会变成宿主里的 `local:qq2008`）。
3. 改 `qq2008/theme.css` 里 `--qq-*` 与 `--bt-*` 的值；选择器通常**一行都不用动**——它们描述的是
   “会话行 / 标题 / 气泡 / 输入区 / 头像框”这些结构，不是某一年的颜色。要换标题栏渐变，只改
   `.dsb-head .bt-pill` 的 `background` 与深色档即可。
   如果新皮肤也带资料卡 / 字符装饰 / 位图，就从 `zangai/` 复制，并在 `theme.src.json` 里保留
   `"decor": true` 与自己的 `assets`；装饰的边界见 §3.3。
4. 生成并校验：

   ```bash
   node build.mjs --theme qq2008
   node verify.mjs --theme qq2008
   ```

5. 安装（和 qq2006 一样，只是文件夹名不同）：

   ```bash
   DSH_HOME="${DSH_HOME:-$HOME/.ds-bot}"
   cp -R qq2008 "$DSH_HOME/ui-plugins/qq2008"
   ```

   然后 **设置 → Plugins → Window plugins → Reload**，在 **Appearance → Theme** 里选它。

### 命名与共存

- 两个主题是**两个独立 drop-in 文件夹**，各自一个 `manifest.json`；引擎按文件夹扫描，互不覆盖。
- 主题 id 不能和内置的 `deepseek / mono / paper / moonlight / fei` 冲突。
- 同一个文件夹同时只能有一个主题（`manifest.json` 的 `theme` 指向一个 `theme.json`）；
  要在一个插件里带多套，得走 `dsBot.ui` 的 bundle 形式（`{ "theme": "./theme.json" }` 只支持一个）。

### 打包成 profile bundle（可选）

如果以后要随 npm 包分发，而不是手动拷文件夹：在该包 `package.json` 里声明

```json
{
  "name": "my-y2k-themes",
  "dsBot": { "ui": { "theme": "./ui/qq2006.json" } }
}
```

再把 `theme.json` 放到对应路径、在 profile 里启用该 bundle。DS Bot 只在 bundle **已启用**且文件齐全时
才加载它的 `dsBot.ui`；主题 id 仍然是同一个契约（8 色 + css 字符串 + 64KB）。对本仓库来说，
drop-in 文件夹更简单，也不要求在 DS Bot 里安装任何包。