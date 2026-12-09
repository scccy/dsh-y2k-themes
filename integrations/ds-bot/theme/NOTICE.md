# NOTICE · 版权、来源与商标

本目录（`integrations/ds-bot/theme/`）是 `dsh-y2k-themes` 仓库的一部分，随仓库根
[`LICENSE`](../../../LICENSE)（MIT，Copyright (c) 2026 y2k-agent-themes contributors）发布。

## 代码与样式

- `qq2006/` 与 `zangai/` 下的 `theme.css`、`theme.src.json`、`manifest.json`，以及
  `lib.mjs`、`build.mjs`、`verify.mjs`：
  本项目的原创作品，MIT。
- 配色与几何（标题栏渐变、金色选中条、方头像框、输入区硬边框）由本项目自己的
  [`src/palettes.js`](../../../src/palettes.js)（MIT，同一仓库）手工改写为 DS Bot 主题 token，
  没有复制任何第三方代码。
- `build.mjs` / `verify.mjs` 只按 DS Bot 的公开插件契约做校验；`verify.mjs` 在运行时
  `import` 本机 DS Bot 仓库里的 `app/engine/ui-plugins.js`（Apache-2.0，DeepSeek）用于发现插件，
  不复制、不再分发其代码。

## 不含第三方素材

- `qq2006/` 里**没有任何图片、图标、字体或音频**：CSS 中的装饰全部是渐变、纯色、边框、圆角与阴影，
  没有 `url()`、`@import` 或 `image-set()`（`verify.mjs` 会拒绝这些写法）。
- `zangai/` 的 `theme.json` 内联了 **3 张 PNG**（Main Bot 资料卡、Bot 兜底、群兜底），来自本仓库
  [`integrations/ds-bot/avatars/zangai/`](../avatars/zangai)，是以 CC0 1.0 发布的
  **原创像素头像**，说明见该目录的 [`LICENSE`](../avatars/zangai/LICENSE)。构建时转成 `data:` URI，
  运行时不读文件、不联网。替换成自己的图只需改 `theme.src.json` 的 `assets`；**不要把来源不明的网图提交进本仓库**。
- 没有腾讯（Tencent）的位图头像、等级图标、表情、界面截图或字体文件；也没有从任何网站抓取的素材。
- 字体只写系统字体栈：`Tahoma → PingFang SC → Microsoft YaHei → Hiragino Sans GB`，不附带字体文件。
- 葬爱粉的资料卡签名 `[寫完 Skill 就忘記妳]`、曲目条文字 `许嵩 - 玫瑰花的葬礼` 是**静态装饰文字**，
  不含歌词、不含音频、不会播放任何东西；歌名与歌手名仅作年代氛围的描述性引用，权利归其各自权利人。
- 仓库根 README 提到的 `npm run hydrate`（在本机下载并校验 QQ2008 头像素材）是 Web 皮肤的可选功能，
  **与本桌面主题无关**；本主题不读取、不打包那些素材。

## 商标

- “QQ”“QQ 2006”是腾讯控股有限公司的商标。这里仅用于**描述**一款非官方、非商业的怀旧重制主题，
  不代表腾讯，也未获腾讯背书或授权。
- “DeepSeek”“DeepSeek Harness”“DS Bot”归其各自权利人所有；本主题是第三方插件，不是 DS Bot 官方组件。
- 如果你再分发本主题，请保留本 NOTICE 与上述商标说明。

## 免责

主题只改颜色、边框、圆角与字体等外观，不改 DS Bot 的任何行为、权限、数据或安全界面。
按 MIT 许可“as is”提供，不附带任何担保。