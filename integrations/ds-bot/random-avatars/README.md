# 随机头像 · Random avatars for DS Bot

独立于皮肤的本机插件。开启后，从原来的「＋」新建普通 Bot 或群聊即可；不另加一个创建入口。插件第一次看见这类新对象时，如果没有图片，会从本地图池选一张，保存为真正的头像，不是 CSS 装饰。名称留空的新建普通 Bot 会拿到 `★葬爱....  ヤ` 这个固定格式的名字。照片和名字在重启、换主题或卸载插件后仍保留。

| 套装 | 新群聊 | 新建普通 Bot | 首次启用导入头像库 |
| --- | --- | --- | --- |
| 原创版 | 50 张原创非主流图 | 同一原创图池 | 50 张 |
| 本机混合版（像素） | 同一原创图池 | 原创图 + 自己提供的 QQ 头像混合抽取 | 两个图池合并、去重 |
| 本机混合版（非主流原图） | 从自己提供的非主流旧图中精选 | 同一精选图池 + 自己提供的 QQ 头像混合抽取 | 两个图池合并、去重 |

## 安装 · DS Bot 0.4.9

1. 解压插件 ZIP，把解出的 `ds-bot-random-avatars` 放在不打算移动的位置。`package.json` 应直接在该目录内。
2. 打开 **设置 → 插件 → 引擎插件 → 已安装插件 → 添加插件**，填刚才解出的目录的完整路径，点击「安装」。无需加 `link:` 前缀，也不要复制到「窗口界面插件」目录。DS Bot 会引用这个目录，安装后不要移动或删除它。
3. 在 **已安装插件** 确认「随机头像」已开启。如果应用提示需要重启，重启 DS Bot。之后点原来的「＋」创建即可。

各版的插件 ID 相同，只装其一。替换版本先在引擎插件里移除旧包，再安装另一份解压后的包；关闭或卸载只停止自动分配，不会清除已保存的头像或已导入的图库图片。

## 在「头像库」里手动挑选

首次启用时，插件把本包图片导入 DS Bot 的原生共享头像库，相同文件按内容去重，保留原有条目。打开 **群设置 → 头像旁的编辑按钮 → 头像库**，点缩略图即可只更换当前群。Bot 的头像编辑器也可以使用同一个库。若导入时已打开面板，关掉再打开可显示新图。

插件不会在重启时把你从库里删除的条目补回。库内删除不改变现有 Bot/群的头像，也不改变插件自己的随机图池。图库已满（最多 500 张）或导入中断时可手动补选，用 **头像库 → 导入照片** 从解压目录的 `assets/pool/`（非主流图）和本机版的 `assets/local/`（QQ 头像）导入。

## 新 Bot 的非主流签名

新建普通 Bot 时，如果「标签」留空，插件从 50 条内置原创短签里随机选一句。你写的标签不会被覆盖；已有 Bot、Main Bot、本地 Agent Bot、私有 Bot 和群聊都不自动加签名。签名显示在名字下方，可从 Bot 设置随时修改或清空；清空后不会重抽。

标签在 DS Bot 中也作为模型的角色说明，因此内置短签只写意象，不包含角色指令。如果标签要表达实际分工，创建时直接填写即可。

## 新 Bot 的葬爱名称

新建普通 Bot 时「名称」留空，DS Bot 会先给一个占位名（中文界面是 `新 Bot`，重名时是 `新 Bot 2`）。插件看到这个占位名，就换成固定格式：

- 默认 `★葬爱....  ヤ`，`★葬爱....` 和 `ヤ` 之间留给名字，空着就保留两个空格。
- 同一次里有两个以上留空的 Bot 时，第二个起把序号放进中间：`★葬爱.... 2 ヤ`、`★葬爱.... 3 ヤ`。框架保持完整，群聊里互称不会撞名。

之后在 Bot 设置里把中间改成具体的分工，就是 `★葬爱.... 数据规划执行者 ヤ`。这条只在新建时执行一次：创建时自己填了名字的 Bot 不动；之后的改名也不会被改写、被补回框架或被清空；群聊、Main Bot、本地 Agent Bot 和私有 Bot 都不改名字。

## 行为与边界

- 不回填旧对象，不给 Main Bot、本地 Agent Bot 或私有 Bot 自动换图；新建时给定的照片以及后来上传的照片都不会被插件替换。你手动移除照片后也不会重抽。
- **手选图片优先**。DS Bot 0.4.9 不区分新建时的默认内置角色形象和手选的内置角色形象。两者没附带照片时都可能显示随机图，原有形状和颜色字段仍保留。想用指定效果，可上传一张图，或新建后在头像编辑器移除图片。
- 这个版本没有公开的创建前事件。插件用 0.4.9 的宿主保存通知，在创建写入之后再补一次图片和名字；可能短暂出现占位名字或默认头像。保存通知不区分创建入口，因此其他入口创建的符合条件的对象也可能分到同样的随机图；名字只认宿主那个占位名，别的入口不会改。
- 只在拥有团队写锁且应用可写时补图、补名字；退出、禁用、换队或遇到并发更换（包括你正好在改这个名字）时取消待写入的那一项。它不扫描网络、不读取聊天、不提交遥测，也不修改 DS Bot 或 DeepSeek Harness 程序文件。
- 这是通过 DS Bot 宿主插件加载的可信代码，不是声明式主题。仅支持 DS Bot **0.4.9**，未验证的新版本会拒绝挂载。

## 图库与分发

50 张原创头像都是像素插画，不包含网图。[原创图鉴](assets/gallery.png)附带 32 px 小图预览，不进入插件包。原创头像为 CC0 1.0；插件代码为 MIT。经典 QQ 头像和非主流旧图仅用于本机构建，不随原创包分发，也不要转发本机包。各版均可离线使用。插件不会上传图库；选中的单张头像存入 Bot 或群聊，沿用 DS Bot 对手动上传头像的显示和同步规则。

自行打包见[构建指南](tools/README.md)。

## English

In DS Bot 0.4.9, open **Settings → Plugins → Engine plugins → Installed plugins → Add plugin**. Paste the absolute path of the extracted package directory and click Install. Keep that directory in place. With the bundle enabled, keep using the built-in New chat menu. The plugin saves a local picture to eligible new regular Bots and groups, fills a new regular Bot's blank Label with an original decorative QQ-style signature, and gives an unnamed new regular Bot the fixed name `★葬爱....  ヤ` — put the Bot's job between the frame and the closing mark. A second unnamed Bot in the same batch becomes `★葬爱.... 2 ヤ` so group mentions never collide. Existing or manually entered values are not backfilled or replaced, and a later rename is never rewritten. A stock avatar or placeholder name may be visible briefly.

On first enable, the bundled pictures are imported into the native shared avatar library for manual selection. Duplicate images and old entries are preserved, and deleted library entries are not restored at restart. Local builds can use your own archived pictures for groups and Bots, with an additional classic QQ pool for Bots. Do not distribute local builds.
