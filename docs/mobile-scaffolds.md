# 移动可交互样板（全 8 模板 × 三端 = 24 个）

v2.33 把 `design_mobile scaffold` 从登录 / 结算 2 个流程扩充到移动模板目录的**全部 8 个模板**：`onboarding`、`sign-in`、`home-tabs`、`list-detail`、`settings`、`bottom-sheet`、`checkout`、`feedback-states`，各出 iOS / Android / HarmonyOS 一份，共 **24 个自包含 HTML**。每个文档由当前平台令牌生成，无外部字体、图片、脚本或网络请求。

## 一眼看样板

### 首次启动引导（onboarding）

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/onboarding-ios.png" width="230" alt="iOS 引导第 1 步：欢迎插画、主按钮与跳过"> | <img src="assets/mobile-scaffolds/onboarding-android.png" width="230" alt="Android 引导第 1 步：Material 3 按钮与进度条"> | <img src="assets/mobile-scaffolds/onboarding-harmonyos.png" width="230" alt="HarmonyOS 引导第 1 步：蓝色主按钮与圆角卡片"> |

第 3 步权限准备（可允许 / 暂不开启 / 上一步）：<img src="assets/mobile-scaffolds/onboarding-android-state.png" width="230" alt="Android 引导第 3 步：提醒权限准备、收益说明、允许通知与暂不开启">

### 登录与注册（sign-in）

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/sign-in-ios.png" width="230" alt="iOS 登录样板：大标题、胶囊分段控件、预填演示账号与黑色主按钮"> | <img src="assets/mobile-scaffolds/sign-in-android.png" width="230" alt="Android 登录样板：Material 3 紫色主按钮、浅色卡片与描边输入框"> | <img src="assets/mobile-scaffolds/sign-in-harmonyos.png" width="230" alt="HarmonyOS 登录样板：蓝色主按钮、大圆角输入框与浅灰页面背景"> |

深色模式：<img src="assets/mobile-scaffolds/sign-in-harmonyos-dark.png" width="230" alt="HarmonyOS 登录样板深色模式，蓝色主按钮使用深色文字保持对比度">

### 首页与底部标签导航（home-tabs）

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/home-tabs-ios.png" width="230" alt="iOS 首页样板：会员卡片、四个快捷入口、推荐商品与底部四 Tab"> | <img src="assets/mobile-scaffolds/home-tabs-android.png" width="230" alt="Android 首页样板：Material 3 配色、快捷入口、商品卡片与底部导航"> | <img src="assets/mobile-scaffolds/home-tabs-harmonyos.png" width="230" alt="HarmonyOS 首页样板：蓝色会员卡装饰、快捷入口与底部导航"> |

发现页分类筛选与购物袋提示：<img src="assets/mobile-scaffolds/home-tabs-harmonyos-state.png" width="230" alt="HarmonyOS 发现 Tab：选中咖啡筛选、显示两款、购物袋角标 2 与提示条">

### 列表与详情（list-detail）

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/list-detail-ios.png" width="230" alt="iOS 灵感列表：搜索框、主题筛选、六条卡片与心形收藏按钮"> | <img src="assets/mobile-scaffolds/list-detail-android.png" width="230" alt="Android 灵感列表：搜索与筛选、列表卡片和收藏按钮"> | <img src="assets/mobile-scaffolds/list-detail-harmonyos.png" width="230" alt="HarmonyOS 灵感列表：浅灰页面、搜索框与六条灵感卡片"> |

列表 → 详情（收藏状态同步、返回保留筛选与焦点）：<img src="assets/mobile-scaffolds/list-detail-android-state.png" width="230" alt="Android 灵感详情：器物类别、标题、封面插画、两段正文、提示、已收藏按钮与返回列表">

### 设置（settings）

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/settings-ios.png" width="230" alt="iOS 设置样板：个人资料、深色外观开关、通知开关与重置入口"> | <img src="assets/mobile-scaffolds/settings-android.png" width="230" alt="Android 设置样板：Material 3 配色、深色/通知开关与重置入口"> | <img src="assets/mobile-scaffolds/settings-harmonyos.png" width="230" alt="HarmonyOS 设置样板：大圆角卡片与通知开关"> |

深色状态与开关：<img src="assets/mobile-scaffolds/settings-android-dark.png" width="230" alt="Android 设置深色模式：深色外观开关开启、订单状态开启、新品与优惠关闭">

### 底部弹层（bottom-sheet）

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/bottom-sheet-ios.png" width="230" alt="iOS 桂花拿铁产品页：主图、标签、价格、已选规格与选择规格按钮"> | <img src="assets/mobile-scaffolds/bottom-sheet-android.png" width="230" alt="Android 桂花拿铁产品页：主图、价格与选择规格按钮"> | <img src="assets/mobile-scaffolds/bottom-sheet-harmonyos.png" width="230" alt="HarmonyOS 桂花拿铁产品页：蓝色主按钮与规格摘要"> |

打开底部弹层，选择大杯 / 冰 / 无糖，价格实时变为 ¥31.00：<img src="assets/mobile-scaffolds/bottom-sheet-android-state.png" width="230" alt="Android 底部弹层：三组单选，大杯冰无糖已选中，当前选择 ¥31.00，取消与确认按钮">

### 移动端结算（checkout）

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/checkout-ios.png" width="230" alt="iOS 结算样板：地址、商品、送达时间、支付方式与底部合计栏"> | <img src="assets/mobile-scaffolds/checkout-android.png" width="230" alt="Android 结算样板：配送方式分段控件、商品数量步进器与紫色提交按钮"> | <img src="assets/mobile-scaffolds/checkout-harmonyos.png" width="230" alt="HarmonyOS 结算样板：蓝色描边选中态与底部结算栏"> |

成功状态：<img src="assets/mobile-scaffolds/checkout-ios-success.png" width="230" alt="iOS 结算样板下单成功状态，显示订单号、支付方式与实付金额">

### 反馈状态（feedback-states）

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/feedback-states-ios.png" width="230" alt="iOS 反馈状态样板：五个状态切换按钮与订单已送达成功卡片"> | <img src="assets/mobile-scaffolds/feedback-states-android.png" width="230" alt="Android 反馈状态样板：状态切换与成功态订单卡片、再来一单"> | <img src="assets/mobile-scaffolds/feedback-states-harmonyos.png" width="230" alt="HarmonyOS 反馈状态样板：成功态卡片与再来一单按钮"> |

错误状态（可重试回到成功）：<img src="assets/mobile-scaffolds/feedback-states-harmonyos-state.png" width="230" alt="HarmonyOS 反馈状态样板出错状态：加载失败说明与重试按钮">

## 产品化入口

### 1. `design_mobile` 的 `scaffold` 动作

```js
const result = design_mobile({
  action: 'scaffold',
  platformId: 'harmonyos',       // ios | android | harmonyos
  templateId: 'bottom-sheet',    // 全部 8 个模板 id
  brand: '#0B57D0',              // 可选：仅覆盖浅色 color.brand，暗色保留平台基线并需复核
})
// result.html 为完整、自包含 HTML；result.filename 为建议文件名。
// 保存并预览：design_prototype({ action: 'apply', title: result.title, html: result.html, projectPath })
```

CLI：`design-hub mobile action=scaffold platformId=ios templateId=home-tabs`

返回包含 `html`、`filename`、`title`、`features`、`bytes`、`next`、当前 12 语义槽 `tokens` / `dark` 与 `packVersion`。所有 HTML 使用所请求平台的实时令牌与可选 `brand` 覆盖，而不是写死同一份色值。

`templateId` 支持：`onboarding`、`sign-in`、`home-tabs`、`list-detail`、`settings`、`bottom-sheet`、`checkout`、`feedback-states`。未知 id 返回 `available` 列表。

### 2. 检入仓库的 24 个默认样板

`templates/mobile/` 下有全部 `8 模板 × 3 端` 的 HTML，命名为 `<templateId>-<platformId>.html`，例如：

- `templates/mobile/onboarding-ios.html` / `home-tabs-android.html` / `list-detail-harmonyos.html`
- `templates/mobile/settings-ios.html` / `bottom-sheet-android.html` / `feedback-states-harmonyos.html`
- 以及原有 `sign-in-*.html`、`checkout-*.html`

它们与生成器输出逐字节同步，`tests/mobile-scaffold.test.mjs` 强制校验全部 24 个文件。修改生成器后运行：

```powershell
node scripts/build-mobile-templates.mjs
node tests/mobile-scaffold.test.mjs
```

`package.json` 的 `build:templates`、`files` 已包含生成器、脚本、模板与文档预览图。

## 真实交互清单

| 模板 | 本地真实可操作的状态与反馈 |
| --- | --- |
| onboarding | 三步引导：`开始探索` → `继续` → 权限准备；`上一步` 返回；`跳过引导`；第 3 步 `允许通知（演示）` / `暂不开启` 分别进入完成态并显示对应摘要；完成页 `重新体验引导`；进度条 `role="progressbar"` 的 `aria-valuenow` 与填充同步；每步标题获得焦点；**不请求真实系统通知权限**。 |
| sign-in | 密码 / 验证码登录切换（含方向键）；邮箱或 11 位手机号、密码 ≥8 位、验证码 6 位校验；字段级 `role="alert"` + `aria-invalid` + `aria-describedby`；密码显隐；验证码 30 秒倒计时；加载 / 防重复 / 成功 / 返回；忘记密码与通行密钥提示；焦点管理。 |
| home-tabs | 首页 / 发现 / 订单 / 我的四个底部 Tab，点击与 ←/→/Home/End 键盘切换，roving tabindex；会员权益折叠展开；发现分类筛选（全部 / 咖啡 / 烘焙 / 器物）实时更新结果数；快捷入口切换 Tab；加购物袋更新角标、`aria-label` 与状态提示；订单 `再来一单`；购物袋按钮切到发现并汇总件数；个人中心切回首页 / 订单。 |
| list-detail | 六条原创灵感；搜索标题 / 摘要 / 类别；主题筛选与搜索组合；结果数量播报；无结果空状态与 `清除筛选`；列表收藏切换（`aria-pressed`、计数）；打开详情动态填充标题、类别、阅读时长、封面 SVG、两段正文与要点；详情收藏与列表计数同步；底部 / 顶栏返回均恢复列表、搜索词、筛选结果与打开按钮焦点；顶栏返回按钮在列表态为不可见不可聚焦。 |
| settings | 深色外观 `role="switch"` 与右上角主题按钮双向同步；通知 `订单状态` / `新品与优惠` 开关与 `aria-checked`、已开启计数；个人资料演示卡；`恢复默认设置` 还原通知默认并清除显式主题（跟随系统）；`role=status` 播报设置结果；`aria-labelledby` / `aria-describedby` 关联。 |
| bottom-sheet | 产品页 + 规格选择弹层：杯型（中杯 / 大杯 +¥3）、温度（热 / 冰）、甜度（少糖 / 标准糖 / 无糖）真实单选，弹层内摘要与价格实时更新；`role="dialog"` + `aria-modal="true"` + `aria-labelledby` / `describedby`；打开时背景 `inert` 并聚焦关闭按钮；Tab 在弹层内循环（含 Shift+Tab 反向回绕）；`Esc`、点遮罩、取消、关闭按钮均关闭并回焦触发按钮；确认后回填已选规格、价格、状态提示，按钮文字改为 `修改规格`。 |
| checkout | 配送到家 / 到店自取切换（地址、费用、时段标题联动）；更换地址；数量步进（最少 1、禁用态、焦点回退）；时段单选（19:30–19:45 已约满禁用）；支付方式单选；小计 / 配送费 / 满 ¥50 减 ¥5 / 合计实时重算；提交加载态；成功页显示订单号、取餐方式、支付方式、实付金额；返回结算；离线错误提示与重试。 |
| feedback-states | `加载中 / 空状态 / 出错 / 成功 / 离线` 五个状态切换（`aria-pressed`，结果区 `aria-busy`）；默认成功；出错 `重试` 或离线 `重新连接` 经加载态在 900ms 后恢复成功并聚焦成功标题；空状态 `去选购` 与成功态 `再来一单` 的本地状态提示；手动加载态不会自动跳转；骨架屏、状态插画均令牌着色；`role=status` 播报当前状态。 |

所有账号、验证码、通知、积分、订单、金额、库存、优惠与收藏均为**本地演示数据**，刷新即清空；不发送真实认证、短信、推送、支付、通知权限或订单请求。

## 令牌与平台差异

- 每个 HTML 的 `:root` 内联 `design_mobile` 的平台令牌作为语义 CSS 变量（颜色、间距、圆角、字号、触控最小尺寸、动效时长、阴影）；暗色覆盖使用 `data-theme="dark"` 与 `prefers-color-scheme`。CSS 中颜色为 `#RRGGBBAA` RGBA 顺序；Android XML / ArkTS 的 ARGB 导出规则不受影响。
- 三端保留各自字体栈与控件气质：iOS 为 SF Pro 系统栈、较大标题与黑色高对比主按钮；Android 为 Roboto 系统栈、Material 3 紫色主按钮与紧凑字段圆角；HarmonyOS 为 HarmonyOS Sans 系统栈、蓝色主按钮与更大圆角。系统字体栈不打包任何字体文件。
- iOS 主按钮使用 `color.fg` / `color.bg`（黑白对 5.97:1 以上），避免 `#FFFFFF` 配 systemBlue `#0088FF` 仅 3.52:1 的小字对比度问题；brand 在 iOS 只做非文字 UI 强调（≥3:1）。Android 主按钮 `#FFFFFF` on `#6750A4` 为 6.44:1；HarmonyOS 浅色 5.55:1，深色用深色文字配 `#317AF7` 为 5.26:1。例外登记在验收项目 `design_context`。
- 触控：所有按钮、输入、单选 / 开关、步进器、Tab、链接至少为平台最小触控尺寸（iOS 44px，Android / HarmonyOS 48px）；关闭 / 播放等图标按钮同样满足。
- 布局：最大宽度 430px 居中；内部滚动区域 + 底部 Tab / 结算栏 + 安全区内边距；320px 宽度无横向溢出；底部弹层最大高度 `88dvh` 可滚动。
- 动效：`prefers-reduced-motion: reduce` 下关闭旋转、骨架 shimmer、过渡与按压缩放；sheet 进入动画同样被全局降级覆盖。
- 许可：文案、线性图标与样式均为本项目原创 inline SVG / CSS；不包含 Apple / Google / 华为的字体、图标、截图或 UI Kit 文件；仅有系统字体族名称与平台令牌基线引用。

## 验证结果

### 1. 确定性校验 `design_validate`（24 个 HTML 的 CSS + markup + 当前令牌）

| 平台 | 样板数 | 结果 | 分数 | warnings |
| --- | --- | --- | --- | --- |
| Android | 8 | 全部 pass | 8 × 100 | 0 |
| iOS | 8 | 全部 warn（0 error） | 8 × 90 | 每件 2 条：品牌色正文提示 + 基线白色误报 |
| HarmonyOS | 8 | 全部 warn（0 error） | 8 × 95 | 每件 1 条：基线白色误报 |

**24/24 零 error。** 两类 warning 已登记为 `design_context` 已接受例外：

1. iOS `color.brand` 与白底 3.52:1（`color.contrast.ui` 的正文提示）：systemBlue 仅用于非文字 UI 强调，正文 / 主按钮 / 链接改用 `fg/bg`；不篡改官方平台色。
2. `css.placeholder-value`：校验器启发式把令牌中的 `#FFFFFF` 等通用值计成基线残留；三端实际 brand 为 `#0088FF` / `#6750A4` / `#0A59F7`，不是 Design Hub 基线 `#4d6bfe` / `#7c91ff`，变量均由令牌实时生成。

### 2. 真实浏览器交互回归（Chrome 159 headless shell 经 CDP，430×900）

| 模板 | 每端检查数 | 三端结果 | 三端合计 |
| --- | --- | --- | --- |
| onboarding | 15 | 3/3 通过 | 45 |
| sign-in | 14 | 3/3 通过 | 42 |
| home-tabs | 15 | 3/3 通过 | 45 |
| list-detail | 15 | 3/3 通过 | 45 |
| settings | 12 | 3/3 通过 | 36 |
| bottom-sheet | 18 | 3/3 通过 | 54 |
| checkout | 17 | 3/3 通过 | 51 |
| feedback-states | 16 | 3/3 通过 | 48 |
| **合计** | **122** | **24/24 通过** | **366 项通过，0 失败** |

覆盖：初始标题与平台、全部可见交互控件 ≥ 平台最小触控尺寸、320px 无横向溢出、真实 `Tab` 遍历关键控件、roving tabindex 方向键、reduced-motion 关闭活动动画、深浅色背景实际变化、各模板深层交互（见上表）与离线重试。截图（初始、深色、状态、成功）保存在验收输出目录；仓库 `docs/assets/mobile-scaffolds/` 附全部初始图与精选状态图。

### 3. 静态契约与 Prototype / Gate

- `tests/mobile-scaffold.test.mjs` 当前 **601 项检查通过**：8 个入口、24 个文件、令牌绑定、零外部 URL、脚本语法解析、必需 DOM id、`design_validate` 零 error、焦点 / reduced-motion / 深色块、检入模板与生成器逐字节同步。
- 验收项目保存 **24 个 Prototype**：`sign-in` 与 `checkout` 三端刷新到 **r2**，其余 18 个为 **r1**；各附 430×900 截图，另存状态截图、`interaction-report.json`、`scaffold-validation.json`。
- `design_gate`：**ready · QA pass**；已写入 `design_context` 的 2 条决策、2 条例外与最新评审。

### 4. 如何复跑

```powershell
# 常规验证（静态契约 + 全部仓库测试；evidence 默认显式跳过）
node scripts/verify.mjs

# 真实浏览器交互（需要独立 chrome-headless-shell；本机常规 Chrome GUI 运行时直接 Chrome headless 可能退出 21）
node scripts/mobile-scaffold-acceptance.mjs --browser C:\tools\chrome-headless-shell.exe --out .\qa-output

# 强制跑 evidence 测试时用环境变量指定 headless shell
$env:DSH_DESIGN_BROWSER = 'C:\tools\chrome-headless-shell.exe'
node scripts/verify.mjs --browser
```

`lib/evidence.js` 对独立的 `chrome-headless-shell` 自动省略不兼容的 `--headless=new` 并加 `--no-sandbox`；临时页面与 profile 放到项目 `.design-hub/evidence/.capture-*` 而非系统临时目录，避免 Windows 下 Chrome 网络沙箱对系统 Temp 的访问拒绝。常规 Chrome 在 GUI 实例运行时的退出码 21 是环境限制，不是原型失败。

## 未验证 / 不包含

- 不是生产认证、支付、通知或电商实现：没有真实后端、令牌存储、风控、幂等、库存、通知权限或 WebAuthn；接入时必须替换演示逻辑并接真实 API。
- 不是原生 App：未在 Android WebView、HarmonyOS WebView、Xcode 模拟器或真机容器中运行；平台原生 View 无障碍、系统字体缩放、软键盘遮挡、真实底部安全区与手势仍需真机复核。
- 读屏软件（VoiceOver / TalkBack）人工走查未执行；已验证语义标签、可访问名称、错误关联、状态属性、焦点管理、焦点陷阱与键盘 Tab 顺序，但不把它等同于完整读屏验收。
- iOS Swift 真实编译按用户决定继续跳过（本机无 macOS/Xcode）；本轮交付的 24 个 HTML 样板只使用 CSS 与浏览器脚本。
- 版式与视觉为起始基线，不替代品牌化设计与真机评审；扩展新模板时继续沿用同一令牌、尺寸、深色、焦点与 reduced-motion 回归。
