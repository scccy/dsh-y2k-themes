# DS Bot 原创像素头像包

16 张 320×320 的**原创**像素头像：12 款给 Bot，4 款给群聊。全部是自己画的索引色 PNG，
单张 634–797 B，整套 11.7 KB，离线可用——直接上传到 DS Bot 的**头像库**，或者作为本地文件
交给设置头像的工具。

刻意不去复制、抓取或分发任何腾讯原图与标识，只用 2000 年代 QQ 默认头像那套语言：方格底、
像素描边、腮红、兜帽和猫耳。

这个包放在 `integrations/` 下、按需手动导入，而不是打进插件包里：仓库的构建对
`lib/client.js` 有一条"零位图"检查（`scripts/build.mjs`），头像作为独立文件既守住了那条规矩，
也方便你挑、换、删。

## 包里有什么

| 路径 | 内容 |
| --- | --- |
| `bot/` | 12 张 Bot 头像 `bot-01-aju.png` … `bot-12-cloud.png` |
| `group/` | 4 张群聊头像 `group-01-squad.png` … `group-04-cafe.png` |
| `preview/index.html` | 离线预览页，双击就能看，只用包内相对路径 |
| `preview/bot-sheet.png` | 12 款拼一张（4×3，每格 160 px） |
| `preview/group-sheet.png` | 4 款拼一张（4×1） |
| `manifest.json` | 清单：id、名称、说明、文件、像素、配色数、字节数、sha256 |
| `generate.mjs` | 零依赖生成器，重跑可逐字节重建全部 PNG |
| `verify.mjs` | 用 DS Bot 自己的代码校验这个包 |
| `LICENSE` | CC0-1.0 |

**Bot 头像**：阿橘 A-Ju（橘猫耳）、蓝鲸 Whale（鲸鱼兜帽）、莓莓 Berry（玫红波波头）、
菌菌 Mush（蘑菇帽）、眼镜 Glasses（方框镜）、星星 Star（兜帽 + 勋章）、小龙 Dino（恐龙兜帽）、
奶糖 Toffee（兔耳）、电波 Radio（方块机器人）、夜猫 Night（月牙夜空）、
柿子 Persimmon（短发耳机）、云朵 Cloud（云朵卷发）。

**群聊头像**：群聊小队 Squad（两只对话气泡）、像素电台 Pixel FM（双喇叭录音机）、
银河公会 Guild（盾形徽章）、网吧包间 Cyber Café（CRT 显示器 + 像素心）。

## 先用眼睛验收

打开 [`preview/index.html`](preview/index.html)（双击即可，不联网），或直接看两张拼图
`preview/bot-sheet.png`、`preview/group-sheet.png`。

## 怎么分别给 Bot 和群换上

DS Bot 里 Bot 头像和群头像共用**同一个**形象编辑器，但入口和页签不一样，所以分两步说。

### 路线 A：在界面里点（不需要 Agent）

**1. 先把整包批量导进头像库**（一次到位，之后两台面都能挑）

1. 打开任意一个 Bot 头像 → **形象编辑**；
2. 切到 **头像库** 页签 → 点 **导入照片**；
3. 可先选 `bot/` 里的 12 张，再导入 `group/` 里的 4 张；也可以把 PNG 放进同一个临时文件夹，一次全选。
4. 一次全选时，客户端会把 16 张放在同一批请求里，首次导入成功会提示 **已导入 16 张照片**。

几个细节值得知道：

- 库里**按图片字节的 sha256 去重**，同一张再导只会提示「有 N 张照片已经在头像库里」，不会重复占位；
- 库里的照片名取**文件名**（缩略图悬停可见），所以直接用包里的 `bot-01-aju.png` 之类命名就好认；
- 头像库**每页 24 张**，整套 16 张一屏放得下，不用点「显示更多照片」。

**2. 给某个 Bot 选一张**

Bot 头像 → **形象编辑** → **头像库** → 点缩略图。点下去那一刻才写入这个 Bot 自己的
`avatar.image`；之前它什么都不会改。想回到 Bot 的默认形象，用同一个编辑器右上角的 **恢复默认**；
只想去掉照片，用 **移除照片**。

**3. 给某个群选一张**

群设置 → **编辑群聊头像** → 同一个编辑器，但群只有 **上传** 和 **头像库** 两个页签
（没有 Bot 那页默认形象可选）。在 **头像库** 里点缩略图即可，`group/` 那 4 张和 Bot 头像
一样在库里并列，想用哪张都行；右上角 **恢复默认** 会把照片去掉，换回默认群头像。

要么第一张图给 Bot、第三张给群，要么反过来——库是共享的，不区分用途。

### 路线 B：交给 Agent 用工具设置（批量/无人值守）

`create_bot` / `update_bot` 和 `create_group` / `update_group` 的 `avatar` 参数都接受
**本地图片路径**，四个工具走同一个校验 `readAvatar`，所以同一张 PNG 对 Bot 和群都成立：

```js
// 路径需位于 Agent 可读取的工作目录，或改成可访问的本地绝对路径。
update_bot({ bot: 'Bot 当前名称', avatar: 'integrations/ds-bot/avatars/bot/bot-05-glasses.png' })
update_group({ group: '群聊的准确名称', avatar: 'integrations/ds-bot/avatars/group/group-01-squad.png' })
```

这条路是**原样保存**这批 PNG（宿主不重新编码，不缩放）；传 `http(s)` 链接会被明确拒绝，
宿主不会替你抓外链。

## 尺寸与限制（对着 DS Bot 的真实代码）

| 关口 | 值 | 出处 |
| --- | --- | --- |
| 存进 `avatar.image` 的 data URL 上限 | 160 000 字符 | `DS-Bot/ds-bot/src/host/constants.js` `MAX_AVATAR_IMAGE` |
| 原始图片字节上限 | 约 120 KB（119 982 B） | `DS-Bot/ds-bot/src/host/avatar.js` 由上面那条算出 |
| 认的格式 | PNG / JPEG / WebP / GIF，按**魔数**识别，不看扩展名 | `mimeOf()` |
| 界面里上传时客户端做的处理 | 居中裁方 → 160×160 → WebP q0.9/0.75/0.6（放不下再退 PNG） | `DS-Bot/ds-bot/src/client/avatar-library.js` `avatarImage()` |
| 头像库一次导入 | 每批 20 张 | `CHUNK = 20` |
| 头像库总量 / 每页 | 500 张 / 24 张 | `MAX_PHOTOS = 500`、`PAGE = 24` |

所以本包就按 320×320 出图：客户端裁成 160×160 时正好是**整数 2:1**，像素格不会被切到半格，
缩完仍然对得齐。单张最大 797 B，不到 120 KB 上限的 1%。

头像库存哪儿：`<DSH_HOME>/bot/avatars/index.json` 加 `files/<sha256>.<ext>`——同一张图只存
一份。桌面端用自己的 `DSH_HOME`，所以桌面端的头像库是桌面端那一份。

## 这些图怎么来的

- 手写的 **32×32 逻辑网格**像素画，`SCALE = 10` 放大成 320×320，输出 **8-bit 索引色 PNG**
  （色板 5–13 色），不是缩放出来的位图；
- 每款一套独立调色板，同一套像素零件（脸、眼、腮红、刘海、兜帽/耳朵、肩膀）配不同配色与配饰；
- `node generate.mjs` 重跑会重建 16 张 PNG、两张拼图和 `manifest.json`（含 sha256）与
  `preview/index.html`，逐字节可复现；
- 全程零依赖：PNG 编码器（CRC32 + `zlib.deflateSync`）写在 `generate.mjs` 里，不需要任何
  图像库，也不需要联网。

**原创声明**：没有使用任何腾讯原图、图标、标识或字体，没有抓取或下载图片，包里没有任何外部
链接；风格上只是致敬 2000 年代那种"低分辨率小人头像"的观感。

## 验证

```bash
node integrations/ds-bot/avatars/verify.mjs
```

它做这些事（对着 `DS-Bot` checkout 里的真实代码，不启动 App）：

1. 每张 PNG 的结构：320×320、8-bit、索引色（colour type 3）、非隔行、不透明，体积与
   sha256 与 `manifest.json` 完全一致（否则说明有人手改了图，该重跑 `generate.mjs`）；
   再把图解回像素，确认每 10×10 格是一整块纯色——缩到 160×160 时不会出现半格糊边，
   色板条目数也和 `manifest.json` 的配色数对得上；
2. 把每张图喂给 DS Bot 自己的 `readAvatar`，确认能读成 `data:image/png;base64,…` 并且
   长度在 `MAX_AVATAR_IMAGE` 以内，取回来的字节和原文件一致（**Bot 与群共用这一个校验**）；
3. 确认 `create_bot` / `update_bot` / `create_group` / `update_group` 四个工具都走
   `readAvatar`；再把整个包**真的导入一次**头像库（`host/avatar-library.js`，写进临时目录，
   跑完就删）：16 张全部导入、`index.json` 与 `files/<sha256>.png` 都落地、名字不重复、
   同一包再导一次全是「已在库中」，一页就能列全 16 张，而且每张回来都能通过头像字段自己的
   校验 `cleanAvatarImage`——Bot 和群用的是同一个字段；
4. 两张拼图的尺寸与 `generate.mjs` 的画法对得上；
5. 包内文件（README、LICENSE、预览页、两个脚本、manifest）不带任何外链或远程图片，
   页面里出现的相对路径都真实存在。

`DS_BOT_REPO=/path/to/DS-Bot` 可以指向别的 checkout。

## 这个包不会做的事

- **不会自动替换任何现有头像**：只有你点了缩略图，或明确让 Agent 调工具，才会写进某个 Bot
  或某个群；
- **不污染头像库**：只是把 16 张图作为库里的普通条目，可以随时 **从头像库移除这张照片**；
  删除条目不影响已经用了它的 Bot（Bot 存了自己的副本）；
- **不碰 DS Bot 上游、已安装应用、`~/.dsh` 和用户数据**：整个包就是这一堆 PNG 加几个脚本。

## 许可

素材以 **CC0-1.0** 释出（见 [LICENSE](LICENSE)）：可以商用、修改、再分发，不需要署名。
仓库里的代码仍然走根目录的 MIT。