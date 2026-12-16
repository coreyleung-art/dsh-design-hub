---
name: design-dsh-plugin
description: "DSH 插件设计与交互设计：基于本机 DeepSeek Harness 0.3.0-rc.2 官方主题令牌、共享 UI 原语与 AppFrame 布局，设计/实现/审计 DSH 插件面板、设置页、Modal、筛选 tabs、状态反馈与插件详情页。"
whenToUse: "当任务涉及为 DeepSeek Harness（DSH）开发插件 UI、插件主面板、设置页、弹窗/菜单、插件详情页/市场预览、DSH 插件交互与无障碍设计，或需要 DSH 官方主题令牌（--dsw-*）时使用；普通 Web 页面优先 design-master，移动 App 用 design-mobile。"
---

# DSH 插件设计引擎（design-dsh-plugin）

为 **DeepSeek Harness（DSH）插件**做 UI 与交互设计时，不套用通用 Web 设计系统，而是消费 DSH 宿主自己的主题令牌、共享原语与 AppFrame 布局契约。设计中心内置专用引擎与令牌模块 **`design_dsh`**，来源为本机 DSH `0.3.0-rc.2` 安装包（主题样式与官方包 README），快照更新至令牌包 `2026.12.1`。

## 进入后先做

1. `design_dsh({ action: 'list' })` — 看引擎概览、116 个令牌 / 27 条规则 / 7 个交互模式与关键事实。
2. `design_dsh({ action: 'profile' })` — AppFrame 布局、侧栏/右栏几何、控件几何、来源与边界。
3. `design_dsh({ action: 'tokens', theme: 'light' })`（再取 `dark`）— 12 语义槽映射与全量令牌的实际值。
4. 按任务取 `design_dsh({ action: 'rules', category: 'focus' })` 或 `design_dsh({ action: 'patterns', patternId: 'settings-form' })`。
5. 设计/实现完成后：
   - `design_dsh({ action: 'audit', css, markup, code })` 做 DSH 契约启发式审计；
   - `design_validate({ tokens, css, markup })` 做通用可访问性/对比度验收；
   - 重要界面留存 `design_prototype` + `design_evidence`，用 `design_gate({ action: 'qa', ... })` 记录。

## 不可弄错的关键事实

- **`--dsw-alias-brand-primary` 是中性墨色**：浅色 `#0F1115`、深色 `#F9FAFB`；`--dsw-alias-button-primary-fill` 与它相同。**它不是蓝色**。
- **交互强调/焦点蓝** 是 `--dsw-alias-state-business-primary`：浅色 `#4176E6`、深色 `#7AAAFF`；链接用 `--dsw-alias-link`（`#4176E6` / `#7AAAFF`）。
- **`done` 状态是紫色**（`#7C3AED` / `#A78BFA`），不是绿色；成功、警告、错误、空闲、完成分别用 `--dsw-alias-state-{success,warn,error,idle,done}-*`。
- **主题**：插件只读 `--dsw-*` 令牌，不维护自己的 light/dark 状态；需要读取时用 `useTheme(selector)` / `ctx.theme.getTheme()` / `theme/change`，判断明暗看 `active.colorScheme`（不要看可能是 `system` 的 preference）。
- **表面**：基础背景 `bg-base`；面板/卡片 `bg-layer-1/2/3` 或 `card-fill`；设置卡片用 `--dsw-alias-settings-card-fill/stroke`；菜单用 `--dsw-menu-surface-fill` + `--dsw-menu-backdrop-filter`。
- **字体**：界面 `--dsw-font-family`、代码 `--ds-font-family-code`、品牌才用 `--dsw-font-family-brand`；代码字体栈不要加裸 `monospace` 尾（Windows 中文会回退宋体）。正文跟随 `--dsh-content-font-size`（默认 14px，10–22 可调），代码跟随 `--dsh-code-font-size`（默认 11px，10–16 可调）。
- **圆角/几何**：`--dsw-radius-xs/sm/md/lg/xl/panel` = 4/8/12/16/20/28px；Button md H36/R12、sm H28/R8；Switch 36×20 且 label 必填；SegmentedTabs md H42/inset4、sm H34/inset2；发丝线 `--dsh-hairline-width`（0.5px，按 DPR 取整，最小 1 设备像素）。
- **焦点**：宽度 `--dsw-focus-ring-width: 2px`，颜色回退链 `--dsw-focus-ring-color` → `--dsw-alias-state-business-primary`；禁止 `outline:none` 而无替代；密集表格/工具栏可 1px；指针模态对非可编辑控件的隐藏由 DSH 负责，插件不要自建焦点样式。
- **动效**：时长 `--ds-transition-duration-fast` 0.1s / `--ds-transition-duration` 0.2s / slow 0.3s，缓动 `--ds-ease-in-out` `cubic-bezier(0.4, 0, 0.2, 1)`；所有动效都提供 `@media (prefers-reduced-motion: reduce)` 降级。
- **浮起阴影**：用 `--dsw-elevation-panel/prominent/soft`（0.5px 发丝描边 + 两层极淡柔光，画在 box-shadow 内，组件 `border: 0`）；不要自造硬边框阴影；Modal 保留 ≥24px 视口边距，共享顶层 Escape/Tab 与焦点归还。
- **控件原语**：先查 `@deepseek-ai/dsh-client-ui-primitives`（Button / Input / Switch / SegmentedControl / Checkbox / Menu / Pill / Tag / Modal / Toast / Tooltip / SettingsForm / …）；不要复制已有控件，不引入第二份 React（CDN/UMD），不导入另一个插件的组件。`Tag` 只读徽标、`Pill` 可独立选择筛选、`SegmentedControl` 互斥模式、`SegmentedTabs` 页面标签。
- **布局**：AppFrame 三列（左侧栏 / main 主区 / 右侧栏）。侧栏 264–420px（默认 280、折叠轨道 56px；<768px 抽屉；<1024px 自动折叠）；右栏首开 45%、上限 70%、最小 300px、中心保留 400px。面板占根作用域 `main` 槽位，导航用 `ctx.layout.selectPanel(id)`；选已分配空间的 slot（如 `conversation.composer.dock`），仅必要时用 `shell.overlay`；不要替换 app root 或往 `document.body` 追加第二个应用。
- **本地化/生命周期**：所有可见 UI 文案经 Client locale 服务；插件 `meta.title/description` 本地化；详情文档最多一张特征图（SVG 640×300，无 text/脚本/外链）；factory 无副作用，`ctx.effect` / `ctx.on` 注册样式/timer/listener 并清理；不读其它插件 DOM/CSS/组件源码。
- **设置页**：用 SettingsForm 原语；只在保存按钮提交、卸载丢弃草稿；value 字段显示 overridden/reset；secret 字段初始为空、不自动填充、只报告是否已配置；保存失败保留草稿。
- **间距**：DSH 不提供 spacing 变量；`design_dsh` 的 `space.1…12` 是 Design Hub **4px grid adapter**（4/8/12/16/20/24/32/40/48px），不要冒充 DSH 官方变量（`evidence: "adapter"` 已标注）。

## 7 个可直接用的插件交互模式

`plugin-panel` 主面板/导航页 · `settings-form` 设置卡片 · `confirm-modal` 风险确认 · `status-feedback` 状态反馈/Toast · `filters-tabs` 筛选/视图切换 · `empty-loading` 加载/空/错误 · `details-locale` 插件详情/本地化预览。

每个模式含结构、关键令牌、状态、关联规则、无障碍要求与常见错误；用 `design_dsh({ action: 'patterns', patternId: '<id>' })` 取详情。

## 令牌导出与通用工具衔接

- `design_dsh({ action: 'tokens', theme: 'light' | 'dark' })` 返回 12 语义槽 `tokens`、`darkTokens`、完整 `flat`/`allTokens`；可直接把 `tokens` 交给 `design_export`（prefix 建议 `dsh`）。
- `design_tokens({ systemId: 'dsh-plugin', tokens: <已有令牌> })` 可在已有令牌迁移时做 12 槽对比（目录系统 `dsh-plugin` → 引擎 `dsh-plugin-engine`）。
- `design_dsh({ action: 'export', format: 'css' })` 默认导出带明暗回退的命名空间变量（`--dh-*`，指向 `var(--dsw-*, fallback)`），**不覆盖宿主 `--dsw-*` 令牌**；`format: 'json' | 'dtcg'` 导出完整清单（含 layout/geometry/证据）。
- 想复用主题样式/图标/字体：不复制 DSH 源 CSS、字体、图标或其它插件资源；插件消费宿主令牌与共享原语。

## 审计与验收边界

`design_dsh({ action: 'audit', css, markup, code })` 是**静态启发式**，检查：原始颜色、`outline:none` 无替代、动效缺 `prefers-reduced-motion`、重定义宿主 `--dsw-*` 令牌、无宿主令牌的颜色声明、远程 CDN/字体、直接改写宿主根 DOM、自建第二 React root、内联事件、`<img>` 缺 alt。它不替代：真实 DSH 运行时渲染、浅/深/系统主题截图、键盘遍历、读屏软件、390px 窄窗与 200% 缩放检查；交付时在项目 `design_context` 记录决策/例外，并用 `design_gate` 留证据。

令牌与规则基于本机 DSH `0.3.0-rc.2` 快照；DSH 升级后先重新核对版本与令牌，再更新快照和 `design_dsh` 审计。
