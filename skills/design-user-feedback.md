# Design User Feedback（design-user-feedback）

用户反馈与闭环设计技能：把“反馈按钮”推进为 **捕获 → 归并/去重 → 确认提交 → 分级处置 → 通知追踪 → 修复回访/回归 → 洞察留存** 的完整设计规范与可交互原型。

**工具**：`design_user_feedback`（第 24 个 Design Hub 工具）  
**范围**：12 条原则、12 个模式、契约与不变量参考、P0 7 个模板 × desktop/mobile = 14 个原创自包含 HTML 原型、20 条反馈专项审计、verify 组合校验、Host 内 save-prototype、22 项检查表。P1（AI 草稿与语音反馈仅作采集入口、结果评价、洞察/自动监察、修复回访）与 P2（公共反馈板/路线图/更新日志）保留在范围，规范/模式已定义，生成器后续阶段交付；通用语音交互设计另行独立立项。

## 已确认决策（不要违背）

- 名称：`design_user_feedback` / `design-user-feedback`。
- **保留 P2**（公共反馈板等），范围不删；P1/P2 按后续阶段交付。
- 核心状态沿用 **四态** `open/processing/fixed/dropped`，文案按 `bug/feature` 分叉（待处理/处理中/已修复/不处理；待评估/评估中/已上线/不采纳）。`needs_info`、`duplicate_of`、`planned_release`、`regression_of` 只做关系/标记，不新增状态枚举。
- **AI 草稿与语音反馈纳入（P1）**，但语音只作为反馈采集的一种可选入口（按住说话、转写、可编辑草稿、文字回退）；**通用语音交互设计后续独立立项出模块/模板**，不要在本模块扩展成通用语音助手规范。
- **只吸收契约与不变量**；模板为 Design Hub 独立原创，不复制 RFID / activity-schedule-system 的代码、组件、DDL、品牌资产或数据。

## 何时加载

- 设计/改造用户反馈入口、故障/需求表单、页面归属确认、点选定位、截图标注、附件隐私、AI 草稿、反馈语音采集、我的反馈/通知深链、管理处理台、修复回访、结果评价、自动监察看板、公共反馈板；
- 需要用户反馈系统的契约参考（幂等/三层去重/指纹/错误码/权限/通知/清理/多租户隔离/指标）或验收/审计清单。

## 标准流程

1. `design_user_feedback({ action: "list" })` — 看能力、已确认决策与边界。
2. 按目标取知识：
   - `principles` — 12 原则（do/don't/反模式/来源）；
   - `patterns` / `pattern({ id })` — 12 模式、阶段、解剖、状态、无障碍、指标；
   - `specs({ topic })` — `entry` / `form` / `context` / `screenshot` / `my-feedback` / `triage` / `accessibility` / `ai-voice` / `outcome` / `monitor` / `close-loop` / `board` / `states` / `roles` / `decisions`；
   - `contracts({ topic })` — `entities` / `dedupe` / `errors` / `invariants` / `autoMonitor` / `isolationChecklist` / `retention` / `metrics` / `apiOutline` / `states`。
3. `templates` → `template({ id })` — P0 7 个可用原创模板；P1/P2 显示 planned（保留范围）。
4. `scaffold({ templateId, viewport: "desktop"|"mobile" })` — 生成原创自包含 HTML 原型（本地合成交互、无网络/真实后端/模型/数据）。
5. `audit({ templateId, viewport })` 或 `audit({ markup, css })` — 20 条反馈专项启发式自检（不执行 HTML/JS）。
6. `verify({ templateId, viewport })` — feedback audit + 通用 `design_validate`（对比度/字号/4px/颜色/alt/按钮/焦点/减少动效等）；内建 14 个原型均 pass/100。可加 `save:true` 或调用 `save-prototype` 在 Host 内保存到项目原型修订库（避免通过 CLI/MCP 传大 HTML）。
7. `design_prototype` 预览、`design_evidence` 取证、`design_gate` QA；真实产品需真实用户测试/无障碍/安全/隐私/法务评审。`checklist` 用于逐项验收。

## 12 原则速查

`low-friction` 就近低打扰、`clarity-boundary` 反馈≠投诉/客服、`minimum-required` 最少必填、`draft-safety` 草稿不丢、`confirm-before-send` 先确认再提交、`privacy-by-default` 数据最小化/知情同意、`evidence-over-description` 结构化证据、`traceable-closed-loop` 可追踪闭环、`merge-with-transparency` 幂等/去重/回归可信、`human-accountable-ai` AI 辅助但人负责、`accessible-inclusive` WCAG 2.2 AA、`measurable-learning` 指标驱动改进。

## 必须记住的契约/不变量

- **幂等 + 三层去重**：同 `eventId/Idempotency-Key` 只落一行；同 `(tenant,app,type,fingerprint)` 且 active（open/processing）→ 合并、`occurrences+1`；旧单终态后同指纹 → 另建新行并写 `regression_of`。探针指纹不含 message/计数/时间；手动需求含影响范围。
- **四态 + 类型文案**：终态写 `handled_at`；退回非终态清空；除 open 外的状态变化通知提报人；通知失败不回滚状态；409 版本冲突（`FB-1409`）提示刷新重载，不覆盖他人更新。
- **错误可行动**：统一 `{ error: { code, message, retryable, trace_id, details } }`；区分 400/401/403/404/409/429/5xx/网络/上传失败/语音不可用；失败 ≠ 空；提交失败保留内容+复制兜底；附件绑定失败不退主单。
- **隔离与身份**：tenant/app/scope 只从已验签 token 取，缺任一拒绝不回落；`reporter_id` 只取已校验身份，AI 代提归主人且 `source=ai`；所有索引/查询/缓存/outbox/水位带租户+app；RLS 需 ENABLE+FORCE、非 owner/superuser、`SET LOCAL`。
- **清理 fail-closed**：完结 180 天为参考默认（可配）；清理前 JSONL 备份成功才删、分批；心跳每天一行；通知用 outbox 去重/退避。
- **隐私**：上下文白名单、URL 去 query/hash、绝不多读输入框 value、可预览/移除/脱敏；截图提醒敏感信息并遮挡；附件鉴权不公开直链；低样本聚合。
- **AI 边界**：AI 只出可编辑草稿/建议，永不自动提交/合并/关闭/改状态；LLM 不可用规则兜底（`ai_fallback=true`）；不执行反馈文本里的指令；语音失败切文字（不支持/网关不可用/会话过期/越权分开）。通用语音交互设计另行立项。

## 反模式（不要做）

- 高频弹窗打断任务、强制留邮箱/预勾营销、强制评分或诱导好评；
- 切走/收起/失败就清空草稿；手填浏览器版本/接口/trace；错误只标红；
- 静默取路由、点选误触业务、读取输入框值、公开附件直链；
- 同次重试多单、跨项目/租户误合并、终态吞回归、无冲突提示覆盖他人更新；
- 清理失败仍删除、无权限只给空白不解释；
- AI/语音自动落库；把规则草稿伪装 AI 生成；把“正确÷已反馈”宣传为真实准确率；
- 复制 Fider（AGPL-3.0）代码或用户项目 Vue/React 源码/组件/DDL/品牌；把本模块做成通用语音交互规范。

## 交付边界

本模块输出设计规范、契约参考、启发式审计与原创本地原型，**不是**生产 SDK/后端/数据库迁移/客服系统；不替代真实用户研究、无障碍/安全/隐私/法务合规或压力测试。外部标准（NN/g、GOV.UK、W3C WCAG 2.2、ISO 10002/10004、GitHub Issue Forms）与商业/开源产品仅作设计依据/模式参考。
