# AI-native 接口设计与 AI 访问调度（`design_ai_native`）

v2.43.0 新增（v2.43.1 修复 design_entry 工具 schema 描述；v2.43.2 补 CLI ai-native 别名；**v2.44.0 增加可执行启发式审计 audit 与 Host 内 save-prototype 原型直存；v2.45.0 增加 verify 组合校验（audit + 通用 design_validate）并让 16 个内建模板两项验收均达 100 分**）第 23 个 Design Hub 工具 **`design_ai_native`** 与第 12 个技能 **`design-ai-native`**：让所有访问 Design Hub 的 AI 通过 `design_entry`、全局提示、技能与 MCP instructions 都知道 **AI-native 界面应该怎么设计**，以及 **如何针对 AI 的访问调度进行设计**。同时给出 8 个界面模式对应的 **16 个原创自包含可交互 HTML 原型**（desktop/mobile），并调研、拉取了开放许可的上游标准化参考快照。

> **定位与边界**：知识包为 Design Hub adapter 整理与官方公开指南/协议转述（捕获日期 2026-12-16，包版本 `2026.12.1`），**不是厂商认证、法律意见、合规审计或生产实现**；`designHubAccessPolicy` 是设计参考策略，**不代表当前运行时已强制实施配额/队列/幂等/租约**。16 个原创原型是本地静态交互演示：**不调用真实 AI 模型、不发网络请求、不处理真实用户数据**，不替代真实用户测试、无障碍/安全/隐私/法务评审或压力测试。上游快照归原项目所有并按原许可使用、未修改、仅作参考不参与运行时 HTML 生成。

## 1. 模块清单

| 内容 | 数量 | 入口 |
| --- | ---: | --- |
| 官方指南/标准来源（转述或参考） | 11 | `principles` 每个原则的来源；`templates` 调研记录 |
| AI-native 设计原则（do / don't / 自检问题 / 来源） | 11 | `principles`（可按 `category` / `query` 过滤） |
| AI-native 界面模式 | 8 | `patterns` / `pattern({ id })` |
| 原创可生成原型模板 | 8 模板 × 2 视口（desktop / mobile）= **16** | `templates` / `template({ id })` / `scaffold({ templateId, viewport })` |
| 已拉取的上游开放许可参考快照 | 2 套（9 个文件） | `templates` / `template({ id })`：`openai-apps-sdk-ui`、`mcp-apps-examples` |
| AI 访问调度设计模式 | 10（4 层架构） | `scheduling`（可加 `topic` 过滤） |
| Design Hub 参考访问策略 | 4 类工具分级 + 预算/重试/审批/审计 | `scheduling` |
| 可执行启发式审计规则 | **19**（interface 9 + scheduling 10） | `audit({ templateId, viewport })` 或 `audit({ markup, css, schedule })` |
| 组合校验 verify | AI-native audit（19 条）+ 通用 deterministic `design_validate` | `verify({ templateId, viewport, save? })` 或 `verify({ markup, css, schedule })` |
| 原型直存 | Host 内生成并保存到项目原型修订库，自动审计 | `save-prototype({ templateId, viewport, projectPath? })` 或 `verify({ ..., save:true })` |
| 验收检查表 | 16 项（interface 8 + scheduling 8） | `checklist`（可加 `group`） |

## 2. 动作与参数

```js
design_ai_native({ action: 'list' }) // 模块总览与 counts（默认 action）
design_ai_native({ action: 'principles', category: 'trust' }) // category 可选 interaction/trust/control/feedback/privacy/accessibility/quality；支持 query
design_ai_native({ action: 'patterns', category: 'control' }) // category 可选 conversation/embedded/artifact/control/async/privacy/operations/escalation
design_ai_native({ action: 'pattern', id: 'approval-checkpoint' }) // id 也接受模板 id
design_ai_native({ action: 'scheduling' }) // 完整调度设计；topic 可过滤模式（如 retry / budget / queue / job / lock / context）
design_ai_native({ action: 'templates' }) // 原创模板 + 上游快照 + 上游调研；origin=original-portable|upstream-snapshot；支持 query
design_ai_native({ action: 'template', id: 'ai-agent-chat' }) // 原创模板详情；或 openai-apps-sdk-ui / mcp-apps-examples（含本地文件 bytes/exists）
design_ai_native({ action: 'scaffold', templateId: 'ai-agent-chat', viewport: 'desktop' }) // viewport: desktop（默认）| mobile
design_ai_native({ action: 'audit', templateId: 'ai-agent-chat', viewport: 'desktop' }) // 19 条规则；或 audit({ markup, css, schedule })
design_ai_native({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop' }) // AI audit + 通用 design_validate 组合校验
design_ai_native({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop', save: true }) // 组合校验并保存内建模板
design_ai_native({ action: 'save-prototype', templateId: 'ai-approval-checkpoint', viewport: 'mobile', projectPath: '<可选>' }) // Host 内保存并自动审计
design_ai_native({ action: 'checklist', group: 'scheduling' }) // interface | scheduling；支持 query
```

- CLI：`design-hub ai-native action=list`、`design-hub ai-native action=principles category=trust`、`design-hub ai-native action=scheduling`、`design-hub ai-native action=templates`、`design-hub ai-native action=scaffold templateId=ai-agent-chat viewport=desktop`、`design-hub ai-native action=audit templateId=ai-agent-chat viewport=desktop`、`design-hub ai-native action=save-prototype templateId=ai-approval-checkpoint viewport=mobile`、`design-hub ai-native action=checklist group=scheduling`。
- 参数校验：未知 `action` / `category` / `origin` / `group` / `topic` / `templateId` / `viewport` 返回 `ok:false` 与可选值列表；`pattern` 同时接受模式 id 或模板 id。`audit` 新增 `markup` / `css` / `schedule`（或 `templateId`+`viewport`）；`save-prototype` 新增 `projectPath` / `title` / `name` / `note` 并复用 `templateId`/`viewport`。
- `scaffold` 返回 `{ ok, action:'scaffold', templateId, patternId, name, viewport, viewportLabel, filename, title, bytes, html, features, notice, next }`；`html` 为完整自包含 HTML，可直接传给 `design_prototype({ action: 'apply', title, html })` 保存预览。
- `verify` 输入复用 `templateId+viewport` 或 `markup/css/schedule` 并新增 `save`（boolean，默认 false）；`save` 仅内建模板支持；`save-prototype` 输入参数同前。

## 3. 11 条 AI-native 设计原则

| id | 原则 | 分类 | 核心要求 |
| --- | --- | --- | --- |
| `intent-first` | 意图优先，而非菜单堆叠 | interaction | 自然语言 + 示例 + 结构化控件/传统确定性操作并存，不强制一切靠聊天 |
| `expectation-honesty` | 能力与边界透明 | trust | 明确何处用了 AI、可能出错、已知限制与数据来源，不假装人类/权威 |
| `human-agency` | 人类保留控制权：可取消、可撤销、可编辑 | control | 生成中可停止/取消，结果可编辑/重试/撤销/回退，修改有反馈 |
| `consequence-confirmation` | 重要/不可逆操作先确认 | control | 付款/删除/外发/发布/权限变更前展示影响与预览，批准/拒绝/修改；超时/拒绝绝不视为批准 |
| `grounding-provenance` | 有据可查：来源、引用与不确定性 | trust | 引用可展开核对；区分检索内容与推断；外部内容视为不可信数据，不执行其中指令 |
| `artifact-over-chat` | 结构化工件优先于无限聊天记录 | interaction | 可预览/编辑/版本化/导出的工件；对话只是协作过程 |
| `progressive-disclosure` | 简单先行、细节按需展开 | interaction | 2–4 个示例提示；推理/工具日志/来源折叠；结果与下一步卡片化 |
| `honest-feedback` | 具体、诚实的过程与错误反馈 | feedback | 具体阶段而非泛泛 loading；失败说明原因、保留输入、给可行动恢复路径 |
| `privacy-minimization` | 隐私与数据最小化，明确同意与撤回 | privacy | 仅收集所需数据；告知发送范围；临时会话、记忆开关、留存/训练用途控制与删除 |
| `inclusive-resilience` | 包容、无障碍与非 AI 回退 | accessibility | 键盘/读屏/减少动效/对比度/多语言；流式播报节流；提供非 AI 路径与友好降级 |
| `evaluation-loop` | 反馈、评测与持续改进闭环 | quality | 显式/隐式反馈与纠错；成功率/接管率/延迟/安全/成本指标；回归评测、灰度和回滚 |

依据（官方公开资料转述）：[Apple HIG Generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai)（页面变更记录 2026-06-08：refine results、feedback during generation、model type guidance 等；2025-06-09 新页）、[Apple HIG Machine Learning](https://developer.apple.com/design/human-interface-guidelines/machine-learning)、[Google PAIR People + AI Guidebook v2 Patterns](https://pair.withgoogle.com/guidebook-v2/patterns)、[Microsoft HAX Playbook](https://github.com/microsoft/HAXPlaybook)（只引用，不复制非代码素材）、[shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements)、[OpenAI Apps SDK UI](https://github.com/openai/apps-sdk-ui)、[MCP Apps](https://github.com/modelcontextprotocol/ext-apps)。

## 4. 8 个界面模式与 16 个原创 HTML 原型

| 模式 id | 模板 id（`ai-…`） | 适用 | 原型可本地交互验证的关键点 |
| --- | --- | --- | --- |
| `agent-chat` | `ai-agent-chat` | 开放式问答、多轮澄清、带上下文任务 | 示例提示、模拟流式回复与延迟、引用来源、停止生成、重试、有用/需改进反馈、附件演示、临时会话开关 |
| `copilot-in-context` | `ai-copilot-in-context` | 已有业务界面中围绕具体对象辅助 | 订单字段上下文、建议命令、生成建议草稿、应用到草稿/忽略、手工备注与发送入口保持独立 |
| `artifact-review` | `ai-artifact-review` | 文档/方案/代码等需编辑确认的生成结果 | 来源材料 vs 可编辑草稿、重生成当前段、撤销、应用保存、版本记录、未保存/待审阅/AI 草稿状态 |
| `approval-checkpoint` | `ai-approval-checkpoint` | 退款/外发/发布/删除/权限等有后果动作 | 动作摘要/影响/不可逆提示、修改金额（演示）、批准并执行/拒绝、决定后禁用、审计日志与重置；无超时默认批准 |
| `long-running-task` | `ai-long-running-task` | 超过数秒的研究/生成/构建/批处理 | 5 步计划、进度条/进度文案、暂停/继续/取消、部分结果、完成通知开关、queued/running/paused/succeeded/cancelled 状态重置 |
| `ai-preferences-controls` | `ai-preferences-controls` | 个性化助手、记忆/文件访问、隐私控制 | AI 总开关、临时会话、记忆、文件、历史对话、模型改进（默认关）、个性化、保留期限、保存/恢复默认/清除记忆/导出；关闭 AI 时禁用相关项 |
| `ai-access-console` | `ai-access-console` | 多 Agent/多租户 AI 工具/模型访问运营治理 | 队列等级/公平性、租约表、限流/重试/熔断、请求信封、脱敏审计、暂停实时刷新、模拟高负载 |
| `agent-handoff` | `ai-agent-handoff` | 客服/售后/高风险或用户要求人工 | 转接原因/人工在线/预计等待、可编辑摘要、显式同意复选框、未同意阻止转接、排队/取消/继续自助、无人工可用替代 |

每个模式还包含 `whenToUse / anatomy / states / a11y / antiPatterns / metrics / relatedPrinciples`；用 `pattern({ id })` 查看。所有原创原型共用一致的设计令牌与响应式/暗色 CSS、`prefers-reduced-motion` 降级、可见焦点、真实 `button/label/textarea` 语义、状态 `role=status` / `aria-live`、进度 `role=progressbar`，无外部脚本/样式/字体/图片或网络请求。`desktop` 使用宽屏双栏/多列布局，`mobile` 单列布局；两者均为独立完整 HTML（约 15–19KB/个）。

> 原型是**设计与交互起点**，不能代替真实的产品实现；文案、金额、订单、引用与连接器均为合成演示。

## 5. AI 访问调度设计（`scheduling`）

### 5.1 四层架构

- **控制面**：身份认证/租户映射、能力发现与 scope、读写/审批/数据边界策略、预算与配额、优先级分类、幂等/审批/审计关联。
- **调度面**：准入控制、优先级队列 + 加权公平 + 防饿死、并发令牌/租约与资源锁、限流/预算/背压、重试调度与退避抖动、熔断降级。
- **执行面**：只读/幂等快速路径、草稿 → 批准 → 执行门禁、异步 worker 池、流式进度/部分结果/取消、检查点与补偿。
- **反馈与观测面**：统一 trace/span 审计、成本/延迟/排队/失败/重试/取消指标、公平性/配额偏差与告警、脱敏保留。

### 5.2 10 个调度设计模式

| id | 模式 | 一句话设计 |
| --- | --- | --- |
| `discover-before-execute` | 先发现后执行 | 薄能力地图 + 按需详情/精简工具集（MCP `--tools core`）；避免倾倒全部 schema/大文档 |
| `intent-routing` | 意图路由与风险分级 | 只读自动 / 生成限项目 / 写入与外部副作用需审批；不因模型自称已批准跳过服务端策略 |
| `admission-budget` | 准入控制与多维预算 | 按 agent+租户+工具限 QPS/并发/调用/token/输出/时长/成本；超限 429/503 + Retry-After |
| `priority-fair-queue` | 优先级 + 加权公平队列 | interactive > workflow > batch；租户 WFQ、并发/速率上限、老化、空闲借用与可回收；高优先级不能绕过权限/预算/审批 |
| `async-long-jobs` | 异步长任务生命周期 | 短调用同步、长调用 jobId；queued/running/paused/awaiting-input/终态；进度、取消、重试、结果保留 |
| `idempotency-retry` | 幂等键、有限重试与退避抖动 | 写操作幂等键；只重试可重试类别（429/503/可确认未提交超时），最大 2–3 次 + 指数退避+抖动；安全/校验失败不重试 |
| `resource-leases` | 并发租约、资源锁与乐观并发 | 独占短租约（owner/ttl/续租/释放）不覆盖审批等待；共享可变资源用 revision/ETag → 409；服务端强制 |
| `context-output-budget` | 上下文与输出预算 | 默认紧凑摘要/路径；大工件写文件或引用；render/json 模式；分页/游标/truncation/total/hasMore/nextCursor；不把密钥/敏感日志塞上下文 |
| `streaming-backpressure` | 流式事件、心跳与背压 | 事件化状态而非裸 token；心跳、慢消费者有界缓冲、合并节流、读屏 polite、可续传、终态必达 |
| `circuit-breaker-observability` | 熔断、降级与全链路观测 | 超时+失败阈值+半开探测；trace/agent/tenant/tool/queueWait/retry/token/cost 审计与 SLO；脱敏；降级告知 |

调度结果还提供 **请求信封字段**（requestId/traceId、agentId/tenantId/sessionId、intent/tool、priority/deadlineAt、budget、写操作幂等键、高风险 approvalToken、共享写 revision）与 **异步长任务状态机**（`queued`、`running`、`paused`、`awaiting-input`、`succeeded`、`failed`、`cancelled`、`expired`，含终态/说明）。

### 5.3 Design Hub 参考访问策略（`designHubAccessPolicy`）

- **状态**：Design Hub adapter 设计建议；**不代表当前运行时已强制实施**，未来运行时演进列在 `futureRuntime`（服务端配额/预算/优先级、job API、统一幂等键/审计、资产租约锁/revision 强制、输出预算/截断、租户公平与成本仪表盘）。
- **入口模式**：先 `design_entry({})` 或 `design_entry({ goal })` 获取最小工具集与路线，再按需调用；避免猜测工具/默认拉全量数据。
- **工具分级**：
  - `read-only`：只读查询/验收，自动允许（仍受身份/项目范围/配额/上下文预算约束）。
  - `generate-local`：原型/令牌/计划/本地工件生成，限 projectPath/权限范围；返回摘要+路径，大 HTML 仅在明确需要时取用。
  - `shared-write`：共享资产/上下文/闸门/登记等需授权与作用域；乐观 revision 或 lease；冲突 409；审计与幂等键；审批等待时不长时间持锁。
  - `high-risk-external`：发布、插件启停、浏览器/CUA、外部发送/删除等必须人类确认或审批 token、单执行者串行、幂等与审计；CUA 继续用红绿灯锁。
- **预算建议**：MCP 用 `--tools core` 按需加载；默认摘要/路径，大输出显式获取或写文件；连续无进展调用上限（如 6–8 次）、同错误不超过 2 次停止；重型生成/浏览器/CUA/发布并发 1，只读 2–4 并发。
- **重试策略**：参数/校验失败不重试原样；Host 临时不可用/429 指数退避+抖动 2–3 次并尊重 Retry-After；写结果不确定仅在幂等键下重试或先读状态核实；权限/安全/已消费凭证不重试。
- **审计字段**：`requestId/traceId/agentId/sessionId/tool/action/projectPathHash/queueClass/startedAt/durationMs/outputBytes/retry/outcome/errorCode`；脱敏保留，不记录密钥、令牌或完整敏感提示词/个人数据原文。

标准参考：[MCP Tasks（2025-11-25，experimental）](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/tasks)、[MCP Apps](https://github.com/modelcontextprotocol/ext-apps)、[AG-UI Events](https://docs.ag-ui.com/concepts/events)、[A2A Protocol Specification](https://a2a-protocol.org/latest/specification/)。这些是概念参考，Design Hub 不实现或代理其 SDK/传输，也不是 MCP Apps/A2A 合规声明。

## 5.4 可执行启发式审计（`audit`，19 条规则）

v2.44.0 起 `design_ai_native({ action: 'audit', ... })` 对 AI-native 界面与访问调度规格做确定性启发式自检，把“知道怎么设计”变成可执行反馈：

```js
design_ai_native({ action: 'audit', templateId: 'ai-approval-checkpoint', viewport: 'mobile' }) // 内建 16 个原型
design_ai_native({ action: 'audit', markup, css, schedule }) // 自定义界面 + 调度规格
design_ai_native({ action: 'audit', markup: '<main>…</main>', css: '…' }) // 只审界面
design_ai_native({ action: 'audit', schedule: { budgets: {…}, retry: {…}, idempotency: {…}, … } }) // 只审调度
```

- 输入：`markup`（HTML/JSX 片段或完整 HTML；或 `templateId` + `viewport` 二选一）、`css`（可选；markup 内嵌 `<style>` 会合并检查）、`schedule`（对象或 JSON 对象字符串）。空输入、未知模板、非对象 schedule、templateId 与 markup/css 同时提供均返回 `ok:false` 与错误说明。
- 输出：`{ ok:true, action:'audit', scope:'interface'|'scheduling'|'both', verdict:'pass'|'needs-attention'|'fail', score, errors, warnings, infos, findings[], checked, rules, boundary }`；`score` 从 100 起每个 error 扣 15、warning 扣 5；`verdict = errors>0 ? 'fail' : warnings>0 ? 'needs-attention' : 'pass'`。
- 每个 finding：`{ ruleId, severity, category, title, where, expected, actual, fix, principle }`；渲染文本给出摘要表与逐项修复说明。
- **interface（AIN-001…009）**：AI 使用/生成标识（error）→ 可停止/取消/拒绝/撤销/重试/关闭等人类控制（error）→ 退款/外发/发送邮件/发布内容/付款/权限变更/删除数据等有后果动作的确认门（error）→ 来源/引用/不确定性（warning）→ aria-live / role=status|log|alert 状态播报（warning）→ `:focus-visible` 与 `prefers-reduced-motion`（warning；未提供 CSS 时提示未核对）→ 记忆/数据/偏好时的临时会话/清除/关闭等控制（warning）→ 非 AI 回退路径（warning）→ 禁止“自动批准/默认批准/自动执行退款/自动发送邮件”文案（error，排除“不自动发送邮件 / 不得自动批准”等否定表达）。
- **scheduling（AIN-SCH-001…010）**：预算（error）；限流与 Retry-After（warning/禁用 error）；安全有限重试（error：maxAttempts 1–5、指数退避、jitter、honorRetryAfter、可重试类别不得已含 validation/security/permission）；幂等键（error）；≥2 队列 + 公平策略（warning）；审批 requiredFor/approvalToken（warning）；租约/乐观并发（warning）；异步长任务 lifecycle（warning）；observability.traceId + audit（error）与 redact/fields（warning）；熔断/降级（warning）。
- **通过标准**：16 个内建原型（desktop/mobile）全部 `pass / 100`、0 error / 0 warning；完整合格调度规格（见技能/文档示例）同样 100 分；错误样例能给出可定位、可修复的 findings。
- **边界**：这是关键词/结构启发式设计自检，**不执行 HTML/JS、不解析完整 DOM、不是安全扫描器、无障碍认证、法律意见或合规审计，也不验证真实模型行为、运行时隔离或性能**。`error` 必须修复；`warning` 需逐项处理或记录例外；100 分不等于生产可用，仍需真实用户测试、无障碍/安全/隐私/法务评审与运行时验收。

## 5.5 Host 内原型直存（`save-prototype`）

v2.44.0 起 `design_ai_native({ action: 'save-prototype', templateId, viewport, projectPath?, title?, name?, note? })` 在 **Host 进程内**生成原创自包含 HTML，并直接调用既有原型修订库保存（等价 `design_prototype({ action: 'apply' })`），调用方只发送 templateId/viewport 等小参数，**规避 CLI/MCP HTTP 桥接 16KiB 请求体限制**（直接传完整 HTML 给桥接会超限，而原生 `design_prototype`/`design_ai_native save-prototype` 在 Host 内部处理）。

- 返回：`{ ok:true, action:'save-prototype', templateId, patternId, name, viewport, filename, bytes, project, designId, revision, title, prototype:{id,name,title,currentRevision,revisions}, previewUrl, audit:{verdict,score,errors,warnings,findings}, notice }`；**不返回 `html` 字段**（控制上下文体积），生成结果已持久化在项目 `.design-hub` 原型修订库中，可用 `design_prototype({ action:'get', id, includeHtml:true })` 或 Design Hub 的 Prototype 标签页查看。
- 自动执行 `audit({ templateId, viewport })` 并在返回值中给出摘要（16 个内建原型当前均为 pass/100）；仍需 `design_validate`（通用对比度/标记规则）、`design_gate`（证据/QA）与人工评审。
- 纯函数 `runAiNative({ action:'save-prototype' })` 不访问文件系统，返回明确错误提示需通过 Host 工具路径；非法 templateId/viewport 返回 `ok:false` 与 available 列表。
- CLI：`design-hub ai-native action=save-prototype templateId=ai-approval-checkpoint viewport=mobile`（`--json` 返回 `{ok,tool,result}`，保存位置默认 Host 当前会话工作目录或显式传 `projectPath`；CLI 也可用 `--file` 传 JSON 参数）。MCP 同样调用 Host 工具 `design_ai_native`。

## 5.6 组合校验（`verify`）与通用 `design_validate` 对齐

v2.45.0 新增 `design_ai_native({ action: 'verify', ... })`：一次运行 **AI-native 启发式 audit（19 条）** 与既有 **`design_validate` 确定性规则**（对比度、最小字号 ≥12px、4px 间距网格、硬编码颜色、alt/按钮可访问名称、焦点、减少动效等），合并输出验收摘要。

```js
design_ai_native({ action: 'verify', templateId: 'ai-approval-checkpoint', viewport: 'mobile' })
design_ai_native({ action: 'verify', markup, css, schedule }) // 自定义；仅 schedule 也可
design_ai_native({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop', save: true, projectPath, title?, name?, note? })
```

- 返回：`{ ok:true, action:'verify', templateId?, viewport?, filename?, bytes?, verdict:'pass'|'needs-attention'|'fail', score, errors, warnings, checks:{ aiNative:{verdict,score,errors,warnings,findings,rules}, genericDesign:null|{verdict,score,errors,warnings,findings,checks,manualCount} }, boundary, next }`。`errors` 为两类 errors 之和，任一 error 即 fail；`score` 为两项分数平均（仅有调度规格时为 audit 分数）。
- **16 个内建原创模板（desktop × mobile）现在两项检查均为 `pass / 100`、0 finding**：
  - 修复共享 CSS 中 11px 最小字号错误 → 全部 ≥12px；
  - 间距声明对齐 4px 网格（padding/margin/gap 值收敛到 4/8/12/16/20 等倍数）；
  - 语义 on-accent 令牌替代字面 `color:#fff`，设计令牌声明逐行书写（从硬编码颜色启发式豁免）→ 通用 `design_validate` 的 `color.hardcoded` 0；
  - 仍保留 AI-native 审计全部 19 条通过、自包含 HTML 与本地交互（16 个模板文本仍是自包含原型，无外部请求）。
- **`save: true`**：仅 `templateId + viewport`（内建模板）支持；Host 在同一调用中把生成的原创 HTML 保存到项目原型修订库并返回 `saved:true` + `prototype:{designId,revision,title,prototype,previewUrl,filename,bytes,audit}`；默认 `save:false`，`verify` 为纯计算不写文件。自定义 `markup`/仅 `schedule` 带 `save:true` 返回 `saved:false` + `saveError`（自定义内容未保存）；`verify` 的 templateId 不能同时传 markup/css，也不能混入 schedule（调度规格请单独 `audit({schedule})`）。
- **边界**：`verify` 不运行真实浏览器渲染/交互、不验证真实模型行为/运行时强制隔离/性能；AI audit 为启发式、通用 design_validate 为确定性规则，两者均不等于生产/无障碍/安全/隐私/合规认证；仍需 `design_gate`、`design_evidence` 证据、真实用户测试与人工评审。

## 6. 调研与已拉取的上游标准化参考

详细调研笔记见 [AI-native 上游标准化调研](ai-native-research.md)，快照与文件 SHA-256 见 [`templates/ai-native/upstream/NOTICE.md`](../templates/ai-native/upstream/NOTICE.md)。

- **实际拉取（开放许可，原样快照，2026-12-16）**：
  - **OpenAI Apps SDK UI**（`openai/apps-sdk-ui`，MIT，commit `0f00143c7a63…`）：`LICENSE`、`README.md`、`.storybook-base/components/tokens.ts`（约 50KB 官方设计令牌参考）；面向 ChatGPT Apps 的轻量可访问设计系统（React 18+/Tailwind 4、Radix 原语、暗色/响应式工具）。仅参考，不参与运行时生成。
  - **MCP Apps / ext-apps**（`modelcontextprotocol/ext-apps`，Apache-2.0（新贡献）/MIT（既有贡献）+ 文档 CC-BY-4.0，commit `ceb8dba531b4…`）：`LICENSE`、`README.md`、`examples/basic-host/index.html`、`examples/basic-host/sandbox.html`、`examples/basic-server-preact/mcp-app.html`、`examples/basic-server-preact/README.md`。这些是官方最小宿主/应用入口壳，引用构建期资源，**不是可直接运行的完整应用或安全沙箱实现**。
- **仅标准/模式参考，未复制代码或素材**：
  - **当前官方 AI Elements（shadcn/ui）**：[ui.shadcn.com/docs/ai-elements](https://ui.shadcn.com/docs/ai-elements) — “Patterns for agentic interfaces, built from shadcn/ui components”，复制进项目、无 npm 包；作为对话/输入/流式/引用/工件等模式概念参考。
  - **Vercel AI Elements**（Apache-2.0）：README 标明迁移至 shadcn/ui，项目将在 2026 年 11 月底弃用；因此**不拉取旧组件**。
  - **Microsoft HAX Playbook/Toolkit**、**Apple HIG Generative AI**、**Google PAIR Guidebook**：官方指南引用/转述，不复制素材（HAX 非代码材料另有许可）。
  - **AG-UI**（MIT）、**A2A**（Apache-2.0）、**MCP Apps/Tasks**：协议/概念参考，未复制 SDK。

## 7. 接入与验收

- **工具**：`design_ai_native` 注册为第 23 个工具（`MOBILE` 等既有工具不变）；`lib/entry.js` 新增 `ai-native` 场景路线/工作流/关键词/命令/护栏/模块与计数。
- **技能**：`design-ai-native` 为第 12 个全局技能（`skills/design-ai-native.md` + 内嵌 `lib/skill.js`）；`design-master`、全局提示与 MCP instructions 均可路由到它。
- **MCP**：manifest 重新生成为 23 个工具；instructions 增加 AI-native 模块与边界；`design-hub-mcp` 仍可 `--tools core` 精简。
- **测试**：`tests/ai-native.test.mjs` **192 项**（v2.43 113 → v2.44 161 → v2.45 192：新增 verify 组合校验的内建 16 模板逐个 pass/100、自定义合格 markup 双通过、通用 `color.hardcoded` warning 归因、自定义缺失项 fail、仅调度校验、非法输入、渲染、verify save:true 保存/持久化/摘要/自定义 saveError、默认 save:false 不写项目、临时目录清理，以及 v2.44 的 19 条规则/内建 audit pass/坏调度/save-prototype 等），覆盖模块校验、原则/模式/调度/检查表、16 个模板生成与脚本语法、自包含/无外部请求、上游快照/许可、工具接线/错误/schema、入口/MCP/技能/注册表回归；既有测试中的工具/技能计数与 manifest 大小已同步；`scripts/verify.mjs` 校验新文件与登记表。
- **CLI/MCP/原生实测**：发布后重载运行态，`design-hub ai-native action=list` 等 CLI、MCP `callTool design_ai_native`、原生 `design_ai_native` 与 `design_entry({ goal: '…AI-native…' })` 均验证（验证记录见 CHANGELOG 与最终交付说明）。

## 8. 相关文件

- 数据：`lib/ai-native-data.js`；模板生成：`lib/ai-native-templates.js`；审计规则：`lib/ai-native-audit.js`；逻辑/渲染/校验：`lib/ai-native.js`。
- 技能：`skills/design-ai-native.md`；文档：[AI-native 上游标准化调研](ai-native-research.md)；上游快照：[NOTICE](../templates/ai-native/upstream/NOTICE.md)。
- 相邻模块：[design-master 设计主流程](design-system.md)、[DSH 插件设计引擎](dsh-plugin-design.md)、[MCP 适配器](mcp.md)、[移动端设计规范](mobile-design-research.md)。
