# 用户反馈与闭环模块（design_user_feedback / design-user-feedback）

> 版本：v2.46.0（2026-12-16）· Phase 1 P0  
> 模块：Design Hub 第 24 个工具 `design_user_feedback`，第 13 个技能 `design-user-feedback`  
> 边界：设计规范 + 契约参考 + 原创本地原型 + 启发式自检，不是生产 SDK/后端/DDL/客服系统或合规认证。

## 已确认决策

| 项 | 决策 |
|---|---|
| 名称 | `design_user_feedback` / `design-user-feedback` |
| 范围 | **保留 P2**（公共反馈板/路线图/更新日志），P0 → P1 → P2 不砍范围 |
| 状态 | 沿用四态 `open / processing / fixed / dropped` + `bug/feature` 分叉文案；`needs_info / duplicate_of / planned_release / regression_of` 只做关系/标记 |
| AI/语音 | AI 草稿与语音反馈纳入（P1）；语音仅作为反馈采集的可选入口（按住说话/转写/可编辑草稿/文字回退）；**通用语音交互设计后续独立立项出模块/模板** |
| 吸收边界 | **只吸收契约与不变量**；模板为 Design Hub 独立原创，不复制 RFID / activity-schedule-system 的源码、组件、DDL、品牌或数据 |

## 交付清单（v2.46.0）

- **12 条原则**：low-friction、clarity-boundary、minimum-required、draft-safety、confirm-before-send、privacy-by-default、evidence-over-description、traceable-closed-loop、merge-with-transparency、human-accountable-ai、accessible-inclusive、measurable-learning。
- **12 个模式**：P0 7 个已提供生成器（`feedback-entry`、`feedback-bug-form`、`feedback-feature-form`、`feedback-context-evidence`、`feedback-screenshot-attachments`、`feedback-my-feedback`、`feedback-admin-triage`）；P1 4 个保留规划（`feedback-ai-draft`、`feedback-outcome-rating`、`feedback-ops-insights`、`feedback-close-loop`）；P2 1 个保留规划（`feedback-public-board`）。
- **P0 原创原型**：7 模板 × desktop/mobile = 14 个自包含交互 HTML；仅本地合成演示，无网络/真实后端/真实模型/真实个人信息。入口可拖拽/安全区/焦点归还；故障/需求表单最少必填/示例/错误文本/sticky 提交/失败保留+复制；页面确认/最近页/点选/白名单上下文/可移除/绝不读 input value；canvas 截图标注（矩形/箭头/文字/4 色/撤销/清空/原图+标注双附件）；我的反馈/类型状态文案/处理说明/时间线/深链 focus；管理处理台/双 Tab/统计/筛选/详情抽屉/合法下一状态/只读权限解释/409 重载。
- **20 条反馈专项审计**：入口边界、可访问名称、表单 label、错误文本、live region、焦点、减少动效、触控目标、草稿保留、不读存储/不发请求、上下文透明、附件隐私、AI 人工确认、类型状态文案、我的反馈时间线/深链、只读权限解释、原创自包含、合成演示、不复制项目源码、失败≠空。
- **verify**：反馈 audit + 通用 `design_validate`；内建 14 个原型均 pass/100。`verify({ save:true })` / `save-prototype` Host 内保存到项目原型修订库。
- **契约参考**：实体、幂等/三层去重/指纹、12 个 FB-* 错误码与客户端动作、15 条不变量、自动监察默认规则/每日扫描、租户/应用隔离检查、保留期、指标口径、API 轮廓。
- **22 项验收清单**：experience / accessibility / privacy / contract / operations / ai / analytics / community。

## 工具动作

`list` · `principles` · `patterns` · `pattern` · `specs` · `contracts` · `templates` · `template` · `scaffold` · `audit` · `verify` · `save-prototype` · `checklist`

```text
design_user_feedback({ action: "list" })
design_user_feedback({ action: "principles" })
design_user_feedback({ action: "patterns", phase: "P0" })
design_user_feedback({ action: "pattern", id: "feedback-bug-form" })
design_user_feedback({ action: "specs", topic: "form" })       // entry/form/context/screenshot/my-feedback/triage/accessibility/ai-voice/outcome/monitor/close-loop/board/states/roles/decisions
design_user_feedback({ action: "contracts", topic: "invariants" }) // entities/dedupe/errors/invariants/autoMonitor/isolationChecklist/retention/metrics/apiOutline
design_user_feedback({ action: "templates" })
design_user_feedback({ action: "scaffold", templateId: "feedback-bug-form", viewport: "desktop" })
design_user_feedback({ action: "audit", templateId: "feedback-bug-form", viewport: "desktop" })
design_user_feedback({ action: "verify", templateId: "feedback-bug-form", viewport: "desktop" })
design_user_feedback({ action: "save-prototype", templateId: "feedback-admin-triage", viewport: "desktop", projectPath })
design_user_feedback({ action: "checklist", group: "privacy" })
```

P1/P2 模板：`template({ id })` 可读取规划详情（`available:false`, `phase`），`scaffold` 会明确返回 planned 未开放；规范/原则/模式/契约/清单已覆盖其设计约束，生成器在后续版本交付。

## 核心契约（只吸收契约与不变量）

- **四态 + 类型文案**：`open` 待处理/待评估；`processing` 处理中/评估中；`fixed` 已修复/已上线；`dropped` 不处理/不采纳。终态写 `handled_at`，退回清空；除 open 外状态变化通知；通知失败不回滚状态；409 冲突（`FB-1409`）重载最新，不覆盖他人更新。
- **幂等 + 三层去重**：同 `eventId/Idempotency-Key` 回放首次结果；同 `(tenant,app,type,fingerprint)` 且 active → `occurrences+1` 合并；旧单终态后同指纹 → 新行 + `regression_of`，优先通知。探针指纹不含 message/计数/时间；手动需求含影响范围；指纹首位 appId、归一化版本化 + 黄金样例。
- **错误**：统一 `{ error: { code, message, retryable, trace_id, details } }`；12 个 `FB-*` 码及客户端动作；区分 401/403/404/409/429/5xx/网络/附件失败/语音不可用；失败 ≠ 空；提交失败保留+复制比兜底；附件绑定失败主单仍成功、可重试。
- **15 条不变量**：归因唯一来源、身份唯一来源、失败可区分、口径单点、幂等双键、通知失败不回滚、清理先备份失败不删（fail-closed，分批≤500）、时间用服务端/DB 时钟、人工为最终确认者、跨项目/租户隔离（JWT claims，无默认回退）、索引/RLS 兜底（ENABLE+FORCE、非 owner/superuser、SET LOCAL）、通知用 subject id、指纹含 appId 且不含易变字段、附件最小权限/不公开直链、输入值永不采集。
- **自动监察默认参考**（可配置，需按业务校准）：探针 5 规则（js_error≥3 / http_5xx≥1 / http_403≥3 / slow_api≥5 且 ≥3000ms / auth_401≥5）；每日 promote（24h ≥3 不同提报人）、regression、cleanup（完结 180 天先备份）、heartbeat。不是行业标准数字。
- **指标**：反馈率、识别正确率=正确÷已反馈（不是真实准确率；低样本保护）、CSAT=4–5 分÷有效评分、MTTR（起算点 TBD 必须标注）、回归率。
- **AI/语音边界**：AI 草稿不落库、可编辑、应用/丢掉、规则兜底 `ai_fallback=true`；不自动提交/合并/关闭/改状态；语音仅反馈采集入口（按住/转写/静音/打断/重开/失败三态/文字回退）；通用语音交互设计另立模块。
- **公共反馈板（P2）**：查重推荐/投票/合并保留票数与审计/路线图（四态映射）/更新日志/匿名与防刷票；**原创实现，不复制 Fider AGPL 代码**。

## 审计与验收边界

- `audit` 是关键词/结构启发式，不执行 HTML/JS；`verify` 组合 `design_validate` 确定性规则（对比度、字号、4px 间距、硬编码颜色、alt/按钮名称/焦点、减少动效等）。内建 14 原型双通过/100 是回归基线，不代表真实浏览器交互、无障碍、安全、隐私或合规认证。
- 真实交付仍需 design_prototype/design_evidence/design_gate、真实用户测试与法务/安全/无障碍评审。
- 详细调研与吸收清单见 `docs/user-feedback-research.md`；技能见 `skills/design-user-feedback.md`。外部参考：NN/g、GOV.UK Feedback、W3C WCAG 2.2 SC 4.1.3/3.3.1、ISO 10002/10004、GitHub Issue Forms、Fider（AGPL 仅模式参考）/Canny。
