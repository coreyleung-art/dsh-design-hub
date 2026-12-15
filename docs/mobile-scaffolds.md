# 移动可交互样板（sign-in / checkout × 三端）

v2.32 把上一版只有流程规格的 `sign-in` 与 `checkout` 模板推进为**可运行、可保存、可回归**的 HTML 样板：iOS / Android / HarmonyOS 各一份，共 6 个自包含文档。每个文档由 `design_mobile` 当前平台令牌生成，无外部字体、图片、脚本或网络请求。

## 一眼看样板

**登录样板（sign-in）**

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/sign-in-ios.png" width="240" alt="iOS 登录样板：大标题、胶囊分段控件、预填演示账号与黑色主按钮"> | <img src="assets/mobile-scaffolds/sign-in-android.png" width="240" alt="Android 登录样板：Material 3 紫色主按钮、浅色卡片与描边输入框"> | <img src="assets/mobile-scaffolds/sign-in-harmonyos.png" width="240" alt="HarmonyOS 登录样板：蓝色主按钮、大圆角输入框与浅灰页面背景"> |

**结算样板（checkout）**

| iOS | Android | HarmonyOS |
| --- | --- | --- |
| <img src="assets/mobile-scaffolds/checkout-ios.png" width="240" alt="iOS 结算样板：地址、商品、送达时间、支付方式与底部合计栏"> | <img src="assets/mobile-scaffolds/checkout-android.png" width="240" alt="Android 结算样板：配送方式分段控件、商品数量步进器与紫色提交按钮"> | <img src="assets/mobile-scaffolds/checkout-harmonyos.png" width="240" alt="HarmonyOS 结算样板：蓝色描边选中态与底部结算栏"> |

深色与成功状态示例：<img src="assets/mobile-scaffolds/sign-in-harmonyos-dark.png" width="240" alt="HarmonyOS 登录样板深色模式，蓝色主按钮使用深色文字保持对比度"> <img src="assets/mobile-scaffolds/checkout-ios-success.png" width="240" alt="iOS 结算样板下单成功状态，显示订单号、支付方式与实付金额">

## 产品化入口

### 1. `design_mobile` 新增 `scaffold` 动作

```js
const result = design_mobile({
  action: 'scaffold',
  platformId: 'ios',            // ios | android | harmonyos
  templateId: 'sign-in',         // sign-in | checkout
  brand: '#0B57D0',              // 可选：浅色 color.brand 覆盖，暗色保留平台基线并需复核
})
// result.html 是完整、自包含的 HTML 字符串；result.filename 为建议文件名。
const saved = design_prototype({
  action: 'apply',
  title: '登录样板 · iOS',
  html: result.html,
  projectPath: '/path/to/project',
})
```

CLI：`design-hub mobile action=scaffold platformId=android templateId=checkout`。

返回还包括 `features`、`bytes`、`next`、当前 12 语义槽 `tokens` / `dark` 与 `packVersion`。`scaffold` 使用当前平台令牌（包括 `brand` 覆盖）的实时值；不是把同一份写死色值复制三份。

### 2. 检入仓库的默认样板

`templates/mobile/` 下有 6 个可直接打开或作为 `design_prototype` 输入的 HTML：

| 样板 | iOS | Android | HarmonyOS |
| --- | --- | --- | --- |
| sign-in | `sign-in-ios.html` | `sign-in-android.html` | `sign-in-harmonyos.html` |
| checkout | `checkout-ios.html` | `checkout-android.html` | `checkout-harmonyos.html` |

它们与生成器输出逐字节同步，由 `tests/mobile-scaffold.test.mjs` 强制校验。修改生成器后运行：

```powershell
node scripts/build-mobile-templates.mjs
node tests/mobile-scaffold.test.mjs
```

`package.json` 的 `build:templates` 与 `files` 已包含模板及生成文件，npm 包可直接带出。

## 真实交互清单

| 样板 | 本地真实可操作的状态与反馈 |
| --- | --- |
| sign-in | 密码登录 / 验证码登录切换（含 Tab 键盘方向键）；邮箱或 11 位手机号校验；密码 ≥8 位、验证码 6 位数字校验；字段级错误 `role="alert"` + `aria-invalid` + `aria-describedby`；密码显示 / 隐藏与 `aria-pressed`；发送验证码 30 秒倒计时；加载态与防重复提交；成功状态并移动焦点到标题；返回表单；忘记密码 / 通行密钥演示提示；深浅色切换 |
| checkout | 配送到家 / 到店自取切换（地址、费用、时段标题联动）；更换演示地址；商品数量步进（最少 1，禁用态 + 焦点回退）；时段单选（19:30–19:45 已约满禁用）；支付方式单选；小计 / 配送费 / 满 ¥50 减 ¥5 / 合计实时重算；提交加载态；成功页显示订单号、取餐方式、支付方式与实付金额；返回结算；离线提交显示错误并可直接重试；深浅色切换 |

所有金额以分为单位计算并使用 `¥xx.xx` 展示；演示数据为预填账号 `demo@designhub.app`、演示密码、验证码 `123456`、虚构商品与地址，**不会发出真实认证、支付、短信或订单请求**。

## 令牌与平台差异

- 每个 HTML 的 `:root` 内联 `design_mobile` 的平台令牌作为语义 CSS 变量（颜色、间距、圆角、字号、触控最小尺寸、动效时长、阴影）。CSS 中颜色按原生 Web 格式 `#RRGGBBAA` 使用；Android XML / ArkTS 导出的 ARGB 规则不受影响。
- 三端保留自己的字体栈、圆角与控件气质：iOS 使用 SF Pro 系统栈、较大标题与黑色主按钮；Android 使用 Roboto 系统栈、Material 3 紫色高主按钮与紧凑字段圆角；HarmonyOS 使用 HarmonyOS Sans 系统栈、蓝色主按钮与更大圆角。字体是系统字体栈，不打包任何字体文件。
- iOS 主按钮使用 `color.fg` / `color.bg`（黑白对 5.97:1 以上），避免 `#FFFFFF` 配 systemBlue `#0088FF` 仅 3.52:1 的小字对比度问题；brand 在 iOS 只做非文字 UI 强调（≥3:1）。Android 主按钮 `#FFFFFF` on `#6750A4` 为 6.44:1；HarmonyOS 浅色 5.55:1，深色使用深色文字配 `#317AF7` 为 5.26:1。详见已验证的 `design_context` 例外。
- 深浅色：默认跟随 `prefers-color-scheme`，同时可点页头图标显式切换 `data-theme="dark" | "light"`；两套颜色均来自令牌包。`prefers-reduced-motion: reduce` 下关闭旋转动画、过渡与按压缩放。
- 触控：所有按钮、输入、单选行、步进器与链接至少为平台最小触控尺寸（iOS 44px，Android / HarmonyOS 48px）。
- 布局：最大宽度 430px 居中；内部滚动区域加独立底部提交栏与安全区内边距；320px 宽度无横向溢出。响应式与焦点环均保留。
- 许可：文案、线性图标与样式均为本项目原创；不包含 Apple / Google / 华为的字体、图标、截图或 UI Kit 文件。仅有系统字体族名称与平台令牌基线引用。

## 验证结果与边界

**确定性校验**（`design_validate`，6 个 HTML 的 CSS + markup + 当前令牌）：

| 平台 | sign-in | checkout |
| --- | --- | --- |
| Android | pass · 100 | pass · 100 |
| iOS | warn · 90（0 error） | warn · 90（0 error） |
| HarmonyOS | warn · 95（0 error） | warn · 95（0 error） |

仅有两类 warning，均已作为已接受例外写入验收项目的 `design_context`：

1. iOS `color.brand` 与白底 3.52:1（`color.contrast.ui` 的正文提示）：systemBlue 仅用于非文字 UI 强调，正文 / 主按钮 / 链接改用 `fg/bg`；不篡改官方平台色。
2. `css.placeholder-value`：校验器的启发式把令牌中的 `#FFFFFF` 等通用值计成基线残留；实际三端 brand 为 `#0088FF` / `#6750A4` / `#0A59F7`，不是 Design Hub 基线 `#4d6bfe` / `#7c91ff`，变量均由令牌实时生成。

**真实浏览器交互回归**（`scripts/mobile-scaffold-acceptance.mjs`，Chrome headless shell 159 经 DevTools Protocol，430×900 主视口）：

- 6 个样板共 **93 项通过，0 失败**。
- 覆盖：初始标题与平台、全部可见交互控件 ≥ 平台最小触控尺寸、320px 无横向溢出、`Tab` 真实遍历关键控件与单选组 / 步进器、reduced-motion 关闭动画、深浅色背景实际变化、上述表单校验 / 状态切换 / 金额联动 / 离线重试。
- 截图：每端 430×900 初始、深色、成功状态保存到验收输出目录（仓库预览图见上）。

**静态契约**：`tests/mobile-scaffold.test.mjs` 当前 148 项检查通过（2 个入口、6 个文件、令牌绑定、零外部 URL、脚本语法解析、必需 DOM id、validate 零 error、深浅色、reduced-motion、检入 HTML 与生成器逐字节同步）。

**如何复跑**

```powershell
# 静态 + 全仓验证（evidence 测试默认显式跳过）
node scripts/verify.mjs

# 真实浏览器交互（需要独立的 chrome-headless-shell；本机若常规 Chrome GUI 正在运行，
# 直接启动 Chrome headless 在本环境会退出 21，因此推荐 standalone headless shell）
node scripts/mobile-scaffold-acceptance.mjs --browser C:\tools\chrome-headless-shell.exe --out .\qa-output

# 强制跑 evidence 测试时，用环境变量指定 headless shell
$env:DSH_DESIGN_BROWSER = 'C:\tools\chrome-headless-shell.exe'
node scripts/verify.mjs --browser
```

> 截图环境说明：`lib/evidence.js` 已支持独立的 `chrome-headless-shell`（自动省略不兼容的 `--headless=new` 并加 `--no-sandbox`），临时页面与 profile 放到项目 `.design-hub/evidence/.capture-*` 而非系统临时目录，避免 Windows 下 Chrome 网络沙箱对系统 Temp 的访问拒绝。常规 Chrome 在 GUI 实例运行时的退出码 21 是环境限制，不是原型失败。

### 未验证 / 不包含

- 不是生产认证、支付或电商实现：没有真实后端、令牌存储、风控、幂等、库存或 WebAuthn；接入时必须替换演示逻辑。
- 不是原生 App：未在 Android WebView、HarmonyOS WebView、Xcode 模拟器或真机容器中运行；平台原生 View 无障碍、系统字体缩放、软键盘遮挡等仍需真机复核。
- 读屏软件（VoiceOver / TalkBack）人工走查未执行；已验证语义标签、可访问名称、错误关联、成功标题焦点与键盘 Tab 顺序，但不把它等同于完整读屏验收。
- iOS Swift 真实编译按用户决定继续跳过（本机无 macOS/Xcode）；本轮交付的 6 个 HTML 样板只使用 CSS 与浏览器脚本。
- 版式与视觉均为起始基线，不替代品牌化设计评审；扩展新页面请沿用同一令牌与小尺寸 / 深色 / 焦点 / reduced-motion 回归。
