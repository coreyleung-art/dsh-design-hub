# 用户反馈与闭环模块（design_user_feedback / design-user-feedback）

> 版本：v2.48.0（2026-12-16）· P0 + P1 + P2 全部 12 个模式已交付  
> 模块：Design Hub 第 24 个工具 `design_user_feedback`，第 13 个技能 `design-user-feedback`  
> 边界：设计规范 + 契约参考 + 原创本地原型 + 启发式自检，不是生产 SDK/后端/DDL/客服系统或合规认证。

## 已确认决策

| 项 | 决策 |
|---|---|
| 名称 | `design_user_feedback` / `design-user-feedback` |
| 范围 | **保留 P2 并已交付**（公共反馈板/投票/合并/路线图/更新日志）；P0 7 + P1 4 + P2 1 = 全部 12 模式已完成，不砍范围 |
| 状态 | 沿用四态 `open / processing / fixed / dropped` + `bug/feature` 分叉文案；`needs_info / duplicate_of / planned_release / regression_of` 只做关系/标记 |
| AI/语音 | P1 已交付 AI 草稿与语音反馈采集入口：AI 只出可编辑草稿、规则兜底、永不自动提交；语音仅作反馈采集（按住说话/转写/可编辑草稿/失败改用文字）；**通用语音交互设计后续独立立项出模块/模板** |
| 吸收边界 | **只吸收契约与不变量**；模板为 Design Hub 独立原创，不复制 RFID / activity-schedule-system 的源码、组件、DDL、品牌或数据；P2 不复制 Fider（AGPL-3.0）代码/样式 |

## 交付清单（v2.48.0）

- **12 条原则**：low-friction、clarity-boundary、minimum-required、draft-safety、confirm-before-send、privacy-by-default、evidence-over-description、traceable-closed-loop、merge-with-transparency、human-accountable-ai、accessible-inclusive、measurable-learning。
- **12 个模式**：
  - **P0 7 个**：`feedback-entry`、`feedback-bug-form`、`feedback-feature-form`、`feedback-context-evidence`、`feedback-screenshot-attachments`、`feedback-my-feedback`、`feedback-admin-triage`。
  - **P1 4 个**：`feedback-ai-draft`（AI 草稿 + 语音反馈采集入口）、`feedback-outcome-rating`（结果评价与纠错）、`feedback-ops-insights`（洞察与自动监察）、`feedback-close-loop`（修复验证与回访）。
  - **P2 1 个**：`feedback-public-board`（公共反馈板/投票/合并/路线图/更新日志；独立原创）。
- **原创原型**：**12 个模板 × desktop/mobile = 24 个原创自包含可交互 HTML**。全部仅本地合成演示，无网络/真实后端/真实模型/真实个人信息。P2 新增 `feedback-public-board`：
  - 顶部搜索/查重 → 相似反馈提示（已有类似反馈、支持数）→ 去投票 / 补充我的场景 / 仍然新建（本地表单与发布演示，不落库）。
  - 反馈卡与筛选（全部/待评估/计划中/已上线/已合并）；投票按钮 `aria-pressed` + “投票支持/已投票 · N 人支持”文本；已合并卡保留原帖只读并说明主帖。
  - 合并透明：重复反馈合并到主帖（示例 FB-2026-0072 → FB-2026-0070）；原帖只读保留审计，票数/支持者转移并计入，已告知关注者；不做无说明删除。
  - 路线图：未计划/待评估 → 计划中/进行中 → 已上线 → 不采纳/已关闭（说明原因）。
  - 更新日志：已上线条目关联反馈单并通知投票者/关注者（去重、按偏好、可退订）。
  - 隐私与公平：匿名/实名与登录投票说明；票数显示/隐藏策略；防刷票（账号权重+限流+异常票审核）；不公开 PII，不诱导好评；不复制 Fider AGPL 代码或第三方样式。
  - 移动端安全区、键盘/读屏可用；搜索 input 与新建表单有真实 label、错误 `role=alert`、结果 `role=status`。
- **30 条反馈专项启发式审计**：P0 20 条 + P1 6 条（AI/规则草稿、语音边界、三态口径、逐条标记可选增强、探针/心跳/备份 fail-closed、修复验证/CSAT/重开）+ P2 4 条（查重/去投票/补充/仍然新建；投票 `aria-pressed` + 票数文本 + 登录/匿名；合并透明保留原帖审计/票数转移计入/告知；匿名/防刷票/隐藏显示票数/路线图/更新日志/不公开 PII）。
- **verify**：反馈 audit + 通用 `design_validate`；内建 **24 个**原型均 **pass / 100**。`verify({ save:true })` / `save-prototype` Host 内保存到项目原型修订库。
- **契约参考**：7 个实体、幂等/三层去重/指纹、12 个 FB-* 错误码与客户端动作、15 条不变量、自动监察默认规则/每日扫描、租户/应用隔离检查、保留期、指标口径、API 轮廓。
- **22 项验收清单**：experience / accessibility / privacy / contract / operations / ai / analytics / community。

## 动作（13 个）

`list` · `principles` · `patterns` · `pattern` · `specs` · `contracts` · `templates` · `template` · `scaffold` · `audit` · `verify` · `save-prototype` · `checklist`

```js
design_user_feedback({ action: "list" })
design_user_feedback({ action: "patterns", phase: "P2" })
design_user_feedback({ action: "pattern", id: "feedback-public-board" })
design_user_feedback({ action: "specs", topic: "board" })
design_user_feedback({ action: "contracts", topic: "invariants" })
design_user_feedback({ action: "templates" })
design_user_feedback({ action: "scaffold", templateId: "feedback-public-board", viewport: "desktop" })
design_user_feedback({ action: "scaffold", templateId: "feedback-ai-draft", viewport: "desktop" })
design_user_feedback({ action: "audit", templateId: "feedback-public-board", viewport: "desktop" })
design_user_feedback({ action: "verify", templateId: "feedback-public-board", viewport: "mobile" })
design_user_feedback({ action: "save-prototype", templateId: "feedback-public-board", viewport: "desktop", projectPath })
design_user_feedback({ action: "checklist", group: "community" })
```

全部 12 个模板均可 `scaffold` / `verify` / `save-prototype`；没有待开放的 planned 模板。

## 各阶段关键规范

### P0：入口、表单、证据、追踪、处置

- **入口/边界**：就近低打扰，≤2 次点击到表单；可拖拽/收起/安全区；反馈≠即时客服/投诉；有草稿不抢占。
- **故障/需求表单**：故障必填“发生了什么”，需求必填“想要什么”+影响范围；步骤/期望/绕行/收益/附件可选；示例、字数、错误文本、sticky 提交条；失败保留+复制兜底、重试同幂等键。
- **页面确认/点选/上下文隐私**：是/最近页/点选/跳过；点选高亮不触业务、触屏确认、Esc；只取语义属性，**绝不读取输入值**；URL 去 query/hash；上下文白名单可预览/移除/脱敏。
- **截图标注/附件**：矩形/箭头/文字/4 色/撤销/清空；原图+标注图双保留；上传中禁提交；失败重试；绑定失败主单仍成功；最多 5 个；下载鉴权。
- **我的反馈/通知**：只按 token 主体取本人数据，不传用户名；类型/状态文案分叉；处理说明/时间线/`?focus=` 深链；空与加载失败区分。
- **管理处理台**：故障/需求双视图+待办统计/筛选/列表→详情抽屉；合法下一状态+处理说明；只读账号解释 `feedback:manage`；事件时间线；409 冲突重载不覆盖。
- **四态 + 类型文案**：`open` 待处理/待评估、`processing` 处理中/评估中、`fixed` 已修复/已上线、`dropped` 不处理/不采纳；终态写 `handled_at`，退回清空；除 open 外状态变化通知；通知失败不回滚状态。

### P1：AI 草稿/语音采集、结果评价、洞察监察、修复回访

- **AI 草稿**：显示“AI 草稿”/“规则草稿（ai_fallback=true）”；可逐字编辑、应用/丢掉；LLM 不可用/异常/JSON 不可解析走规则兜底；草稿不落库，**只有用户点击“提交反馈”才建单**；永不自动提交/合并/关闭/改状态。
- **语音反馈（仅采集入口）**：按住说话/松开、合成转写、静音只看文字、打断播报、重开、用转写生成草稿；网关不可用等失败明确提示并可“改用文字反馈”，不假装在听；永不自动落库；**通用语音交互设计另行独立立项**。
- **结果评价**：三态 `全部正确/部分错误/完全错误` + 可选备注为基线，可跳过；逐条错误标记（漏识别/多识别/名称错/数量或价格不符）是**可选增强**；`反馈率 = 已反馈数 ÷ 完成识别总数`（96÷240=40%）；`识别正确率 = 全部正确数 ÷ 已反馈数`（66÷96=68.8%，**不是真实准确率**）；错误类型分布来自备注关键词近似需标注；低样本 `n<5` 不展示个人维度。
- **洞察与自动监察**：指标口径可解释（积压=待处理；解决时长从 `created_at` 起算且口径待业务确认；回归率=回归单÷已解决；自动监察误报由人标记；热度不是唯一优先级）；探针默认 `js_error≥3`、`http_5xx≥1`、`http_403≥3`、`slow_api≥5 且 ≥3000ms`、`auth_401≥5`；每日扫描参考 02:20，promote/regression/cleanup（180 天先送 JSONL 备份成功才删，fail-closed，分批≤500）/heartbeat；只读视角不可手动操作并解释 `feedback:manage`；管理员操作需确认。
- **修复验证与回访**：`已解决 / 还没解决 / 不确定`；已解决可选 CSAT 1–5（可跳过/稍后/不强制、不反复追问）；`CSAT=4–5 分人数÷有效评分人数`、`回收率=有效评分÷送达`；还没解决可重新打开/回归（原终态保留审计、新单关联原单、通知处理人，通知失败不影响状态）；通知偏好可退订回访，不预勾选营销/研究同意。

### P2：公共反馈板、投票、合并、路线图、更新日志

- 发帖前先查重：显示相似反馈与支持数，提供去投票/补充场景/仍然新建；避免重复发帖。
- 投票：原生 `button` + `aria-pressed` + 票数文本（非仅颜色/图形）；说明登录/匿名策略；票数显示或隐藏由产品配置并公开说明；防刷票（账号权重+限流+异常票审核）；不诱导好评/只展示正面。
- 合并：管理员/作者在权限内标记重复 → 主帖；原帖只读保留审计、票数/支持者转移计入主帖、已告知关注者；不公开 PII（姓名/邮箱/公司名除非明确同意）。
- 路线图：未计划/待评估 → 计划中/进行中 → 已上线 → 不采纳/已关闭（说明原因）；更新日志关联反馈单并通知投票者/关注者（去重、按偏好、可退订）。
- 原创实现，不复制 Fider（AGPL-3.0）或任何第三方代码/样式。

## 核心契约（只吸收契约与不变量）

- **幂等 + 三层去重**：同 `eventId/Idempotency-Key` 回放首次结果；同 `(tenant,app,type,fingerprint)` 且 active → `occurrences+1` 合并；旧单终态后同指纹 → 新行 + `regression_of`，优先通知。探针指纹不含 message/计数/时间；手动需求含影响范围；指纹首位 appId、归一化版本化 + 黄金样例。
- **错误**：统一 `{ error: { code, message, retryable, trace_id, details } }`；12 个 `FB-*` 码及客户端动作；区分 401/403/404/409/429/5xx/网络/附件失败/语音不可用；失败 ≠ 空；提交失败保留+复制兜底；附件绑定失败主单仍成功、可重试。
- **15 条不变量**：归因唯一来源、身份唯一来源、失败可区分、口径单点、幂等双键、通知失败不回滚、清理先备份失败不删（fail-closed，分批≤500）、时间用服务端/DB 时钟、人工为最终确认者、跨项目/租户隔离（JWT claims，无默认回退）、索引/RLS 兜底（ENABLE+FORCE、非 owner/superuser、SET LOCAL）、通知用 subject id、指纹含 appId 且不含易变字段、附件最小权限/不公开直链、输入值永不采集。
- **P2 后续工程扩展**：评论线程/关注/@提及、负责人/指派/SLA/标签/自定义字段、按租户导出/保留期/删除界面、通知偏好中心、公共板防刷票后端与审计等作为后续规范/工程扩展项，不在本轮原型生成范围内。

## 审计与验收边界

- `audit` 是关键词/结构启发式，不执行 HTML/JS；`verify` 组合 `design_validate` 确定性规则（对比度、字号、4px 间距、硬编码颜色、alt/按钮名称/焦点、减少动效等）。内建 24 原型双通过/100 是回归基线，不代表真实浏览器交互、无障碍、安全、隐私或合规认证。
- 真实交付仍需 design_prototype/design_evidence/design_gate、真实用户测试与法务/安全/无障碍评审。
- 详细调研与吸收清单见 `docs/user-feedback-research.md`；技能见 `skills/design-user-feedback.md`。外部参考：NN/g、GOV.UK Feedback、W3C WCAG 2.2 SC 4.1.3/3.3.1、ISO 10002/10004、GitHub Issue Forms、Fider（AGPL 仅模式参考）/Canny。
