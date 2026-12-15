# Design Mobile

移动端设计规范与令牌模块：把 iOS（Apple HIG）、Android（Material 3 / Jetpack Compose）、HarmonyOS（ArkUI / HarmonyOS Design）的交互规则、设计引擎与分层令牌接入 Design Hub 的同一套工作流。

> AI 入口：进入设计中心可先 `design_entry({ goal: '移动端 …' })` 一次看到移动模板、流程样板、25 个部件/手势模块与路由；也可直接 `design_mobile({ action: 'list' })`，它会返回三端规范、8 个模板、8 个流程样板与 25 个部件/手势模块（5 类）的清单。

## 何时使用

- 要做 iOS、Android、HarmonyOS 原生或跨端移动界面，需要平台手势、触控区、导航、权限、字体与无障碍规则；
- 需要三端令牌、平台差异对比，或希望把移动令牌包导出为 Swift / Android XML / ArkTS / CSS / DTCG；
- 需要从原创移动模板（引导、登录、首页导航、列表详情、设置、底部弹层、结算、反馈态）开始写 PageSpec。

## 流程

1. 先 `design_context({ action: 'get' })` 继承项目品牌、系统与例外。
2. 发现能力：`design_mobile({ action: 'list' })`；读取平台规范：`design_mobile({ action: 'profile', platformId: 'ios' | 'android' | 'harmonyos' })`。
3. 令牌：
   - 需要完整平台包：`design_mobile({ action: 'tokens', platformId, brand? })`。返回 `tokens` / `dark`（12 语义槽，可直接交给 `design_export`）以及 `mobileTokens`（完整 DTCG 分层令牌包）与 `flat`。品牌色只覆盖浅色 `color.brand`，暗色保留平台基线并需复核对比度。
   - 只要 12 语义槽的现有导出：把返回的 `{ ...tokens, dark }` 交给 `design_export({ tokens, prefix, targets: ['css','json','swift','android'] })`。
   - 需要可落地文件：`design_mobile({ action: 'export', platformId, targets: ['json','css','swift','android','harmony'], prefix })`。
4. 模板：`design_mobile({ action: 'templates' })` 看目录；`design_mobile({ action: 'template', platformId, templateId })` 获取页面、区块、组件、状态、令牌解析与平台适配说明。模板是原创流程规格，不包含专有截图、图标或字体文件。
   需要可运行起点时，用 `design_mobile({ action: 'scaffold', platformId, templateId, brand? })` 生成自包含可交互 HTML 样板，**全部 8 个模板**都可生成（iOS / Android / HarmonyOS 各一份）：`onboarding`（三步引导、跳过、权限准备与完成态）、`sign-in`（密码/验证码、校验、显隐、加载与成功）、`home-tabs`（四 Tab 底栏、会员权益、分类筛选、购物袋角标、再来一单）、`list-detail`（搜索/筛选/空态/收藏联动、详情与返回保留筛选和焦点）、`settings`（深色与通知开关、主题同步、恢复默认）、`bottom-sheet`（规格单选、实时价格、焦点陷阱、Esc/遮罩/取消关闭并回焦、inert 背景）、`checkout`（配送/自提、地址、数量、时段、支付、金额联动、成功与离线重试）、`feedback-states`（加载/空/出错/成功/离线五态、重试恢复、`aria-busy`）。返回 `html` 可直接交给 `design_prototype({ action: 'apply', title, html, projectPath? })`；生成物使用当前平台令牌包，支持深浅色、reduced-motion、44/48px 触控目标与 320px 宽度。`templates/mobile/<templateId>-<platformId>.html` 是 24 个同步检入的默认品牌版本，可用 `node scripts/build-mobile-templates.mjs` 重新生成；全部样板的交互清单、截图与边界见 `docs/mobile-scaffolds.md`。
   需要**零部件与不同交互方式**时，用 `design_mobile({ action: 'components', category?, query? })` 查询 **25 个模块**目录（分类：`input` 输入与操作 / `selection` 选择控件 / `feedback` 反馈与浮层 / `structure` 结构与手势 / `gesture` 手势动作）；`design_mobile({ action: 'component', componentId, platformId })` 获取模块的交互与无障碍说明，并在 `demo.html` 返回该平台独立演示页面；`design_mobile({ action: 'kit', platformId, brand? })` 返回整合全部 25 个模块、可分类筛选的交互部件库 `html`。模块包括 buttons、text-field、search-field、otp-input、slider、segmented-control、checkbox-radio、switch、stepper、rating、toast、alert-dialog、action-sheet、tooltip、progress、tabs、accordion、select-menu、removable-chips、swipe-actions，以及 v2.35 新增的**手势动作**：pull-refresh（真实下拉松手刷新）、drag-sort（握柄拖动或上移/下移按钮排序）、swipe-dismiss（左右滑走卡片或按钮关闭/恢复）、long-press-menu（按住约 650ms 打开原生菜单，更多操作按钮等价）、double-tap-zoom（双击定点放大到 1.8×，显式按钮等价）。全部手势以 Pointer Events 实现并提供不依赖手势的按钮/键盘入口。默认 3 个部件库同步检入为 `templates/mobile/component-kit-<platform>.html`，详见 `docs/mobile-kit.md`。
5. 对比：`design_mobile({ action: 'compare', platformIds: ['ios','android','harmonyos'] })` 用于发现平台差异，**不是**把同一套圆角、字号或触控尺寸硬套三端。
6. 把移动规范接入原有流程：`design_catalog` 中 `ios` / `material3` / `harmonyos` 系统记录可参与 `design_plan({ platformId, ... })` 选型；实现后用 `design_validate` 与 `design_gate` 验收并留存证据。

## 证据与边界

- 令牌的 `status` 区分 `official` / `official-source`（可追溯到官方来源）与 `adapter`（官方没有单一固定令牌时，Design Hub 为 12 语义槽互通提供的可替换基线）。**不要把 adapter 值称为平台强制规定。**
- 安全区、运行时边距等以平台 API 的运行时值为准；数据中的 `layout.*` 规则与未确认项（`unconfirmed`）不得写成固定设备常量。
- 官方文档与品牌资源受各自许可约束；本插件只整合可引用的事实、映射与原创模板，不再分发 Apple、Google、华为的专有字体、图标、截图或 UI Kit 文件。
- 颜色、字体、圆角等生成结果是基线，落地前需替换品牌值并用真实设备/模拟器检查深浅色、大字号、无障碍与平台版本。
- `scaffold` 是可交互 HTML 演示起点，不是生产认证、支付、通知或网络 SDK：账号、验证码、通知开关、订单号、金额与库存都是本地演示数据，引导不会请求真实系统权限；正式接入时必须替换为真实认证、幂等提交、支付与风控逻辑。24 个样板交互由真实浏览器脚本 `scripts/mobile-scaffold-acceptance.mjs` 回归（366 项），但仍需在目标平台 WebView/原生容器与读屏软件下复检。
- 组件与交互模块（`components` / `component` / `kit`）是可复用的语义 HTML/CSS/JS 模式演示，不是 npm 组件包或 React/Vue/ArkUI/Compose/SwiftUI 绑定；原生 `<dialog>` 的顶层模态依赖现代 WebView；指针拖动已在 headless Chromium 验证，但真机触屏、旧 WebView 与读屏软件仍需复检。详见 `docs/mobile-kit.md`。

## 工具

- `design_mobile`：`list` / `profile` / `tokens` / `templates` / `template` / `compare` / `export` / `scaffold` / `components` / `component` / `kit`。
- `design_export`：消费 `design_mobile` 返回的 12 语义槽令牌。
- `design_plan` / `design_catalog`：平台化选型与计划。
- `design_prototype` / `design_evidence` / `design_gate`：原型、证据与验收。
