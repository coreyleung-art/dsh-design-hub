# 移动端交互设计、设计引擎与令牌整合调研

> 快照日期：2026-12-15（Asia/Shanghai）。范围：iOS、Android、HarmonyOS，以及可复用的跨端开源设计系统、令牌管线与模板模式。本报告是设计工程与许可风险调研，不构成法律意见。
>
> 完整证据与逐项来源见同目录 [iOS](<mobile-research/ios.md>)、[Android](<mobile-research/android.md>)、[HarmonyOS](<mobile-research/harmony.md>)、[跨端开源生态](<mobile-research/oss.md>) 报告及对应 JSON；Design Hub 运行时只随包提供整理后的 `lib/mobile-data.js` 与原创模板规格，不分发官方字体、图标、截图、Figma Kit 或 SDK。

## 1. 结论先行

1. **三端不能共用一套固定几何或颜色值。** 可统一的是语义槽、证据格式、导出接口与验收流程；必须保留平台差异：iOS 触控热区 44×44 pt、Android 48×48 dp、HarmonyOS 推荐 48×48 vp 且不得低于 40×40 vp。
2. **可核实的官方数值优先进入令牌；无法核实的固定值不伪装成官方令牌。** Design Hub 给每项令牌标 `official`、`official-source` 或 `adapter`，并保留 `sourceIds`。`adapter` 是为 12 语义槽与跨端预览提供的可替换基线，不是平台强制规定。
3. **好用的部分不是“权威数值表”，而是平台交互规则、设计引擎选择和证据边界。** iOS 的 Safe Area/默认边距、圆角、通用动效时长、阴影公式没有普适固定令牌；Android 的动态色取决于设备运行时与 ColorScheme；HarmonyOS 的页面背景色在官方正文与全量表间存在冲突，阴影数值未确认。
4. **模板只做原创流程规格。** 本次沉淀 8 个移动模板：引导、登录、首页与主导航、列表与详情、设置、底部弹层、结算、反馈/空态。它们借鉴 Obytes、Ionic Starters、Material / HIG / HarmonyOS 的公开模式，但不复制其源码、图片、图标或专有界面素材。
5. **首批真正开放、适合接入的工程来源**：Style Dictionary（Apache-2.0，令牌编译）、Material Web CSS Tokens（Apache-2.0，Reference→System→Component 层级）、Material Color Utilities（Apache-2.0，HCT/动态配色算法）、TDesign Mobile/common（MIT，中文移动令牌参考）；Tokens Studio DTCG 导出与 Penpot DTCG 文件可作为交换入口。

## 2. 三端核心发现

### 2.1 iOS · Apple Human Interface Guidelines

来源主线：[HIG](https://developer.apple.com/design/human-interface-guidelines/)、[Typography](https://developer.apple.com/design/human-interface-guidelines/typography)、[Color](https://developer.apple.com/design/human-interface-guidelines/color)、[Layout](https://developer.apple.com/design/human-interface-guidelines/layout)、[Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)、[Materials](https://developer.apple.com/design/human-interface-guidelines/materials)、[Motion](https://developer.apple.com/design/human-interface-guidelines/motion)。

| 维度 | 已核实结论 | Design Hub 处理 |
|---|---|---|
| 触控 | Buttons 通用规则与 Accessibility 表默认控制尺寸均为 44×44 pt；28×28 pt 是表列最低尺寸，不作为默认目标 | `touch.target.min = 44pt`（official）；`touch.target.absoluteMin = 28pt`（仅记录下限） |
| 安全区/边距 | Safe Area、layout margins 是运行时值（`safeAreaInsets`、`safeAreaLayoutGuide`、`directionalLayoutMargins` 等） | 存为 `layout.safeArea=runtime` / `layout.margins=runtime`，不写死机型数值 |
| 字体 | 默认系统字体 SF Pro；Large(default) Body 17pt、Title 1 28pt、Large Title 34pt、Caption 1 12pt；最小字号 11pt；Dynamic Type 12 档 ×11 样式 | `font.sans=SF Pro`；11 个命名样式令牌 + 常用 `text.*`；原报告含 132 行 Dynamic Type 矩阵，原生优先语义文本样式 |
| 颜色 | HIG 颜色表给出系统蓝 `#0088FF/#0091FF`、红 `#FF383C/#FF4245`、橙 `#FF8D28/#FF9230`、绿 `#34C759/#30D158`（浅/深）；label、systemBackground 等动态语义角色只给 API 角色，不给官方固定 RGB | 官方 RGB 建 `palette.*`；动态语义角色以开源实现参考作 baseline 并标 `adapter`，运行时优先语义 API |
| 圆角/材质 | 推荐同心/容器相对的连续圆角；Liquid Glass `regular/clear`，clear 在明亮背景上可考虑 35% 压暗；标准材质四级 | `material.liquidGlass.*`（official）；`radius.*` 是 adapter；不把 `.fixed(24)` 等文档示例当默认令牌 |
| 间距/阴影/动效 | 官方只给控件周围约 12pt（有 bezel）/24pt（无 bezel）留白建议；没有通用 spacing scale、静态阴影公式、通用 duration/easing 令牌 | 12/24pt 入官方条目；`space.*`、`shadow.overlay`、`motion.fast/standard` 标 adapter；Reduce Motion 行为规则进入 interactions |
| 无障碍 | 小号正文 4.5:1、大字号 3:1；文本放大支持目标 200% | `a11y.contrast.*`、`a11y.text.scale`（official） |

iOS 的完整研究含 52 个来源、78 项令牌、132 条 Dynamic Type 规格、34 条交互规则、10 个原创模板与 17 条未确认项。特别提醒：`separator` 深色 alpha 在 bevy_wings_ui_theme（0.65）与 Flutter Cupertino（0.60）之间冲突，因此 Design Hub 的 `color.border` 选用值更稳定的 `opaqueSeparator`（`#C6C6C8/#38383A`），并明确标为 adapter。

### 2.2 Android · Material 3 / Material Expressive

来源主线：[Material 3](https://m3.material.io/)、[颜色角色](https://m3.material.io/styles/color/roles)、[类型尺度](https://m3.material.io/styles/typography/type-scale-tokens)、[间距](https://m3.material.io/styles/spacing/tokens)、[形状](https://m3.material.io/styles/shape/corner-radius-scale)、[动效令牌](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs)、[窗口尺寸类](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)、[Compose Material 3](https://developer.android.com/jetpack/androidx/releases/compose-material3)、[无障碍触控目标](https://developer.android.com/develop/ui/compose/accessibility/api-defaults)。令牌数值主要由 [AndroidX Compose Material3 生成源码](https://github.com/androidx/androidx) 与 [Material Web 生成令牌](https://github.com/material-components/material-web) 交叉核实。

| 维度 | 已核实结论 | Design Hub 处理 |
|---|---|---|
| 版本快照 | Compose Material 3 Stable 1.5.0（官方博客 2026-11 宣布 expressive API 稳定）、Material Web `@material/web` 2.5.0（maintenance mode）、Material Web tokens 34.0.21、AndroidX tokens 41.1.19；Material Theme Builder 仓库已归档；M3 Figma Kit 许可未确认 | 目录描述保留版本/风险；不把预发布 1.6.0-alpha02 或实验性 labs API 当稳定依赖 |
| 触控 | 最小触控目标 48×48 dp；M3 建议多数情况下目标间距 ≥8 dp | `touch.target.min=48dp`（official-source） |
| 颜色 | 50 个 `md.sys.color.*` baseline 角色（浅/深）：primary `#6750A4/#D0BCFF`、on-primary `#FFFFFF/#381E72`、surface `#FEF7FF/#141218`、on-surface `#1D1B20/#E6E0E9`、on-surface-variant `#49454F/#CAC4D0`、surface-container `#F3EDF7/#211F26`、outline `#79747E/#938F99`、error `#B3261E/#F2B8B5` 等 | 常用角色与扩展层写入令牌包；明确这些是官方静态 baseline，Android 12+ 动态色运行时用 `dynamicLightColorScheme` / `dynamicDarkColorScheme` 或 ColorScheme 解析，并非设备固定值 |
| 排印 | 15 个 baseline 样式 + 15 个 emphasized；display 57/45/36sp、headline 32/28/24sp、title 22/16/14sp、body 16/14/12sp、label 14/12/11sp；Roboto 是默认字体；Web 用 rem，Android 用 sp | 15 个尺寸令牌以 AndroidX sp 等值输出；原报告含 122 条排印、行高、字重、字距数据与平台差异说明 |
| 间距/形状 | 官方测量体系以 8dp 为基准并含 2/4/6/8/10/12/14/16/20/24/32/36/40/48/56/64/72dp；圆角 none/4/8/12/16/20/28/32/48dp（Expressive 增量档）与 full | 常用 `space.*` 与 `radius.*`；额外保留 `space.6/10/12/14/...`；注明 AndroidX `MeasurementTokens` 在快照中为 internal，公共 API 形态待确认 |
| 动效 | duration short 50/100/150/200ms、medium 250/300/350/400ms 等；standard easing `cubic-bezier(0.2,0,0,1)`、emphasized `cubic-bezier(0.2,0,0,1)`、Expressive spring 参数 | 16 个时长 + 10 个缓动进入令牌；`motion.fast=150ms`（short3）、`motion.standard=300ms`（medium2） |
| 层次与自适应 | elevation 0/1/3/6/8/12dp 是层级/高度语义，不等同固定阴影公式；窗口断点 <600/600–839/840–1199/1200–1599/≥1600dp | `elevation.level*` 官方数值 + `layout.window.*Max`；`shadow.overlay` 与 `elevation.1` 明确标 adapter |
| 状态/无障碍 | 状态层 hover .08、focus .10、pressed .10、dragged .16、disabled .38；焦点环 thickness 3px、outSet 2px、inner -3px；对比度 4.5:1/3:1 | 核心令牌暂未全量收录状态层，原报告有完整表；可后续按组件需求扩展 |
| 缺口 | M3 baseline ColorScheme 没有 success / warning / focus 角色 | 三者均为 Design Hub 显式 adapter（warning 以 tertiary 基线代替、success 使用扩展色），注释要求生产替换并验证对比度 |

Android 完整研究含 110 个来源、275 项令牌、18 条交互规则、8 个引擎/工具、8 个原创模板与 7 个未确认项。

### 2.3 HarmonyOS · HarmonyOS Design / ArkUI

来源主线：[布局基础](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/design-layout-basics-0000001795579413)、[间隔参数](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/interval-parameter-0000002562577161)、[圆角参数](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/corner-radius-parameter-0000002556468705)、[色彩](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/color-0000001776857164)、[文本排版](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/typography-0000002622688363)、[动效属性](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/animation-attributes-0000001797117229)、[ArkUI 概述](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkui-overview)、[OpenHarmony ArkUI 仓](https://gitee.com/openharmony/arkui_ace_engine)。

| 维度 | 已核实结论 | Design Hub 处理 |
|---|---|---|
| 触控 | 手机/平板/折叠屏推荐 ≥48×48 vp，必须 ≥40×40 vp | `touch.target.min=48vp`、`touch.target.absoluteMin=40vp`（official） |
| 布局 | 窗口宽度 0–599/600–839/≥840 vp → 4/8/12 列；栅格最大使用宽 2220vp；手机水平边距 16vp、折叠 24vp、平板 32vp；安全区是运行时规则 | `space.screenEdge.*` 入令牌；交互规则保留 Safe Area/底部导航条/折痕避让要求 |
| 字体 | HarmonyOS Sans，9 个字重名；Phone 常用 Title_L 30vp/Bold、Title_M 24vp、Body_L 16vp/Medium、Body_M 14vp/Regular、Body_S 12vp、Caption_L 12vp/Medium、Caption_M 10vp；官方排版表用 vp，ArkUI fontSize 默认 fp | `font.sans=HarmonyOS Sans`；`text.title=30vp`、`text.body=16vp`、`text.caption=12vp`；15 个字号样式；不把 10vp 作为关键说明默认，标注 vp/fp 映射待真机验证 |
| 颜色 | `brand` `#0A59F7/#317AF7`、`comp_background_primary` `#FFFFFF/#202224`、`font_primary` `#000000E5/#FFFFFFE5`、`font_secondary` `#00000099/#FFFFFF99`、`comp_divider` `#00000033/#FFFFFF33`、warning/alert/confirm 等（全部原始 ARGB 已在源报告） | 规范化为 RGBA `#RRGGBBAA` 进入令牌；品牌/强调/文字/容器/交互态共 15 个常用色 |
| 背景冲突 | 正文称深色 background_primary/secondary 默认均为黑，但同页全量表给出 `background_primary Dark #E5E5E5`、`background_secondary Dark #191A1C`，不能同时成立 | `color.bg` 用回退基线 `#F1F3F5/#000000` 并标 adapter；`color.surface` 用 `comp_background_primary`（official-source）；冲突写入未确认项与核心说明 |
| 圆角/间距 | 4vp 标签角标、8vp 图片图标、16vp 卡片、20vp 按钮/菜单/页签、32vp 半模态/弹框；间距 8vp 网格 + 4vp 子网格，含 2vp 文本微间距；卡片 gap 12vp、控件 8/16vp | `radius.xs/sm/md/lg/xl` 与 `space.xs/sm/md/lg/xl/cardGap`；保留官方 2vp 微间距边界说明 |
| 动效 | 100ms 颜色、150ms 开关、200ms 删列表项、300ms 旋转、350ms 全屏图片；全屏转场下限随设备尺寸 200/250/300ms；标准曲线 `cubic-bezier(0.40,0.00,0.20,1.00)`、减速曲线 `cubic-bezier(0.00,0.00,0.40,1.00)` | `motion.color/fast/fastDelete/standard/slow/fullscreenImage/transition.phone.min` 与两条缓动曲线入令牌；`motion.fast=150ms`、`motion.standard=200ms` |
| 阴影/材质 | 现行文档未给固定通用浮层阴影数值；沉浸光感为 5 档枚举，未公布 blur/radius 数值；HDS/字体文件再分发许可未确认 | `shadow.overlay`/`elevation.1` 标 adapter；不收录具体材质模糊数值，不打包字体/HDS/官方图标 |
| 交互规则 | 34 条官方规则：一多栅格、深色模式必支持、底部导航条避让、半模态手势、列表横滑≤一半宽、按钮层级、无障碍对比度等 | 全部进入 `interactions`，每个模板解析到具体令牌并附平台适配 |

HarmonyOS 完整研究含 38 个来源、199 项原始令牌（Design Hub 精选 63 项）、34 条交互规则、7 个引擎条目、8 个原创模板与 14 条未确认/冲突登记。

## 3. 设计引擎与开源生态

| 层 | 引擎/项目 | 许可与判断 |
|---|---|---|
| iOS 原生 | SwiftUI、UIKit | Apple 专有 SDK；首选 HIG 原生交互，按目标 OS 版本回归 |
| iOS 风格跨端 | Flutter Cupertino | BSD-3-Clause；自绘 Widget 非 UIKit 原生封装，新系统材质需自行适配 |
| Android 原生 | Jetpack Compose Material3 | Apache-2.0；Compose-first / Material 3，动态色、Expressive API 以稳定版为准 |
| Android 主题算法 | Material Color Utilities；Material Theme Builder；Material Web | 均 Apache-2.0；MCU 最值得作为 HCT/动态配色算法后端；Theme Builder 仓库已归档，不依赖其产出全部 Expressive 令牌；Material Web 处于维护模式，适合作为开放令牌层级参考 |
| HarmonyOS 原生 | ArkUI、ArkTS、DevEco Studio、UI Design Kit/HDS | OpenHarmony ArkUI 仓 Apache-2.0；DevEco Studio、HarmonyOS SDK、HDS 为专有，HDS 部分沉浸视效仅真机支持 |
| HarmonyOS 跨端 | ArkUI-X、Flutter OpenHarmony（CPF-Flutter）、React Native OpenHarmony（RNOH） | ArkUI-X 主要 Apache-2.0；CPF-Flutter 社区分支 BSD-3-Clause；RNOH MIT；均须锁定版本并验证最新 API，不把它们写成上游官方支持 |
| 令牌/设计管线 | Style Dictionary、Tokens Studio、Penpot、Figma Variables、Framer、Supernova | Style Dictionary 5.8.0 Apache-2.0，DTCG/legacy 同实例不可混用；Tokens Studio 插件 MIT，Pro/云服务另算；Penpot MPL-2.0，走文件/插件边界 |
| 开放移动组件/令牌 | TDesign Mobile/common、Ant Design Mobile、Vant、NutUI(Vue)、Arco Mobile、Material Web、Ionic | TDesign Mobile/common MIT（Vue/React/小程序，五类令牌与 Less/CSS vars 开放）；AntD Mobile/Vant/Ionic MIT；Arco 仓库 MIT 与 npm ISC 冲突未解，不纳入可再分发资产；NutUI React 兄弟仓许可未明，仅主仓 Vue MIT；这些 Web 组件库不是原生 iOS/Android/鸿蒙组件包 |
| 跨端框架 | Flutter、React Native、Expo、uni-app、Taro、KuiklyUI | Flutter BSD-3-Clause、RN MIT、Expo MIT（EAS 服务除外）、uni-app Apache-2.0、Taro MIT；KuiklyUI 为自定义许可（含动态代码加载限制），只登记为引擎证据。Expo/Ionic 未核实官方原生鸿蒙适配；uni-app（HBuilderX 4.24+/仅 Vue3）、Taro（v4.1.0+）、KuiklyUI 官方资料列为支持鸿蒙 |
| 模板模式 | Obytes RN Starter、Ionic Starters、Expo Examples、Flutter Samples | Obytes MIT、Ionic Starters MIT 可借鉴 onboarding/login/settings/tabs/list-detail 流程；Flutter Samples 逐文件混合许可，只学模式不批量复制；模板全部原创重写 |

通用评估与许可见 [跨端开源生态调研](<mobile-research/oss.md>)；本次未直接引入新的 npm 运行时依赖，保持插件零依赖、纯函数、可离线重复使用。

## 4. 整合进 Design Hub 的方式

### 4.1 数据层

- `lib/mobile-data.js`：三端平台档案（令牌、核心槽映射、交互规则、引擎详情、来源、未确认项），当前 63 / 115 / 63 项令牌，共 62 个模板令牌引用全部可解析。
- `lib/mobile-templates.js`：8 个原创流程模板与三端适配说明，不包含截图、图标、字体或专有组件文件。
- `lib/mobile.js`：令牌生成、12 槽投影、证据校验、对比、模板解析与多端导出。

### 4.2 调用入口

```js
// 目录与平台规范
design_mobile({ action: 'list' })
design_mobile({ action: 'profile', platformId: 'ios' })

// 12 语义槽 + 完整 DTCG 移动令牌包；可把 tokens/dark 交给 design_export
design_mobile({ action: 'tokens', platformId: 'android', brand: '#14532d' })
design_export({ tokens: { ...result.tokens, dark: result.dark }, prefix: 'app', targets: ['css','json','swift','android'] })

// 完整移动令牌包导出：DTCG JSON、CSS、Swift、Android XML、HarmonyOS ArkTS + color.json
design_mobile({ action: 'export', platformId: 'ios', targets: ['json','css','swift','android','harmony'] })

// 模板与平台解析
design_mobile({ action: 'templates' })
design_mobile({ action: 'template', platformId: 'harmonyos', templateId: 'checkout' })

// 三端差异对比
design_mobile({ action: 'compare', platformIds: ['ios','android','harmonyos'] })
```

CLI：`design-hub mobile action=list`、`design-hub mobile action=tokens platformId=android`、`design-hub call design_mobile action=export platformId=harmonyos targets=json,css,swift,android,harmony`。Web 面板新增「移动规范」页；`design_plan({ platformId: 'ios' | 'android' | 'harmonyos' })` 会优先选择对应系统、平台化无障碍/响应式要求并给出移动规范包与模板下一步。

**原生格式约定（v2.31.1 起经真实编译验证）**：

- DTCG JSON、CSS 与 Swift 常量中的颜色保持 `#RRGGBB` / `#RRGGBBAA`（RGBA 顺序）；Swift 注释明确说明该顺序。
- Android XML 资源（`colors.xml` / `values-night`）与 HarmonyOS ArkTS / `color.json` 会转换为原生 `#AARRGGBB`：[Huawei ResourceColor](https://developer.huawei.com/consumer/cn/doc/doccenter-references/api/ts-types) 的 argb 示例为 `#ff000000`，restool 颜色资源只接受 `#rgb` / `#argb` / `#rrggbb` / `#aarrggbb`。因此 `font_primary` 的 `#000000E5` 在鸿蒙原生导出中为 `#E5000000`，不会误丢 alpha。
- `DesignTokens.ets` 使用显式 `interface` + 类型注解导出 `designTokens`，不使用 ArkTS 不支持的 `as const` 或未类型化对象字面量；`designTokens.text.title` / `designTokens.space.md` / `designTokens.color.bg` 等 API 保持不变。
- 可用 `node scripts/native-acceptance.mjs --out <dir>` 进行可选原生验收：Android SDK `aapt2` 编译链接三套 XML，HarmonyOS `hvigor` 以严格 ArkTS 编译并打包 HAP，Swift 在安装 `swiftc` 时编译；缺失工具链会显式跳过。2026-12-15 的实测结果见 [原生与页面验收记录](acceptance-2026-12-15.md)。

### 4.3 模板库

`onboarding`、`sign-in`、`home-tabs`、`list-detail`、`settings`、`bottom-sheet`、`checkout`、`feedback-states`。每个模板包含页面/区块/组件/状态、令牌列表、无障碍、三端 `platformNotes` 与验收清单；解析时可获得模板令牌在当前平台的实际值与证据状态。

v2.33 起全部 8 个模板（`onboarding`、`sign-in`、`home-tabs`、`list-detail`、`settings`、`bottom-sheet`、`checkout`、`feedback-states`）均可通过 `design_mobile({ action: 'scaffold', platformId, templateId })` 生成三端自包含可交互 HTML 样板，并可交给 `design_prototype`：引导步骤与权限准备、登录校验、底部 Tab / 筛选 / 购物袋、列表详情与收藏、设置开关、底弹层焦点陷阱与 Esc、结算金额联动、五种反馈态重试等。详见 [移动可交互样板](mobile-scaffolds.md)。

v2.34 起另有可复用的零部件与交互方式模块（v2.35 已扩展为 **25 个**：输入与操作 / 选择控件 / 反馈与浮层 / 结构与手势 / **手势动作**），通过 `design_mobile({ action: 'components' | 'component' | 'kit' })` 查询目录、获取单模块独立演示或整合部件库页面；详见 [移动组件与交互模块库](mobile-kit.md)。

### 4.4 12 语义槽映射原则

- `color.bg/surface/fg/fg.muted/border/brand`、`radius.md`、`space.md`、`font.sans`、`text.md`、`shadow.overlay`、`motion.fast` 与原有 `design_bridge` / `design_export` 互通。
- 各平台原有映射仍可在 `design_catalog` 查询；移动包额外提供约 63–115 项分层令牌，不把移动端压缩成 12 个 Web 值。
- 品牌色覆盖 `color.brand` 仅修改浅色值，暗色保留平台基线并提示复核对比度；不对平台官方色做隐式自动派生。

## 5. 证据、冲突与许可边界

1. **证据状态**：`official` 是官方文档/官方源码直接值；`official-source` 是官方值映射到 Design Hub 命名或官方来源派生；`adapter` 是官方无固定令牌或存在冲突时的可替换基线。
2. **未确认重点**：iOS 通用动效/圆角/间距/阴影、动态语义色官方 RGB；Android 动态色最终 hex、Figma Kit 许可、Theme Builder Expressive 完整性、Material Web labs 稳定性、间距 token 的稳定公开 API；HarmonyOS 背景色冲突（U01）、阴影/材质数值（U03/U04）、字体再分发许可、vp/fp 映射、最新跨端框架兼容性。详见各平台源报告与 `design_mobile({ action:'profile' }).unconfirmed`。
3. **素材许可**：Apple Design Resources/SF Symbols/SF Pro、HarmonyOS Sans/HDS/ArkUI 官方设计资源不可在未确认授权时打包；Figma M3 Kit、Material 品牌图标/截图不因 Apache-2.0 自动再分发。本仓库只收录事实、来源链接、映射与原创模板。
4. **版本风险**：HIG、Material、HarmonyOS Design 持续更新；本数据是 2026-12-15 快照。升级时先复核来源、更新 `reviewedAt`、运行 `node scripts/verify.mjs`，再走维护流程。

## 6. 来源索引

- Apple：[HIG](https://developer.apple.com/design/human-interface-guidelines/)、[Design Resources](https://developer.apple.com/design/resources/)、[Apple Design Resources License](https://developer.apple.com/support/downloads/terms/apple-design-resources/Apple-Design-Resources-License-20230621-English.pdf)、[SwiftUI](https://developer.apple.com/documentation/swiftui)、[UIKit](https://developer.apple.com/documentation/uikit)、[Cupertino API](https://api.flutter.dev/flutter/cupertino/)、[React Native](https://reactnative.dev/docs/getting-started)。
- Google/Android：[Material 3](https://m3.material.io/)、[Compose Material 3 releases](https://developer.android.com/jetpack/androidx/releases/compose-material3)、[AndroidX sources](https://github.com/androidx/androidx)、[Material Web](https://github.com/material-components/material-web)、[Material Color Utilities](https://github.com/material-foundation/material-color-utilities)、[Material Theme Builder](https://github.com/material-foundation/material-theme-builder)、[Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps)、[Style Dictionary](https://styledictionary.com/)。
- 华为/OpenHarmony：[HarmonyOS Design](https://developer.huawei.com/consumer/cn/design/)、[ArkUI](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkui-overview)、[DevEco Studio](https://developer.huawei.com/consumer/cn/doc/doccenter-deveco-studio/ide-tools-overview)、[OpenHarmony ArkUI](https://gitee.com/openharmony/arkui_ace_engine)、[Flutter OpenHarmony](https://atomgit.com/CPF-Flutter/flutter_flutter)、[React Native OpenHarmony](https://gitcode.com/CPF-RN/ohos_react_native)、[ArkUI-X](https://github.com/arkui-x/docs)。
- 跨端/开源：[Flutter](https://flutter.dev)、[React Native](https://reactnative.dev)、[Ionic](https://ionicframework.com)、[TDesign Mobile](https://github.com/Tencent/tdesign-mobile-vue)、[Ant Design Mobile](https://github.com/ant-design/ant-design-mobile)、[Vant](https://github.com/youzan/vant)、[Penpot](https://penpot.app)、[Tokens Studio](https://tokens.studio)、[Obytes RN Starter](https://github.com/obytes/react-native-template-obytes)、[Ionic Starters](https://github.com/ionic-team/starters)。

> 原始研究报告的逐项 URL、访问日期、证据与许可说明已一并保存在 `docs/mobile-research/`，可离线审阅与复核。
