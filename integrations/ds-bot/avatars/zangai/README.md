# 葬爱粉 · 主题头像（3 款）

「葬爱粉」皮肤（`qq2008-zangai-pink`）配的三张**原创**像素头像：主 Bot 一张、其他 Bot 一张、
群聊一张。都是 320×320 的 8-bit 索引色 PNG，单张不到 1 KB，离线可用。

用途是**主题的显示兜底**：某个 Bot 或某个群还没设头像时，皮肤可以显示这三张里对应的那张，
让新建的 Bot 一眼是"葬爱粉里的人"。它不读取、也不改写任何用户头像——真要换头像，仍然走
DS Bot 自己的形象编辑器或工具（见下文）。

刻意不去复制、抓取或分发任何腾讯原图与标识，只用 2000 年代那种"低分辨率小人头像"的语言：
粉长直发、斜刘海遮一眼、金色五角星发卡、深紫底加一圈内框。

## 三张图

| 文件 | 给谁 | 长什么样 | 配色 | 字节数 |
| --- | --- | --- | --- | --- |
| [`chief.png`](chief.png) | 主 Bot | 粉长直发垂到肩上，斜刘海从左压到右、盖住一只眼，只露右眼（浓眼线 + 外挑眼尾），左鬓角顺着脸边落到下颌；头顶偏左一枚金色五角星；深紫衣领、粉色领口线 | 14 色 | 834 B |
| [`bot.png`](bot.png) | 其他 Bot | 同款画风但反过来：冰蓝短发（齐下颌）、斜刘海从右压到左、露左眼；头顶偏右一枚紫色菱形星，锁骨处一点紫、衣角一颗紫星；藏青底 | 14 色 | 830 B |
| [`group.png`](group.png) | 群聊 | 两只叠放的对话气泡：左下亮粉在前（内含一颗金色五角星），右上暗紫在后，两个尾巴一左一右；没有脸，一眼是"聊天的地方" | 9 色 | 721 B |

主 Bot 与普通 Bot **主色不同**（暖粉紫 vs 冷藏青），缩略成一团也分得出来；群标不画人，
避免看起来像"第四个人"。

## 先用眼睛验收

双击 [`preview.html`](preview.html)（离线，只用包内相对路径）——左边是 320 px 原图，
右边直接是 36 px 与 24 px 的实际观感。

也可以直接看这几张：

- [`thumb/chief-24.png`](thumb/chief-24.png) / [`thumb/chief-36.png`](thumb/chief-36.png)
- [`thumb/bot-24.png`](thumb/bot-24.png) / [`thumb/bot-36.png`](thumb/bot-36.png)
- [`thumb/group-24.png`](thumb/group-24.png) / [`thumb/group-36.png`](thumb/group-36.png)

24 px 下丢的只是眼线和腮红，**发型剪影 + 那颗金色／紫色星 + 底色**还在，三张互不混淆——这是
按缩略图倒推着画的：星做成 9 格或 5 格的实心块，留 1–2 px 背景边距，颜色控制在 9–14 色。

## 为什么是 320×320 索引色

- 手写的 **32×32 逻辑网格**像素画，`SCALE = 10` 整数放大成 320×320，输出 8-bit 索引色 PNG
  （不是缩放出来的位图，也没有 alpha 通道）；
- DS Bot 客户端在上传时会把图居中裁方并缩到 160×160（`DS-Bot/ds-bot/src/client/avatar-library.js`
  的 `avatarImage()`），320 到 160 正好是**整数 2:1**，像素格不会被切掉半格；
- 单张不到 1 KB，离 DS Bot 的字节上限（约 120 KB）差两个数量级。

## 怎么用

### A. 作为皮肤的默认显示兜底（不写用户数据）

皮肤侧只做"没有头像时显示什么"：把对应文件的字节转成 `data:image/png;base64,…` 内联，
挂到 Bot / 群头像缺失时的位置上即可。

```js
// 读字节、拼 data URL，再交给 DS Bot 的校验确认一遍（可选但推荐）
const bytes = await readFile('integrations/ds-bot/avatars/zangai/chief.png')
const dataUrl = `data:image/png;base64,${bytes.toString('base64')}`
```

两点要注意：

- 这是**显示**用的兜底，别把它写进任何 Bot 或群的 `avatar` 字段——那等于替用户改头像；
- 仓库构建对 `lib/client.js` 有一条"零位图"检查（`scripts/build.mjs`：出现
  `data:image/png;base64,` 字面量就 throw）。所以内联要么放在 `integrations/` 侧的资源里、
  在运行时拼接，要么干脆只用上面的本地路径方式，别往 `lib/client.js` 里贴字面量。
- 仓库里还有一条可选链路：`src/runtime.js:128` 会尝试 `/dsh-y2k-themes/assets.json` 里的
  `avatars` / `rowAvatars`（拿不到就用主题自带的字符头像）。这套 PNG 是它的离线替代品，
  不依赖任何网络资源。

### B. 手动给 Bot 和群分别换上（界面里点）

Bot 头像和群头像共用**同一个**形象编辑器，但入口和页签不同：

1. **先导入头像库**：打开任意 Bot 的**形象编辑** → **头像库** 页签 → **导入照片**，一次选中
   这三张（库按图片字节的 sha256 去重，重复导入只会提示「有 N 张照片已经在头像库里」；
   照片名取文件名，`chief.png` / `bot.png` / `group.png` 直接可认）；
2. **给 Bot 选**：Bot → **形象编辑** → **头像库** → 点缩略图（点下去那一刻才写入这个 Bot 的
   `avatar.image`）。想回到默认形象用 **恢复默认**；
3. **给群选**：群设置 → **编辑群聊头像** → 同一个编辑器（群只有 **上传** 和 **头像库** 两页）→
   点缩略图。

库是共享的，不区分用途：`chief.png` 给主 Bot、`bot.png` 给其他 Bot、`group.png` 给群，只是
约定；三张对 Bot 和群都成立，因为它们过的是同一道校验。

### C. 交给 Agent 用工具设置

`create_bot` / `update_bot` / `create_group` / `update_group` 的 `avatar` 参数都接受**本地
图片路径**，四个工具走同一个 `readAvatar`（`DS-Bot/ds-bot/src/host/tools.js:240` 的
`readPhoto`），宿主原样保存、不重新编码：

```js
update_bot({ bot: '主 Bot 的名称', avatar: 'integrations/ds-bot/avatars/zangai/chief.png' })
update_group({ group: '群的名称', avatar: 'integrations/ds-bot/avatars/zangai/group.png' })
```

`http(s)` 链接会被明确拒绝，宿主不会替你抓外链。

## 尺寸与限制（对着 DS Bot 的真实代码）

| 关口 | 值 | 出处 |
| --- | --- | --- |
| `avatar.image` 的 data URL 上限 | 160 000 字符 | `DS-Bot/ds-bot/src/host/constants.js` `MAX_AVATAR_IMAGE` |
| 原始图片字节上限 | 119 982 B | `DS-Bot/ds-bot/src/host/avatar.js` 由上面那条算出 |
| 认的格式 | PNG / JPEG / WebP / GIF，按魔数识别 | `mimeOf()` |
| 界面里上传时的处理 | 居中裁方 → 160×160 → WebP（放不下再退 PNG） | `DS-Bot/ds-bot/src/client/avatar-library.js` `avatarImage()` |
| 本包单张 | 721–834 B（data URL 约 1.1 K 字符） | `manifest.json` |

## 这些图怎么来的

- [`generate.mjs`](generate.mjs) 是零依赖生成器：PNG 编码器（CRC32 + `zlib.deflateSync`）写在
  里面，不需要任何图像库，也不联网；
- 画法分四层：头发大椭圆 → 用脸把中间"挖"回来 → 斜刘海压在脸上 → 肩和垂下来的发绺。
  调构图时用 `node generate.mjs --map` 打 ASCII 色号图，比看图快；
- `node generate.mjs` 重建三张 PNG、六张 24/36 px 缩略图、`manifest.json`（含 sha256）与
  `preview.html`，逐字节可复现；
- 配色取自主题自己的 `src/palettes.js`（`qq2008-zangai-pink`）：强调色 `#ff2e93` 一族、
  深紫 `#130c18`/`#59254c`、浅粉肤 `#ffe3ee`、金色 `#ffe94a`。

**原创声明**：没有使用任何腾讯原图、图标、标识或字体，没有抓取或下载图片，本目录不含任何
外部链接；风格上只是致敬 2000 年代那种"低分辨率小人头像"的观感。

## 验证

```bash
node integrations/ds-bot/avatars/zangai/verify.mjs
```

它对着 `DS-Bot` checkout 里的真实代码做这些事（不启动 App）：

1. 三张 PNG 的结构：320×320、8-bit、索引色（colour type 3）、非隔行、不透明；每个 chunk 的
   CRC 正确；没有 tRNS / tEXt / tIME 之类多余块；体积与 sha256 与 `manifest.json` 一致；
   再把图解回像素，确认**每 10×10 格是一整块纯色**（即 32 网格原样放大 10 倍），色板条目数
   也对得上；
2. 把每张喂给 DS Bot 自己的 `readAvatar`，确认能读成 `data:image/png;base64,…`、长度在
   `MAX_AVATAR_IMAGE` 以内、`avatarBytes` 取回的字节与原文件一致、`cleanAvatarImage` 不改写它；
   并确认 `create_bot` / `update_bot` / `create_group` / `update_group` 四个工具都走
   `readPhoto`/`readAvatar`（**Bot 与群共用这一道校验**）；
3. 三张彼此可区分：主 Bot 与普通 Bot 的底色、冷暖不同；主 Bot 与群标都带主题强调色附近的
   颜色；三张 sha256 不同（导入头像库时不会并成一张）；
4. 把三张**真的导入一次头像库**（`host/avatar-library.js`，写进临时目录、跑完就删）：三张全部
   导入、`index.json` 与 `files/<sha256>.png` 落地、同一批再导一次全是「已在库中」、列表里每张
   回来都还能过 `cleanAvatarImage`——这就是界面上「导入照片」走的那条路；
5. **原头像包没被动过**：`../manifest.json` 里那 16 张的 sha256 全部未变，父包的 README/LICENSE
   还在；
6. 本目录的 `preview.html` 与这份 README 不含任何外链，页面里的相对路径都真实存在。

## 这个包不会做的事

- **不会自动替换任何现有头像**：只有你在编辑器里点了缩略图，或明确让 Agent 调工具，才会写进
  某个 Bot 或某个群；
- **不污染头像库**：导入的只是三张普通条目，随时可以 **从头像库移除这张照片**；
- **不碰 DS Bot 上游、已安装应用、`~/.dsh` 和用户数据**：整个目录就是三张 PNG、几张缩略图
  和几个脚本。

## 许可

素材以 **CC0-1.0** 释出（见 [LICENSE](LICENSE)）：可以商用、修改、再分发，不需要署名。
仓库里的代码仍然走根目录的 MIT。