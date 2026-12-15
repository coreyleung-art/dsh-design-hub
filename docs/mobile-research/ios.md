# Apple iOS 设计规范与可复用设计资源调研报告

> **项目**：设计中枢移动规范升级 · iOS 调研  
> **授权写入范围**：仅 `research/ios.md`、`research/ios.json`  
> **调研/访问日期**：2026-12-15（Asia/Shanghai）  
> **机器可读产物**：[research/ios.json](research/ios.json)（78 个令牌对象、34 条交互规则、10 个原创模板、52 条来源、17 条未确认登记）  
> **性质**：设计工程与许可边界调研，不是法律意见，也不代表 Apple 认可或认证 Design Hub。

## 0. 执行摘要

1. **iOS 触控基线取 44×44 pt，不取 28×28 pt。** HIG Buttons 给按钮命中区 `at least 44x44 pt` 的通用规则；HIG Accessibility 的 iOS/iPadOS 表给 `Default control size 44x44 pt`，同时另列 `Minimum control size 28x28 pt`。本报告把 44 作为推荐默认、把 28 仅列为官方表记录的下界，不把 28 用作常规按钮、列表行或主操作基线。[hig-buttons][hig-accessibility]
2. **安全区、布局边距是运行时值，不是可跨机型写死的常量。** HIG 要求尊重安全区以避开 Dynamic Island、状态栏、toolbar、tab bar；UIKit 的 `safeAreaInsets`、`safeAreaLayoutGuide`、`directionalLayoutMargins`、`systemMinimumLayoutMargins` 按视图/环境解析。未找到可作为一个通用 iOS 令牌发布的固定安全区或固定默认边距数值；HIG Layout 里的 `60/80 pt` 属于 tvOS，不可移植到 iOS。[hig-layout][uikit-safe-area][uikit-safe-area-insets]
3. **字体有官方可核实的默认规格。** iOS/iPadOS 可读性表：默认 17 pt、最小 11 pt；`Large (default)` 有 11 个系统文本样式的字号、行距、字重与强调字重。HIG 还公开了 12 个 Dynamic Type 大小类别 × 11 样式 = **132 行完整矩阵**；例如 Body 从 xSmall 14/19 到 default 17/22 再到 AX5 53/62（字号/行距 pt）。原生必须使用语义文本样式而非写死字号。[hig-typography]
4. **颜色要分三层证据，不能混写。**
   - **官方明确 RGB → 算术转 hex**：HIG Color 规格表对 12 个系统颜色（Red…Brown）与 6 个 iOS/iPadOS 灰阶公开了 default light/dark 和 increased contrast light/dark 的 RGB。`systemBlue` = `ios.color.blue` = light `#0088FF` / dark `#0091FF`；`systemRed` = `ios.color.red` = `#FF383C` / `#FF4245`；`systemGreen` = `ios.color.green` = `#34C759` / `#30D158`。[hig-color]
   - **语义角色由 Apple 确认为动态 API，但 HIG 未给这些角色的数值表**：`label`、`secondaryLabel`、`systemBackground`、`secondarySystemBackground`、`separator` 等只发布角色与 UIKit API。其 hex/alpha 在本报告中由开源实现提取并注明版本：`label` light `#000000` / dark `#FFFFFF`；`secondaryLabel` light `#3C3C43` α0.6 / dark `#EBEBF5` α0.6；`systemBackground` light `#FFFFFF` / dark `#000000`；`secondarySystemBackground` light `#F2F2F7` / dark `#1C1C1E`。**这些不是 Apple 官方 hex 令牌。**[hig-color][bevy-wings-theme-source][flutter-colors-source]
   - **未确认/有冲突的数值明确留白**：`separator` 的 RGB hex 两开源实现一致，但深色 alpha 一说 0.65、一说 0.60，标 `unconfirmed`；`link` 只有 Flutter 显式给出 `#007AFF/#0984FF`，疑似偏旧，当前精确值标 unconfirmed；`accent` 是系统/品牌解析角色，没有固定 hex；HIG 不发布通用固定圆角、间距阶、动效时长、缓动曲线或静态阴影表。[hig-color][hig-materials][hig-motion]
5. **Liquid Glass 是功能层的动态材质。** 系统控件/导航自动采用；`regular` 适合大多数组件、复杂背景或含较多文本的控件；`clear` 只适合浮在视觉丰富媒体上，底层明亮时 **可考虑** 35% 的暗色压暗层（不是通用遮罩常量）。iOS/iPadOS 另有 `ultraThin/thin/regular/thick` 标准材质用于内容层；应优先系统 API 而不是在可复用模板里打包/描摹官方资源。[hig-materials]
6. **圆角是容器关系而非一个半径数字。** 系统工具栏标准控件与 bar 圆角同心；`ConcentricRectangle` 自动相对容器计算。SwiftUI 文档示例 `.fixed(24.0)`、`.concentric(minimum: 12.0)` 只是 API 演示，**不是** Apple 推荐默认圆角令牌。App 图标 `1024×1024 px` 是生产规格，圆角由系统遮罩。[swiftui-concentric][hig-toolbars][hig-app-icons]
7. **HIG 没有给出通用动效时长与缓动数值。** 官方要求动效有目的、简洁精确、可取消、不能是重要信息的唯一载体，并为 Reduce Motion 降低自动/重复动画、收紧弹簧、直接跟随手势、用淡入淡出替代位移、避免 z 轴深度与模糊进出。SwiftUI 提供的 `.easeInOut`、`.smooth`、`.snappy`、`.bouncy`、spring 等是可选 API，不是统一 HIG 令牌。[hig-motion][hig-accessibility][swiftui-animation]
8. **实现引擎的选型不是“谁更 iOS”。** 原生 UI 优先 SwiftUI，复杂存量/细粒度控制用 UIKit，两者可互操作；跨端共享 UI 可考虑 Flutter Cupertino（BSD-3-Clause）或 React Native（MIT，核心有 `PlatformColor`、`DynamicColorIOS`、`dynamicTypeRamp` 等 iOS 适配点），但两者都不是 Apple HIG 完整实现，外观/无障碍需逐版本验证。[swiftui-framework][uikit-framework][flutter-cupertino-api][react-native-dynamic-color-ios][react-native-text]
9. **官方 Design Resources 不可再分发。** Apple Design Resources License（本次读取的 2023-06-21 PDF）限定用于为 Apple 平台软件制作 UI mock-up，并禁止嵌入软件/产品、分发/再打包 Template Content、用于非 Apple OS mock-up、在多用户网络共享。不得把官方 Figma/Sketch UI Kit、图标模板、SF Symbols 导出物或 SF 字体打入 Design Hub。只保留链接、归属与原创模板蓝图。[apple-design-resources-license]

---

## 1. 范围、方法与证据分层

### 1.1 本次实际读取的材料

- **Apple HIG 当前英文版**：通过官方 `developer.apple.com/design/human-interface-guidelines/*.md` 端点读取结构化正文，覆盖 Buttons、Layout、Typography、Color、Dark Mode、Materials、Motion、Accessibility、Tab bars、Toolbars、Sheets、Modality、Privacy、Onboarding、Progress indicators、Loading、Alerts、Feedback、Playing haptics、Text fields、Search fields、Icons、SF Symbols、App icons。访问日期均为 2026-12-15；HIG 页面页脚显示 Copyright © 2026 Apple Inc.。HIG 是持续更新的指南，本报告是当日快照。
- **Apple Developer Documentation**：UIKit 的 safe area、layout margins 等文章与属性页；SwiftUI 的 `ConcentricRectangle`、`Animation`、`DynamicTypeSize`、`SafeAreaRegions` 等页面；框架总览。API 可用版本以文档元数据为准（例如 `ConcentricRectangle` 自 iOS 26.0，`DynamicTypeSize` 自 iOS 15.0，`safeAreaInsets` 等自 iOS 11.0）。
- **官方资源与许可**：Apple Design Resources 页面、Apple Design Resources License PDF、Apple Fonts、SF Symbols 官方页。用 Python `pdfminer` 在内存中读取许可 PDF，没有落盘其他文件。
- **开源参考**：[bevy_wings_ui_theme 0.2.0 的 `AppleSystemColors::ios` 源码](https://docs.rs/bevy_wings_ui_theme/0.2.0/src/bevy_wings_ui_theme/scheme.rs.html)（MIT）和 Flutter `CupertinoDynamicColor` 源码（BSD-3-Clause，固定提交 `9b15ba0b01ee13c52667161791be8e76c1f2c3e2`）。前者源码注释称这些是 iOS 26/Liquid Glass 及以后系统色的第三方核对值；**我们未在 macOS/SwiftUI 真机独立复测**，因此仅作为明确标注的开源参考，不能称 Apple 官方发布。
- **未做**：未下载/解包 Figma/Sketch UI Kit、SF Symbols 应用、SF Pro/NY 字体或任何 Apple 截图；没有把 HIG 图片打包；没有改 `.design-hub` 或其他工作区文件。

### 1.2 证据类型、规范层级与可再分发判定

**JSON 证据字段**：

- `evidenceType: "official-explicit"`：官方页面直接给出的数值、API 能力或规则。
- `evidenceType: "official-explicit-role + open-source-extracted-hex"`：Apple 官方确认语义角色/API，但 hex/alpha 来自开源实现参考，属于非官方数值补充。
- `evidence: "official-qualitative-only"`：官方只有定性指导或机制，无可用固定数值；对应 `status: "unconfirmed"`。
- `guidanceLevel` 区分：`general-rule`、`recommended-default`、`recommended-minimum`、`documented-lower-bound`、`normative-guidance`、`heuristic-guidance`、`conditional-recommendation`、`aspirational-target`、`reference-measurement`、`reference-specification`、`semantic-role`、`system-text-style-default`、`unconfirmed`。它不是法律义务等级；HIG 本身是设计指南，原文常用 “as a general rule / ideally / about / consider”。凡建议性来源均在表中标明性质，未写成硬性标准。

**报告中再分发缩写与 JSON 的 `redistributable` 值**：

| 缩写 | JSON 值 | 含义 |
|---|---|---|
| 署名事实 | `yes-with-attribution` | 可纳入 Design Hub 自有数据/报告，保留来源、访问日期和归属；不得同时复制 Apple 图片、原文全文、字体、图标或模板源文件。 |
| 仅参考 | `reference-only` / `api-name-reference-only` | 只作带来源标注的参考/适配输入，不是 Apple 授权资产；原生不写死。 |
| 待确认 | `n/a-unconfirmed` | 没有确认数值，不应进入实现令牌。 |
| 不可打包 | `no`（资源项使用） | 官方 UI Kit、模板、SF Symbols、字体等专有资产不随包分发。 |
| 附许可通知 | `yes-with-license-notice`（开源备选） | 保留对应开源许可文本后可打包，如 Lucide、Inter。 |

> **关键区分**：`official-explicit` 的数值是官方明确值；开源 hex 是“有出处的第三方参考值”；自有的圆角/间距/动效建议和 Web 回退只能是 **Design Hub 适配基线**，必须标明 `origin: design-hub-owned`，不能写成 Apple 官方。

---

## 2. 原始令牌表（按类别）

以下各表的 `原始名/原始值` 与 `来源` 对应 JSON 的 `originalName/originalValue/sourceIds`；每项在 JSON 里还带 `platform`、`version`、`sourceUrls`、`evidenceType`、`guidanceLevel`、`status`、`redistributable`、`notes`。除非行内另注，下面各组 `platform` 为 **iOS, iPadOS**，`version` 为 **HIG snapshot accessed 2026-12-15**。

### 2.1 触控（Touch）

| 令牌 ID | 原始名 / 原始值 | 值、单位、性质 | 来源 / 证据 | 再分发 |
|---|---|---|---|---|
| `ios.touch.button.hitRegion` | button hit region / `at least 44x44 pt` | `[44,44] pt`；`general-rule`；仅 iOS/iPadOS，visionOS 的 60×60 不纳入 | [hig-buttons]：按钮至少 44×44 pt 命中区 | 署名事实 |
| `ios.touch.control.defaultSize` | Default control size — iOS, iPadOS / `44x44 pt` | `[44,44] pt`；`recommended-default` | [hig-accessibility]：无障碍 Mobility 表 | 署名事实 |
| `ios.touch.control.absoluteMinimum` | Minimum control size — iOS, iPadOS / `28x28 pt` | `[28,28] pt`；`documented-lower-bound` | [hig-accessibility]：同表 Minimum control size | 署名事实 |

**解释**：44×44 pt 是命中区域，不要求视觉按钮一定画成 44×44；HIG 还提醒控件间距与尺寸同样重要。28×28 是表里的最低控制尺寸，不是默认推荐；本报告模板全部引用 44 基线，不用 28 作为默认值。

### 2.2 布局与安全区（Layout）

| 令牌 ID | 原始名 / 原始值 | 值、单位、性质 | 来源 / 证据 | 再分发 |
|---|---|---|---|---|
| `ios.layout.safeArea.runtime` | safe areas / safeAreaInsets / safeAreaLayoutGuide / SafeAreaRegions / 运行时逐视图解析 | 动态 pt/edge；`normative-guidance`；`confirmed-rule` | [hig-layout][uikit-safe-area][uikit-safe-area-insets][swiftui-safe-area-regions]：用安全区布局指南/原始 inset，避免被硬件或栏位遮挡 | 署名事实 |
| `ios.layout.margins.runtime` | directionalLayoutMargins / systemMinimumLayoutMargins / 运行时方向边距；根视图实际值取自定义值与系统最小值较大者 | 动态 pt/edge；`normative-guidance`；`confirmed-rule` | [uikit-layout-margins][uikit-directional-layout-margins][uikit-system-minimum-layout-margins]；方向、安全区与 superview 均会影响实际边距 | 署名事实 |
| `ios.layout.sizeClasses` | horizontal and vertical size classes / 每维 `compact` 或 `regular` | 每维枚举；`normative-guidance`；`confirmed-rule` | [hig-layout]：按实际空间大小类决定布局，不按设备类型或方向 | 署名事实 |
| `ios.layout.safeArea.fixedNumber` | universal fixed safe-area inset / `unconfirmed` | `null` pt；`unconfirmed` | [hig-layout][uikit-safe-area][uikit-safe-area-insets]：无单一通用 iOS 固定值；不同视图/设备/栏位/键盘可变 | 待确认 |
| `ios.layout.margin.fixedNumber` | fixed default layout margin / `unconfirmed` | `null` pt；`unconfirmed` | [uikit-layout-margins][uikit-directional-layout-margins][uikit-system-minimum-layout-margins]：默认值按配置/安全区等解析，无固定常量 | 待确认 |

**常见误读**：

- HIG Layout 的 `60 pt` 上/下、`80 pt` 两侧是 **tvOS** 的安全区，不可写进 iOS 令牌。
- UIKit `systemMinimumLayoutMargins` 文档中的 `20 pt` 是在解释“自定义 10 小于系统 20 时取 20”的假设例子，不是 iOS 默认边距。
- 原生应使用系统容器/系统栏/安全区或 `safeAreaInset` 等；Web 模拟可用 CSS `env(safe-area-inset-*)`，但其值由浏览器/设备提供，也不应写死。

### 2.3 字体与 Dynamic Type（Typography）

**行内说明**：`ios.type.font.system` 仅存名称 `SF Pro`（New York 可选），`redistributable: reference-only`；HIG 明确要求不嵌入系统字体，应使用 `Font.Design` 等系统字体 API。[hig-typography][apple-fonts]

| 令牌 ID | 原始名 / 规格 | 值、单位 | 性质 | 来源 |
|---|---|---|---|---|
| `ios.type.font.defaultSize` | Default size — iOS, iPadOS / `17 pt` | 17 pt | `recommended-default`；官方明确值 | [hig-typography][hig-accessibility] |
| `ios.type.font.minimumSize` | Minimum size — iOS, iPadOS / `11 pt` | 11 pt | `recommended-minimum`；官方明确值 | [hig-typography][hig-accessibility] |
| `ios.type.font.system` | SF Pro system font; New York available / `SF Pro` | 仅名称参考，不打包 | `normative-guidance`；`confirmed-rule` | [hig-typography][apple-fonts] |
| `ios.type.largeTitle.default` | Large Title / Regular 34 pt，leading 41 pt，emphasized Bold | 34 pt | `system-text-style-default`；官方明确值 | [hig-typography] |
| `ios.type.title1.default` | Title 1 / Regular 28 pt，leading 34 pt，emphasized Bold | 28 pt | 同上 | [hig-typography] |
| `ios.type.title2.default` | Title 2 / Regular 22 pt，leading 28 pt，emphasized Bold | 22 pt | 同上 | [hig-typography] |
| `ios.type.title3.default` | Title 3 / Regular 20 pt，leading 25 pt，emphasized Semibold | 20 pt | 同上 | [hig-typography] |
| `ios.type.headline.default` | Headline / Semibold 17 pt，leading 22 pt，emphasized Semibold | 17 pt | 同上 | [hig-typography] |
| `ios.type.body.default` | Body / Regular 17 pt，leading 22 pt，emphasized Semibold | 17 pt | 同上 | [hig-typography] |
| `ios.type.callout.default` | Callout / Regular 16 pt，leading 21 pt，emphasized Semibold | 16 pt | 同上 | [hig-typography] |
| `ios.type.subheadline.default` | Subhead / Regular 15 pt，leading 20 pt，emphasized Semibold | 15 pt | 同上；JSON 原始名保留 HIG 的 “Subhead” | [hig-typography] |
| `ios.type.footnote.default` | Footnote / Regular 13 pt，leading 18 pt，emphasized Semibold | 13 pt | 同上 | [hig-typography] |
| `ios.type.caption1.default` | Caption 1 / Regular 12 pt，leading 16 pt，emphasized Semibold | 12 pt | 同上 | [hig-typography] |
| `ios.type.caption2.default` | Caption 2 / Regular 11 pt，leading 13 pt，emphasized Semibold | 11 pt | 同上 | [hig-typography] |

**Dynamic Type 全矩阵**：JSON `dynamicType.scales` 含 12 个类别 `xSmall / small / medium / large / xLarge / xxLarge / xxxLarge / ax1…ax5`，每类 11 样式，逐项保存 `originalStyleName / weight / size / leading / emphasizedWeight`。默认类别是 `large`（HIG 原文 `Large (default)`）。以下为官方两张表的代表值（字号/行距，pt）[hig-typography]：

| 样式 | xSmall | Large（默认） | AX5（最大无障碍） |
|---|---|---|---|
| Large Title | 31 / 38，Regular，强调 Bold | 34 / 41，Regular，强调 Bold | 60 / 70，Regular，强调 Bold |
| Title 1 | 25 / 31 | 28 / 34 | 58 / 68 |
| Title 2 | 19 / 24 | 22 / 28 | 56 / 66 |
| Title 3 | 17 / 22，Semibold | 20 / 25，Semibold | 55 / 65，Semibold |
| Headline | 14 / 19，Semibold | 17 / 22，Semibold | 53 / 62，Semibold |
| Body | 14 / 19，Regular | 17 / 22，Regular | 53 / 62，Regular |
| Callout | 13 / 18 | 16 / 21 | 51 / 60 |
| Subhead | 12 / 16 | 15 / 20 | 49 / 58 |
| Footnote | 12 / 16 | 13 / 18 | 44 / 52 |
| Caption 1 | 11 / 13 | 12 / 16 | 43 / 51 |
| Caption 2 | 11 / 13 | 11 / 13 | 40 / 48 |

- **Body 完整缩放序列**（来自 HIG 表）：xSmall 14/19 → small 15/20 → medium 16/21 → large 17/22 → xLarge 19/24 → xxLarge 21/26 → xxxLarge 23/29 → AX1 28/34 → AX2 33/40 → AX3 40/48 → AX4 47/56 → AX5 53/62。
- **不是把 17 pt 写死再按比例乘。** HIG 将语义文本样式、字号、leading、weight、emphasized weight 作为一套；SwiftUI `DynamicTypeSize` 枚举与这些类别对应，并有 `isAccessibilitySize`。AX5 Body 53 pt 是默认 17 pt 的约 3.12 倍，说明“至少 200% 的放大选项”不是上限。Android/Web 或 Flutter 若用自有缩放表，必须另外验证其与 iOS 原生一致性。[hig-typography][swiftui-dynamic-type-size][hig-accessibility]
- macOS 追踪表、watchOS/visionOS 字号等不属于 iOS/iPadOS 令牌，未混入；iOS 的 SF Pro/NY 字体二进制不可打包。[hig-typography][apple-fonts]

### 2.4 颜色角色、官方数值与暗色/增强对比

#### 2.4.1 官方 RGB 表可直接核实的 18 个颜色/灰阶

下表 `原始名` 为 HIG Color 规格表行名；`hex` 由官方 HIG **原始 8-bit RGB 数值**算术转换为 `#RRGGBB`，不是 HIG 打印的 hex 列。JSON 的 `value` 保留官方四个 RGB 三元组与 `originalValue` 原始描述，`hex` 为派生字段。**再分发：仅参考**（Apple 明确警告不要硬编码系统色值）。[hig-color]

| 原始名 | API 别名（SwiftUI/UIKit） | Default light | Default dark | Increased contrast light | Increased contrast dark | 令牌 ID |
|---|---|---|---|---|---|---|
| Red | `systemRed` | `#FF383C` | `#FF4245` | `#E9152D` | `#FF6165` | `ios.color.red` |
| Orange | `systemOrange` | `#FF8D28` | `#FF9230` | `#C55300` | `#FFA056` | `ios.color.orange` |
| Yellow | `systemYellow` | `#FFCC00` | `#FFD600` | `#A16A00` | `#FEDF43` | `ios.color.yellow` |
| Green | `systemGreen` | `#34C759` | `#30D158` | `#008932` | `#4AD968` | `ios.color.green` |
| Mint | `systemMint` | `#00C8B3` | `#00DAC3` | `#008575` | `#54DFCB` | `ios.color.mint` |
| Teal | `systemTeal` | `#00C3D0` | `#00D2E0` | `#008198` | `#3BDDEC` | `ios.color.teal` |
| Cyan | `systemCyan` | `#00C0E8` | `#3CD3FE` | `#007EAE` | `#6DD9FF` | `ios.color.cyan` |
| Blue | `systemBlue` | `#0088FF` | `#0091FF` | `#1E6EF4` | `#5CB8FF` | `ios.color.blue` |
| Indigo | `systemIndigo` | `#6155F5` | `#6D7CFF` | `#564ADE` | `#A7AAFF` | `ios.color.indigo` |
| Purple | `systemPurple` | `#CB30E0` | `#DB34F2` | `#B02FC2` | `#EA8DFF` | `ios.color.purple` |
| Pink | `systemPink` | `#FF2D55` | `#FF375F` | `#E7124D` | `#FF8AC4` | `ios.color.pink` |
| Brown | `systemBrown` | `#AC7F5E` | `#B78A66` | `#956D51` | `#DBA679` | `ios.color.brown` |
| Gray | `systemGray` | `#8E8E93` | `#8E8E93` | `#6C6C70` | `#AEAEB2` | `ios.color.systemGray` |
| Gray (2) | `systemGray2` | `#AEAEB2` | `#636366` | `#8E8E93` | `#7C7C80` | `ios.color.systemGray2` |
| Gray (3) | `systemGray3` | `#C7C7CC` | `#48484A` | `#AEAEB2` | `#545456` | `ios.color.systemGray3` |
| Gray (4) | `systemGray4` | `#D1D1D6` | `#3A3A3C` | `#BCBCC0` | `#444446` | `ios.color.systemGray4` |
| Gray (5) | `systemGray5` | `#E5E5EA` | `#2C2C2E` | `#D8D8DC` | `#363638` | `ios.color.systemGray5` |
| Gray (6) | `systemGray6` | `#F2F2F7` | `#1C1C1E` | `#EBEBF0` | `#242426` | `ios.color.systemGray6` |

**核验示例（官方原文）**：Blue 行 HIG 给出 `R-0,G-136,B-255`（default light）→ `#0088FF`；`R-0,G-145,B-255`（default dark）→ `#0091FF`。Red 行 `R-255,G-56,B-60` → `#FF383C`，dark `R-255,G-66,B-69` → `#FF4245`。Green 行 `R-52,G-199,B-89` → `#34C759`，dark `R-48,G-209,B-88` → `#30D158`。这些与 `bevy_wings_ui_theme 0.2.0` 的 iOS light/dark 默认蓝/红/绿 hex 交叉一致；高对比两档仍以 HIG RGB 为准。[hig-color][bevy-wings-theme-source]

> **版本注意**：HIG Color 的变更记录写 2025-06-09 “Updated system color values”。Flutter `CupertinoColors.systemBlue` 当前仍是旧的 `#007AFF` 类值，不能覆盖 HIG 最新值。系统色是动态参考值，Apple 说它们可能随版本和环境变化，不能硬编码；本表 hex 只供报告、设计对照与静态回退。[hig-color][flutter-colors-source]

#### 2.4.2 动态语义角色：官方角色确认，数值为开源参考（不等同官方）

下表前 14 个角色的 **Apple 角色/API 是官方明确**；**hex/alpha 数值是开源实现参考**，`redistributable: reference-only`。来源：bevy_wings_ui_theme 0.2.0（MIT，`AppleSystemColors::ios`，源码注释称 Liquid Glass/iOS 26+ 并与 SwiftUI 参考 App 核对）和/或 Flutter `colors.dart` 固定提交（BSD-3-Clause，`CupertinoDynamicColor`）。**未在 Apple 真机复测，不应称为 Apple 官方 hex。** 括号 α 是叠加到背景前的透明度；不透明项省略 α。[hig-color][bevy-wings-theme-source][bevy-wings-theme-license][flutter-colors-source][flutter-license]

| 令牌 ID / 原始角色 | UIKit API | Light hex / α | Dark hex / α | 数值状态 | 数值来源 |
|---|---|---|---|---|---|
| `ios.color.label` Label | `UIColor.label` | `#000000` | `#FFFFFF` | `confirmed-role-open-source-hex` | bevy + Flutter |
| `ios.color.secondaryLabel` Secondary label | `UIColor.secondaryLabel` | `#3C3C43`，α=0.6 | `#EBEBF5`，α=0.6 | `confirmed-role-open-source-hex` | bevy + Flutter（Flutter ARGB alpha=153） |
| `ios.color.tertiaryLabel` Tertiary label | `UIColor.tertiaryLabel` | `#3C3C43`，α=0.30 | `#EBEBF5`，α=0.30 | `confirmed-role-open-source-hex-alpha-rounded` | bevy 0.3；Flutter 76/255≈0.2980；高对比 Flutter alpha=96 |
| `ios.color.quaternaryLabel` Quaternary label | `UIColor.quaternaryLabel` | `#3C3C43`，α≈0.1765（45/255） | `#EBEBF5`，α≈0.1569（40/255） | `open-source-only-reference` | Flutter only（单一参考） |
| `ios.color.placeholderText` Placeholder text | `UIColor.placeholderText` | `#3C3C43`，α≈0.2980（76/255） | `#EBEBF5`，α≈0.2980（76/255） | `open-source-only-reference` | Flutter only（单一参考） |
| `ios.color.separator` Separator | `UIColor.separator` | `#3C3C43`，α≈0.29 | `#545458`，**α unconfirmed**（0.65 vs 0.60） | `confirmed-role-open-source-hex-alpha-dark-unconfirmed` | RGB hex bevy + Flutter；深色 α 冲突 |
| `ios.color.opaqueSeparator` Opaque separator | `UIColor.opaqueSeparator` | `#C6C6C8` | `#38383A` | `confirmed-role-open-source-hex` | bevy + Flutter |
| `ios.color.link` Link | `UIColor.link` | `#007AFF`（仅开源参考） | `#0984FF`（仅开源参考） | `open-source-only-may-be-stale`；**当前精确值 unconfirmed** | Flutter only；疑似沿用旧系统蓝，勿称官方 |
| `ios.color.systemBackground` System background | `UIColor.systemBackground` | `#FFFFFF` | `#000000` | `confirmed-role-open-source-hex` | bevy + Flutter |
| `ios.color.secondarySystemBackground` Secondary system background | `UIColor.secondarySystemBackground` | `#F2F2F7` | `#1C1C1E` | `confirmed-role-open-source-hex` | bevy + Flutter |
| `ios.color.tertiarySystemBackground` Tertiary system background | `UIColor.tertiarySystemBackground` | `#FFFFFF` | `#2C2C2E` | `confirmed-role-open-source-hex` | bevy + Flutter |
| `ios.color.systemGroupedBackground` System grouped background | `UIColor.systemGroupedBackground` | `#F2F2F7` | `#000000` | `confirmed-role-open-source-hex` | bevy + Flutter |
| `ios.color.secondarySystemGroupedBackground` Secondary system grouped background | `UIColor.secondarySystemGroupedBackground` | `#FFFFFF` | `#1C1C1E` | `confirmed-role-open-source-hex` | bevy + Flutter |
| `ios.color.tertiarySystemGroupedBackground` Tertiary system grouped background | `UIColor.tertiarySystemGroupedBackground` | `#F2F2F7` | `#2C2C2E` | `open-source-only-reference` | Flutter only（bevy 0.2.0 未单列，单一参考） |
| `ios.color.accent` app accent color | 系统解析的 app accent/tint | — 不提供固定 hex | — 不提供固定 hex | `confirmed-role-numeric-unconfirmed` | [hig-color][hig-buttons] 官方语义角色；品牌/系统决定 |
| `ios.color.destructive` destructive button role | `system red（destructive semantic role）` | —（映射到动态 system red） | — | `confirmed-role-official-palette-reference` | [hig-buttons][hig-color]；可参考 `ios.color.red` 的官方 RGB/hex，运行时动态 |

**重要说明**：

- `secondaryLabel`、`tertiaryLabel`、`quaternaryLabel`、`placeholderText`、`separator` **必须连同 alpha 使用**；只拿 RGB hex 当不透明灰会得到错误结果。例如 light secondaryLabel 是 `rgba(60, 60, 67, 0.6)`，不是不透明 `#3C3C43`。在纯白上约合成 `#8B8B8F`，但实际显示还受背景、材质、vibrancy、Increase Contrast 影响；**不能只凭名义 hex 宣称通过对比度**。
- bevy 0.2.0 还给出 `fill rgba(0x787880, 0.2/0.16/0.12)`、高对比/提升背景等，但本次未将其全部纳入令牌；`fill` 系列不属于用户要求的核心角色，避免无限扩表。Flutter 的 elevated/high-contrast 变体也未全部并入 `colorValues`，仅作为后续扩展线索。
- **systemBackground/secondarySystemBackground 的 Open Source 含义**：Flutter 源码注释明确把它们对应 `UIColor.systemBackground`/`secondarySystemBackground`；bevy 源码也以相同 UIKit 名标注并与 Flutter 值一致。此处“confirmed”只指两个开源来源交叉一致，并非 Apple 官方发布数值。
- **冲突记录**：`separator` dark alpha：bevy `rgba(0x545458, 0.65)`，Flutter `ARGB(153, 84, 84, 88)` = alpha 153/255 = 0.60；Flutter elevated dark 又为 RGB `#D2D2D2`、alpha 153/255，而 bevy 未单列 elevated。报告不择一强行定论，JSON `colorValues.dark.alphaStatus` 与 `unconfirmed` 都标冲突。`link` 的 Hex 只有 Flutter 一源，且与 HIG 2025 新 systemBlue 不一致，故当前值 unconfirmed。[bevy-wings-theme-source][flutter-colors-source]

#### 2.4.3 暗色模式规则（不是数值令牌）

- 尊重系统外观，一般不要提供 App 专属外观开关；系统 Auto 可在运行时切换 light/dark。两种模式都要清晰可读，并在 Increase Contrast、Reduce Transparency 及其组合下测试。[hig-dark-mode]
- Dark Mode 并非简单反色：背景更暗、前景更亮；iOS 的深色背景分 **base** 与 **elevated**，当 popover/modal sheet 置前时系统背景动态色从 base 切到 elevated。优先用系统背景/标签色而非写死 `#000000`/`#FFFFFF`。[hig-dark-mode][hig-color]
- HIG Dark Mode：一般前景/背景对比度至少不低于 `4.5:1`，自定义前景/背景 strive for `7:1`，尤其小字；Accessibility 表把 WCAG Level AA 值作为 Accessibility Inspector 指导：≤17 pt 所有字重 `4.5:1`，18 pt 常规及所有粗体 `3:1`。这些属于色彩搭配结果验证，不等于某个 token 自身保证达标。[hig-dark-mode][hig-accessibility]
- 自定义颜色应提供 light/dark 两套，并为每套提供增强对比变体；优先系统动态色，Apple 提醒不要重新定义语义（例如把 separator 当文字色）。[hig-color]
- 深色/高对比开源 hex 只是外观参考；原生使用 `UIColor.label`/`Color.label` 等动态 API，系统会处理 appearance、Increase Contrast 与 vibrancy。

### 2.5 圆角、材质、App 图标（Shape & Material）

| 令牌 ID | 原始名 / 原始值 | 值、单位、性质 | 来源 / 证据 | 再分发 |
|---|---|---|---|---|
| `ios.material.liquidGlass.regular` | Liquid Glass regular / 模糊并调整背景亮度，多数系统组件采用 | `regular`；`recommended-default` | [hig-materials][hig-color]：适合复杂背景/含较多文本组件 | 署名事实 |
| `ios.material.liquidGlass.clear` | Liquid Glass clear / 高度透明，用于视觉丰富媒体之上的组件 | `clear`；`conditional-use` | [hig-materials] | 署名事实 |
| `ios.material.liquidGlass.clear.dimmingOpacity` | dark dimming layer over bright content / `consider 35% opacity` | `35 %` 暗色层不透明度；`conditional-recommendation` | [hig-materials]：仅底层明亮且使用 clear 时考虑；已足够暗或标准媒体控件自带压暗时无需 | 署名事实 |
| `ios.material.standard.levels` | standard materials / `ultraThin, thin, regular (default), thick` | 枚举数组；`reference-list` | [hig-materials]：iOS/iPadOS 内容层标准材质 | 署名事实 |
| `ios.shape.concentricCorners` | ConcentricRectangle / 自动相对容器计算每角半径（可设 fixed/minimum） | 策略；`recommended-pattern`；`confirmed-rule` | [swiftui-concentric][hig-toolbars][hig-app-icons]；SwiftUI `ConcentricRectangle` iOS 26.0+，系统栏/sheet 自动同心 | 署名事实 |
| `ios.shape.appIcon.mask` | iOS/iPadOS app icon shape / 方形图层由系统遮罩为圆角矩形 | 策略；`reference-specification` | [hig-app-icons]：提供未遮罩方形层，不预遮罩 | 署名事实 |
| `ios.appIcon.layoutSize` | App icon layout size — iOS/iPadOS/macOS / `1024x1024 px` | `[1024,1024] px`；`reference-specification` | [hig-app-icons]：规格表，Layered、Square | 署名事实 |
| `ios.radius.control.fixedNumber` | general fixed control corner radius / `unconfirmed` | `null pt`；`unconfirmed` | [hig-toolbars][swiftui-concentric][hig-app-icons]：官方没有通用固定 Button/Card/Field/Sheet 半径 | 待确认 |
| `ios.material.standard.thicknessMetrics` | numeric blur/opacity/thickness matrix / `unconfirmed` | `null`；`unconfirmed` | [hig-materials]：只有相对厚薄/透明/可读性定性描述与图例，无公开数值矩阵 | 待确认 |

**规范 vs 示例**：`ConcentricRectangle` 文档示例 `topLeadingCorner: .concentric(minimum: 12.0)`、`topTrailingCorner: .fixed(24.0)`、`uniformTopCorners: .fixed(24.0)` 是代码演示参数，用来解释 API，不是“圆角 12/24 pt 官方令牌”。报告中不把它们写成规范默认；若跨端 Web 模板需要固定圆角，必须标为自有设计决策并用可用性/视觉回归验证。App 图标 1024×1024 px 是官方资产生产规格，不是页面卡片的圆角或尺寸令牌。[swiftui-concentric][hig-app-icons]

### 2.6 间距与留白（Spacing）

| 令牌 ID | 原始名 / 原始值 | 值、单位、性质 | 来源 / 证据 | 再分发 |
|---|---|---|---|---|
| `ios.spacing.controlPadding.withBezel` | padding around elements that include a bezel / `about 12 points` | 12 pt；`heuristic-guidance` | [hig-accessibility]：控件间距和尺寸同样重要，有 bezel 约 12 pt 通常较好 | 署名事实 |
| `ios.spacing.controlPadding.withoutBezel` | padding around elements without a bezel / `about 24 points` | 24 pt；`heuristic-guidance` | [hig-accessibility]：无 bezel 的可见边缘周围约 24 pt 通常较好 | 署名事实 |
| `ios.spacing.universalScale` | official universal spacing scale / `unconfirmed` | `null pt`；`unconfirmed` | [hig-layout][hig-accessibility][uikit-layout-margins]：无通用 4/8 pt 间距阶梯公开表 | 待确认 |

**结论**：12/24 pt 是官方对 **控件周围留白** 的 `about / in general` 启发式建议，不是通用间距体系。不能把这个当作所有卡片 padding、页面 gutter 或垂直节奏的规范值。Design Hub 若需要 `space.xs/sm/md/lg` 的数值，应由品牌/跨端基线自定义并明确标为自有；本调研不编造 Apple 官方 spacing scale。

### 2.7 动效（Motion）

| 令牌 ID | 原始名 / 原始值 | 值、单位、性质 | 来源 / 证据 | 再分发 |
|---|---|---|---|---|
| `ios.motion.feedback.principle` | feedback animations / brief, precise, lightweight, non-blocking | 定性规则；`normative-guidance`；`confirmed-rule` | [hig-motion][hig-feedback][hig-accessibility]：反馈简洁精确，不让用户等动画完成；关键信息不能只靠动效；高频交互避免多余动画 | 署名事实 |
| `ios.motion.reduceMotion.strategy` | Reduce Motion practices / 5 项降级策略 | 行为列表；`normative-guidance`；`confirmed-rule` | [hig-accessibility][hig-motion]：①收紧弹簧减少弹跳 ②动效直接跟随手势 ③避免 z 轴深度动画 ④x/y/z 位移改淡入淡出 ⑤避免模糊进出动画 | 署名事实 |
| `ios.motion.duration.standard` | standard UI motion duration / `unconfirmed` | `null s`；`unconfirmed` | [hig-motion][swiftui-animation][swiftui-animations]：HIG 无标准时长表；SwiftUI 提供可传 duration 的 API 与预定义动画，但未声明统一 duration 令牌 | 待确认 |
| `ios.motion.easing.standard` | standard UI motion easing / `unconfirmed` | `null` cubic-bezier/spring 参数；`unconfirmed` | [hig-motion][swiftui-animation]：无统一官方 cubic-bezier 或 spring 参数；ease/spring 类型是工具选择 | 待确认 |

**实现提示（来自官方 API 文档而非规范值）**：SwiftUI `Animation` 提供 `.linear`、`.easeIn`、`.easeOut`、`.easeInOut`、`.smooth`、`.snappy`、`.bouncy`、`.spring`、`.interactiveSpring`、`timingCurve(_:duration:)` 以及 phase/keyframe animator 等。它们是可选择的工具，不赋予某个数值“Apple 官方 token”的地位。建议原生优先系统控件/系统动画；交互型动效应可中断、速度随手势；Web/跨端自定 duration/easing 时标为自有适配基线，并配 `prefers-reduced-motion`。[swiftui-animation][swiftui-animations][hig-motion]

### 2.8 无障碍（Accessibility）

| 令牌 ID | 原始名 / 原始值 | 值、单位、性质 | 来源 / 证据 | 再分发 |
|---|---|---|---|---|
| `ios.a11y.text.enlargementOptionMin` | ideal text enlargement option — iOS/iPadOS / `at least 200 percent` | 200 %；`aspirational-target`；原文 Ideally。watchOS 140% 不纳入 | [hig-accessibility][hig-typography]：支持 Dynamic Type 或自定义放大，至少给到 200% 的选项 | 署名事实 |
| `ios.a11y.contrast.textUpTo17` | up to 17 pt text, all weights / `4.5:1` | 4.5:1；`recommended-minimum` | [hig-accessibility][hig-dark-mode]：Accessibility Inspector 采用 WCAG AA 指导值；Dark Mode 最低 4.5:1 | 署名事实 |
| `ios.a11y.contrast.text18` | 18 pt text, all weights / `3:1` | 3:1；`recommended-minimum` | [hig-accessibility]：对比度表 `18 pts / All → 3:1` | 署名事实 |
| `ios.a11y.contrast.bold` | all sizes, Bold / `3:1` | 3:1；`recommended-minimum` | [hig-accessibility]：对比度表 `All / Bold → 3:1` | 署名事实 |
| `ios.a11y.contrast.customAspirational` | custom foreground/background / `strive for 7:1, especially in small text` | 7:1；`aspirational-target` | [hig-dark-mode]：自定义色更高目标，不替代最低线 | 署名事实 |
| `ios.a11y.assistiveAccess.irreversibleConfirmations` | confirmation count for hard-to-recover actions under Assistive Access / `Always ask for confirmation twice` | 2 次确认；`normative-guidance` | [hig-accessibility]：仅 Assistive Access 下的删除等难恢复动作 | 署名事实 |

**其他关键无障碍规则**（完整 34 条见 JSON `interactions`）：

- **文字**：使用 Dynamic Type 与语义文本样式；支持 Bold Text；有意义图标随字号放大；避免截断；大字号可横排转纵排/减列；保持主内容位置与层级。自定义字体也必须实现缩放。[hig-typography][hig-accessibility]
- **颜色**：不能只靠颜色；结合形状/图标/文字。优先系统动态色及无障碍变体；自定义色提供 light/dark/increased contrast；测试 Increase Contrast、Reduce Transparency 与暗色组合。[hig-color][hig-accessibility][hig-dark-mode]
- **运动/精细操作**：默认目标 44×44 pt、表列下界 28×28 pt；周围留白约 12/24 pt（有/无 bezel）。常用交互用简单手势，核心功能提供非手势替代；支持 VoiceOver、Voice Control、Full Keyboard Access、Switch Control 等。[hig-accessibility]
- **认知**：避免自动消失的限时 UI，优先显式关闭；音视频不强制自动播放且提供控制；尊重 Dim Flashing Lights；Assistive Access 下每屏聚焦一个交互，对删除等难以恢复动作确认两次。[hig-accessibility]

---

## 3. 交互规范：导航、权限、状态与输入反馈

完整 34 条 `interactions` 每条含 `id/topic/rule/platform/sourceIds/evidenceType`，本节省略重复来源；以下按主题汇总核心规范。

### 3.1 按钮与触觉/输入反馈

- **按钮角色与状态**：自定义按钮必须有按压状态；Normal / Primary / Cancel / Destructive 角色；primary 用 app accent，destructive 用 system red；不要给破坏性动作 primary；用样式而非尺寸区分首选。每个视图 prominent 按钮建议保持 **1–2 个**。[hig-buttons][int.button.roles]
- **异步按钮**：不能立即完成时在按钮中显示 activity indicator，并可改为进行中文案（官方示例 “Checkout” → “Checking out…”）；不要只有静默加载。[hig-buttons][int.button.activity]
- **反馈原则**：反馈渠道可组合颜色、文本、声音、触觉；严重性要匹配打断程度。关键错误/失败要说明原因与恢复；只对重要事件确认成功，不要对每个操作弹确认或庆祝。[hig-feedback]
- **触觉**：优先系统触觉并遵循语义：Notification 的 Success / Warning / Error，Impact 的 Light / Medium / Heavy / Rigid / Soft，Selection 用于值变化。触觉补充视觉/听觉，非游戏 App 多数用短触觉强调离散事件，不滥用、可关闭、不干扰硬件功能。[hig-haptics]
- **加载/进度**：先显示可用内容/占位；加载超过 `moment or two` 用系统进度指示器；已知时长用 determinate，否则 indeterminate，可估时切 determinate；不来回切换 circular/bar；保持位置一致；可行时允许取消/暂停，丢失进度前说明。[hig-loading][hig-progress-indicators]
- **输入字段**：placeholder 是 hint，必须有独立持久 label；密码用 secure field；多字段纵向堆叠、统一宽度/间距；iOS 显示 trailing Clear 按钮与匹配键盘类型。邮箱可在切换字段时验证，用户名/密码需在离开字段前验证；用 locale-aware formatter 处理数字。[hig-text-fields][int.textFields.entry][int.textFields.validation]
- **搜索**：placeholder 说明可搜范围；可能时输入即搜并细化；给建议/最近搜索；相关结果优先，可分组与用 scope bar/tokens 过滤。入口可在 tab、顶部/底部 toolbar 或内联内容；底部优先当空间允许且搜索重要，顶部用于不遮底部主要功能。[hig-search-fields]

### 3.2 导航模式

- **Tab bars（顶级并列导航）**：用于顶级分区之间的导航并保留各分区状态，不用于当前视图的动作；除非被模态视图临时覆盖，保持可见；不要因内容不可用而隐藏/禁用 tab，应解释空状态；提供标签、使用合理数量并避免 overflow；徽标只标关键信息。iPadOS 自定义 tab 时默认列表建议 ≤5 个，保留为局部建议而非 iPhone 全局硬上限。[hig-tab-bars]
- **Toolbars / navigation bar（层级与上下文动作）**：iOS 的导航工具栏位于顶部；标准 Back 沿层级回退，Close 关闭模态，优先标准符号不要文字 “Back/Close”；关键动作可用 `.prominent`，一个视图只设一个主操作放 trailing。标题简洁有用，目标少于 15 字符，不把 App 名当标题；分组尽量不超过 3 组。[hig-toolbars]
- **Sheets（紧密相关的单一任务）**：复杂/长流程改用全屏模态；同一时刻只显示一个 sheet；提供 Done 必须搭配 Cancel 或 Back，绝不同时显示三者；单视图 Cancel 在 leading、Done 在 trailing；多步流程按步骤处理。系统 detent：**large** 完全展开、**medium** 约为完全展开高度一半；可调整 sheet 应有 grabber、支持下滑关闭，未保存修改要先确认。[hig-sheets][hig-modality]
- **Modal / alert / action sheet**：只在明显收益时用模态，任务短、简单、单一清晰路径，有明确关闭；可能丢失内容要确认；不要叠模态，alert 可覆盖但不可同时多个 alert。Alert 只用于关键且理想可操作的信息、少用、不要启动即弹/常见可撤销动作弹；标题+可选说明+**最多 3 个按钮**；默认在 trailing/top，Cancel 在 leading/bottom；标题尽量不超过 **2 行**、尽量避免滚动；iOS 对刻意动作的多个选择用 action sheet 而非 alert。[hig-modality][hig-alerts][hig-feedback]

### 3.3 权限提示与隐私

- **最小化与时机**：只请求真正需要的具体数据/资源；理想是在用户使用需要该权限的功能时请求；除非权限对 App 运行必需，不要一启动就请求。若权限非必需，先让用户在无权限路径获得价值并提供解释。[hig-privacy][hig-onboarding]
- **系统标准 alert + purpose string**：系统展示标准权限 alert，你提供用途描述（purpose/usage description string），展示在 App 名后、按钮前。写简短、完整、直接、具体、易懂的句子；sentence case、主动语态、句末句号。HIG 正例：“The app records during the night to detect snoring sounds.”；反例：“Microphone access is needed for a better experience.”（被动、模糊）、“Turn on microphone access.”（命令式、无理由）。[hig-privacy]
- **自定义预授权页的硬边界**：如果确需在系统 alert 前增加说明，只放 **一个** 按钮（如 Continue/Next）并明确它打开系统 alert；不要用 “Allow” 作为自定义按钮标题，不要额外提供 Cancel/Close/其他动作，除非为取得合法同意所必需。追踪授权不得用奖励诱导、仿冒请求、展示系统 alert 图片或在背景标注引导；这些属可能被拒审的操纵模式。拒绝后尊重选择，提供可用降级或设置入口。[hig-privacy]
- **身份验证**：优先 passkeys、Sign in with Apple、密码自动填充；仍需密码时加双因素，已登录状态用 Face ID/Touch ID 等保护；敏感信息存 Keychain，绝不存明文密码；不要自创认证方案。[hig-privacy]
- **Onboarding 与权限关系**：onboarding 快速、可选、交互式、上下文 tips；如果权限是 App 运行必需，才适合整合到 onboarding 并说明收益，否则推迟到具体功能；推迟非必要设置；评分/购买提示留到用户体验价值之后。[hig-onboarding]

### 3.4 界面图标与命名

自定义界面图标要高度简化、统一视觉重量/描边/透视，使用矢量 PDF/SVG，提供可访问替代文字；Apple 平台可用系统 SF Symbols 承载常见概念，但不复制 Apple 硬件或受保护产品，不将符号或相似图形用于 App 图标/Logo/商标用途。JSON `int.icons.interface` 与 `licenseNotes` 记录边界。[hig-icons][hig-sf-symbols]

---

## 4. 实现与设计引擎对比

| 引擎/框架 | 类型、许可 | 可核实优势 | 局限与风险 | 适用场景（分析建议） |
|---|---|---|---|---|
| **SwiftUI** | Apple 原生声明式 UI；专有 SDK 框架，非开源，使用受 Xcode/Apple SDK 条款约束。[swiftui-framework] | 声明式状态驱动；视图、控件、布局、动画、无障碍环境完整；标准控件自动响应外观、Dynamic Type、材质等；`DynamicTypeSize`、`ConcentricRectangle`、phase/keyframe animator 等和 HIG 对应；可与 UIKit 互操作。[swiftui-framework][swiftui-concentric][swiftui-dynamic-type-size] | 仅 Apple 平台；API 有 iOS 版本门槛（如 ConcentricRectangle iOS 26+）；自定义控件仍需手写按压、对比度、Reduce Motion；新系统外观需回归。 | **新建原生 iOS 首选**；需要跨 Apple 平台共享；复杂系统可嵌 UIKit。 |
| **UIKit** | Apple 原生命令式 UI；专有 SDK，非开源。[uikit-framework] | 成熟事件驱动视图/控制器、Auto Layout、trait/外观定制；safe area/layout margins API 直接对应 HIG；与 SwiftUI 双向集成；适合大规模现有工程与细粒度控件控制。[uikit-framework][uikit-safe-area][uikit-layout-margins] | 模板代码多、状态同步需手动；主要 iOS/iPadOS/tvOS；UIKit 类通常主线程限制；无障碍与动态字体仍需逐屏测试。[uikit-framework] | 存量 UIKit 工程、复杂自定义视图/控制器、需 Objective-C/UIKit 生态或精细控制、渐进迁移 SwiftUI。 |
| **Flutter Cupertino** | 跨平台 Flutter 的 iOS 风格 widget 库；BSD-3-Clause。[flutter-cupertino-api][flutter-license] | 完整一套 iOS 风格组件（CupertinoApp/TabBar/NavigationBar/SheetRoute/TextField 等）；跨平台一套 Dart；组件自绘一致性强，适合共享 UI/设计系统。 | 官方 API 明说库为 iOS 设计，若 App 也跑其他系统鼓励用其他 widgets（如 Material）；不是 UIKit 原生控件封装，系统新材质/动效需验证 Flutter 版本是否同步；默认主题/旧颜色值不等于 HIG 最新值。 | 跨平台产品希望统一自绘 UI；团队愿维护适配层并做 iOS 真机回归；不把 Cupertino 当 Apple 官方 SDK。 |
| **React Native** | React/JS 跨端框架，原生渲染；MIT 核心。[react-native-getting-started][react-native-license] | React 生态；Core 提供 iOS 专用适配点：`DynamicColorIOS` 可为 light/dark 与 highContrastLight/highContrastDark 指定动态色；`PlatformColor` 取原生动态色；`Text` 支持 `dynamicTypeRamp`（默认 body）、`allowFontScaling` 默认 true、`maxFontSizeMultiplier` 等。[react-native-dynamic-color-ios][react-native-platform-color][react-native-text] | 核心组件/样式是跨端原语而非完整 HIG 设计系统；材质、导航、交互态、字体 ramp 等需自行适配或依第三方库；社区 UI Kit 质量/许可独立；文档版本 0.89，新外观支持需实机确认。 | 已有 React/TS 团队、需要共享业务与 Web/Android；愿意建设原生适配层/设计系统；不把社区 Kit 默认值当 Apple 规范。 |

**选型建议（非 Apple 官方）**：

1. **iOS 原生体验优先**：SwiftUI 做新界面、UIKit 做必要桥接；让系统组件承担 Liquid Glass、动态色、Dynamic Type、触觉、Safe Area 等容易随 OS 漂移的部分。
2. **跨端共享但保留 iOS 适配器**：Flutter/RN 共享业务与 token 契约，在 iOS 分支把语义槽位映射到系统动态色/文本样式；验收以真机、VoiceOver、大字号、深色、Increase Contrast、Reduce Motion 为准。
3. **不要把任一引擎的默认值写成本报告规范**：SwiftUI `.easeInOut` 是工具；Flutter Cupertino 的旧 systemBlue 值不是最新 HIG；RN StyleSheet 默认也不等于 HIG。许可证允许使用引擎不等于其设计默认值通过 HIG 审核或品牌验收。

---

## 5. Apple 官方 Design Resources 与许可边界

| 资源 | 本次访问到的官方事实 | 可再分发/打包判定 |
|---|---|---|
| **Apple Design Resources** | 官方页当日列出 iOS & iPadOS 27 UI Kit（Figma、Sketch）、App Icon Template、字体、SF Symbols、Icon Composer 等官方入口。[apple-design-resources] | **不可打包**；只记录官方链接与许可提示。 |
| **官方 UI Kit / App Icon Template** | 包含界面、图形、图片等 Template Content；许可要求只能为 Apple OS 软件 mock-up 使用，不能用于非 Apple OS 的 mock-up，不能 embed 进程序/产品，不能抽取、复制、修改、分发、重新打包为素材，也不能在可被多台计算机同时使用的网络提供。[apple-design-resources-license] | **不可打包**；不可把 Figma/Sketch 源文件、抽取的组件、图标、截图或网格模板纳入 Design Hub。 |
| **Dynamic Type size tables** | HIG Typography 指向 Apple Design Resources 可下载各平台表；本次用到的 132 行数值直接来自公开 HIG 规格表，未下载官方表文件。[hig-typography] | 原始官方文件 **不可打包**；自编的数值抽取可带归属作为研究数据。 |
| **SF Symbols** | 官方页 SF Symbols 27；HIG 说明数千符号、九字重/三尺度、支持动画；符号 copyrighted，禁止把符号或易混淆图形用于 App 图标、Logo、商标；部分 Apple 产品符号不可自定义。[hig-sf-symbols][apple-sf-symbols] | **不可打包**符号导出物/应用/图像；仅可存符号名文字作 API 参考，在 Apple App 中运行时由系统提供。 |
| **SF Pro / SF Compact / New York 等字体** | Apple Fonts 提供下载；HIG 明确不要将系统字体嵌入 App；Design Resources 许可 §1B 说明 San Francisco 字体另有单独协议。[hig-typography][apple-fonts][apple-design-resources-license] | **不可打包**字体二进制、子集、转换文件；原生用系统字体 API。下载同意字体许可不代表可再分发。 |
| **Icon Composer** | Xcode 附带的官方 App 图标设计工具；支持 Liquid Glass 图标属性、外观变体等。[hig-app-icons] | 官方工具本身 **不再分发**；可按条款制作自有 App 图标，但不复制其他 App/Apple 图标。 |

### 5.1 可合法随包的开源备选（非 Apple 官方）

- **Lucide Icons**：ISC；LICENSE 另列部分源自 Feather 的图标适用 MIT。保留版权与许可原文后可作跨端原创模板的线性图标；不是 SF Symbols，不暗示 Apple 关联。[lucide-license]
- **Inter**：SIL OFL 1.1；可随软件捆绑/嵌入，需保留版权声明与 OFL 文本；不得单独出售字体，修改版遵循保留字体名称等条款。可作为需要打包字体时的跨端备选；不是 Apple 字体，无法保证与 SF Pro 字宽/光学表现相同。原生 iOS 运行时仍优先系统字体。[inter-license][apple-fonts]
- **许可声明**：上述为基于官方/开源许可文本的工程摘要，不构成法律意见；发布前法务确认最新版本。特别是 Sign in with Apple、Apple Pay 等官方按钮/标记另有品牌与接口条款，本报告没有打包它们的图像/标志。

---

## 6. 可原创的移动模板模式与平台令牌引用

以下均为 **Design Hub 原创蓝图**：只定义结构、行为、状态与引用平台令牌；不复制 Apple 截图、UI Kit 组件、SF Symbols、SF 字体、Apple 图标或官方文案。每个模板的完整 `patterns`、`requiredTokens`、`notes`、`sourceIds` 均在 JSON `templates[]`。令牌引用规则：**原生使用令牌所指的系统 API/控件/语义角色；开源 hex 只是参考层。**

### 6.1 模板总览

| 模板 ID / 名称 | 主要原创模式 | 关键平台令牌（完整列表见 JSON） |
|---|---|---|
| `onboarding` 首次使用引导 | 一屏一个价值点、可跳过、交互式教学、上下文提示；只对运行必需权限在 onboarding 解释；有静态/大字号/VoiceOver 状态。 | 字体 `largeTitle/title2/body/callout`；颜色 `systemBackground,label,secondaryLabel,accent`；`ios.touch.button.hitRegion`、`ios.layout.safeArea.runtime`、`ios.layout.sizeClasses`、`ios.shape.concentricCorners`、`ios.motion.reduceMotion.strategy`、`ios.a11y.contrast.textUpTo17`、`ios.a11y.text.enlargementOptionMin`。 |
| `sign-in` 登录与账户恢复 | Passkey-first/邮箱密码、安全字段、清晰标签、显示/隐藏密码、内联校验、按钮加载态、恢复入口；Sign in with Apple 只在官方条款下另行添加。 | 字体 `title1/headline/body/footnote`；颜色 `systemBackground,secondarySystemBackground,label,secondaryLabel,separator,link,accent`；触控 44、安全区、sizeClasses、同心圆角、对比度 4.5、文字放大。 |
| `home-tabs` 首页与 Tabs | 少量顶级并列 tab、标签、系统 Liquid Glass 底栏、保留各 tab 状态、搜索可选、卡片/分组内容、空/错/离线/刷新状态；不手绘假玻璃。 | `ios.material.liquidGlass.regular`、`ios.material.standard.levels`；字体 `headline/body/callout/footnote`；颜色 `systemBackground,secondarySystemBackground,label,secondaryLabel,accent,separator`；44 触控、安全区、sizeClasses、Reduce Motion、反馈原则、对比度。 |
| `list-detail` 列表—详情 | 紧凑宽度栈导航、常规宽度分栏；整行点击、显式删除替代滑动；toolbar 常用动作、内联/ toolbar 搜索；Dynamic Type 行高增长、空/错/离线段。 | 字体 `headline/body/subheadline/footnote`；颜色 `systemGroupedBackground,secondarySystemGroupedBackground,label,secondaryLabel,separator,accent`；44 触控、安全区、sizeClasses、Reduce Motion、对比度。 |
| `settings` 设置与偏好 | 分组表单、系统 Toggle/Picker/Stepper、脚注解释影响；不提供 App 专属深色切换；账户安全、退出/删除独立破坏区；Assistive Access 双重确认。 | 字体 `headline/body/subheadline/footnote`；颜色 grouped backgrounds、`label,secondaryLabel,separator,accent,link,destructive`；44、安全区、sizeClasses、对比度、`ios.a11y.assistiveAccess.irreversibleConfirmations`。 |
| `bottom-sheet` 作用域底部 Sheet | 系统 `.sheet`/`UISheetPresentationController`；medium/large detent、grabber、下滑关闭；Cancel/Back/Done 按单步/多步规则；未保存确认、单个 sheet；渐进披露。 | `ios.shape.concentricCorners`、`ios.material.standard.levels`；字体 `headline/body/footnote`；颜色 `systemBackground,secondarySystemBackground,label,secondaryLabel,separator,accent`；44、安全区、Reduce Motion、对比度。 |
| `checkout` 结算确认 | 购物车/步进/明细/配送支付/提交；底部强调 CTA 避开安全区、仅一个主操作；按钮内进行中文案+spinner；失败保留并重试；成功结果清晰不滥用庆祝；删除优先可撤销。 | 字体 `title2/headline/body/callout/footnote`；颜色 `systemBackground,secondarySystemBackground,label,secondaryLabel,separator,accent,destructive`；44、安全区、sizeClasses、同心圆角、`ios.motion.feedback.principle`、Reduce Motion、对比度。 |
| `permission-priming` 即时权限说明 | 只在实际需要时；单一 Continue/Next 开系统 alert；不仿冒系统/不诱导/无 Cancel/Close；拒绝后有可用降级和设置指引；原创说明插画。 | 字体 `title2/headline/body/callout/footnote`；颜色 `systemBackground,secondarySystemBackground,label,secondaryLabel,accent`；44、安全区、sizeClasses、Reduce Motion、对比度 4.5、200% 文字放大。 |
| `feedback-states` 加载/空/错/成功 | 全状态矩阵含 pressed/disabled/loading；skeleton/indeterminate/determinate；错误就地可恢复；空态给下一步；不只靠红绿，有文字/形状；关键才 alert；触觉补充；按钮内活动指示器+标签。 | 字体 `headline/body/callout/footnote`；颜色 `label,secondaryLabel,accent,destructive,systemRed,systemGreen,systemBackground,secondarySystemBackground,separator`（红绿为官方调色板参考，不是唯一 error/success 语义）；44、安全区、sizeClasses、反馈原则、Reduce Motion、对比度。 |
| `search-browse` 搜索与浏览 | Tab/toolbar/inline 入口按场景选择；最近搜索/建议、即时结果、scope/token 过滤；空结果解释；清除按钮 trailing；键盘与焦点；VoiceOver 结果数量适度播报。 | 字体 `headline/body/subheadline/footnote`；颜色 `label,secondaryLabel,placeholderText,accent,systemBackground,secondarySystemBackground,separator`；44、安全区、sizeClasses、Reduce Motion、对比度。 |

### 6.2 每个模板的完整 `requiredTokens`

> 下面为 JSON 中的精确 ID 去重顺序；原生实现通过适配层解析，不直接内联 hex。所有引用令牌均为 confirmed / confirmed-rule 或 confirmed-role（含开源 hex 的只作参考）；没有模板依赖 `unconfirmed` 的 null 令牌。

- **onboarding**：`ios.type.largeTitle.default`, `ios.type.title2.default`, `ios.type.body.default`, `ios.type.callout.default`, `ios.color.systemBackground`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.accent`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.shape.concentricCorners`, `ios.motion.reduceMotion.strategy`, `ios.a11y.contrast.textUpTo17`, `ios.a11y.text.enlargementOptionMin`。
- **sign-in**：`ios.type.title1.default`, `ios.type.headline.default`, `ios.type.body.default`, `ios.type.footnote.default`, `ios.color.systemBackground`, `ios.color.secondarySystemBackground`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.separator`, `ios.color.link`, `ios.color.accent`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.shape.concentricCorners`, `ios.a11y.contrast.textUpTo17`, `ios.a11y.text.enlargementOptionMin`。
- **home-tabs**：`ios.material.liquidGlass.regular`, `ios.material.standard.levels`, `ios.type.headline.default`, `ios.type.body.default`, `ios.type.callout.default`, `ios.type.footnote.default`, `ios.color.systemBackground`, `ios.color.secondarySystemBackground`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.accent`, `ios.color.separator`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.motion.reduceMotion.strategy`, `ios.motion.feedback.principle`, `ios.a11y.contrast.textUpTo17`。
- **list-detail**：`ios.type.headline.default`, `ios.type.body.default`, `ios.type.subheadline.default`, `ios.type.footnote.default`, `ios.color.systemGroupedBackground`, `ios.color.secondarySystemGroupedBackground`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.separator`, `ios.color.accent`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.motion.reduceMotion.strategy`, `ios.a11y.contrast.textUpTo17`。
- **settings**：`ios.type.headline.default`, `ios.type.body.default`, `ios.type.subheadline.default`, `ios.type.footnote.default`, `ios.color.systemGroupedBackground`, `ios.color.secondarySystemGroupedBackground`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.separator`, `ios.color.accent`, `ios.color.link`, `ios.color.destructive`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.a11y.contrast.textUpTo17`, `ios.a11y.assistiveAccess.irreversibleConfirmations`。
- **bottom-sheet**：`ios.shape.concentricCorners`, `ios.material.standard.levels`, `ios.type.headline.default`, `ios.type.body.default`, `ios.type.footnote.default`, `ios.color.systemBackground`, `ios.color.secondarySystemBackground`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.separator`, `ios.color.accent`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.motion.reduceMotion.strategy`, `ios.a11y.contrast.textUpTo17`。
- **checkout**：`ios.type.title2.default`, `ios.type.headline.default`, `ios.type.body.default`, `ios.type.callout.default`, `ios.type.footnote.default`, `ios.color.systemBackground`, `ios.color.secondarySystemBackground`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.separator`, `ios.color.accent`, `ios.color.destructive`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.shape.concentricCorners`, `ios.motion.feedback.principle`, `ios.motion.reduceMotion.strategy`, `ios.a11y.contrast.textUpTo17`。
- **permission-priming**：`ios.type.title2.default`, `ios.type.headline.default`, `ios.type.body.default`, `ios.type.callout.default`, `ios.type.footnote.default`, `ios.color.systemBackground`, `ios.color.secondarySystemBackground`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.accent`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.motion.reduceMotion.strategy`, `ios.a11y.contrast.textUpTo17`, `ios.a11y.text.enlargementOptionMin`。
- **feedback-states**：`ios.type.headline.default`, `ios.type.body.default`, `ios.type.callout.default`, `ios.type.footnote.default`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.accent`, `ios.color.destructive`, `ios.color.red`, `ios.color.green`, `ios.color.systemBackground`, `ios.color.secondarySystemBackground`, `ios.color.separator`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.motion.feedback.principle`, `ios.motion.reduceMotion.strategy`, `ios.a11y.contrast.textUpTo17`。
- **search-browse**：`ios.type.headline.default`, `ios.type.body.default`, `ios.type.subheadline.default`, `ios.type.footnote.default`, `ios.color.label`, `ios.color.secondaryLabel`, `ios.color.placeholderText`, `ios.color.accent`, `ios.color.systemBackground`, `ios.color.secondarySystemBackground`, `ios.color.separator`, `ios.touch.button.hitRegion`, `ios.layout.safeArea.runtime`, `ios.layout.sizeClasses`, `ios.motion.reduceMotion.strategy`, `ios.a11y.contrast.textUpTo17`。

### 6.3 模板的原创与验收提示

- **不打包 Apple 图像/字体**：模板只用原创插画、自绘或开源图标（如 Lucide）、系统控件原生外观或明确许可字体（如 Inter）；不得把 Apple UI Kit 当作“原创素材”。[apple-design-resources-license][lucide-license][inter-license]
- **不声称官方像素复刻**：Web 预览中的圆角、玻璃感、阴影、间距、动效是 Design Hub 自有适配；只有原生 SwiftUI/UIKit 才享有系统材质与动态字体行为。验收须在目标 iOS 版本真机/模拟器、深色/浅色、Increase Contrast、Reduce Motion、大字号与 VoiceOver 下逐项回归。
- **状态全覆盖**：模板应包含 default / pressed / disabled / focused（键盘/指针场景）/ loading / error / empty / offline / success；图标按钮有可访问名称，表单控件有持久标签，触控目标 ≥44×44 pt，错误不只靠颜色。
- **权限模板不提供“全权限通用页”**：权限类型与真实用途由功能决定；purpose string 与预授权流程需按具体用途编写、本地化并法务/隐私评审。`permission-priming` 与反馈模板中的可执行示例内容应使用品牌原创文案。

---

## 7. 面向 Design Hub 的跨端令牌整合建议

### 7.1 12 个语义槽位 → iOS 适配映射

JSON `integration.recommendedMappings` 给出同样映射；下表是整合摘要。原生侧 `reference-only` 表示只作为适配输入，不是授权资产或应写死的常量。

| Design Hub 槽位 | iOS 依据令牌 | 状态 | 适配边界 |
|---|---|---|---|
| `bg` | `ios.color.systemBackground` | 角色已确认，hex 开源参考 | 原生用动态背景；dark elevated 自动。 |
| `surface` | `ios.color.secondarySystemBackground` | 角色已确认，hex 开源参考 | 分组列表可切 grouped 系列，不要用文本色当填充。 |
| `fg` | `ios.color.label` | 角色已确认，hex 开源参考 | 主内容文本。 |
| `fg.muted` | `ios.color.secondaryLabel` | 角色已确认，hex 开源参考（α0.6） | 透明合成色，不保证任意背景上 ≥4.5:1，需实测；不能直接不透明填 #3C3C43。 |
| `border` | `ios.color.separator` / `ios.color.opaqueSeparator` | 角色已确认；separator 深色 α 冲突 | 透底 vs 不透底；开源 α 只作参考。 |
| `brand` | `ios.color.accent` | 官方角色；无固定 hex | 由品牌 tint/系统解析，不强制 systemBlue；测试玻璃、深浅与对比。 |
| `radius.md` | `ios.shape.concentricCorners` | 官方模式；无固定数值 | 原生用系统容器/ConcentricRectangle；Web 自有圆角不得称 Apple 规范。 |
| `space.md` | 启发参考 `ios.spacing.controlPadding.withBezel/withoutBezel` | 无官方通用 spacing scale（unconfirmed） | 12/24 pt 仅控件周围留白建议；Design Hub 自建 spacing scale 并标注自有来源。 |
| `font.sans` | `ios.type.font.system` | 仅名称参考（SF Pro） | 原生系统 API；不打包字体；跨端可用 Inter/系统回退，标自有选择。 |
| `text.md` | `ios.type.body.default` | 官方默认值 17 pt / leading 22 pt / Regular | 原生用语义文本样式支持 Dynamic Type；不写死 17 pt。 |
| `shadow.overlay` | `ios.material.liquidGlass.regular` / `ios.material.standard.levels` | 官方材质模式；无固定静态阴影参数 | 原生用系统材质/容器；Web 阴影为自有基线。 |
| `motion.fast` | `ios.motion.feedback.principle` + 两个 unconfirmed | 原则已确认；duration/easing 无官方统一值 | 原生用系统动画/可中断交互；Web 毫秒/曲线为自有基线，并提供 Reduce Motion。 |

### 7.2 具体整合规则

1. **不要在原生业务代码消费原始 hex。** `value` 是研究/适配数据；SwiftUI/UIKit 用 `Color.label`、`UIColor.label`、`.font(.body)`、`Color.blue` 等动态语义。尤其是系统蓝/红/绿会在版本、外观、增强对比下变化，Apple 明说不要硬编码。[hig-color]
2. **Web/HTML 原创模板若必须用静态 hex**：只从 `confirmed-role-open-source-hex` 或官方 RGB→hex 取值；字段旁保留 `{origin, sourceIds, referenceOnly:true, snapshotDate}`。对 `secondaryLabel`/`tertiaryLabel`/`separator` 保存 RGBA/alpha，不可只保存 RGB。对 `accent` 不提供假官方固定值，应由品牌设计系统定义。
3. **不要强制 `systemBlue` 当品牌主色。** `ios.color.blue` 是官方调色板参考；`ios.color.accent` 是系统解析角色。品牌 accent 可设，但玻璃背景与浅深/增强对比下需真实验证。 
4. **Dynamic Type 以名称映射，不以尺寸复制。** 适配器把 `ios.type.body.default` 映射为 `Font.body`/`UIFontTextStyle.body` 等；`dynamicType.scales` 用于设计标注、跨端回退比例或 QA 基线，不是运行时固定字号表。若跨端实现用增长曲线，请逐级验证 AX1–AX5，尤其 53 pt Body 下的重排、多行按钮、tab 标签与底部 CTA。
5. **保留证据边界**：每个 iOS token 有 `sourceIds` 与 `sourceUrls`，JSON 顶层 `sources` 可按 id 解析；`evidenceType/guidanceLevel/status/redistributable` 必须一起消费。不要把 `reference-only` 的 hex 自动提升为品牌官方色；不要把 `unconfirmed` 生成 fallback 数值。`unconfirmed[]` 登记全部未确认项，可用于 UI 的“待核实”徽标与更新待办。
6. **版本更新流程**：定期重抓 HIG 表格/文档，重点监控 Color 变更（历史上系统色更新过）、Liquid Glass、Dynamic Type 表、Design Resources 许可版本；开源参考实现更新慢于 Apple，需重新交叉校验。`generatedAt` 与 `sources[].accessedAt` 当前均为 2026-12-15 快照。
7. **建议基线声明（如有）**：Design Hub 若决定给 Web 模板固定使用 `radius.md=12/16/24pt`、`space` 4/8pt 阶、`motion.fast=某毫秒/某曲线`，这些数值不属于本报告发现的 Apple 官方常量，而属于 Design Hub 产品设计决策；应在 own token 记录 `evidence:"design-hub-owned-baseline"`，不得引用本报告的 Apple 来源为这些具体数值背书。本报告不把未核实值伪装成官方值。

### 7.3 JSON 结构速查

- 顶层：`platform="ios"`、`generatedAt`、`sources[]`、`engines[]`、`officialResources[]`、`openSourceFallbackAssets[]`、`tokens{}`、`dynamicType{}`、`interactions[]`、`templates[]`、`integration{}`、`licenseNotes{}`、`unconfirmed[]`。
- `tokens` 分类：`touch(3)`、`layout(5)`、`typography(14)`、`color(34)`、`shapeAndMaterial(9)`、`spacing(3)`、`motion(4)`、`accessibility(6)`，合计 **78**（71 confirmed/confirmed-rule、7 个 null unconfirmed 占位令牌）。颜色 34 = 18 调色板/灰阶 + 16 动态语义角色。
- `dynamicType.scales`：12 类 × 11 样式；每样式含 `originalStyleName/weight/size/leading/emphasizedWeight`。
- `templates[].requiredTokens` 可解析到 tokens 唯一 id；已用 Node 校验引用完整性。
- `unconfirmed[]`：17 条主题登记（既有 null 令牌对应项，也有无法/不宜数值化的边界项）。
- `redistributable`：见 §1.2；`status` 状态是数据可信度标签，不应被下游简化为“全 confirmed”。

---

## 8. 未确认项、风险与后续验证

### 8.1 `unconfirmed[]` 清单（17 条）

| unconfirmed 主题 | 单位 | 原因摘要 | 处理建议 |
|---|---|---|---|
| 通用固定安全区数值 `ios.layout.safeArea.fixedNumber` | pt | HIG/UIKit 仅给运行时按视图/环境变化值；tvOS 60/80 不可移植。 | 运行时 API；禁止统一写死。 |
| 通用固定默认布局边距 `ios.layout.margin.fixedNumber` | pt | UIKit 默认边距按配置/安全区等解析；示例 20 pt 非默认。 | 读取 `systemMinimumLayoutMargins`/系统布局。 |
| 通用固定控件圆角 `ios.radius.control.fixedNumber` | pt | 官方推荐同心/容器相对；12/24 是代码示例而非默认令牌。 | 原生用系统/ConcentricRectangle；Web 自行定义并标注。 |
| 标准材质数值矩阵 `ios.material.standard.thicknessMetrics` | blur/opacity/matrix | HIG 只有相对厚薄描述与视觉示例，无公开表。 | 用系统 Material API；不伪造 blur/alpha。 |
| 通用间距刻度 `ios.spacing.universalScale` | pt | HIG 未给 4/8 pt 阶；只有控件周围约 12/24 pt 建议。 | 品牌自建 spacing；区分启发式留白与通用 scale。 |
| 通用动效时长 `ios.motion.duration.standard` | s | HIG Motion 无时长表；SwiftUI 工具不等同 HIG 数值。 | 原生系统动画；Web 自有基线并可降级。 |
| 通用缓动/弹簧参数 `ios.motion.easing.standard` | cubic-bezier/spring | 同上；无统一官方曲线参数。 | 原生系统/spring；Web 自有基线。 |
| 静态浮层阴影参数 `ios.shadow.overlay.numeric` | pt offset/blur/opacity | HIG 以材质/层次表达，没有公开静态阴影常量。 | 用系统材质；Web 阴影标自有。 |
| Apple **官方**动态语义角色数值 `ios.color.officialSemanticRoleNumerics` | RGB/alpha | HIG 只官方发布 12 色 + 6 灰阶 RGB；label/bg/separator 等只给角色/API。本文开源 hex 非官方。 | 原生 API；开源 hex 仅参考。 |
| `separator` 深色 alpha `ios.color.separator.darkAlpha` | alpha | bevy 0.65 vs Flutter 153/255=0.60；Flutter elevated dark 又不同。 | 不固定 α；原生动态；跨端需真机取色验证。 |
| `link` 当前精确 hex `ios.color.link.currentNumeric` | hex | 只有 Flutter 旧式 `#007AFF/#0984FF`，与 HIG 2025 新蓝不一致。 | 标开源历史参考/当前 unconfirmed；原生 `UIColor.link`。 |
| `accent` 固定 hex `ios.color.accent.fixedHex` | hex | 系统/品牌解析角色，无单一固定值。 | 品牌自定义 accent 并经外观/对比度验证。 |
| `tertiarySystemGroupedBackground` 第二开源来源 | 不适用 | bevy 0.2.0 未列；仅 Flutter 固定提交。 | 标单一开源参考，待第二来源/真机。 |
| `quaternaryLabel` 第二开源来源 | 不适用 | 仅 Flutter 固定提交有 ARGB；bevy 未列。 | 保留 α/RGBA；单一参考。 |
| `placeholderText` 第二开源来源 | 不适用 | 仅 Flutter 固定提交有 ARGB；bevy 未列。 | 保留 α/RGBA；单一参考。 |
| 权限 purpose string 固定字符上限 | characters | HIG 无统一最大字符数，只要求简短完整具体。 | 不设伪官方长度限制；按权限类型/本地化测试。 |
| 所有 iPhone tab bar 固定最大数量 | tabs | HIG 要求避免 overflow；仅 iPadOS 自定义 tab 默认建议 ≤5。 | 不把 5 当全局硬上限；按设备/布局测试。 |

### 8.2 主要风险与控制

1. **官方更新漂移风险**：HIG 与 iOS 27 资源是活动目标。当前页面含 2026 更新，HIG 颜色历史更新过，系统值可能随版本/环境浮动。→ 固定快照日期、记录 source URLs、把数值作为 reference-only、原生走动态 API、定期重采。
2. **把开源参考误当官方规范**：`label/secondaryLabel/systemBackground` 等 hex 来自 MIT/BSD 实现，不是 Apple 发布；`bevy_wings_ui_theme` 为第三方且本次未真机复测；Flutter 旧调色板与 HIG 2025 值不同。→ 生产报告必须保留 `evidenceType` 与 `open-source-reference-not-apple-official` 标签；关键落色在目标真机/模拟器截图取色或使用原生 API 实测后再批准。
3. **透明度/材质合成误用**：secondaryLabel/separator 的 RGB hex 不能脱离 alpha、背景、vibrancy、Increase Contrast 使用；同一 hex 在不同材质上对比度不同。→ 存 RGBA 与动态 API；用原生渲染/对比度工具验证关键组合，不靠令牌名义判断通过。
4. **44 vs 28 pt 的误读**：28×28 是 HIG Accessibility 表的 Minimum，不是 Products 默认。→ 模板统一 44 默认；28 仅记录文献，若极端使用需单独例外评审。HIG 相关措辞是通用规则/建议，不是法律条文。
5. **把启发或示例当规范**：12/24 pt 控件留白是 about；35% dimming 是 clear+bright 的条件考虑；12/24 pt concentric 示例与 200ms/300ms 等动效数值都不是 Apple 默认令牌。→ 报告中一切 non-official 建议进入自有基线，禁止引用 Apple 来源给它们背书。
6. **许可/打包风险**：Apple Design Resources 许可明确限制用途并禁止再分发；SF Symbols/字体有单独条款；本文不能替代法务意见。→ 仓库只保留原创模板、来源归属和链接；任何 Apple 源文件、截图或字体不提交/不打包；跨端图标/字体使用经核验的 Lucide/Inter 或自绘/自制并保留许可。
7. **跨端伪一致性风险**：Flutter Cupertino/React Native 的默认主题、旧颜色、材质或组件并不自动跟随 iOS 新版本；Web 预览无法真正复制 Liquid Glass 动态光学行为。→ 设 iOS 原生 adapter，至少真机验证动态字体、Dark Mode、Increase Contrast、Reduce Motion、VoiceOver、触摸目标与安全区；跨端回退注明视觉近似。
8. **Accessibility 回归盲点**：系统字体/动态色自动支持部分特性，但自定义绘制、自设字号、只靠颜色、固定高度会破坏它。→ 采用语义样式、Optional max lines、可换行、可访问标签、状态不只用颜色、减少动效/可中断动效；按模板状态矩阵验收。

---

## 9. 来源清单（全部 accessedAt=2026-12-15）

> `.md` 为官方文档提供给机器的同源版本；下表使用规范网页 URL。开源源码/许可与 raw 文档给实际读取的 URL。共 52 条，id 与 JSON `sources[].id` 一一对应。完整 type、retrievedUrl、license 字段见 JSON。

### Apple Human Interface Guidelines（官方）

- [hig-typography] [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) — 字体、字号、Dynamic Type 表、tracking。
- [hig-color] [Color](https://developer.apple.com/design/human-interface-guidelines/color) — 系统色/灰阶规格、语义角色、Liquid Glass 配色。
- [hig-buttons] [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) — 44pt 命中区、按钮 role、进度、prominent 数量。
- [hig-layout] [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) — 层次、安全区、size classes、自适应。
- [hig-materials] [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) — Liquid Glass regular/clear、35% 条件压暗、标准材质。
- [hig-dark-mode] [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) — light/dark、base/elevated、对比度 4.5/7。
- [hig-motion] [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) — 动效原则、反馈、可取消、Reduce Motion。
- [hig-accessibility] [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) — 控制尺寸/留白、200%、对比度、VoiceOver、认知/Assistive Access。
- [hig-tab-bars] [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) — 顶级导航、标签、徽标、溢出与 iPad 定制。
- [hig-toolbars] [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) — Back/Close、分组、标题、同心圆角。
- [hig-sheets] [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) — sheet 按钮、detent、grabber、关闭。
- [hig-modality] [Modality](https://developer.apple.com/design/human-interface-guidelines/modality) — 模态范围、关闭、避免数据丢失。
- [hig-privacy] [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy) — 权限时机、purpose string、预授权限制、认证/Keychain。
- [hig-onboarding] [Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) — 快速可选、交互式、跳过不重推、设置/权限时机。
- [hig-progress-indicators] [Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators) — determinate/indeterminate、位置/取消。
- [hig-loading] [Loading](https://developer.apple.com/design/human-interface-guidelines/loading) — 占位、moment or two、进度呈现。
- [hig-alerts] [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) — 少用、至多 3 按钮、默认/Cancel/destructive、2 行标题。
- [hig-feedback] [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) — 多渠道、重要性匹配、错误解释。
- [hig-haptics] [Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics) — Notification/Impact/Selection 语义、克制与可选。
- [hig-text-fields] [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields) — 标签、安全输入、验证、Clear、键盘。
- [hig-search-fields] [Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields) — placeholder/建议/即时搜索、入口放置、scopes/tokens。
- [hig-icons] [Icons](https://developer.apple.com/design/human-interface-guidelines/icons) — 界面图标一致性、矢量、替代文字、Apple 产品复制限制。
- [hig-sf-symbols] [SF Symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols) — 系统符号、渲染、版权/商标/不可自定义限制。
- [hig-app-icons] [App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons) — 方形图层、系统遮罩、1024 px、Liquid Glass、Icon Composer。

### Apple Developer Documentation（官方）

- [uikit-safe-area] [Positioning content relative to the safe area](https://developer.apple.com/documentation/uikit/positioning-content-relative-to-the-safe-area) — `safeAreaLayoutGuide`/`safeAreaInsets`。
- [uikit-layout-margins] [Positioning content within layout margins](https://developer.apple.com/documentation/uikit/positioning-content-within-layout-margins) — 默认/最小边距机制。
- [uikit-directional-layout-margins] [directionalLayoutMargins](https://developer.apple.com/documentation/uikit/uiview/directionallayoutmargins) — 方向边距；iOS 11+。
- [uikit-system-minimum-layout-margins] [systemMinimumLayoutMargins](https://developer.apple.com/documentation/uikit/uiviewcontroller/systemminimumlayoutmargins) — 系统最低边距；iOS 11+。
- [uikit-safe-area-insets] [safeAreaInsets](https://developer.apple.com/documentation/uikit/uiview/safeareainsets) — 按视图动态 inset；未装入/不可见时为 0。
- [uikit-framework] [UIKit](https://developer.apple.com/documentation/uikit) — 事件驱动 UI 框架、Auto Layout/集成。
- [swiftui-framework] [SwiftUI](https://developer.apple.com/documentation/swiftui) — 声明式跨平台、Liquid Glass 示例、与 UIKit 集成。
- [swiftui-concentric] [ConcentricRectangle](https://developer.apple.com/documentation/swiftui/concentricrectangle) — 容器相对同心圆角；iOS 26.0+；fixed/minimum 示例。
- [swiftui-animation] [Animation](https://developer.apple.com/documentation/swiftui/animation) — ease/spring 类型与 duration API；无统一数值。
- [swiftui-animations] [Animations](https://developer.apple.com/documentation/swiftui/animations) — state-based/phase/keyframe 动画工具。
- [swiftui-dynamic-type-size] [DynamicTypeSize](https://developer.apple.com/documentation/swiftui/dynamictypesize) — iOS 15+ 12 档，accessibility1–5 与 `isAccessibilitySize`。
- [swiftui-safe-area-regions] [SafeAreaRegions](https://developer.apple.com/documentation/swiftui/safearearegions) — container/keyboard 等符号区域；iOS 14+。

### Apple 官方资源与许可

- [apple-design-resources] [Apple Design Resources](https://developer.apple.com/design/resources/) — 当前列出 iOS & iPadOS 27 UI Kit（Figma、Sketch）、App Icon Template、字体、SF Symbols 等。
- [apple-design-resources-license] [Apple Inc. License Agreement for Apple Design Resources（2023-06-21 PDF）](https://developer.apple.com/support/downloads/terms/apple-design-resources/Apple-Design-Resources-License-20230621-English.pdf) — mock-up 限制、禁止 embed/再分发/Template Content 抽取、字体另约。
- [apple-fonts] [Fonts for Apple platforms](https://developer.apple.com/fonts/) — SF Pro/Compact/Mono、New York 等官方字体；下载不等于可再分发。
- [apple-sf-symbols] [SF Symbols](https://developer.apple.com/sf-symbols/) — SF Symbols 27 官方下载/符号库说明。

### 开源参考实现与许可（非 Apple 官方）

- [flutter-cupertino-api] [cupertino library — Flutter API](https://api.flutter.dev/flutter/cupertino/) — Cupertino 为 iOS 设计，其他系统鼓励用 Material 等其他 widget；含 `CupertinoDynamicColor` 描述。
- [flutter-license] [Flutter LICENSE（BSD-3-Clause）](https://raw.githubusercontent.com/flutter/flutter/master/LICENSE)。
- [flutter-colors-source] [Flutter `cupertino/colors.dart`，固定提交 9b15ba0b01ee13c52667161791be8e76c1f2c3e2](https://raw.githubusercontent.com/flutter/flutter/9b15ba0b01ee13c52667161791be8e76c1f2c3e2/packages/flutter/lib/src/cupertino/colors.dart) — 动态语义色数值开源参考；systemBlue 等旧调色板值未用于覆盖 HIG。
- [bevy-wings-theme-source] [bevy_wings_ui_theme 0.2.0 — scheme.rs source](https://docs.rs/bevy_wings_ui_theme/0.2.0/src/bevy_wings_ui_theme/scheme.rs.html) — `AppleSystemColors::ios` 的 iOS 26+ 第三方测量参考（MIT；本次仅核对源码与许可，未真机复测）。
- [bevy-wings-theme-license] [bevy_wings LICENSE（MIT）](https://raw.githubusercontent.com/doublegarts/bevy_wings/main/LICENSE) — Copyright (c) 2026 Gabriel Gheorghe。
- [react-native-getting-started] [React Native Introduction / Getting Started（0.89）](https://reactnative.dev/docs/getting-started)。
- [react-native-license] [React Native LICENSE（MIT）](https://raw.githubusercontent.com/facebook/react-native/main/LICENSE)。
- [react-native-dynamic-color-ios] [DynamicColorIOS — React Native 0.89](https://reactnative.dev/docs/dynamiccolorios) — light/dark 必填，highContrastLight/highContrastDark 可选。
- [react-native-platform-color] [PlatformColor — React Native 0.89 文档源](https://raw.githubusercontent.com/facebook/react-native-website/main/website/versioned_docs/version-0.89/platformcolor.md) — 接入原生语义色并随主题/高对比变化。
- [react-native-text] [Text — React Native 0.89 文档源](https://raw.githubusercontent.com/facebook/react-native-website/main/website/versioned_docs/version-0.89/text.md) — `allowFontScaling` 默认 true、`dynamicTypeRamp` 默认 body、font ramp 列表等。
- [lucide-license] [Lucide LICENSE（ISC；部分衍生图标 MIT）](https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE)。
- [inter-license] [Inter LICENSE（SIL OFL 1.1）](https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt)。

---

## 10. 交付与验证记录

- 写入文件：`D:\dsh-tools\research\ios.md`（本报告）与 `D:\dsh-tools\research\ios.json`（机器可读数据）。除此之外未主动写入其他工作区文件。
- **语法验证**：`node` 读取 `research/ios.json` 并 `JSON.parse` 成功。
- **结构校验**：`platform === "ios"`；52 个唯一 sources；4 个 engines；78 个唯一 token 对象（8 类、71 confirmed/confirmed-rule/role + 7 null unconfirmed）；132 条 Dynamic Type 行；34 条 interactions；10 个 templates（各 5 条 patterns、15–19 个 requiredTokens）；17 条 unconfirmed；每个 token 都具有 id、原始名、原始值、value、unit、platform、version、sourceIds/sourceUrls、evidence、evidenceType、redistributable、status、notes。所有模板 requiredTokens 均可解析且不引用 null unconfirmed 项；全部 sourceIds 均可解析；52 条来源均被引用。
- **范围边界**：不含 Apple UI Kit/字体/图标/截图二进制；不含原创新增资产文件，仅报告与 JSON。若后续要落地模板，可据 `templates[].requiredTokens` 与 `integration.recommendedMappings` 生成 Design Hub 自有页面/令牌，但不得修改证据标签把开源参考写成官方。
