---
name: design-master
description: "设计大师工作流：进入设计中心先调 design_entry 获取能力地图；为任意 UI 任务确定设计方向、选择设计系统、生成统一令牌契约、产出页面/组件规格，并用 design_validate 按可执行标准验收。"
whenToUse: "当任务涉及界面设计、设计系统选型、设计令牌、页面/组件规格、UI 代码实现或设计评审，或刚进入设计中心想快速知道有什么工具与模块可用时使用；纯后端/数据任务不需要。"
---

# Design Master

把任何 UI 需求从“能画出来”推进到“有系统、有标准、可验收”。设计中心当前提供 **24 个 `design_*` 工具 + 13 个技能**；本技能主用下列主流程工具，完整索引由 `design_entry` 返回。

## 进入后第一步（AI native 入口）

先调用 **`design_entry({})`**（或 `design_entry({ goal: '<一句话目标>' })`）一次看清：24 个工具、13 个技能、8 个移动模板、8 个流程样板、25 个部件/手势模块（5 类）、8 个页面配方、22 个设计系统 / 23 个设计引擎、DSH 插件设计引擎、场景路由与护栏。

- 不知道用哪个工具 → `design_entry({ goal: '<目标>' })`，按返回的路线直接调工具；
- 想看全部模块清单 → `design_entry({ section: 'modules' })`；
- 只做移动规范/样板/部件或手势 → 加载 `design-mobile`；只改令牌 → `design-tokens`；只审 UI → `design-review`；交付证据/资产 → `design-workbench`；
- AI-native 界面（AI 助手/Copilot/生成式 UI/审批门/长任务/转人工/隐私偏好）、AI 访问调度（预算/队列/限流/重试/长任务/租约/审计）或需要原创 HTML 原型与上游标准化参考 → `design-ai-native`（`design_ai_native`）。
- 设计 DeepSeek Harness（DSH）插件 UI / 交互 / 插件详情页 → 加载 **`design-dsh-plugin`** 技能，先用 `design_dsh` 拿本机 DSH 主题令牌、交互规则与插件 UI 模式（不要套用通用 Web 设计系统）。
- 在终端/CI → `design-hub entry [目标]` 或 `design-hub call design_entry section=modules`。
- 外部 MCP 客户端（Claude Desktop / Claude Code / Codex / Cursor 等）→ 使用 `design-hub-mcp` stdio MCP 适配器；用 `design-hub mcp --print-config` 生成配置，`--tools core` 可只暴露 9 个高频工具（详见 `docs/mcp.md`）。

不要靠猜工具名或模块是否存在：先 `design_entry` 或 `design_mobile({ action: 'list' })`，再执行。

## 何时使用

- 新建或改造页面、组件、设计系统；
- 需要在多个设计系统之间选型；
- 需要产出设计令牌、主题、暗色模式；
- 需要评审一份 UI 代码/截图是否达标；
- 需要把设计规范交给另一个智能体执行。

## 技能路由

- 端到端新建/改造 → 本技能；
- 刚进入设计中心、不知道有哪些能力/模块/用哪个工具 → 先调 `design_entry`，不必额外加载技能；
- 只评审现有 UI、不改代码 → `design-review`；
- 令牌/主题/换肤/迁移/多端导出 → `design-tokens`；
- 移动端三端规范/令牌/8 模板/8 流程样板/25 部件与手势模块、7 个登录交互原型模板、跨 App 授权登录（企业微信/微信/抖音/支付宝）、16 个授权标准部件（P0 8 + P1 8 账号安全与恢复）与 4 家 P2 扩展 Provider（passkey/apple/google/enterprise-sso，8 变体）/错误分类/Adapter 契约 → `design-mobile`（login-* / auth-* 动作）；
- DeepSeek Harness 插件 UI / 交互设计（--dsw-* 主题令牌、原语、AppFrame 布局、模式与审计）→ `design-dsh-plugin`；
- 无障碍专项审计与修复 → `design-a11y`；
- 文稿/生成过程/ComfyUI 记录 → `design-workbench`；
- 平面/印前 → `design-graphic`；
- 3D 资产审阅 → `design-3d`；
- 视频/动效交付 → `design-video`。

## 不可妥协的底线

1. 正文对比度 ≥ 4.5:1；大字/UI 边界 ≥ 3:1。
2. 键盘焦点可见；禁止全局 `outline:none` 且无替代。
3. 业务代码只消费语义令牌，不直接引用原始色阶。
4. 间距落在 4px 网格；正文 14–18px，控件字号 ≥ 12px。
5. 交互控件至少有 default / hover / active / focus-visible / disabled。
6. 有 transition/animation 就提供 `prefers-reduced-motion` 降级。
7. 320px 不横向滚动；正文行宽 45–75ch。
8. 按钮有可访问名称、图片有 alt、表单有 label。
9. 交付前替换模板品牌基线值，并保留来源令牌注释。
10. `design_validate` 有 error 不得交付；manual 清单逐项确认。
11. 没有视觉目标时不要直接写页面：先给 3 个差异化方向，或明确说明只是做令牌/审计/结构。
12. 交付前必须有证据：验证结果、截图或可打开的 Prototype 修订；不要把“代码写完”当成“设计完成”。

## 工作流（按顺序，不要跳步）

### 0. 约束与既有决策
先读：
`design_context({ action: 'get' })`
若已有 systemId、品牌值、令牌前缀、例外或评审，继承它们，不要重新发明；没有则记录假设。
提取：产品目标、用户、平台（web/mobile）、品牌资产（有/无）、必须沿用的系统、交付形态（页面/组件/令牌）、时间与可访问性要求。
缺少关键信息时，先列出假设，不要停下等待。
同时判断视觉目标是否存在：用户给了参考、截图、品牌规范，才算有目标；否则进入第 1 步的“三方向”闸门。
先把最小简报写进闸门：
`design_gate({ action: 'brief', goal, user, constraints, visualTarget })`
简报不完整时不要直接构建。

### 1. 方向（视觉目标闸门）
没有明确视觉目标时，先给 **3 个差异化方向**，每个方向写：
- 一句话定位
- 关键视觉决策（色彩/字体/密度/形状/图像）
- 适合的用户结果
- 明确不做什么

让用户选 1 个再继续。用户说“你决定/随便/直接做”不豁免这个闸门；可以给出推荐方向，但仍要说明取舍。
把方向与选择写入闸门：
`design_gate({ action: 'directions', directions, selectedDirection })`
`design_gate({ action: 'select', index })`
若本机有可用的风格技能（如极简、暗色 SaaS、Bento），先加载它确定视觉方向。
本插件负责系统、令牌与标准，不负责替代风格判断。

### 2. 计划与选型
先尝试：
`design_plan({ brief, platform?, framework?, systemId?, brand?, density?, darkMode? })`
它一次返回方向、选型理由与被拒方案、令牌覆盖、PageSpec（分区/组件/状态/响应式/无障碍）与下一步工具调用。
需要横向比较时再用 `design_catalog({ query, framework, view: 'compact' })`；
需要某个页面模式的完整状态与验收清单时用 `design_recipe({ id })`。
可用配方：dashboard / settings-form / data-table / marketing-hero / mobile-checkout / empty-state / auth / pricing。
输出 DesignDecision 与 PageSpec；不要只报分数。

### 3. 令牌
若项目已有令牌，先：
`design_tokens({ systemId, tokens })`
自动识别 DTCG、Tokens Studio、Figma Variables JSON 与扁平键值；必要时用 `format` 显式指定。
确认 12 个槽位覆盖、暗色缺口、非语义令牌与目标系统源令牌映射，再决定迁移。
生成新契约时：
`design_bridge({ systemId, format: 'css', prefix, naming, dark: true })`
需要落地多端产物时：
`design_export({ tokens, prefix, targets: ['css','scss','js','json','swift','android'] })`
同样支持 Tokens Studio / Figma Variables 作为输入。
优先 CSS 变量或 DTCG；需要类型安全时用 ts；需要多端时用 style-dictionary。
把生成结果视为**基线**：品牌色、字体、圆角必须替换；保留“来源令牌”注释。

### 4. 页面/组件规格
在写代码前先写 PageSpec：分区、组件、状态、响应式、无障碍、开放问题。
常用模式：仪表盘、设置表单、数据表格、营销首屏、移动端结算、空状态。
每个交互组件必须列出 hover/active/focus-visible/disabled/loading/error。

### 5. 实现
用项目既有技术栈实现；只消费第 3 步的令牌。不要引入第二套颜色/间距体系。
优先语义 HTML；图标按钮补 aria-label；表单补 label；图片补 alt。
需要可视化评审时，把 HTML 存进 Prototype：
`design_prototype({ action: 'apply', title, html })`
后续定点修改用 `oldString` + `newString`，每次都会生成新修订；在 Design Hub 的 **原型** 标签页实时预览、切换修订、点选元素。
点选后模型用 `design_prototype({ action: 'selection', id })` 读取当前会话的反馈；不同 DSH 会话的 selection 相互隔离。
QA 前可显式截图：
`design_evidence({ action: 'capture', prototypeId, revision, width, height })`
截图由插件内隔离浏览器生成，只接受本插件 HTML，不抓外部 URL。

### 6. 验收（硬门槛）
调用：
`design_validate({ tokens, css, markup })`
- verdict=fail：修复所有 error，重新验证。
- verdict=warn：逐条处理，或在 ReviewReport 记录接受的权衡。
- manual 清单：触控 44px、状态齐全、不只靠颜色、320/768/1280、文案、许可。
- **闸门**：有 error、manual 未确认、或没有可打开的证据时，不得把 Artifact 标为 `approved`，也不得回复“完成”。
- 把 QA 写入流程闸门：
`design_gate({ action: 'qa', checks, evidence, summary })`
如果没传 evidence，可加 `prototypeId`、`revision`、`width`、`height`，闸门会先自动截图再记录。
只有所有 checks 为 pass 且 evidence 非空，`status.ready` 才会是 true；否则返回 blockers。
- 方向保存/切换时会自动生成 `.design-hub/gate/directions.svg`，路径记录在 `gate.directionsBoard`。
- 设计稿与实现不一致时，以可打开的原型/截图和验证结果为准。

### 7. 交付
同时给出：
- DesignDecision（选型与方向）
- PageSpec（页面/组件规格）
- ReviewReport（评分、findings、manual 结论）
- Prototype 修订号或可打开预览（如适用）
写入项目记忆，让下一个智能体接得上：
`design_context({ action: 'set', patch: { systemId, brand, tokens } })`
`design_context({ action: 'append', entry: { kind: 'decision', title, summary } })`
`design_context({ action: 'append', entry: { kind: 'review', score, verdict, summary } })`
已接受的 warning 用 `kind: 'exception'` 记录理由。
生成了图片/HTML/视频/令牌时，用 `design_artifact` 登记，并用 `present` 打开官方预览；有外部生成任务时用 `design_run` 记录谱系。
需要跨项目复用、去重或保留修订时，用 `design_asset` 导入全局资产库，再把资产 `link` 到项目；项目只保存引用，不复制大文件。
HTML 原型优先用 `design_prototype` 保存修订，再把 Prototype 作为交付证据；不要只贴一段 HTML。
平面/印刷稿先走 `design_graphic` 的 plan/preflight，把 `print` 元数据写入 Artifact；不要凭感觉编造出血、DPI 或 CMYK。
说明未解决的风险与下一步。不要只贴代码。

## 输出契约

### DesignDecision
```json
{
  "context": { "product": "", "audience": "", "platform": "web", "brand": "", "constraints": [] },
  "direction": { "keywords": [], "references": [], "styleSkill": "" },
  "system": { "id": "", "name": "", "why": "", "rejected": [{ "id": "", "whyNot": "" }] },
  "tokens": { "sourceSystem": "", "overrides": [], "confidence": "high|partial" },
  "risks": [],
  "acceptance": []
}
```

### PageSpec
```json
{
  "goal": "",
  "sections": [{ "name": "", "purpose": "", "components": [], "tokens": [], "states": [] }],
  "layout": { "grid": "", "breakpoints": [], "maxWidth": "" },
  "a11y": [], "responsive": [], "openQuestions": []
}
```

### ReviewReport
```json
{
  "score": 0,
  "verdict": "pass|warn|fail",
  "findings": [{ "ruleId": "", "severity": "", "where": "", "fix": "" }],
  "manual": [{ "id": "", "status": "done|todo", "note": "" }]
}
```

## 工具

- `design_entry`：AI 入口与能力地图；`goal` 按目标路由，`section` 查看 tools/modules/routes/workflows 等。第一次进入或不知道用哪个工具先调它。
- `design_plan`：brief → 方向/选型/PageSpec/令牌覆盖/下一步；可强制 platform、framework、systemId、recipe、brand。
- `design_catalog`：目录与选型；`view:'compact'|'detail'`，`id` 精确查询。
- `design_recipe`：8 个页面配方的分区、组件、状态、令牌、无障碍与验收。
- `design_mobile`：iOS/Android/HarmonyOS 规范与令牌、8 模板、8 流程样板（scaffold）、25 部件/手势模块（components/component/kit）、7 个登录交互原型（login-templates/login-template/login-scaffold）、5 个跨 App 授权登录逻辑模板（auth-flows/auth-flow：identity-chain + wecom/wechat/douyin/alipay，11 变体/19 状态/16 安全规则）、16 个授权标准部件（auth-components/auth-component/auth-kit，可按 phase 过滤：P0 8 + P1 8，含账号恢复/二次验证/风控挑战/设备会话/多账号切换/游客升级/通知偏好/第三方 SDK 清单；provider-list/scope-consent/transaction-status/qr-login-panel/result-recovery/phone-bind-form/conflict-resolver/linked-identity-list）、4 家 P2 扩展 Provider 标准件（auth-providers/auth-provider：passkey/apple/google/enterprise-sso，8 变体/22 官方来源/21 专项场景）、AuthErrorTaxonomy 与 AuthProviderAdapter 契约（auth-contracts，17 错误码/17 一致性场景）、对比与多端导出。
- `design_ai_native`：AI-native 接口设计与 AI 访问调度；`list` / `principles` / `patterns` / `pattern` / `scheduling` / `templates` / `template` / `scaffold`（自包含 HTML 原型）/ `audit`（19 条规则启发式审计 markup/css/schedule 或内建模板）/ `verify`（audit + 通用 design_validate 组合校验，可加 save:true）/ `save-prototype`（Host 内保存到项目原型库并自动审计）/ `checklist`（16 项）。
- `design_dsh`：DSH 插件设计与交互引擎；`list` / `profile` / `tokens`（116 个 --dsw-* 令牌，light/dark）/ `rules`（27 条）/ `patterns`（7 个插件 UI 模式）/ `audit`（DSH 契约启发式）/ `export`（css/json/dtcg）。
- `design_tokens`：导入 DTCG / Tokens Studio / Figma Variables / 扁平令牌，对比 12 槽位覆盖、暗色缺口与源令牌映射。
- `design_export`：把上述任一格式编译成 CSS / SCSS / JS / JSON / Swift / Android XML。
- `design_context`：读写项目设计记忆（系统、品牌、例外、评审），跨会话继承。
- `design_artifact`：登记图片/HTML/视频/令牌等文稿，记录状态、标签、生成谱系与 print 印前元数据。
- `design_asset`：全局资产库；内容寻址 blob + SQLite/FTS5 索引 + 项目引用；P0 支持 import/query/get/link/verify/export。
- `design_prototype`：HTML 原型修订链；整页 apply、oldString/newString 定点改、get 读修订、selection 读当前会话点选。Design Hub 的 **原型** 标签页实时预览。
- `design_evidence`：插件内隔离浏览器截取 Prototype；外部 DNS 阻断，证据写入 .design-hub/evidence/。
- `design_gate`：流程闸门；brief → 3 个方向 → select → qa。方向自动生成方向图；QA 需所有检查 pass 且有 evidence，否则返回 blockers。
- `design_graphic`：平面格式、尺寸/出血/DPI/色彩计划与印前预检。
- `design_3d`：3D 模型 inspect 与面数/材质/贴图/LOD/单位预检。
- `design_video`：视频格式、MP4/MOV inspect 与分辨率/帧率/音轨/字幕预检。
- `design_run`：登记 ComfyUI 等外部 Run，关联输出 Artifact。
- `design_board`：把 Artifact 放到画布，保存节点/边/视口；`autoLayout` 支持 `groupBy: 'run'|'tag'|'kind'` 生成分组 Frame，也支持 `layout: 'architecture'|'force'|'tree'` 图示布局；`buildCatalog` 可生成系统→引擎关系图，`addDomainNodes` 可加入 system/engine/run/token/component/note 节点。
- `design_bridge`：令牌契约；`includeFiles`/`includeMapping` 控制返回体积。
- `design_validate`：确定性检查；返回 ruleId、severity、where、expected、actual、fix。
- `design_registry`：查看插件能力登记、工具/技能清单与能力地图画布。

## 反模式

- 为 DSH 插件设计 UI 时直接套用通用 Web 设计系统或硬编码颜色：应加载 `design-dsh-plugin` 并使用 `design_dsh`；记住 `--dsw-alias-brand-primary` 是墨色、焦点/强调蓝是 `--dsw-alias-state-business-primary`。
- 先写页面再补令牌；同一页面出现两套间距/颜色。
- 用纯灰字“显得高级”，导致对比度不足。
- 只做默认态，不定义 hover/focus/disabled/loading/empty/error。
- 把模板品牌色当成品；把基线令牌原样交付。
- 用 div 当按钮、图标按钮无名称、图片无 alt。
- 只看 1280 宽度，不检查 320/768。
- 把 `design_validate` 的 warning 当通过；error 当建议。
