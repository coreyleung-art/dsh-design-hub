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
design_ai_native({ action: 'checklist', group: 'interface' }) // interface / scheduling / 不传=全部 16 项
```

CLI 示例：`design-hub ai-native action=list`、`design-hub ai-native action=scheduling`、`design-hub ai-native action=scaffold templateId=ai-approval-checkpoint viewport=mobile`。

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
