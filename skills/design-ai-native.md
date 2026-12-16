# Design AI Native · AI-native 接口设计与访问调度

> 面向所有访问 Design Hub 的 AI：在设计与实现 AI-native 产品界面、或设计 AI 如何安全/公平/高效访问工具与模型时加载本技能，先调 `design_ai_native({ action: 'list' })`。

## 何时使用

- 设计 AI 助手、Copilot、Agent 工作台、对话/生成式 UI、长任务界面、转人工、AI 偏好与隐私控制、AI 治理控制台；
- 需要评审或搭建 **AI-native 界面**（流式回复、建议示例、来源引用、可编辑工件、审批门、可取消/重试/回退、反馈与评测）；
- 设计 **AI 访问调度**：多 Agent/多租户访问工具、模型或 API 时的能力发现、意图路由、准入预算、优先级/公平、异步长任务、幂等重试、资源租约、上下文/输出预算、流式背压、熔断与审计；
- 需要一套可交互原型起点或验收检查表时。

纯静态营销页或不需要 AI 交互/调度的常规页面不必强行使用本模块；AI 功能应只在其提供明确用户价值处出现（PAIR 原则）。

## 核心动作（`design_ai_native`，Design Hub 第 23 个工具）

```js
design_ai_native({ action: 'list' }) // 模块总览、11 原则 / 8 模式 / 16 原型 / 10 调度模式 / 上游快照
design_ai_native({ action: 'principles', category: 'trust' }) // 原则 do/don't、自检问题、官方来源
design_ai_native({ action: 'patterns' }); design_ai_native({ action: 'pattern', id: 'approval-checkpoint' })
design_ai_native({ action: 'scheduling' }); design_ai_native({ action: 'scheduling', topic: 'retry' })
design_ai_native({ action: 'templates' }); design_ai_native({ action: 'template', id: 'ai-agent-chat' })
design_ai_native({ action: 'scaffold', templateId: 'ai-agent-chat', viewport: 'desktop' }) // 或 mobile；返回自包含 HTML
design_ai_native({ action: 'audit', templateId: 'ai-agent-chat', viewport: 'desktop' }) // 审计内建模板（19 条规则）
design_ai_native({ action: 'audit', markup, css, schedule }) // 审计自定义 AI-native 界面/调度规格
design_ai_native({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop' }) // audit + 通用 design_validate 组合校验
design_ai_native({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop', save: true, projectPath }) // 组合校验并保存内建原型
design_ai_native({ action: 'save-prototype', templateId: 'ai-approval-checkpoint', viewport: 'mobile', projectPath }) // Host 内生成、保存并自动审计
design_ai_native({ action: 'checklist', group: 'interface' }) // interface / scheduling / 不传=全部 16 项
```

CLI 示例：`design-hub ai-native action=list`、`design-hub ai-native action=scheduling`、`design-hub ai-native action=scaffold templateId=ai-approval-checkpoint viewport=mobile`。

## 可执行审计（audit）与原型直存（save-prototype）

### audit（19 条启发式规则：interface 9 + scheduling 10）

```js
design_ai_native({ action: 'audit', templateId: 'ai-approval-checkpoint', viewport: 'mobile' })
design_ai_native({ action: 'audit', markup: '<main>…</main>', css: '…', schedule: { budgets: {…}, retry: {…}, idempotency: {…}, … } })
design_ai_native({ action: 'audit', schedule: { /* 只审调度规格 */ } })
```

- 返回 `verdict`（`pass` / `needs-attention` / `fail`）、`score`（100 起：error -15、warning -5）、`errors / warnings / infos`、`findings[]`（`ruleId / severity / title / category / where / expected / actual / fix / principle`）、`rules.interface`、`rules.scheduling`、`checked` 与 `boundary`。
- **interface 规则**：`AIN-001` AI 标识（error）→ `AIN-002` 可停止/取消/拒绝/撤销/重试等控制（error）→ `AIN-003` 退款/外发/发布/付款/删除等有后果动作确认门（error）→ `AIN-004` 来源/引用/不确定性（warning）→ `AIN-005` aria-live/role=status 等状态播报（warning）→ `AIN-006` `:focus-visible` 与 `prefers-reduced-motion`（warning；无 CSS 也提示未核对）→ `AIN-007` 记忆/数据/偏好时的临时会话/清除/关闭等控制（warning）→ `AIN-008` 非 AI 回退/手工/人工路径（warning）→ `AIN-009` 不得自动批准/默认批准或自动执行退款/外发（error；会排除“不自动发送邮件”等否定表达）。
- **scheduling 规则**（`schedule` 对象/JSON 对象字符串）：`AIN-SCH-001` budgets（error）→ `AIN-SCH-002` rateLimit + Retry-After（warning/禁用 error）→ `AIN-SCH-003` retry（error；maxAttempts 1–5、指数退避、jitter:true、honorRetryAfter:true、可重试类别不得已含 validation/security/permission）→ `AIN-SCH-004` idempotency 或 idempotencyKey（error）→ `AIN-SCH-005` ≥2 个队列等级 + fairness/权重/老化（warning）→ `AIN-SCH-006` approval.requiredFor/approvalToken（warning）→ `AIN-SCH-007` locks/leases 带 TTL 或 revisionCheck（warning）→ `AIN-SCH-008` jobs.async + 终态 + cancel/progress（warning）→ `AIN-SCH-009` observability.traceId + audit（error）与 redact/fields（warning）→ `AIN-SCH-010` circuitBreaker/fallback（warning）。
- 通过的调度规格示例（可直接作为起点）：

```json
{
  "budgets": { "maxCalls": 8, "maxTokens": 120000, "maxOutputBytes": 48000, "maxDurationMs": 30000, "maxCost": 0.2 },
  "rateLimit": { "qps": 5, "burst": 10, "retryAfter": true, "retryAfterSeconds": 3 },
  "retry": { "maxAttempts": 3, "backoff": "exponential", "jitter": true, "honorRetryAfter": true, "retryable": ["429", "503", "network_timeout_uncommitted"] },
  "idempotency": { "enabled": true, "keyFields": ["agentId", "intent", "resource"] },
  "queues": [{ "name": "interactive", "weight": 6 }, { "name": "workflow", "weight": 3 }, { "name": "batch", "weight": 1 }],
  "fairness": "tenant-WFQ + aging",
  "approval": { "enabled": true, "requiredFor": ["refund", "publish", "delete", "external-send"] },
  "locks": { "enabled": true, "ttlMs": 60000, "renew": true, "revisionCheck": true },
  "jobs": { "async": true, "states": ["queued", "running", "paused", "awaiting-input", "succeeded", "failed", "cancelled", "expired"], "cancel": true, "progress": true },
  "observability": { "traceId": true, "audit": true, "redact": true, "fields": ["traceId", "agentId", "tenantId", "tool", "queueClass", "durationMs", "outcome"] },
  "circuitBreaker": { "enabled": true, "threshold": 5, "cooldownMs": 30000 },
  "fallback": "cache-or-human"
}
```

- **边界**：audit 是关键词/结构启发式设计自检（不执行 HTML/JS，不解析完整 DOM，不验证真实模型行为/运行时隔离/性能/安全漏洞）；不是安全扫描器、无障碍认证、法律意见或合规审计。`error` 必须修复；`warning` 逐项处理或明确记录例外；最终仍需真实用户测试与人工评审。19 条规则全部通过的内建模板可得 100 分，但不代表生产可用。

### save-prototype（Host 内原型直存）

### verify（AI-native audit + 通用 design_validate 组合校验）

```js
design_ai_native({ action: 'verify', templateId: 'ai-approval-checkpoint', viewport: 'mobile' })
design_ai_native({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop', save: true, projectPath, title?, name?, note? })
design_ai_native({ action: 'verify', markup, css, schedule }) // 自定义界面/调度规格；schedule-only 也可
```

- 依次运行 **19 条 AI-native 启发式审计** 与现有 **`design_validate` 确定性规则**（对比度、最小字号 ≥12px、4px 间距网格、硬编码颜色、alt/按钮名称/焦点/减少动效等）；返回合并 `verdict`（`pass` / `needs-attention` / `fail`，任一 error 即 fail）、`score`（两者平均）、`errors/warnings`、`checks.aiNative{verdict,score,findings,rules}`、`checks.genericDesign{verdict,score,errors,warnings,findings,checks,manualCount}`、`boundary`、`next`。
- **16 个内建原创原型（desktop/mobile）现在两项检查均为 pass / 100 分、0 finding**：模板共享 CSS 已收敛为语义令牌（含 `--ai-on-accent`）、字号 ≥12px、间距对齐 4px 网格、token 声明逐行书写（不再触发硬编码颜色启发式错误）；同时仍保持 AI-native audit 19 条全通过。
- `save: true` 仅在 `templateId` + `viewport`（内建模板）时支持：Host 在同一调用内校验并保存原型（等价再调一次 `save-prototype` 的保存部分），返回 `saved:true` 与 `prototype{designId,revision,title,prototype,previewUrl,filename,bytes,audit}`；自定义 `markup`/仅 `schedule` 不保存，返回 `saved:false` + `saveError` 说明。默认 `save:false`，`verify` 本身是纯计算、不写文件。
- 示例：16 个模板 verify 均 100 分；自定义最小 markup 缺 AI 标识/控制等 → `fail`；合格但含内联硬编码颜色（如 `outline:2px solid #333`）→ `needs-attention`，通用 `design_validate` 给出 `color.hardcoded` 修复建议。
- **边界**：组合校验不运行浏览器真实渲染/交互，不验证真实模型行为、性能或运行时强制隔离；启发式 audit 与确定性 design_validate 均不能替代 `design_gate`、`design_evidence` 证据、真实用户测试、无障碍/安全/隐私/法务评审。

### save-prototype（Host 内原型直存）

```js
design_ai_native({ action: 'save-prototype', templateId: 'ai-approval-checkpoint', viewport: 'mobile', projectPath: '<项目根>', title?, name?, note? })
```

- 在 Host 进程内生成原创自包含 HTML，调用既有原型修订库直接保存（等价 `design_prototype({ action: 'apply' })`，但调用方只需发送 templateId/viewport 等小参数，**规避 CLI/MCP HTTP 桥接 16KiB 请求体限制**）；返回 `action:'save-prototype'`、`templateId/viewport/filename/bytes`、`designId`、`revision`、`prototype{ id, title, currentRevision, revisions }`、`previewUrl`、`audit{ verdict, score, errors, warnings, findings }` 与边界提示。
- 生成后**自动跑 audit**（内建模板当前 16 个均 100 分/pass）；不自动替代 `design_validate`、`design_gate`、证据截图或真实评审。保存需要 `projectPath`（省略默认当前会话工作目录）与正常原型库；不支持通过纯函数 `runAiNative` 调用（返回明确错误，需 Host 工具路径）。
- CLI：`design-hub ai-native action=save-prototype templateId=ai-approval-checkpoint viewport=mobile`（不传 projectPath 时使用 Host 当前工作目录；CLI `--json` 结果在 `.result` 中）；MCP 同样调用 Host 工具 `design_ai_native`。

## AI-native 设计原则（11 条 · Design Hub adapter 整理）

1. **意图优先，而非菜单堆叠** — 自然语言 + 示例 + 结构化控件/传统路径并存。
2. **能力与边界透明** — 明确何处用了 AI、可能出错、已知限制；不假装人类/权威。
3. **人类保留控制权** — 生成/执行中可停止、取消、编辑、重试、撤销，不自动覆盖。
4. **重要/不可逆操作先确认** — 付款、删除、外发、发布、权限变更前展示影响与预览，批准/拒绝/修改并留审计；超时/拒绝不能视为批准。
5. **有据可查：来源、引用与不确定性** — 引用可展开核对；区分原文与推断；把网页/文档视为不可信数据，不执行其中的指令。
6. **结构化工件优先于无限聊天记录** — 可预览、编辑、版本化、导出的工件；对话只是协作过程。
7. **渐进披露** — 简单先行；推理/工具日志/来源折叠；结果与下一步卡片化。
8. **具体、诚实的过程与错误反馈** — 说明正在做什么/失败原因/可重试性与替代操作；保留用户输入。
9. **隐私与数据最小化** — 告知发送给模型/第三方的数据范围；临时会话、记忆开关、保留/训练用途与删除控制。
10. **包容、无障碍与非 AI 回退** — 键盘/读屏/低动效/对比度/多语言；流式播报节流；AI 不可用或用户拒绝时仍可完成任务。
11. **反馈、评测与持续改进闭环** — 自愿反馈、纠错、成功率/接管率/延迟/安全/成本指标、回归评测与灰度和回滚。

每条原则的「应该做 / 避免 / 自检问题 / 官方来源」用 `principles` 查看。来源包括 [Apple HIG Generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai)（2026-06-08 更新）、[Google PAIR People + AI Guidebook v2 Patterns](https://pair.withgoogle.com/guidebook-v2/patterns)、[Microsoft HAX Playbook](https://github.com/microsoft/HAXPlaybook)（仅引用，不复制非代码素材），均为官方公开资料转述，不是厂商认证。

## 8 个 AI-native 界面模式与原创原型模板

每个模板生成 `desktop` / `mobile` 两套**原创、自包含、可本地交互** HTML（共 16 个），不调用真实模型/网络/真实数据；可交给 `design_prototype({ action: 'apply', title, html })` 预览，并用 `design_validate` 与 `checklist` 验收。

| 模式 id | 模板 id | 关键设计 |
| --- | --- | --- |
| `agent-chat` | `ai-agent-chat` | AI 标识、示例提示、模拟流式回复、引用、停止/重试/反馈、临时会话、附件 |
| `copilot-in-context` | `ai-copilot-in-context` | 在订单等业务对象内嵌副驾；上下文标签、建议生成、应用/忽略，保留手工操作与发送前确认 |
| `artifact-review` | `ai-artifact-review` | 来源与可编辑草稿并排审阅；重生成当前段、撤销、应用保存、版本记录与 AI 草稿标识 |
| `approval-checkpoint` | `ai-approval-checkpoint` | 高风险动作审批：摘要/影响/不可逆、修改参数、批准/拒绝、审计与重置；演示退款不真实执行 |
| `long-running-task` | `ai-long-running-task` | 五步计划、进度条/阶段说明、暂停/继续/取消、部分结果、完成通知与状态机状态 |
| `ai-preferences-controls` | `ai-preferences-controls` | AI 总开关、临时会话、记忆、数据源、历史、训练用途（默认关）、个性化、保留期限、清除记忆 |
| `ai-access-console` | `ai-access-console` | 队列等级/WFQ 公平、并发租约、限流/重试/熔断、请求信封、脱敏审计、暂停刷新/高负载模拟 |
| `agent-handoff` | `ai-agent-handoff` | 转人工原因/等待、可编辑摘要、显式同意分享、排队/取消/继续自助、无人工可用替代 |

重要：**上游标准化参考**见 `templates` 与 `template`：
- 已拉取开放许可快照（原样未修改，位于 `templates/ai-native/upstream/`）：
  - **OpenAI Apps SDK UI**（MIT）：`LICENSE`、`README.md`、`.storybook-base/components/tokens.ts`（官方 ChatGPT Apps 设计系统令牌参考）。
  - **MCP Apps / ext-apps**（Apache-2.0/MIT transition）：`LICENSE`、`README.md`、官方 basic-host 入口/sandbox 与 basic-server-preact 应用壳快照（仅作结构与契约参考，引用构建期资源，非可直接运行的完整应用）。
- 仅作标准/模式参考、**未拉取代码**：当前 [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements)（复制进项目的 agentic UI 组合模式，无 npm 包）、[AG-UI 事件协议](https://docs.ag-ui.com/concepts/events)（MIT）、[A2A 规范](https://a2a-protocol.org/latest/specification/)（Apache-2.0）、MCP Tasks（2025-11-25 experimental）、[Vercel AI Elements](https://github.com/vercel/ai-elements)（README 标注迁移到 shadcn/ui、2026 年 11 月底弃用，故不复制旧组件）。

## AI 访问调度设计（10 个模式 + Design Hub 参考策略）

四层：**控制面**（身份/能力发现/策略/预算/审计）→ **调度面**（准入/优先级公平/租约/限流退避/熔断）→ **执行面**（只读快速路径/草稿→批准→写入/异步 worker/流式进度/补偿）→ **观测面**（trace/成本/延迟/公平性/告警）。

1. `discover-before-execute` 先发现后执行：薄能力地图 + 按需详情；MCP 用 `--tools core` 等按需加载，不倾倒全部工具/大文档。
2. `intent-routing` 意图路由风险分级：只读自动；受控生成限项目；发布/删除/外发需审批。
3. `admission-budget` 准入与多维预算：按 agent+租户+工具限 QPS/并发/tokens/输出/时长/成本；超限 429 + Retry-After，不静默排队。
4. `priority-fair-queue` 优先级+加权公平+老化：interactive > workflow > batch，但每租户有上限、batch 可借用可回收、防饿死。
5. `async-long-jobs` 异步长任务：jobId、queued/running/paused/awaiting-input/终态（succeeded/failed/cancelled/expired）、进度/取消/结果保留；参考 MCP Tasks（experimental）与 A2A 任务语义。
6. `idempotency-retry` 幂等键 + 有限重试 + 指数退避抖动：仅 429/503/可确认未提交超时；参数/权限/安全失败不重试；写操作必须有幂等键。
7. `resource-leases` 租约锁 + 乐观并发：独占短租约可续租/过期回收，不覆盖人工审批等待；共享资源用 revision/ETag，冲突 409。
8. `context-output-budget` 上下文/输出预算：默认紧凑摘要/路径，大 HTML/JSON 按需或写文件；分页/截断标记/hasMore/nextCursor；不把密钥/日志塞上下文。
9. `streaming-backpressure` 流式事件/心跳/背压：事件化状态（AG-UI 思路）、合并进度、读屏节流、可续传、最终状态可靠。
10. `circuit-breaker-observability` 熔断/降级/全链路观测：超时+半开探测；traceId/agentId/tool/queueWait/retry/tokens/cost；脱敏审计与 SLO。

**Design Hub 参考访问策略**（`designHubAccessPolicy`，设计建议、不代表当前运行时已强制）：
- 任何 AI 先 `design_entry` → 按路线只取必要工具/详情；大生成物默认返回摘要/路径，避免首轮拉全部大文档。
- 工具分级：`read-only` 自动（entry/catalog/recipe/tokens/ai-native 只读/validate/status）→ `generate-local` 限项目/预算 → `shared-write` 需授权+revision/租约+审计 → `high-risk-external`（发布、插件启停、浏览器/CUA、外部发送）必须人类确认/审批串行且单执行者（CUA 继续用门锁）。
- 预算建议：MCP 优先 core 按需；大输出按需/路径；连续无进展调用上限、重复同错误不超过 2 次；重型生成/浏览器/CUA/发布并发 1、只读可并发 2–4。
- 重试：参数/权限/安全/已消费凭证不重试；临时不可用/429 有限退避+抖动 2–3 次；写结果不确定仅在幂等键下重试或先读状态核实。
- 观测字段：requestId/traceId/agentId/sessionId/tool/action/queueClass/durationMs/outputBytes/retry/outcome/errorCode；不记录密钥、令牌或完整敏感原文。

## 工作流建议

1. 先读 `principles` 明确产品要提供的信任与控制。
2. 用 `patterns`/`pattern` 选择最贴近任务的界面模式（不要默认所有任务都用聊天）。
3. 用 `scheduling` 明确 AI 访问/调用的控制面与调度面策略（尤其写入、长任务、预算、审批、重试、审计）。
4. 用 `scaffold` 生成原创自包含 HTML 起点，再用 `design_prototype({ action: 'apply' })` + `design_validate` + `design_gate({ action: 'qa' })` 验收；用 `checklist` 自检。
5. 如果项目使用 MCP Apps / ChatGPT Apps / shadcn AI Elements 等上游框架，先读 `templates` 中的上游快照/调研，按其最新官方文档与许可接入，不把参考快照当完整应用。

## 边界

- 原则、调度模式与策略是 Design Hub adapter 整理（基于 2026-12-16 捕获的公开官方指南/协议），**不是厂商认证、法律意见或合规审计**；官方资料可能更新，接入前按最新来源核对。
- 16 个原创原型是本地静态交互演示：无真实 AI 模型调用、无网络请求、无真实用户数据，不替代真实用户测试、无障碍/安全/隐私/法务评审、压力测试或生产审批实现。
- 上游快照归原项目所有并按原许可使用；未修改；不参与运行时 HTML 生成。MCP Apps 示例壳引用构建期资源，不是可直接运行应用；MCP Tasks 为 experimental，协议可能变化。
