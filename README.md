# CodexReader 1.2.0

CodexReader 是一款面向 Windows x64 的桌面阅读器，源码公开，许可条款见 [LICENSE](LICENSE)。它把 TXT 和 EPUB 小说排成对话，书名放在左侧会话列表，正文之间穿插可展开的命令摘要，页尾显示动态思考状态。按 **← / →** 翻页，按 **F8** 切到模拟代码页，再按一次回到原文。

支持十套界面、逐书续读、章节跳转、全文搜索和自动翻页。导入本地文件后可离线阅读，无需登录或配置 API 密钥。

这是独立开发的阅读器，与下列界面所参考的产品及其开发商没有隶属或合作关系。所有会话和代码演示都在本地生成，程序不调用 AI 模型。

## 下载与启动

1. 打开本仓库的 **GitHub Releases**，在发布页的 **Assets** 中下载 Windows x64 完整 ZIP 包。GitHub 自动生成的 `Source code (zip)` 仅含源码，使用它需要[自行构建](#本地构建和测试)。
2. 将 ZIP **完整解压**到一个文件夹，双击其中的 `CodexReader.exe` 即可启动，无需安装。移动程序时请复制整个文件夹。桌面包尚未做代码签名。
3. 首次打开可试读原创短篇《零点十七分的心跳》。按 **Ctrl+O**、点击「新聊天」或输入框旁的加号导入文件，也可以直接把文件拖到窗口。点击左侧书名即可继续阅读。

## 界面预览

用左上角的切换菜单选择界面，或直接使用对应快捷键。十套界面共享本地书架和阅读进度，切换时可以接着读。点击截图查看大图。

| Codex · Ctrl+1 | ZCode · Ctrl+2 |
| --- | --- |
| [![Codex 阅读界面](docs/codex.png)](docs/codex.png) | [![ZCode 阅读界面](docs/zcode.png)](docs/zcode.png) |
| **Kimi Code · Ctrl+3** | **OpenCode · Ctrl+4** |
| [![Kimi Code 阅读界面](docs/kimi.png)](docs/kimi.png) | [![OpenCode 阅读界面](docs/opencode.png)](docs/opencode.png) |
| **Claude Code · Ctrl+5** | **WorkBuddy · Ctrl+6** |
| [![Claude Code 阅读界面](docs/claude.png)](docs/claude.png) | [![WorkBuddy 阅读界面](docs/workbuddy.png)](docs/workbuddy.png) |
| **豆包工作 · Ctrl+7** | **DeepSeek Harness · Ctrl+8** |
| [![豆包工作阅读界面](docs/doubao.png)](docs/doubao.png) | [![DeepSeek Harness 阅读界面](docs/harness.png)](docs/harness.png) |
| **Qoder · Ctrl+9** | **TRAE（SOLO）· Ctrl+Alt+0** |
| [![Qoder 阅读界面](docs/qoder.png)](docs/qoder.png) | [![TRAE SOLO 阅读界面](docs/trae.png)](docs/trae.png) |

ZCode 左上角显示图标、名称和下拉箭头，点击即可打开切换菜单。在 Kimi Code 中点击名称，在 OpenCode 中点击左上方的方格加号。OpenCode 默认隐藏侧栏，可点左上角三条横线展开。切换菜单里也有「键盘快捷键」，按 **F1** 可直接查看。

Qoder 采用桌面版布局，未指定明暗主题时默认使用浅色。点击右上方的魔杖可以收起或展开任务摘要。豆包工作可点右上角的文档按钮打开工作台。DeepSeek Harness 的「预览版」标识仅在模型菜单里显示。TRAE 采用 SOLO 三栏布局，点击「代码变更」可切换右侧面板，窗口较窄时会自动收起。**Ctrl+Alt+0** 切换到 TRAE，**Ctrl+0** 仍用于重置字号。

1.2.0 新增界面的布局参考了 [WorkBuddy 会话文档](https://www.codebuddy.cn/docs/workbuddy/Conversation)、[豆包工作介绍](https://www.feishu.cn/content/article/7677519271848610746)、[DeepSeek Harness](https://www.deepseek.com/harness/)、[Qoder 更新介绍](https://blog.qoder.com/zh/qoder-061) 和 [TRAE SOLO](https://www.trae.cn/solo) 中的公开界面图。上表展示的是 CodexReader 本地模拟的阅读页面。

## 书架、排版和续读

- **书架和章节**　左栏的文件夹按钮可在会话列表与书架间切换。列表按钮打开当前章节目录，点击章节名即可跳转。
- **阅读排版**　点右上角的 **Aa** 或按 **Ctrl+D** 调整字体、字号和行距。字体默认跟随界面，可选微软雅黑、宋体、楷体、仿宋和黑体，实际可用字体取决于本机安装情况。字号支持 12–24 像素，行距支持 1.20–2.40 倍。
- **自动续读**　每本书独立记录阅读位置。切换界面、字号、字体或行距时会重新分页，保留当前页的起始文字。重启后延续上次的界面、书籍和侧栏模式。

## 会话示例与代码页

在**左上角切换菜单**或**左下角账户菜单**中打开「会话示例」。内置「创意工具」「影音播放」「日常应用」三套示例，每套 8 个主题，共 24 个虚构的开发任务，各有对应的对话和代码。示例使用随机名称和排列顺序，按 **Ctrl+Shift+R** 可换一组。

点击置顶的工程任务或「代码审查」进入模拟代码页，可展开命令摘要、查看和复制代码。

- **F8** 在当前窗口内切换阅读页和代码页。进入代码页时会收起应用内菜单、书名和输入内容，并停止自动翻页。在代码页退出程序，重新启动仍显示代码页。
- **Ctrl+Shift+F8** 在其他应用获得焦点时也可让本程序单向切到代码页。按 F1 可查看全局快捷键的注册状态。如果快捷键已被占用，仍可使用窗口内的 F8。
- 切换只影响本应用的视图。Windows 系统文件选择框需先关闭，才能继续使用窗口内快捷键。

## 本地模型菜单

点击输入框底部的模型名可切换展示的模型和模式。WorkBuddy 提供「快速」「均衡」「极致」，DeepSeek Harness 提供「快速」「High」「无限模式」，其余界面提供「高速模式」「Ultra」「无限模式」。每套界面在本机单独保存模型和模式选择。**只有打开模型菜单时才会显示套餐标识**，关闭菜单后标识随即隐藏。

十套界面的模型列表和标识随品牌切换。Codex 展示 GPT 系列，ZCode 展示 GLM 系列，Kimi Code 展示 Kimi 系列，Claude Code 展示 Claude 系列。**GPT Pro 500** 及自定义型号 **GPT-6.3 Ultra**、**GPT-6.2 Soul** 仅在 Codex 中提供。OpenCode 汇集多家厂商的模型选项，不含这两个自定义型号。

| 界面快捷键 | 模型菜单截图 |
| --- | --- |
| Ctrl+1 至 Ctrl+5 | [Codex](docs/models.png) · [ZCode](docs/models-zcode.png) · [Kimi Code](docs/models-kimi.png) · [OpenCode](docs/models-opencode.png) · [Claude Code](docs/models-claude.png) |
| Ctrl+6 至 Ctrl+9 | [WorkBuddy](docs/models-workbuddy.png) · [豆包工作](docs/models-doubao.png) · [DeepSeek Harness](docs/models-harness.png) · [Qoder](docs/models-qoder.png) |
| Ctrl+Alt+0 | [TRAE（SOLO）](docs/models-trae.png) |

模型、套餐、账户、统计、插件、权限和思考状态均为本地界面示例，不代表真实产品、订阅或用量。选择模型不会发起 AI 请求。应用不会连接实际项目、执行展示的命令或启用麦克风。

## 在线书源

按 **Ctrl+L** 或点左栏地球图标打开[在线书源截图](docs/online.png)所示的目录。按书名或作者筛选，点击「加入并阅读」将正文保存到本机。以后从书架点击书名即可离线续读。同一书源的同一本书只保存一次，来自不同书源的版本分别记录进度。

- [四大名著](https://github.com/Jiasheng-Shi/Dream-of-the-Red-Chamber)通过 jsDelivr 获取目录，正文来自 GitHub 或 jsDelivr。
- [古登堡计划](https://www.gutenberg.org/ebooks/offline_catalogs.html)使用公开书目和[文件镜像](https://www.gutenberg.org/MIRRORS.ALL)。目录加载较慢时先显示精选书目，后台更新完成后自动扩充。仅列出部分中文作品，一些版本使用繁体书名或正文。

应用仅从指定站点按需下载纯文本，不接入需要登录或订阅的站点。在线目录与下载速度取决于网络和书源可用性。

## 常用操作

| 操作 | 方式 |
| --- | --- |
| 前后翻页 | ← / → 或 PageUp / PageDown，点击正文下方三个点也可翻到下一页 |
| 上一章 / 下一章 | Alt+← / Alt+→ |
| 自动翻页 | 点击 dot 开启或暂停，默认每 30 秒一次，窗口失焦时暂停翻页 |
| 打开文件 / 查找书籍 | Ctrl+O / Ctrl+K |
| 查找正文 | Ctrl+F，或在底部输入框输入关键词后按回车 |
| 章节目录 | Ctrl+T，右上角可打开常驻目录 |
| 阅读进度 | 右键正文，或拖动正文最右侧的滑块 |
| 阅读排版 / 在线书源 | Ctrl+D / Ctrl+L |
| 调整字号 | Ctrl 加加号或减号，Ctrl+0 重置 |
| 侧栏 | Ctrl+B，拖动侧栏右缘调整宽度，双击还原 |
| 切换界面 | Ctrl+1 至 Ctrl+5，依次为 Codex、ZCode、Kimi Code、OpenCode、Claude Code |
| 切换到新增界面 | Ctrl+6 至 Ctrl+9，依次为 WorkBuddy、豆包工作、DeepSeek Harness、Qoder |
| 切换到 TRAE（SOLO） | Ctrl+Alt+0 |
| 更换会话示例 | Ctrl+Shift+R |
| 切换代码页 / 全局单向切换 | F8 / Ctrl+Shift+F8 |
| 设置与帮助 | 左下角齿轮、顶部帮助或 F1 |

在底部输入框编辑时，左右键用于移动光标。按 Esc 退出编辑后即可翻页。

## 文件支持与隐私

- 支持 UTF-8、GB18030 和带 BOM 的 UTF-16 编码的 TXT，以及可提取正文的未加密 EPUB。单个文件和 EPUB 解压后选取的文本资源各限 64 MB。图片、排版和脚本不会导入。
- 书籍副本、阅读进度和偏好通过 IndexedDB 和本地存储保存在当前 Windows 用户的 `%APPDATA%\CodexReader` 目录。移动程序文件夹不会同步书籍。右键侧栏书名选择移除并确认后，会删除本地副本及其进度，保留原文件。
- 本地阅读和模拟会话无需联网。打开在线书源会向相应站点请求目录，下载时会请求所选作品。程序不会将本地书籍、阅读进度或输入框里的搜索词上传到书源。

## 本地构建和测试

需要 Windows x64、Node.js 22.12.0 或更高版本及 npm。数据层测试使用本机 Microsoft Edge。在源码根目录打开 PowerShell，安装依赖并启动开发版。

```powershell
npm ci
npm start
```

如果首次安装缺少 Electron 运行文件，可执行 `npx --no-install install-electron` 下载锁定版本的运行时，再执行 `npm start`。

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 用 esbuild 构建前端到 `dist/` |
| `npm start` | 构建前端并启动 Electron 开发版 |
| `npm test` | 构建并运行本地测试，覆盖书籍解析、书源逻辑、排版、阅读交互、会话与皮肤 |
| `node test-window.mjs` | 构建后单独检查各套界面的窗口控件和拖动区域 |
| `npm run test:online` | 构建后使用真实书源测试下载、入库与续读，需要联网 |
| `npm run pack` | 生成完整的 Windows 桌面程序目录 `release/CodexReader/` |
| `npm run update:app` | 更新已有桌面包中的应用文件，Electron 运行时版本不匹配时需重新打包 |

测试使用独立目录，不读写日常书架。打包或更新前请先退出待更新的应用。要验证已打包的程序，可在 `npm run pack` 后运行以下命令，最后一项会访问在线书源。

```powershell
node test.mjs --pack
node test-skins.mjs --pack
node test-session.mjs --pack
node test-window.mjs --pack
node test-profile.mjs --pack
node test-online.mjs --pack
```

开发入口为 [src/app.js](src/app.js)，桌面窗口逻辑位于 [desktop/main.cjs](desktop/main.cjs)，打包脚本为 [build.mjs](build.mjs)。

## 许可证

自 **1.1.2** 起，CodexReader 采用 [MITNC-1.0（MIT + NO CLAUDE）](https://github.com/the-shop/mitnc)，完整条款见本仓库的 [LICENSE](LICENSE)。该许可证排除了 Anthropic, PBC 及条款列明的相关主体，因此本版本源码公开，但不符合 [OSI《开源定义》第 5 条](https://opensource.org/osd)对许可对象一视同仁的要求。

已发布的 **1.1.1** 版本仍适用原 MIT 许可证。第三方组件及书源中的作品遵循各自的许可条款。
