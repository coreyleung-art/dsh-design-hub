# Design User Feedback（design-user-feedback）

用户反馈与闭环设计技能：把“反馈按钮”推进为 **捕获 → 归并/去重 → 确认提交 → 分级处置 → 通知追踪 → 修复回访/回归 → 洞察留存** 的完整设计规范与可交互原型。

**工具**：`design_user_feedback`（第 24 个 Design Hub 工具，13 个 action）  
**当前版本**：v2.48.0（P0 + P1 + P2）。**范围**：12 条原则、12 个模式、契约与不变量参考、P0 7 + P1 4 + P2 1 共 **12 个模板 × desktop/mobile = 24 个原创自包含 HTML 原型**、**30 条**反馈专项审计、verify 组合校验（内建 24 原型均 pass/100）、Host 内 save-prototype、22 项检查表。**全部 12 个模式已交付**（P2 公共反馈板/投票/合并/路线图/更新日志已开放）；**通用语音交互设计另行独立立项**。

## 已确认决策（不要违背）

- 名称：`design_user_feedback` / `design-user-feedback`。
- **保留 P2 并在 v2.48.0 交付**（公共反馈板等），范围不删；P0+P1+P2 全部 12 个模式已交付。
- 核心状态沿用 **四态** `open/processing/fixed/dropped`，文案按 `bug/feature` 分叉（待处理/处理中/已修复/不处理；待评估/评估中/已上线/不采纳）。`needs_info`、`duplicate_of`、`planned_release`、`regression_of` 只做关系/标记，不新增状态枚举。
- **AI 草稿与语音反馈纳入 P1 并已交付**：AI 只生成可编辑草稿、规则兜底、永不自动提交；语音只作为反馈采集的可选入口（按住说话/转写/静音/打断/重开/失败改用文字）。**通用语音交互设计后续独立立项**，不要在本模块扩展成通用语音助手规范。
- **只吸收契约与不变量**；模板为 Design Hub 独立原创，不复制 RFID / activity-schedule-system 的代码、组件、DDL、品牌资产或数据。

## 何时加载

- 设计/改造用户反馈入口、故障/需求表单、页面归属确认、点选定位、截图标注、附件隐私、AI 草稿、反馈语音采集、我的反馈/通知深链、管理处理台、结果评价/纠错、反馈洞察与自动监察看板、修复回访/CSAT、公共反馈板；
- 需要用户反馈系统的契约参考（幂等/三层去重/指纹/错误码/权限/通知/清理/多租户隔离/指标）或验收/审计清单。

## 标准流程

1. `design_user_feedback({ action: "list" })` — 看能力、已确认决策、版本与边界。
2. 按目标取知识：
   - `principles` — 12 原则（do/don't/反模式/来源）；
   - `patterns` / `pattern({ id })` — 12 模式、阶段、解剖、状态、无障碍、指标；
   - `specs({ topic })` — `entry` / `form` / `context` / `screenshot` / `my-feedback` / `triage` / `accessibility` / `ai-voice` / `outcome` / `monitor` / `close-loop` / `board` / `states` / `roles` / `decisions`；
   - `contracts({ topic })` — `entities` / `dedupe` / `errors` / `invariants` / `autoMonitor` / `isolationChecklist` / `retention` / `metrics` / `apiOutline`。
3. `templates` → `template({ id })` — 全部 12 个可用原创模板（P0 7 + P1 4 + P2 1）。
4. `scaffold({ templateId, viewport: "desktop"|"mobile" })` — 生成原创自包含 HTML 原型（本地合成交互、无网络/真实后端/模型/数据）。
5. `audit({ templateId, viewport })` 或 `audit({ markup, css })` — 30 条反馈专项启发式自检（不执行 HTML/JS）。
6. `verify({ templateId, viewport })` — feedback audit + 通用 `design_validate`（对比度/字号/4px/颜色/alt/按钮/焦点/减少动效等）；内建 24 个原型均 pass/100。可加 `save:true` 或调用 `save-prototype` 在 Host 内保存到项目原型修订库（避免通过 CLI/MCP 传大 HTML）。
7. `design_prototype` 预览、`design_evidence` 取证、`design_gate` QA；真实产品需真实用户测试/无障碍/安全/隐私/法务评审。`checklist` 用于逐项验收。

## 12 个模式速查

**P0 已交付 7 个**：`feedback-entry` 全局入口与菜单、`feedback-bug-form` 故障提报、`feedback-feature-form` 需求提报、`feedback-context-evidence` 页面确认/点选/上下文隐私、`feedback-screenshot-attachments` 截图标注与附件、`feedback-my-feedback` 我的反馈与时间线/深链、`feedback-admin-triage` 反馈处理台/只读权限/409。

**P1 已交付 4 个**：`feedback-ai-draft` AI 草稿与语音反馈采集入口、`feedback-outcome-rating` 结果评价与纠错、`feedback-ops-insights` 反馈洞察与自动监察、`feedback-close-loop` 修复验证与回访/CSAT。

**P2 已交付 1 个**：`feedback-public-board` 公共反馈板/投票/合并/路线图/更新日志（原创，不复制 Fider AGPL 代码）。

## P1 必守边界

- **AI 草稿**：显示“AI 草稿”/“规则草稿（ai_fallback=true）”；可逐字编辑；应用草稿/丢掉；LLM 不可用/异常/JSON 不可解析走规则兜底；草稿不落库；**只有用户点击“提交反馈”才建单**；永不自动提交/合并/关闭/改状态。
- **语音反馈（仅采集入口）**：按住说话/松开、合成转写、静音只看文字、打断播报、重开、用转写生成草稿；网关不可用等失败明确提示并可“改用文字反馈”，不假装在听；永不自动落库；**通用语音交互设计另行独立立项**。不执行反馈文本里的指令；AI 分诊/摘要/重复建议需人审。
- **结果评价**：三态 `全部正确/部分错误/完全错误` + 可选备注为基线，可跳过；逐条错误标记（漏识别/多识别/名称错/数量或价格不符）是**可选增强**；`识别正确率 = 全部正确数 ÷ 已反馈数`（66÷96=68.8%）**不是真实准确率**；错误类型分布来自备注关键词近似需标注；低样本 `n<5` 隐藏个人维度。
- **洞察与自动监察**：指标口径可解释（待处理=积压；解决时长从 `created_at` 起算且口径待确认；回归率=回归单÷已解决；自动监察误报由人标记；热度不是唯一优先级）；探针默认 `js_error≥3`、`http_5xx≥1`、`http_403≥3`、`slow_api≥5 且 ≥3000ms`、`auth_401≥5`；每日扫描参考 02:20，promote/regression/cleanup(180 天先送 JSONL 备份成功才删，fail-closed，分批≤500)/heartbeat；只读视角可看、不可手动操作并解释 `feedback:manage`；管理员操作要确认。
- **修复验证与回访**：`已解决 / 还没解决 / 不确定`；已解决可选 CSAT 1–5（可跳过/稍后/不强制、不反复追问）；`CSAT=4–5 分人数÷有效评分人数`、`回收率=有效评分÷送达`；还没解决可重新打开/回归（原终态保留审计、新单关联原单、通知处理人，通知失败不影响状态）；通知偏好可退订回访，不预勾选营销/研究同意。

## 必须记住的契约/不变量

- **幂等 + 三层去重**：同 `eventId/Idempotency-Key` 只落一行；同 `(tenant,app,type,fingerprint)` 且 active（open/processing）→ 合并、`occurrences+1`；旧单终态后同指纹 → 另建新行并写 `regression_of`。探针指纹不含 message/计数/时间；手动需求含影响范围。
- **四态 + 类型文案**：终态写 `handled_at`；退回非终态清空；除 open 外的状态变化通知提报人；通知失败不回滚状态；409 版本冲突（`FB-1409`）提示刷新重载，不覆盖他人更新。
- **错误可行动**：统一 `{ error: { code, message, retryable, trace_id, details } }`；区分 400/401/403/404/409/429/5xx/网络/上传失败/语音不可用；失败 ≠ 空；提交失败保留内容+复制兜底；附件绑定失败不退主单。
- **隔离与身份**：tenant/app/scope 只从已验签 token 取，缺任一拒绝不回落；`reporter_id` 只取已校验身份，AI 代提归主人且 `source=ai`；所有索引/查询/缓存/outbox/水位带租户+app；RLS 需 ENABLE+FORCE、非 owner/superuser、`SET LOCAL`。
- **清理 fail-closed**：完结 180 天为参考默认（可配）；清理前 JSONL 备份成功才删、分批；心跳每天一行；通知用 outbox 去重/退避。
- **隐私**：上下文白名单、URL 去 query/hash、绝不多读输入框 value、可预览/移除/脱敏；截图提醒敏感信息并遮挡；附件鉴权不公开直链；低样本聚合。

## 反模式（不要做）

- 高频弹窗打断任务、强制留邮箱/预勾营销、强制评分或诱导好评；
- 切走/收起/失败就清空草稿；手填浏览器版本/接口/trace；错误只标红；
- 静默取路由、点选误触业务、读取输入框值、公开附件直链；
- 同次重试多单、跨项目/租户误合并、终态吞回归、无冲突提示覆盖他人更新；
- 清理失败仍删除、无权限只给空白不解释；
- AI/语音自动落库；规则草稿伪装 AI 生成；把“正确÷已反馈”宣传为真实准确率；强制评价/公开低样本个人数据；
- P2 公共反馈板：先查重（相似反馈、去投票、补充场景、仍然新建）；投票 button + `aria-pressed` + 票数文本；登录/匿名与票数显示/隐藏策略可读；合并透明（原帖只读保留审计、票数/支持者转移计入并告知关注者）；路线图四态映射与更新日志；不公开 PII、防刷票、不诱导好评；原创不复制 Fider AGPL 代码。
- 复制 Fider（AGPL-3.0）代码或用户项目 Vue/React 源码/组件/DDL/品牌；把本模块做成通用语音交互规范。

## 交付边界

本模块输出设计规范、契约参考、启发式审计与原创本地原型，**不是**生产 SDK/后端/数据库迁移/客服系统；不替代真实用户研究、无障碍/安全/隐私/法务合规或压力测试。外部标准（NN/g、GOV.UK、W3C WCAG 2.2、ISO 10002/10004、GitHub Issue Forms）与商业/开源产品仅作设计依据/模式参考。
