# DSH 插件设计引擎与令牌模块（v2.38）

设计中心新增面向 **DeepSeek Harness（DSH）插件设计与交互设计** 的专用模块：目录中的系统 `dsh-plugin` 与引擎 `dsh-plugin-engine`，以及 Agent 工具 **`design_dsh`**（第 22 个工具）和技能 **`design-dsh-plugin`**（第 11 个技能）。

它不是通用 Web 设计系统，也不是 DSH 官方文档的替代品；它把本机安装的 **DSH 0.3.0-rc.2** 主题样式与客户端公开规范，组织成 AI 与设计师可直接调用的**设计引擎、令牌包、交互规则、插件 UI 模式、启发式审计与令牌导出**。

## 1. 权威来源与取证边界

所有令牌和规则均来自本机安装包（`app.asar/dsh`，不依赖网络或记忆）：

| 安装包 | 读取文件 | 用于 |
| --- | --- | --- |
| `@deepseek-ai/dsh-client-ui-theme` | `src/styles/design-platform.css`、`base.css`、`focus.css`、`gradient-shadow-text.css`、`README.md` | 颜色 alias/明暗值、圆角、字体栈、排版、阴影/浮起、焦点环、动效、主题继承规则 |
| `@deepseek-ai/dsh-client-ui-primitives` | `README.md` | 共享控件、几何、Modal/Menu 焦点行为、SettingsForm 契约 |
| `@deepseek-ai/dsh-client-ui-layout` | `README.md` | AppFrame 三列、侧栏/右栏宽度、断点、顶层安全区 |
| `@deepseek-ai/dsh-agent-preset`（skill `dsh-doc`） | `references/ui-plugin.md`、`references/plugin-details.md` | 插件接入、slot、locale、资源清理、详情页图片规范 |

- `evidence: "official-installed-source"`：令牌名与值直接摘自上述 DSH 0.3.0-rc.2 安装样式（107 个令牌）。
- `evidence: "adapter"`：仅 **9 个间距 token**（`space.1…12` 4/8/12/16/20/24/32/40/48px）。DSH 没有提供 spacing 变量，这是 Design Hub 的 4px grid adapter，不冒充官方变量。
- 本包只存令牌名/数值与精简规则，**不分发 DSH 源 CSS、字体、图标或其它插件的 UI 源码**；插件仍应复用宿主原语并消费 `--dsw-*`。
- 快照：DSH `0.3.0-rc.2`，令牌包 `2026.12.1`；DSH 升级后需重新核对（模块内 `reference` 与 `docs/dsh-plugin-design.md` 标注版本）。

## 2. AI 进入后怎么用

```js
design_dsh({ action: 'list' })                    // 引擎概览 + 关键事实 + 规则分类 + 动作
design_dsh({ action: 'profile' })                 // 定位/布局事实/控件几何/字体/来源/边界
design_dsh({ action: 'tokens', theme: 'light' })  // 默认 light；再取 theme:'dark'
design_dsh({ action: 'rules', category: 'focus' }) // 27 条规则可按 category/query 筛选
design_dsh({ action: 'patterns', patternId: 'settings-form' })
design_dsh({ action: 'audit', css, markup, code })
design_dsh({ action: 'export', format: 'css', prefix: 'dh' }) // css | json | dtcg
```

也可以直接问 AI：`design_entry({ goal: '给 DSH 做一个插件设置页，用它的设计引擎和令牌' })`，入口会命中 `DSH 插件 UI / 交互设计（设计引擎与令牌）` 路线并给出 `design_dsh` 调用链。CLI：`design-hub dsh action=profile`、`design-hub dsh action=tokens theme=dark`、`design-hub dsh action=patterns patternId=settings-form`；MCP 客户端经 `design-hub-mcp` 自动获得 `design_dsh` 工具。

相关技能：加载 **`design-dsh-plugin`**（`design-master` 技能路由与全局设计提示也已指向它）。

## 3. 令牌包（116 个：70 颜色 + 21 尺度/动效/阴影 + 16 字体排版 + 9 间距 adapter）

### 3.1 必须记住的关键事实

| 事实 | 浅色（light） | 深色（dark） |
| --- | --- | --- |
| `--dsw-alias-brand-primary` **是中性墨色，不是蓝色** | `#0F1115` | `#F9FAFB` |
| `--dsw-alias-button-primary-fill`（主按钮） | `#0F1115` | `#F9FAFB` |
| `--dsw-alias-state-business-primary` 交互强调/焦点蓝 | `#4176E6` | `#7AAAFF` |
| `--dsw-alias-link` 链接 | `#4176E6` | `#7AAAFF` |
| `--dsw-alias-state-success-primary` | `#22C55E` | `#22C55E` |
| `--dsw-alias-state-warn-primary` | `#F59E0B` | `#F59E0B` |
| `--dsw-alias-state-error-primary` | `#EC1313` | `#F25A5A` |
| `--dsw-alias-state-done-primary` 完成（紫色，非绿色） | `#7C3AED` | `#A78BFA` |
| `--dsw-focus-ring-width` / 回退颜色 | `2px` / `#4176E6` | `2px` / `#7AAAFF` |

### 3.2 12 语义槽 → DSH 令牌映射

| 语义槽 | DSH 令牌/适配值 | light | dark | 证据 |
| --- | --- | --- | --- | --- |
| `color.bg` | `--dsw-alias-bg-base` | `#FFFFFF` | `#151517` | official |
| `color.surface` | `--dsw-alias-bg-layer-1` | `#FFFFFF` | `#232324` | official |
| `color.fg` | `--dsw-alias-label-primary` | `#0F1115` | `#F9FAFB` | official |
| `color.fg.muted` | `--dsw-alias-label-secondary` | `#61666B` | `#CFD3D6` | official |
| `color.border` | `--dsw-alias-border-l2` | `rgba(0,0,0,0.1)` | `rgba(255,255,255,0.12)` | official |
| `color.brand` | `--dsw-alias-brand-primary`（墨色） | `#0F1115` | `#F9FAFB` | official |
| `radius.md` | `--dsw-radius-md` | `12px` | `12px` | official |
| `space.md` | 4px grid adapter | `16px` | `16px` | adapter |
| `font.sans` | `--dsw-font-family` | DSH 系统字体栈 | 同左 | official |
| `text.md` | `--dsh-content-font-size` 默认值 | `14px` | `14px` | official |
| `shadow.overlay` | `--dsw-elevation-prominent` | 发丝描边 + 两层柔光 | 同左 | official |
| `motion.fast` | `--ds-transition-duration-fast` | `0.1s` | `0.1s` | official |

`design_dsh({action:'tokens'})` 还返回完整 `allTokens` / `flat` / `darkFlat` / `mapping` / `counts`；`tokens` 与 `darkTokens` 可按主题直接交给 `design_export`，或把 12 槽 `lightTokens` 交给 `design_tokens({ systemId:'dsh-plugin', tokens })` 做已有令牌对比。

### 3.3 其他关键令牌

- **表面**：`bg-layer-2`（#FFFFFF / #2C2C2E）、`bg-layer-3`（#FFFFFF / #353638）、`bg-overlay`（#E9ECF2 / #61666B）、`card-fill`（#FAFAFA / #212123）、`settings-card-fill/stroke`、`menu-surface-fill` rgba(252,253,254,.7) / rgba(48,49,54,.64) + `--dsw-menu-backdrop-filter: blur(40px) saturate(150%)`。
- **边框**：`border-l1..l4`（light rgba(0,0,0,.04/.1/.12/.16)，dark rgba(255,255,255,.06/.12/.16/.2)）、`border-selected` #ADB2B8。
- **文字**：`label-primary/secondary/tertiary/caption/dimmed`、`label-on-color` #FFFFFF、`toast-label`、`toast-action` #7AAAFF、`tooltip-label`、`menu-icon`。
- **按钮/交互**：`button-primary-fill/hover/dimmed`、`ghost-active-fill/border`、`contrast-fill`、`elevated-fill`、`floating-fill/hover`、`info-fill/hover`；`interactive-bg-hover/active/hover-solid/hover-accent/hover-danger`。
- **圆角**：`--dsw-radius-xs/sm/md/lg/xl/panel` = 4/8/12/16/20/28px；`--dsh-hairline-width` 0.5px（DPR 取整，最小 1 设备像素）。
- **动效**：0.1s/0.2s/0.3s 与 `cubic-bezier(0.4,0,0.2,1)`；`--dsw-shadow-lv1..lv3`；浮起 `--dsw-elevation-stroke/panel/prominent/soft`（0.5px 发丝描边 + 极淡柔光，画在 box-shadow 内）。
- **排版**：`--dsw-font-family`（系统 UI 栈）/`--ds-font-family-code`（代码栈，刻意没有裸 `monospace` 尾以避免 Windows 中文回退宋体）/`--dsw-font-family-brand`；内容字号默认 14px（10–22 可调）、代码 11px（10–16）、终端 13px（10–20）；`--dsw-font-xl-24`（600 24/32）、`l-20`（500 20/28）、`m-18`（实际 500 16/28）、`base-16`、`base-strong-16`、`s-14`、`markdown-base/small/code/code-block`。

## 4. 交互与设计规则（27 条，12 类）

`design_dsh({action:'rules'})` 可按 `category` 或 `query` 筛选，每条包含 `id / category / title / rule / source`。分类与条数：`theme(1)`、`color(5)`、`typography(3)`、`layout(4)`、`controls(4)`、`overlay(1)`、`focus(2)`、`motion(2)`、`localization(1)`、`lifecycle(2)`、`settings(1)`、`accessibility(1)`。

重点：

- **主题/颜色**：读 `--dsw-*` 令牌；不维护插件自有的 light/dark；brand 是墨色、焦点蓝用 business-primary、done 是紫色；状态不能只靠颜色；两套主题分别验对比度。
- **字体**：用宿主字体栈、尊重用户内容/代码字号；代码字体不带裸 `monospace`。
- **布局**：AppFrame 三列；侧栏 264–420px（默认 280、折叠轨道 56px、<768 抽屉、<1024 自动折叠）；右栏首开 45%、上限 70%、最小 300px、中心保留 400px；Modal ≥24px 视口边距；窄窗 390px/767px 不溢出。
- **控件**：优先复用 `@deepseek-ai/dsh-client-ui-primitives`（不复制控件、不引第二份 React/CDN、不导入其它插件组件）；Button md H36/R12、sm H28/R8；Switch 36×20 且 label 必填；SegmentedTabs md H42/inset4、sm H34/inset2；Tag 只读 11px / Pill 可独立筛选 / SegmentedControl 互斥模式 / SegmentedTabs 页面标签。
- **焦点/浮层**：焦点环 2px 回退 `--dsw-alias-state-business-primary`，禁止 outline none 无替代；Modal/Menu 共享顶层 Escape/Tab 与焦点归还；初始焦点用 `data-modal-autofocus`；菜单先消费局部 Escape；不做竞争性全局键盘监听。
- **动效**：共享时长/缓动，拖拽/即时切换不加过渡；所有动效必须有 `prefers-reduced-motion: reduce` 降级。
- **本地化/生命周期**：可见文案经 Client locale 服务；插件 meta 本地化；factory 无副作用，`ctx.effect`/`ctx.on` 注册并清理；不读其它插件 DOM/CSS；不替换 app root / 不向 body 追加第二应用；需要详情文档时最多一张特征图（640×300，无 text/脚本/外链，明暗可读）。
- **设置页**：SettingsForm 原语；只在保存按钮提交、卸载丢弃草稿；value 显示 overridden/reset；secret 初始为空、不自动填充、只报告已配置；失败保留草稿。
- **人工验收**：浅/深/系统主题、键盘全链路、焦点归还、390px 窄窗、200% 缩放、reduced-motion、读屏名称/角色/状态、加载/空/错/禁用态。

## 5. 7 个插件 UI 交互模式

`patterns`（列表）与 `patterns({patternId})`（结构/令牌/状态/规则/无障碍/常见错误）：

1. `plugin-panel` 插件主面板/导航页
2. `settings-form` 设置页/设置卡片
3. `confirm-modal` 确认/风险操作模态框
4. `status-feedback` 状态徽标/行内反馈/Toast
5. `filters-tabs` 筛选/视图切换工具栏
6. `empty-loading` 加载/空状态/错误恢复
7. `details-locale` 插件详情页/本地化内容

这些模式是设计起点，不替代真实实现；用 `design_dsh({action:'audit', ...})` 与 `design_validate` 双检后再进 `design_gate`。

## 6. `audit` 启发式审计

输入 `css`、`markup`、`code` 任一或组合；返回 `verdict: pass|warn|fail`、`score`、`findings`（`ruleId/severity/where/expected/actual/fix`）与 8 项人工清单：

| ruleId | 级别 | 检查 |
| --- | --- | --- |
| `dsh.raw-color` | warning | 非 `var()` 回退/数据 URL 的原始 hex/rgb/hsl 颜色（固定配色插画可在人工复核保留） |
| `dsh.focus-outline` | error（有替代时 warning） | `outline: none/0` 无焦点替代 |
| `dsh.reduced-motion` | warning | 有 transition/animation 却无 `prefers-reduced-motion: reduce` |
| `dsh.host-token-override` | warning | 在普通插件 CSS 重定义 `--dsw-alias-* / specific-* / static-*` |
| `dsh.no-host-tokens` | warning | 有颜色/背景/边框声明但完全不用 `--dsw-*` |
| `dsh.remote-asset` | warning | 远程 CDN/字体引用 |
| `dsh.host-dom-mutation` | error | 直接改写 `document.body`/documentElement 或 `createRoot(document.body)` |
| `dsh.react-root` | warning | `ReactDOM.createRoot/render`（应使用模块表 React 与 Slot） |
| `dsh.inline-handler` | warning | markup 中存在内联 `on*=` 事件属性 |
| `dsh.img-alt` | warning | `<img>` 缺 alt |

审计只基于传入字符串，不执行代码、不检查运行时 DOM/浏览器可访问性树；`verdict=pass` 不代表完整 WCAG 或 DSH 运行时验收。

## 7. 导出

- `format:'css'`（默认）：命名空间变量前缀 `--dh-*`（可用 `prefix` 改名，自动清洗非法字符），形如 `--dh-color-bg-base: var(--dsw-alias-bg-base, #FFFFFF);`，并在 `body[data-ds-dark-theme]` 提供深色回退；**只做回退，不重新定义宿主 `--dsw-*` 变量**。优先在真实插件中直接消费 `var(--dsw-*)`。
- `format:'json'`：全部 116 令牌 + `layout`（AppFrame/断点/模态边距）+ `geometry`（控件几何）+ `reference` 来源。
- `format:'dtcg'`：DTCG 风格 `$value/$type/$description/$extensions.design-hub`（含 cssVar/light/dark/evidence/source）；颜色 `$value` 为 light，dark 在扩展里；属于参考导出，严格格式契约仍走 `design_bridge`。

## 8. 集成与验证

- 目录：`SYSTEMS` 新增 `dsh-plugin`（名称 DSH Plugin UI（DeepSeek Harness）），`ENGINES` 新增 `dsh-plugin-engine`（role codegen）；目录统计变为 **22 个设计系统 / 23 个设计引擎**。`design_catalog` / `design_bridge` / `design_plan` 自动可见并可用。`design_bridge({ systemId: 'dsh-plugin' })` 直接使用本机 DSH 的 12 槽实际值（如 brand `#0F1115` / 深色 `#F9FAFB`，bg `#FFFFFF` / `#151517`，radius 12px）而不是通用蓝色基线；其 CSS 导出使用 `body[data-ds-dark-theme]` 并提示插件优先直接消费宿主 `var(--dsw-*)`、不要覆盖宿主令牌。
- 工具/技能：第 22 个工具 `design_dsh`（v2.43 当前工具总数为 23）（entry/CLI/MCP/registry 全部同步），第 11 个技能 `design-dsh-plugin`（v2.43 当前技能总数为 12；新增 `design-ai-native`）；`design_entry` 新增 DSH 插件路线与 workflow；全局设计提示与 `design-master` 路由指向 `design-dsh-plugin`。
- 测试：`tests/dsh-design.test.mjs` **82 项**（令牌数与关键实际值、12 槽映射、规则/模式引用完整性、审计各类发现、导出、工具集成、`apply()` 原生注册全部 23 个工具含 `design_dsh`、`design_ai_native` 的回归检查，以及 `design_bridge` 真实 DSH 浅/深色值的回归检查）；`tests/entry.test.mjs` **86 项**；`tests/mcp.test.mjs` **96 项**；`tests/skills.test.mjs` 74 项；全仓 `node scripts/verify.mjs`：**38 passed, 2 skipped, 0 failed**（新增 `tests/mobile-auth.test.mjs` 与 `tests/mobile-auth-components.test.mjs` 后通过项增至 37；`tests/dsh-design.test.mjs` 82 项）。
- 真实验证：`design_dsh` 输出经 Node 直接调用与 CLI/MCP 测试；MCP 静态清单随 22 工具重新生成（`node scripts/build-mcp-manifest.mjs`），工具描述含 DSH 关键事实。

## 9. 已知边界

- 令牌/布局/交互事实为 **DSH 0.3.0-rc.2 安装快照**；不同 DSH 版本、不同平台（darwin/win32）或主题覆盖下可能变化，升级后要重新取证。
- 间距为 Design Hub adapter（无 `--dsw-*` 变量）；不要把 `space.*` 当作官方 DSH 令牌。
- `audit` 是静态启发式，只检查显式传入的字符串；不会判断视觉美感、DOM 可访问性树、真实键盘/读屏行为、动态布局溢出或运行时主题正确性。
- 不包含 DSH 的专有图标、字体文件、源样式或 UI Kit 资产；真实插件开发时应以本机 DSH 原语包与其版本化文档为准，并人工验证。
