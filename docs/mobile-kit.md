# 移动组件与交互模块库（Mobile Component & Interaction Kit）

v2.35 在 8 个流程样板之外，提供一套可复用的**零部件与交互方式库**：**25 个原创模块，分为 5 类**（v2.34 的 20 个基础模块 + v2.35 新增「手势动作」5 个），全部基于同一套 `design_mobile` 平台令牌与移动文档外壳。它同时以三种形态交付：

- **整合部件库页面**：`design_mobile({ action: 'kit', platformId })` 返回一个自包含 HTML，内含分类筛选 + 25 个可操作模块；默认版本同步检入为 `templates/mobile/component-kit-<platform>.html`（iOS / Android / HarmonyOS 各一份）。
- **单模块独立演示**：`design_mobile({ action: 'component', componentId, platformId })` 返回该模块的完整交互 + 无障碍说明，并在 `demo.html` 中返回可单独打开/嵌入的页面（25 × 3 = 75 个按需生成）。
- **可查询目录**：`design_mobile({ action: 'components', category?, query? })` 返回 25 个模块的 id、名称、分类、简介、交互与无障碍清单、标签。

## 整合部件库

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-kit/component-kit-ios-initial.png" width="230" alt="iOS 交互部件库初始页面：分类筛选与输入模块卡片"> | <img src="assets/mobile-kit/component-kit-android-initial.png" width="230" alt="Android 交互部件库初始页面：Material 3 配色与按钮组件"> | <img src="assets/mobile-kit/component-kit-harmonyos-initial.png" width="230" alt="HarmonyOS 交互部件库初始页面：蓝色按钮与筛选标签"> |

深色外观：<img src="assets/mobile-kit/component-kit-android-dark.png" width="230" alt="Android 交互部件库深色模式">
ActionSheet 模态操作菜单：<img src="assets/mobile-kit/component-kit-harmonyos-state.png" width="230" alt="HarmonyOS 交互部件库打开的订单操作底部菜单">

## 25 个可交互模块

### 输入与操作（input）

| 按钮 Button | 输入框 TextField | 搜索框 SearchField | 验证码 OTPInput | 滑块 Slider |
| --- | --- | --- | --- | --- |
| <img src="assets/mobile-kit/component-buttons-ios.png" width="175" alt="按钮模块：主按钮、次按钮、文字按钮、禁用与加载按钮"> | <img src="assets/mobile-kit/component-text-field-ios.png" width="175" alt="输入框模块：标签、帮助文字、字符计数、清空与保存校验"> | <img src="assets/mobile-kit/component-search-field-ios.png" width="175" alt="搜索框模块：搜索图标、清空与推荐关键词"> | <img src="assets/mobile-kit/component-otp-input-ios.png" width="175" alt="验证码模块：六个分格输入与验证按钮"> | <img src="assets/mobile-kit/component-slider-ios.png" width="175" alt="滑块模块：预算范围、当前数值输出与原生 range"> |

- **buttons**：主/次/文字/禁用 + 加载按钮；点击发出本地状态消息；加载时 `disabled` + spinner，900ms 后恢复；防重复触发。
- **text-field**：预填输入、0–12 字数计数、清空并回焦、非空必填校验；`label for`、`aria-describedby`、`aria-invalid` 与 `role=alert`。
- **search-field**：输入即时过滤 5 条索引并播报数量；推荐关键词按钮；清空按钮只在非空时出现；`input type=search` + `role=search`。
- **otp-input**：六位数字自动前进、空格退格回退、整段粘贴、填满才启用验证；演示码 `123456`；每位独立 `aria-label` 与 `inputmode=numeric`；窄屏（<380px）自动改为两行三列保持触控尺寸。
- **slider**：原生 `input type=range`，20–80、步长 5，输出与 `aria-valuetext` 同步为 `¥金额`。

### 选择控件（selection）

| 分段控件 SegmentedControl | 复选与单选 Checkbox / Radio | 开关 Switch | 步进器 Stepper | 评分 Rating |
| --- | --- | --- | --- | --- |
| <img src="assets/mobile-kit/component-segmented-control-ios.png" width="175" alt="分段控件模块：舒适、紧凑、大字号三种密度与预览"> | <img src="assets/mobile-kit/component-checkbox-radio-ios.png" width="175" alt="复选框与单选框模块：兴趣分组与使用场景分组"> | <img src="assets/mobile-kit/component-switch-ios.png" width="175" alt="开关模块：自动播放动效与仅 Wi-Fi 下载两个开关"> | <img src="assets/mobile-kit/component-stepper-ios.png" width="175" alt="步进器模块：数量减号、数值 1、加号与小计金额"> | <img src="assets/mobile-kit/component-rating-ios.png" width="175" alt="评分模块：五颗星与满意度文字"> |

- **segmented-control**：舒适 / 紧凑 / 大字号三选一；`data-density` 同步到预览区，实际改变内边距与字号；原生 radio + `fieldset/legend`。
- **checkbox-radio**：多选内容兴趣 + 单选使用场景，摘要实时更新；自绘控件保留原生 input 语义，`focus-visible` 3px 焦点环显示在邻近 `.kit-control` 上。
- **switch**：两项 `role=switch` + `aria-checked`，`aria-labelledby` / `aria-describedby` 关联；开启计数实时更新；开关按钮 56×触控最小高度。
- **stepper**：数量 1–6，小计 = ¥28.00 × 数量；边界按钮禁用；若按钮持有焦点时到达边界，焦点转移到另一按钮。
- **rating**：五颗星可点击、方向键、Home/End；仅当前选中星标 `aria-checked=true`，视觉填充由 `data-filled` 表达；满意度文字实时播报；roving tabindex。

### 反馈与浮层（feedback）

| 轻提示 Toast | 确认对话框 AlertDialog | 操作菜单 ActionSheet | 工具提示 Tooltip | 进度与加载 Progress |
| --- | --- | --- | --- | --- |
| <img src="assets/mobile-kit/component-toast-ios.png" width="175" alt="轻提示模块：加入购物袋与撤销按钮"> | <img src="assets/mobile-kit/component-alert-dialog-ios.png" width="175" alt="确认对话框模块：删除草稿按钮与说明"> | <img src="assets/mobile-kit/component-action-sheet-ios.png" width="175" alt="操作菜单模块：打开操作菜单按钮"> | <img src="assets/mobile-kit/component-tooltip-ios.png" width="175" alt="工具提示模块：什么是灵感积分帮助按钮"> | <img src="assets/mobile-kit/component-progress-ios.png" width="175" alt="进度模块：上传进度 25%、下一阶段与重置"> |

- **toast**：加入购物袋累计件数、撤销回退、约 2.8 秒自动隐藏并禁用撤销；`role=status` + `aria-live=polite` + `aria-atomic`；不抢焦点。
- **alert-dialog**：原生 `dialog.showModal()` 的模态确认；打开聚焦安全的“取消”，确认/取消给出不同本地状态消息，Esc 等同取消；关闭后回调聚焦触发按钮。
- **action-sheet**：原生 `<dialog>` 从底部弹出的订单操作菜单（查看小票 / 再来一单 / 取消订单 / 关闭）；选择后关闭并反馈结果，关闭或 Esc 显示“未执行操作”；原生顶层模态与焦点管理。
- **tooltip**：按钮切换 `role=tooltip` 解释气泡，`aria-describedby`、`aria-expanded`；Esc 隐藏并回焦；不依赖悬停，键盘与触屏可用。
- **progress**：`role=progressbar` + `aria-valuenow`；阶段 25% 上传中 → 50% 处理中 → 75% 即将完成 → 100% 已完成；到 100% 禁用“下一阶段”，重置回 25%。

### 结构与手势（structure）

| 顶部标签页 Tabs | 折叠面板 Accordion | 下拉选择 SelectMenu | 可删除标签 Chips | 滑动操作 SwipeActions |
| --- | --- | --- | --- | --- |
| <img src="assets/mobile-kit/component-tabs-ios.png" width="175" alt="顶部标签页模块：精选、附近、新品"> | <img src="assets/mobile-kit/component-accordion-ios.png" width="175" alt="折叠面板模块：常见问题与展开答案"> | <img src="assets/mobile-kit/component-select-menu-ios.png" width="175" alt="下拉选择模块：排序方式触发按钮与当前值"> | <img src="assets/mobile-kit/component-removable-chips-ios.png" width="175" alt="可删除标签模块：已选兴趣与推荐添加"> | <img src="assets/mobile-kit/component-swipe-actions-ios.png" width="175" alt="滑动操作模块：草稿行、更多操作按钮与无障碍说明"> |

- **tabs**：精选 / 附近 / 新品，点击与 ←/→/Home/End；`tablist` / `tab` / `tabpanel`、`aria-controls` / `aria-labelledby`、`aria-selected`、roving tabindex。
- **accordion**：单开式常见问题，按钮 `aria-expanded` + `aria-controls`，答案 `role=region`，加减图标同步；再次点击当前项可全部收起。
- **select-menu**：排序方式 listbox（综合排序 / 销量优先 / 距离最近 / 价格从低到高）；触发按钮 `aria-haspopup=listbox`、`aria-expanded`、`aria-controls`；打开聚焦当前选项，方向键移动、Enter/空格选择、Esc 关闭回焦。
- **removable-chips**：已选兴趣标签可删除，推荐标签可添加；最多 5 项，已添加或达上限时推荐按钮禁用；摘要按当前顺序播报。
- **swipe-actions**：在行上向左拖动超过 64px 显示归档/删除，向右拖回收起；`pointerdown/move/up` + 指针捕获；**非手势等价入口**：“更多操作”按钮可展开并聚焦归档，关闭时操作按钮 `tabindex=-1` 且 `aria-hidden=true`，Esc 关闭回焦；操作后显示状态消息。

### 手势动作（gesture · v2.35 新增）

| 下拉刷新 PullToRefresh | 拖拽排序 DragSort | 滑动关闭 SwipeDismiss | 长按菜单 LongPressMenu | 双击放大 DoubleTapZoom |
| --- | --- | --- | --- | --- |
| <img src="assets/mobile-kit/component-pull-refresh-ios.png" width="175" alt="下拉刷新模块：今日灵感列表、下拉提示与按钮刷新"> | <img src="assets/mobile-kit/component-drag-sort-ios.png" width="175" alt="拖拽排序模块：四个条目、拖动手柄与上移下移按钮"> | <img src="assets/mobile-kit/component-swipe-dismiss-ios.png" width="175" alt="滑动关闭模块：可左右滑走的新版本提示卡片与关闭按钮"> | <img src="assets/mobile-kit/component-long-press-menu-ios.png" width="175" alt="长按菜单模块：清单卡片、长按说明与更多操作按钮"> | <img src="assets/mobile-kit/component-double-tap-zoom-ios.png" width="175" alt="双击放大模块：产品插画视口、倍率状态与放大图片按钮"> |

- **pull-refresh**：在列表内容上向下拖动，阻力系数 0.8（实际下拉约 80px 达到 64px 阈值），文案从“下拉刷新”变为“松开刷新”；松手后进入约 900ms 的“正在刷新…”并旋转 spinner，完成更新“更新于 刚刚”并播报；下拉不足或短拖会回弹且不触发。`aria-busy` 与 `role=status` 同步；“按钮刷新”提供键盘/读屏等价入口。
- **drag-sort**：按住右侧握柄上下拖动，条目浮起并实时跟随；松手按落点相对其他条目中心插入正确位置，序号与“当前顺序”文字实时重排。每个握柄仍为原生 button（`aria-pressed`）；每个条目同时显示“上移 / 下移”原生按钮，边界自动禁用；焦点所在按钮移入边界时自动转移到另一方向按钮。
- **swipe-dismiss**：把提示卡片向左或向右滑超过 80px 即淡出关闭，同时滑动中位移与透明度变化；低于阈值回弹并保持可见。关闭后显示“恢复提示卡片”按钮与 `role=status` 消息；直接点“关闭”按钮走同一关闭路径。关闭的卡片从可访问树隐藏，恢复后焦点回到关闭按钮。
- **long-press-menu**：在清单卡片上按住约 650ms 打开原生 `<dialog>.showModal()` 上下文管理菜单；提前松手、短按或指针移动超过 10px 会取消并恢复卡片。菜单含“置顶清单 / 复制清单链接 / 删除清单 / 取消”，选择后播报结果，取消或 Esc 播报“已取消”；原生焦点陷阱与关闭后回到“更多操作”按钮。卡片上的 `contextmenu` 被阻止以免与系统菜单冲突。
- **double-tap-zoom**：在 220px 高的插画视口内，320ms 内连续两次轻点（位移 ≤30px）在轻点位置放大至 1.8×，再次双击恢复；`transform-origin` 对应双击位置；“放大图片 / 恢复 1.0×”按钮带 `aria-pressed`，提供键盘/读屏等价入口；当前倍率与操作提示由 `role=status` 实时更新，插画 `role=img` 有可访问名称。

> 手势实现统一基于 Pointer Events（`pointerdown/move/up/cancel` + 指针捕获），鼠标、触控笔与触屏生成同一套指针事件；同时提供不依赖手势的按钮替代入口。已在 headless Chromium 用真实鼠标指针完成拖动、按住、双击与点击验证；真机触控的惯性滚动/滚动冲突仍需按目标 WebView 复检（见边界）。

## 调用入口

```js
// 1) 查询目录 / 过滤 / 搜索
design_mobile({ action: 'components' })
design_mobile({ action: 'components', category: 'gesture' })   // input | selection | feedback | structure | gesture
design_mobile({ action: 'components', query: 'swipe' })

// 2) 模块说明 + 单模块独立演示 HTML
const detail = design_mobile({ action: 'component', componentId: 'otp-input', platformId: 'ios' })
// detail.component: 名称、分类、交互清单、无障碍、标签；detail.demo.html: 自包含演示页面
// 不传 platformId 时只返回元数据（detail.demo === null）

// 3) 整合 25 个模块的部件库页面
const kit = design_mobile({ action: 'kit', platformId: 'harmonyos', brand: '#14532d' })
// kit.html 可直接交给 design_prototype({ action: 'apply', title: kit.title, html: kit.html })

// 4) 保存为原型
design_prototype({ action: 'apply', title: kit.title, html: kit.html })
```

CLI：`design-hub mobile action=components`、`design-hub mobile action=component componentId=alert-dialog platformId=android`、`design-hub mobile action=kit platformId=ios`。

- `components` 支持 `category` 与 `query`；`query` 搜索 id、名称、分类、简介、标签与交互说明。
- `component` 未知 id 返回 `ok:false` 与 25 个可用 id；`kit` 未知平台按现有 `buildMobileTokens` 规则报错。
- `brand` 只覆盖浅色 `color.brand`，与现有 scaffold/令牌约定一致；暗色保留平台基线并需复核。
- 模块定义在 [lib/mobile-kit.js](../lib/mobile-kit.js)，每个模块包含元数据、语义 HTML 与本地演示脚本；共享文档外壳、令牌变量、字体栈与基础组件样式来自 [lib/mobile-scaffolds.js](../lib/mobile-scaffolds.js)。新增模块只需在 `DEFS` 添加定义并扩充测试，即可同时出现在 `components`、`component` 与 `kit`。

## 令牌、平台差异与可访问性约定

- 颜色、间距、圆角、字体、字号、触控最小尺寸、动效与阴影全部来自 `design_mobile` 当前平台令牌；与流程样板使用同一个 `:root` 变量表。平台字体栈与主按钮对比度策略保持不变（iOS 主按钮用 `fg/bg`，Android/HarmonyOS 用 token 主按钮色；详见 [移动可交互样板](mobile-scaffolds.md)）。
- 所有演示同时提供浅色/深色（`data-theme` 与 `prefers-color-scheme`）与 `prefers-reduced-motion` 降级；spinner、骨架与过渡在 reduced 下关闭。
- 触控目标：初始可见控件在 430px 与 320px 宽度都检查过 ≥ 44px（iOS）或 48px（Android / HarmonyOS）；OTP 在 320px 改为三列两行，滑块/输入保持最小高度。
- 原生语义优先：`button`、`input type=checkbox/radio/range`、`dialog.showModal()`、`fieldset/legend`；自定义外观仍由原生控件承载，不把 `div` 当按钮。
- 状态与反馈：`aria-checked`、`aria-selected`、`aria-expanded`、`aria-pressed`、`aria-invalid`、`aria-busy`、`aria-describedby`、`aria-live` / `role=status` / `role=alert` / `role=tooltip` / `role=progressbar` 等按模块使用；错误/选中不只靠颜色，另有文字、图标或属性。
- 键盘：Tab 可到达关键控件；分段与列表有方向键/Home/End；dialog 原生焦点陷阱，Esc 可关闭；swipe 有“更多操作”键盘/读屏等价入口；关闭时隐藏的操作按钮不进入 Tab 顺序。
- 原创与许可：全部文案、线性 SVG 图标、样式与脚本均为本项目原创；没有外部字体、图片、UI Kit、网络请求或真实业务数据。演示中的金额、订单、积分、排序、通知、验证码均为本地假数据。

## 验证结果

### 确定性校验 `design_validate`

对 **3 个整合部件库 + 75 个单模块演示 = 78 个生成页面**逐一检查 CSS、markup 与当前平台令牌：

- **78/78 零 error**，脚本语法全部可解析。
- 与流程样板相同的已登记 warning 类别：iOS 每页 `color.contrast.ui`（官方 systemBlue 与白底 3.52:1 的正文提醒，brand 仅用于非文字 UI）+ `css.placeholder-value`（平台白色/黑色被计为基线残留的误报）；HarmonyOS 每页 `css.placeholder-value`。无新增 warning 类别，既有 `design_context` 例外继续覆盖。

### 真实浏览器交互回归（`scripts/mobile-kit-acceptance.mjs`，Chrome 159 headless shell / CDP）

- **每端 90 项检查，三端共 270 项全部通过**，覆盖 25 个模块在三端的真实交互：
  - 初始 25 卡片 / 5 分组、分类筛选（含 gesture 过滤）与分组显隐、深浅色主题切换、reduced-motion spinner 关闭。
  - 全部初始可见控件 430px 与 320px 触控尺寸检查通过；320px 无横向溢出。
  - 逐模块断言：按钮加载/防重复；输入计数/清空/必填错误；搜索过滤/推荐/清空；OTP 自动前进、错误码、退格；滑块输出；分段密度变化；复选/单选摘要；开关计数；步进器边界与小计；评分键盘与填充；Toast 撤销与自动隐藏；AlertDialog 确认/取消/Esc 与回焦；ActionSheet 选择/关闭/Esc 与回焦；Tooltip 切换/Esc；Progress 阶段/100% 禁用/重置；Tabs 点击/方向键/Home；Accordion 单开/收起；SelectMenu 方向键/Enter/Esc；Chips 添加/删除/禁用/上限；SwipeActions 键盘替代、真实鼠标左拖展开、Esc 关闭回焦。
  - 手势动作逐模块断言：**pull-refresh** 真实鼠标下拉显示“松开刷新”→松手进入 loading →完成更新时间，短拖回弹，按钮刷新等价；**drag-sort** 真实按住握柄拖动至底部重排，序号/状态更新，上移/下移按钮边界禁用与焦点迁移；**swipe-dismiss** 真实左拖超过阈值淡出关闭、短拖回弹、恢复按钮回焦、关闭按钮替代、右拖同样关闭；**long-press-menu** 短按按压反馈不打开、提前松手取消、真实按住 760ms 打开原生菜单、选择操作关闭播报、更多按钮与 Esc 取消回焦；**double-tap-zoom** 真实双击按落点 1.8× 放大、再次双击恢复、显式按钮放大/恢复并同步 `aria-pressed`。
- **75 个单模块独立演示（25 × 3）** 均完成真实页面加载 smoke：标题包含模块名与平台、类别信息存在、演示区与元数据区存在、无横向溢出、无运行时异常。
- 截图：3 张 gallery 初始 + 3 张深色 + 3 张 ActionSheet 状态 + 25 张 iOS 单模块演示，共 34 张，位于 `docs/assets/mobile-kit/`；验收原始截图（含最终状态）在本机验收目录。
- 既有 24 个流程样板的静态契约与交互回归保持通过（见 [移动可交互样板](mobile-scaffolds.md)）。

### 静态契约与 Prototype / Gate

- `tests/mobile-kit.test.mjs`：**439 项检查通过**（25 模块顺序/分类/元数据、gesture 过滤、查询/错误、3 个 kit 与 75 个 demo 的生成、令牌与字体、零外部 URL、脚本语法、validate 零 error、3 个检入 kit 与生成器逐字节同步）。
- 验收项目为本轮新增 **3 个「交互部件库」Prototype**（iOS / Android / HarmonyOS，各附 430×900 截图）；原有 24 个流程样板 Prototype 保留。单模块演示可由 `action: 'component'` 按需生成，不占 Prototype 名额。
- `design_gate` 继续 **ready · QA pass**；`design_context` 追加本轮评审。

### 如何复跑

```powershell
# 重新生成 24 个流程样板 + 3 个部件库页面
node scripts/build-mobile-templates.mjs

# 静态契约（新测试自动进入全仓 verify）
node tests/mobile-kit.test.mjs
node scripts/verify.mjs

# 真实浏览器回归：25 个模块 × 3 端 + 75 个 demo smoke
node scripts/mobile-kit-acceptance.mjs --browser C:\tools\chrome-headless-shell.exe --out .\qa-kit

# 既有流程样板回归（保持 366/366）
node scripts/mobile-scaffold-acceptance.mjs --browser C:\tools\chrome-headless-shell.exe --out .\qa-scaffolds
```

## 边界与未验证

- HTML 交互演示与可复用起点，不是生产组件库构建产物；没有 npm 组件导出、TypeScript 类型、框架适配（React/Vue/ArkUI/Compose/SwiftUI）或打包产物，需按目标工程映射这些语义 HTML/CSS/JS 模式。
- 原生 `<dialog>.showModal()` 的顶层模态、焦点恢复与 `::backdrop` 依赖现代 Chromium/WebView；旧版 WebView、某些嵌入式 WebView 或原生 App 容器需复测或替换为原生对话框。
- 指针拖动以鼠标在 headless Chromium 实测；未在 iOS Safari、Android WebView、HarmonyOS WebView、真机触屏或读屏软件（VoiceOver / TalkBack）人工走查；a11y 属性、焦点与键盘行为已验证，但不等于完整 WCAG 认证。
- v2.35 手势动作（pull-refresh / drag-sort / swipe-dismiss / long-press-menu / double-tap-zoom）统一基于 Pointer Events 与指针捕获，在 headless Chromium 用真实鼠标指针验证下拉、拖动、按住 650ms+、双击；尚未在真机触屏验证多指手势、与原生滚动/返回手势的竞争、长按系统菜单冲突、惯性或触觉反馈；所有模块均提供按钮或键盘等价入口，但不把鼠标实测当作真机触控验收。本轮未加入多指缩放、三指切换或设备摇一摇等需要真机传感器/多指的模块。
- 无真实认证、验证码发送、支付、通知权限、后端排序或数据持久化；刷新页面所有状态重置。
- iOS Swift 真实编译按用户决定继续跳过（本机无 macOS/Xcode）；本轮是浏览器 HTML 组件演示。
