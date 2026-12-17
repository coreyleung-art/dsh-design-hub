import { readFileSync } from 'node:fs'

/**
 * The global `design-master` skill: what turns the catalog/bridge tools into a
 * repeatable design procedure for *any* agent in this profile.
 *
 * Registered at runtime (`source: 'runtime'`), unscoped, so it lands in the
 * global skills layer. Keep this content compact: details stay in tool results
 * and standards data; the skill carries the workflow and the gates.
 */
export const SKILL_NAME = 'design-master'
export const SKILL_DESCRIPTION =
  '设计大师工作流：进入设计中心先调 design_entry 获取能力地图；为任意 UI 任务确定设计方向、选择设计系统、生成统一令牌契约、产出页面/组件规格，并用 design_validate 按可执行标准验收。'
export const SKILL_WHEN_TO_USE =
  '当任务涉及界面设计、设计系统选型、设计令牌、页面/组件规格、UI 代码实现或设计评审，或刚进入设计中心想快速知道有什么工具与模块可用时使用；纯后端/数据任务不需要。'

export const SKILL_CONTENT = `# Design Master

把任何 UI 需求从“能画出来”推进到“有系统、有标准、可验收”。设计中心当前提供 **24 个 \`design_*\` 工具 + 14 个技能**；本技能主用下列主流程工具，完整索引由 \`design_entry\` 返回。

## 进入后第一步（AI native 入口）

先调用 **\`design_entry({})\`**（或 \`design_entry({ goal: '<一句话目标>' })\`）一次看清：24 个工具、14 个技能、8 个移动模板、8 个流程样板、25 个部件/手势模块（5 类）、8 个页面配方、22 个设计系统 / 23 个设计引擎、AI-native 与用户反馈模块、DSH 插件设计引擎、场景路由与护栏。

- 不知道用哪个工具 → \`design_entry({ goal: '<目标>' })\`，按返回的路线直接调工具；
- 想看全部模块清单 → \`design_entry({ section: 'modules' })\`；
- 只做移动规范/样板/部件或手势 → 加载 \`design-mobile\`；只改令牌 → \`design-tokens\`；只审 UI → \`design-review\`；交付证据/资产 → \`design-workbench\`；
- 设计 DeepSeek Harness（DSH）插件 UI / 交互 / 插件详情页 → 加载 **\`design-dsh-plugin\`** 技能，先用 \`design_dsh\` 拿本机 DSH 主题令牌、交互规则与插件 UI 模式（不要套用通用 Web 设计系统）。
- 在终端/CI → \`design-hub entry [目标]\` 或 \`design-hub call design_entry section=modules\`。
- 外部 MCP 客户端（Claude Desktop / Claude Code / Codex / Cursor 等）→ 使用 \`design-hub-mcp\` stdio MCP 适配器；用 \`design-hub mcp --print-config\` 生成配置，\`--tools core\` 可只暴露 9 个高频工具（详见 \`docs/mcp.md\`）。

不要靠猜工具名或模块是否存在：先 \`design_entry\` 或 \`design_mobile({ action: 'list' })\`，再执行。

## 何时使用

- 新建或改造页面、组件、设计系统；
- 需要在多个设计系统之间选型；
- 需要产出设计令牌、主题、暗色模式；
- 需要评审一份 UI 代码/截图是否达标；
- 需要把设计规范交给另一个智能体执行。

## 技能路由

- 端到端新建/改造 → 本技能；
- 只评审现有 UI、不改代码 → \`design-review\`；
- 令牌/主题/换肤/迁移/多端导出 → \`design-tokens\`；
- 移动端三端规范/令牌/模板（iOS / Android / HarmonyOS）、7 个登录交互原型模板与跨 App 授权登录（企业微信/微信/抖音/支付宝）、16 个授权标准部件（P0 8 + P1 8：账号恢复/二次验证/风控挑战/设备会话/多账号/游客升级/通知偏好/SDK 清单）、4 家 P2 扩展 Provider（passkey / apple / google / enterprise-sso，8 变体）与 AuthErrorTaxonomy/AuthProviderAdapter 契约（auth-components/auth-component/auth-kit/auth-contracts/auth-providers/auth-provider）→ \`design-mobile\`；
- AI-native 界面（AI 助手/Copilot/生成式 UI/审批门/长任务/转人工/隐私偏好）、AI 访问调度（预算/队列/限流/重试/长任务/租约/审计）或需要原创 HTML 原型与上游标准化参考 → \`design-ai-native\`（\`design_ai_native\`）。
- 用户反馈与闭环（反馈入口、故障/需求提报、页面确认/点选、截图标注、我的反馈/通知、管理处理台、上下文隐私、AI 草稿与语音反馈边界、结果评价、自动监察、修复回访、公共反馈板）→ \`design-user-feedback\`（\`design_user_feedback\`）；只吸收契约与不变量、模板独立原创；P0+P1+P2 全部已交付，通用语音交互设计另行独立立项。
- 交付物登记为资产 / 需要标准资产登记 MCP、CLI、skill（契约 design-hub.asset-registration/v1，幂等/权利/回执，一次完成 workbench Artifact→全局资产库→项目链接→集合）→ \`design-asset-registration\`；动作是 \`design_asset({ action:"register", projectPath, registration })\`，CLI 是 \`design-hub register-asset\`。
- 无障碍专项审计与修复 → \`design-a11y\`；
- 文稿/生成过程/ComfyUI 记录 → \`design-workbench\`；
- 平面/印前 → \`design-graphic\`；
- 3D 资产审阅 → \`design-3d\`；
- 视频/动效交付 → \`design-video\`。

## 不可妥协的底线

1. 正文对比度 ≥ 4.5:1；大字/UI 边界 ≥ 3:1。
2. 键盘焦点可见；禁止全局 \`outline:none\` 且无替代。
3. 业务代码只消费语义令牌，不直接引用原始色阶。
4. 间距落在 4px 网格；正文 14–18px，控件字号 ≥ 12px。
5. 交互控件至少有 default / hover / active / focus-visible / disabled。
6. 有 transition/animation 就提供 \`prefers-reduced-motion\` 降级。
7. 320px 不横向滚动；正文行宽 45–75ch。
8. 按钮有可访问名称、图片有 alt、表单有 label。
9. 交付前替换模板品牌基线值，并保留来源令牌注释。
10. \`design_validate\` 有 error 不得交付；manual 清单逐项确认。
11. 没有视觉目标时不要直接写页面：先给 3 个差异化方向，或明确说明只是做令牌/审计/结构。
12. 交付前必须有证据：验证结果、截图或可打开的 Prototype 修订；不要把“代码写完”当成“设计完成”。

## 工作流（按顺序，不要跳步）

### 0. 约束与既有决策
先读：
\`design_context({ action: 'get' })\`
若已有 systemId、品牌值、令牌前缀、例外或评审，继承它们，不要重新发明；没有则记录假设。
提取：产品目标、用户、平台（web/mobile）、品牌资产（有/无）、必须沿用的系统、交付形态（页面/组件/令牌）、时间与可访问性要求。
缺少关键信息时，先列出假设，不要停下等待。
同时判断视觉目标是否存在：用户给了参考、截图、品牌规范，才算有目标；否则进入第 1 步的“三方向”闸门。
先把最小简报写进闸门：
\`design_gate({ action: 'brief', goal, user, constraints, visualTarget })\`
简报不完整时不要直接构建。

### 1. 方向（视觉目标闸门）
没有明确视觉目标时，先给 **3 个差异化方向**，每个方向写：
- 一句话定位
- 关键视觉决策（色彩/字体/密度/形状/图像）
- 适合的用户结果
- 明确不做什么

让用户选 1 个再继续。用户说“你决定/随便/直接做”不豁免这个闸门；可以给出推荐方向，但仍要说明取舍。
把方向与选择写入闸门：
\`design_gate({ action: 'directions', directions, selectedDirection })\`
\`design_gate({ action: 'select', index })\`
若本机有可用的风格技能（如极简、暗色 SaaS、Bento），先加载它确定视觉方向。
本插件负责系统、令牌与标准，不负责替代风格判断。

### 2. 计划与选型
先尝试：
\`design_plan({ brief, platform?, framework?, systemId?, brand?, density?, darkMode? })\`
它一次返回方向、选型理由与被拒方案、令牌覆盖、PageSpec（分区/组件/状态/响应式/无障碍）与下一步工具调用。
需要横向比较时再用 \`design_catalog({ query, framework, view: 'compact' })\`；
需要某个页面模式的完整状态与验收清单时用 \`design_recipe({ id })\`。
可用配方：dashboard / settings-form / data-table / marketing-hero / mobile-checkout / empty-state / auth / pricing。
输出 DesignDecision 与 PageSpec；不要只报分数。

### 3. 令牌
若项目已有令牌，先：
\`design_tokens({ systemId, tokens })\`
自动识别 DTCG、Tokens Studio、Figma Variables JSON 与扁平键值；必要时用 \`format\` 显式指定。
确认 12 个槽位覆盖、暗色缺口、非语义令牌与目标系统源令牌映射，再决定迁移。
生成新契约时：
\`design_bridge({ systemId, format: 'css', prefix, naming, dark: true })\`
需要落地多端产物时：
\`design_export({ tokens, prefix, targets: ['css','scss','js','json','swift','android'] })\`
同样支持 Tokens Studio / Figma Variables 作为输入。
移动端先用 \`design_mobile({ action: 'tokens', platformId: 'ios' | 'android' | 'harmonyos', brand? })\`，把返回的 12 语义槽交给 design_export；完整移动包用 \`design_mobile({ action: 'export', platformId, targets })\`。mobile 包会标记 official 与 adapter 证据状态，adapter 不是平台强制值。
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
\`design_prototype({ action: 'apply', title, html })\`
后续定点修改用 \`oldString\` + \`newString\`，每次都会生成新修订；在 Design Hub 的 **原型** 标签页实时预览、切换修订、点选元素。
点选后模型用 \`design_prototype({ action: 'selection', id })\` 读取当前会话的反馈；不同 DSH 会话的 selection 相互隔离。
QA 前可显式截图：
\`design_evidence({ action: 'capture', prototypeId, revision, width, height })\`
截图由插件内隔离浏览器生成，只接受本插件 HTML，不抓外部 URL。

### 6. 验收（硬门槛）
调用：
\`design_validate({ tokens, css, markup })\`
- verdict=fail：修复所有 error，重新验证。
- verdict=warn：逐条处理，或在 ReviewReport 记录接受的权衡。
- manual 清单：触控 44px、状态齐全、不只靠颜色、320/768/1280、文案、许可。
- **闸门**：有 error、manual 未确认、或没有可打开的证据时，不得把 Artifact 标为 \`approved\`，也不得回复“完成”。
- 把 QA 写入流程闸门：
\`design_gate({ action: 'qa', checks, evidence, summary })\`
如果没传 evidence，可加 \`prototypeId\`、\`revision\`、\`width\`、\`height\`，闸门会先自动截图再记录。
只有所有 checks 为 pass 且 evidence 非空，\`status.ready\` 才会是 true；否则返回 blockers。
- 方向保存/切换时会自动生成 \`.design-hub/gate/directions.svg\`，路径记录在 \`gate.directionsBoard\`。
- 设计稿与实现不一致时，以可打开的原型/截图和验证结果为准。

### 7. 交付
同时给出：
- DesignDecision（选型与方向）
- PageSpec（页面/组件规格）
- ReviewReport（评分、findings、manual 结论）
- Prototype 修订号或可打开预览（如适用）
写入项目记忆，让下一个智能体接得上：
\`design_context({ action: 'set', patch: { systemId, brand, tokens } })\`
\`design_context({ action: 'append', entry: { kind: 'decision', title, summary } })\`
\`design_context({ action: 'append', entry: { kind: 'review', score, verdict, summary } })\`
已接受的 warning 用 \`kind: 'exception'\` 记录理由。
生成了图片/HTML/视频/令牌时，用 \`design_artifact\` 登记，并用 \`present\` 打开官方预览；有外部生成任务时用 \`design_run\` 记录谱系。
需要跨项目复用、去重或保留修订时，用 \`design_asset\` 导入全局资产库，再把资产 \`link\` 到项目；项目只保存引用，不复制大文件。
HTML 原型优先用 \`design_prototype\` 保存修订，再把 Prototype 作为交付证据；不要只贴一段 HTML。
平面/印刷稿先走 \`design_graphic\` 的 plan/preflight，把 \`print\` 元数据写入 Artifact；不要凭感觉编造出血、DPI 或 CMYK。
说明未解决的风险与下一步。不要只贴代码。

## 输出契约

### DesignDecision
\`\`\`json
{
  "context": { "product": "", "audience": "", "platform": "web", "brand": "", "constraints": [] },
  "direction": { "keywords": [], "references": [], "styleSkill": "" },
  "system": { "id": "", "name": "", "why": "", "rejected": [{ "id": "", "whyNot": "" }] },
  "tokens": { "sourceSystem": "", "overrides": [], "confidence": "high|partial" },
  "risks": [],
  "acceptance": []
}
\`\`\`

### PageSpec
\`\`\`json
{
  "goal": "",
  "sections": [{ "name": "", "purpose": "", "components": [], "tokens": [], "states": [] }],
  "layout": { "grid": "", "breakpoints": [], "maxWidth": "" },
  "a11y": [], "responsive": [], "openQuestions": []
}
\`\`\`

### ReviewReport
\`\`\`json
{
  "score": 0,
  "verdict": "pass|warn|fail",
  "findings": [{ "ruleId": "", "severity": "", "where": "", "fix": "" }],
  "manual": [{ "id": "", "status": "done|todo", "note": "" }]
}
\`\`\`

## 工具

- \`design_entry\`：AI 入口与能力地图；\`goal\` 按目标路由，\`section\` 查看 tools/modules/routes/workflows 等。第一次进入或不知道用哪个工具先调它。
- \`design_plan\`：brief → 方向/选型/PageSpec/令牌覆盖/下一步；可强制 platform、framework、systemId、recipe、brand。
- \`design_catalog\`：目录与选型；\`view:'compact'|'detail'\`，\`id\` 精确查询。
- \`design_recipe\`：8 个页面配方的分区、组件、状态、令牌、无障碍与验收。
- \`design_mobile\`：iOS/Android/HarmonyOS 规范与令牌、8 模板、8 流程样板（scaffold）、25 部件/手势模块（components/component/kit）、7 个登录交互原型（login-templates/login-template/login-scaffold）、5 个跨 App 授权登录逻辑模板（auth-flows/auth-flow：identity-chain + wecom/wechat/douyin/alipay，11 变体/19 状态/16 安全规则）、16 个授权标准部件（P0 8 + P1 8，7 类；auth-components/auth-component/auth-kit，可按 phase 过滤）、4 家 P2 扩展 Provider 标准件（auth-providers/auth-provider：passkey/apple/google/enterprise-sso，8 变体/22 官方来源/21 专项场景）与 AuthErrorTaxonomy/AuthProviderAdapter 契约（auth-contracts，17 个错误码/17 个一致性场景）、对比与多端导出。
- \`design_ai_native\`：AI-native 接口设计与 AI 访问调度；\`list\` / \`principles\`（11 原则）/ \`patterns\`+\`pattern\`（8 界面模式）/ \`scheduling\`（4 层、10 模式 + Design Hub 参考访问策略、请求信封、长任务状态）/ \`templates\`+\`template\`（8 原创模板×desktop/mobile、2 套已拉取上游快照、调研记录）/ \`scaffold\`（自包含 HTML 原型）/ \`audit\`（19 条规则启发式审计）/ \`verify\`（audit + 通用 design_validate 组合校验，内建 16 原型均 100 分，可加 save:true）/ \`save-prototype\`（Host 内保存到项目原型库并自动审计）/ \`checklist\`（16 项）。
- \`design_user_feedback\`：用户反馈与闭环；\`list\` / \`principles\`（12 原则）/ \`patterns\`+\`pattern\`（12 模式：P0 7+P1 4+P2 1 全部已交付）/ \`specs\`（12 主题 + states/roles/decisions）/ \`contracts\`（实体/去重/错误码/15 条不变量/隔离/监控/指标/API 轮廓）/ \`templates\`+\`template\`（P0+P1+P2 12 模板×desktop/mobile = 24 原创原型（全部开放））/ \`scaffold\` / \`audit\`（30 条反馈启发式）/ \`verify\`（audit + 通用 design_validate，内建 24 原型均 pass/100，可加 save:true）/ \`save-prototype\`（Host 内保存）/ \`checklist\`（22 项）。
- \`design_dsh\`：DSH 插件设计与交互引擎；\`list\` / \`profile\` / \`tokens\`（116 个 --dsw-* 令牌，light/dark）/ \`rules\`（27 条）/ \`patterns\`（7 个插件 UI 模式）/ \`audit\`（DSH 契约启发式）/ \`export\`（css/json/dtcg）。
- \`design_tokens\`：导入 DTCG / Tokens Studio / Figma Variables / 扁平令牌，对比 12 槽位覆盖、暗色缺口与源令牌映射。
- \`design_export\`：把上述任一格式编译成 CSS / SCSS / JS / JSON / Swift / Android XML。
- \`design_context\`：读写项目设计记忆（系统、品牌、例外、评审），跨会话继承。
- \`design_artifact\`：登记图片/HTML/视频/令牌等文稿，记录状态、标签、生成谱系与 print 印前元数据。
- \`design_asset\`：全局资产库；内容寻址 blob + SQLite/FTS5 索引 + 项目引用；P0 支持 import/query/get/link/verify/export。
- \`design_prototype\`：HTML 原型修订链；整页 apply、oldString/newString 定点改、get 读修订、selection 读当前会话点选。Design Hub 的 **原型** 标签页实时预览。
- \`design_evidence\`：插件内隔离浏览器截取 Prototype；外部 DNS 阻断，证据写入 .design-hub/evidence/。
- \`design_gate\`：流程闸门；brief → 3 个方向 → select → qa。方向自动生成方向图；QA 需所有检查 pass 且有 evidence，否则返回 blockers。
- \`design_graphic\`：平面格式、尺寸/出血/DPI/色彩计划与印前预检。
- \`design_3d\`：3D 模型 inspect 与面数/材质/贴图/LOD/单位预检。
- \`design_video\`：视频格式、MP4/MOV inspect 与分辨率/帧率/音轨/字幕预检。
- \`design_run\`：登记 ComfyUI 等外部 Run，关联输出 Artifact。
- \`design_board\`：把 Artifact 放到画布，保存节点/边/视口；\`autoLayout\` 支持 \`groupBy: 'run'|'tag'|'kind'\` 生成分组 Frame，也支持 \`layout: 'architecture'|'force'|'tree'\` 图示布局；\`buildCatalog\` 可生成系统→引擎关系图，\`addDomainNodes\` 可加入 system/engine/run/token/component/note 节点。
- \`design_bridge\`：令牌契约；\`includeFiles\`/\`includeMapping\` 控制返回体积。
- \`design_validate\`：确定性检查；返回 ruleId、severity、where、expected、actual、fix。
- \`design_registry\`：查看插件能力登记、工具/技能清单与能力地图画布。

## 反模式

- 为 DSH 插件设计 UI 时直接套用通用 Web 设计系统或硬编码颜色：应加载 \`design-dsh-plugin\` 并使用 \`design_dsh\`；记住 \`--dsw-alias-brand-primary\` 是墨色、焦点/强调蓝是 \`--dsw-alias-state-business-primary\`。
- 先写页面再补令牌；同一页面出现两套间距/颜色。
- 用纯灰字“显得高级”，导致对比度不足。
- 只做默认态，不定义 hover/focus/disabled/loading/empty/error。
- 把模板品牌色当成品；把基线令牌原样交付。
- 用 div 当按钮、图标按钮无名称、图片无 alt。
- 只看 1280 宽度，不检查 320/768。
- 把 \`design_validate\` 的 warning 当通过；error 当建议。`

export const REVIEW_SKILL_NAME = 'design-review'
export const REVIEW_SKILL_DESCRIPTION =
  '设计评审：检查现有页面、组件、截图或 UI 代码的视觉质量、状态覆盖、响应式与可访问性，输出带 ruleId/where/fix 的 ReviewReport；默认不改代码。'
export const REVIEW_SKILL_WHEN_TO_USE =
  '当用户要求“看看这个页面/组件/截图哪里不对”“评审设计”“上线前检查 UI”或需要一份可执行的 UI 质量报告时使用；从零设计用 design-master。'

export const REVIEW_SKILL_CONTENT = `# Design Review

只评审，默认不改代码。目标是把“感觉不对”变成可定位、可修复、可复验的 ReviewReport。

## 流程

1. 先 \`design_context({ action: 'get' })\`，继承系统、品牌、例外与已有评审。
2. 明确范围：页面/组件、视口（320/768/1280）、目标用户、是否含暗色。截图缺少状态时先说明限制，不臆造。
3. 有 CSS/HTML/JSX 时调用 \`design_validate({ tokens, css, markup })\`，拿到确定性 findings。
4. 截图无法解析 CSS 时，按 manual 清单人工核对：对比度、焦点、触控 44px、状态齐全、不只靠颜色、320/768/1280、文案、许可。
5. 每条 finding 给：ruleId（或 manual id）、severity、where、expected、actual、fix。按 error → warning → manual 排序。
6. 输出 ReviewReport，并给 3–5 条优先修复顺序；不要只给总分。
7. 用户同意后，用 \`design_context append({ kind: 'review', score, verdict, summary })\` 记录。

## 必查

- 正文 4.5:1、大字/UI 3:1；焦点可见；键盘可达；图标按钮有名称；表单有 label/错误关联；图片有 alt。
- 状态：default / hover / active / focus-visible / disabled / loading / empty / error。
- 响应式：320 不横向滚动；768 重排；1280 行宽 45–75ch。
- 动效：prefers-reduced-motion；不因动效丢失信息。
- 文案：错误可行动、按钮动词明确、空态有下一步。

## 边界

- 不把 warning 当通过；error 必须修。
- 不为了“高级感”牺牲对比度或可读性。
- 不在未读代码/未看截图时下结论。
- 不改代码，除非用户明确要求；改完必须重新跑验收。`

export const TOKENS_SKILL_NAME = 'design-tokens'
export const TOKENS_SKILL_DESCRIPTION =
  '设计令牌与主题：导入 DTCG / Tokens Studio / Figma Variables / 扁平令牌，对比 12 语义槽位，生成 CSS/SCSS/JS/JSON/Swift/Android 契约并完成品牌化与暗色迁移。'
export const TOKENS_SKILL_WHEN_TO_USE =
  '当任务涉及设计令牌、主题、品牌色、暗色模式、换肤、Design Token 迁移、多端变量导出或现有样式体系统一时使用；页面结构设计用 design-master。'

export const TOKENS_SKILL_CONTENT = `# Design Tokens

令牌与主题的专项技能：先看现状，再迁移，最后用同一套语义槽位落地。

## 流程

1. \`design_context({ action: 'get' })\` 继承目标系统、品牌值、前缀与暗色设置。
2. 导入现状：\`design_tokens({ systemId, tokens, format: 'auto' })\`。
   支持 DTCG、扁平键值、Tokens Studio（global/dark sets、{alias}）、Figma Variables（valuesByMode、RGBA、Light/Dark modes）。
3. 读结果：12 槽位覆盖、暗色缺口、非语义令牌、目标系统源令牌映射、validation 摘要。决定保留/重命名/删除。
4. 补齐缺失槽位与暗色；品牌值必须替换基线，保留“来源令牌”注释。
5. 生成契约：\`design_bridge({ systemId, format, prefix, naming, dark })\`；
   需要落文件时：\`design_export({ tokens, prefix, targets })\`。
6. \`design_validate({ tokens, css })\`；error 清零，暗色单独检查。
7. 写回 \`design_context set({ systemId, brand, tokens })\`，并把迁移决策/例外 append。

## 约束

- 只围绕 12 个语义槽位：bg/surface/fg/fg.muted/border/brand、radius.md、space.md、font.sans、text.md、shadow.overlay、motion.fast。
- 业务代码不直接引用原始色阶；不引入第二套间距/颜色体系。
- 间距 4px 网格；正文 14–18px；触控 ≥44px。
- Tokens Studio / Figma 的 alias 与复杂 theme 组合未必完整解析；歧义时显式列出假设。
- 不把模板品牌色当成品；不覆盖用户未读的令牌文件。`

export const A11Y_SKILL_NAME = 'design-a11y'
export const A11Y_SKILL_DESCRIPTION =
  '无障碍审计与修复：WCAG 对比度、键盘顺序、可见焦点、读屏名称、表单错误关联、动效降级、触控目标与 200% 缩放。'
export const A11Y_SKILL_WHEN_TO_USE =
  '当用户要求无障碍/可访问性/a11y 审计、键盘与读屏检查、对比度修复、表单可访问性或上线前 WCAG 检查时使用；一般视觉评审用 design-review。'

export const A11Y_SKILL_CONTENT = `# Design A11y

无障碍专项：按 WCAG 2.2 AA 的可行项审计，并给出能落地的修复。

## 流程

1. \`design_context get\`，确认目标平台、既有组件库与已接受的例外。
2. \`design_validate({ tokens, css, markup })\` 先拿确定性项：对比度、焦点、alt、按钮名称、点击目标、reduced-motion。
3. 补人工检查：Tab 顺序、焦点陷阱、读屏名称/角色/状态、错误与字段关联、200% 缩放、仅颜色传达、动态内容播报。
4. 按严重度输出：blocker（无法完成关键任务）→ major → minor；每条给 where、影响、修复、复验方法。
5. 修复后重跑；无法修复的项用 \`design_context append({ kind: 'exception', rule, reason })\` 记录。

## 检查清单

- 对比度：正文 4.5:1，大字/UI 3:1；状态色也需可辨。
- 键盘：所有交互可 Tab 到达；焦点可见；弹窗有焦点管理；Esc 可关。
- 名称：按钮/链接有可访问名称；图标按钮 aria-label；图片 alt；表单 label。
- 表单：错误与字段 aria-describedby 关联；必填说明；自动填充属性正确。
- 动效：prefers-reduced-motion；无闪烁；不因动画阻塞操作。
- 触控：≥44×44px；相邻目标有间距。
- 缩放：200% 不丢内容、不横向滚动。
- 语义：不用 div 当按钮；标题层级连续；表格有表头。

## 边界

- ARIA 不能替代语义 HTML；不要给所有东西加 role。
- 不隐藏焦点轮廓；不用颜色作为唯一状态。
- 截图不能验证读屏与键盘，必须说明限制。`

export const WORKBENCH_SKILL_NAME = 'design-workbench'
export const WORKBENCH_SKILL_DESCRIPTION =
  '设计文稿、生成过程与方案画布：用 design_artifact / design_run 归集图片、HTML、视频、令牌与 ComfyUI Run，用 design_asset 管理全局资产库，用 design_prototype 保存 HTML 修订并在原型 Tab 实时预览/点选，用 design_board 把文稿放上无限画布。'
export const WORKBENCH_SKILL_WHEN_TO_USE =
  '当需要归集设计产物、记录 ComfyUI/外部引擎的运行过程、追踪某版图的 prompt/seed/model、或把输出与评审结论关联时使用；只做一次性看图不需要。'

export const WORKBENCH_SKILL_CONTENT = `# Design Workbench

把设计产物与生成过程登记成可追溯索引。**图片/PDF/视频预览**继续用官方右侧栏和 \`present\` 交付卡；**HTML 原型**用 \`design_prototype\` 保存修订，在 Design Hub 的 **原型** 标签页实时预览与点选。

## 何时使用

- 生成了一组图/HTML/视频/令牌，需要归集、版本、后续对比；
- 接入 ComfyUI 或其他引擎，需要记录 prompt / seed / model / workflow；
- 用户问“这张图哪来的”“哪一版批准了”“这批输出属于哪次 Run”。

## 流程

1. \`design_context({ action: 'get' })\` 继承项目系统与品牌。
2. 开始一次生成/外部任务：
   - 接 ComfyUI：\`design_run({ action: 'submit', workflowPath, overrides, params, input })\`；
   - 只记录外部任务：\`design_run({ action: 'create', engine, label, input })\`。
3. 每个产物：\`design_artifact({ action: 'add', paths, kind, runId, lineage, design, tags, status })\`。
4. 需要给人看时调用 \`present\`（若可用），或在面板「工作台」打开；图片缩略图会自动缓存，点击「打开」优先走官方右侧栏预览。
5. 需要方案墙/分组/谱系时：\`design_board({ action: 'create', artifactIds })\`，再用 \`autoLayout\` / \`addNodes\`；画布节点只引用 Artifact id。
6. 需要架构图/力导向图/系统图谱时：\`design_board({ action: 'buildCatalog' })\` 或 \`addDomainNodes\` 加 system/engine/run/token/component/note；\`autoLayout\` 用 \`layout: 'architecture'|'force'|'tree'\`。
7. 需要语义关系时：\`connect\` / \`updateEdge\` 使用 \`depends-on\` / \`contains\` / \`derived-from\` / \`validates\` / \`uses\`；删除用 \`removeEdge\`。
6. 需要指出具体区域时：\`design_artifact({ action: 'annotate', id, annotation: { x, y, w?, h?, text } })\`，坐标用 0–1 归一化。
7. ComfyUI：\`status\` 轮询，成功后 \`collect\` 下载输出并自动登记 Artifact；失败保留 logs/error。
8. 评审：加载 \`design-review\`；批准/拒绝用 \`design_artifact update\` 改状态；删除批注用 \`removeAnnotation\`。
9. 批准稿可写回 \`design_context\` 的 decision/review。

## 索引规则

- 只登记文件路径，不复制二进制；ComfyUI collect 例外：把输出下载到 \`.design-hub/workbench/outputs/<runId>/\` 再登记。
- 一个 Artifact 一个主文件；多文件放 \`files\`。
- 状态：\`draft → candidate → approved / rejected\`；归档用 \`archived\`。
- lineage 只放生成事实：prompt、negativePrompt、seed、model、workflow、workflowHash、engine、params。
- 不把密钥、Token、账号密码写进 notes/lineage。
- 不伪造 Run 结果；失败保留 logs/error。
- 需要画布时用 \`design_board\`；并排对比/批注/Frame 编辑/多选/PNG·HTML 导出在面板「工作台」；预览仍用官方右侧栏。
- 画布只存 Artifact 引用与布局，不复制文件。

## 工具

- \`design_artifact\`：add / list / get / update / archive / annotate / removeAnnotation。
- \`design_run\`：create / submit / status / collect / cancel / list / get / update / attach。
- \`design_board\`：create / list / get / save / autoLayout / addNodes / addDomainNodes / buildCatalog / removeNode / connect / updateEdge / removeEdge。
- \`design_context\`：项目决策/品牌/例外/评审。
- \`design-review\`：评审技能，不替代索引。`

export const GRAPHIC_SKILL_NAME = 'design-graphic'
export const GRAPHIC_SKILL_DESCRIPTION =
  '平面与印前：海报、传单、社媒、画册、包装的成品尺寸、出血、安全区、DPI、CMYK/ICC 与预检；不渲染 PDF、不做 ICC 转换。'
export const GRAPHIC_SKILL_WHEN_TO_USE =
  '当任务涉及海报/传单/画册/包装/社媒图、印刷交付、出血/DPI/CMYK/PDF-X 检查时使用；纯 Web UI 不需要。'
export const GRAPHIC_SKILL_CONTENT = `# Design Graphic

把平面稿从“看起来能印”推进到“尺寸、出血、色彩、分辨率可交付”。它不替代 Illustrator/InDesign，也不做 PDF 渲染或 ICC 转换。

## 流程

1. \`design_graphic({ action: 'formats' })\` 选格式；或给自定义尺寸。
2. \`design_graphic({ action: 'plan', formatId, pages, images })\` 得到尺寸/出血/安全区/DPI/色彩/风险。
3. 将返回的 plan 写进 Artifact：
   \`design_artifact({ action: 'add', paths, print: plan.plan })\`
4. 交付前：
   \`design_graphic({ action: 'preflight', artifactId })\`
   或直接传 \`print\` + \`images\`。
5. error 必须修复；warning 逐项确认；manual 由人确认。

## 预检规则

- 印刷稿 DPI ≥ 300；屏幕稿按用途。
- 出血 ≥ 3mm；安全区 > 0。
- 印刷稿 CMYK；屏幕稿 RGB。
- 图片有效 DPI = 像素宽 / (置入宽度 mm / 25.4)。
- 字体需嵌入或转曲；PDF/X 按印厂要求。
- 画册页数过多时拆分评审。

## 边界

- 不做真实色彩转换、拼版、陷印、专色分色、PDF 预检。
- 不替代印厂合同样与打样。
- 不确定的纸张/工艺/ICC 必须问印厂，不要编造。`

export const MODEL3D_SKILL_NAME = 'design-3d'
export const MODEL3D_SKILL_DESCRIPTION =
  '3D 资产审阅与查看：GLB/GLTF/OBJ/STL 的网格、材质、贴图、动画、LOD、单位、交接预检、四角度转台、浏览器几何查看器与 Blender PBR 渲染；不做建模。'
export const MODEL3D_SKILL_WHEN_TO_USE =
  '当任务涉及 3D 资产检查、GLB/GLTF/OBJ/STL 交接、面数/材质/贴图/LOD 预算、Blender/外部 DCC 产物审阅时使用；纯平面或 Web UI 不需要。'
export const MODEL3D_SKILL_CONTENT = `# Design 3D

把 3D 资产从“能打开”推进到“面数、单位、材质、贴图与交接风险可检查”。它不替代 Blender、Maya、Unity 或 Unreal，也不做实时 3D 查看。

## 流程

1. \`design_3d({ action: 'inspect', path })\` 读取模型统计、贴图尺寸/色彩角色、动画片段、LOD 与包围盒。
2. 把返回的 model 写进 Artifact：
   \`design_artifact({ action: 'add', paths: ['hero.glb'], kind: 'model', model3d: model })\`
3. \`design_3d({ action: 'preflight', artifactId })\` 做交接预检。
4. 需要可视快照时：
   \`design_3d({ action: 'snapshot', artifactId })\`
   生成四角度 SVG 转台；工作台「3D 查看」提供可拖拽旋转/缩放的 Canvas 几何查看器。
5. 需要 PBR 渲染时：
   \`design_3d({ action: 'blender' })\` 先检查 Blender；
   \`design_3d({ action: 'render', artifactId, engine: 'cycles', samples: 32 })\`
   成功后自动登记 Run 与 PNG Artifact；没有 Blender 就停在几何转台/查看器，不要伪造渲染。
6. error 修复；warning 逐项确认；manual 检查法线/UV/单位/轴向/LOD/授权。

## 检查项

- 格式与文件存在
- 三角面预算（2M warning / 5M error）
- 材质与贴图数量
- 贴图尺寸（512–8192px）与色彩角色（srgb/linear）
- 材质通道：normal 贴图是否带 TANGENT、alphaMode BLEND 提示
- 动画 / 骨骼与片段名称/时长
- LOD
- 单位、轴向与包围盒
- 格式支持度（FBX/USDZ/BLEND 仅登记元数据）

## 边界

- 不解析蒙皮/动画曲线，不做几何修复、减面、UV 或烘焙。
- 不渲染 PBR、贴图、灯光或阴影；转台/查看器只投影几何。
- 不保证 glTF 扩展在目标引擎全部可用。
- Blender 未安装时不能自动生成 PBR 转台；用外部渲染 Run 产出图后登记。渲染是可选能力，几何查看器不依赖 Blender。`

export const VIDEO_SKILL_NAME = 'design-video'
export const VIDEO_SKILL_DESCRIPTION =
  '视频/动效审阅：MP4/MOV 元数据、ffprobe 字幕/音轨检测、交付预设、ffmpeg 关键帧/首尾帧、黑帧检测与版本对比；不转码、不剪辑、不烧字幕。'
export const VIDEO_SKILL_WHEN_TO_USE =
  '当任务涉及宣传片、短视频、社媒视频、录屏、字幕/音轨、帧率/画幅/码率交付时使用；纯静态 UI 或 3D 模型不需要。'
export const VIDEO_SKILL_CONTENT = `# Design Video

把视频从“能播放”推进到“分辨率、画幅、帧率、音轨、字幕、码率可交付”。它不是剪映/PR，也不做转码或合成。

## 流程

1. \`design_video({ action: 'formats' })\` 选交付预设；或给自定义宽高/fps。
2. \`design_video({ action: 'plan', formatId, captions, audio })\` 得到尺寸/帧率/时长/风险。
3. \`design_video({ action: 'inspect', path })\` 读取 MP4/MOV 元数据。
4. \`design_video({ action: 'frames', path, count })\` 抽取等距关键帧（含首尾帧）并检测黑帧。
5. \`design_video({ action: 'compare', path, comparePath })\` 对比两版分辨率/帧率/时长/音轨/码率。
6. \`design_video({ action: 'subtitles', path, trackIndex })\` 导出内嵌字幕轨为 SRT，并返回字幕正文。
7. \`design_video({ action: 'subtitle-qa', path, trackIndex, parentId? })\` 检查行宽/CPS/时长/重叠，默认登记 QA 报告 Artifact 并自动刷新谱系画布；传 \`parentId\` 可从指定报告开分支。
8. \`design_video({ action: 'batch-preflight', path, formatIds, parentId? })\` 同一视频按 16:9 / 9:16 / 1:1 批量预检；默认登记报告 Artifact、自动刷新谱系画布，传 \`register: false\` 可只计算。
9. \`design_video({ action: 'compare-frames', path, comparePath, count })\` 按同一时间点抽帧并排、计算 SSIM/差异分数、比较首尾帧与黑帧区间，并登记对比报告 Artifact。
10. \`design_video({ action: 'report-history', path })\` 查看同一视频的 QA / 批量预检报告谱系与 parentId 链。
11. \`design_video({ action: 'report-compare', before, after })\` 对比两份同类报告的结论、指标与 findings。
12. \`design_video({ action: 'lineage-board', path, artifactId? })\` 打开/刷新 Design Hub 谱系画布；报告登记和 Artifact 状态变更会自动复用已有画布、增量补节点，并给新节点标 NEW、状态/指标变化标 CHANGED。
13. \`design_video({ action: 'merge-preview', path })\` 预览同一视频的历史画布合并：主画布、待合并节点/边、待归档列表；确认后再调 \`merge-lineage\`。
14. \`design_board({ action: 'listArchives' | 'restoreArchive' | 'purgeArchives', ... })\` 查看、恢复或按时间/节点数清理归档画布。
13. 把元数据写入 Artifact：
   \`design_artifact({ action: 'add', paths: ['promo.mp4'], kind: 'video', video: inspected.video })\`
14. \`design_video({ action: 'preflight', artifactId, formatId })\` 做交付预检。
15. error 修复；warning 逐项确认；manual 检查首尾帧、字幕安全区、响度与版权。

## 预检规则

- 分辨率低于目标 warning
- 帧率与目标不一致 warning
- 时长超过预设 warning
- 画幅比例不一致 error
- 需要音频但无音轨 warning
- 需要字幕但未标记 warning
- 码率过低 info
- 文件不可读/时长为 0 error

## 边界

- 不解析 WebM/AV1 的深层元数据；只登记文件信息。
- ffmpeg 帧提取是审阅用 PNG，不是转码/剪辑/封面设计。
- 内嵌字幕抽取为 SRT；不翻译、不改写、不烧录。
- 批量预检只按画幅/分辨率/帧率判定，不做自动裁切或重排。
- 帧差异使用 SSIM，只代表画面相似度，不理解语义正确性。
- 不烧字幕、不混音、不做平台上传；黑帧检测只标记区间。
- 平台时长/码率规则会变化；不要把它当成平台审核承诺。`

export const DESIGN_PROMPT_SECTION = {
  name: 'design-hub-capability',
  order: 40,
  text:
    '进入设计中心或不确定有哪些工具/模块可用时，先调 `design_entry({})` 或 `design_entry({ goal: "<目标>" })`：一次返回能力地图、24 个工具索引、14 个技能、8 个移动模板 + 8 个流程样板 + 25 个部件/手势模块（5 类）+ 7 个登录交互原型模板 + 5 个跨 App 授权登录逻辑模板 + 16 个授权标准部件（P0 8 + P1 8，7 类）+ 4 家 P2 扩展 Provider（8 变体）+ 8 个页面配方 + AI-native 接口设计与访问调度（11 原则 / 8 界面模式 / 16 原创原型 / 10 调度模式 / 上游快照）、场景路由与护栏。' +
    '设计/UI 任务（页面、组件、设计系统、品牌/主题、令牌、视觉或无障碍评审）先加载 design-master 技能；' +
    '只评审用 design-review，令牌/换肤用 design-tokens，无障碍专项用 design-a11y，' +
    '移动端三端规范、登录页交互原型与跨 App 授权登录（企业微信/微信/抖音/支付宝身份链）用 design-mobile（login-templates/login-template/login-scaffold、auth-flows/auth-flow、auth-components/auth-component/auth-kit（P0 授权基础 + P1 账号安全与恢复）、auth-providers/auth-provider（P2 扩展 Provider：passkey / apple / google / enterprise-sso）、auth-contracts 错误分类与 Provider Adapter 契约），文稿/生成过程用 design-workbench，平面/印前用 design-graphic，3D 资产审阅用 design-3d，视频/动效用 design-video。' +
    '设计 AI-native 界面（AI 助手、Copilot、对话/生成式 UI、审批门、长任务、转人工、AI 隐私偏好）或设计 AI 访问调度（能力发现、准入预算、优先级公平、异步长任务、幂等重试、租约、上下文预算、熔断审计）时加载 design-ai-native 技能，并用 `design_ai_native` 获取 11 条原则、8 个界面模式、16 个原创自包含 HTML 原型、10 个调度模式与 Design Hub 参考访问策略、19 条可执行审计规则（audit）、verify 组合校验（audit+通用 design_validate，内建模板均 100 分）、Host 内 save-prototype 原型直存、检查表及上游快照。' +
    '设计用户反馈与闭环（反馈入口、故障/需求提报、页面确认/点选、截图标注、我的反馈/通知深链、反馈处理台、上下文隐私、AI 草稿与语音反馈边界、结果评价、自动监察、修复回访、公共反馈板）时加载 design-user-feedback 技能，并用 `design_user_feedback` 获取 12 条原则、12 个模式（P0 7+P1 4+P2 1 全部已交付）、四态+类型文案、契约与不变量、P0+P1+P2 12 模板 × desktop/mobile = 24 个原创 HTML 原型、30 条反馈审计规则、verify（audit+通用 design_validate，内建 24 个模板均 100 分）、Host save-prototype 与 22 项清单。只吸收契约与不变量、模板独立原创；P0+P1+P2 全部已交付（含 P1 AI 草稿与语音反馈采集入口、结果评价、洞察自动监察、修复回访；P2 公共反馈板/投票/合并/路线图/更新日志）；AI 草稿与语音反馈仅作反馈采集入口，通用语音交互设计后续独立立项。' +
    '需要把交付物（图片/HTML 原型/文档/视频/3D/令牌/源码）登记为标准可复用资产时加载 design-asset-registration 技能，并用 `design_asset({ action: "register", projectPath, registration })`（契约 design-hub.asset-registration/v1：校验/sha256/幂等/权利默认 needs-review、clear 需显式许可/一次完成 workbench Artifact→全局资产库→项目链接→可选集合/标准回执）；MCP 服务 `design-hub-mcp`、CLI `design-hub register-asset`，集成包与 schema 在 integration/asset-registration/。' +
    '设计 DeepSeek Harness（DSH）插件 UI 或交互（插件主面板、设置页、Modal、筛选 tabs、详情页、主题令牌）时加载 design-dsh-plugin 技能，并用 `design_dsh` 获取基于本机 DSH 0.3.0-rc.2 的专用设计引擎令牌、交互规则、模式与审计。' +
    '需要从任意会话或终端统一接入时，先加载 design-hub-cli，入口是 `design-hub entry`（或 `~/.dsh/design-hub/design-hub.cmd entry`）。' +
    '其他 AI 客户端（MCP）可用 `design-hub mcp --print-config` 生成客户端配置：`design-hub-mcp` 是零依赖 stdio MCP 适配器（`--tools core` 可只暴露 9 个高频工具），调用同样经本机运行中的设计中心 Host 执行；详见 `docs/mcp.md`。' +
    '需要选型、令牌、导出或验收时调用 design_* 工具；不要凭记忆编造设计系统、令牌、色值、印刷参数、3D 预算或视频交付规则。',
}

export const CLI_SKILL_NAME = 'design-hub-cli'
export const CLI_SKILL_DESCRIPTION =
  'Design Hub CLI 与 MCP：在任意会话/终端/外部 AI 中调用设计中心（Design Hub）的目录、选型、令牌、验收、文稿、原型、画布、资产与多域审阅；用 design-hub tools / design-hub entry 发现能力，用 key=value 或 JSON 传参，也可通过 design-hub-mcp（stdio MCP 适配器）接入 MCP 客户端。'
export const CLI_SKILL_WHEN_TO_USE =
  '当其他会话、脚本、CI 或外部 AI 客户端需要在不加载原生 design_* 工具的情况下调用设计中心（Design Hub），或需要把设计能力接进 MCP 客户端时使用；直接做当前会话的 UI 设计仍优先用 design-master 等工具。'

export const CLI_SKILL_CONTENT = `# Design Hub CLI

把设计中心的 **24 个工具** 暴露为本地 CLI；CLI 与 Agent 工具共用同一套 Host 实现。AI 首次进入直接调 \`design_entry\`（Agent 工具）或下面的 \`design-hub entry\`（CLI），一次获取能力地图、工具索引与模块目录。

## 统一入口

先运行：

\`\`\`bash
design-hub entry
design-hub entry 移动端手势组件        # 按自然语言目标返回执行路线
design-hub entry --json                # 机器可读能力地图（含 tools / modules / routes）
\`\`\`

它输出当前端点、24 个工具、14 个技能与领取方式，并调用 Host 的 \`design_entry\` 返回能力地图、25 个部件/手势模块、8 个移动模板与 8 个流程样板、7 个登录交互原型模板、5 个跨 App 授权登录逻辑模板（企业微信/微信/抖音/支付宝）、8 个页面配方、DSH 插件设计引擎、场景路由与护栏；完整说明见包内 \`ENTRY.md\`。

## MCP 适配器（stdio，给其他 AI 客户端）

设计中心同时提供零依赖 MCP server：\`design-hub-mcp\`（或 \`design-hub mcp\`）。它把 24 个工具通过标准 MCP stdio JSON-RPC 暴露给 Claude Desktop / Claude Code / Codex / Cursor / DSH MCP client 等；每次调用都桥接到本机运行中的 Design Hub Host，返回值与原生工具相同的渲染文本。

\`\`\`powershell
design-hub mcp --print-config                 # 输出带绝对路径的 mcpServers JSON
design-hub mcp --print-config --tools core    # 只暴露 9 个高频工具，省上下文
node "<包目录>/bin/design-hub-mcp.mjs" --help  # 选项与配置说明
\`\`\`

- 传输：stdio，换行分隔 JSON-RPC 2.0；协议版本 2025-11-25 / 2025-06-18 / 2025-03-26 / 2024-11-05（更新的请求协商回 2025-11-25）；\`initialize\` 的 \`instructions\` 同样引导先调 \`design_entry\`。
- 工具裁剪：\`--tools all|core|entry|name,name\` 或 \`DESIGN_HUB_MCP_TOOLS\`；\`core\` 包含 \`design_entry\`、\`design_catalog\`、\`design_plan\`、\`design_mobile\`、\`design_tokens\`、\`design_validate\`、\`design_prototype\`、\`design_evidence\`、\`design_gate\`。
- 前置条件：Node.js >= 20，且本机已启动启用了设计中心插件的 DeepSeek Harness（Host）。适配器只连接本机回环端点、不监听端口、不保存凭据；Host 未运行时 \`tools/list\` 仍可读静态清单，调用会返回明确错误。
- 项目级工具（prototype/evidence/gate/artifact/asset/context/board）建议显式传 \`projectPath\`。结果是一个 text content block，不返回结构化图片块/资源；工具返回 \`ok:false\` 时 MCP \`isError:true\`。
- DSH 原生的 \`@deepseek-ai/dsh-mcp-client\` 可用 \`transport: stdio\`、\`command: node\`、\`args: ['<包目录>/bin/design-hub-mcp.mjs']\`，24 个工具 schema 约 49KB，建议配置 \`toolLoading: on-demand\`；同 profile 已有原生设计工具时无需重复挂 MCP。详细配置见 \`docs/mcp.md\`。

## 发现与调用

\`\`\`bash
design-hub tools
design-hub call design_entry section=modules
design-hub call design_entry goal="移动端手势组件"
design-hub mobile action=components category=gesture
design-hub mobile action=login-templates
design-hub mobile action=login-scaffold templateId=auth-entry platformId=ios
design-hub mobile action=auth-flow flowId=identity-chain
design-hub mobile action=auth-flow flowId=wechat variantId=web-qr-login
design-hub mobile action=auth-components
design-hub mobile action=auth-components phase=P1
design-hub mobile action=auth-component componentId=account-recovery-panel platformId=ios
design-hub mobile action=auth-kit platformId=ios
design-hub mobile action=auth-contracts
design-hub mobile action=auth-providers
design-hub mobile action=auth-provider providerId=passkey variantId=platform-authenticator
design-hub ai-native action=list
design-hub ai-native action=principles category=trust
design-hub ai-native action=scheduling
design-hub ai-native action=scaffold templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=audit templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=verify templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=save-prototype templateId=ai-approval-checkpoint viewport=mobile
design-hub catalog '{"query":"dashboard"}'
design-hub validate --file audit.json
design-hub asset action=stats
\`\`\`

如果 PATH 里没有 \`design-hub\`，用稳定启动器：

\`\`\`bash
~/.dsh/design-hub/design-hub.cmd tools
\`\`\`

Windows 也可直接调用包内 \`bin\\design-hub.cmd\`。

别名：catalog / bridge / validate / plan / recipe / tokens / mobile / dsh / context / export / artifact / asset / prototype / evidence / gate / graphic / 3d / video / run / board / registry。

## 端点

CLI 依次读取：

1. \`--url\`；
2. \`DESIGN_HUB_URL\`；
3. \`~/.dsh/design-hub/cli-endpoint.json\`；
4. \`./.design-hub/cli-endpoint.json\`。

Host 在注册路由时自动写 3；其他会话通常无需配置。

## 常见工作流

\`\`\`bash
# 选型 + 计划
design-hub plan brief="后台数据看板" framework=vue density=compact

# 令牌验收
design-hub validate --file tokens-and-css.json

# 文稿 / 原型 / 画布
design-hub artifact action=list
design-hub prototype action=list
design-hub board action=get id=board-xxxx

# 生成运行：预检 / 队列 / 历史 / 锁 / 快照
design-hub run action=preflight baseUrl=http://127.0.0.1:8188
design-hub run action=queue baseUrl=http://127.0.0.1:8188
design-hub run action=history
design-hub run action=lock id=run-xxxx

# 资产库
design-hub asset action=query text=hero
design-hub asset action=provenance id=ast_xxxx
design-hub asset action=compare id=ast_a compareId=ast_b
\`\`\`

## 约束

- 只通过本地 Host 通信，不把凭据写进命令行；
- 预览、截图、3D/视频渲染仍由 Design Hub 的 Web 面板/工具完成；
- 写操作（artifact/prototype/asset/gate/board）与 Agent 工具权限一致；
- 输出是 JSON，失败时退出码为 1，可直接接 CI。

`

function readPortableSkill(name) {
  try {
    return readFileSync(new URL('../skills/' + name + '.md', import.meta.url), 'utf8')
  } catch (error) {
    return '# ' + name + '\n\nSkill document is unavailable in this package.\n'
  }
}

export const MOBILE_SKILL_NAME = 'design-mobile'
export const MOBILE_SKILL_DESCRIPTION =
  '移动端设计规范与令牌：iOS（Apple HIG）、Android（Material 3 / Jetpack Compose）、HarmonyOS（ArkUI / HarmonyOS Design）的交互规则、设计引擎、分层令牌与原创移动模板；含 7 个登录交互原型模板、跨 App 授权登录逻辑模板（统一身份链 + 企业微信/微信/抖音/支付宝）、16 个授权标准部件（P0 8 个授权基础部件 + P1 8 个账号安全与恢复部件，7 类）、4 家 P2 扩展 Provider 标准件（passkey / apple / google / enterprise-sso，8 变体）与 AuthErrorTaxonomy/AuthProviderAdapter 契约，支持多端导出和证据边界标注。'
export const MOBILE_SKILL_WHEN_TO_USE =
  '当任务涉及 iOS、Android、HarmonyOS 手机应用交互设计、移动设计规范、三端令牌对比/导出、移动端页面模板，或登录/注册/第三方授权登录/扫码登录/手机号绑定/身份链与企业微信、微信、抖音、支付宝跨 App 授权登录逻辑，或授权标准部件/账号恢复/二次验证/风控挑战/设备会话/多账号切换/游客升级/通知偏好/第三方 SDK 清单/错误分类/Provider Adapter 契约，或 Passkey/WebAuthn、Sign in with Apple、Google OIDC、企业 SSO（OIDC/SAML）等扩展 Provider 登录标准件时使用；纯 Web 静态页面或纯后端任务不需要。'
export const MOBILE_SKILL_CONTENT = readPortableSkill('design-mobile')

export const AI_NATIVE_SKILL_NAME = 'design-ai-native'
export const AI_NATIVE_SKILL_DESCRIPTION =
  'AI-native 接口设计与 AI 访问调度：11 条设计原则、8 个界面模式、16 个原创自包含可交互 HTML 原型（desktop/mobile：agent-chat、copilot-in-context、artifact-review、approval-checkpoint、long-running-task、ai-preferences-controls、ai-access-console、agent-handoff）、10 个 AI 访问调度模式与 Design Hub 参考访问策略（工具分级/预算/重试/租约/长任务/审计）、16 项验收检查表、19 条可执行启发式审计规则（audit）、verify 组合校验（audit + 通用 design_validate）与 Host 内原型直存（save-prototype）；并含已拉取的开放许可上游参考快照（OpenAI Apps SDK UI tokens、MCP Apps 示例壳）与标准化指南调研（shadcn/ui AI Elements、Apple HIG Generative AI、PAIR、HAX、AG-UI、A2A、MCP Tasks）。'
export const AI_NATIVE_SKILL_WHEN_TO_USE =
  '当任务涉及 AI-native 界面/产品设计（AI 助手、Copilot、对话/生成式 UI、流式回复、审批门/确认、长任务进度、转人工、AI 隐私/记忆控制、反馈纠错、AI 运营控制台）、设计 AI 访问调度（能力发现、意图路由、准入预算/配额、优先级与公平队列、异步长任务、幂等/重试/退避、资源租约与乐观并发、上下文/输出预算、流式背压、熔断与可观测性/审计），或需要 AI-native 可交互 HTML 原型模板、可执行启发式审计（audit）、verify 组合校验（audit + 通用 design_validate）、原型直存（save-prototype）、上游开放许可参考快照与验收检查表时使用；普通静态 Web 页面用 design-master，移动三端规范用 design-mobile。'
export const AI_NATIVE_SKILL_CONTENT = readPortableSkill('design-ai-native')

export const DSH_SKILL_NAME = 'design-dsh-plugin'
export const DSH_SKILL_DESCRIPTION =
  'DSH 插件设计与交互设计：基于本机 DeepSeek Harness 0.3.0-rc.2 官方主题令牌、共享 UI 原语与 AppFrame 布局，设计/实现/审计 DSH 插件面板、设置页、Modal、筛选 tabs、状态反馈与插件详情页。'
export const DSH_SKILL_WHEN_TO_USE =
  '当任务涉及为 DeepSeek Harness（DSH）开发插件 UI、插件主面板、设置页、弹窗/菜单、插件详情页/市场预览、DSH 插件交互与无障碍设计，或需要 DSH 官方主题令牌（--dsw-*）时使用；普通 Web 页面优先 design-master，移动 App 用 design-mobile。'
export const DSH_SKILL_CONTENT = readPortableSkill('design-dsh-plugin')

export const USER_FEEDBACK_SKILL_NAME = 'design-user-feedback'
export const USER_FEEDBACK_SKILL_DESCRIPTION =
  '用户反馈与闭环设计规范：12 条原则、12 个模式（P0 7+P1 4+P2 1 全部已交付）、四态+类型文案、契约参考（幂等 eventId、三层去重、指纹含 appId/租户隔离、FB-* 错误分类、通知 outbox、清理 fail-closed、15 条不变量、指标与 API 轮廓）、P0 7 + P1 4 + P2 1 共 12 个模板 × desktop/mobile = 24 个原创自包含 HTML 原型（入口、故障/需求表单、页面确认/点选/上下文隐私、截图标注/附件、我的反馈/深链、管理处理台、AI 草稿/语音采集入口、结果评价、洞察监察、修复回访、公共反馈板）、30 条反馈专项启发式审计、verify 组合校验（audit + 通用 design_validate；内建 24 原型均 pass/100）、Host save-prototype 与 22 项验收清单。只吸收契约与不变量，模板独立原创；P1 AI 草稿与语音反馈仅作反馈采集入口，通用语音交互设计后续独立立项；P2 公共反馈板已交付（原创，不复制 Fider AGPL 代码）。'
export const USER_FEEDBACK_SKILL_WHEN_TO_USE =
  '当任务涉及用户反馈/意见反馈功能设计（全局反馈入口/悬浮球、故障/需求表单、页面归属确认、点选定位、截图标注/附件、我的反馈/通知深链、反馈处理台、上下文隐私、结果评价/纠错、修复回访/CSAT、反馈洞察/自动监察、公共反馈板/投票/路线图），或需要用户反馈契约/不变量参考、原创反馈原型模板、反馈专项审计与 verify 时使用；纯后端/数据任务或通用语音交互设计（后续独立模块）不需要。'
export const USER_FEEDBACK_SKILL_CONTENT = readPortableSkill('design-user-feedback')

export const ASSET_REGISTRATION_SKILL_NAME = 'design-asset-registration'
export const ASSET_REGISTRATION_SKILL_DESCRIPTION =
  '资产登记标准（design-hub.asset-registration/v1）：一个标准动作 asset.register = design_asset({ action:"register", registration })；统一请求/回执、文件 sha256 指纹、幂等回放、权利默认 needs-review/unknown/internal（clear 需显式非 unknown 许可）、一次完成项目 workbench Artifact → 全局资产库 → 项目链接 → 可选集合；带标准 MCP 服务（design-hub-mcp）、CLI（design-hub register-asset）与集成包/契约 schema/示例。'
export const ASSET_REGISTRATION_SKILL_WHEN_TO_USE =
  '当需要把设计/开发交付物（图片、HTML 原型、文档/PDF、视频、3D、令牌、源码等）登记为可复用资产，获取标准 artifactId/assetId/revisionId 与权利/幂等回执，或需要标准 MCP/CLI/skill 资产登记入口时使用；批量历史迁移用 design_asset import/import-local，验收仍用 design_validate/design_gate。'
export const ASSET_REGISTRATION_SKILL_CONTENT = readPortableSkill('design-asset-registration')

export const DESIGN_SKILLS = [
  {
    name: SKILL_NAME,
    description: SKILL_DESCRIPTION,
    whenToUse: SKILL_WHEN_TO_USE,
    content: SKILL_CONTENT,
  },
  {
    name: REVIEW_SKILL_NAME,
    description: REVIEW_SKILL_DESCRIPTION,
    whenToUse: REVIEW_SKILL_WHEN_TO_USE,
    content: REVIEW_SKILL_CONTENT,
  },
  {
    name: TOKENS_SKILL_NAME,
    description: TOKENS_SKILL_DESCRIPTION,
    whenToUse: TOKENS_SKILL_WHEN_TO_USE,
    content: TOKENS_SKILL_CONTENT,
  },
  {
    name: A11Y_SKILL_NAME,
    description: A11Y_SKILL_DESCRIPTION,
    whenToUse: A11Y_SKILL_WHEN_TO_USE,
    content: A11Y_SKILL_CONTENT,
  },
  {
    name: WORKBENCH_SKILL_NAME,
    description: WORKBENCH_SKILL_DESCRIPTION,
    whenToUse: WORKBENCH_SKILL_WHEN_TO_USE,
    content: WORKBENCH_SKILL_CONTENT,
  },
  {
    name: GRAPHIC_SKILL_NAME,
    description: GRAPHIC_SKILL_DESCRIPTION,
    whenToUse: GRAPHIC_SKILL_WHEN_TO_USE,
    content: GRAPHIC_SKILL_CONTENT,
  },
  {
    name: MODEL3D_SKILL_NAME,
    description: MODEL3D_SKILL_DESCRIPTION,
    whenToUse: MODEL3D_SKILL_WHEN_TO_USE,
    content: MODEL3D_SKILL_CONTENT,
  },
  {
    name: VIDEO_SKILL_NAME,
    description: VIDEO_SKILL_DESCRIPTION,
    whenToUse: VIDEO_SKILL_WHEN_TO_USE,
    content: VIDEO_SKILL_CONTENT,
  },
  {
    name: CLI_SKILL_NAME,
    description: CLI_SKILL_DESCRIPTION,
    whenToUse: CLI_SKILL_WHEN_TO_USE,
    content: CLI_SKILL_CONTENT,
  },
  {
    name: MOBILE_SKILL_NAME,
    description: MOBILE_SKILL_DESCRIPTION,
    whenToUse: MOBILE_SKILL_WHEN_TO_USE,
    content: MOBILE_SKILL_CONTENT,
  },
  {
    name: DSH_SKILL_NAME,
    description: DSH_SKILL_DESCRIPTION,
    whenToUse: DSH_SKILL_WHEN_TO_USE,
    content: DSH_SKILL_CONTENT,
  },
  {
    name: AI_NATIVE_SKILL_NAME,
    description: AI_NATIVE_SKILL_DESCRIPTION,
    whenToUse: AI_NATIVE_SKILL_WHEN_TO_USE,
    content: AI_NATIVE_SKILL_CONTENT,
  },
  {
    name: USER_FEEDBACK_SKILL_NAME,
    description: USER_FEEDBACK_SKILL_DESCRIPTION,
    whenToUse: USER_FEEDBACK_SKILL_WHEN_TO_USE,
    content: USER_FEEDBACK_SKILL_CONTENT,
  },
  {
    name: ASSET_REGISTRATION_SKILL_NAME,
    description: ASSET_REGISTRATION_SKILL_DESCRIPTION,
    whenToUse: ASSET_REGISTRATION_SKILL_WHEN_TO_USE,
    content: ASSET_REGISTRATION_SKILL_CONTENT,
  },
]

export function registerDesignSkills(ctx, warn) {
  const skills = typeof ctx.get === 'function' ? ctx.get('skills') : undefined
  if (skills === null || skills === undefined || typeof skills.register !== 'function') {
    return false
  }
  let registered = 0
  for (const skill of DESIGN_SKILLS) {
    try {
      ctx.effect(
        () => skills.register({ ...skill, source: 'runtime' }),
        'design-hub: ' + skill.name + ' skill',
      )
      registered += 1
    } catch (error) {
      warn(ctx, skill.name + ' skill registration failed', error)
    }
  }
  return registered === DESIGN_SKILLS.length
}

export function registerDesignPrompt(ctx, warn) {
  try {
    const prompt = typeof ctx.get === 'function' ? ctx.get('systemPrompt') : undefined
    if (prompt === null || prompt === undefined || typeof prompt.section !== 'function') {
      return false
    }
    ctx.effect(
      () => prompt.section(DESIGN_PROMPT_SECTION),
      'design-hub: capability prompt section',
    )
    return true
  } catch (error) {
    warn(ctx, 'design capability prompt registration failed', error)
    return false
  }
}

/** Backward-compatible alias: registering the design suite includes design-master. */
export function registerDesignMasterSkill(ctx, warn) {
  return registerDesignSkills(ctx, warn)
}
