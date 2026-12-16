# 用户反馈与闭环模块（design_user_feedback / design-user-feedback）

> 版本：v2.47.0（2026-12-16）· Phase 1 P0 + Phase 2 P1  
> 模块：Design Hub 第 24 个工具 `design_user_feedback`，第 13 个技能 `design-user-feedback`  
> 边界：设计规范 + 契约参考 + 原创本地原型 + 启发式自检，不是生产 SDK/后端/DDL/客服系统或合规认证。

## 已确认决策

| 项 | 决策 |
|---|---|
| 名称 | `design_user_feedback` / `design-user-feedback` |
| 范围 | **保留 P2**（公共反馈板/路线图/更新日志）；P0 7 + P1 4 已交付，P2 1 待后续阶段，不砍范围 |
| 状态 | 沿用四态 `open / processing / fixed / dropped` + `bug/feature` 分叉文案；`needs_info / duplicate_of / planned_release / regression_of` 只做关系/标记 |
| AI/语音 | P1 已交付 AI 草稿与语音反馈采集入口：AI 只出可编辑草稿、规则兜底、永不自动提交；语音仅作反馈采集（按住说话/转写/可编辑草稿/失败改用文字）；**通用语音交互设计后续独立立项出模块/模板** |
| 吸收边界 | **只吸收契约与不变量**；模板为 Design Hub 独立原创，不复制 RFID / activity-schedule-system 的源码、组件、DDL、品牌或数据 |

## 交付清单（v2.47.0）

- **12 条原则**：low-friction、clarity-boundary、minimum-required、draft-safety、confirm-before-send、privacy-by-default、evidence-over-description、traceable-closed-loop、merge-with-transparency、human-accountable-ai、accessible-inclusive、measurable-learning。
- **12 个模式**：
  - **P0 7 个**：`feedback-entry`、`feedback-bug-form`、`feedback-feature-form`、`feedback-context-evidence`、`feedback-screenshot-attachments`、`feedback-my-feedback`、`feedback-admin-triage`。
  - **P1 4 个**：`feedback-ai-draft`（AI 草稿 + 语音反馈采集入口）、`feedback-outcome-rating`（结果评价与纠错）、`feedback-ops-insights`（洞察与自动监察）、`feedback-close-loop`（修复验证与回访）。
  - **P2 1 个保留规划**：`feedback-public-board`（公共反馈板/投票/路线图/更新日志；原创、不复制 Fider AGPL 代码）。
- **原创原型**：P0 7 + P1 4 = **11 个模板 × desktop/mobile = 22 个原创自包含可交互 HTML**。全部仅本地合成演示，无网络/真实后端/真实模型/真实个人信息。P1 新增：
  - **`feedback-ai-draft`**：AI 整理草稿卡（建议类型/模块/优先级/标题/场景/期望/验收标准，可逐字编辑）；“应用草稿/丢掉”；无模型时规则兜底并显示 `ai_fallback=true` 的“规则草稿”；只有用户点击“提交反馈”才建单。语音采集入口：按住说话/松开、合成转写、静音只看文字、打断播报、重开、用转写生成草稿、模拟网关不可用时明确“改用文字反馈”；永不自动提交；通用语音交互另行独立立项。
  - **`feedback-outcome-rating`**：三态 `全部正确/部分错误/完全错误` + 可选备注（基线）、跳过、感谢后修改/撤回；可选增强：逐条错误标记（漏识别/多识别/名称错/数量或价格不符）；小看板注明口径与低样本边界。
  - **`feedback-ops-insights`**：指标卡（总量/待处理/处理中/已解决/不处理/解决时长/回归/自动监察/误报标记）、7 日趋势与来源分布、高频/回归、探针 5 规则表、心跳/运行记录、清理备份状态、只读视角与管理员确认操作。
  - **`feedback-close-loop`**：修复通知 → 已解决/还没解决/不确定 → 可选 1–5 CSAT（可跳过/稍后）→ 未解决重开/回归并补充；保留原终态审计、通知失败不影响状态；通知偏好/退订回访。
- **26 条反馈专项启发式审计**：P0 的 20 条 + P1 6 条（AI/规则草稿可编辑与兜底标识、语音仅采集入口且失败改用文字、结果评价三态与正确率口径、逐条标记为可选增强、探针阈值/心跳/备份 fail-closed、修复验证选项/可选 CSAT/重开）。
- **verify**：反馈 audit + 通用 `design_validate`；内建 **22 个**原型均 **pass / 100**。`verify({ save:true })` / `save-prototype` Host 内保存到项目原型修订库。
- **契约参考**：7 个实体、幂等/三层去重/指纹、12 个 FB-* 错误码与客户端动作、15 条不变量、自动监察默认规则/每日扫描、租户/应用隔离检查、保留期、指标口径、API 轮廓。
- **22 项验收清单**：experience / accessibility / privacy / contract / operations / ai / analytics / community。

## 动作（13 个）

`list` · `principles` · `patterns` · `pattern` · `specs` · `contracts` · `templates` · `template` · `scaffold` · `audit` · `verify` · `save-prototype` · `checklist`

```js
design_user_feedback({ action: "list" })
design_user_feedback({ action: "patterns", phase: "P1" })
design_user_feedback({ action: "pattern", id: "feedback-ai-draft" })
design_user_feedback({ action: "specs", topic: "ai-voice" })         // entry/form/context/screenshot/my-feedback/triage/accessibility/ai-voice/outcome/monitor/close-loop/board/states/roles/decisions
design_user_feedback({ action: "contracts", topic: "invariants" })  // entities/dedupe/errors/invariants/autoMonitor/isolationChecklist/retention/metrics/apiOutline
design_user_feedback({ action: "templates" })
design_user_feedback({ action: "scaffold", templateId: "feedback-ai-draft", viewport: "desktop" })
design_user_feedback({ action: "scaffold", templateId: "feedback-outcome-rating", viewport: "mobile" })
design_user_feedback({ action: "scaffold", templateId: "feedback-ops-insights", viewport: "desktop" })
design_user_feedback({ action: "scaffold", templateId: "feedback-close-loop", viewport: "desktop" })
design_user_feedback({ action: "verify", templateId: "feedback-ai-draft", viewport: "desktop" })
design_user_feedback({ action: "save-prototype", templateId: "feedback-ops-insights", viewport: "desktop", projectPath })
design_user_feedback({ action: "checklist", group: "ai" })
```

P2 公共反馈板：`template({ id: "feedback-public-board" })` 可读取规划详情（`available:false`, `phase:"P2"`）；`scaffold` 会明确返回 planned 未开放；规范/模式/契约/清单已覆盖其设计约束，生成器在后续版本交付。

## P1 关键规范与口径

### AI 草稿与语音反馈采集入口

- AI 草稿字段：`suggest_type`、`title`（≤30 字去语气词）、`scenario`、`expected`、`module`、`priority`、`acceptance`（2–4 条）、`ai_fallback`、`model`；**草稿不落库**，用户点击提交才建单。
- **无 LLM/异常/JSON 不可解析** → 规则兜底（关键词判类型/模块/优先级、首句做标题，`ai_fallback=true`），不抛异常给用户；仍可手填。
- AI 只做整理/建议（分类、优先级、摘要、重复候选、情绪），不得自动改状态/合并/关闭/通知用户已修复；不执行反馈文本里的指令；不把 AI 建议当事实。
- 语音仅作反馈采集的可选入口：按住/松手、合成转写、静音（只听文字）、打断、重开、转写生成草稿；**权限拒绝/不支持/网关不可用/会话过期/越权**分别提示并可切文字（示例中“语音网关暂不可用”明确不假装在听）；永不自动落库。通用语音交互/唤醒词/多轮语音助手设计不在本模块，另行独立立项。

### 结果评价与纠错

- 基线：`全部正确 / 部分错误 / 完全错误` + 可选自由文本备注（可跳过/短窗口修改撤回）；**逐条错误标记（漏识别/多识别/名称错/数量或价格不符）是可选增强**，结构化选项优于自由文本关键词近似。
- 指标：`反馈率 = 已反馈数 ÷ 完成识别总数`（示例 96 ÷ 240 = 40%）；`识别正确率 = 全部正确数 ÷ 已反馈数`（示例 66 ÷ 96 = 68.8%，**不是真实准确率**，有自选择偏差与样本口径限制）；错误类型分布（自由文本关键词近似）；低样本 `n<5` 不展示个人维度。

### 洞察与自动监察

- 指标口径：反馈积压=待处理；解决时长从 `created_at` 起算（口径仍需业务确认，界面必须标注）；回归率=回归单÷已解决；自动监察新建 12、人工标记误报 2；结果评价反馈率 40%、正确率 68.8%（正确÷已反馈，非真实准确率）；热度不是唯一优先级。
- 探针规则默认参考（可配置，需按业务校准）：`js_error≥3`、`http_5xx≥1`、`http_403≥3`、`slow_api≥5 且 ≥3000ms`、`auth_401≥5`；每 5 分钟窗口、回看上限 24h、每组≤20、新建时通知≤5 人、长时 AI/解析接口白名单避免假单。
- 每日扫描参考 02:20：`promote`（24h ≥3 不同提报人）、`regression`（终态后同指纹另起新单 `regression_of`）、`cleanup`（完结 180 天、先 JSONL 备份成功才删、分批≤500，失败保留数据 fail-closed）、`heartbeat` 每日一行。
- 管理员可手动巡检/每日扫描（需确认，仅本地模拟）；只读视角可看，不可操作，明确提示需要 `feedback:manage` 权限。

### 修复验证、回访与闭环

- 通知（站内信/邮件按偏好）带单号、处理说明、变更点、更新日志摘要、验证入口；`open` 之外的状态变化才通知；`open` 退回不通知；通知失败不回滚状态。
- 验证三选一：`已解决 / 还没解决 / 不确定`；可补充说明；可“稍后处理”，不强制评分、不反复追问。
- 已解决 → 可选 CSAT 1–5 分（1 很不满意…5 很满意，可跳过）；`CSAT = 4–5 分人数 ÷ 有效评分人数`（示例 84%）；`回收率 = 有效评分 ÷ 送达`（示例 32%）；仅对同意回访的已解决用户开放，低样本聚合。
- 还没解决 → 可重新打开/补充复现：新单 `FB-2026-0052` 回归关联原单 `FB-2026-0042`，**原终态记录保留审计**，无需重复填写全部信息；通知处理人（通知失败不影响状态）。
- 通知偏好：状态变更/修复回访/产品更新（默认未勾选）/免打扰时段；可“退出修复回访”，仍可在“我的反馈”查看状态；不预勾选营销/研究同意。

## 核心契约（只吸收契约与不变量）

- **四态 + 类型文案**：`open` 待处理/待评估；`processing` 处理中/评估中；`fixed` 已修复/已上线；`dropped` 不处理/不采纳。终态写 `handled_at`，退回清空；除 open 外状态变化通知；通知失败不回滚状态；409 冲突（`FB-1409`）重载最新，不覆盖他人更新。
- **幂等 + 三层去重**：同 `eventId/Idempotency-Key` 回放首次结果；同 `(tenant,app,type,fingerprint)` 且 active → `occurrences+1` 合并；旧单终态后同指纹 → 新行 + `regression_of`，优先通知。探针指纹不含 message/计数/时间；手动需求含影响范围；指纹首位 appId、归一化版本化 + 黄金样例。
- **错误**：统一 `{ error: { code, message, retryable, trace_id, details } }`；12 个 `FB-*` 码及客户端动作；区分 401/403/404/409/429/5xx/网络/附件失败/语音不可用；失败 ≠ 空；提交失败保留+复制兜底；附件绑定失败主单仍成功、可重试。
- **15 条不变量**：归因唯一来源、身份唯一来源、失败可区分、口径单点、幂等双键、通知失败不回滚、清理先备份失败不删（fail-closed，分批≤500）、时间用服务端/DB 时钟、人工为最终确认者、跨项目/租户隔离（JWT claims，无默认回退）、索引/RLS 兜底（ENABLE+FORCE、非 owner/superuser、SET LOCAL）、通知用 subject id、指纹含 appId 且不含易变字段、附件最小权限/不公开直链、输入值永不采集。
- **P2 公共反馈板**：查重推荐/投票/合并保留票数与审计/路线图（四态映射）/更新日志/匿名与防刷票；**原创实现，不复制 Fider AGPL 代码**。

## 审计与验收边界

- `audit` 是关键词/结构启发式，不执行 HTML/JS；`verify` 组合 `design_validate` 确定性规则（对比度、字号、4px 间距、硬编码颜色、alt/按钮名称/焦点、减少动效等）。内建 22 原型双通过/100 是回归基线，不代表真实浏览器交互、无障碍、安全、隐私或合规认证。
- 真实交付仍需 design_prototype/design_evidence/design_gate、真实用户测试与法务/安全/无障碍评审。
- 详细调研与吸收清单见 `docs/user-feedback-research.md`；技能见 `skills/design-user-feedback.md`。外部参考：NN/g、GOV.UK Feedback、W3C WCAG 2.2 SC 4.1.3/3.3.1、ISO 10002/10004、GitHub Issue Forms、Fider（AGPL 仅模式参考）/Canny。
