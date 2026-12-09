# 本地头像变体工具

这两个脚本把自己挑选的 JPG 头像变成一款**只属于自己的**葬爱粉主题变体，并可用 DS Bot 的真实主题加载器校验。仓库只提供工具；输入图片和生成的变体仅供本机使用，不提交、不发布、不导入共享资源库。

```
integrations/ds-bot/tools/
  build-local-theme.mjs     # 生成变体：manifest.json + theme.json + ZIP
  verify-local-theme.mjs    # 校验变体：引擎发现、CSS 清洗、JPEG 上限、ZIP 层级、原主题未变
  lib/jpeg.mjs              # 零依赖 baseline JPEG 解码/编码（4:2:0）+ mimeOf
  lib/raster.mjs            # 面积平均缩图
```

产出一律落在 `integrations/ds-bot/local/`，该目录被 `integrations/ds-bot/local/.gitignore`
（内容 `*` 与 `!.gitignore`）整目录忽略：图片、CSS、ZIP、回执都不会进入 Git。

## 一、生成变体

```sh
node integrations/ds-bot/tools/build-local-theme.mjs \
  --source-dir "/path/to/your-avatars"
```

`--source-dir` 指向存放自备 JPG 的目录，脚本只读取所选图片，不写回原图，也不联网。文件以三位数编号（如 `028.jpg`），不要求编号连续，也不要求特定相册。

默认用 `028.jpg` 给主 Bot、`055.jpg` 给其他 Bot、`064.jpg` 给群聊。可以按自己的编号指定三张。

换图号：

```sh
node integrations/ds-bot/tools/build-local-theme.mjs \
  --source-dir "/path/to/your-avatars" \
  --chief 029 --bot 055 --group 064
```

其它参数：

- `--size`（默认 `176`，必须是 16 的倍数，范围 96–320）：内联头像边长。176 在 48 px 显示、
  2× 屏 96 px 下都够清晰，同时给主题 CSS 留出约 10 KiB 余量。
- `--quality`（默认 `72`，范围 40–95）：JPEG 质量，调高更清晰，CSS 更容易达到 64 KiB 上限。

脚本做的事（所以不会出现「换错一张」「换了一半」的情况）：

1. 读**构建后**的 `integrations/ds-bot/theme/zangai/theme.json` 与 `theme.src.json`，
   用三个 PNG 的字节算出它们在 CSS 里的精确 data URL；
2. 只把这 3 条原图 URL 换成新 JPEG 的 data URL；找不到任何一张原图就停止，匹配次数写入回执；
3. 保留葬爱粉**全部视觉 CSS**（纸纹、粉框、气泡、资料卡、曲目条……），只动头像；
4. 校验：JPEG 魔数、`≤119982` 字节、data URL `≤160000` 字符、CSS `≤65536` 字节、
   只允许 `data:`/`#` 的 url()、无 `@import`/`image-set()`/`src()`、无 `https?://`；
5. 写 `local/zangai-classic-avatars/{manifest.json,theme.json}`、`local/zangai-classic-avatars.zip`
   和 `local/build-receipt.json`（记录基准主题的 sha256、每张图的编号/来源 sha256/URL sha256/替换次数、
   尺寸、质量、CSS 字节数、theme.json 与 ZIP 的 sha256）。

同样的输入重复运行，输出**逐字节相同**（ZIP 用固定时间戳、deflate level 9），
所以可以随时重跑、比对 sha256。

## 二、校验变体

```sh
node integrations/ds-bot/tools/verify-local-theme.mjs
```

默认 88 项检查，全过时 `exit 0` 并打印一行摘要。它验证：

1. drop-in 目录里**只有** `manifest.json` + `theme.json`，`theme.id` 与基准主题不同
   （同 id 会互相覆盖），`light`/`dark` 各 8 个 `#rrggbb`，CSS ≤ 64 KiB；
2. 用 DS Bot 自己的 `ds-bot/src/shared/theme-css.js` 跑一遍：`themeCssLoadsRemoteFiles` 找不到任何
   远程加载、`themeCssWithoutImports` 不需要删任何东西、每条头像 URL 过 `themeCssValueFetches`
   都为「不加载」——即最终 `data:image/jpeg;base64,…` 会被清洗器**保留**而不是丢掉；
3. 3 张内联图都是真 JPEG（魔数、可解码、正方形、同尺寸、≥96 px）、字节数与 URL 长度都在
   DS Bot 头像上限内（`host/avatar.js` 的上传上限 `MAX_BYTES = 119982`、`MAX_AVATAR_IMAGE = 160000`），
   也就是这些字节同样能当上传头像用；
4. 自解析 ZIP：只有 `<id>/manifest.json` + `<id>/theme.json` 两个条目，解压内容与磁盘文件逐字节相同；
5. 回执比对：基准 `theme.json` / `theme.src.json` 的 sha256 未变（变了会提示重跑 builder），
   变体的 theme.json 与 ZIP 与回执一致，基准主题里仍内联着 `avatars/zangai/{chief,bot,group}.png`；
6. **真实引擎**：用 `DS-Bot/app/engine/ui-plugins.js` 的 `discoverUiPlugins()` 在临时目录里同时放
   `qq2006`、`zangai` 和 `zangai-classic-avatars`，必须发现 3 个主题插件（`local:qq2006`、
   `local:zangai`、`local:zangai-classic-avatars`），`kind === 'theme'`，且引擎拿到的 CSS 字符串与 theme.json 完全一致。
   整个过程在 `mkdtemp` 沙箱里进行，不碰任何 DS Bot 安装或用户数据。

## 三、装上本机 DS Bot

1. 在独立的 DS Bot 桌面客户端进入 **设置 → 插件 → 引擎插件 → 窗口界面插件 → 打开文件夹**。用客户端打开的目录，不要猜路径或使用 DSH 网页端的插件目录。
2. 解压 `zangai-classic-avatars.zip`，把里面的 `zangai-classic-avatars` 文件夹放进去。检查层级为 `ui-plugins/zangai-classic-avatars/manifest.json`，同级有 `theme.json`，不要再套一层目录。
3. 回到「窗口界面插件」点 **刷新**，再到 **设置 → 外观 → 主题** 选 **「葬爱粉 · 经典头像」**。若也安装了「葬爱粉」或「QQ 2006」，它们会并列出现。
4. 换图重建后，把新的 `theme.json` 复制进该主题目录，再刷新。不需要时先切回内置主题，再移走变体目录并刷新。已保存的 Bot／群头像不受影响。

如果只想改某一个群，右键左侧群聊 → **群设置** → 点击顶部头像上的铅笔 → **上传**或**头像库**。这张图是该群的自定义头像，优先于主题默认图，换皮肤也会保留。只有想替换所有未设头像的群的默认图时，才需要用 `--group` 重建主题。

## 四、边界与隐私

- 源头像目录**只读**：脚本只读 `xxx.jpg`，不复制、不上传、不写回。
- 变体只在 `integrations/ds-bot/local/` 里，被 `.gitignore` 整目录忽略；不要把它提交、
  不要发布到公网、不要导入共享头像库。
- 不写 Bot/群的 `avatar` 字段，不修改用户聊天与资料；主题只是「没有头像时的显示兜底」。
- 不改 `integrations/ds-bot/theme/`（主题源）、`integrations/ds-bot/avatars/`（共享头像包）
  和 `DS-Bot/`（上游 checkout）。
- 如果基准主题的 `theme.json` / `theme.src.json` 变了（例如主题作者调整了 CSS 或换了内联图），
  builder 会重新生成、verifier 会提示「基准主题变了，请重跑 builder」，不会静默产出一个混搭产物；
  CSS 若因新图超 64 KiB，脚本会直接失败并建议降 `--size` 或 `--quality`。

在外观设置选中 **「葬爱粉 · 经典头像」** 后，可以确认主 Bot、其他 Bot 和未设头像的群显示了指定的图片。用 `local/build-receipt.json` 的编号与 SHA-256 复核所选文件；包含自备头像的截图也不要随仓库发布。