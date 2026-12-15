# Changelog

本项目采用 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 的结构，版本号遵循语义化版本。更早版本见 Git 历史；本地每次发布的同步审计记录保存在 `~/.dsh/design-hub/upgrade-log.jsonl`。

## [2.32.0] - 2026-12-15

### Added

- `design_mobile` 新增 `scaffold` 动作：`sign-in` 与 `checkout` × iOS / Android / HarmonyOS 共 6 个自包含、可交互的 HTML 样板，直接由当前平台令牌包生成（支持 `brand` 覆盖）。返回完整 `html`、`filename`、交互 `features` 与下一步提示，可交给 `design_prototype` 保存预览。
- 新增检入模板 `templates/mobile/*.html`（6 个，逐字节由生成器同步）与 `npm run build:templates`；npm 包包含生成器、脚本与模板。
- 登录样板：密码/验证码切换（含键盘方向键）、邮箱/手机号与密码/验证码校验、密码显隐、发送验证码倒计时、加载与成功状态、焦点管理、深浅色与 reduced-motion。
- 结算样板：配送/自提切换、地址切换、商品数量步进、时段与支付方式单选（含已约满禁用）、小计/配送费/满减/合计实时联动、加载、成功与离线错误重试。
- 新增 `scripts/mobile-scaffold-acceptance.mjs`：通过 Chrome DevTools Protocol 驱动真实浏览器回归，当前 6 个样板共 93 项通过；覆盖触控目标尺寸、320px 无横向溢出、键盘 Tab 顺序、深浅色、reduced-motion、表单错误与成功状态、结算金额联动和离线重试。
- 新增 `tests/mobile-scaffold.test.mjs`（148 项静态契约）与 `docs/mobile-scaffolds.md`（用法、交互、平台映射、验证结果与边界；附 8 张由真实浏览器生成的原型截图）。
- 6 个 HTML 样板已保存为验收项目的 Prototype 修订并完成 gate QA：6/6 `design_validate` 零 error；Android 100 分，iOS 90 分，HarmonyOS 95 分；两类 warning 例外已登记 design context。

### Fixed

- `lib/evidence.js` 支持独立的 `chrome-headless-shell`：不传其不兼容的 `--headless=new`，补 `--no-sandbox`；临时页面与浏览器 profile 放进项目 `.design-hub/evidence/.capture-*`，避免 Windows 下 Chrome 网络沙箱对系统 Temp 的写入拒绝。`tests/evidence.test.mjs` 改用工作区内临时目录，在配置 headless shell 时 5 项检查全部通过。
- `node scripts/verify.mjs --browser`（`DSH_DESIGN_BROWSER` 指向独立 headless shell）现为 30 通过、1 个视频帧环境跳过、0 失败；默认 `verify` 仍显式跳过浏览器证据测试。

### Changed

- 更新 README、移动调研报告、design-mobile 技能与维护手册，补充 scaffold 用法、截图环境配置与更新模板的再生成流程。
- 明确边界：HTML 样板是本地演示起点，不是生产认证/支付或原生 App；未做真机/WebView 与读屏软件人工验收；iOS Swift 真实编译继续按决定跳过。

## [2.31.1] - 2026-12-15

### Fixed

- 修复 Android XML 与 HarmonyOS ArkTS/`color.json` 的颜色通道顺序：在原生导出边界把 DTCG/CSS 的 RGBA `#RRGGBBAA` 转为 Android/ArkUI 要求的 ARGB `#AARRGGBB`。含 alpha 的令牌（如 HarmonyOS `font_primary #000000E5`）现在导出为 `#E5000000`，不再被原生端静默解释成透明度为 00 的错误颜色；DTCG/CSS/Swift 仍保持并注明 RGBA 顺序。
- 修复严格 ArkTS 不接受旧 `DesignTokens.ets` 的问题：移除不支持的 `as const` 与未类型化对象字面量，改为显式接口与类型注解导出 `designTokens`。真实 HarmonyOS `hvigor assembleHap` 编译通过。
- 修复 ArkTS 键名丢失成员大小写的问题（如 `fgMuted`、`onBrand`、`typeTitleLarge`、`level1`），并保持 `designTokens.color/text/space/radius/touch` 访问方式不变。

### Added

- 新增 `scripts/native-acceptance.mjs` 与 `npm run test:native`：自动生成三端导出物并在本机工具链可用时执行 Android `aapt2` 资源编译链接、HarmonyOS `hvigor` 严格 ArkTS/资源/HAP 构建、Swift `swiftc` 编译；缺失工具链会明确 SKIP。
- 新增 `docs/acceptance-2026-12-15.md`，记录 Web「移动规范」页真实点检与原生编译验收结果。Android 三套资源（115/63/63 个 `pilot_*` 符号）均完成 compile+link；HarmonyOS 生成未签名 HAP 并通过 BUILD SUCCESSFUL；Swift 因本机无 `swiftc` 跳过真实编译并保留结构检查。
- 移动测试新增原生 ARGB、严格 ArkTS 接口与 Swift 标识符回归断言，`tests/mobile.test.mjs` 现为 156 项检查。

### Changed

- 更新 README、移动调研报告与维护手册中的原生格式约定、重新加载方法和可选原生验收步骤。

## [2.31.0] - 2026-12-15

### Added

- 新增 `design_mobile` 工具、CLI 别名 `mobile` 与只读 HTTP 接口 `/design-hub/mobile`，并在 Web 面板新增「移动规范」页。
- 新增 iOS（Apple HIG）、Android（Material 3 / Expressive）、HarmonyOS（HarmonyOS Design / ArkUI）三端整理数据：共 241 项令牌（63 / 115 / 63）、86 条交互规则与 152 个来源链接；每项令牌保留 `sourceIds` 和 `official` / `official-source` / `adapter` 证据状态。
- 新增 8 个原创移动交互模板：`onboarding`、`sign-in`、`home-tabs`、`list-detail`、`settings`、`bottom-sheet`、`checkout`、`feedback-states`；支持按平台解析令牌、三端适配说明与验收。
- 新增移动令牌导出：完整 DTCG JSON、CSS 变量、Swift 常量、Android XML（含 `values-night`）、HarmonyOS ArkTS 与 `color.json` 深浅色资源；同时返回可直接交给 `design_export` 的 12 语义槽 `tokens/dark`。
- 新增 `design-mobile` 全局技能（运行时 + 便携 Markdown）、`design_plan` 的 `platformId` 平台优先选型及平台化无障碍/响应式/模板下一步。
- 设计目录新增 `ios`、`harmonyos` 系统记录，并新增 SwiftUI、UIKit、Flutter Cupertino、Jetpack Compose Material 3、Material Theme Builder、Material Color Utilities、ArkUI、DevEco Studio、ArkUI-X 等设计引擎；`material3` 条目补充 Compose / 主题引擎信息。
- 新增完整中文调研报告：`docs/mobile-design-research.md` 与 `docs/mobile-research/` 下 iOS、Android、HarmonyOS、跨端开源四份报告和机器可读 JSON。
- 新增 `scripts/verify.mjs`、`scripts/release.mjs`、`docs/MAINTENANCE.md` 与 npm scripts，建立版本同步、确定性测试、双远端推送和本地升级日志的发布流程。
- 新增 `tests/mobile.test.mjs`（147 项检查），并扩展 plan、skills、routes、client 测试覆盖平台化移动能力。

### Changed

- 合并 `origin/main` 的最新脱敏与运行治理改动（ComfyUI run preflight/queue/retry/lock/snapshot/risk gate、workflow 修订、provenance compare、model registry 等），保留其 `engines.dsh` 放宽后的兼容范围；发布说明、技能与文档不包含个人用户名或凭据。
- 令牌/目录总数更新为 21 个设计系统 × 22 个设计引擎；技能 10 个、工具 20 个。
- 文档与技能包同步移动规范入口、版本与维护说明；`package.json` 打包清单加入移动模块、CHANGELOG、docs 与维护脚本。
- 视频帧测试在 ffmpeg 或视频夹具缺失时显式跳过；浏览器截图测试支持 `DSH_DESIGN_SKIP_BROWSER_TESTS=1`，发布校验默认跳过该环境依赖项并明确列出跳过原因。

### Fixed

- 修复移动端令牌导出的 DTCG 路径冲突与 ArkTS 双重转义：规范嵌套键（`color.fgMuted`、`color.on.brand`、`color.secondarySurface` 等）并存，所有令牌均可被 DTCG 扁平化；ArkTS 输出合法字符串/数值字面量，Swift 标识符保留成员大小写，并新增回归测试。
- 修复技能测试仍按旧数量（8）断言、导致新增 `design-hub-cli` 后基线失败的问题，并将技能断言更新为当前 10 个。
- 修正 `design_plan` 在商业/专有设计系统上的风险提示，使其指向规范、SDK 与素材授权边界，而不是笼统的“席位费用”。

### Evidence & limitations

- 全部数据为 2026-12-15 的官方文档/官方生成源码与公开许可快照；iOS 动态语义色的参考 hex 来自开放实现，不是 Apple 官方固定令牌；Android 动态色只保存 baseline，运行时由 ColorScheme 解析。
- 已明确标注未确认/冲突项：HarmonyOS 页面背景色（U01）使用 adapter 回退，现行浮层阴影数值（U03）未确认；Android Figma Material 3 Kit 许可未确认、不原样再分发；iOS 没有通用固定圆角/间距阶/动效时长/阴影令牌。
- 不包含 Apple、Google、华为的专有字体、图标、截图、Figma Kit、HDS 或 SDK 文件；模板均为原创流程规格。

## [2.30.0] - 2026-12-14

### Baseline

- 接手时的已安装基线：19 个设计系统、13 个设计引擎、12 语义槽、9 个全局技能、19 个工具（含 CLI）与既有工作台/画布/资产/原型/多域审阅能力。
- 之前分支上的两项修复一并保留：可移植 ffmpeg 发现与未发布 unity-hub 适配器桩；DSH 兼容范围提升到 `^0.3.0-rc.2`。
