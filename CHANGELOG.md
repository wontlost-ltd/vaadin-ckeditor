# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [6.2.1] - 2026-12-01

### Fixed
- 编辑器所在的 Vaadin Dialog 被拖动或缩放后，"Powered by CKEditor" 徽标及其它气泡面板（链接气泡、气泡工具栏）停在旧位置，
  直到下一次输入才归位（#174）。CKEditor 只在内容 / 选区变化、祖先滚动、窗口 resize 时重新定位气泡，外部布局移动编辑区时
  三者都不触发。连接器现在在编辑器聚焦期间按帧比较编辑区的边界矩形，变化时调用 `editor.ui.update()`；不限于 Dialog，
  SplitLayout 拖动、侧边栏折叠等同样生效，失焦即停止。
- 链接、书签等表单里输入框的浮动标签在部分浏览器 / 字体下盖住输入值的上半部分（#175）。CKEditor 给标签设 `line-height: initial`，
  标签盒高度取决于 `system-ui` 实际解析到的字体及浏览器对 `normal` 行高的计算，行高偏大时不透明背景压进输入框。
  连接器给标签固定 `line-height: 1.3`（`labeled-field.css`）。

### Documentation
- User Guide「Heading options」：说明如何给标题下拉项设样式（#159 追问）。`heading(level, title, className)` 的类名落在
  下拉项的 `<button>` 上；工具栏位于 CKEditor 的 `.ck-reset_all` 之下，只写 `.style1` 时内容生效、下拉项不生效（与原生
  CKEditor 5 一致）。须用 `.ck-heading-dropdown .ck-button.style1 .ck-button__label` 这类特异性更高的选择器，`@StyleSheet` 早于 CKEditor 样式
  加载，同特异性的规则会被覆盖。`/heading` 夹具与 `heading-options.spec.ts` 覆盖该写法。

## [6.2.0] - 2026-11-26

### Added
- **评论 / 修订建议持久化桥 `CollaborationBridge`**（`com.wontlost.ckeditor.collaboration`，不依赖 CKEditor Cloud）：
  按 CKEditor 49.x 的 adapter 集成，把 `CommentsRepository` / `TrackChanges` 的 adapter 调用经 Vaadin RPC 转到服务端
  `CollaborationStore`（异步 `CompletableFuture`，镜像 `addCommentThread`、`addComment`、`addSuggestion` 等），
  启动时加载用户（`Users#addUser` / `defineMe`）、权限（`Permissions#setPermissions`）、线程与建议。作者、时间、
  `resolvedBy` 由服务端决定，权限与归属（自己的评论 / 线程、`comment:modify_all`、`comment:admin`、拆分建议沿用原作者）
  在服务端校验。附 `InMemoryCollaborationStore` 参考实现。浏览器端是 add-on 的自定义插件 `VaadinCollaborationBridge`
  （经 `registerCKEditorPlugin` 登记，与 `CustomPlugin.fromPremium("Comments")` 组合）；`comment-permission-enforcer`
  读取服务端授予的权限。**未使用 CKEditor license**：以文档形状的 mock 插件测试，真实 premium 行为仍需用 license 验证，
  见 Premium Integration Guide「Comments and Track Changes Without CKEditor Cloud」。
- **`CKEditorPlugin.CKBOX` / `CKBOX_IMAGE_EDIT`**：CKBox 是 **premium feature**（付费 CKBox 附加服务，可先 14 天试用，
  见 [CKBox 文档](https://ckeditor.com/docs/ckeditor5/latest/features/file-management/ckbox.html)）。插件类由开源的
  `ckeditor5` 包导出（不属于 `ckeditor5-premium-features`），因此以 `CKEditorPlugin` 常量加载；运行还需要
  `ckbox.tokenUrl` 与 CKBox JS 库（`https://cdn.ckbox.io/ckbox/<版本>/ckbox.js` 或 npm 包 `ckbox`，插件检查
  `window.CKBox`）。自动带上 CloudServices 与 ImageUpload。
- **`CKEditorPlugin#isPremiumFeature()` / `getPremiumFeaturePlugins()`**：CKEditor 文档标为 premium feature、
  由开源 `ckeditor5` 包导出的 20 个插件（ckeditor5 49.1.0 中带 `licenseFeatureCode` 的 17 个枚举插件，另加 CKBox、
  CKBoxImageEdit、CKFinder；测试对照真实包校验）。`isPremium()` 含义不变：是否经 `ckeditor5-premium-features` 加载。
  GPL key 下使用这些插件时 builder 记录一次 INFO 日志（不是警告），陈述两点事实：CKEditor 内核对 `'GPL'` key 跳过插件
  license 检查，因此它们可运行；CKEditor 文档与定价把它们标为 premium，商业使用需要 CKEditor 标明的 plan。
- **`PremiumPlugin.FOOTNOTES` / `FOOTNOTES_PROPERTIES` / `UPLOADCARE` / `UPLOADCARE_IMAGE_EDIT` / `DOCUMENT_COMPARE`**
  及其依赖登记（Uploadcare：Image、ImageUpload、ImageInsert；PictureEditing 由 Uploadcare 自身加载；配置键 `uploadcare.pubkey`）。
- **代码块编辑时语法高亮**（opt-in，[ckeditor/ckeditor5#5769](https://github.com/ckeditor/ckeditor5/issues/5769)）：
  `VaadinCKEditor#setCodeBlockHighlighting(boolean)` / `setCodeBlockHighlightTheme(CodeHighlightTheme)`、
  `VaadinCKEditorBuilder#withCodeBlockHighlighting(boolean | CodeHighlightTheme)`。以 add-on 自带的自定义插件
  `VaadinCodeBlockHighlighting` 实现，只在启用后加入插件列表，插件模块与 highlight.js（common 语言包）是独立
  chunk、未启用时不下载；在已显示的编辑器上首次启用会以当前内容重建编辑器一次。按代码块的 `codeBlock.languages` 语言着色；只改编辑视图（逐行对齐的 `hljs-*` 属性元素），
  模型不变：`getValue()` 不含高亮 span、撤销栈与值变更事件不受影响。配色 `AUTO`（随编辑器明暗切换 github /
  github-dark）、`GITHUB`、`GITHUB_DARK`、`ATOM_ONE_LIGHT`、`ATOM_ONE_DARK`、`NONE`（只输出类名，自带样式），
  可在运行期切换；颜色为 `--ck-code-hl-*` CSS 变量。新增 npm 依赖 `highlight.js@11.11.1`（未启用时不下载）。
  见 User Guide「Code block syntax highlighting」（含性能数据）。
- **自定义插件机制的扩展**（向后兼容，见 User Guide「Custom Plugins」）：
  - `CustomPlugin.Builder#withConfig(String, JsonNode)`：把 Java 端配置以 `config[key]` 传给插件；
  - 连接器 `registerCKEditorPluginLoader(name, () => import(...))` / `unregisterCKEditorPluginLoader`：按需加载的插件
    （独立 chunk），优先级在 `registerCKEditorPlugin` 之后、`withImportPath` 动态导入之前；不带 importPath 的
    `CustomPlugin.fromRegistry` 插件同样回退到加载器；
  - 编辑器显示后插件列表变化：只有配置变化时更新 `editor.config` 并在编辑器上触发 `vaadin:pluginConfig`(key, value)，
    增删插件时以当前内容重建编辑器（此前该变化被忽略）。
- **实时字数 / 字符数与上限校验**（[#70](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/70)，上游 ckeditor5#2573）：
  `addWordCountChangeListener`（`WordCountChangeEvent#getWords` / `getCharacters`，数值来自 CKEditor WordCount 插件，
  需要时自动加载；每 500 ms 至多上报一次、数值不变不上报，另有一次初始计数）、`setWordCountVisible`（编辑器下方显示计数，
  超限变红）、`setMaxWords` / `setMaxCharacters` 及其错误消息模板、`VaadinCKEditorBuilder#withMaxWords` /
  `withMaxCharacters` / `withWordCountVisible`。`VaadinCKEditor` 实现 `HasValidator<String>`：上限是 Binder 的默认校验器，
  只改上限时也会通知 Binder 重新校验；`setManualValidation(true)` 关闭自校验。
  计数逻辑以 add-on 的自定义插件机制提供：`VaadinWordCount` 插件（`word-count-plugin.ts`，依赖 CKEditor `WordCount`）注册在
  浏览器端插件注册表中，Java 端按需以 `VaadinCKEditor.WORD_COUNT_PLUGIN` 加入；应用可同名注册子类来扩展或替换。
- **`CustomPlugin.fromRegistry(name)` 与 `registerDefaultCKEditorPlugin`**：不带 importPath 的插件名在内置 CKEditor 插件中
  找不到时回退到 `registerCKEditorPlugin` 注册表（内置名优先，向后兼容），从 Java 直接引用前端注册的插件。
  **裁定**：超限只标记无效、不阻止输入（截断富文本会破坏粘贴、撤销与输入法组合，CKEditor 无内置硬上限，其示例同样只提示）；
  校验在服务端按 WordCount 的规则从值计数（客户端无法绕过，且与显示的计数一致），无效状态随值同步更新。
- **`HtmlSupport`：类型化的 General HTML Support 规则**，`CKEditorConfig#setHtmlSupport(HtmlSupport)`。对应 CKEditor
  `htmlSupport` 的 `allow` / `disallow`（`Rule.element` / `elements` / `element(Pattern)` / `anyElement`，
  `attributes` / `classes` / `styles` 支持 `true`、名称、精确值与 `Pattern`），以及 `allowEmpty`、
  `preserveEmptyBlocksInEditingView`、`htmlIframeSandbox`、`fullPage.allowRenderStylesFromHead`（`FullPage` 插件目前无法从 add-on 加载，
  该项暂不生效，待后续补充）。默认追加三条 disallow：
  `<script>`、`<iframe>`、`on*` 属性，需 `allowScripts()` / `allowIframes()` / `allowEventHandlers()` 显式放开。
  `Pattern` 以 `{"$regexp", "$flags"}` 传到客户端并还原为 `RegExp`。配置了 htmlSupport 选项时构建器自动加载 `GeneralHtmlSupport`
  （`DependencyMode.MANUAL` 除外）。服务端 `HtmlSanitizer` 与 GHS 相互独立，User Guide 给出与规则对应的 safelist 示例。
- **`CKEditorConfig.set(path, value)` 支持点号路径与常用值类型**：`set("cloudServices.tokenUrl", "https://…")`、
  `set("ai.assistant.adapter.openAI.apiUrl", url)` 写成嵌套对象，与 CKEditor `Config` 的点号语义一致；已存在的父对象合并而不是覆盖
  （包括 `setUiViewportOffset` 等类型化 setter 建立的对象），最后一段照旧整体替换。新增 `set(String, boolean | int | long | double)`
  与 `set(String, Object)`（String、Number、List、Map、数组及其嵌套，经 Jackson 转换；Map 的键同样按路径展开），
  `set(String, JsonNode)` 保留。`getJsonNode` / `getString` / `getInt` / `getBoolean` / `hasConfig` 接受同样的路径。
  键中不能含字面量点号：CKEditor 创建编辑器时会在每一层按 `.` 拆分键，无法转义；空段（`a..b`）抛 `IllegalArgumentException`。

- **`CKEditorPlugin.FULL_PAGE`**（[Full page HTML](https://ckeditor.com/docs/ckeditor5/latest/features/html/full-page-html.html)，
  licence feature code `FPH`，GPL key 下可运行）：保留 `<html>`、`<head>`（`<title>`、`<meta>`、`<style>`）与 `<body>`，
  `getValue()` 返回完整文档。`HtmlSupport#fullPageAllowRenderStylesFromHead` 现在生效：设置它时构建器加载 `FULL_PAGE`
  （`DependencyMode.MANUAL` 除外），`<head>` 中的样式渲染到页面（#169 时 FullPage 无法加载，该选项无效）。
  `isPremiumFeature()` 现为 21 个插件（18 个带 licence feature code + CKBox、CKBoxImageEdit、CKFinder）。
- **`PremiumPlugin.OPENAI_TEXT_ADAPTER`**：AI Assistant（legacy）的 OpenAI 适配器（`ai.assistant.adapter.openAI.*`）。
- **`CKEditorPluginDependencies#getPremiumPluginDependencies` / `validatePremiumPluginDependencies` /
  `isAiAssistantWithoutBuiltInAdapter`**：premium 插件之间的依赖（`ProposedChanges` → `DocumentCompare`）。
- **依赖表防漂移测试**（`plugin-dependencies.test.ts`）：依赖表的每一条都须在真实 `requires` 闭包里，或列出文档依据；
  `CKEditorPlugin` 每个常量都须是 `ckeditor5` 的导出并在连接器插件表中；premium 依赖对照 `ckeditor5-premium-features`
  49.1.0 的 requires 快照（`CKEDITOR_PREMIUM_DIR` 时与真实包比对）。

### Changed
- **`PremiumPlugin.PAGINATION` 的工具栏项**改为 `previousPage`、`nextPage`、`pageNavigation`（此前的 `pagination` 并不存在）；
  Pagination 仅 Custom plan 提供。

- **⚠️ `CustomPlugin.fromCKEditor5(name)` 加载 `ckeditor5` 包的任意导出**（W16）：此前只能找到连接器静态插件表里的名称，
  其它名称报 "Plugin not found in registry"；`CustomPlugin.of(name, "ckeditor5")` 走运行期 `import("ckeditor5")`，Vite
  不改写裸模块名，生产构建中失败（已用 sample 的生产构建验证）。现在两者都从已打包的 `ckeditor5` 模块取导出；
  `of(name, "ckeditor5-premium-features")` 同理。sample 的生产构建中 `ckeditor5` chunk 大小不变（此前已包含整个包）。
- **⚠️ `HtmlComment`、`HtmlEmbed`、`SourceEditing` 不再强制加载 `GeneralHtmlSupport`**（W13）：它们的 `requires` 都不含 GHS，
  而 GHS 会改变 `getValue()` 的输出（保留原本被丢弃的元素与属性）。现在只是推荐项（`AUTO_RESOLVE_WITH_RECOMMENDED` 会加上）；
  依赖 GHS 保留 HTML 的应用请显式加入 `GENERAL_HTML_SUPPORT` 或使用 `setHtmlSupport(...)`。
- **⚠️ `TITLE` 现在会加载**（W15）：此前连接器把 `Title` 当作“需要配置”而丢弃（它只 requires Paragraph）。`DOCUMENT` 与
  `NOTION` 预设因此从未真正加载 Title；为保持它们的输出不变，两个预设不再列出 `TITLE`。显式加入 `TITLE` 时首段成为标题。
- **`TYPING` 不再被丢弃**（W14）：49.1.0 导出 `Typing`，连接器此前把它当作“不可用”过滤（`Essentials` 本就加载它）。
- **依赖表对照 49.1.0 的真实 `requires` 修正**：`StandardEditingMode` 不再依赖互斥的 `RestrictedEditingMode`（此前选
  `STANDARD_EDITING_MODE` 时前端会保留 RestrictedEditingMode、丢掉用户选的模式）；`EmojiPicker` 不再强制 `Emoji`（文档允许单独加载）；
  `Minimap`、`BlockToolbar` 不再强制 `Widget` / `WidgetToolbarRepository`；`CloudServices` 不再推荐已弃用的
  `CloudServicesUploadAdapter`。premium：`AIAssistant` 需要文本适配器而不是 CloudServices（W11，缺内置适配器时记录警告）；
  `ProposedChanges` 需要 `DocumentCompare` 而不是 CloudServices（W12，自动补上，STRICT 报缺失）；`AIEditorIntegration`、
  `AIChatBalloon`、`AIEditorConfig` 的 requires 链上没有 CloudServices，不再强制；`MergeFields`、`SlashCommand` 带上 `Mention`（W19）。
- **`HtmlSupport` 的正则拒绝 JavaScript 含义不同的 Java 写法**（#169 review）：字符类交集 `[a-z&&[^e]]`（JS 中是两个 `&`）、
  嵌套 / 并集字符类、`\p{..}`、`\h`、`\v`、`\R`、`\X`、`\G`、`\e`、`\a`、`\x{..}`、八进制 `\0`、`\N{..}`、原子组、类开头的 `]`，
  与已有的 `\Q..\E`、锚点、内联标志、占有量词一样在服务端抛出 `IllegalArgumentException`。
- **连接器插件表按自身属性查找**：`fromCKEditor5("toString")` 之类的名称此前会取到原型链上的函数。

### Fixed
- **CKBox 的加载通道错误**：`CKEditorPluginDependencies` 把 `CKBox` / `CKBoxImageEdit` 登记为从 `ckeditor5-premium-features`
  加载，但该包不导出它们，`CustomPlugin.fromPremium("CKBox")` 从未能加载。CKBox 是由开源 `ckeditor5` 包导出的
  premium feature，现改用 `CKEditorPlugin.CKBOX`；新增测试保证经 premium 包加载的名称都不是 `ckeditor5` 包导出的插件。
- **MediaEmbedResize 注释**：它由 49.1.0 的 `ckeditor5` 导出；此前"GPL 下加载会报 license 错误"的说法不对（内核对 GPL 跳过插件检查）。
- **`setInvalid` / `setErrorMessage` 在编辑器上没有任何显示**：`vaadin-ckeditor` 元素此前不处理 CustomField 写入的
  `invalid` / `errorMessage` 属性。现在无效时编辑区显示错误色边框、下方显示错误消息（`role="alert"`），
  可编辑区设置 `aria-invalid`。
- **`CKEditorConfig.setHtmlSupport(true)` 不起作用**：元素名以字符串 `"/.*/"` 发送，CKEditor 按字面比较字符串名，
  实际不匹配任何元素。现为 `HtmlSupport.allowAll()`：允许所有元素及其属性、类名、样式，但不含脚本、iframe 与 `on*` 属性
  （行为变化：此前什么也不保留）。`isHtmlSupportAllowAll()` 识别新结构；`setGeneralHtmlSupportEnabled(true)` 不变。
- **README 中不存在的 `setGhsEnabled`** 改为可用的写法。
- **文档中的高级配置示例无法编译**：`CKEditorPreset.COLLABORATIVE` 的 Javadoc 用了不存在的 `set(String, String)` 与
  `withConfig(lambda)`，README 与 `PREMIUM_INTEGRATION.md` 用了不存在的 `withCustomConfig` / `withHeading` /
  `withFontSizes` / `withImageUploadUrl`；改为可编译的写法（`PREMIUM_INTEGRATION.md` 中旧的 AI Assistant 示例另由 #170 处理）。
- **点号键不被连接器识别**：此前即使通过 `set(key, JsonNode)` 写入 `"collaboration.channelId"` 之类的字面量键，
  CKEditor 自己能展开，但连接器读取 `collaboration.channelId`、`ai.container` 等嵌套配置的逻辑看不到它；现在服务端即写成嵌套对象。

### Documentation
- Premium Integration Guide 新增「Licensing for self-hosted (npm) builds」：本 add-on 属自托管（npm）分发，CKEditor 的
  license 指南写明自托管"requires contact with our sales team and a custom plan"，Free / Essential / Professional 的商业 key
  仅限云端、在自托管构建中会被拒绝，商业使用需要 Custom plan（或试用 key）；README 与 `VaadinCKEditorPremium` Javadoc
  同步说明（"Enterprise" 改为 "Custom"）。由 `ckeditor5` 包导出的 premium feature 列出完整清单（含 licence feature code
  与文档链接），并说明 CKBox 需要 CKBox JS 库。
- Premium Integration Guide 重写套餐表（ckeditor.com/pricing，2026-11-22），新增全部 premium 插件目录（工具栏项、所需套餐、
  功能文档链接），补上 README 缺少的 Footnotes、Uploadcare、MultiLevelList、PasteFromOfficeEnhanced、
  EmailConfigurationHelper、ExportInlineStyles、SourceEditingEnhanced，并说明 premium 插件与自定义插件的组合方式。

- README 第 10 行陈述两点事实：全部插件在默认 `GPL` key 下运行，但 CKEditor 把其中 18 个标为 premium feature（商业 key 需要
  包含它们的 plan），CKBox / CKFinder 需要付费服务（测试核对该数字）。
- User Guide：`fromCKEditor5` 的说明与生产构建、包体积数据；`Custom Plugins` 中无法编译的示例
  （`fromPremium("Comments").premium().build()`、`withDependencies(CKEditorPlugin)`）改为可编译写法（W17）；LineHeight 注释更新到 49.1。
- `EASY_IMAGE`、`CLOUD_SERVICES_UPLOAD_ADAPTER` 标为 `@Deprecated`：49.1.0 仍导出，但 CKEditor 的功能文档与定价已不再列出 Easy Image。
- 删除过时的 `docs/PLUGIN_GAP_ANALYSIS.md`（基于 48.2.0，license 结论有误，含不存在的 `CustomPlugin.withImportPath`），
  由 Premium Integration Guide 与依赖表测试取代。

### ⚠️ Behaviour change (6.2.0): fullscreen page width
- **全屏模式默认改为 `FullscreenPage.A4_FIT`**（[#156](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/156)）。
  此前沿用 CKEditor 固定 `795.701px`（A4 纸宽）的页面，宽屏上两侧大片留空，浏览器缩放与窗口大小都不改变页宽。
  现在页宽 = 编辑列宽 − 两侧各 28px 留白（`--ck-fullscreen-editor-top-margin`）；编辑列 = 全屏区域减去所有可见侧栏
  及其外边距（左侧大纲、右侧 minimap、CKEditor 的批注 / AI 面板），侧栏保持自身宽度、不与页面重叠，缺席的侧栏把空间让给页面；
  页边距（20mm × 12mm）与最小高度（297mm）按 A4 比例随页宽缩放，窗口缩放与浏览器缩放都会改变页面大小；
  页面高度随内容增长，不限制宽度。全屏模式下空的侧栏不再占位（A4 模式除外）。CKEditor 全屏只支持 CLASSIC 与
  DECOUPLED，BALLOON / INLINE 编辑器上 `setFullscreenPage` 不起作用。
  **恢复旧观感**：`editor.setFullscreenPage(FullscreenPage.A4)` 或 `builder.withFullscreenPage(FullscreenPage.A4)`。

### ⚠️ Behaviour change (6.2.0): plugin loading, validation and configuration
以下变更会改变既有应用的输出或校验结果，升级前请核对（详细说明见上下文中的同名条目与 User Guide）：
- **`setHtmlSupport(true)` 的语义**（#169）：此前不匹配任何元素（什么也不保留），现为 `HtmlSupport.allowAll()`，
  保留所有元素及其属性、类名、样式，但不含 `<script>`、`<iframe>` 与 `on*` 属性。
- **字数 / 字符数上限使字段无效**（#168）：`setMaxWords` / `setMaxCharacters` 超限时 `VaadinCKEditor` 标记为 invalid
  （`HasValidator<String>`，是 Binder 的默认校验器）；输入不被截断。需要旧行为请 `setManualValidation(true)`。
- **字数统计、代码块高亮、协作插件在已显示的编辑器上开关会重建编辑器**（#166 / #170）：以当前内容重建一次；
  增删自定义插件同样重建（此前该变化被忽略）。
- **`HtmlComment`、`HtmlEmbed`、`SourceEditing` 不再强制加载 `GeneralHtmlSupport`**（#171）：依赖 GHS 保留 HTML 的应用
  请显式加入 `GENERAL_HTML_SUPPORT` 或使用 `setHtmlSupport(...)`。
- **`STANDARD_EDITING_MODE` 不再带出 `RESTRICTED_EDITING_MODE`**（#171）：两者互斥，此前前端会丢掉用户选的模式。
- **`TITLE` / `TYPING` 现在会加载，`DOCUMENT` / `NOTION` 预设不再列出 `TITLE`**（#171）：显式加入 `TITLE` 时首段成为标题。
- **AI 插件不再自动添加 `CloudServices`**（#171）：`AIAssistant` 需要文本适配器（缺内置适配器时记录警告），
  `AIEditorIntegration` / `AIChatBalloon` / `AIEditorConfig` 不再强制；`ProposedChanges` 改为自动补上 `DocumentCompare`。
- **BALLOON / INLINE 编辑器不再加载 Fullscreen 插件与按钮**（#164）：连同 `Ctrl+Shift+F`，并从工具栏配置中移除 `fullscreen` 项。
- **`HtmlSupport` 的正则更严格**（#169 / #171）：服务端拒绝 JavaScript 含义不同的 Java 写法（字符类交集、`\p{..}`、
  `\Q..\E`、锚点、内联标志、占有量词等），抛出 `IllegalArgumentException`。

### Added
- **`FullscreenPage` 与 `VaadinCKEditor#setFullscreenPage` / `getFullscreenPage`、`VaadinCKEditorBuilder#withFullscreenPage`**
  （#156）：`A4_FIT`（默认）、`A4`（CKEditor 的 795.701px）、`FULL_WIDTH`（铺满编辑列）、`custom(String)`（任意 CSS 宽度，
  如 `1200px`、`80%`、`min(1400px, 90%)`；只接受「数字 + 单位 / %」及 `calc` / `min` / `max` / `clamp`，拒绝关键字、
  `var()` / `url()`、引号、分号等，无法注入 CSS）。按编辑器实例生效，可在全屏打开时切换；源码视图同宽。
- **`--ck-fullscreen-editable-width`**（#156）：设在 `html` 上的应用级覆盖，优先于所有编辑器的 `FullscreenPage`。

### Fixed
- **全屏中固定宽度的页面滑到右侧 minimap 下面**（[#156](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/156)）：
  `FullscreenPage.custom(...)` 或 `html` 上的 `--ck-fullscreen-editable-width` 比编辑列宽时（如 1366×768 下
  `custom("1200px")` + minimap），编辑列因 `min-width: 0` 与尺寸包含被压到剩余宽度，页面右侧伸到 minimap 下、
  且不出现横向滚动条。编辑列现以固定宽度为下限（`html` 覆盖取其宽度；custom 取表达式中与编辑列无关的部分，
  如 `max(50cqw, 1200px)` → `1200px`、`60%` → `0px`），页面不超过编辑列（`calc(100% + 120px)` 收在编辑列内），
  放不下时全屏区域横向滚动，大纲与 minimap 都不被遮挡、minimap 仍同步滚动；`A4_FIT` / `FULL_WIDTH` / `A4` 与非全屏布局不变。
- **全屏页面被 `setWidth` / `setHeight` 压窄**（#156）：连接器把编辑器尺寸写成编辑根的内联 `width` / `height`，
  全屏时它们压过 CKEditor 的页面宽度（如 `setWidthFull()` 下 A4 页只剩 545px，文档编辑器带大纲时只剩 92px）。
  全屏布局现在接管页面的宽 / 高，退出全屏后内联尺寸照常生效。
- **文档编辑器的 minimap 在全屏模式下不可用**（#156）：CKEditor 的 Fullscreen 插件会把大纲移进全屏左侧栏，
  但不处理 minimap——它留在被隐藏的原容器里，且仍绑定原滚动容器。add-on 现把 minimap 挪到全屏页面右侧（经 CKEditor
  公开的 `moveToFullscreen`，退出时由 CKEditor 放回），并在进入与退出后重新绑定滚动，minimap 在全屏中跟随并驱动滚动。
### Fixed
- **BALLOON / INLINE 编辑器上的全屏按钮让整页变空白**（[#163](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/163)）：
  CKEditor 5 的全屏只支持 Classic 与 Decoupled（`FullscreenCommand` 只为这两种编辑器创建处理器，其它类型的
  `defaultOnEnter()` 不移动编辑区），但会照样把页面其它内容设为 `display:none`。`AI_DOCUMENT` 预设、
  `addPlugin(FULLSCREEN)` + `withToolbar` / `CKEditorConfig.setToolbar` 都会在这两种类型上加载 Fullscreen 插件并显示按钮。
  连接器现对 BALLOON / INLINE 不加载 Fullscreen 插件（连同 `Ctrl+Shift+F` 快捷键），并从 `toolbar` / `balloonToolbar` /
  `blockToolbar` 中移除 `fullscreen` 项；与 minimap 等「仅特定类型」功能一致，静默忽略（调试日志）。CLASSIC / DECOUPLED 不变。
- **滚动时粘性工具栏上方出现矩形空白并闪烁**（[#157](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/157)）：
  add-on 用 CSS `position: sticky` 固定工具栏，但 CKEditor 自带的 StickyPanelView 在编辑器聚焦且滚动时仍会显示与工具栏
  等高的占位块并把工具栏设为 `fixed`。连接器原先在滚动事件后的下一帧用 JS 清掉这些内联样式，且只监听沿 light DOM
  找到的第一个滚动祖先；滚动容器在 TabSheet / AppLayout 的 shadow DOM 里时监听不到，占位块一直留在工具栏上方，
  临界位置随 CKEditor 切换粘性状态而闪烁。现改由 `sticky-toolbar.css` 以 `!important` 压制占位块与 `fixed` 定位
  （作者样式的 `!important` 优先于内联样式），从第一帧起生效且与滚动容器无关；删除连接器中的滚动监听与延时清理。
### Added
- **同级别标题变体与标题元素类名**（[#158](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/158)、
  [#159](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/159)）：`HeadingOption.withModel(String)` 为选项指定
  独立的 model 名（须以 `heading` 开头），`HeadingOption.withViewClasses(String...)` 生成 CKEditor 的
  `view: {name, classes}` 并以 `converterPriority: 'high'` 转换，输出 `<h1 class="style1">` 这类带类名的标题，
  读入时也能与同级普通标题区分。见 User Guide「Heading options」。

### Fixed
- **同一级别配置两个 `HeadingOption` 后编辑器无法使用**（#158）：两个选项映射到同一个 model（如 `heading1`），
  CKEditor 初始化抛出 `schema-cannot-register-item-twice`，add-on 只剩降级的文本框。`setHeading` 现在立即以
  `IllegalArgumentException` 拒绝重复的 model，并在消息中给出 `withModel(...)` 的写法。

### Changed
- **`HeadingOption` 的 `className` 语义写入 Javadoc 与文档**（#159）：与 CKEditor 的 `class` 属性一致，它是标题下拉
  列表项的类名（如 `ck-heading_heading1`），从未也不会写到内容里的标题元素上；行为不变。

## [6.1.0] - 2026-11-19

### Added
- **`VaadinCKEditorBuilder.withLocale(Locale)`**（[#151](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/151)）：
  直接使用 Vaadin `UI#getLocale()`；取 Locale 的语言、书写系统与地区（忽略变体与扩展），
  如 `Locale.of("sk", "SK")` → `sk-sk`，客户端再回退到 `sk` 翻译包。
- **`--ck-bookmark-icon-fill-color`**：书签图标未选中颜色可配置（悬停 / 选中沿用 CKEditor 的
  `--ck-bookmark-icon-hover-fill-color` / `--ck-bookmark-icon-selected-fill-color`），见 User Guide「Theme Variables」。

### Changed
- **语言代码逐级回退**（#151）：`withLanguage()` / `CKEditorConfig.setLanguage()` 的代码在客户端按
  大小写与 `_` 归一化后，逐级去掉地区 / 书写系统子标签直到命中已有翻译包：`sk-SK` / `sk_SK` → `sk`、
  `de-AT` → `de`、`sr-Latn-RS` → `sr-latn`、`en-US` → `en`。中文与 CKEditor 包名保持一致（`zh` 为繁体、
  `zh-cn` 为简体）：`zh-Hans` / `zh-SG` → `zh-cn`，`zh-Hant` / `zh-TW` / `zh-HK` → `zh`。
  仍无匹配时以英文 UI 显示并在控制台告警。
- `withLanguage(String)` 的校验相应放宽：接受 `sk_SK`、`sr-Latn-RS`、`zh-Hant-TW`、`es-419` 等
  「主标签 + 可选书写系统 + 可选地区」形式，统一存为小写连字符；仍拒绝空串、单字母、纯数字、
  4 字母以上主标签、变体 / 私有扩展与畸形分隔。
- `CKEditorConfig.setLanguage(ui, content, String[] textPartLanguages)` 现生成 CKEditor 要求的
  `{title, languageCode}` 对象（此前直接传字符串数组，Text Part Language 下拉项为 undefined），
  标题为该语言在 UI 语言下的名称。

### Fixed
- **只有 10 种 UI 语言真正生效**（#151）：前端此前只静态打包了 ja / zh-cn / zh / ko / de / fr / es / pt / ru / ar
  的翻译，其余 CKEditor 自带语言（如 sk，以及官方专业翻译中的 it、nl、pl、pt-br、he、fa 等）设置后仍显示英文。
  现改为按语言动态加载 ckeditor5 随包发布的全部 72 个翻译包（Vite 每语言一个按需 chunk，首屏不再带任何字典）。
- **语言代码归一化**：`withLanguage()` 现接受 3 字母主标签（`ast`）与 4 字母书写系统子标签（`sr-latn`），
  并统一存为小写（`pt-BR` → `pt-br`）；CKEditor 文档里繁体中文的 `zh-tw` 映射到其 `zh` 翻译包。
  `"eng"` 这类合法的 ISO 639-2 代码不再被拒绝。
- **`CKEditorConfig.setLanguage(...)` 被 Builder 覆盖**：未调用 `withLanguage()` 时，Builder 此前仍把
  config 的语言改写为默认 `en`，导致通过 `withConfig()` 设置的 UI 语言（及对象形式的 `content` /
  `textPartLanguage`）失效。现仅在显式调用 `withLanguage()` / `withLocale()` 时覆盖，且只替换 UI 语言、
  保留 `content` 与 `textPartLanguage`；前端同样以 `config.language`（字符串或对象的 `ui`）优先于组件
  `language` 属性，并为其加载翻译包。
- **暗色主题 split button 悬停高亮异常**（[#150](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/150)）：
  CKEditor 49 在旧版变量缺省时回退到亮色基础 token（`--ck-color-base-hover` 等 `#f3f4f7`），insertImage 等
  split button 悬停 / 展开时未被指向的一半呈亮块。暗色主题现覆盖 CKEditor 49 的基础 / 交互 token 与
  `--ck-color-split-button-hover-background`；激活按钮悬停时不再丢失激活态，激活底色改为 `#2563eb`
  （白字 5.2:1，满足 WCAG AA）；工具栏按钮与下拉列表项不再呈灰色方块。
- **暗色主题书签几乎不可见**（[#149](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/149)）：未选中的书签
  图标没有 fill，SVG 默认黑色；现使用正文颜色（亮色近黑、暗色近白）。
- **`AUTO` 主题与 Vaadin 25 系统配色**：`Page#setColorScheme(SYSTEM)` 写入 `theme="light-dark"`，旧实现因字符串含
  `dark` 固定为暗色，而 Lumo 跟随系统；现按词匹配并对 `light-dark` / `dark-light` 跟随 `prefers-color-scheme`。
- **CKEditor 49 误报 `ui-overlay-container-not-configured`**：EditorUI 沿扁平树收集所有祖先 shadow root，
  Vaadin 布局组件都带 shadow root，任何 Flow 视图都会触发该警告，而实际挂载点仍是 `document.body`。
  连接器现为 light DOM 中的宿主显式设置 `ui.overlayContainer = document.body`（与 CKEditor 自身选择一致，
  行为不变）；顶层宿主仍指向宿主，宿主真在 shadow root 内时保留 CKEditor 默认。
- **Dialog 内工具栏下拉面板被裁切**：CKEditor 只按视口挑选下拉展开方向，靠右的下拉（如 Heading）
  向右展开时越出 Vaadin Dialog 内容区、被其 `overflow` 裁掉。宿主位于顶层时，连接器现为主工具栏的
  每个下拉（含溢出分组与嵌套工具栏里的下拉）把 CKEditor 49 的 `panelPositionLimiter` 指向宿主，
  面板优先落在编辑器可见区内。菜单栏（MenuBar）的子菜单没有对应钩子，不在本次修复范围。

## [6.0.0] - 2026-11-14

### Added
- **`CKEditorConfig.setEmoji(EmojiOptions)`**：Emoji 插件选项的类型化入口，含 CKEditor 49.1 新增的
  `definitions`（内联表情库，不再从 URL 下载）以及 `definitionsUrl` / `version` / `skinTone` /
  `dropdownLimit` / `useCustomFont`。
- **运行期编辑器错误上报**：CKEditor 49 移除 Watchdog 与崩溃自动重启，连接器改用 `onEditorError()`
  观察逃逸出编辑器的错误，并以 `EDITOR_RUNTIME_ERROR`（severity `ERROR`、recoverable）触发既有的
  `EditorErrorEvent`；编辑器销毁时自动退订。
- **`CKEditorPlugin.TABLE_LAYOUT`**（`insertTableLayout`）：预设表格布局。premium feature，需商业 plan 与
  license key；由开源 `ckeditor5` umbrella 包导出（不属于 `ckeditor5-premium-features`），`TableLayoutEditing` 带 license 门控。
- **`PremiumPlugin` 新增** CKEditor 49.1 的 `AIChatBalloon`、`AIEditorConfig`、`ProposedChanges`、
  `RealTimeContentFetcher`，并补齐 CloudServices 依赖登记。

### Removed
- **`PremiumPlugin.REAL_TIME_COLLABORATION`**：`"RealTimeCollaboration"` 只是包名，
  `ckeditor5-premium-features` 从未导出同名插件类（48、49 均经真实 import 核验），加载时只会得到
  "Premium plugin not found" 警告。请改用 `REAL_TIME_COLLABORATIVE_EDITING` 等具体插件。
- **`PremiumPlugin.TABLE_LAYOUT`**：该插件不在 premium 包里，经 premium 通道加载同样静默失败；
  迁移为 `CKEditorPlugin.TABLE_LAYOUT`。

### Changed
- **CKEditor 5（`ckeditor5`、`ckeditor5-premium-features`）：48.5.2 → 49.1.0**。49.0 为主版本，
  对集成方可见的变化：
  - 默认主题刷新（新的三层 CSS 设计令牌），工具栏 / 面板 / 对话框外观与 `.ck-content`
    的引用块、代码块、水平线颜色均有变化。旧 `--ck-color-*` 变量名作为覆盖入口仍有效，
    本库的 `DARK_THEME_VARS` 暗色覆盖经实测在 49 下继续生效；需要保留旧外观的应用可按
    CKEditor 的 [主题迁移指南](https://ckeditor.com/docs/ckeditor5/latest/updating/guides/migration-to-refreshed-theme.html)
    加载旧版预设。
  - 移除 `@ckeditor/ckeditor5-watchdog` 与崩溃后自动重启；本库从未依赖 watchdog，无需迁移。
  - 字体颜色 / 表格颜色默认调色板改为 120 色 Material 色板、色网 12 列；显式配置过
    `fontColor.colors` 等的应用不受影响。
  - 构建目标升为 ES2023、样式表改用原生 CSS 嵌套；Vaadin 25.3 的 Vite 目标
    （Chrome 152 / Firefox 140 / Safari 17.6）均已支持。
  - 新增 `ui.overlayContainer`，本库借此替换了 #143 / #144 修复中的手动搬移逻辑（见下）。
- **Vaadin 25.3.0 → 25.3.5**（维护版本，Flow 25.3.7、Flow Components 25.3.5、Web Components 25.3.5）。

### Fixed
- **Vaadin Dialog 内 CKEditor 浮层与全屏被盖住**（[#143](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/143)、
  [#144](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/144)）。Vaadin 25 的 Dialog 以 `popover`
  进入浏览器顶层，CKEditor 挂在 `document.body` 上的对话框 / 气泡容器与全屏容器无论 z-index 多大都在
  Dialog 之下，模态 Dialog 还会屏蔽它们的指针事件；原 #56 的 z-index 提升在 25.3 下已不再命中。
  现在宿主位于顶层时，连接器把 CKEditor 49 的 `ui.overlayContainer` 指向 `<vaadin-ckeditor>`，
  浮层容器与全屏容器由 CKEditor 建在宿主内，连接器再让两者各自以 `popover="manual"` 进入顶层
  （躲开 Dialog 内容区的 `clip-path`），用户与编辑器交互时重新置顶。显式配置
  `ui.overlayContainer` / `fullscreen.container` 时尊重调用方选择。特殊字符、链接气泡、查找替换、全屏等在 VISUAL / MODELESS 下均可用。
- **只选 `SPECIAL_CHARACTERS` 时面板为空**（[#143](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/143)）：
  CKEditor 要求至少一个字符分类插件。`AUTO_RESOLVE` / `AUTO_RESOLVE_WITH_RECOMMENDED` 现在会在
  未选任何分类时自动补上 `SPECIAL_CHARACTERS_ESSENTIALS`，`STRICT` 把缺少分类报为依赖缺失；
  已显式选择分类（如 `SPECIAL_CHARACTERS_LATIN`）时尊重原选择，`MANUAL` 模式不做任何补充。
- **暗色主题下 Style 面板标签不可读**（[#145](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/145)）：
  CKEditor 把标签底色硬编码为 `#f0f0f0`，与暗色下近白的文字叠在一起。暗色变量现在覆盖
  `--ck-style-panel-button-label-background` 及其 hover 变体。

## [5.5.0] - 2026-10-03

### Added
- **性能测试套件**（[#137](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/137)）：
  Playwright 性能套件（初始化、同页多实例、大文档、挂载 / 卸载泄漏、首屏）、
  `perf/budgets.json` 集中预算、`perf.yml` CI 工作流，以及服务端开销测试
  `ServerFootprintTest` / `SerializationTest`。详见 `e2e/README.md`「性能测试」。

### Fixed
- **`frontendHotdeploy=true` 下编辑器白屏转圈**（[#120](https://github.com/wontlost-ltd/vaadin-ckeditor/issues/120)）。
  **更正 5.4.1 的结论**：该问题并非由 Vaadin 25.3.0 修复，也不是缺包。连接器以源 TS 分发，
  hotdeploy 下由 Vite 实时转译，rolldown 把 Lit 装饰器降级为从 `@oxc-project/runtime` 导入的
  `_decorate` helper；该版本编码的路径在非根 servlet context path（如 `/App`）下走不通
  `/VAADIN/@id/` 开发代理而 404。现在改用 Lit 原生的静态 `properties` +
  `customElements.define`，转译产物不再含装饰器。反应式字段以 `declare` 声明、默认值在构造器
  中赋值，使其在消费者 tsconfig 的任一 `useDefineForClassFields` 取值下都保持反应性
  （Vaadin 25.2 及更早不为 `jar-resources` 生成 tsconfig）。重复注册 `vaadin-ckeditor`
  时改为告警而非抛错。已在 `-Photdeploy` + context path `/App` 下实机验证。
- **卸载时泄漏整个编辑器**：组件从 DOM 断开时此前跳过 `editor.destroy()`、寄望 GC 回收，
  但 CKEditor 挂在 window / document 上的定时器与监听器使其永远无法回收——每次导航、
  每次把编辑器移出布局都泄漏一个完整实例（约 88 个 DOM 节点、88 个监听器、800 KB 堆）。
  现在所有卸载路径都真正销毁实例（带超时兜底），且超时计时器在销毁完成后即被清除。
- **大文档下发与回传重复传输**：`setValue()` 的内容此前经属性与 `executeJs` 各传一份，
  客户端 `setData` 执行两次；客户端每次变更又把文档以「旧内容 + 新内容 + 新内容」三份回传。
  现在下发与回传各只传一份（旧内容由服务端镜像补全；服务端改值或协作变更之后的第一次上报
  仍显式携带旧内容，避免被 disabled / inert 丢弃的上报使镜像过期），
  1 MB 文档 `setValue` 由约 5.5 s 降至约 1.4 s。
- **`setMinimapEnabled(true)` 不生效**：Minimap 插件被「需要特殊配置」规则自动剔除，
  而其必需配置正是由连接器注入的。现在 decoupled 编辑器启用 minimap 时自动加载该插件。
- **组件无法随 Vaadin 会话序列化**：`CKEditorConfig`、内部管理器与处理器接口未实现
  `Serializable`，会话持久化 / 集群复制时抛 `NotSerializableException`。现在可完整往返；
  不可序列化的 autosave 回调会被丢弃并记录警告，而不再拖垮整个会话。

### Changed
- `ContentChangeEvent` 仅在注册了监听器时由客户端上报（此前无论有无监听器都发送整份文档）。
  事件内容与触发顺序不变；客户端 ↔ 服务端的内部 RPC `fireContentChange` 由合并后的
  `syncContent` 取代（同一 jar 内的前后端协议，无需迁移）。
- `HtmlSanitizer`、`ErrorHandler`、`UploadHandler` 现继承 `Serializable`（源码兼容；
  lambda 自动成为可序列化）。`HtmlSanitizer.withSafelist(...)` 因 jsoup `Safelist`
  不可序列化，返回的净化器仍无法随会话序列化，已在 Javadoc 注明。

## [5.4.1] - 2026-09-26

### Changed
- **显式 import `junit-bom`**（置于 `vaadin-bom` 之前），JUnit 版本改由新增的
  `${junit.version}` 单点控制，依赖声明处不再写死版本。
  这是**预防性加固，非缺陷修复**：已实测当前 `vaadin-bom` 25.3.0 不管理 JUnit，
  单写依赖声明可正常工作，把版本提到 6.1.3 时六个构件也能齐平、563 项测试全通过。
  加固的动机是将来一旦引入任何管理 JUnit 的 BOM（如 `spring-boot-dependencies`，
  其 `junit-jupiter.version` 会覆盖依赖声明处的版本——同批次的 `vaadin-agui`
  正因此把声明的 6.1.3 静默解析成 6.0.3），版本就会分裂成混合状态，
  surefire 随即因 JUnit jar 版本不一致而 `NoClassDefFoundError`、测试一个都跑不起来。
  该类失败只在 `mvn verify` 下暴露，`mvn test` 不触发，排查成本高，故预先固化。
  本次解析版本维持 6.0.3 不变，无行为变更。

### Security
- **`vitest`、`@vitest/coverage-v8`：4.1.9 → 4.1.11**（devDependency）。
  修复 `@vitest/mocker` 的 Path Traversal / Arbitrary File Read 公告
  （影响范围 2.1.0 – 4.1.10），`npm audit` 由 3 moderate 降为 **0**。
  取 4.1.11 而非 Dependabot 提议的 5.0.1：前者是 4.x 线内的最小修复版本，
  不跨 major，避免为一个仅影响开发期依赖的公告引入测试框架的破坏性变更。
  该依赖不随 jar 分发，`npm audit --omit=dev` 此前即为 0 vulnerabilities，
  故对消费端无影响。

### Changed
- **Vaadin Platform：25.2.6 → 25.3.0**（根 `pom.xml`、`ckeditor-vaadin-testbench/pom.xml`、
  `examples/spring-boot-sample/pom.xml`）。
- **CKEditor 5（`ckeditor5`、`ckeditor5-premium-features`）：48.5.0 → 48.5.2**。
  patch 版本升级。同步更新全部版本锚点：前端 `package.json` 与 `package-lock.json`、
  `@NpmPackage` 注解（`VaadinCKEditor`、`VaadinCKEditorPremium`）、
  `VaadinCKEditorPremium.getVersion()` 返回值、示例应用 `package.json`
  （由 `vaadin:build-frontend` 重新生成）。
  已复核 issue #122 的修复前提在 48.5.2 下依然成立：逐字节比对
  `@ckeditor/ckeditor5-core` 48.5.0 与 48.5.2 的 `dist/index.js`，二者**完全相同**
  （两版本间仅 `package.json` 与 `LICENSE.md` 有差异），故 `Context#_removeEditor`
  与 `Collection#add` 的行为未变，该修复继续必要且有效。

### Fixed
- **Vaadin 25.3.0 的 `vaadin-bom` 不再 import `tools.jackson:jackson-bom`**，
  导致本项目 `tools.jackson.core:jackson-databind`（不写 version，依赖 BOM 管理）
  失去版本来源、Maven 构建直接失败（`'dependencies.dependency.version' ... is missing`）。
  修复方式为在 `dependencyManagement` 中显式 import `tools.jackson:jackson-bom`，
  版本由新增的 `${jackson3.version}` 属性单点控制，取值 3.1.5 —— 与
  `vaadin-core:25.3.0` 传递引入的 Jackson 版本一致，保持跟随 Vaadin 的安全基线，
  同时延续“不在依赖声明处写死版本”的既有约定（避免把消费端拉回旧版）。
  该问题由 Matti Tahvonen 在 PR #129 中独立指出（"Vaadin 25.3 will stop declaring that"），
  本处采用 BOM import 而非在依赖声明处写死版本，两者解析到的版本一致。
- **`frontendHotdeploy=true` 下 UI 无限转圈**（issue #120）——**由 Vaadin 25.3.0 修复，本库无需改动**。
  > **更正（5.5.0）**：此结论有误，报告者在 25.3.0 上仍可复现。真正的根因与修复见 [5.5.0]。
  根因是 rolldown 会把 TS 装饰器降级为 `@oxc-project/runtime` 的辅助模块 import，
  但该包此前**无人声明**（rolldown 只依赖 `@oxc-project/types`），dev server 模式下
  辅助模块 404。Vaadin 25.3.0 起已在生成的 `package.json` 中自行声明
  `@oxc-project/runtime`，该包现已存在于依赖树中。
  已用示例应用的 `-Photdeploy` 档实机验证（Vite 8.3.0 / rolldown 1.2.9）：
  连接器实际发出的 import 为 `.../@oxc-project+runtime@0.150.0/helpers/esm/decorate.js`，
  返回 **200**；浏览器打开 `/classic` 后编辑器正常渲染并可输入，
  无失败请求、无 console 错误。故先前考虑的 `@NpmPackage("@oxc-project/runtime")`
  固定版本方案**不再需要**——那样反而会把版本钉死、与 Vaadin 自带声明冲突。

## [5.4.0] - 2026-09-06

### Changed
- **CKEditor 5（`ckeditor5`、`ckeditor5-premium-features`）：48.4.0 → 48.5.0**。
  minor 版本升级，官方 changelog 的 48.5.0 段落**未列出任何 breaking change**
  （其余 MINOR BREAKING CHANGES 小节均属更早版本）。新增内容集中在 premium 侧：
  AI Chat 的 GHS 感知与 Context Library、Revision History 的 `showAISource`；
  免费侧仅表格缺陷修复（列宽在有纵向滚动条时缩水、嵌套表最后一列 resize 撑满父表、
  GHS 保留 `content-table`/`layout-table` 类）。
  同步更新四处版本锚点：前端 `package.json`、`@NpmPackage` 注解（`VaadinCKEditor`、
  `VaadinCKEditorPremium`）、`getPremiumVersion()` 返回值、示例应用 `package.json`。
  已复核 issue #122 的修复前提在 48.5.0 下依然成立：`Context#_removeEditor` 实现逐字未变，
  `Collection#add` 仍会为无 `.id` 的实例自动生成 `uid()` 并写回（实测 `has()` 在覆盖 id 后
  仍失配），故该修复继续必要且有效。`npm audit` 报告 0 vulnerabilities。

### Fixed
- **换父容器时 `destroy()` 无限递归卡死标签页**（前端，严重，issue #122）。
  连接器在 `Editor.create()` 完成后覆盖了 editor 实例的 `.id`，但该实例在**构造期间**
  就已注册进自己的私有 Context：`Context#_addEditor` → `Collection#add` →
  `_getItemIdBeforeAdding()` 发现新实例没有 `.id`，会自动生成 `uid()` **写回实例**
  并以该值为键存入 `_itemMap`。事后覆盖 `.id` 使实例与其在 `_itemMap` 中的键脱钩：
  `destroy()` → `Context#_removeEditor()` → `editors.has(editor)` 失配 → `remove()`
  从不执行 → 编辑器永远留在 `context.editors` → `_contextOwner === editor` 成立而
  调用 `Context#destroy()` → 后者遍历仍含该编辑器的 `editors` 再次 `destroy()`
  → 无限递归。该递归跨 `await` 边界（`Context#destroy` 用 `Promise.all`），
  因此表现为微任务饥饿、主线程被占满，而**不是** `RangeError` 栈溢出。
  触发场景：编辑器在**保持连接**的前提下被换父（如 Vaadin 在同一次往返内做
  `SplitLayout` 槽位重分配），此路径会真正调用 `editor.destroy()`。
  修复方式是移除该赋值——`editor.id` 在整个代码库中从无读取方，属死代码；
  组件侧 `editorId`（DOM id、只读锁 id、上传 id）契约完全不变，无迁移步骤。
  已对照 CKEditor 48.4.0 源码逐行核实根因，并新增单测与 E2E 双重回归。
- **上传适配器猴补丁从不还原导致编辑器泄漏**（前端，严重）。
  `setupCustomUploadAdapter()` 把自建工厂写到 CKEditor `FileRepository` 插件的
  `createUploadAdapter` 上，该工厂闭包捕获了 `this`（Lit 元素），形成
  「插件 → 闭包 → 组件 → 整棵 DOM 子树」的引用链，而全仓无任何还原代码。
  由于 `destroyEditor()` 在组件已断开时会跳过 `editor.destroy()`（交给 GC），
  CKEditor 自身不拆卸插件，这条链会把整个编辑器钉住——每次路由往返泄漏一个实例。
  修复：捕获原值并登记还原动作到 `listenerCleanups`，该数组在 `destroyEditor()` 的
  `isDisconnected` 提前 return **之前**被无条件遍历执行。还原成 `undefined` 是安全的：
  CKEditor 的 `createLoader()` 有 `if (!this.createUploadAdapter)` 守卫，仅告警返回 null。
  该缺陷与 issue #122 正交，由全仓扫描顺带查出。

### Documentation
- 修正 `MediaEmbedResize` 可用性的描述（`media-embed-resize.ts`、`CKEditorConfig#setMediaEmbedResizable`）。
  原注释称该插件"由 umbrella `ckeditor5` 包导出，type 与 runtime 两层均可解析"，
  但实测 **48.4.0 与 48.5.0 的 umbrella 产物中均不含该符号**（`dist/index.d.ts` 与
  `dist/ckeditor5.js` 两层皆无）。这意味着 `loadMediaEmbedResizePlugin()` 的
  `?? null` 分支是常态而非异常路径——启用 `setMediaEmbedResizable(true)` 会静默降级为不可缩放。
  这是既有描述失准，非本次升级引入；代码行为本身正确（优雅降级、不阻断编辑器创建），故仅修文档。

### Added
- DevTools 手工排查指引（`docs/USER_GUIDE.md`、`docs/QUICK_REFERENCE.md`）：
  `$0.editorId` / `$0.editor` / `getData()` / 按 id 反查 / 列出页面全部编辑器。
  并说明 `editor` 虽在 TypeScript 中声明为 `private`，但那只是编译期约束，
  运行时（含生产构建）可正常访问；以及 `editor.id` 是 CKEditor 内部 id，
  识别编辑器应使用 `$0.editorId`。全部片段已在生产构建上实机验证。
- 澄清 `window.VAADIN_CKEDITOR_DEBUG` 在模块加载时求值一次，需**先设置再刷新页面**。

## [5.3.3] - 2026-08-26

### Fixed
- **builder 配置的 `ErrorHandler` 从不触发**（严重）。`setErrorHandlerInternal()` 只写字段，
  未像公开 setter 那样把 handler 接到 `EventDispatcher` 上，导致
  `.withErrorHandler(h).build()` 之后 `h` 永远不会被调用——消费端的错误处理静默失效。
  修复方式与 `contentManager`、`uploadManager` 保持一致：在 `initializeManagers()`
  中统一从字段装配。实测：修复前 builder 路径回调 0 次 / setter 路径 1 次，修复后均为 1 次。
- **`getToolbarStyle()` 丢失全部 per-button 样式**（严重）。重建时只读取 9 个标量字段而漏掉
  `buttonStyles`，使 `setToolbarStyle(getToolbarStyle())` 这类「读-改-写」永久销毁按钮样式。
  实测修复后 round-trip 完全保真。
- **三个内置 preset 在 STRICT 依赖模式下无法构建**（严重）。补齐
  `AI_DOCUMENT`（缺 `CLOUD_SERVICES_CORE`）、`EMAIL`（缺 `CLIPBOARD`）、
  `NOTION`（缺 `CLIPBOARD`/`WIDGET`/`WIDGET_TOOLBAR_REPOSITORY`）。
  实测：修复前 9 个 preset 有 3 个在 STRICT 下抛 `IllegalStateException`，修复后全部可构建。
- `validateDependencies()` 改为按**传递闭包**报告缺失项。原实现只检查直接依赖，
  与传递解析的 `resolve()` 在诊断范围上不一致：例如只声明 `SIMPLE_UPLOAD_ADAPTER` 时
  原先仅报 `IMAGE_UPLOAD`，遗漏其再依赖的 `IMAGE`。
  这是**诊断信息的完善，不是判定口径收紧**——已枚举全部插件验证：
  「原先通过、现在被拒」的数量为 0（若直接依赖已满足，其依赖必然也在集合中）。
- **上传去重集合只增不减**。`notifiedUploadIds` 在正常完成路径从不清理，
  长会话下持续泄漏。新增 `retireUpload()` 在终态释放登记信息。
  实测：200 次上传后集合从 200 降为 0，且同一 ID 再次上传可正常回调。
  注意 early-failure 路径**不**释放，以维持既有的「同一 uploadId 只通知一次」契约。
- **编辑器重挂载后永不重建**（前端，严重）。创建逻辑绑在 `firstUpdated()`（Lit 每实例只调一次），
  而 `disconnectedCallback` 会销毁编辑器，导致「移出 DOM 再放回」后只剩空白容器
  （Vaadin 中 `remove()/add()`、布局间移动、Tab 切换等场景常见）。改为在
  `connectedCallback` 中按需重建。
- **异步创建期间断开会留下孤儿编辑器**（前端，严重）。`create()` 解析可能晚于
  `disconnectedCallback`，而结果被无条件赋值给 `this.editor`，此时已无人负责销毁——
  每次路由往返泄漏一个完整编辑器实例。改为 await 之后重新检查连接状态并立即销毁孤儿。
- **标注侧栏 scroll 监听从未注销**（前端）。每次 `onEditorReady` 都会叠加监听器，
  造成滚动卡顿与组件泄漏；相邻的 `MutationObserver` 已有防叠加处理，此处补齐。
- **属性路径写回 `editorData` 会绕过 `apiChangeDepth`**（前端）。直接调用 `setData` 会让
  服务端推送的内容被判定为用户输入并回传服务端（issue #38 的问题经此路径复现），
  且跳过源码视图刷新（issue #57）。改为统一走 `updateData()`。
- `CKEditorConfig.configs` 改为同步 Map。实测 8 线程并发写入会静默丢失约 3 万次写入且不抛异常。
- `toJson()` / `getConfigs()` 改为返回深拷贝。此前返回值与内部配置共享可变子节点，
  调用方修改「快照」会反向污染真实配置。
- `firstUpdated` 中 `createEditor()` 的 unhandled rejection 兜底。

以下三项由交叉审查（Codex）发现，均为上述修复的边界遗漏，已一并解决：
- **同一 tick 内 remove→add 时重建被跳过**。销毁被延迟到 microtask，而实测回调顺序是
  `disconnectedCallback → connectedCallback → destroy microtask`，故 `connectedCallback`
  执行时 `editor` 尚未清空、重建守卫直接返回，随后编辑器被销毁却无人重建。
  改为在销毁完成后补判一次（`recreateEditorOnReconnect()` 由两处共用）。
- **「创建中断开、创建结束前又重连」漏唤醒**。孤儿销毁路径不经过 `destroyEditor()`，
  拿不到上述 microtask 补偿；而 `connectedCallback` 早已在 `isCreating=true` 时返回。
  改为在孤儿销毁后同样补触发一次重建判定。
- **同一 uploadId 重复登记时会互相删除**。`UploadManager` 的清理按裸 `uploadId` 进行，
  一旦同一 ID 上先后存在两个 task（服务端不校验 ID 唯一性，且 `handleUpload` 会
  无条件覆盖登记），先结束的一方会把另一方从 `activeTasks` 中移除，
  导致后者无法取消、状态查询失效。所有 `activeTasks.remove` 改为两参数原子删除
  （仅当映射仍指向本次 task 时才删）；重复通知守卫的键也由裸 uploadId 改为
  **`UploadTask` 实例本身**，按实例隔离——释放时机因此不再需要
  「该 ID 是否还有活跃任务」这类非原子判断，窗口期问题随之消失。

  说明：前端当前**不会**产生重复 ID——`UploadAdapterManager` 实例在组件重挂载后
  被复用（`if (!this.uploadManager)`），其计数器不随 `cleanup()` 重置，
  已实测确认 `cleanup()` 前后为 `upload-ed-1` → `upload-ed-2`。
  因此这些修复属于服务端的**纵深防御**：`handleUpload` 是 `@ClientCallable`，
  ID 由客户端提供、服务端不应假定其唯一。
- **孤儿销毁后的补偿重建时机错误**。原先用 `queueMicrotask` 触发，实测该 microtask
  会排在外层 `async` 函数的 `finally` **之前**，届时 `isCreating` 尚未复位、
  守卫直接返回，补偿失效、组件仍永久空白。改为置标志位、由 `finally` 在释放
  创建锁之后消费。
- **创建锁存在并发窗口**。`canCreateEditor()` 检查与 `isCreating = true` 之间隔着
  `await waitForPreviousEditorCleanup()`，两个并发调用者可能都通过检查并各建一个
  编辑器。改为先占锁再 await，并让守卫只依据 `isCreating`（`createPromise` 直到
  await 之后才赋值，要求两者同时成立会在该窗口内放行第二个调用者）。
- **失败路径仍会强引用整个 `UploadTask`**。handler 返回 null 或同步抛异常时
  `notifyError` 带 task 调用，而该路径不经过 `retireUpload`，守卫集合会一直持有
  该 task。已补充释放。
- **有界等待的挂起被换了个入口**。第一次修复给孤儿销毁加了超时防挂起，但随后
  让 `waitForPreviousEditorCleanup()` 无界 `await` 同一个 promise——detached 下
  CKEditor 的 `destroy()` 可能永不 settle，于是 `isCreating` 被永久占用、重连后
  依旧空白。改为等待也走 `Promise.race` 超时。
- **迟到的销毁会清空新编辑器**（DOM 所有权）。`Promise.race` 只停止等待、**不取消**
  底层 `destroy()`；而 CKEditor 的 `ElementApiMixin.updateSourceElement()` 末尾执行
  `setDataInElement(this.sourceElement, ...)`，其实现是 `el.innerHTML = data`
  （见 `@ckeditor/ckeditor5-utils`）——写回目标正是我们传给 `Editor.create()` 的容器，
  而重连复用同一节点（`editorId` 是 `@property`）。因此超时后新增
  `detachStaleEditorContainer()`：用同 id、同 class 的**新节点**替换容器，
  陈旧实例持有的成为游离节点，其写回不再影响页面。
  新容器的 class 取自常量 `EDITOR_CONTENT_CLASS`（同时用于 render() 的三处模板），
  而非沿用 `stale.className`——后者可能已被 CKEditor 注入运行时 class。
- **换节点后 Lit 未重新绑定**。仅调用 `requestUpdate()` 不够：Lit 3 的模板实例在首次
  克隆时就绑定了 `AttributePart`，不会重新扫描被外部 `replaceChild` 的节点。
  实测此后把 `editorId` 改为新值，Lit 会写到**已游离的旧节点**上。该路径可达
  （`setId()` 是公开 API）。改为先 `render(nothing, renderRoot)` 丢弃旧模板实例
  再触发更新，实测动态更新可正确落到页面节点。
- **`destroyPromise` 的清空未按身份比对**。`destroyEditor()` 中无条件置 null，
  会抹掉后登记的孤儿销毁，重新打开上述所有权漏洞。已改为按身份比对。

### Added
- `setSanitizeOnInput(boolean)` / `withSanitizeOnInput(boolean)`：可选的「客户端输入即净化」。
  背景：本组件继承 `CustomField<String>`，`Binder` 读取的是 `getValue()`，
  而 `setHtmlSanitizer()` 仅作用于 `getSanitizedValue()`——即配置了净化器 + 使用 Binder
  的用户实际得不到任何净化。开启本开关后，客户端内容在写入模型时即被净化，
  `getValue()`、Binder 与 `ValueChangeEvent` 均受保护；服务端自行 `setValue()` 的内容
  视为可信来源，不受影响。**默认关闭以保持向后兼容**，并已在 `getValue()` 的 Javadoc 中
  明确标注其返回未净化内容及对 Binder 的影响。

### Changed
- **CI 现在运行前端测试**：新增 `frontend` job 执行 `npm ci && npm run typecheck && npm test`。
  此前 171 个 vitest 用例与 `tsc --noEmit` 从未在 CI 中运行过（Maven 只把 `.ts` 当资源复制），
  类型错误会直到消费端 Vaadin 构建时才暴露。CI 同时开始编译 testbench 模块
  （该模块不在根 reactor 中，此前完全无覆盖），并在发布 tag 上触发。
- **发布增加 CI 门禁**：`publish.yml` 与 `publish-testbench.yml` 新增 `verify-ci` 前置 job，
  断言待发布 commit 在 `main` 上且其 CI 结论为 success。Maven Central 不可撤回，
  此前 tag 一推即发布，且 `workflow_dispatch` 可从任意分支触发。
  同时把 testbench 工作流中更严格的全串 SemVer 校验回填到主工作流。
- **发布产物不再包含测试资产**：`maven-jar-plugin` 补充排除 `*.test.ts`、`test-mocks/`、
  `vitest.config.ts`（此前约占 jar 的 46%，且 import 消费端不会安装的 vitest）；
  `maven-source-plugin` 补充独立的 excludes——它不继承 jar-plugin 配置，本地构建
  （存在 node_modules）产出的 sources jar 达 49MB/约 2 万个文件。
  实测 sources jar 由 49.6MB 降至 187KB。

### Tests
- 新增 `VersionSyncTest`：把 6 处版本常量的漂移变成构建失败。此前唯一约束是一句注释，
  发布流程也只校验 tag↔pom 一对关系，实践中已发生过漏改。
- 净化器测试补充判别性断言与 XSS 向量覆盖。原断言「`<script>` 被移除」是同义反复——
  jsoup 在任何 Safelist 下都会移除 `<script>`，把 BASIC 误改成 `relaxed()` 也照样全绿；
  已用变异测试确认新断言能捕获该降级。同时补齐 `onerror`/`onclick`/`javascript:`/`onload`
  在三种策略下的剥离断言。
- 上传大小上限与 MIME 白名单补充 `upload()` 层的行为断言（此前这两个校验分支从未被执行，
  删掉也不会有测试失败），已用变异测试确认有效。
- 替换 `theme-manager.test.ts` 中恒成立的 `expect(true).toBe(true)`。
- 新增 `reconnect-decision.ts`：把「重挂载后是否应重建编辑器」的判定抽成纯函数并配 9 个单测
  （含同 tick remove→add 与创建中断开两条完整时序），沿用本仓既有的
  「提取纯函数以便测试」模式，避免为覆盖生命周期而 mock 整个 CKEditor。
- 补充判别性测试：ErrorHandler 真实回调（非仅 getter）、全部 preset 在 STRICT 下可构建、
  传递依赖缺失可被发现、toolbarStyle 读-改-写保真、三个快照方法均为深拷贝、
  上传跨代复用与跨代重叠。多数已用变异测试验证其确能捕获对应缺陷。

### Security
- 修复 Dependabot 报告的 4 个依赖漏洞，其中 2 个属运行时（随包分发、影响消费端），
  2 个属开发期（`vitest` 传递依赖，不进入发布产物）。

- **jsoup 1.18.3 → 1.23.1**（运行时，CVE-2026-71497）。该漏洞使 `Cleaner` 在处理
  自定义 raw-text 元素时可能放行本应被清理的标记。本库 `HtmlSanitizer` 正是通过
  `Jsoup.clean(html, Safelist)` 做 HTML 净化，属于直接受影响的代码路径，
  故必须升级。全部 13 个 sanitizer 相关用例升级后仍通过。

- **jackson-databind 移除写死的 3.1.4**（运行时，CVE-2026-59889）。修复方式不是
  手动改成 3.1.5，而是**删除 `<version>` 声明**改由 `vaadin-bom` 管理——Vaadin 25.2.6
  已透传 `tools.jackson:jackson-bom` 并锁定 3.1.5（即修复版本）。此前写死 3.1.4 会
  覆盖 BOM，反而把消费端从 Vaadin 的安全基线上拉回旧版本。改为跟随 BOM 后，
  后续 Vaadin 升级可自动获得 Jackson 安全补丁，无需再手动跟。

- **postcss 8.5.15 → 8.5.26**（开发期，CVE-2026-73646 / CVE-2026-69153）。经
  `npm ls` 确认其来源是 `vitest → vite` 的传递依赖，仅用于本地测试，不随
  jar 分发，消费端不受影响。通过 `npm update vite`（vite 8.1.0 → 8.2.2，其
  依赖约束为 `postcss ^8.5.26`）在 lockfile 层面修复，`package.json` 未改动，
  `ckeditor5` 仍精确锁定 48.4.0。修复后 `npm audit` 报告 0 vulnerabilities。

## [5.3.2] - 2026-08-25

### Changed
- Vaadin Platform: 25.2.0 → 25.2.6（根 `pom.xml`、`ckeditor-vaadin-testbench/pom.xml`
  与 `examples/spring-boot-sample/pom.xml`）。补丁版升级，无 API 变更；`vaadin-bom`
  继续统一管理 `vaadin-core` 与 `vaadin-testbench-core` 的版本。
- CKEditor 5（`ckeditor5`、`ckeditor5-premium-features`）：48.2.0 → 48.4.0。
  同步更新前端 `package.json` 精确 pin、`VaadinCKEditor` 与 `VaadinCKEditorPremium`
  上的 `@NpmPackage` 注解，以及 `VaadinCKEditorPremium.getVersion()`
  （该值向消费端声明需要自行安装的 premium 包版本，两者必须同版本）。

  验证：`tsc --noEmit` 在 48.4.0 下零报错，说明 `plugin-resolver.ts` 中导入的
  全部插件符号在新版 umbrella 包中依然存在，无需代码适配。

### Fixed
- 修复 `upload-adapter.test.ts` 的偶发失败（既有问题，非本次升级引入；已在升级前的
  48.2.0 基线上复现）。根因：`upload()` 在调用 `server.handleFileUpload` 之前需先
  `await fileToBase64()`（内部是真实 `FileReader`），该耗时由 jsdom 的 I/O 调度决定、
  无上界；而用例用固定 `setTimeout(10)` 等待后即读取 `mock.calls[0][0]`，机器负载高时
  调用尚未发生，遂抛 `Cannot read properties of undefined`。

  修复方式：新增 `waitForUploadCall()` 辅助函数，轮询"调用已发生"这一真实条件
  （带 2s 上限与明确超时信息）替代猜测时长，共替换 8 处固定延时。其中
  `should handle abort during active upload` 一例的固定延时还存在语义问题——延时
  到期时上传可能尚未开始，`abort()` 命中的并非 active upload 分支，一并修正。

  验证：`upload-adapter` 单文件连续 13 次通过（含 4 路 `yes` 占满 CPU 的负载场景
  下 5 次），全量前端套件连续 5 次 171/171 通过。

## [5.3.1] - 2026-06-26

### Added
- Caret/focus control API on `VaadinCKEditor` (issue #52): `setCaretToStart()`,
  `setCaretToEnd()`, `focusEditor()`. Useful when leading block content (e.g. a
  table letterhead) would otherwise be auto-selected on focus — move the caret
  to the start so nothing is highlighted.
- Resizable embedded media (issue #71): `CKEditorConfig.setMediaEmbedResizable(true)`
  enables drag-to-resize handles on embedded media (videos). Backed by CKEditor's
  `MediaEmbedResize` plugin. The frontend loads it on demand from the `ckeditor5`
  umbrella package only when the flag is enabled; load failures (e.g. missing
  commercial license — see below) degrade silently. Requires `CKEditorPlugin.MEDIA_EMBED`.
- Free media-embed companion plugins, exported by the `ckeditor5` umbrella and now
  registered as built-in `CKEditorPlugin` constants:
  - `MEDIA_EMBED_STYLE` (`MediaEmbedStyle`) — alignment/styling for embedded media
    (`mediaEmbed:alignLeft` / `alignCenter` / `alignRight` toolbar items); the sibling
    feature of the resize support above. Not auto-loaded by `MEDIA_EMBED`, so it must
    be selected explicitly.
  - `MEDIA_EMBED_TOOLBAR` (`MediaEmbedToolbar`) — floating toolbar shown when an
    embedded media widget is selected (hosts the style/alignment buttons).
  - `AUTO_MEDIA_EMBED` (`AutoMediaEmbed`) — auto-converts pasted media links into embeds.
- `CKFINDER` (`CKFinder`) — CKFinder file-manager integration plugin. The plugin class
  itself is free (umbrella-exported); using it requires `config.ckfinder.uploadUrl` and
  a CKFinder server backend, so it is treated as a config-required plugin (filtered out
  of auto-select unless `setAllowConfigRequiredPlugins(true)` is set).
- `CKEditorConfig.setMediaEmbedToolbar(String...)` — fluent setter that writes media
  toolbar buttons to `config.mediaEmbed.toolbar` (where `MediaEmbedStyle`'s alignment
  buttons such as `mediaEmbed:alignLeft` must live, not the top-level `config.toolbar`).
  Empty/null input writes nothing (no empty-array noise).
- Optional `ckeditor-vaadin-testbench` module providing `VaadinCKEditorElement` — a
  type-safe Vaadin TestBench page object for the `vaadin-ckeditor` component
  (`getData`/`setData`/`insertText`/`setReadOnly`/`focusEditor`/`setCaretToStart`/`End`
  plus key property getters). Vaadin TestBench is a commercial (Premium) feature: the
  module depends on `vaadin-testbench-core` with `provided` scope and does not bundle
  TestBench at runtime, so the core addon stays free of the Premium dependency. Consumers
  bring their own TestBench dependency and license to run tests.

### Changed
- `media-embed-resize.ts`: the on-demand `MediaEmbedResize` loader now imports from the
  `ckeditor5` umbrella package instead of the `@ckeditor/ckeditor5-media-embed` subpackage.
  Verified against the installed 48.2.0 artifacts: the umbrella re-exports the whole
  media-embed subpackage (`export * from '@ckeditor/ckeditor5-media-embed'`), so
  `import { MediaEmbedResize } from 'ckeditor5'` resolves. Importing from the umbrella
  (rather than mixing umbrella + subpackage entry points) avoids the risk of resolving
  two distinct class instances. Corrects the prior comment that claimed the plugin was
  "free" and "not umbrella-exported": it *is* umbrella-exported, but its
  `MediaEmbedResizeEditing` dependency has `isPremiumPlugin === true`, so loading it under
  a GPL license triggers CKEditor's license check — it is effectively a premium feature.

### Removed
- **Breaking:** `CKEditorPlugin.LINE_HEIGHT` removed from the free built-in plugin enum.
  `LineHeight` is a **premium** feature in CKEditor 48.x — it is not exported by the
  `ckeditor5` umbrella package (only by `ckeditor5-premium-features`, where its class
  reports `isPremiumPlugin === true`) and was never registered in the TypeScript
  `PLUGIN_REGISTRY`, so `withPlugins(CKEditorPlugin.LINE_HEIGHT)` produced a
  "Plugin not found in registry" error at runtime. The premium definition already exists
  as `VaadinCKEditorPremium.PremiumPlugin.LINE_HEIGHT`.
  - **Migration:** replace `withPlugins(CKEditorPlugin.LINE_HEIGHT)` with
    `addCustomPlugin(CustomPlugin.fromPremium("LineHeight"))` and configure a commercial
    license key.

## [5.3.0] - 2026-06-26

### Changed
- Vaadin Platform: 25.1.6 → 25.2.0 (root addon `pom.xml` + `examples/spring-boot-sample/pom.xml`)
  - Companion `provided` dependencies verified against 25.2.0's `flow-server` BOM
    (`jakarta.servlet-api` 6.1.0 matches and is kept).
- CKEditor 5 (`ckeditor5`, `ckeditor5-premium-features`): 48.1.1 → 48.2.0
  - `package-lock.json` regenerated; `tsc --noEmit` clean — no premium AI `.d.ts`
    type-contract drift; no source changes required; frontend vitest 114/114 green
  - `@NpmPackage` annotations on `VaadinCKEditor`/`VaadinCKEditorPremium` and
    `VaadinCKEditorPremium.getVersion()` synced to 48.2.0 (these tell consuming
    apps which npm version to install)
- Jackson databind (`tools.jackson.core`): 3.1.3 → 3.1.4
- `lit`: ^3.3.2 → ^3.3.3 (`package.json` + `@NpmPackage` annotation)
- Frontend test tooling: `vitest` 3.2.4 → 4.1.9, `@vitest/coverage-v8` → ^4.1.9
  (clears the dev-only vitest CVEs — `npm audit` now reports 0 vulnerabilities;
  `vi.fn()` spy types adjusted for vitest 4's stricter `Mock` typing)
- Addon version bumped to 5.3.0 and synced across all version references
  (`pom.xml`, sample `addon.version`, Java `VERSION`, `vaadin-ckeditor.ts` version,
  frontend `package.json`)

### Fixed
- `UploadManager` completion handler refactored: the upload `handle()` lambda
  (previously 5 indent levels) extracted into `processCompletion()` +
  `resolveFailureMessage()` with guard clauses (now ≤3 levels), removing
  duplicated failure-message logic
- `vaadin-ckeditor.ts`: collapsed 4 duplicated `try/catch` listener-removal blocks
  into a single `safeOff()` helper

## [5.2.0] - 2026-05-27

### Changed
- Vaadin Platform: 25.0.5 → 25.1.6
- CKEditor 5 (`ckeditor5`, `ckeditor5-premium-features`): 47.5.0 → 48.1.1
- Jackson databind (`tools.jackson.core`): 3.0.3 → 3.1.3
- Jakarta Servlet API: 6.0.0 → 6.1.0
- JUnit Jupiter: 5.11.4 → 6.0.3 (PR #80 by @mstahv — forward compatible with Vaadin 25.2-SNAPSHOT)
- `EditorConstructor.create(element, config)` migrated to CKEditor 48 single-argument create config:
  - `ClassicEditor` uses top-level `config.attachTo` (v48 official contract)
  - `BalloonEditor` / `InlineEditor` / `DecoupledEditor` use `config.root.element`

### Added
- New `editor-config-normalizer.ts` module: pure-function CKEditor 47 → 48 config compatibility layer
  - `normalizeRootConfig` — auto-migrates top-level `initialData`/`placeholder`/`label` to `root.*`; `root.*` takes precedence over top-level with a dev-mode warning
  - `normalizeAIConfig48` — AI config migration:
    - `ai.chat.shortcuts[].check` → `commandId`
    - `ai.chat.models.modelSelectorAlwaysVisible` → `ai.models.showModelSelector`
    - `ai.chat.models` → `ai.models` (existing `ai.models` keys take precedence)
    - `ai.reviewMode.translations` → `ai.translate.languages`
    - `ai.quickActions.extraCommands[].type` `'CHAT'/'ACTION'` → `'chat'/'action'`
    - `ai.quickActions.extraCommands[].displayedPrompt` → `label` (action type drops `displayedPrompt`; chat type keeps both)
  - `buildCreateConfig` — constructs the v48 create config per `editorType`; defensively clears stale `attachTo`/`element` fields
  - `stripInitialDataIfChannelSeeded` — collaboration channel seed logic, dependency-injected via `ChannelInitialDataDeps` (storage / clock / callbacks)
  - `cloneConfig` — `structuredClone` fallback for configs containing non-cloneable values (functions / DOM nodes)
  - Dev mode (`window.VAADIN_CKEDITOR_DEBUG = true`) prints migration warnings
- `ckeditor5-premium-features.d.ts`: CKEditor 48 AI configuration type contracts
  - `AIChatController`, `AIContextItemType`, `AIChatShortcutType`, `AIQuickActionCommandType`
  - `AIQuickActionsExtraCommandConfig` refactored as discriminated union (`AIQuickActionsChatCommandConfig` + `AIQuickActionsActionCommandConfig`); chat commands require `displayedPrompt`, action commands use `label` only
- `theme-manager.ts` `DARK_THEME_VARS`: 10 new CKEditor 48 official `--ck-color-ai-*` dark-mode tokens
- `vitest.config.ts`: excludes `**/target/**` to avoid scanning Maven-copied frontend sources; regex alias resolves the premium CSS deep import path in test environments
- `test-mocks/empty.css`: stub for the premium CSS deep import under vitest
- End-to-end test suite under `e2e/` (NOT bundled in the published jar):
  - Spring Boot 4 + Vaadin 25.1.6 sample app at `examples/spring-boot-sample/` (7 routes covering 4 EditorTypes, dark theme, upload, collaboration seed)
  - Playwright 1.60.0 test suite — 18 functional tests + 10 visual regression baselines = 28 tests, Chromium + Firefox
  - GitHub Actions `e2e.yml` workflow runs the full suite on every PR + push to `main`

### Fixed
- Cleared 7 transitive npm dev-only vulnerabilities (rollup / vite / minimatch / postcss / picomatch / ws)
- Dependabot alert #41: bump `@playwright/test` 1.50.0 → 1.60.0 (high-severity CVE — Playwright < 1.55.1 downloaded browser binaries without TLS verification)

### Notes
- **Spring Boot 4.0.4+ is recommended** to align Jackson 3.1
- Top-level `initialData`/`placeholder`/`label` config keys are still accepted, but migrating to `root.*` is recommended
- Legacy AI config keys are auto-normalized to v48 field names at runtime — no consumer code changes required
- Test coverage at release: Java JUnit 488/488 + frontend vitest 114/114 + Playwright 28/28 (Chromium + Firefox) — all green

## [5.1.0] - 2026-02-13

### Added
- EMAIL preset - curated plugin set for email composition with Base64 upload adapter
- NOTION preset - Notion-style editing with block toolbar and collaboration-ready plugins
- AI premium plugins: AIChat, AIEditorIntegration, AIQuickActions, AIReviewMode, AITranslate
- AI sidebar with responsive layout, accessibility (inert attribute), and dark theme support
- BLOCK_TOOLBAR dependency on WIDGET and WIDGET_TOOLBAR_REPOSITORY
- CSS custom properties for AI sidebar sizing (`--ck-ai-sidebar-*`)
- Container query height support with `100cqh` fallback

### Changed
- Minimum Vaadin version: 25.0.5
- Slimmed pom.xml: removed legacy assembly profile, OSGi test infrastructure, snapshot repositories
- Release process: Maven Central via `central-publishing-maven-plugin` (replaces legacy Vaadin Directory zip)
- CI workflows streamlined

### Removed
- OSGi integration test (Pax Exam dependencies removed)
- Legacy `directory` Maven profile and assembly descriptors
- Snapshot/prerelease repository declarations

## [5.0.5] - 2025-02-13

### Added
- Premium plugin support and custom plugin builder
- Empty file upload validation - rejects zero-byte files with clear error message
- Upload abort race condition protection - prevents cancellation of wrong upload
- SSRF protection documentation with known limitations (decimal integer IP, DNS rebinding)

### Fixed
- Upload adapter abort() now safely handles edge case when no upload is in progress
- Debug logging added for empty file rejection and abort edge cases
- Code review issues across frontend, backend, and tests

## [5.0.3] - 2025-02-02

### Added
- GitHub Actions CI/CD workflows
  - CI: Build and test on PR/push to main
  - Publish: Automated release to Vaadin Directory on tag

## [5.0.2] - 2025-02-02

### Added
- OSGi integration tests using Pax Exam framework
- Upload timeout mechanism with configurable duration (default 5 minutes)

### Fixed
- VERSION constant synchronized to 5.0.2 in Java and TypeScript
- Internal package no longer exported in OSGi bundle
- Documentation version references updated

## [5.0.1] - 2025-02-02

### Fixed
- Minor documentation corrections

## [5.0.0] - 2025-02-02

### Added
- Complete rewrite of Vaadin CKEditor 5 integration
- New `VaadinCKEditorBuilder` with fluent API for editor configuration
- `withViewOnly()` convenience method for read-only display mode
- `withReadOnly(boolean)` method for toggling edit capability
- `withHideToolbar(boolean)` method for toolbar visibility control
- `EnumParser` utility for safe, locale-independent enum parsing
- `EventDispatcher` for centralized event handling
- `UploadManager` for async file upload with progress tracking and cancellation
- Support for all CKEditor 5 editor types: Classic, Balloon, Inline, Decoupled
- Auto theme support - syncs with Vaadin Lumo light/dark mode
- Comprehensive error handling with `EditorError` and `ErrorSeverity`
- Fallback modes for graceful degradation (READ_ONLY, DISABLED, HIDDEN)
- Builder parameter validation with clear error messages
- Language code validation (ISO 639-1 format)
- Toolbar configuration validation

### Changed
- Minimum Java version: 21
- Minimum Vaadin version: 24.x
- Package renamed from `vaadin-litelement-ckeditor` to `vaadin-ckeditor`
- Simplified API with builder pattern replacing constructor overloads
- Unified `Locale.ROOT` for all case conversions (i18n safe)

### Fixed
- Locale-sensitive string operations now use `Locale.ROOT`
- Upload cancellation properly interrupts underlying CompletableFuture
- CompletionException properly unwrapped to expose root cause

### Removed
- Legacy LitElement-based implementation
- Deprecated configuration methods
- Support for Vaadin 14-23

## [4.x and earlier]

See the [legacy repository](https://github.com/wontlost-ltd/vaadin-ckeditor/tree/v4-archived) for previous versions.

---

## Version Guidelines

- **MAJOR** (x.0.0): Breaking API changes, removed features
- **MINOR** (0.x.0): New features, backward compatible
- **PATCH** (0.0.x): Bug fixes, no API changes

[Unreleased]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v6.2.1...HEAD
[6.2.1]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v6.2.0...v6.2.1
[6.2.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v6.1.0...v6.2.0
[6.1.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v6.0.0...v6.1.0
[6.0.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.5.0...v6.0.0
[5.5.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.4.1...v5.5.0
[5.4.1]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.4.0...v5.4.1
[5.4.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.3.3...v5.4.0
[5.3.3]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.3.2...v5.3.3
[5.3.2]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.3.1...v5.3.2
[5.3.1]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.3.0...v5.3.1
[5.3.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.2.0...v5.3.0
[5.2.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.1.0...v5.2.0
[5.1.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.0.5...v5.1.0
[5.0.5]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.0.3...v5.0.5
[5.0.3]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.0.2...v5.0.3
[5.0.2]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.0.1...v5.0.2
[5.0.1]: https://github.com/wontlost-ltd/vaadin-ckeditor/compare/v5.0.0...v5.0.1
[5.0.0]: https://github.com/wontlost-ltd/vaadin-ckeditor/releases/tag/v5.0.0
