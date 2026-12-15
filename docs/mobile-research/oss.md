# Design Hub 跨端开源移动设计系统、令牌管线与模板库调研报告

> **抓取日期**：2026-12-15（北京时间，GitHub 元数据主要采集于 19:31–19:46）。
> **范围**：可用于 Design Hub 目录、令牌契约、设计引擎或原创模板 recipe 的开源移动设计系统、组件库、跨端框架、令牌管线、设计工具及入门套件；同时核验跨端框架的 HarmonyOS/OpenHarmony 适配证据。
> **方法**：以 GitHub REST/Connector、npm registry、官方仓库 README/LICENSE、官方文档原文为准。文中的 Star、最后推送时间和包版本都是上述日期的**动态参考值**，不是永久事实；无法取得的字段明确标注“未取得”，不以更新时间冒充最后提交时间。
> **边界**：本报告是工程与许可尽调线索，不构成法律意见；不采集、嵌入或再分发任何专有素材。配套结构化数据为 `research/oss.json`（26 个项目、4 组开放令牌输入、12 个原创模板构想、7 条建议、10 条许可风险）。

## 0. 结论速览

### 0.1 最值得优先整合的六项

| 优先 | 项目 | 为什么值得整合 | 整合形态 |
|---|---|---|---|
| P0 | **Style Dictionary**（Apache-2.0） | 成熟的跨端令牌编译引擎，支持 DTCG 与传统格式输入、多语言/多平台输出与可扩展 transforms/formats | 作为 Hub 令牌编译后端候选；锁版本调用并登记许可 |
| P0 | **Material Web CSS Tokens**（Apache-2.0） | 本次调研中最完整、可直接读取的成熟移动设计令牌层级：Reference → System → Component；覆盖色、字、形、动效、状态与组件 | 按精确版本/提交生成只读快照，解析为 DTCG 与 Hub 语义槽位；不可直接依赖易变目录作为永久真源 |
| P0 | **Material Color Utilities**（Apache-2.0） | 开放、可执行的 HCT/动态配色算法：seed/contrast → tonal palettes → 角色化 light/dark scheme | 作为 Hub 品牌主题生成引擎，适配输出 DTCG 颜色令牌 |
| P1 | **TDesign Mobile / tdesign-common**（MIT） | 中文移动语境下清晰的开源令牌源：颜色、字体、圆角、阴影、尺寸五类基础令牌 + 组件级 CSS 变量 + 暗色主题，Vue/React/小程序均有 MIT 仓库 | 解析 Less/CSS Variables 成 Hub 令牌集；保留 MIT 声明和源提交 |
| P0–P1 | **Tokens Studio DTCG 导出 + Penpot DTCG 文件** | 两者都支持 W3C DTCG 作为交换格式，适合作为用户自有令牌的入口；Penpot 额外提供 sets/themes 的多维主题模型 | DTCG 导入/导出与往返测试；不绑定插件/平台源码 |
| P1 | **Obytes RN Starter + Ionic Starters（仅模式）** | 两者均 MIT，且可在当前仓库中核实 onboarding/login/settings（Obytes）与 tabs/list/sidemenu/blank（Ionic）的模板结构 | 只提炼流程、信息架构和状态，用 Hub 自有令牌与原创图形重新实现 |

### 0.2 不应误判的事项

- **Flutter、React Native 上游没有把 OpenHarmony 列为官方目标**；可验证的是独立社区适配 **CPF-Flutter** 与 **RNOH（CPF-RN）**。不能写成“Google/Meta 官方支持鸿蒙”，也不能把 RNOH 的 RN 兼容外推为 Expo Go/SDK 全量兼容。
- **uni-app、Taro、KuiklyUI 的官方文档/README 确有 HarmonyOS 或 OpenHarmony 适配说明**，但工具链、模式与许可各不相同；KuiklyUI 是带动态代码加载限制的自定义许可，不是 Apache-2.0。
- **多数移动组件库的“设计令牌”是运行时 CSS 变量，不是 DTCG 文件**。Ant Design Mobile、Vant、NutUI、Ionic 宜作为二级适配输入；Arco Mobile 虽提供细粒度 JSON token 表，但仓库 MIT 与 npm ISC 冲突未解，暂不宜做公开再分发包。
- **代码许可不等于素材/商标许可**：字体、图标、插画、Logo、示例截图、starter 品牌图与付费服务需单独核对。`NOASSERTION` 也不等于“无许可”，可能只是许可文件含混合文本（Flutter Samples、Taro）。

## 1. 调研口径

1. **许可证证据优先级**：仓库根 LICENSE/LICENSE.md/LICENSE.txt 原文 ＞ 官方 package.json / npm registry ＞ GitHub API SPDX 识别。两者冲突时并列记录（典型：Arco Mobile、Flutter Samples、Taro、CPF-Flutter 迁移前后）。
2. **维护活跃度**：仅记录 2026-12-15 快照。GitHub REST 的 `pushed_at` 是最近推送参考；Connector 的 `updated_at` 不是最后提交，两者不混用。AtomGit/GitCode 条目无法取得精确最后提交时间时写“未取得”，只列页面可见 Star/分支/版本说明。
3. **“未核实到”**：表示截至抓取日，在所列官方仓库、README 或官方文档中没有取得可验证目标；不是断言世界上不存在任何第三方移植。
4. **复用对象**：优先可机读的令牌、生成算法、主题模型和通用交互模式；其次才考虑 MIT/Apache 代码依赖。所有模板界面、文案、插画与数据均为 Design Hub 原创，参考项只作为 inspiration/provenance。

## 2. 项目总览（26 项）

| # | 项目 ID | 名称 | 类型 | 许可证结论 | 平台要点 | Hub 取向 |
|---:|---|---|---|---|---|---|
| 1 | flutter | Flutter（Material + Cupertino） | 设计系统/UI 引擎 | BSD-3-Clause | Android/iOS/Web/桌面；OH 走独立适配 | 模式参考 |
| 2 | material-color-utilities | Material Color Utilities | 设计引擎/配色算法 | Apache-2.0 | C++/Dart/Java/Swift/TS/Kotlin 库 | **P0 生成引擎** |
| 3 | material-theme-builder | Material Theme Builder | 主题生成/导出 | Apache-2.0 | Web/Figma 插件 | 可选作者工具 |
| 4 | react-native | React Native | UI 引擎/框架 | MIT | Android/iOS；OH 走 RNOH | 运行目标 |
| 5 | expo | Expo | 应用框架/工具链 | MIT（部分依赖另许可） | Android/iOS/Web | 模板生态宿主 |
| 6 | ionic | Ionic Framework | 跨端移动 UI 工具包 | MIT | iOS/Android/Web/PWA | 二级变量池/模式 |
| 7 | ant-design-mobile | Ant Design Mobile | 组件库 | MIT | 移动 Web/React | 模式/二级变量池 |
| 8 | vant | Vant | 组件库 | MIT | 移动 Web/Vue | 二级变量池 |
| 9 | nutui | NutUI（Vue 主仓） | 组件库 | 主仓 MIT；React 兄弟仓未明 | 移动 Web/小程序 | 二级变量池；仅主仓 |
| 10 | tdesign-mobile | TDesign Mobile | 设计系统/组件库 | MIT（三仓+common 均核验） | 移动 Web Vue/React/小程序 | **P1 令牌源** |
| 11 | arco-design-mobile | Arco Design Mobile | 组件库 | **仓库 MIT vs npm ISC 冲突** | 移动 H5/WebView React | 有条件候选，先法务 |
| 12 | material-web | Material Web | 设计系统/Web Components | Apache-2.0 | Web/移动 WebView | **P0 CSS 令牌源** |
| 13 | style-dictionary | Style Dictionary | 令牌管线 | Apache-2.0 | Node.js CLI/API | **P0 编译内核** |
| 14 | tokens-studio | Tokens Studio for Figma | 令牌管线/插件 | 仓库 MIT；Pro/服务另审 | Figma 插件/JSON 同步 | **P1 DTCG 入口** |
| 15 | tokens-studio-sd-transforms | SD-Transforms | 令牌转换插件 | MIT | Node.js + Style Dictionary | 可选 legacy 适配 |
| 16 | penpot | Penpot | 开源设计平台 | MPL-2.0 | Web/自托管 | **P1 DTCG 外部工具** |
| 17 | shopify-restyle | Shopify Restyle | RN 主题/样式引擎 | MIT | React Native/TS | RN 输出参考 |
| 18 | uni-app | uni-app / uni-app x | 跨端框架 | Apache-2.0 | 移动端/小程序/HarmonyOS（官方） | OH 能力证据 |
| 19 | taro | Taro | 跨端框架 | MIT + 第三方声明 | 小程序/H5/RN/HarmonyOS（官方 v4.1+） | OH 能力证据 |
| 20 | kuiklyui | KuiklyUI（Tencent Kuikly） | 跨端 UI 框架 | **自定义 KuiklyUI License** | Android/iOS/HarmonyOS/Web β/小程序 β/macOS α | 仅引擎证据，不接入代码 |
| 21 | cpf-flutter | Flutter for OpenHarmony | 平台适配 SDK | BSD-3-Clause（新仓原文） | OpenHarmony（社区适配） | OH 能力证据 |
| 22 | rnoh | React Native for OpenHarmony | 平台适配 SDK | MIT | OpenHarmony（社区适配） | OH 能力证据 |
| 23 | expo-examples | Expo Examples | 模板/示例库 | MIT | Expo Android/iOS/Web | 路由/集成模式 |
| 24 | flutter-samples | Flutter Samples | 模板/示例库 | **逐文件混合许可，API NOASSERTION** | Flutter 多端 | 只学模式，不批量复制 |
| 25 | ionic-starters | Ionic Starter Templates | 模板/入门套件 | MIT | Angular/React/Vue 多 starter | **P2 导航壳模式** |
| 26 | obytes-rn-starter | React Native Template Obytes | 模板/入门套件 | MIT | RN/Expo Android/iOS/Web | **P1 流程模式** |

## 3. 项目逐项记录

### 3.1 跨端 UI 框架与平台适配

#### 1) Flutter（Material + Cupertino）

- **类型**：设计系统/跨端 UI 引擎；**网址/仓库**：[flutter.dev](https://flutter.dev)｜[flutter/flutter](https://github.com/flutter/flutter)。
- **许可证**：BSD-3-Clause。`LICENSE` 原文为 Copyright 2014 The Flutter Authors 的标准三条款文本，要求保留版权、条件与免责声明，不得以 Google/贡献者名义背书。
- **平台**：Android、iOS、Web、Windows、macOS、Linux；OpenHarmony 不属于上游官方目标，见第 21 项独立社区适配。
- **令牌格式**：Dart `ThemeData`、`ColorScheme`、`TextTheme`、`CupertinoThemeData`、`CupertinoColors` 等主题对象；**没有官方 DTCG 令牌文件或通用 JSON 导出**。
- **可复用内容**：Material 3/Cupertino 的组件解剖、状态覆盖、无障碍与平台惯用式；“同一业务任务，Android 与 iOS 采用各自原生惯用式”的自适应设计；Dart 主题角色到 Hub 语义槽位的映射规则。
- **再分发条件**：保留 BSD 声明与免责声明；商标、字体、第三方包/示例素材另核。建议只吸收设计原则，不整段复制框架代码。
- **维护快照**：Star **181,616**，`pushed_at` **2026-12-15T11:29:49Z**，`archived=false`；来源 GitHub REST `GET /repos/flutter/flutter`。
- **来源**：[仓库](https://github.com/flutter/flutter)｜[LICENSE 原文](https://raw.githubusercontent.com/flutter/flutter/master/LICENSE)。
- **整合建议（P2）**：登记为 Material/Cupertino 参考系统与运行目标；原创模板中保留 iOS/Android 两套惯用式。仅对用户自有 Flutter 主题考虑可选解析器，不把 Flutter 主题 API 宣称为开放令牌标准，也不把 Cupertino 等同于 Apple 官方授权素材。

#### 2) React Native

- **类型**：设计引擎/跨端 UI 框架；**网址/仓库**：[reactnative.dev](https://reactnative.dev)｜[facebook/react-native](https://github.com/facebook/react-native)。
- **许可证**：MIT（Copyright Meta Platforms, Inc. and affiliates），保留版权与许可声明，可修改、分发、商用。
- **平台**：Android、iOS；其他平台由衍生/社区适配（OpenHarmony 见 RNOH，不等同上游官方）。
- **令牌格式**：JS/TS 样式与主题对象（`StyleSheet`、组件 props）；核心不内置 DTCG，主题化通常由上层库约定。
- **可复用内容**：原生组件渲染模型、Flexbox 布局、无障碍属性、平台能力边界；作为 Restyle/Obytes/Expo 等模板与主题库的宿主。
- **再分发条件**：MIT 声明；不授予 Meta/React 商标或第三方原生依赖许可。
- **维护快照**：Star **127,128**，`pushed_at` **2026-12-15T11:30:51Z**，`archived=false`；来源 GitHub REST。
- **来源**：[仓库](https://github.com/facebook/react-native)｜[LICENSE](https://raw.githubusercontent.com/facebook/react-native/main/LICENSE)。
- **整合建议（P2）**：将 Hub 令牌编译为 JS/TS 主题对象或 RN styles/recipes；目录定位为运行时目标，不直接抽取令牌。

#### 3) Expo

- **类型**：设计引擎/跨端应用框架；**网址/仓库**：[expo.dev](https://expo.dev)｜[expo/expo](https://github.com/expo/expo)。
- **许可证**：MIT 主体（Copyright 2015-present 650 Industries），**README 明示部分依赖为 BSD 等不同许可**；EAS 是托管服务，不属于 MIT 代码库。
- **平台**：Android、iOS、Web（README 明示）。
- **令牌格式**：JS/TS 应用配置、Expo Router 主题与组件样式对象；无内置 DTCG 标准令牌集。
- **可复用内容**：SDK、CLI、Expo Router、官方 `templates/` 与模板工作流；作为 Expo Examples、Obytes 等生态入口。
- **再分发条件**：保留 650 Industries 版权/许可；依赖、示例第三方素材与 EAS 条款分别核对。仓库根 MIT 不覆盖全部生态。
- **维护快照**：Star **54,108**，`pushed_at` **2026-12-15T11:31:20Z**，`archived=false`；来源 GitHub REST。
- **来源**：[仓库](https://github.com/expo/expo)｜[README](https://raw.githubusercontent.com/expo/expo/main/README.md)｜[LICENSE](https://raw.githubusercontent.com/expo/expo/main/LICENSE)。
- **整合建议（P2）**：模板生态与 React Native 工具链入口，不是令牌源；**未核实 Expo 官方 OpenHarmony/Expo Go 支持**，不可由 RNOH 推断。

#### 4) Ionic Framework

- **类型**：设计系统/跨端移动 UI 工具包；**网址/仓库**：[ionicframework.com](https://ionicframework.com)｜[ionic-team/ionic-framework](https://github.com/ionic-team/ionic-framework)。
- **许可证**：MIT（Copyright 2015-present Drifty Co.）。
- **平台**：iOS、Android、Web/PWA（常经 Capacitor/Cordova 打包）；未核实官方 HarmonyOS 目标。
- **令牌格式**：CSS Custom Properties（全局 `--ion-*`、组件级变量，可设于 `:root`、平台模式或组件选择器）；Sass 主题源、iOS/MD 双平台样式、暗色与高对比度调色板；非 DTCG。
- **可复用内容**：按平台/作用域覆盖的 CSS 变量设计；iOS/Android 两套惯用式、深色/高对比度与安全区/移动交互参考。
- **再分发条件**：MIT 声明；Ionic 名称、图标/示例素材不自动授权，Capacitor/Cordova 等依赖另审。
- **维护快照**：Star **52,810**，`pushed_at` **2026-12-15T04:44:26Z**，`archived=false`；npm `@ionic/core` latest **9.1.0**（MIT）；来源 GitHub REST、npm registry。
- **来源**：[仓库](https://github.com/ionic-team/ionic-framework)｜[官方 CSS Variables 文档](https://ionicframework.com/docs/theming/css-variables)｜[LICENSE](https://raw.githubusercontent.com/ionic-team/ionic-framework/main/LICENSE)。
- **整合建议（P2）**：二级 CSS 变量池与平台样式参考；可按需将 `--ion-*` 映射到 Hub 语义槽位，不依赖 Ionic 运行时做默认模板底座。

#### 5) uni-app / uni-app x（DCloud）

- **类型**：设计引擎/跨端应用框架；**网址/仓库**：[uniapp.dcloud.net.cn](https://uniapp.dcloud.net.cn)｜[dcloudio/uni-app](https://github.com/dcloudio/uni-app)。
- **许可证**：Apache-2.0（仓库 `LICENSE` 原文）；HBuilderX、DevEco Studio、uniCloud 等独立产品/服务不因此自动开源或授权。
- **平台**：iOS、Android、Web/H5、多端小程序、**HarmonyOS**。官方《运行和发行》文档明确：HBuilderX **4.24+** 开始支持运行到鸿蒙平台；鸿蒙开发只支持 **Vue3**，不支持 Vue2 与 `plus`，支持 nvue 但编译到鸿蒙后不是原生渲染而更像 Web 渲染；要求鸿蒙系统 API 12 以上（较新工具链要求见原文档）。
- **令牌格式**：Vue/CSS/`uni.scss` 等源码层样式与主题变量；未核实内置 DTCG 导出，不应当作令牌数据源。
- **可复用内容**：多端同源交付策略、官方 HarmonyOS 构建约束/工具链要求，作为 Hub 跨端能力矩阵与交付检查清单的证据。
- **再分发条件**：保留 Apache-2.0 许可、NOTICE（如有）与修改标注；商业 IDE/云服务另审。
- **维护快照**：Star **41,704**，`pushed_at` **2026-12-15T11:12:30Z**，`archived=false`，默认分支 `uni-app-x`；来源 GitHub REST、官方文档。
- **来源**：[仓库](https://github.com/dcloudio/uni-app)｜[LICENSE](https://raw.githubusercontent.com/dcloudio/uni-app/uni-app-x/LICENSE)｜[官方鸿蒙运行与发行文档](https://uniapp.dcloud.net.cn/tutorial/harmony/runbuild.html)。
- **整合建议（P2）**：将 HarmonyOS 列为可验证交付目标，同时提示 HBuilderX/DevEco 依赖与 Vue3/API 限制；不作设计令牌或模板再分发来源。

#### 6) Taro（含 HarmonyOS 平台支持）

- **类型**：设计引擎/跨端应用框架；**网址/仓库**：[docs.taro.zone](https://docs.taro.zone)｜[NervJS/taro](https://github.com/NervJS/taro)。
- **许可证**：**根 LICENSE 原文为 MIT**（Copyright 2018 O2Team），但附加了第三方代码声明；GitHub API 因文本混合识别为 `NOASSERTION`，不等于无许可。
- **平台**：多端小程序（微信、京东、支付宝、百度、字节、QQ 等）、H5/Web、React Native 生态、**HarmonyOS**。官方文档《初始化流程和结构介绍》注明 **Taro v4.1.0+ 开始支持**；仓库中实查到 `taro-platform-harmony`、`taro-platform-harmony-cpp`、`taro-platform-harmony-hybrid` 等目录；官方文档另有 Harmony-CPP 插件与 `harmony-hybrid` 模式。
- **令牌格式**：CSS/SCSS/Less 等源码样式、Taro 配置与主题变量；无统一 DTCG 导出。
- **可复用内容**：跨端目标/插件架构与 HarmonyOS 多种适配路径；作为 NutUI 等可经 Taro 进入多端/鸿蒙的宿主背景，仅作能力参考。
- **再分发条件**：MIT + 附加第三方声明。LICENSE 列出嵌入的 Stencil（MIT）、WeUI（MIT）、intersection-observer（Apache-2.0）等代码及适用文件；复制整个仓库或相关目录时逐项履行。只引用兼容性事实风险更低。
- **维护快照**：Star **37,784**，`pushed_at` **2026-12-15T11:13:57Z**，`archived=false`；来源 GitHub REST、GitHub 代码检索、官方文档。
- **来源**：[仓库](https://github.com/NervJS/taro)｜[LICENSE 原文](https://raw.githubusercontent.com/NervJS/taro/main/LICENSE)｜[官方 HarmonyOS 文档](https://docs.taro.zone/docs/harmony/)｜[Harmony-CPP 文档](https://docs.taro.zone/docs/harmony/c-api)。
- **整合建议（P2）**：用于 HarmonyOS 交付矩阵和模式登记；Taro 的 MIT 不能推定其组件库、插件或模板素材的许可。ets/hybrid/cpp 能力不同，按项目选型验证。

#### 7) KuiklyUI（Tencent Kuikly）

- **类型**：设计引擎/跨端 UI 框架；**网址/仓库**：[framework.tds.qq.com](https://framework.tds.qq.com/)｜[Tencent-TDS/KuiklyUI](https://github.com/Tencent-TDS/KuiklyUI)。
- **许可证**：**KuiklyUI License（自定义）**，附第三方组件混合许可；GitHub API 标 `NOASSERTION`。网络上文章/旧标签可能误称 Apache-2.0，应以仓库 LICENSE 原文为准。
- **平台**：README 声明支持 Android、iOS、**HarmonyOS**、Web（Beta）、小程序（Beta）、macOS（Alpha）；系统要求列出 HarmonyOS Next 5.0.0(12)+。支持 Kotlin DSL 与 Compose DSL、原生渲染。
- **令牌格式**：Kotlin/Compose DSL 样式与组件代码；未核实 DTCG 或标准令牌导出。
- **可复用内容**：仅作为 KMP 原生渲染跨端引擎的可行性与 HarmonyOS 适配证据；不复制代码或视觉素材进入 Hub。
- **再分发条件**：许可允许使用、复制、修改、合并、发布、分发、再许可及销售，须保留版权/许可声明；**未经腾讯事先书面同意，不得为增加或启用动态代码加载/热更新能力而修改、扩展或创造衍生作品**。第三方组件按各自许可，非标准宽松条款。
- **维护快照**：Star **3,667**，Fork **333**，Connector `updated_at` **2026-12-15T06:31:59Z**，未取得 `pushed_at`；来源 GitHub Connector、README/LICENSE。
- **来源**：[仓库](https://github.com/Tencent-TDS/KuiklyUI)｜[README（平台与 HarmonyOS Next 要求）](https://raw.githubusercontent.com/Tencent-TDS/KuiklyUI/main/README.md)｜[LICENSE 原文](https://raw.githubusercontent.com/Tencent-TDS/KuiklyUI/main/LICENSE)。
- **整合建议（P3）**：仅登记为引擎/HarmonyOS 证据；不建议代码级接入，涉及动态交付的团队尤其需先法务审查。

#### 8) Flutter for OpenHarmony（CPF-Flutter 社区适配）

- **类型**：设计引擎/平台适配 SDK；**网址/仓库**：[gitcode.com/CPF-Flutter/flutter_flutter](https://gitcode.com/CPF-Flutter/flutter_flutter)（AtomGit 同组织页面可见）。
- **许可证**：迁移后仓库 `LICENSE` 原文为 **BSD-3-Clause 风格**（Copyright 2014 The Flutter Authors，三条款，不得以 Google 名义背书）。旧 Gitee `openharmony-sig` API 曾返回 `BSD-3-Clause-Clear` 且最后推送停在 2025-05-07，属于旧仓/元数据漂移。
- **平台**：OpenHarmony（鸿蒙化）；上游 Flutter Android/iOS 能力同源，但 OpenHarmony 需专用 SDK、分支与产物。
- **令牌格式**：沿用 Flutter 的 Dart 主题对象，无 DTCG。
- **可复用内容**：Flutter 跨端到 OpenHarmony 的可验证路径、版本规划与构建约束；仅平台能力目录。
- **再分发条件**：保留 BSD 三条款声明与免责声明；新仓 README 明确是独立社区维护，不声称与 Google 存在隶属/背书；Flutter/Dart 商标仅作事实说明；三方插件各自许可。
- **维护快照**：AtomGit 仓库/Wiki 页显示 Star **1,359**、Fork **405**；未取得精确最后提交时间。迁移 README 显示当前/较新版本线基于上游 Flutter 3.27/3.35/3.41 等适配，并列出 **2026-09-30** 的稳定产物（如 `3.41.9+ohos-1.0.2`、`3.35.7+ohos-1.0.5`、`3.27.4+ohos-1.0.9`）；来源 AtomGit 页面、原始 README、迁移 Wiki。
- **来源**：[迁移后 README](https://raw.gitcode.com/CPF-Flutter/flutter_flutter/raw/oh-3.27.4-dev/README.md)｜[新仓 LICENSE](https://raw.gitcode.com/CPF-Flutter/flutter_flutter/raw/oh-3.41.9-release/LICENSE)｜[AtomGit 仓库](https://atomgit.com/CPF-Flutter/flutter_flutter)｜[迁移公告 Wiki](https://atomgit.com/CPF-Flutter/flutter_flutter/wiki/Flutter%20%e9%b8%bf%e8%92%99%e5%8c%96%e4%bb%93%e5%ba%93%e8%bf%81%e7%a7%bb%e5%85%ac%e5%91%8a%ef%bc%9a%e5%85%a8%e6%96%b0%20CPF-Flutter%20%e7%bb%84%e7%bb%87%e4%b8%8a%e7%ba%bf.md)｜[旧 Gitee 仓（仅漂移证据）](https://gitee.com/openharmony-sig/flutter_flutter)。
- **整合建议（P1，仅平台标签）**：跨端矩阵写成“Flutter → OpenHarmony：CPF-Flutter 独立社区适配，需专用 SDK 与版本线”；链接迁移后仓库，不沿用旧仓活跃度或“Google 官方支持”措辞。

#### 9) React Native for OpenHarmony（RNOH）

- **类型**：设计引擎/平台适配 SDK；**网址/仓库**：[atomgit.com/CPF-RN/ohos_react_native](https://atomgit.com/CPF-RN/ohos_react_native)（`0.86-main` 分支页面；GitCode 为相应访问域名）。
- **许可证**：MIT（LICENSE：Copyright (c) 2024 Huawei Technologies Co., Ltd.）；npm `@react-native-oh/react-native-harmony` Metadata 亦为 MIT。
- **平台**：为 React Native 增加 OpenHarmony 支持；属于独立适配项目，不是上游 RN 官方新增目标。
- **令牌格式**：沿用 React Native JS/TS 样式与主题对象，无 DTCG。
- **可复用内容**：RN 生态到 OpenHarmony 的可验证适配层线索、稳定版本/tag 管理与三方库兼容性列表；仅平台能力目录。
- **再分发条件**：MIT 保留华为版权与许可；第三方组件/原生依赖逐项合规，不暗示华为官方背书。
- **维护快照**：AtomGit 页面显示 Star **462**、Fork **554**、`0.86-main` 分支，未取得最后提交时间；npm latest **0.86.2**（MIT，2026-12-15 查询）。**重要口径差异**：抓取到的 0.86-main README 仍建议生产采用 `0.82-stable` dist-tag，而 npm latest 与华为开发者论坛已于 2026 年发布 0.86；接入前查官方《稳定版本识别与安装》并以项目验证为准。
- **来源**：[README（0.86-main）](https://raw.gitcode.com/CPF-RN/ohos_react_native/raw/0.86-main/README.md)｜[LICENSE](https://raw.gitcode.com/CPF-RN/ohos_react_native/raw/0.86-main/LICENSE)｜[AtomGit 仓库](https://atomgit.com/CPF-RN/ohos_react_native/tree/0.86-main)｜[华为开发者论坛：RNOH 0.86 发布](https://developer.huawei.com/consumer/cn/forum/topic/0203232210812778140?fid=0109140870620153026)。
- **整合建议（P2，仅平台标签）**：目录标注“RN → OpenHarmony 经 RNOH；Expo 兼容性未获官方证据；RN 版本与三方库逐个验证”。不得把 Expo/Restyle/Obytes 模板直接承诺为 RNOH 可用。

### 3.2 移动组件库与 Web 设计系统

#### 10) Ant Design Mobile

- **类型**：组件库（移动 Web/React）；**网址/仓库**：[mobile.ant.design](https://mobile.ant.design)｜[ant-design/ant-design-mobile](https://github.com/ant-design/ant-design-mobile)。
- **许可证**：MIT（`LICENSE.txt`，Copyright 2016-present Alipay.com）。
- **平台**：移动 Web（React），可嵌入 WebView/混合应用；非原生组件库，未核实官方 HarmonyOS 原生适配。
- **令牌格式**：CSS Variables（`--adm-*` 全局色彩/文字/状态等变量，官方主题指南），无官方 DTCG/独立 JSON 令牌包。
- **可复用内容**：语义化全局变量命名与 CSS 变量主题机制；移动表单/反馈/列表/操作组件的状态与交互模式。
- **再分发条件**：保留 MIT 声明；Ant Design/Alipay 商标、插画、字体另核。CSS 变量清单不应冒充官方 DTCG 文件。
- **维护快照**：Star **12,128**，`pushed_at` **2026-11-30T08:49:54Z**，`archived=false`；npm `antd-mobile` latest **5.43.0**（MIT）；来源 GitHub REST、npm registry。
- **来源**：[仓库](https://github.com/ant-design/ant-design-mobile)｜[主题指南](https://mobile.ant.design/zh/guide/theming/)｜[LICENSE.txt](https://raw.githubusercontent.com/ant-design/ant-design-mobile/master/LICENSE.txt)。
- **整合建议（P2）**：组件模式参考 + 二级主题输入；若用户项目已用 Ant Design Mobile，提供显式、可审计的 CSS 变量适配器，Hub 默认模板不搬运组件。

#### 11) Vant

- **类型**：组件库（移动 Web/Vue）；**网址/仓库**：[vant.pro/vant](https://vant.pro/vant/)｜[youzan/vant](https://github.com/youzan/vant)。
- **许可证**：MIT（Copyright Youzan；Copyright Chen Jiahan and other contributors）。
- **平台**：移动 Web（Vue 3）、H5/WebView；未核实官方 HarmonyOS 原生适配。
- **令牌格式**：丰富 CSS Variables（`--van-*`，默认在 `:root`）；`ConfigProvider` 的 `theme` 支持 dark，`theme-vars` JS 对象会转换为 CSS 变量；非 DTCG。
- **可复用内容**：组件级 CSS 变量分层、`:root` 覆盖优先级、配置对象到 CSS 变量映射、移动业务组件交互模式。
- **再分发条件**：保留版权与许可声明；名称/标识不背书，示例图片、图标/字体另核。参考变量架构不等于可复制整套主题素材。
- **维护快照**：Star **24,437**，`pushed_at` **2026-12-15T05:44:21Z**，`archived=false`；npm `vant` latest **4.10.2**（MIT）；来源 GitHub REST、npm registry。
- **来源**：[仓库](https://github.com/youzan/vant)｜[ConfigProvider README（主题/暗色）](https://raw.githubusercontent.com/youzan/vant/main/packages/vant/src/config-provider/README.zh-CN.md)｜[LICENSE](https://raw.githubusercontent.com/youzan/vant/main/LICENSE)。
- **整合建议（P2）**：二级 CSS 变量池，适合 Vue/H5 已有项目适配；如导入需锁定版本，处理组件级变量随版本变动，不把其当跨端中立格式。

#### 12) NutUI（主仓 Vue）

- **类型**：组件库（移动 Web/多端小程序）；**网址/仓库**：[nutui.jd.com](https://nutui.jd.com)｜[jdf2e/nutui](https://github.com/jdf2e/nutui)。
- **许可证**：**仅主仓 Vue MIT**（`LICENSE`，Copyright 2023 京东前端）。React 兄弟仓 `jdf2e/nutui-react` 在 GitHub API 的 `license=null`，常见根 LICENSE 路径未检出；不能自动套用主仓许可。
- **平台**：移动 Web（Vue 3）、多端小程序（仓库描述，含 Taro 版本）；**HarmonyOS 官方原生适配未核实**。京东云开发者社区文章标题/检索摘要提到 NutUI 在鸿蒙项目的应用，本次仅取到该页标题，不能当官方兼容性承诺。
- **令牌格式**：CSS Variables（`--nut-*`，默认 `:root`，基础变量与组件变量）；`ConfigProvider` 支持暗色与 `theme-vars` 动态主题；非 DTCG。
- **可复用内容**：基础变量→组件变量的继承与覆盖模型、`ConfigProvider` 动态主题接口、Vue/Taro 多端组件组织思路（仅主仓）。
- **再分发条件**：主仓 MIT 声明；React 兄弟仓、子包、素材及 Taro/小程序运行时分别核对。**React 兄弟仓暂不纳入任何推荐清单**。
- **维护快照**：主仓 Star **6,518**，`pushed_at` **2026-12-03T13:22:04Z**，`archived=false`，默认分支 `v4`；npm `@nutui/nutui` latest **4.3.16**（MIT）；来源 GitHub REST、npm registry。
- **来源**：[主仓](https://github.com/jdf2e/nutui)｜[ConfigProvider 官方文档原文](https://raw.githubusercontent.com/jdf2e/nutui/v4/src/packages/__VUE/configprovider/doc.md)｜[LICENSE](https://raw.githubusercontent.com/jdf2e/nutui/v4/LICENSE)｜[京东云文章（仅生态线索）](https://developer.jdcloud.com/article/4447)。
- **整合建议（P2）**：只对主仓做可选的 `--nut-*` 变量适配与暗色映射；若关联 HarmonyOS，明确标注为经 Taro/小程序路径且需逐组件实测，不列为官方原生支持。

#### 13) TDesign Mobile（Vue / React / 小程序）

- **类型**：设计系统/移动组件库；**网址/仓库**：[tdesign.tencent.com/mobile-vue](https://tdesign.tencent.com/mobile-vue/)｜[Tencent/tdesign-mobile-vue](https://github.com/Tencent/tdesign-mobile-vue)；另核验 [tdesign-mobile-react](https://github.com/Tencent/tdesign-mobile-react)、[tdesign-miniprogram](https://github.com/Tencent/tdesign-miniprogram)、[tdesign-common](https://github.com/Tencent/tdesign-common)。
- **许可证**：三个组件仓与 `tdesign-common` 的 LICENSE 原文均为 **MIT**（Copyright TDesign）。
- **平台**：Vue 3 / React 移动 Web；微信小程序/Uniapp（`tdesign-miniprogram` 仓库描述）；未核实 TDesign Mobile 官方原生 HarmonyOS 适配。
- **令牌格式**：
  - CSS Variables（`--td-*`）。官方 `tdesign-common/docs/mobile/theme.md` 明确指出五类 Design Token：**颜色、字体、圆角、阴影、尺寸**，推荐覆盖 CSS Variables 换肤。
  - 开放源码：`style/mobile/_variables.less`（如 `@brand-color-1: var(--td-brand-color-1, #f2f3ff)` 等色阶/回退值）、`style/mobile/components/*/_var.less`、`style/mobile/theme/`（含 `_dark.less` 等）；移动组件仓通过子模块引用 `tdesign-common`。
  - 官方主题生成器可下载 CSS 文件；非 DTCG JSON。
- **可复用内容**：最值得优先适配的中文移动开放令牌源之一。五类基础令牌、组件级变量、暗色覆盖及多框架同步维护模式可直接研究；保留原始源提交与 MIT 归属。
- **再分发条件**：MIT 保留版权/许可声明；`tdesign-common` 子模块同 MIT；第三方图片、图标、字体、演示素材另核。转换输出应在元数据保留来源仓、commit 与许可。
- **维护快照（2026-12-15）**：
  - `tdesign-mobile-vue`：Star **443**，`pushed_at` **2026-12-01T07:15:59Z**，`archived=false`，npm latest **1.17.3**（MIT）。
  - `tdesign-mobile-react`：Star **115**，`pushed_at` **2026-12-01T08:05:11Z**，npm latest **1.0.1**（MIT）。
  - `tdesign-miniprogram`：Star **1,816**，`pushed_at` **2026-12-15T11:16:32Z**。
  - `tdesign-common`：Star **198**，Connector `updated_at` **2026-12-14T00:06:04Z**，未取得精确最后提交时间。
  - 来源 GitHub REST/Connector、npm registry。
- **来源**：[移动 Vue 仓](https://github.com/Tencent/tdesign-mobile-vue)｜[主题配置官方原文](https://raw.githubusercontent.com/Tencent/tdesign-common/develop/docs/mobile/theme.md)｜[基础变量源文件](https://github.com/Tencent/tdesign-common/blob/develop/style/mobile/_variables.less)｜[tdesign-common LICENSE](https://raw.githubusercontent.com/Tencent/tdesign-common/develop/LICENSE)。
- **整合建议（P1，强烈推荐令牌适配）**：为 `style/mobile` 编写只读解析器，提取 Less/CSS 变量、`var()` 回退值、组件前缀与暗色覆盖；输出 Hub 语义槽位与 DTCG 令牌集。需处理别名嵌套、循环、主题覆盖顺序，并锁定 commit 做差异快照。UI 模板只借模式，不搬运 TDesign 视觉。

#### 14) Arco Design Mobile（React）

- **类型**：组件库/设计系统（移动 H5）；**网址/仓库**：[arco.design/mobile/react](https://arco.design/mobile/react)｜[arco-design/arco-design-mobile](https://github.com/arco-design/arco-design-mobile)。
- **许可证**：**仓库根 LICENSE（MIT，Copyright ByteDance Inc. and affiliates）与 npm/子包 package.json（`license: ISC`）冲突**。npm latest `@arco-design/mobile-react@2.39.1` 与仓库 `packages/arcodesign/package.json` 均写 ISC。两许可证虽都宽松，但声明/署名措辞不同，且尚不能确定导出 JSON 对外分发适用哪份。
- **平台**：移动端 H5 / WebView（React，README 明示）；**不是 React Native**。未核实官方 HarmonyOS 原生适配。
- **令牌格式**：细粒度生成式 token JSON：key → `cssKey`、`desc`、`override`、`value`、`jsValue`、`staticValue`、`localeDesc`（中英描述）。值含颜色、模板反引号包裹的 `pxtorem(8)` 表达式、`@getRem@`、`@global@` 等构建期占位。同类 token 还生成 CSS Variables/Less/JS；**非 DTCG**。
- **可复用内容**：约 392 KB 的 token 表体现了组件级 CSS 键、静态值、别名、描述与多端生成元数据，是很有价值的参考结构；ContextProvider 支持 `theme` 在线替换 CSS 变量、监听系统暗色模式（README 说明需 Less `@use-css-vars: 1`）；适合做内部候选，不适合首批发布包。
- **再分发条件**：先解决 MIT/ISC 冲突；保留所有原始声明，不暗示 ByteDance/Arco 背书。公开发布前需法务或上游确认，不将抽取数据直接放入公开模板包。
- **维护快照**：Star **505**，`pushed_at` **2026-11-20T08:00:54Z**，`archived=false`；npm latest **2.39.1**（npm 元数据 license=ISC）；来源 GitHub REST、npm registry、原始 package.json。
- **来源**：[仓库](https://github.com/arco-design/arco-design-mobile)｜[仓库 LICENSE（MIT）](https://raw.githubusercontent.com/arco-design/arco-design-mobile/main/LICENSE)｜[npm 对应 package.json（ISC）](https://raw.githubusercontent.com/arco-design/arco-design-mobile/main/packages/arcodesign/package.json)｜[tokens JSON](https://github.com/arco-design/arco-design-mobile/blob/main/packages/arcodesign/tokens/app/arcodesign/default/index.json)｜[ContextProvider README](https://raw.githubusercontent.com/arco-design/arco-design-mobile/main/packages/arcodesign/components/context-provider/README.md)。
- **整合建议（有条件 P2）**：作为 token 元数据结构和主题覆盖模式的内部参考；先确认许可，再决定是否允许接入；构建期需对 `pxtorem`/`@global@` 等求值并剔除私有结构。

#### 15) Material Web（@material/web）

- **类型**：设计系统/组件库（Web Components/Lit）；**网址/仓库**：[material-web.dev](https://material-web.dev)｜[material-components/material-web](https://github.com/material-components/material-web)。
- **许可证**：Apache-2.0；保留许可证、版权/NOTICE（如有），修改文件显著标注，遵守专利终止条款；Material/Google 商标与素材不随代码许可授权。
- **平台**：Web（Lit/Web Components），可嵌入移动 WebView；非原生移动组件，未核实 HarmonyOS 原生适配。
- **令牌格式**：CSS Custom Properties，官方 theming 文档明确三级：**Reference（--md-ref-*）→ System（--md-sys-*）→ Component（--md-comp-*）**；组件 token 映射系统 token，系统 token 映射具体 reference 值，可被 CSS 选择器作用域覆盖。仓库 `tokens/` 含 SCSS 源与历史/生成版本文件夹；`tokens/versions` 为自动生成文件，**官方警告可能在任意 minor/patch 破坏兼容，建议锁定精确版本**。
- **可复用内容**：本次最接近可直接导入的成熟开放移动设计令牌数据，覆盖颜色、排版、形状、动效、状态、组件；适合作为 Hub 中立的 Material 3 风格预设、层级别名模型和 DTCG 导入基座。
- **再分发条件**：Apache-2.0 合规；自动生成 token 亦保留来源/版本。MWC 当前是**维护模式，等待新的维护者**（README 原文），近期提交不等于长期路线承诺。
- **维护快照**：Star **11,543**，`pushed_at` **2026-12-14T23:47:39Z**，`archived=false`；npm `@material/web` latest **2.5.0**（Apache-2.0）；来源 GitHub REST、npm registry、README。
- **来源**：[仓库](https://github.com/material-components/material-web)｜[README（维护模式）](https://raw.githubusercontent.com/material-components/material-web/main/README.md)｜[Theming 文档原文](https://raw.githubusercontent.com/material-components/material-web/main/docs/theming/README.md)｜[tokens/versions README](https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/README.md)｜[LICENSE](https://raw.githubusercontent.com/material-components/material-web/main/LICENSE)。
- **整合建议（P0）**：按固定 npm 版本/提交做只读快照；解析 tokens/ 下变量、别名、层级与主题覆盖，输出 DTCG + Hub 语义槽位；作为可选预设而非强制覆盖用户品牌。因为维护模式与 versions 易变，Hub 需保留内部维护副本与替代策略。

### 3.3 设计引擎与令牌管线

#### 16) Material Color Utilities

- **类型**：设计引擎（动态配色算法库）；**网址/仓库**：[GitHub 仓库](https://github.com/material-foundation/material-color-utilities)。
- **许可证**：Apache-2.0（LICENSE 原文核验）；须保留许可与版权/NOTICE、标注修改、遵守专利终止条款，不授予 Google/Material 商标。
- **平台**：算法库，不是 UI 框架；README 列出 C++、Dart、Java、Swift、TypeScript、Kotlin 实现。
- **令牌格式**：HCT 色空间、tonal palettes、Core palette、静态/动态 Color Scheme 的库对象与 ARGB 色值；算法输出，非 DTCG 文件。
- **可复用内容**：HCT、对比度修正、harmonization、quantize/score、从源色或图像生成可访问 light/dark 动态方案的完整算法族；README 强调色调、对比度、语义角色与可访问性。具体组件：blend、contrast、dislike、dynamiccolor、hct、palettes、quantize、scheme、score、temperature。
- **再分发条件**：Apache-2.0；通过依赖调用或独立服务均可，输出颜色令牌的版权状态/品牌使用另判，不宣称 Google 对生成结果背书。
- **维护快照**：Star **2,326**，`pushed_at` **2026-12-10T19:14:22Z**，`archived=false`；来源 GitHub REST。
- **来源**：[仓库](https://github.com/material-foundation/material-color-utilities)｜[README（语言与算法能力）](https://raw.githubusercontent.com/material-foundation/material-color-utilities/main/README.md)｜[LICENSE](https://raw.githubusercontent.com/material-foundation/material-color-utilities/main/LICENSE)。
- **整合建议（P0）**：作为 Hub 主题生成引擎。输入 seed/contrast/dark 等，输出 DTCG 色板与角色映射；编写色值/色彩空间适配与测试。注意它不覆盖间距、圆角、字体等完整设计系统。

#### 17) Material Theme Builder

- **类型**：设计引擎（主题生成/导出工具）；**网址/仓库**：[M3 Theme Builder](https://m3.material.io/theme-builder/)｜[material-foundation/material-theme-builder](https://github.com/material-foundation/material-theme-builder)。
- **许可证**：Apache-2.0（LICENSE 原文与 GitHub API 一致）。默认字体、图标、示例图片、品牌标识与工具生成的第三方素材另核。
- **平台**：Web；README 同时介绍 Figma 插件与 Web 工作流；导出代码的具体后端由工具支持范围决定。
- **令牌格式**：可编辑主题/配色，含基于 tone 的 surfaces、扩展色与固定强调色；README 提到主题 JSON 导入以在 Web/Figma 文件间迁移，并确认可“Export”为代码格式，但**未枚举完整输出格式，未核实标准 DTCG 导出**。
- **可复用内容**：从源图/源色生成协调配色、light/dark 预览、表面色 role、扩展色与可访问性的作者工作流；适合与 Material Color Utilities 配套。
- **再分发条件**：仓库 Apache-2.0 声明；工具生成主题通常来自用户输入，但导出中的默认字体、图标、示例图片/Google 素材不自动变成开放许可；批量再分发前实测并核对适用条款。
- **维护快照**：Star **594**，Fork **49**，Connector `updated_at` **2026-11-26T10:30:13Z**，未取得精确 `pushed_at`；来源 GitHub Connector、README。
- **来源**：[仓库](https://github.com/material-foundation/material-theme-builder)｜[README](https://raw.githubusercontent.com/material-foundation/material-theme-builder/main/README.md)｜[LICENSE](https://raw.githubusercontent.com/material-foundation/material-theme-builder/main/LICENSE)。
- **整合建议（P2）**：借鉴其 seed→scheme→roles 作者体验，可做 Hub Theme Studio 的产品参考；不把它宣传为默认 DTCG 导入器。

#### 18) Style Dictionary

- **类型**：令牌管线（构建引擎）；**网址/仓库**：[styledictionary.com](https://styledictionary.com)｜[style-dictionary/style-dictionary](https://github.com/style-dictionary/style-dictionary)。
- **许可证**：Apache-2.0（LICENSE 原文核验）；保留许可、版权/NOTICE（如有）、修改标注，遵守专利终止条款。
- **平台**：Node.js CLI 与 JavaScript API（跨平台构建工具，不是渲染 UI 的引擎）。
- **令牌格式**：
  - 输入原生兼容 DTCG（`$value`/`$type`/`$description`）与传统 Style Dictionary 格式（`value`/`type`/`comment`）；官方文档称同一实例不可混用两者，需选择其一。
  - 支持 JSON、JSONC、JSON5、ES Modules，以及自定义解析器（理论上可扩展 YAML 等）；支持别名、深度合并、类型/名称/值转换、自定义 formats/actions。
  - README 描述可输出 iOS、Android、CSS、JS、HTML、SCSS、文档等；有 transforms/formats 扩展点。
- **可复用内容**：解析、合并、别名求值、类型转换、跨端格式化与插件机制；可作为 Hub 的令牌编译内核或自研参考。
- **再分发条件**：Apache-2.0 合规；用户令牌与生成产物的权属不归 Style Dictionary，保留声明即可用于闭源/商业项目；若内嵌修改版仍需履行 Apache 义务并法务复核。
- **维护快照**：Star **4,943**，`pushed_at` **2026-11-03T21:21:01Z**，`archived=false`；npm `style-dictionary` latest **5.8.0**（Apache-2.0）；来源 GitHub REST、npm registry。
- **来源**：[仓库](https://github.com/style-dictionary/style-dictionary)｜[官方 Design Tokens 文档](https://styledictionary.com/info/tokens/)｜[README](https://raw.githubusercontent.com/style-dictionary/style-dictionary/main/README.md)｜[LICENSE](https://raw.githubusercontent.com/style-dictionary/style-dictionary/main/LICENSE)。
- **整合建议（P0）**：首选令牌编译后端。Hub 以 DTCG 为内部契约，经锁版本的 Style Dictionary CLI/Node API 输出 CSS Variables、SCSS、JS/TS、Android XML、iOS 等；记录版本、配置、输入哈希。需在导入层处理 legacy/DTCG 不可混用、别名循环、单位与复合类型；它不是即用 UI 组件库或品牌令牌集。

#### 19) Tokens Studio for Figma

- **类型**：令牌管线/设计工具插件；**网址/仓库**：[tokens.studio](https://tokens.studio)｜[tokens-studio/figma-plugin](https://github.com/tokens-studio/figma-plugin)。
- **许可证**：插件仓库 `LICENSE.md` 为 **MIT**（Copyright 2023 Jan Six and Contributors）。官方文档标注部分功能为 **pro**，另有 Studio/云服务等独立产品，不在该仓库 MIT 范围内。
- **平台**：Figma 插件；令牌存为 JSON，可本地或通过 GitHub 等同步提供商管理（README）。
- **令牌格式**：
  - 默认 **Tokens Studio legacy JSON**（自有结构）；
  - 可切换 **W3C DTCG JSON**（`$value`/`$type`/`$description`），插件可转换文件；官方文档仍指出部分 DTCG 类型待完善、列有差异/已知问题。
  - 支持颜色、字体、间距、圆角、阴影等及别名；主题/多集合等部分能力属 Pro，不能用免费开源代码覆盖全部商业功能。
- **可复用内容**：把用户自己的 **DTCG 导出**作为 Hub 导入入口；借鉴 token sets、别名、主题与同步的产品模型；与 `sd-transforms` + Style Dictionary 衔接。
- **再分发条件**：MIT 保留 Jan Six 与贡献者声明；不得把 pro/Studio 云服务、付费文档、模板、品牌图片当 MIT；用户导出令牌的许可来自用户项目，Hub 不应附带未授权的样例/付费主题。
- **维护快照**：Star **1,638**，`pushed_at` **2026-12-14T07:55:37Z**，`archived=false`；来源 GitHub REST。
- **来源**：[仓库](https://github.com/tokens-studio/figma-plugin)｜[README](https://raw.githubusercontent.com/tokens-studio/figma-plugin/main/README.md)｜[LICENSE.md](https://raw.githubusercontent.com/tokens-studio/figma-plugin/main/LICENSE.md)｜[官方 Token Format 文档](https://docs.tokens.studio/manage-settings/token-format)。
- **整合建议（P1）**：优先支持 DTCG 导入与主题/集合映射；legacy 仅按需经官方转换或 SD-Transforms 预处理，不能宣称所有 legacy 特性无损往返，不嵌入 Figma 插件或付费功能。

#### 20) SD-Transforms（Tokens Studio）

- **类型**：令牌管线（转换插件）；**网址/仓库**：[tokens-studio/sd-transforms](https://github.com/tokens-studio/sd-transforms)。
- **许可证**：MIT（LICENSE：Copyright (c) 2023 Hyma BV）。
- **平台**：Node.js；作为 Style Dictionary 的自定义 transforms/preprocessor 使用。
- **令牌格式**：将 Tokens Studio 导出的专属类型转换为与 DTCG/Style Dictionary 对齐的类型与引用；本身不是独立令牌存储或设计系统。
- **可复用内容**：Tokens Studio 类型映射、预处理和复合类型（typography、boxShadow 等）的转换边界参考；兼容 legacy 时可作为实际依赖。
- **再分发条件**：MIT 保留声明；依赖、Style Dictionary、Tokens Studio 插件分别按自己的许可。
- **维护快照**：Star **252**，`pushed_at` **2025-12-10T09:42:27Z**，`archived=false`；npm `@tokens-studio/sd-transforms` latest **2.0.3**（MIT）；来源 GitHub REST、npm registry。更新频率低于核心 Style Dictionary，应锁版本。
- **来源**：[仓库](https://github.com/tokens-studio/sd-transforms)｜[LICENSE](https://raw.githubusercontent.com/tokens-studio/sd-transforms/main/LICENSE)｜[Tokens Studio 集成说明](https://docs.tokens.studio/manage-settings/token-format)。
- **整合建议（P2）**：只在需要兼容 Tokens Studio legacy 导出时接入；标准 DTCG 工作流可不需要。

#### 21) Penpot

- **类型**：设计引擎（开源协作设计平台）；**网址/仓库**：[penpot.app](https://penpot.app)｜[penpot/penpot](https://github.com/penpot/penpot)。
- **许可证**：**MPL-2.0**（根 LICENSE 原文）；文件级弱 copyleft。修改并分发 Covered Software 须履行对应源码公开等义务；用户原创导出文件/品牌素材不是 Penpot 代码许可的附属品。
- **平台**：Web/自托管设计平台、插件/API 生态、跨工具令牌文件交换。
- **令牌格式（官方 Design Tokens 文档原文）**：
  - 遵循 W3C DTCG 格式；支持别名 `{token}`、数值表达式、颜色/尺寸/排版/阴影/透明度/旋转等类型。
  - Token Sets、可嵌套/启停的集合、Theme Groups/多维主题；文档强调集合顺序影响覆盖，类似 CSS。
  - 导入导出为 JSON 文件、多文件/目录或 ZIP；支持 `$themes.json`、`$metadata.json`。单文件首层键作为 set 名；多文件按目录/文件名解释 set；可撤销。
  - 官方文档称插件访问 tokens API 为 coming soon（本次抓取页面），不要依赖为当前稳定接口；优先走 DTCG 文件。
- **可复用内容**：外部设计源导出 DTCG → Hub 导入；Hub 生成 DTCG → Penpot 往返；多维主题（Mode/Brand/Contrast/Platform 组合）建模；别名/数学表达式与集合覆盖语义的参考。
- **再分发条件**：MPL-2.0 合规需按部署/修改方式法务复核；不要直接并入闭源核心。Penpot/Logo/示例设计素材不自动授权。
- **维护快照**：Star **63,497**，`pushed_at` **2026-12-15T11:25:48Z**，`archived=false`；来源 GitHub REST、官方文档原文。
- **来源**：[仓库](https://github.com/penpot/penpot)｜[LICENSE](https://raw.githubusercontent.com/penpot/penpot/develop/LICENSE)｜[Design Tokens 官方文档原文](https://raw.githubusercontent.com/penpot/penpot/develop/docs/user-guide/design-systems/design-tokens.njk)｜[产品页](https://penpot.app/collaboration/design-tokens)。
- **整合建议（P1，令牌交换）**：作为开放设计工具与 DTCG 往返候选，只走导出/导入或独立插件边界。借鉴主题矩阵；不把它当移动模板或组件库，也不复制其界面素材。

#### 22) Shopify Restyle

- **类型**：设计引擎（React Native 主题/样式系统）；**网址/仓库**：[shopify.github.io/restyle](https://shopify.github.io/restyle/)｜[Shopify/restyle](https://github.com/Shopify/restyle)。
- **许可证**：MIT（`LICENSE.md`，Copyright 2020-present Shopify Inc.）；保留声明与许可。
- **平台**：React Native（TypeScript）；README 给出 Expo install 用法，随 RN 支持 iOS/Android 等。
- **令牌格式**：TypeScript/JavaScript `theme` 对象（对 colors、spacing 等主题键做类型约束）+ 组件 `variant`/样式 API；非 DTCG，无独立令牌文件。
- **可复用内容**：类型约束的 theme 结构、组件 variants 和 ThemeProvider 消费方式，适合作为 Hub 生成 RN theme/recipe 的运行时设计灵感。
- **再分发条件**：MIT；Shopify 名称/Logo 与示例品牌素材不自动授权。Hub 输出原创主题代码，不复制 Restyle 源码或品牌组件。
- **维护快照**：Star **3,423**，`pushed_at` **2026-09-29T14:31:41Z**，`archived=false`；来源 GitHub REST。
- **来源**：[仓库](https://github.com/Shopify/restyle)｜[README（主题化定位与安装）](https://raw.githubusercontent.com/Shopify/restyle/master/README.md)｜[LICENSE.md](https://raw.githubusercontent.com/Shopify/restyle/master/LICENSE.md)。
- **整合建议（P2）**：只作 RN 主题消费/类型系统参考，不是令牌数据源，也不宣称为 DTCG 原生支持。

### 3.4 模板库与入门套件（只借鉴模式）

#### 23) Expo Examples

- **类型**：模板库/示例库；**网址/仓库**：[expo/examples](https://github.com/expo/examples)。
- **许可证**：MIT（LICENSE，Copyright 2026-present 650 Industries, Inc.）；示例内第三方 SDK、API 密钥、字体、品牌素材、服务各有条款。
- **平台**：Expo/React Native 示例，Android/iOS/Web，具体随示例依赖而定。
- **令牌格式**：各示例的 JS/TS 样式与配置，无统一令牌集。
- **可复用内容**：官方集成示例入口（`npx create-expo --example <Example>`/`bun create expo --example`）；README 点名 **with-router-ai**、**with-router-menus** 两个示例（已抓取页确认），可借鉴 Router/菜单/集成组织。它们不是一整套 UI 设计系统。
- **再分发条件**：MIT 保留 650 Industries 声明；示例依赖、密钥、品牌、字体与演示图片另核；不整库复制界面。片段复用前检查目录声明。
- **维护快照**：Star **3,768**，`pushed_at` **2026-11-16T11:53:13Z**，`archived=false`；来源 GitHub REST。
- **来源**：[仓库](https://github.com/expo/examples)｜[README](https://raw.githubusercontent.com/expo/examples/master/README.md)｜[LICENSE](https://raw.githubusercontent.com/expo/examples/master/LICENSE)。
- **整合建议（P2）**：架构/集成参考，链接回 GitHub；不作为标准模板资产或令牌来源。

#### 24) Flutter Samples

- **类型**：模板库/示例库；**网址/仓库**：[flutter/samples](https://github.com/flutter/samples)。
- **许可证**：**逐文件混合许可**。GitHub API 识别 `NOASSERTION`；根 LICENSE 原文长达约 17 KB，除 BSD-3-Clause 风格 Chromium 条款外，还含其他字体许可（如 Rosetta 字样条款）与 Apache-2.0 等。不能笼统标为单个 BSD。
- **平台**：Flutter 示例覆盖 Android/iOS/Web/桌面，按示例而异。
- **令牌格式**：Dart 主题/样式代码示例，非统一 DTCG。
- **可复用内容**：官方 README 索引并实际核实：**cupertino_gallery、material_3_demo、platform_design、form_app、navigation_and_routing、compass_app、veggie_seasons**。其中 `platform_design` 强调在 Android/iOS 遵循不同设计模式同时最大化代码复用；`material_3_demo` 展示 Material 3；`form_app` 与 `navigation_and_routing` 可作表单/导航模式参考。
- **再分发条件**：不批量复制源码、字体、插画或示例数据；若复用任何文件需逐目录/文件核对并保留适用声明。混合文本使该库不适合作为一键导入的公开模板来源。
- **维护快照**：Star **19,294**，`pushed_at` **2026-12-07T20:04:01Z**，`archived=false`；来源 GitHub REST、README、LICENSE 原文。README 还提到目前通常不新增 samples，以修复/改进为主。
- **来源**：[仓库](https://github.com/flutter/samples)｜[README（示例索引）](https://raw.githubusercontent.com/flutter/samples/main/README.md)｜[LICENSE 原文（混合）](https://raw.githubusercontent.com/flutter/samples/main/LICENSE)。
- **整合建议（P2）**：只吸收模式，特别用于“一套任务、两套平台惯用式”的原创模板；所有视觉/代码重新设计，不纳入批量素材白名单。

#### 25) Ionic Starter Templates

- **类型**：模板库/入门套件；**网址/仓库**：[ionic-team/starters](https://github.com/ionic-team/starters)。
- **许可证**：MIT（LICENSE，Copyright 2017 Ionic）；保留声明；starter 的 Ionic 商标、图标/主题资源与第三方包另核。
- **平台**：README 列 Angular、React、Vue 及 legacy 模板；本检查重点为 modern `react-vite/official`，经 Ionic/Capacitor 可到 iOS/Android/Web/PWA。
- **令牌格式**：starter 内 CSS/SCSS 主题变量、TSX/Vue 模板与配置；非 DTCG。
- **可复用内容**：从当前 `main` 归档实际检查，`react-vite/official` 有 **blank、list、sidemenu、tabs**：
  - `blank`：最小单页起步；
  - `list`：`Home` 列表 → `ViewMessage` 详情，天然对应 **list-detail**；
  - `sidemenu`：侧栏导航壳；
  - `tabs`：`Tab1/Tab2/Tab3` 多标签导航壳，对应 **home tabs**。
- **再分发条件**：MIT 保留版权/许可；不要复制 Ionicons/品牌 Logo/整套主题，不把 starter 直接当 Hub 原创模板。仅借信息架构与导航壳思想。
- **维护快照**：Star **483**，`pushed_at` **2026-12-15T09:37:29Z**，`archived=false`；来源 GitHub REST、codeload main 归档目录实测。
- **来源**：[仓库](https://github.com/ionic-team/starters)｜[README（starter 矩阵）](https://raw.githubusercontent.com/ionic-team/starters/main/README.md)｜[LICENSE](https://raw.githubusercontent.com/ionic-team/starters/main/LICENSE)｜[react-vite/official](https://github.com/ionic-team/starters/tree/main/react-vite/official)。
- **整合建议（P2）**：作为导航类模板 recipe 的 MIT 清晰参考；主推 **home tabs、list-detail、settings/侧栏导航**三类原创模式。legacy Ionic1/AngularJS starter 不纳入参考。

#### 26) React Native Template Obytes

- **类型**：模板库/入门套件；**网址/仓库**：[starter.obytes.com](https://starter.obytes.com)｜[obytes/react-native-template-obytes](https://github.com/obytes/react-native-template-obytes)。
- **许可证**：MIT（LICENSE，Copyright 2021 Obytes）；保留声明。第三方依赖、Expo 服务、NativeWind/Tailwind 配置、示例品牌/图片另核。
- **平台**：React Native/Expo（TypeScript、Expo Router、NativeWind/TailwindCSS、Zustand、MMKV、React Query、TanStack Form 等，README 说明）；Android/iOS/Web 随 Expo 支持范围。
- **令牌格式**：TypeScript/NativeWind/Tailwind 配置与样式对象；非 DTCG。
- **可复用内容**：从当前 `master` 归档实测存在：
  - `src/app/onboarding.tsx` 与 `src/features/onboarding/`（含 `onboarding-screen.tsx`、`cover.tsx`）；
  - `src/app/login.tsx` 与 `src/features/auth/`（`login-screen.tsx`、`login-form.tsx`、`use-auth-store.tsx`），README 说明使用 Zustand + MMKV 持久化 auth；
  - `src/app/(app)/index.tsx` 主入口、`src/app/(app)/settings.tsx` 与 `src/features/settings/`（`settings-screen.tsx`、`theme-item.tsx`、`language-item.tsx`）。
  - 可抽象 **onboarding → login → 主界面 → settings** 的流程门槛、路由分组、按 feature 分层、主题/语言设置模式。
- **再分发条件**：MIT 根仓保留 Obytes 声明；不复制 Obytes 品牌、封面、截图、Logo、演示图片或整屏代码。Hub 只把其流程作为参考并重新实现，不暗示 Obytes 合作/背书。
- **维护快照**：Star **4,394**，`pushed_at` **2026-10-08T18:10:32Z**，`archived=false`；来源 GitHub REST、codeload master 归档实测。
- **来源**：[仓库](https://github.com/obytes/react-native-template-obytes)｜[README（特性/Auth/主题等）](https://raw.githubusercontent.com/obytes/react-native-template-obytes/master/README.md)｜[LICENSE](https://raw.githubusercontent.com/obytes/react-native-template-obytes/master/LICENSE)｜[src/app 目录](https://github.com/obytes/react-native-template-obytes/tree/master/src/app)。
- **整合建议（P1，仅模式）**：最值得借鉴的 RN 入门流程结构；适合支撑 Hub 原创 onboarding、sign-in、settings 模板。未核实 starter/Expo 对 RNOH 的兼容性，不要承诺一键鸿蒙运行。

## 4. HarmonyOS / OpenHarmony 适配核验矩阵

> 核验标准：上游官方目标平台、官方文档声明、可检查的适配仓库/产物。下表把“上游支持”“独立社区适配”“未核实”分开；不把 WebView 可承载等同于原生适配。

| 技术/项目 | 可验证证据（本次抓取） | 结论 | 重要限制 |
|---|---|---|---|
| **Flutter 上游** | GitHub 元数据/官方仓库为 Android/iOS/Web/桌面等；未见 OpenHarmony 官方目标 | 上游不把 OpenHarmony 作为官方目标 | 不能写“Flutter 官方支持鸿蒙” |
| **Flutter → CPF-Flutter** | 迁移后 README：OpenHarmony 适配版本，独立社区 CPF-Flutter 维护，当前版本线对齐 3.27/3.35/3.41；2026-09-30 产物列表；迁移 Wiki：2026-01 SIG 成立、旧仓不再维护、旧地址自动重定向；仓库含 `flutter build hap` 命令 | **可验证的独立社区适配**，适用 OpenHarmony/鸿蒙化 | 需专用 SDK/分支；旧 Gitee 数据陈旧；非 Google 官方/背书；插件兼容需另验 |
| **React Native 上游** | 官方定位为使用 React 构建原生应用，平台为 Android/iOS 等；未见 OpenHarmony 上游官方目标 | 上游不把 OpenHarmony 作为官方目标 | 不能把 RNOH 视为 RN 核心原生承诺 |
| **React Native → RNOH** | AtomGit `CPF-RN/ohos_react_native` 页面（`0.86-main`）、README 明确为 React Native 添加 OpenHarmony 支持；MIT LICENSE；npm `@react-native-oh/react-native-harmony@0.86.2`；华为开发者论坛发布 RNOH 0.86 | **可验证的 OpenHarmony 适配层（独立社区/生态项目）** | 生产稳定版口径有 README 0.82-stable vs npm/论坛 0.86 的时差；原生模块与三方库需逐个适配 |
| **Expo** | README 明确平台 Android/iOS/Web；EAS 等托管服务 | 未核实官方 HarmonyOS/OpenHarmony 支持 | RNOH 存在不能外推 Expo Go、SDK 模块或 Obytes starter 可运行 |
| **uni-app / uni-app x** | 官方文档 HBuilderX 4.24+ 支持运行到鸿蒙；仅 Vue3、不支持 Vue2/plus；API 12+；更新工具链对 DevEco/SDK 有额外要求 | **官方文档明确适配 HarmonyOS** | 需要 HBuilderX/DevEco，有路径长度、模拟器、签名等限定；nvue 渲染有差异 |
| **Taro** | 官方文档 HarmonyOS 章节：v4.1.0+ 支持；官方仓库有 `taro-platform-harmony`、`-harmony-cpp`、`-harmony-hybrid` 等包源码；另有 Harmony-CPP 文档 | **官方仓库/文档明确适配 HarmonyOS** | ets/hybrid/cpp 模式能力不同；根 MIT 不覆盖所有插件/组件库；需按项目技术选型验证 |
| **KuiklyUI** | 官方 README：已支持 HarmonyOS，HarmonyOS Next 5.0.0(12)+；有 `core-render-ohos`/`ohosApp`；自定义许可 | **官方 README 明确支持 HarmonyOS** | 非标准开源许可；动态代码加载/热更新相关修改受限；不宜代码级接入 Hub |
| **Ionic Framework** | 官方文档/仓库主题为 iOS、Android、Web/PWA；未取得官方 HarmonyOS 目标 | 未核实官方适配 | 可通过 WebView/ArkWeb 跑 Web 应用是通用技术可能性，不等于官方验证/兼容承诺 |
| **Ant Design Mobile / Vant / Arco Mobile / Material Web** | 均定位移动 Web/React/Vue/H5/Web Components；未取得官方 HarmonyOS 原生目标 | 未核实官方原生适配 | 可记录为 Web 技术栈潜在承载；若在鸿蒙 Web 容器测试，应写明自测而非官方支持 |
| **NutUI 主仓 / TDesign Mobile** | NutUI 主仓是多端小程序/Vue，TDesign Mobile 为 Vue/React/小程序；未取得各自官方原生鸿蒙组件包。NutUI：JD Cloud 开发者文章检索摘要称用于鸿蒙项目，但本次仅取得标题，未取全文；TDesign Uniapp 第三方插件不在官方仓核验范围 | 仅作生态线索，**不计为已证实官方原生适配** | 即使经 Taro/uni-app 可能能运行，具体组件/样式也须实测；不将组件库许可延伸至运行时 |

**建议的目录字段**：`upstreamSupport`（官方目标含哪些）、`harmonyEvidence`（`none-verified` / `community-fork` / `official-fork` / `official-target`）、`evidenceUrl`、`requiresForkOrSDK`、`verifiedDate`、`caveats`。Flutter 应记 `upstream` 不含 OH、但关联 `cpf-flutter`；RN 同理关联 `rnoh`；Expo 不继承 RNOH 结论。

## 5. 真正适合集成的开放令牌数据与设计引擎能力

### 5.1 开放令牌输入分层

| 层级 | 来源 | 开放程度/许可 | 格式与接入方式 | 建议 |
|---|---|---|---|---|
| A：可直接快照 | **Material Web** | Apache-2.0 清晰；维护模式/versions 易变 | `tokens/` CSS 变量层级与 SCSS，需解析 `var()`、主题与单位；固定版本/commit | 首选默认预设和令牌映射基准 |
| A：可直接适配 | **TDesign Mobile / tdesign-common** | MIT 多仓与 common 明确 | Less `_variables.less`/`_var.less` + CSS Variables `--td-*` + `theme/_dark.less`；主题生成器导出 CSS | 首选中文本地化移动令牌来源；固定 commit |
| A：算法生成 | **Material Color Utilities / Theme Builder** | Apache-2.0 代码/仓库 | 库 API/主题输出，不是静态 DTCG；Hub 适配为 DTCG color tokens | 首选主题生成引擎，支持 seed/contrast/dark |
| A：用户自有 DTCG | **Tokens Studio DTCG 导出 / Penpot DTCG JSON/ZIP / Style Dictionary 输入** | 工具仓库分别 MIT / MPL-2.0 / Apache-2.0；输入令牌归用户项目 | 直接导入 DTCG；Penpot 额外 sets/themes、表达式；Tokens Studio legacy 可选 sd-transforms | 构成 Hub 通用导入层，勿附带第三方未授权令牌集 |
| B：有价值但需确认 | **Arco Mobile JSON** | **MIT vs ISC 冲突未解** | 392 KB 细粒度 token 元数据，含构建期表达式、非 DTCG | 内部研究/参考结构，法务澄清前不公开发布 |
| B：二级 CSS 变量池 | **Ant Design Mobile、Vant、NutUI（主仓）、Ionic** | MIT（各自声明） | 运行时 `--adm-*`、`--van-*`、`--nut-*`、`--ion-*` 等，组件级多、无 DTCG | 仅按需从冻结版本抽取，支持已有项目迁移；不是首批核心令牌数据 |
| C：非令牌数据 | Flutter/RN/Expo/模板库、Kuikly/Taro/uni-app | 见逐项 | 代码主题对象/样式/框架配置 | 不进令牌数据集；只用于运行目标或模式参考 |

### 5.2 推荐的 Hub 令牌导入与编译管线（原创实现）

1. **输入适配器**：`DTCG JSON`（Tokens Studio 导出、Penpot 导出）、`Penpot multi-file ZIP/目录`、可选 `CSS Variables/Less`（Material Web、TDesign、AntD/Vant/NutUI/Ionic）、可选生成器 `seed/contrast`（Material Color Utilities）。每个适配器带名称、版本、许可、来源 URL/commit、抓取哈希。
2. **归一化**：统一为 DTCG 类型（color/dimension/fontFamily/fontWeight/typography/radius/shadow/motion 等）与 Hub 语义槽位；解析别名和 `var()` 回退；颜色处理 sRGB/HCT 等空间，尺寸处理 px/rem/pt/单位；对循环、缺失引用、复合类型差异发出显式 warning 而非静默丢弃。
3. **主题与集合模型**：借鉴 Penpot 的 sets/themes/theme groups 与 TDesign/Vant 的覆盖顺序，采用确定性的优先级；Material 的 reference→system→component 保留为层级元数据。暗色不是简单反色，需单独验证角色与对比度。
4. **编译输出**：首选 Style Dictionary 5.8.0（Apache-2.0）作为后端或兼容实现，输出 CSS/SCSS/JS/TS/Android/iOS 等目标；每次编译记录 DTCG 输入哈希、配置、依赖版本、告警和产物；不把任意库的组件 CSS 当通用令牌直接注入模板。
5. **原创模板消费**：模板只引用 Hub 语义令牌，不写死 Material/TDesign 颜色或类名；Material/TDesign 只作为可选预设或导入来源。对外展示来源/许可信息，允许用户完全替换为自身品牌。

**不宜做的三件事**：① 把 Flutter/RN 主题对象或 Vant 等运行时组件变量包装成“W3C 标准令牌文件”；② 宣称引入 Arco MIT 就无需处理 npm ISC；③ 把 Material Web versions 自动生成文件直接作为长期不锁版本的稳定 API。

## 6. Design Hub 原创模板目录与借鉴边界

### 6.1 十二个原创模板 recipe

| # | 模板 ID / 名称 | 核心模式（Hub 原创规格） | 借鉴来源 | 避免照搬的边界 |
|---:|---|---|---|---|
| 1 | `onboarding-value-steps` 新用户上手三步曲 | 1 价值主张→2–3 能力页→开始使用；可跳过且记住完成；进度双编码/读屏；减弱动效 | Obytes（已核实 onboarding 路由/feature）、Flutter 触控与自适应 | 不复制 Obytes cover 插画/文案/代码、不借用其品牌名 |
| 2 | `sign-in-otp-accessible` 登录/验证码与密码 | 手机号/邮箱+OTP 或密码；清晰 label/autofill；倒计时/loading/就近错误/状态恢复；第三方登录中性占位 | Obytes auth 流程分层、AntD/Vant/NutUI 表单反馈 | 不搬任何厂商登录页、第三方品牌按钮、插画 |
| 3 | `home-bottom-tabs` 首页底部标签导航 | 3–5 顶层目的地；每 tab 独立返回栈；图标+标签、选中不只靠色；安全区/字体缩放/首屏骨架 | Ionic `react-vite/official/tabs`、Flutter、TDesign/Material Web 原则 | 不复制 Ionicons/图标/标签栏样式代码，不沿用 starter 页面 |
| 4 | `list-detail-adaptive` 可筛选列表→详情 | 窄屏 push 全屏、宽屏可双栏；项含标题/摘要/状态/时间；搜索/筛选可清除；保留滚动；失败局部重试 | Ionic `list` 的 Home→ViewMessage、Flutter navigation、TDesign/Arco 变量组织 | 不复制示例消息数据、图标或页面布局坐标；Hub 自定密度/断点 |
| 5 | `settings-account` 设置中心 | 账号→通用（主题/语言/通知）→隐私安全→关于；chevron/switch/value 三类 affordance；破坏性操作确认；读屏名称/状态 | Obytes `settings.tsx`/theme-item 组织、Vant/Material Web | 不复制 Obytes settings 界面/品牌、Vant 单元格代码或图标 |
| 6 | `bottom-sheet-actions` 底部动作面板 | 遮罩/拖拽/可点按关闭；标题+说明+主次/取消/危险动作分层；安全区/键盘/焦点陷阱/返回触发点 | Arco Context/action sheet 模式、Flutter Cupertino modal、Vant/Material Web | 仅交互范式；手柄/圆角/曲线用 Hub 令牌原创，不复制 Arco/Flutter 代码/截图 |
| 7 | `checkout-steps` 移动结账台 | 地址→商品→明细→支付→吸底 CTA；覆盖优惠码校验/库存变化/重复提交/结果页；等宽数字/错误摘要 | AntD/Vant/NutUI 移动商务组件模式、Material 状态层级 | 不使用真实支付/钱包品牌、商品图片、价格；视觉/中性占位全部原创 |
| 8 | `feedback-inline-transient` 加载/轻提示/校验 | 按钮 loading 与 skeleton 分工；toast 非阻塞/banner 持续/dialog 阻塞决策；不堆叠；错误给下一步；live region/减弱动效 | Material Web、Flutter、TDesign、Vant | 吸收反馈分层与状态规范，文案/尺寸/动效/配色原创，不搬图标字体/插画 |
| 9 | `empty-error-recovery` 空/错误/无权限态 | 空=解释+创建；错误=范围+重试；无权限=所需权限+安全替代；区分首次/筛选/离线/部分失败；保留用户输入；统一原创插画 slot | Material Web、TDesign/Arco Empty/Result 状态清单、Flutter | 不复用组件库内置插画、品牌角色、示例文案 |
| 10 | `forms-validation-keyboard` 跨端表单与校验 | 持久 label/类型/autofill/清除；onBlur/提交校验；错误与控件语义关联；错误摘要跳转首错；键盘避让/焦点滚动/防连点 | AntD/NutUI 表单思路、Flutter `form_app`、Obytes/TDesign | 所有示例数据/控件造型原创，不用真实个人信息或第三方表单模板代码 |
| 11 | `adaptive-platform-idiom` 一套任务两套平台惯用式 | 共享内容模型/语义令牌；iOS Cupertino 式导航/选择器/转场，Android Material 3 形态；平台层只覆盖排版/图标/触控反馈；HarmonyOS 另列构建目标 | Flutter `platform_design`/Material 3、Ionic 平台样式、Flutter Samples 索引 | 不复制 Apple/Google 专有图标字体、系统截图；不宣称 HarmonyOS 与 iOS/Android 原生控件等价 |
| 12 | `theme-brand-studio` 品牌与主题工作台 | seed 品牌色→Light/Dark/高对比角色→编辑语义槽位→组件样例（default/pressed/focus/disabled/error）→导出 DTCG/CSS/RN 与对比度告警/来源许可 | Material Color Utilities/Theme Builder、Material Web、TDesign、Ionic | 不复制 Theme Builder UI、Material 品牌素材、字体；布局与命名原创 |

### 6.2 原创边界（必须写入模板元数据）

- **只借四类抽象**：信息架构/流程顺序（如 onboarding→login→home→settings）、状态模型（loading/empty/error/retry/success）、无障碍与交互原则、令牌/主题的引用关系。
- **不搬七类表达**：屏幕截图/像素级布局、插画/图标字体/Logo/品牌封面、原文案/示例消息数据、字体文件、原生源码片段、starter 名称作为 Hub 模板名、第三方商标或支付品牌。
- **出处标注**：每个模板在内部元数据记录 `references`（如 `obytes-rn-starter`、`ionic-starters`）和借鉴的抽象，不表示来源方与 Hub 合作或背书；公开目录使用 Hub 自有的中性模板名。
- **实现方式**：原型/规格由 Hub 自有令牌、组件和原创示例数据重新绘制；素材采用原创几何/线稿或记录明确开放许可的图标库（如使用 Material Symbols/Icons 需另核 Apache-2.0 与字体/图标条款，不随本报告一并打包）。参考的 MIT 代码如确有需要须单独评审并保留声明，默认不复制。
- **跨端一致性**：模板以语义槽位而非具体色值写规格；Android/iOS 自适应模板采用双平台惯用式，其他目标（H5/小程序/HarmonyOS）在能力矩阵中标注支持级别与已知限制。

## 7. 许可与再分发风险清单

| ID | 等级 | 对象 | 发现与证据 | 必做动作 |
|---|---|---|---|---|
| R1 | 高（发布阻断） | Arco Mobile | 仓库 LICENSE=MIT；npm 与子包 package.json=ISC | 不进入公开可下载令牌包；上游/法务确认前只内部评估，保留两处证据 |
| R2 | 高（若改造动态交付） | KuiklyUI | 自定义许可禁止未经书面同意为增加/启用动态代码加载或热更新而修改/扩展/衍生 | 仅目录/证据登记，不复制代码模板；任何动态交付改造法务前置 |
| R3 | 中–高（批量抓取） | Flutter Samples | API NOASSERTION；根 LICENSE 混合 Chromium BSD 风格、字体、Apache 等 | 不当单一 BSD 仓库整库复用；只学模式；若用文件逐项核验，排除未授权素材 |
| R4 | 中（混合声明） | Taro | 根 MIT + Stencil/WeUI/intersection-observer 等声明；API NOASSERTION | 只在矩阵引用；如复制源码目录保留对应声明并履行 Apache 等义务 |
| R5 | 中（元数据漂移） | CPF-Flutter | 旧 Gitee API BSD-3-Clause-Clear 且 2025-05 后未更新；新仓 LICENSE 原文 BSD-3 风格、社区声明独立 | 以迁移后 CPF-Flutter 仓库/分支为准，保留迁移公告；不误称 Google 官方支持 |
| R6 | 中–高（许可未明） | NutUI React 兄弟仓 | `jdf2e/nutui-react` API license=null、常见根 LICENSE 未检出，主仓 MIT 不能自动延伸 | 仅纳入主仓 Vue 候选；React 版未明确前不入目录/模板/代码再分发 |
| R7 | 中（服务边界） | Tokens Studio / Expo | 插件仓 MIT 但 Pro/Studio 云服务另审；Expo MIT 但部分依赖 BSD 等、EAS 是托管服务 | 只使用明确开源部分和用户数据；BOM 标出服务/付费功能另审，不嵌入未授权付费模板 |
| R8 | 中（copyleft） | Penpot | MPL-2.0 文件级 copyleft；导出用户令牌≠Penpot 源码 | 优先文件/独立插件边界，不粘源码进闭源核心；修改/分发先过法务 |
| R9 | 中（归属/商标） | Apache/BSD/MIT 项目整体 | 须保留许可/版权/NOTICE、标注修改（Apache）；许可不授予 Google、Tencent、Huawei、DCloud、Ionic 等商标/Logo/字体/插画/背书 | 建第三方声明清单（名称、版本/commit、URL、许可、用途、是否修改），随包附 LICENSE/NOTICE；名称只事实性指称 |
| R10 | 低–中（素材/输出） | Obytes、Expo Examples、Ionic starters、Flutter | 根代码许可不自动覆盖 starter 品牌、截图、插画、字体、第三方 SDK；Cupertino 非 Apple 授权 | Hub 模板全部原创重画、原创文案/数据/图形；真实品牌素材由用户提供授权或使用单独记录许可的素材库 |

### 7.1 许可合规操作清单

- **入库元数据**：每个采用源记录 `name`、`repo`、`license`、`licenseEvidenceUrl`、`versionOrCommit`、`retrievedAt`、`modified`、`localPath`；对 Arco 这种冲突值同时记两个并标 `blocked`。
- **随包分发**：保留原 LICENSE 文本与版权声明；Apache-2.0 项目检查 NOTICE 与修改文件提示；MPL 只走边界集成；自定义许可（KuiklyUI）需独立审查。
- **快照与更新**：令牌源固定 npm 版本或 git commit（Material Web 特别注意 versions 自动生成警告；TDesign 需固定 common 子模块提交）；重新抓取时生成差异与新增第三方声明清单。
- **禁止盲抓**：不把组件库演示站素材、starter 截图/封面、Figma 社区付费文件、npm 包未授权主题、字体/图标字体包自动纳入 Hub。许可宽松不等于可冒充官方或暗示合作。

## 8. 落地建议与分期

1. **第一阶段（P0，令牌底座）**：定义 Hub DTCG/语义槽位契约；接入 Style Dictionary 作为编译后端；实现 Material Web 固定快照导入器、Material Color Utilities 生成器、TDesign Mobile/common Less/CSS 变量适配器。产出带来源/许可/版本的可重复令牌集与 CSS/RN 输出。
2. **第二阶段（P1，开放交换与模板）**：支持 Tokens Studio DTCG 与 Penpot JSON/ZIP 往返；制作 12 个原创模板中的高频 5 个（onboarding、sign-in、home tabs、list-detail、settings），样式全部由 Hub 令牌驱动；完成 Obytes/Ionic/Flutter Samples 的模式出处记录而不复制素材。
3. **第三阶段（P2，扩展与跨端验证）**：完善其余模板（bottom sheet、checkout、feedback、empty/error、forms、adaptive、theme studio）；增加 AntD/Vant/NutUI/Ionic 的显式二级适配器（按需）；在独立样例工程验证 Material Web→Style Dictionary 输出到 Android/iOS/RN/H5 的映射，并记录 HarmonyOS 仅通过 CPF-Flutter、RNOH、uni-app、Taro 等实际适配链路验证的结果。
4. **持续治理**：将 Arco、NutUI React、KuiklyUI、Flutter Samples、Penpot 列入定期法务/维护复核；追踪 Material Web 维护者状态与 CPF/RNOH 版本口径；Star 仅作活跃度参考，不进入质量评分或授权判断。

## 9. 机读数据说明

配套 `research/oss.json` 使用以下结构：

- `generatedAt`：快照时间。
- `projects[]`：每项含 `id`、`name`、`type`、`url`、`repo`、`license`、`platforms[]`、`tokenFormats[]`、`reusable[]`、`redistribution`、`maintenance{}`、`sources[]`、`integration{}`。其中 `maintenance` 区分 `checkedAt`、`source`、`stars`、`lastPushAt`/`repoUpdatedAt`、`archived`、`latestNpmVersion` 等，不把 `updated_at` 写成最后提交。
- `portableTokenSets[]`：4 组开放令牌输入候选（含许可与格式限制）。
- `templateIdeas[]`：12 个原创模板 recipe、模式、参考项目与禁止照搬边界。
- `recommendations[]`：按优先级排列的整合建议。
- `licenseRisks[]`：风险等级、涉及项目、发现证据与必做动作。

**最终口径**：首要整合 **Style Dictionary + Material Web CSS Tokens + Material Color Utilities + TDesign Mobile/common**，以 **DTCG** 统一交换 Tokens Studio/Penpot 的用户自有令牌；模板只借鉴 MIT 清晰的流程/导航模式并原创重画。HarmonyOS 能力必须按经核验的上游/社区链路分别标注，不扩大承诺。
