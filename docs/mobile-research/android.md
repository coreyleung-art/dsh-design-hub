# Android / Material 3 官方规范、令牌与设计引擎调研报告

- **平台**：Android / Material 3（Material You，含 Material 3 Expressive）
- **调研日期**：2026-12-15（Asia/Shanghai；JSON `generatedAt` 为 UTC 时间戳）
- **工作目录**：设计中心移动规范升级的工作区（路径从略）
- **配套机器可读文件**：`research/android.json`（已通过 `node` 的 `JSON.parse` / `require` 校验）
- **数据规模**：110 个来源、275 个拟整合令牌（color 50、typography 122、motion 50、spacing 18、shape 10、elevation 6、state 8、layout 8、accessibility 3）、8 个原创模板、18 条交互规则、8 个引擎/工具条目、8 组许可说明、7 个未确认项。

> **阅读说明**：本报告为设计规范与许可风险的工程调研，不是法律意见。所有数值最后均来自本次实际访问的官方文档/官方生成源码；未用记忆补全。部分 `m3.material.io` 与 `developer.android.com` 页面是动态渲染页或本次网络直连超时，因此叙述性规则采用官方页面的搜索索引内容核对；**数值令牌均进一步由 GitHub 官方仓库原始文件核对**。Figma 社区页直连返回 403，其许可明确列为未确认。

---

## 0. 执行摘要

1. **M3 Expressive 已发布并进入 Android 稳定实现**。Material 官方博客 2026-11-18 宣布 Compose Material 3 **1.5.0** 与 Material 3 core、Expressive APIs 毕业为 stable；官方发布说明 2026-12-02 最新更新仍列 Stable 1.5.0。Google Maven 元数据中 `latest=1.6.0-alpha02` 是更新的预发布，不可误作稳定版。Material 3 Expressive 设计更新自 2025-05 起陆续加入圆角扩展、15 个 emphasized 字体样式、运动物理与更多组件变体；2026 年又发布官方间距系统与 Expressive layout 方向。
2. **Android 新项目首选 Jetpack Compose Material3**。Material Android 已宣布 Compose-first；Views 的 MDC-Android 进入维护模式。设计令牌应以 Compose 公开主题/组件 API 为运行时实现依据，把官方生成 token 文件作为规范对照/导入源，而不是直接调用 `internal` token 对象。
3. **Material 官方当前有三类可整合资产**：① 规范与组件数值；② 开源实现/令牌代码（AndroidX、Material Web、Material Color Utilities、Style Dictionary；Apache-2.0）；③ 设计资产（Figma M3 Kit、Theme Builder、官方示例 App）。其中第三类的**许可清晰度显著低于代码**，不能把 Figma Kit 原文件当作可自由再分发模板。
4. **动态色不能存成固定 hex 真源**。Design Hub 应保存 Material 颜色角色（primary/on-primary/surface/outline 等）与静态 baseline 的 light/dark 回退值；运行时由 Android/Compose 或 MCU 生成动态 scheme。JSON 中的 50 个角色同时记录 `value`（baseline 浅色 hex）与 `darkBaseline`（baseline 深色 hex），并标明 legacy/deprecated。
5. **跨端关键差异已被源码证实，不能静默混版本**：
   - Material Web main 生成 tokens **34.0.21** 与 AndroidX main 生成 tokens **41.1.19** 在 Emphasized 的 `title-medium`、`title-small`、`label-large/medium/small` 字重上不同：Web 为 **600**，AndroidX Compose 为 **700**（AndroidX 使用 `FontWeight.Bold`）。
   - Web 通用 `md.sys.motion.spring.*` 数值等于 AndroidX **Standard**方案；AndroidX **Expressive** spatial springs 的阻尼/刚度不同（例如 fast spatial：Expressive 0.6/800，Standard 0.9/1400）。
   - 状态层 focus/pressed 在旧冻结版 v0.192 为 0.12，新生成版 v34.0.21 为 0.10。
6. **间距不是纯 8dp，也不是纯 4dp**。2026 官方系统为线性 8dp 基准（`space100=8dp`），定义 18 个推荐档，包含 2/4/6/10/12/14dp 嵌套值。Design Hub 的 4px 网格可选取 4/8/16/24/32dp 等兼容档作为核心槽，组件级还原可保留 M3 原生全档。
7. **许可结论**：代码/令牌源 Apache-2.0 属“履行署名/许可证义务后可再分发（conditional）”；图标 Material Symbols/Icons 与字体 Roboto/Roboto Flex 分别为 Apache-2.0、OFL-1.1；Figma M3 Kit 精确许可未确认，不建议原样入库再分发；Material Theme Builder 仓库已归档，不宜作为最新 Expressive 的唯一生成器。

---

## 1. 证据等级、版本快照与来源口径

### 1.1 证据类型（JSON 每项 `evidence`）

| 证据类型 | 含义 |
|---|---|
| 官方文档明确值 | 官方规范页直接给出数字、阈值或明确行为规则，例如触控 48dp、窗口断点、文本对比度 |
| 官方源码 | 从官方仓库生成文件/源码读取的原始令牌名、值与版本标记，例如 Material Web `_md-sys-*.scss`、AndroidX `*Tokens.kt` |
| 推断 | Design Hub 跨体系映射建议或产品化模板规则，**不是 Material 官方硬性规定** |
| unconfirmed | 见第 10 节；无明确官方值或许可不清时不编造 |

JSON 的令牌字段统一为：`id`、`originalName`、`originalValue`、`value`（归一化便于消费）、`unit`、`version`、`sourceIds`、`evidence`、`redistributable`、`license`、`notes`；`sourceIds` 可回查根 `sources[]` 的 `url`/`accessedAt`/`type`。颜色角色另含 `darkBaseline`、`status`、`dynamic`；字体排印另含 `androidEquivalent`。证据文件均为官方/仓库原始 URL 或官方文档 URL。

### 1.2 版本矩阵（均已实查）

| 对象 | 本次确认的版本/状态 | 关键证据 |
|---|---|---|
| Jetpack Compose Material3 | **Stable 1.5.0**；Material 官方博客 2026-11-18 宣布；Google Maven 已发布 1.5.0；metadata `latest=1.6.0-alpha02`，`lastUpdated=20261202170754` | [Compose Material 3 releases](https://developer.android.com/jetpack/androidx/releases/compose-material3)、[Google Maven metadata](https://dl.google.com/dl/android/maven2/androidx/compose/material3/material3/maven-metadata.xml)、[Compose Material 3 1.5.0 is stable](https://m3.material.io/blog/compose-material-3-is-stable) |
| AndroidX Compose Material3 生成 token（`androidx-main`） | 源文件 `VERSION: 41.1.19`；2026-12-15 访问的快照，不等同已逐项验证稳定 AAR | [TypeScaleTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypeScaleTokens.kt)、[ShapeTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ShapeTokens.kt) |
| Material Web（`@material/web`） | **2.5.0**，发布说明 2026-07-14、GitHub Release 2026-07-15；main commit `8940160b0bcdd074cdbf93daf5a197e03fa15c5c`（2026-12-14）；README 标注 **maintenance mode pending new maintainers** | [v2.5.0 release](https://github.com/material-components/material-web/releases/tag/v2.5.0)、[README](https://raw.githubusercontent.com/material-components/material-web/main/README.md)、[package.json](https://raw.githubusercontent.com/material-components/material-web/main/package.json) |
| Material Web 生成 tokens | `Design system: Google Material 3`，**Version 34.0.21**，上下文 `audience:3p, platform:web`；`tokens/versions/latest` 官方警告 minor/patch 均可能破坏性变化 | [tokens index](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_index.scss)、[tokens/versions README](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/README.md) |
| Material Color Utilities | TypeScript 包 `@material/material-color-utilities` **0.4.0**，Apache-2.0；main commit `e7dd2e6b54aa20d9a820aa11598a020e04ff9aa1`（2026-12-10） | [README](https://raw.githubusercontent.com/material-foundation/material-color-utilities/main/README.md)、[package.json](https://raw.githubusercontent.com/material-foundation/material-color-utilities/main/typescript/package.json)、[scheme_expressive.ts](https://raw.githubusercontent.com/material-foundation/material-color-utilities/main/typescript/scheme/scheme_expressive.ts) |
| Material Theme Builder | 仓库 Apache-2.0；GitHub API 于 2026-12-15 返回 **archived=true**；main commit `8e4e50ba4ac5048a804479a6f068c1552175a60f`（2024-08-15） | [仓库](https://github.com/material-foundation/material-theme-builder)、[README](https://raw.githubusercontent.com/material-foundation/material-theme-builder/main/README.md)、[LICENSE](https://raw.githubusercontent.com/material-foundation/material-theme-builder/main/LICENSE) |
| Material Components for Android（Views） | README 明确处于 **MAINTENANCE MODE**，无更多计划功能发布 | [README](https://raw.githubusercontent.com/material-components/material-components-android/master/README.md) |
| Style Dictionary | **5.8.0**，Apache-2.0 | [package.json](https://raw.githubusercontent.com/style-dictionary/style-dictionary/main/package.json)、[LICENSE](https://raw.githubusercontent.com/style-dictionary/style-dictionary/main/LICENSE) |
| Figma Material 3 Design Kit | 官方资源存在；具体版本、许可与是否可再分发 **未确认**（直连 403） | [Figma Community 页](https://www.figma.com/community/file/1035203688168086460/material-3-design-kit)、[M3 get started](https://m3.material.io/get-started) |

---

## 2. 颜色系统：角色、baseline 值与动态色

### 2.1 角色体系与规则

- 官方 Color roles 页将标准角色描述为 **26 个标准 color roles，分为六组**：primary、secondary、tertiary、error、surface、outline。
- 本次 Material Web 生成源码实际导出 **50 个 `md.sys.color.*` 变量**：包括四套强调色的 base/on/container/on-container、fixed/fixed-dim/on-fixed/on-fixed-variant 扩展、surface 的 dim/bright/container 五级、inverse/scrim/shadow，以及 legacy/deprecated 项。拟整合集合保留全部 50 个以支持完整映射，但标记 **46 个 recommended、2 个 legacy、2 个 deprecated**。
- **使用语义角色而非原始色阶/静态 hex**。`on-` 与对应父角色按算法保证足够对比；其他配对（如自定义前景/表面）可能不满足小文本 4.5:1、大文本 3:1，必须验证。
- **Container** 是组件填充容器，不是文字色；**On** 是与父角色配对的内容色；**Surface** 用于大面积低强调背景；container levels 用于卡片/面板/菜单/对话框等包含层级。
- `outline`：重要边界（如 text field）。`outline-variant`：装饰性 divider/container 边界，或在其他地方已保证 4.5:1 对比时使用，**不保证 3:1**。不要拿它画必须识别的重要控件边框。
- `background/on-background` 在最新源码注释中标为 legacy，推荐 `surface`；`surface-tint` 已 deprecated，功能由 tonal surface roles 替代；`surface-tint-color` 是命名重复弃用项。
- 固定角色 `*-fixed` 一类为 add-on：在明/暗主题间保持指定色调；inverse 组用于反色浮层/Snackbar；scrim 遮罩；shadow 阴影视觉。

### 2.2 动态色（Dynamic color / Material You）

- 官方 How the system works 说明：系统从壁纸量化或从应用内内容（专辑封面、logo、视频预览等）提取**单一源色**，再由 **Material Color Utilities（MCU）** 派生 tonal palettes 与语义角色，生成有对比保障的浅色/深色方案。算法按强调关系分配 tone；不是随机颜色，也不应把单一角色 hex 当作所有主题的固定值。
- Android 官方 Compose 文档：`dynamicLightColorScheme(context)` / `dynamicDarkColorScheme(context)` 用于 **Android 12+（API 31 / `Build.VERSION_CODES.S`）**；不支持或关闭动态色时使用自定义/基准 `ColorScheme` 回退。
- MCU README 自述能力：`hct`（CAM16 + L*）、`palettes`（tonal/core palettes）、`dynamiccolor`、`scheme`、`contrast`、`score`、`quantize`、`blend` 等；TypeScript 源包含 `SchemeExpressive`（`Variant.EXPRESSIVE`）。JSON 的 baseline hex 仅是静态回退值，真实动态色 hex 列在未确认项（按设备运行时计算）。

### 2.3 Baseline 角色值与原始别名

以下值由 Material Web v34.0.21 `_md-sys-color.scss`、`_md-sys-color__dark.scss` 与其 `_md-ref-palette.scss` 的官方 alias 解析而来。版本：`Material Web main@8940160 tokens 34.0.21`；证据：官方源码；许可：Apache-2.0（conditional）。完整原名、原名 alias、状态、说明与 4 个来源字段见 JSON 的 `tokens.color`。

| 角色 ID（`md.sys.color.` 后缀） | Light baseline | Dark baseline | 状态 |
|---|---:|---:|---|
| primary | `#6750a4` | `#d0bcff` | recommended |
| on-primary | `#fff` | `#381e72` | recommended |
| primary-container | `#eaddff` | `#4f378b` | recommended |
| on-primary-container | `#4f378b` | `#eaddff` | recommended |
| primary-fixed | `#eaddff` | `#eaddff` | recommended |
| primary-fixed-dim | `#d0bcff` | `#d0bcff` | recommended |
| on-primary-fixed | `#21005d` | `#21005d` | recommended |
| on-primary-fixed-variant | `#4f378b` | `#4f378b` | recommended |
| secondary | `#625b71` | `#ccc2dc` | recommended |
| on-secondary | `#fff` | `#332d41` | recommended |
| secondary-container | `#e8def8` | `#4a4458` | recommended |
| on-secondary-container | `#4a4458` | `#e8def8` | recommended |
| secondary-fixed | `#e8def8` | `#e8def8` | recommended |
| secondary-fixed-dim | `#ccc2dc` | `#ccc2dc` | recommended |
| on-secondary-fixed | `#1d192b` | `#1d192b` | recommended |
| on-secondary-fixed-variant | `#4a4458` | `#4a4458` | recommended |
| tertiary | `#7d5260` | `#efb8c8` | recommended |
| on-tertiary | `#fff` | `#492532` | recommended |
| tertiary-container | `#ffd8e4` | `#633b48` | recommended |
| on-tertiary-container | `#633b48` | `#ffd8e4` | recommended |
| tertiary-fixed | `#ffd8e4` | `#ffd8e4` | recommended |
| tertiary-fixed-dim | `#efb8c8` | `#efb8c8` | recommended |
| on-tertiary-fixed | `#31111d` | `#31111d` | recommended |
| on-tertiary-fixed-variant | `#633b48` | `#633b48` | recommended |
| error | `#b3261e` | `#f2b8b5` | recommended |
| on-error | `#fff` | `#601410` | recommended |
| error-container | `#f9dedc` | `#8c1d18` | recommended |
| on-error-container | `#8c1d18` | `#f9dedc` | recommended |
| surface | `#fef7ff` | `#141218` | recommended |
| on-surface | `#1d1b20` | `#e6e0e9` | recommended |
| surface-variant | `#e7e0ec` | `#49454f` | recommended |
| on-surface-variant | `#49454f` | `#cac4d0` | recommended |
| surface-dim | `#ded8e1` | `#141218` | recommended |
| surface-bright | `#fef7ff` | `#3b383e` | recommended |
| surface-container-lowest | `#fff` | `#0f0d13` | recommended |
| surface-container-low | `#f7f2fa` | `#1d1b20` | recommended |
| surface-container | `#f3edf7` | `#211f26` | recommended |
| surface-container-high | `#ece6f0` | `#2b2930` | recommended |
| surface-container-highest | `#e6e0e9` | `#36343b` | recommended |
| outline | `#79747e` | `#938f99` | recommended |
| outline-variant | `#cac4d0` | `#49454f` | recommended |
| inverse-surface | `#322f35` | `#e6e0e9` | recommended |
| inverse-on-surface | `#f5eff7` | `#322f35` | recommended |
| inverse-primary | `#d0bcff` | `#6750a4` | recommended |
| scrim | `#000` | `#000` | recommended |
| shadow | `#000` | `#000` | recommended |
| surface-tint | `#6750a4` | `#d0bcff` | **deprecated** |
| surface-tint-color | `#6750a4` | `#d0bcff` | **deprecated** |
| background | `#fef7ff` | `#141218` | **legacy** |
| on-background | `#1d1b20` | `#e6e0e9` | **legacy** |

**原始值示例**：`primary` 原始名 `md.sys.color.primary / $primary`；原始值 light `md-ref-palette.$primary40`、dark `md-ref-palette.$primary80`，解析为 `#6750a4` / `#d0bcff`。所有 50 项在 JSON 中逐项保留此类原始名、原始值、单位 `hex`、版本、来源、证据与许可。

---

## 3. 字体排印（Typography）

### 3.1 规则与版本差异

- 官方 Typography：M3 类型尺度为 **15 个 baseline + 15 个 emphasized = 30 个样式**；分为 display、headline、title、body、label 五个角色，各 large/medium/small。
- **默认字体**：官方 Fonts 页称 Roboto 是 Android 默认字体并用于 M3 typescale；Roboto Flex 属可变字体扩展，“尚未成为 M3 typescale 的一部分”。Material Web generated `md.ref.typeface.brand/plain = Roboto`。AndroidX `TypefaceTokens` resolved `Brand/Plain = FontFamily.SansSerif`（不随 Compose 打包字体文件），同时生成 `VariableBrand/VariablePlain = "Roboto Flex"`；不要把字符串常量理解为已内置字体，也不要声称 Roboto Flex 是当前默认规范必需项。
- **单位**：官方 Type scale tokens 明确 Android 用 **sp**、Web 用 **rem**；例如 12sp = 0.75rem。
- **Emphasized**：与 baseline 同尺寸、行高、字距，主要通过提高字重制造关键时刻的强调；不要把所有正文都设为 Emphasized。官方 2026-08 新增语言脚本高度支持，可按 small/medium/large/extra-large 类自动调整行高（Medium 约 +7%、Large 约 +30%、Extra large 约 +100%）；本次只收录固定快照的具体行高，不编造各语言展开值。
- **平台差异**：Web v34.0.21 与 AndroidX main v41.1.19 的数值对于尺寸/行高/字距基本一致；Emphasized 字重有以下 5 项差异。Android 实现应使用 Compose `MaterialTheme.typography` 或 Android 端生成值，不直接把 Web 值硬编码到 Android。

| 差异令牌 | Web v34.0.21 | AndroidX v41.1.19 |
|---|---:|---:|
| `md.sys.typescale.emphasized.title-medium.wght` | 600 | **700（Bold）** |
| `md.sys.typescale.emphasized.title-small.wght` | 600 | **700（Bold）** |
| `md.sys.typescale.emphasized.label-large.wght` | 600 | **700（Bold）** |
| `md.sys.typescale.emphasized.label-medium.wght` | 600 | **700（Bold）** |
| `md.sys.typescale.emphasized.label-small.wght` | 600 | **700（Bold）** |

其余 emphasized 样式两边均为：display/headline/body/title-large 字重 500，title-medium/title-small Web 600 vs AndroidX 700；label 三项 Web 600 vs AndroidX 700。AndroidX 令牌源还提供 `WeightSemibold = FontWeight(600)`，但上述强调样式实际引用 `WeightBold`。

### 3.2 Baseline 15 样式（Android sp 等效值）

原始令牌以 Material Web v34.0.21 的 rem/字重形式收录于 JSON，且每条附 `androidEquivalent`（AndroidX main v41.1.19 的 sp/字重）。原始名格式：`md.sys.typescale.<role>.<property> / $<role>-<property>`；单位：size/line-height/tracking 为 `rem`，wght 为 `font-weight`。下表将等效 AndroidX 数值以 sp 展示，便于移动实现；字重为 baseline weight。

| 样式 role | Size | Line height | Tracking | Baseline weight |
|---|---:|---:|---:|---:|
| display-large | 57sp | 64sp | -0.25sp | 400 |
| display-medium | 45sp | 52sp | 0sp | 400 |
| display-small | 36sp | 44sp | 0sp | 400 |
| headline-large | 32sp | 40sp | 0sp | 400 |
| headline-medium | 28sp | 36sp | 0sp | 400 |
| headline-small | 24sp | 32sp | 0sp | 400 |
| title-large | 22sp | 28sp | 0sp | 400 |
| title-medium | 16sp | 24sp | 0.15sp | 500 |
| title-small | 14sp | 20sp | 0.1sp | 500 |
| body-large | 16sp | 24sp | 0.5sp | 400 |
| body-medium | 14sp | 20sp | 0.25sp | 400 |
| body-small | 12sp | 16sp | 0.4sp | 400 |
| label-large | 14sp | 20sp | 0.1sp | 500 |
| label-medium | 12sp | 16sp | 0.5sp | 500 |
| label-small | 11sp | 16sp | 0.5sp | 500 |

对应原始 Web rem 值示例：display-large size `3.5625rem`、line-height `4rem`、tracking `-0.015625rem`、wght `'wght' 400`；body-medium `0.875rem` / `1.25rem` / `0.015625rem` / `400`。完整 30 样式的 120 个原子令牌均在 JSON `tokens.typography`，另含 `md.ref.typeface.brand`、`md.ref.typeface.plain` 两个字体族令牌（值 `Roboto`，单位 `font-family`）。JSON 亦列出强调样式各字重与平台差异注释。

**许可**：Material Web/AndroidX 令牌文件 Apache-2.0（conditional）。Roboto 字体文件属 SIL OFL-1.1；Roboto Flex 字体文件亦 OFL-1.1（Google Fonts 许可页及 googlefonts/roboto-flex `OFL.txt`）。令牌中的字体族名不包含字体文件授权。

---

## 4. 形状、间距与高度

### 4.1 形状（Shape / corner radius）

官方页面：M3 形状系统包含 10 个尺寸导向圆角样式；M3 Expressive（2025-05）新增 large increased 20dp、extra large increased 32dp、extra extra large 48dp，并把完全圆角改为独立语义 full（不再定义为组件尺寸的 50%）。AndroidX `ShapeTokens.kt` 与 Material Web `_md-sys-shape.scss` 均为生成令牌 41.1.19 / 34.0.21，证据官方源码，Apache-2.0 conditional。

| ID（`md.sys.shape.corner.` 后缀） | 归一化值 | 原始值（AndroidX dp / Web px） | 说明 |
|---|---:|---|---|
| none | 0dp | `0.0.dp` / `0px`；AndroidX `RectangleShape` | 直角 |
| extra-small | 4dp | `4.0.dp` / `4px` | XS |
| small | 8dp | `8.0.dp` / `8px` | S |
| medium | 12dp | `12.0.dp` / `12px` | M，可映射 Design Hub `radius.md` |
| large | 16dp | `16.0.dp` / `16px` | L |
| large-increased | 20dp | `20.0.dp` / `20px` | Expressive 新增 |
| extra-large | 28dp | `28.0.dp` / `28px` | XL |
| extra-large-increased | 32dp | `32.0.dp` / `32px` | Expressive 新增 |
| extra-extra-large | 48dp | `48.0.dp` / `48px` | XXL，Expressive 新增 |
| full | `CircleShape` | AndroidX `CircleShape`；Web `9999px`；labs/gb shape 样式 `50cqmin` | 完全圆角/胶囊；按平台实现，不保证固定像素在所有尺寸成立 |

原始名示例：`ShapeTokens.CornerLarge`、`$corner-large`、文档名 `md.sys.shape.corner.large`。`full` 的源 URL 包含 labs shape 样式表；详见 JSON。形态变形（shape morph）只在关键交互使用，并遵守减少动效。

### 4.2 间距（Spacing，2026 官方系统）

- 官方 Spacing 文档：间距系统是 **线性 8dp 尺度，`space100 = 8dp`**；还使用非 8 倍数的嵌套单位，如 2、4、6、10dp。2026-05 I/O 官方博客将其列为 Expressive layout/adaptive design 的基础。
- AndroidX main `MeasurementTokens.kt`（`VERSION: 41.1.19`）提供与 Material Web labs/gb spacing 样式相同的 18 个数值。规范令牌名按官方文档示例 `md.sys.measurement.space100`；AndroidX 原名 `MeasurementTokens.Space100`，Web labs CSS 原名为 `--md-sys-space-100`。单位 dp（Web labs 为 px，数值相同）。证据官方源码，Apache-2.0 conditional；**公开 API 稳定性见未确认项**。
- 官方 Applying spacing：组件 padding token 映射到系统 token，缺失时可扩展自定义系统 spacing；适用于 margin/padding/gap；文本放大到 200% 时相同间距默认保留。

| `space` 后缀 | 值 | `space` 后缀 | 值 | `space` 后缀 | 值 |
|---|---:|---|---:|---|---:|
| 0 | 0dp | 25 | 2dp | 50 | 4dp |
| 75 | 6dp | 100 | 8dp | 125 | 10dp |
| 150 | 12dp | 175 | 14dp | 200 | 16dp |
| 250 | 20dp | 300 | 24dp | 400 | 32dp |
| 450 | 36dp | 500 | 40dp | 600 | 48dp |
| 700 | 56dp | 800 | 64dp | 900 | 72dp |

**与 Design Hub 4px 网格的治理**：M3 原生 2/6/10/14dp 不是 4dp 整数倍，不能一边声称“完全遵循 M3 全档”一边强制全部 4px 网格。建议全局 12 槽只用兼容档（4/8/16/24/32dp 等）；移动扩展允许保留官方全档，标记 `native`，需要品牌统一时再映射到相邻 4dp 档并记录偏差。

### 4.3 高度（Elevation）

官方 Elevation：层级是沿 z 轴的高度/前后关系，不强制等于阴影；Material 3 可用色调表面色或阴影表达，surface-tint 已弃用，改用 tonal surface roles。AndroidX `ElevationTokens` 与 Material Web v34.0.21：level0 0dp、level1 1dp、level2 3dp、level3 6dp、level4 8dp、level5 12dp（Web 原始 `$levelN` 为对应数值的 px；证据官方源码；Apache-2.0 conditional）。原始名 `ElevationTokens.LevelN / $levelN`。

Web `labs/gb/styles/elevation/md-elevation-tokens.scss` 另有 2026 实验性 `--md-sys-elevation-shadow-1..5` 多段 `hsl(from ...)` 阴影公式；因属 labs 且涉及相对颜色语法，不纳入核心稳定令牌。Design Hub `shadow.overlay` 应保存 elevation 语义+平台渲染器适配，不把 6dp 当作 CSS 模糊半径。

---

## 5. 交互状态、触控与无障碍

### 5.1 State layers 与焦点

来源：Material Web v34.0.21 `_md-sys-state.scss`、`_md-sys-state-focus-indicator.scss`（官方源码，Apache-2.0 conditional）；官方 States – State layers 文档。

| 令牌 / 状态 | 原始值 | 数值 | 单位 |
|---|---|---:|---|
| `md.sys.state.hover.state-layer-opacity` | `$hover-state-layer-opacity` | 0.08 | opacity 0–1 |
| `md.sys.state.focus.state-layer-opacity` | `$focus-state-layer-opacity` | 0.10 | opacity 0–1 |
| `md.sys.state.pressed.state-layer-opacity` | `$pressed-state-layer-opacity` | 0.10 | opacity 0–1 |
| `md.sys.state.dragged.state-layer-opacity` | `$dragged-state-layer-opacity` | 0.16 | opacity 0–1 |
| `md.sys.state.disabled.state-layer-opacity` | `$disabled-state-layer-opacity` | 0.38 | opacity 0–1 |
| `md.sys.state.focus-indicator.thickness` | `$thickness` | 3px | px |
| `md.sys.state.focus-indicator.outer-offset` | `$outer-offset` | 2px | px |
| `md.sys.state.focus-indicator.inner-offset` | `$inner-offset` | -3px | px |

规则：状态层用固定透明度叠加组件内容色（通常是 `on-` 色）；同一时刻只应用一层；可叠加的状态语义（如 selected+hover）与视觉层要区分。旧冻结版 v0.192 的 focus/pressed 为 0.12，采用新版时不要从旧文章抄值。Hover 仅指针增强，触控不依赖；disabled 不是错误提示的替代。焦点必须清晰可见，优先使用平台/组件内置焦点指示。

### 5.2 触控目标、对比度、语义

| 令牌 | 值 | 原始规则/来源 |
|---|---:|---|
| `android.accessibility.minTouchTarget` | **48dp** | Android Accessibility API defaults：每个可点击/触摸/交互元素最小 48dp；M3 Accessible structure：触控目标是响应输入区域，24dp 图标可由外围 padding 构成 48x48dp 目标；Android 指南：`Modifier.sizeIn(minWidth=48.dp, minHeight=48.dp)`；Material 组件可交互时会内置。证据：官方文档明确值。 |
| `android.accessibility.contrast.smallText` | **4.5:1** | Material Typography Applying type / Advanced color：小号文本至少 4.5:1 |
| `android.accessibility.contrast.largeText` | **3:1** | 同上：大号文本至少 3:1；重要边界用 outline，不以 outline-variant 代替 |

其他官方明确规则：

- M3 目标间距多数情况下 **≥8dp** 有助于平衡信息密度与可用性；底部面板拖拽把手也必须有可访问的 48dp 命中目标。
- Android Compose 无障碍：为可交互组件提供 role、可访问名称、状态与操作；图标按钮须说明目的而非外观；装饰图像不重复播报；标题使用 `semantics { heading() }`；动态消息可用 `liveRegion = LiveRegionMode.Polite`；焦点/读屏顺序反映逻辑结构；测试 TalkBack、Switch Access、键盘、200% 字体缩放、减少动效。
- 不要只靠颜色表达错误/选中/必填/禁用；同时提供文字、图标、形状或语义。状态层不能取代焦点可见性。
- Android 原生支持预测性返回、系统字体缩放、无障碍服务；模板验收应覆盖横竖屏、折叠/分屏、RTL 与本地化长文案。

---

## 6. 动效（Motion）：Legacy duration/easing 与 Expressive springs

### 6.1 Duration tokens

来源：Material Web v34.0.21 `_md-sys-motion.scss`；AndroidX `MotionTokens.kt` 数值一致。原始名格式 `md.sys.motion.duration.<name> / $duration-<name> / MotionTokens.Duration<PascalName>`；单位 ms；证据官方源码；Apache-2.0 conditional。

| 组 | 令牌后缀 → 值（ms） |
|---|---|
| short | short1 **50**、short2 **100**、short3 **150**、short4 **200** |
| medium | medium1 **250**、medium2 **300**、medium3 **350**、medium4 **400** |
| long | long1 **450**、long2 **500**、long3 **550**、long4 **600** |
| extra-long | extra-long1 **700**、extra-long2 **800**、extra-long3 **900**、extra-long4 **1000** |

### 6.2 Easing tokens

来源同上；原始名 `$easing-<name>`；单位 cubic-bezier；证据官方源码；Apache-2.0 conditional。

| 令牌后缀 | cubic-bezier 原始值 |
|---|---|
| emphasized | `cubic-bezier(0.2, 0, 0, 1)`（v34.0.21 中为 `$easing-standard` 的别名） |
| emphasized-accelerate | `cubic-bezier(0.3, 0, 0.8, 0.15)` |
| emphasized-decelerate | `cubic-bezier(0.05, 0.7, 0.1, 1)` |
| standard | `cubic-bezier(0.2, 0, 0, 1)` |
| standard-accelerate | `cubic-bezier(0.3, 0, 1, 1)` |
| standard-decelerate | `cubic-bezier(0, 0, 0, 1)` |
| legacy | `cubic-bezier(0.4, 0, 0.2, 1)` |
| legacy-accelerate | `cubic-bezier(0.4, 0, 1, 1)` |
| legacy-decelerate | `cubic-bezier(0, 0, 0.2, 1)` |
| linear | `cubic-bezier(0, 0, 1, 1)` |

官方建议配对（legacy easing+duration）：**Emphasized 500ms** 用于起止均在屏内的转场；**Emphasized decelerate 400ms** 进入屏幕；**Emphasized accelerate 200ms** 退出屏幕。M3 Expressive 的运动物理页称优先用 springs，legacy easing/duration tokens 可忽略，除非需要曲线兼容/实用型动效。

### 6.3 Spring tokens（AndroidX Expressive vs Standard）

官方 Motion 概述：物理系统有两种预设 motion schemes——**Expressive** 是 Material 推荐方案，适合多数场景、hero moments、关键交互；**Standard** 更功能化、少回弹，适合工具型产品。Spring 分 **spatial**（x/y、旋转、尺寸、圆角等可 overshoot）与 **effects**（颜色/透明度，不应回弹）；速度 default/fast/slow。damping ratio 无量纲，1.0 完全无回弹；higher stiffness 更快到达终点。官方说明实际感知可因设备形态变化，Web 将 springs 转换为曲线。

以下为 AndroidX main `ExpressiveMotionTokens.kt` / `StandardMotionTokens.kt`（生成版本 41.1.19）实际值，原始名示例 `ExpressiveMotionTokens.SpringFastSpatialDamping`，原始值带 `f` 后缀；单位分别为 damping ratio、stiffness（Compose SpringSpec 参数）。证据官方源码，Apache-2.0 conditional。

| 速度 / 类型 | Expressive：damping / stiffness | Standard：damping / stiffness |
|---|---|---|
| default spatial | **0.8 / 380** | **0.9 / 700** |
| fast spatial | **0.6 / 800** | **0.9 / 1400** |
| slow spatial | **0.8 / 200** | **0.9 / 300** |
| default effects | **1.0 / 1600** | **1.0 / 1600** |
| fast effects | **1.0 / 3800** | **1.0 / 3800** |
| slow effects | **1.0 / 800** | **1.0 / 800** |

JSON 为两方案各收录 12 个原子令牌（共 24 个），ID 形如 `md.sys.motion.spring.expressive.fast.spatial.damping`。**重要**：Material Web v34.0.21 的通用 `$spring-*` 数值与 **standard** 一致，而不是 expressive；不能将 Web 通用值当作 Android Expressive 使用。Android Compose Material3 1.5 提供 `MaterialExpressiveTheme` / `MotionScheme.expressive()` / `MotionScheme.standard()`，Expressive 主题默认 expressive scheme；按产品整体选定，不无意义混用。

**减少动效**：遵循平台设置；以轻微淡入淡出替代强烈滑动/缩放，关闭视差、形状 morph 等装饰效果；不以动效作为唯一信息通道。另见 JSON 交互规则 `motion.reduced-motion`。

---

## 7. Android 布局、导航与系统交互

这部分完整规则和来源在 JSON `interactions[]`（18 条）。以下为设计整合要点。

### 7.1 窗口宽度与自适应窗格

- 官方断点（Material Breakpoints 与 Compose Use window size classes，均为当前官方文档、本次访问）：
  - **Compact**：`width < 600dp`
  - **Medium**：`600dp ≤ width < 840dp`
  - **Expanded**：`840dp ≤ width < 1200dp`
  - **Large**：`1200dp ≤ width < 1600dp`
  - **Extra-large**：`width ≥ 1600dp`
- 分类依据是**应用可用窗口宽度**而非物理设备/屏幕总尺寸；宽度与高度分别分类；适用 Android 与 Web 的 M3 设计断点，Android Compose 工程可读取 WindowSizeClass。仅按设备型号码判断会破坏分屏/折叠/自由窗口适配。
- 窗格建议（M3 Scaffold – Panes）：Compact 1；Medium 推荐 1（允许 2）；Expanded 推荐 2（允许 1）；Large 推荐 2（允许 1）；Extra-large 推荐 2（允许 1 或 3）。所有布局 1–3 panes。

### 7.2 导航选型与面板

- **NavigationBar**：底部，主要用于 compact；3–5 个同等重要且稳定的目的地，标签始终可见。Material 较新页面也提到 compact/medium 可供支持横向项，Design Hub 模板默认手机 compact 用底部导航。
- **NavigationRail**：medium/expanded/large/extra-large，折叠态 3–7 个目的地 + 可选 FAB，始终放在同一位置。M3 Expressive 更新加入更宽/可展开 rail，并建议以 expanded navigation rail 取代 navigation drawer；Compose 1.5 有 `ShortNavigationBar`、`WideNavigationRail`、`ModalWideNavigationRail` 等 Expressive 新变体（官方导航组件文档检索摘要）。
- **NavigationDrawer**：标准与 modal 两型；modal 可用任意断点但主要 compact/medium，遮罩阻断其余内容；官方规格宽 **360dp**、活动指示器高 56dp/宽 336dp、左右 padding 28dp、圆角/高度 28dp 等。Expressive 方向优先考虑 expanded rail。
- **Tabs**：primary 放主内容目的地（常位于 top app bar 下），secondary 放在 primary 下表达相关内容；可横向滚动，按同级项排列，不要将标签当按钮/导航条混用。
- **Bottom sheets**：主要用于 compact（<600dp）；新版最大宽度 **640dp**；可选拖拽把手需 **48dp** 可访问命中目标。产品交互：打开时焦点进入 sheet，关闭后返回触发元素；背景 scrim 不可交互；返回手势可取消；内容内部滚动，底部操作避让系统导航栏与 IME。

### 7.3 预测性返回（Predictive Back）

- 预测性返回是手势导航功能：用户在完成返回滑动手势前看到将前往的页面/任务预览，可取消。Android 15 起“预测性返回动画”的开发者选项被移除；已 opt-in 的应用显示系统动画（back-to-home、cross-task、cross-activity）。
- 迁移：使用 AndroidX Activity **1.6.0+** 的 `OnBackPressedCallback`（经 `OnBackPressedDispatcher`）或平台 `OnBackInvokedCallback`；不要继续依赖重写 `onBackPressed` 或拦截 `KeyEvent.KEYCODE_BACK`。Compose 可观察 `PredictiveBackHandler { Flow<BackEventCompat> }`，`progress` 0.0–1.0 驱动跟手动画；或 Navigation 事件 `progress`。Navigation Compose 的预测性返回 setup 文档要求 `navigation-compose` **2.8.0+**。
- **Android 16（API 36）行为变更**：targetSdk 36+ 且运行在 Android 16+ 的设备上，系统预测性返回动画（back-to-home/cross-task/cross-activity）默认启用；`onBackPressed` 不再调用、`KEYCODE_BACK` 不再分发。未迁移的拦截应改用受支持 API，临时可在 `<application>`/`<activity>` 设置 `android:enableOnBackInvokedCallback="false"` 退出。设计稿应定义返回手势中途的缩放/位移/圆角反馈和取消恢复，不能只画终态页面。

### 7.4 Edge-to-edge 与安全区

- targetSdk **35+** 的应用在 Android 15+ 设备上强制 edge-to-edge：窗口铺满宽高，在状态栏/导航栏后绘制；必须用 insets 保护可交互内容和可读文本，别让 CTA 被手势条/Snackbar 被导航栏遮住。
- M3 布局术语：safety region 保留给系统 UI，不在其中放主要内容；bars 紧邻 safety region；背景可延伸但前景要避让。
- Compose：`Scaffold` 负责其插槽的 insets；内容使用 `innerPadding`。Scaffold 外可统一 `Modifier.safeDrawingPadding()` 或 `windowInsetsPadding(WindowInsets.safeDrawing)`；**避免同时叠加两套 padding 导致双倍间距**。列表底部额外 padding、IME insets 需专项测试。
- 底部 sheet/toolbar/nav bar/FAB 也应考虑 insets；预测性返回动画中不出现闪烁/布局跳变。

---

## 8. 设计引擎、工具链与开源资产

| 引擎/工具 | 版本与状态 | 许可/再分发 | 强项 | 边界与风险 |
|---|---|---|---|---|
| **Jetpack Compose Material3** | Stable 1.5.0；M3 Expressive APIs stable；main tokens 41.1.19 | Apache-2.0；conditional | Android 官方实现，原生动态色、Expressive 主题/MotionScheme、无障碍、自适应、预测性返回；公开主题 API 是运行时真源 | Android/Kotlin 专用；不从 internal tokens 编程；artifact 版本需 pin；与 Web 字重有漂移 |
| **Material Web** | `@material/web` 2.5.0；tokens 34.0.21（main@8940160）；README 维护模式 | Apache-2.0；conditional | 完整官方生成 token 源；Web Components；labs/gb 提供 2026 Expressive 颜色、间距、阴影公式参考 | 非 Android 控件；版本目录不稳定警告；maintenance mode；labs 非稳定公开 API；Web spring 与 Android Expressive 不同 |
| **Material Theme Builder** | 已归档（2026-12-15 API archived=true；最后提交 2024-08-15） | 仓库 Apache-2.0；生成物许可未单列 | 动态色/核心色/扩展色可视化；Figma 插件生成样式/状态层；JSON import/导出主题代码 | 不再维护；社区 issue #393 报 Expressive token/color spec 缺失（未运行验证）；输出可能用旧 token 命名；不能作为最新唯一真源 |
| **Material Color Utilities** | TS 包 0.4.0；多语言（C++/Dart/Java/Kotlin/Swift/TS） | Apache-2.0；conditional | HCT、tonal/core palette、contrast、dynamiccolor、schemes；含 SchemeExpressive；可服务端/设计时生成配色、QA 对照 | 只管配色，不含组件；需 pin 版本/specVersion/contrastLevel；不同语言进度可能不同；生成色仍需对比验证 |
| **Figma Material 3 Design Kit** | Google 官方社区资源；具体版本未确认 | **许可未确认**；不建议原样再分发 | 设计师熟悉的组件/样式/variables 库；与 Theme Builder 配合；参考状态与结构 | 社区页仅提示下载同意 Google ToS；M3 总声明 Apache-2.0/CC BY-4.0 未资产级映射；不得打包原始 .fig/组件/提取素材 |
| **Style Dictionary** | 5.8.0 | Apache-2.0；conditional | token transforms/formats、别名解析、多端输出；v4+ DTCG 支持（v5 可用但不要混 legacy/DTCG 于同实例） | 不是规范真源；需要 Design Hub 预规范化/语义映射；版本迁移测试；不生成组件/动态色算法 |
| **Tokens Studio for Figma** | 在线文档访问；软件版本/许可未核验 | 工具第三方；不复制其代码/品牌；用户令牌来源需自查 | 设计师可在 Figma 管理多主题/集合；支持 W3C DTCG 与 legacy 格式切换转换；JSON 视图/同步 Git | 默认 legacy；DTCG 额外类型仍在补齐；Tokens Studio 专用类型需 `sd-transforms` 等预处理；商业条款需自行确认 |
| **Material Components for Android（Views）** | 维护模式；无更多计划功能发布 | Apache-2.0；conditional | 旧 XML/Views 项目维护、迁移过渡 | Compose-first，新设计能力以 Compose 为主，不在新项目作为首选 |

### 8.1 官方模板、组件库、图标与字体资产事实

- **官方组件库**：Compose Material3（Android 原生，Apache-2.0）；Material Web（Web Components，Apache-2.0）；MDC-Android（维护模式，Apache-2.0）。Material 3 官方没有可直接复制成完整业务 App 的开源页面模板包；Theme Builder 是配色/主题工具，Figma Kit 是 UI 组件资源且许可未明确，不能把其内容当开源模板。
- **Now in Android（android/nowinandroid）**：Google 官方完整示例 App，Kotlin + Jetpack Compose、动态色/静态主题、自适应布局；README 称 work in progress/reference for developers；LICENSE **Apache-2.0**。适合作为架构/导航/测试参考，不是带品牌可用性的生产模板。
- **Jetpack Compose Samples（android/compose-samples）**：一组独立学习型 Android Studio 示例项目，LICENSE **Apache-2.0**；可作为 API 用法参考。两者代码复用须履行 Apache 义务，不应复制 Google 品牌/截图/插画/第三方 logo。
- **Material Symbols / Material Icons**：`google/material-design-icons` README + LICENSE 确认 **Apache-2.0**，可 remix/re-share；材料当前集为 Material Symbols（2022-04 推出，可变字体 Outlined/Rounded/Sharp，opsz 20–48、wght 100–700、GRAD -50–200、FILL 0–100，默认 24px；Material Icons 经典集 2022 后不新增）。第三方 logo 不在官方图标集内，不要使用 Google 商标暗示背书。Material Symbols 字体与 SVG 可随包再分发，保留许可证/版权声明；署名非强制但欢迎。
- **Roboto / Roboto Flex**：Roboto 默认类型字体，Google Fonts 许可页为 **SIL OFL 1.1**；Roboto Flex 字体文件同 OFL-1.1（官方 repo `OFL.txt`）。OFL 允许使用/嵌入/随产品再分发及商用，但不得单独出售字体本身；每份副本附版权声明与 OFL 文本；修改版受 OFL 条款与保留字体名限制。Compose 使用 `FontFamily.SansSerif` 并不复制字体文件；离线打包 Roboto/Roboto Flex 时才需随附 OFL。不要误用其他字体的 Apache 许可（每个字体可能不同）。
- **Material 3 设计资源总声明**：`m3.material.io/get-started` 声称 M3 内容、指南、图片与资源在 Apache-2.0 或 CC BY-4.0 下可用；具体资产映射不总是明确。本报告仅转述指南并保留链接/日期；若复制原文大段/图像/Figma 组件，需逐资产核验许可与署名。

### 8.2 推荐整合管线（推断/工程建议）

```text
官方 Material token 源（固定 commit/版本）
  ├─ Material Web tokens/versions/latest（34.0.21，已归一化，颜色/形状/状态/动效/字体）
  └─ AndroidX generated tokens（41.1.19，sp/dp/Compose springs；仅作对数与 Android 映射）
          │
          ▼
Design Hub 导入器：抽取 + 保存 originalName/originalValue/version/source/license/evidence
          │  （Apache-2.0 NOTICE、版权头、来源文件 URL；不复制 internal API 逻辑）
          ▼
Design Hub 内部 DTCG / 语义契约（12 槽 + mobile extensions）
  ├─ 颜色：角色 token；运行时动态色由 Android/Compose 或 MCU 生成并覆盖解析
  ├─ 字体排印：原子 size/line-height/tracking/weight；Android 导出 sp，Web 导出 rem
  └─ 动效：duration/easing 与 spring 分命名空间；按端选择 Expressive/Standard
          │
          ├─ Style Dictionary transforms/formats → Android Compose/XML、CSS variables、JSON
          └─ Tokens Studio / Figma Variables（可选设计侧）：DTCG 交换、别名/主题需测试
```

**Style Dictionary 对接细节**：官方 Design Tokens 文档说明 v4 起支持 DTCG `$value/$type/$description`，且旧 `value/type/comment` 与 DTCG 不能混在同一实例；官方 DTCG 页称 v4 起 first-class、v5 持续演进。建议 Design Hub 只输出标准 DTCG 集合（colors→color、dimensions→dimension、duration→duration、cubicBezier、fontWeight、typography 组合或保留原子），为每个 token 附 `$description`/扩展元数据保留来源；Android 端自定义 format 将 sp/dp 与 Compose `TextStyle`/`ColorScheme` 生成，不把 `md.sys.motion.spring` 两个属性错误地作为独立动画时长。别名先解析或保留为 DTCG references，导出前测试循环引用与悬空引用。

**Tokens Studio 对接细节**：官方 Token Format 文档说明可在设置中将当前项目从默认 legacy 转成 W3C DTCG `$value/$type/$description` 并自动转换 JSON；但 DTCG 额外类型仍在未来版本补齐，组合属性/主题引用需验证。推荐以 DTCG 文件与 Design Hub 双向交换；若用其 token set/theme，先扁平化/解析别名，不假定 Design Hub 全支持；DTCG 输出给 Style Dictionary 时启用 DTCG 模式，Tokens Studio 特定类型可经官方文档提及的 `@tokens-studio/sd-transforms` 预处理。

**Material Color Utilities 对接**：Design Hub 可提供主题种子色→调用 MCU 生成 light/dark、contrast level、variant（含 expressive）角色→回填预览/导出；保存种子/方案/算法版本而非仅结果 hex。移动端运行时仍优先系统动态色，MCU 用于设计时、品牌自定义/跨端预览或服务端生成；生成的每个方案必须跑对比度校验（on- 配对等）与截图验收。

---

## 9. 面向 Design Hub 的令牌扩展

### 9.1 与 Design Hub 12 语义槽位映射（均为跨体系推断，不是 Material 官方规定）

| Design Hub 槽位 | Material 参照令牌 | 建议值 | 置信度 | 说明 |
|---|---|---|---|---|
| `bg` | `md.sys.color.surface` | baseline light `#fef7ff` / dark `#141218` | 高 | 页面/大背景；官方建议以 surface 取代 legacy background |
| `surface` | `md.sys.color.surface-container` | light `#f3edf7` / dark `#211f26` | 中 | 卡片/区块的默认容器层；可按上下文改用 lowest/low/high/highest |
| `fg` | `md.sys.color.on-surface` | light `#1d1b20` / dark `#e6e0e9` | 高 | 与 surface 系配对 |
| `fg.muted` | `md.sys.color.on-surface-variant` | light `#49454f` / dark `#cac4d0` | 高 | 次级文字/图标；不要以降低主前景透明度代替 |
| `border` | `md.sys.color.outline` | light `#79747e` / dark `#938f99` | 中 | 默认用于必须识别的边界；新增 `border.subtle → outline-variant` 供 divider 使用 |
| `brand` | `md.sys.color.primary` | light `#6750a4` / dark `#d0bcff` | 高 | 主品牌/主动作；更多强调层级用 primary-container、secondary、tertiary 扩展 |
| `radius.md` | `md.sys.shape.corner.medium` | 12dp | 高 | 扩展 `radius.xs=4`、`sm=8`、`lg=16`、`xl=28`、`full=CircleShape/full` |
| `space.md` | `md.sys.measurement.space200` | 16dp | 中 | 建议扩展 `space.xs=4`、`sm=8`、`lg=24`、`xl=32`；全档可保留原生间距组 |
| `font.sans` | `md.ref.typeface.plain` | `Roboto` | 高（仅族名） | 可加 `font.brand → md.ref.typeface.brand`；嵌入文件另遵 OFL |
| `text.md` | `md.sys.typescale.body-medium.{size,line-height,tracking,wght}` | 14sp / 20sp / 0.25sp / 400 | 中 | 满足 14–18px 正文建议下界；更大正文可用 body-large 16sp |
| `shadow.overlay` | `md.sys.elevation.level3` | 6dp 层级语义 | 中 | 由平台渲染 tonal/shadow；非固定 CSS box-shadow；Web labs 阴影公式仅作参考 |
| `motion.fast` | `duration.short3` + `easing.standard` | 150ms + cubic-bezier(0.2,0,0,1) | 中 | 标量映射；支持物理动效时扩展 expressive fast effects 1.0/3800 或 fast spatial 0.6/800 |

**在 12 槽之外建议扩展的移动令牌组**（JSON `tokens.*` 已全量可消费）：

1. **完整颜色角色**：`md.sys.color.*` 全部 46 个 recommended（含 fixed、inverse、container levels、error 组、tertiary、scrim/shadow）；另 4 个 legacy/deprecated 仅迁移兼容。不要只给 Design Hub 12 槽暴露 primary/on-primary，否则组件会丢失容器色、固定色和错误语义。
2. **完整类型尺度**：baseline + emphasized 原子 size/line-height/tracking/weight；可增加按角色的组合 DTCG typography tokens，但保留原子值、单位 sp/rem 与平台差异。
3. **完整形状与间距**：radius 全 10 档（含 20/32/48 expressive）；space 全 18 档（含 2/6/10/14 原生档）。同时保留 `space.md=16dp` 全局语义。
4. **状态与焦点**：5 state-layer opacity + 3 focus indicator 几何令牌；独立于颜色/阴影，支持状态 QA 与自定义组件。
5. **Elevation 层级**：level0–5（0/1/3/6/8/12dp）作为层级语义，可映射到 Design Hub `shadow.overlay` 与各端渲染。
6. **Motion 双轨**：legacy duration/easing（16+10=26 个）与 springs（Expressive/Standard 各 12 个）；`motion.fast` 只是跨端标量别名，组件可用更精确的 spring scheme。
7. **Layout/Adaptive**：5 档宽度断点（JSON 用 8 个边界/最小值原子表达）、导航形态、窗格数规则；未来可把 nav bar/rail/sheet 尺寸提升为组件令牌，本次放在 interactions/templates。
8. **Accessibility**：minTouchTarget 48dp、对比目标 4.5:1/3:1；后续可扩展字体缩放 200%、最小行高、触控间距 8dp 等验收规则。

---

## 10. 原创模板目录（非复制 Google 样例）

所有模板均为 Design Hub 原创方向，建议 320px 逻辑宽度/紧凑手机起步，做 600dp/840dp 自适应变体；每种必须覆盖 default/loading/empty/error/disabled（适用时）与焦点/键盘/读屏语义、200% 字体、减少动效和深色/动态色回退。JSON 中每项 `requiredTokens` 已机器验证全部指向存在的令牌 ID。

| 模板 ID / 名称 | 核心 patterns | 主要令牌需求（摘要） | 设计与验收备注 |
|---|---|---|---|
| `onboarding` 引导 | 3–4 步价值说明/跳过；大展示字+插画；底部主动作+进度；步骤焦点顺序 | Expressive display-small/headline-small/body-large/label-large；primary 组；extra-large/XXL/full；space 100–600；expressive fast springs | 表现力最强模板；每页一主动作；允许跳过；字体放大/短屏不裁切；不复制 Google 插画 |
| `sign-in` 登录 | 顶栏返回/关闭；Outlined/Filled 字段、标签/支持文本；密码可见性；错误/加载/禁用；第三方登录分隔 | primary/outline/error 角色；title-large/body-large/body-medium/label-large；small/medium/large/full；focus indicator；standard-decelerate | 字段错误关联读屏；图标按钮 48dp+名称；IME 不遮 CTA；loading 不跳动/防重复提交 |
| `home-tabs` 首页/标签 | 自适应导航壳；手机底部 NavBar 3–5 项；medium+ Rail 3–7 项；可滚动 content tabs | surface 层级/user primary/secondary 容器；title/label/body；space 100–600；elevation level1/2；expressive fast/default spatial | 标签常显、选中不只用色；feed 卡用 surface 层级；动态色演示须有 baseline；宽/短导航变体锁版本并测本地化 |
| `list-detail` 列表—详情 | 紧凑单窗格→详情可预测返回；中/大/超大按宽度双窗格或三窗格；选中项与滚动保持 | surface-container-low/default/high；primary/secondary-container；headline/title/body/label；large/XL；space 100–600；standard/expressive spatial | 非按设备型号；行目标 48dp；图片 alt、状态语义；Recycled/Lazy 列表性能与焦点顺序 |
| `settings` 设置 | 分组列表/标题说明；Switch/Radio/Checkbox/滑块；危险操作确认；禁用/保存策略 | surface/on-surface-variant/primary/error；title-medium/body-large/medium/label-large；full 开关/medium 卡；state 4 态；standard springs | 采用克制动效；不要行点击与内部开关双触发；开关具名称+状态；危险操作 error+确认 |
| `bottom-sheet` 底部面板 | Modal 筛选/分享/次级任务；compact <600dp；标题/关闭/可选把手；scrim、返回、焦点归还 | surface-container* / scrim；title-large/body-medium/label-large；extra-large/full；expressive default spatial/fast effects | 官方最大宽 640dp、拖拽把手 48dp 目标；焦点进入/归还；背景不可交互；长内容内滚+insets |
| `checkout` 结算 | 订单摘要+地址/支付分步；粘性总价/CTA；就地错误+摘要；提交/成功/失败重试 | primary/secondary-container/error/surface；display-small 价格/title/body/label；medium/large/XL/full；disabled/focus；standard-decelerate | Tabular figures 防跳动；loading 防重复下单；支付 logo 不纳入资产；可访问错误关联；200% 字体/横屏 |
| `feedback` 反馈 | Snackbar 短暂结果+撤销；inline banner/error；高风险确认 dialog；empty/loading/success 状态套件 | inverse-surface/on 面（反色提示）、error 容器、primary/surface；body-medium/label-large/title；XS–large/full；fast effects | 重要错误不只用瞬时浮层；liveRegion polite；Dialog 焦点捕获/归还；不仅靠颜色；读屏可达 |

**为什么原创而非复制**：官方 Now in Android/Compose Samples 是学习/参考 App，含 Google 品牌与特定产品内容；Figma M3 Kit 许可不明；Theme Builder 只生成主题。Design Hub 应拥有自己的模板 HTML/Compose 结构和示例数据，仅使用官方开源组件/图标时附许可。模板中的付费/品牌 logo、人物照片、插图不在本次可再分发范围。

---

## 11. 许可与再分发判定

| 资产/来源 | 许可证据 | 判定与义务 |
|---|---|---|
| AndroidX Compose Material3 生成令牌、Compose Samples、Now in Android、MDC-Android | 源文件 Apache-2.0 头；仓库 LICENSE/README Apache-2.0 | **conditional**：可商用/修改/再分发；附许可证、保留版权/NOTICE、修改文件显著标注；不用 Google 商标暗示背书 |
| Material Web 组件与 token 文件、Material Color Utilities、Material Theme Builder 仓库、Style Dictionary、Material Symbols/Icons | 各源 SPDX/Apache LICENSE、package.json 或 README | **conditional**：同上。Figma Kit/Theme Builder 生成物需另行确认，不自动继承 |
| Material 3 指南、图片、资源总声明 | `m3.material.io/get-started` 称 Apache-2.0 或 CC BY-4.0 | 文档事实引用注明来源与日期；复制原文/图片/设计资源须逐资产确认具体许可与署名 |
| Figma Material 3 Design Kit | 社区页提示下载即同意 Google ToS；无资产级明确 CC/Apache 证据；第三方说法冲突 | **unconfirmed**：不纳入可再分发包，不批量提取素材；仅合法获取后内部参考或取得书面授权 |
| Material Symbols / Material Icons | `google/material-design-icons` README/LICENSE Apache-2.0；Google Fonts 文档确认 | **可再分发/修改，附 Apache 文本与版权声明**；第三方 logo 排除；不要变形后暗示 Google 认可 |
| Roboto / Roboto Flex 字体文件 | Google Fonts Roboto 许可页 OFL-1.1；Roboto Flex repo `OFL.txt` SIL OFL 1.1 | **可随产品嵌入/再分发（conditional）**：附版权+OFL 文本；不得单独出售字体；衍生字体同许可/保留名规则。仅声明字体族名不涉及字体文件复制 |
| Tokens Studio | 第三方商业产品，本任务未核验软件许可 | 不复制其插件代码/品牌；仅参考官方文档的 DTCG/legacy 对接事实；导出令牌来源仍需遵 Material Apache 许可 |
| 第三方支付/社交 logo、Google 插画/截图、示例 App 品牌 | 不在上述开源许可或明确排除 | 不纳入开源模板；换成原创或通用占位，另行取得授权 |

> 工程合规不是法律意见。尤其 Figma Kit、Material Theme Builder 输出、示例 App 中的图片/商标需法务最终确认；Apache-2.0 的商标条款不授予 Google/Material 品牌使用权。

---

## 12. 未确认项与后续验证（unconfirmed）

1. **真实设备的动态色最终 hex**：由系统/MCU 按壁纸/源色、明暗、对比度、variant、系统版本解析；JSON 只给 baseline 回退。实现保存 scheme 配置/角色，在目标设备做对比度/截图验收。
2. **Figma M3 Design Kit 精确许可、版本、是否可文件级再分发**：社区页直连 403；只有 Google Terms of Service 摘要与泛化总声明；在明确授权前不复制原文件/组件/素材。需法务确认或向 Google 获取授权；Design Hub 模板保持原创。
3. **Theme Builder 完整 Expressive 覆盖**：仓库归档，社区 issue #393 报缺 Expressive token/color spec，仅社区报告、未本地实测；采用前样本输出比对，不依赖它作为最新唯一真源。
4. **Material Web labs/gb Expressive/间距/阴影样式生产稳定性**：labs 路径、README 维护模式、versions 警告；可固定 commit 作为研究与设计对照，不作为唯一生产依赖；需要时编写适配层并跟踪官方更新。
5. **Spacing tokens 公开 API 形态**：官方间距文档与 AndroidX main `MeasurementTokens.kt` 数值确凿，但该对象在快照为 `internal`；未反编译稳定 AAR 验证公开接口。Design Hub 可按官方数值自建命名空间/导出；Android 端不调用内部 API。
6. **androidx-main 41.1.19 与稳定 artifact 内部 token 逐项一致性**：稳定版本来自官方发布/博客与 Maven；未下载 AAR 逐项比对。运行时以 Compose 1.5.0 公共主题 API 为准并固定 artifact。
7. **语言脚本高度类别展开行高值**：官方说明 2026-08 支持四类并给约 +7%/+30%/+100%，本次未取得各脚本/样式的完整展开数值；JSON 行高为固定快照，缅甸语/泰卢固语/纳斯塔利克体等上线前必须按最新官方导出并实测。

---

## 13. 主要来源入口（完整 110 项见 JSON `sources[]`）

**Material 3 官方指南**

- Color：[Color roles](https://m3.material.io/styles/color/roles)；[How the system works](https://m3.material.io/styles/color/system/how-the-system-works)；[Dynamic color](https://m3.material.io/styles/color/dynamic-color/overview)；[Advanced/apply colors](https://m3.material.io/styles/color/advanced/apply-colors)
- Typography：[Overview](https://m3.material.io/styles/typography/overview)；[Fonts](https://m3.material.io/styles/typography/fonts)；[Type scale tokens](https://m3.material.io/styles/typography/type-scale-tokens)；[Applying type](https://m3.material.io/styles/typography/applying-type)
- Shape / spacing / elevation：[Corner radius scale](https://m3.material.io/styles/shape/corner-radius-scale)；[Spacing tokens](https://m3.material.io/styles/spacing/tokens)；[Applying spacing](https://m3.material.io/styles/spacing/applying-spacing)；[Elevation tokens](https://m3.material.io/styles/elevation/tokens)
- Motion：[How it works](https://m3.material.io/styles/motion/overview/how-it-works)；[Motion physics specs](https://m3.material.io/styles/motion/overview/specs)；[Easing & duration tokens](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs)；[Applying easing & duration](https://m3.material.io/styles/motion/easing-and-duration/applying-easing-duration)；[Applying transitions](https://m3.material.io/styles/motion/transitions/applying-transitions)
- States / accessibility / layout：[State layers](https://m3.material.io/foundations/interaction/states/state-layers)；[Accessible structure](https://m3.material.io/foundations/designing/structure)；[Breakpoints](https://m3.material.io/foundations/layout/breakpoints/overview)；[Scaffold panes](https://m3.material.io/foundations/layout/scaffold/panes)
- Components：[Navigation bar](https://m3.material.io/components/navigation-bar/guidelines)；[Navigation rail](https://m3.material.io/components/navigation-rail/guidelines)；[Navigation drawer specs](https://m3.material.io/components/navigation-drawer/specs)；[Bottom sheets](https://m3.material.io/components/bottom-sheets/overview)；[Tabs](https://m3.material.io/components/tabs/overview)
- 公告/许可：[Compose M3 1.5.0 stable](https://m3.material.io/blog/compose-material-3-is-stable)；[What's new at Google I/O 2026](https://m3.material.io/blog/whats-new-at-io26)；[Material Android is Compose-first](https://m3.material.io/blog/material-is-compose-first)；[Get started/licensing](https://m3.material.io/get-started)

**Android 官方开发文档**

- [Compose Material3 guide](https://developer.android.com/develop/ui/compose/designsystems/material3)；[Compose Material3 releases](https://developer.android.com/jetpack/androidx/releases/compose-material3)；[MaterialExpressiveTheme API](https://developer.android.com/reference/kotlin/androidx/compose/material3/MaterialExpressiveTheme.composable)；[Google Maven metadata](https://dl.google.com/dl/android/maven2/androidx/compose/material3/material3/maven-metadata.xml)
- [Window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)；[Accessibility API defaults](https://developer.android.com/develop/ui/compose/accessibility/api-defaults)；[Make apps more accessible](https://developer.android.com/guide/topics/ui/accessibility/apps)；[Compose semantics](https://developer.android.com/develop/ui/compose/accessibility/semantics)
- [Predictive back gesture](https://developer.android.com/guide/navigation/custom-back/predictive-back-gesture)；[Android 16 behavior changes](https://developer.android.com/about/versions/16/behavior-changes-16)；[Predictive back setup Navigation Compose](https://developer.android.com/develop/ui/compose/system/predictive-back-setup)；[PredictiveBackHandler progress](https://developer.android.com/develop/ui/compose/system/predictive-back-progress)；[Android 15 behavior changes](https://developer.android.com/about/versions/15/behavior-changes-15)；[Edge-to-edge in Views](https://developer.android.com/develop/ui/views/layout/edge-to-edge)

**官方生成源码（本次数值的原始证据，建议固定 commit 引用）**

- Material Web：[tokens color](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-color.scss)、[color dark](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-color__dark.scss)、[palette](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-ref-palette.scss)、[shape](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-shape.scss)、[state](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-state.scss)、[focus indicator](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-state-focus-indicator.scss)、[motion](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-motion.scss)、[elevation](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-elevation.scss)、[typescale](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-typescale.scss)、[emphasized typescale](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-typescale-emphasized.scss)、[typeface](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-ref-typeface.scss)、[labs spacing](https://raw.githubusercontent.com/material-components/material-web/main/labs/gb/styles/space/md-space-tokens.scss)、[labs shape](https://raw.githubusercontent.com/material-components/material-web/main/labs/gb/styles/shape/md-shape-tokens.scss)、[labs elevation](https://raw.githubusercontent.com/material-components/material-web/main/labs/gb/styles/elevation/md-elevation-tokens.scss)、[tokens versions README](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/README.md)
- AndroidX：[TypeScaleTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypeScaleTokens.kt)、[TypefaceTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypefaceTokens.kt)、[ShapeTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ShapeTokens.kt)、[ElevationTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevationTokens.kt)、[MeasurementTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MeasurementTokens.kt)、[MotionTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionTokens.kt)、[ExpressiveMotionTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt)、[StandardMotionTokens.kt](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt)
- 其他仓库：[Material Color Utilities](https://github.com/material-foundation/material-color-utilities)；[Material Theme Builder](https://github.com/material-foundation/material-theme-builder)；[Material Web](https://github.com/material-components/material-web)；[MDC-Android](https://github.com/material-components/material-components-android)；[Now in Android](https://github.com/android/nowinandroid)；[Compose Samples](https://github.com/android/compose-samples)；[Material Design Icons](https://github.com/google/material-design-icons)；[Roboto Flex OFL](https://raw.githubusercontent.com/googlefonts/roboto-flex/main/OFL.txt)；[Google Fonts Roboto license](https://fonts.google.com/specimen/Roboto/license)；[Material Symbols guide](https://developers.google.com/fonts/docs/material_symbols)
- Token 管线：[Style Dictionary](https://github.com/style-dictionary/style-dictionary)；[Design Tokens docs](https://styledictionary.com/info/tokens/)；[DTCG support](https://styledictionary.com/info/dtcg/)；[Tokens Studio Token Format](https://docs.tokens.studio/manage-settings/token-format)；[Tokens Studio Token Types](https://docs.tokens.studio/manage-tokens/token-types/)

---

### 交付检查

- `research/android.json`：合法 JSON；顶层含 `platform="android"`、`generatedAt`、`sources[]`、`engines[]`、分组 `tokens`、`interactions[]`、`templates[]`、`licenseNotes[]`、`unconfirmed[]`，并额外提供 `slotMapping[]`。
- 每个令牌含 ID、原始名、原始值、归一化值、单位、版本、来源、证据、可再分发判定；来源可回查 URL。
- 已完成触控 48dp、字号 sp/rem 等效、间距全档、圆角全档、duration/easing/springs、50 色角色及可核实 baseline light/dark hex、18 条交互规则、8 引擎、8 模板与许可/未确认项。
