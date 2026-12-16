# 新模块规划（实施基线）：用户反馈与闭环设计规范及原型模板

> **已确认决策（2026-12-16）**：工具名 `design_user_feedback` / 技能 `design-user-feedback`；**保留 P2**；沿用四态 + 类型文案；AI 与语音反馈纳入（语音仅反馈采集入口），**通用语音交互设计后续独立立项**；**只吸收契约与不变量，保持模板独立原创**。实施状态：v2.46.0 已交付 P0；v2.47.0 已交付 P1（AI 草稿与语音反馈采集入口、结果评价、洞察自动监察、修复回访；22 个原创原型、26 条审计）；P2 公共反馈板保留在范围内，生成器后续阶段交付。

- 文档：规划稿 v1.0（2026-12-16）
- 建议工具名：**`design_feedback`**（Design Hub 第 24 个工具）；建议技能：**`design-feedback`**（第 13 个技能）
- 模块显示名：**用户反馈与闭环（User Feedback & Closed Loop）**
- 本阶段交付：**只规划，不改 Design Hub 代码、不发布版本**。已只读调研两个项目并核对公开标准/行业做法；下阶段可按第 12 节路线直接实施。

---

## 0. 执行摘要

用户要的不是“在页面右下角加一个反馈按钮”，而是一套从**用户撞墙瞬间 → 可复现提报 → 自动归并/去重 → 分级处置 → 通知与可追踪 → 修复回访/回归识别 → 洞察与留存**的完整体验与契约。

两个项目已各自跑通一段很扎实的链路，而且产品化文档明确写着“从源项目 RFID 移植，踩过的坑都规避了”：

- **RFID**：全局错误捕获 + 可拖拽悬浮球 + 多视图反馈面板、页面归属确认、点选定位、截图标注、语音反馈、AI 结构化草稿、失败降级复制、“我的反馈”、管理工单台、自动监察 + 每日热度/回归/清理/心跳，以及后续抽出的 **feedback-kit v0.1.0**（配置/指纹/去重/HTTP 客户端/OpenAPI/建表 SQL/错误码/11 条隔离判据）。额外还有“识别正确度反馈”（正确/部分错误/完全错误 + 备注 + 统计）这个很值得复用的**结果评价微反馈**模块。
- **activity-schedule-system**：更收敛的 React/AntD 单抽屉体验（故障/需求分段 + 固定底部提交 + 草稿不丢）、AI 整理草稿 + 无 LLM 时规则兜底、两步式附件 + 越权校验、用户/管理共用的详情抽屉、显式的状态下一动作表、“我的反馈”通知深链、管理台统计与手动探针/每日扫描，以及直接把 workflow 的 feedback-kit 也接进来了。

**调研结论**：没有放之四海而皆准的“用户反馈 UI 标准”，但存在清晰可组合的标准与模式：NN/g 的反馈五原则、GOV.UK 页面反馈组件的可访问性判据与已知问题、W3C WCAG 2.2 的状态消息与错误识别、ISO 10002/10004 的投诉处理与满意度监测框架、GitHub Issue Forms 的结构化表单模式、Fider/Canny 的公共反馈板/投票/查重合并模式。**本模块应做的是“吸收两项目已验证的好用模块 + 用公开标准统一设计语言 + 输出原创、可交互、可审计的原型与契约建议”，而不是搬运某一家实现。**

建议按三阶段落地：**P0 基础收集与处置闭环（7 模式，v2.46）→ P1 AI/洞察/回访增强（4 模式，v2.47）→ P2 公共反馈板与治理进阶（1 模式，v2.48）**。合计 **12 个设计模式 × desktop/mobile = 24 个原创自包含 HTML 原型模板**，外加规范、契约、审计规则与验收清单。

---

## 1. 调研范围与方法

- **内部只读调研**：两个项目未做任何修改。重点读取了反馈相关前端组件、状态/文案工具、类型模型、服务逻辑与已有规划文档；对构建产物、`node_modules`、`target`、`gradle` 等不予读取。未复制任何业务代码、品牌资产、用户数据或备份文件。
- **关键内部资料**：
  - RFID：`doc/20261118_feedback_module_productization/01_用户反馈模块产品化_架构与规格.md`（v1.1，1601 行，PRD + 架构 + 状态机 + 数据/接口 + 验收 + 术语 + ADR）、`02_独立部署方案_数据库迁移与API.md`、`03_独立部署实施步骤.md`、`05_多项目隔离与污染防控.md`、`kit/README.md`、`kit/HANDOVER.md`、`kit/contract/openapi.yaml`、`kit/contract/error-codes.md`、`kit/src/capture.mjs`、`kit/src/index.mjs`；`doc/2026-10-24-语音反馈接入前端问题收集-规划.md`；`doc/20260817_mobile_ux_redesign/07_识别正确度反馈日志需求.md`、`16_识别反馈统计报表需求确认.md`；`frontend/src/components/feedback/*`、`views/admin/FeedbackAdmin.vue`、`views/mobile/MobileFeedback.vue`、`utils/feedbackStatus.mjs`。
  - activity-schedule-system：`frontend/src/components/feedback/*`（`FeedbackHost.tsx`、`FeedbackDetailDrawer.tsx`、`ElementPicker.tsx`、`ScreenshotAnnotator.tsx`）、`frontend/src/pages/feedback/{MyFeedback,FeedbackAdmin}.tsx`、`frontend/src/feedback.config.ts`、`frontend/src/types/feedback.ts`、`frontend/src/utils/feedback.ts`；`backend/app/models/feedback.py`、`schemas/feedback.py`、`services/feedback_service.py`、`feedback_ai.py`、`feedback_scan.py`、`api/endpoints/feedback.py`；`frontend/src/vendor/feedback-kit/*`（RFID kit 的 TypeScript 适配）。
- **外部公开资料**（2026-12-16 核查，均为公开网页摘要/标准说明；仅作设计依据，不复制受限素材）：
  - NN/g《User Feedback: 5 Guidelines》（反馈调查不应打断任务、走合适渠道、简短好填、给用户补充细节的机会）。
  - GOV.UK Publishing Design Guide · Feedback 组件（页面级反馈：有用/没用/报告问题；可访问性判据；已知问题：用户误以为能直接投诉、对留邮箱有顾虑）。
  - W3C WCAG 2.2 AA：SC 4.1.3 Status Messages（状态消息应可被程序化确定；role=status/log/alert 与节流；不要滥用 assertive）；SC 3.3.1 Error Identification（输入错误必须用文本说明哪个字段错、错在哪；关联错误声明与修复建议 SC 3.3.3）。
  - ISO 10002:2018（投诉处理指南：建立以客户为中心、开放反馈的环境，解决投诉并分析改进）与 ISO 10004:2018（顾客满意度监测与测量过程）。可作为治理与闭环框架，**不是认证声明**。
  - GitHub Docs《Syntax for issue forms》：YAML 表单模板（input/textarea/dropdown/checkboxes/upload、必填校验、默认标签/负责人/类型）；页面标注 public preview、可能变化。作为“结构化故障/需求表单与模板化字段”的标准参考。
  - Fider（`getfider/fider`，AGPL-3.0，开源反馈收集/投票平台，~4.7k stars）：公开板、投票、重复合并、路线图；**仅作为模式参考，禁止把 AGPL 代码复制进 Design Hub**。
  - Canny 官方定价/功能页：feedback portal、board、changelog、AI 查重与分类、隐私控制（匿名板、隐藏票数、私有评论等）作为商业产品基准；不复制代码/素材。
  - GetStream《In-App Surveys: A Comprehensive Playbook》：应用内调研时机/形式（含标注式截图调查），作为行业参考，不作为标准。
- **证据边界**：官方标准/设计系统与内部实施事实分开引用；未实际运行两个项目、未登录其环境、未做真机/性能压测。计划中的阈值/状态均建议作为“模块默认建议”，不代表两项目现网必须改；接入方可以按自身实际核对。

---

## 2. 两项目“好用的模块”吸收清单

### 2.1 吸收原则

1. **吸收模式与契约，不直接拷贝实现**：保留好用的交互、边界处理与领域规则；原型仍是 Design Hub 原创自包含 HTML/CSS/JS，不绑定 Vue/Element Plus 或 React/AntD。
2. **合并共识为默认规范**：两项目重叠且已验证的做法 → 模块默认规范；只在一方存在但高价值的做法 → 标为推荐/可选能力，并注明来源与条件。
3. **规避已知坑**：产品化文档记录的八条硬约束、四条隔离红线、GOV.UK 的已知误解、语音/截图的隐私风险等直接写入设计规则与审计规则。

### 2.2 RFID 可吸收模块

| # | 已验证做法（源码/文档证据） | 为什么好用 / 价值 | 吸收进新模块的方式 |
|---|---|---|---|
| R1 | **全局错误捕获 → 候选卡片 → 用户确认提交**：axios/Vue/window.onerror/unhandledrejection/业务失败被捕获；30s 指纹去重；队列上限 20；反馈自身接口失败不成环；失败可复制完整/精简信息（三级剪贴板降级） | 把“已经发生但用户说不清”的失败直接变成可复现证据；失败不丢内容 | 作为 `feedback-bug-form` 的“自动预填 + 候选问题”设计与 `feedback-ops-insights` 的探针数据源；把“失败保留/复制降级”写成核心审计规则 |
| R2 | **可拖拽悬浮球 + 角标（>9 显示 9+）+ 多视图面板**：menu/list/page-confirm/bug-confirm/bug-form/feature/voice/mine；表单用 `v-show` 常驻，切走再回来草稿/附件不丢；新错误自动弹开要给草稿视图让路 | 就近、低打扰；草稿保护是用户反复反馈后的修复，属于硬需求 | `feedback-entry` + 各表单模板；规范“≤2 次点击到表单、Esc/收起不丢草稿、手动收起后新错误只加角标” |
| R3 | **先问“是不是这一页”再做故障/需求确认**：当前页/最近 5 个页面/去页面上点一下/不指定页面直接反馈；实时路由优先 | 解决“离开页面再反馈就记错页面”的归因错误 | `feedback-context-evidence` 主场景；写入归因规范与“页面必须可见可改”规则 |
| R4 | **点选定位 ElementPicker**：高亮层 `pointer-events:none`，捕获阶段拦截 pointer/click/dblclick/submit 防误触业务；触屏先高亮再确认；输入框只取 placeholder/aria-label/title 等，**绝不读 value**；Esc 取消 | 把“就是这个按钮”变成可定位坐标+语义；不误触、不窥探输入 | `feedback-context-evidence`；写入隐私红线与可访问性规范（键盘/触屏都可选，不用 hover-only） |
| R5 | **截图标注 ScreenshotAnnotator**：矩形/箭头/文字、4 色、撤销/清空；保留**原图 + 标注图**两份；支持选文件、拖拽、Ctrl+V 粘贴、截屏（可用时）；画布归一化坐标、按原始像素导出；压缩 2048/0.82；上传进度/失败明确、可重试；上传中禁提交 | 处理人一眼看懂“哪里错”；原图可核对，标注可读；移动端网络可用 | `feedback-screenshot-annotate`；规范标注工具、附件流、失败与权限边界 |
| R6 | **故障/需求表单字段设计**：故障=发生了什么（必填）/操作步骤（可选）/期望结果（可选）+附件+自动上下文；需求=想要什么（必填）/现在怎么做（绕行）/影响范围（只有我/我们店/全公司）/期望收益（可选）+附件；页面行常驻可改 | 字段最少化 + 需求价值/影响范围结构化，便于排序 | 两个表单模板 + `specs` 的字段字典；保留受影响范围作为需求指纹因子 |
| R7 | **语音反馈 VoiceFeedback**：管理员灰度；按住说话/松手指令、实时转写滚动、可静音/打断/重开、状态机（handshake/ready/listening/thinking/speaking/closed/failed）、AI 追问、生成草稿回填表单；失败三态（不支持/服务不可用/会话不存在/越权）；**永不直接落库** | 一线不会打字时的低门槛通道；把人当最终确认者 | `feedback-ai-draft` 的语音可选章节与 `specs/contracts`；建议不默认全量开放，强调环境能力探测与文字回退 |
| R8 | **AI 把口语整理成结构化草稿**：title/scenario/expected/module/priority/acceptance + suggestType；草稿不落库、可整段修改；`ai_fallback` 显式标识 | 降低“写不清”的摩擦，同时不强制结构化字段 | `feedback-ai-draft` + AI 草稿字段规范；同样作为反馈“AI 辅助但人负责”原则来源 |
| R9 | **我的反馈 + 通知闭环**：GET /mine 只按 token 身份过滤；类型/状态筛选、分页加载更多；展开看处理说明/我的补充/编号/处理时间/最近出现；自动监察/回归标记；状态变更站内信深链 `?focus=<id>`；退回 open 不发通知；通知失败不回滚状态 | 回答“我提的问题有人管吗”；不重复打扰，业务与通知解耦 | `feedback-my-feedback` + `feedback-close-loop`；规范通知去重、语义与深链聚焦高亮 |
| R10 | **管理工单台**：故障工单/需求池双视图+待处理/待评估计数；状态/关键词筛选（只匹配 message/page_title/page_path，不匹配 detail）；open→processing→其他 排序；列显隐/顺序/宽度自定义且操作列固定；详情抽屉含编号、频次、页面/接口/HTTP/错误码、trace 跳转、会话、来源、规则、提交/处理人、首次/最近、回归自、用户描述/补充/处理说明/完整文本/上下文；只读账号有明确无权限解释 | 处理人高效复现、排序、看到频次与回归；权限解释友好 | `feedback-admin-triage`；将列设置作为 P1 增强、非 MVP 必须 |
| R11 | **产品化 feedback-kit 契约**：`createFeedback`/`reportError`/`client`；`appId` 必填并进指纹/样式作用域 `data-fb-app`；`getToken/getPage/getSubject` 可注入；30s 去重窗口；OpenAPI 12 端点（tickets/mine/detail/status/events/stats/telemetry/rules/scan-runs/health 等）；统一错误体 `{error:{code,message,retryable,trace_id,details}}`；建表 `fb_ticket/fb_ticket_event/fb_scan_run/fb_telemetry_event/fb_notification_outbox/fb_rule_config`；11 条隔离判据 | 跨项目复用不会串台；契约稳定、可换语言/UI；错误可行动 | `contracts` 动作的“数据模型 / 错误分类 / 隔离不变量 / 接入判断”蓝本；不直接打包进新模块（新模块是设计规范与原型，不是新 SDK） |
| R12 | **八条硬约束、四条红线**（见产品化文档）：归因 traceId 来自响应头、reporter_id 只来自已校验身份、失败≠空、口径单点、幂等双键、通知失败不回滚、清理先备份失败不删、时间只用数据库时钟/NOW；租户/应用只信 token、指纹含 appId、不跨库查、通知用 subject id | 都是生产踩坑后的不变量，决定数据可信与安全 | 写入 `contracts`、`specs` 的“不可妥协清单”和 `audit`/`checklist` 的治理条目 |
| R13 | **自动监察 + 每日扫描**：5 条探针规则（js_error≥3、http_5xx≥1、http_403≥3、slow_api≥5 且慢阈值 3000ms、auth_401≥5）；水位回看最多 24h、每 5 分钟、每组≤20、每单最多通知 5 人、只新建时通知；每日 promote（近 24h ≥3 不同提报人）、regression（终态后同指纹再出现另起新行并写 `regression_of`）、cleanup（完结 180 天、先备份 JSONL 成功才删、分批≤500）、heartbeat；规则/阈值在 `RULE_CODES`、`feedback_scan_run`；长时 AI/解析接口白名单避免假单 | 不依赖用户主动就能发现共性问题、识别回归、知道是否真的在跑；清理 fail-closed 防止不可恢复丢数据 | `feedback-ops-insights` 展示设计（探针/热度/回归/清理/心跳）；`contracts` 的监察规则与不变量；阈值标为默认建议、可配置需评估 |
| R14 | **结果评价微反馈**（识别正确度）：识别完成页/结果动作区提供三态（全部正确 correct / 部分错误 partial / 完全错误 wrong）+ 可选备注；统计识别总数/已反馈/反馈率、三态分布、识别正确率=正确÷已反馈、错误类型分布（当前对备注做关键词近似分类）、按日/按人趋势；早期需求还讨论过逐条错误标记（wrong_item_codes，本期列为可选增强而非已落地基线） | 对 AI/识别输出就地评价与纠错，比事后大表单更高频、更贴近任务；指标口径可解释（明确是“已反馈样本中正确占比”而非真实准确率） | 新增 `feedback-outcome-rating` 模式（P1）；基线保留三态+备注+指标看板；把“逐条标注错/漏/多”作为可选增强并在规范中标注结构化选项优于自由文本关键词 |
| R15 | **多项目隔离规范**（`05_多项目隔离与污染防控.md`）：token claims、唯一索引全带 `(tenant_id, app_id, …)`、指纹首位 appId、水位/outbox/配额分片、RLS + FORCE + 非 owner/superuser + `SET LOCAL`；通知去重/缓存键带租户；租户定制走 adapter，核心状态机不开放 | 解决跨项目静默合并（最高危 P3）与读越权；多项目复用必需 | `contracts` 的多租户/接入隔离规范；原型管理台增加“租户/应用”选择器与隔离说明（只做设计表达，不实现后端） |

### 2.3 activity-schedule-system 额外/演进可吸收点

| # | 已验证做法（源码证据） | 价值 | 吸收方式 |
|---|---|---|---|
| A1 | **单抽屉 FeedbackHost**：故障/需求 Segmented；当前角色/场景提示语；AI 整理、点选页面元素、添加截图、附件（最多 5 个，支持 image/pdf/txt/csv/xlsx/docx）；草稿切换类型/开关不丢；提交固定在底部不随长表单滚走；面板展示“自动附带的定位信息（不会采集输入框内容）”、页面/视口/版本/最近接口/点选元素预览 | 比 RFID 7 视图更易实现和理解；上下文化预览增强知情 | `feedback-bug-form`/`feedback-feature-form` 的抽屉式结构、固定提交条与上下文预览区；保留移动端适配 |
| A2 | **AI 整理作为按钮而非强制步骤**：`aiDraft(text,type)`；草稿卡展示 suggest_type/module/priority/ai_fallback 标签、title/scenario/expected/acceptance；“用这份草稿/丢掉”；失败提示“可直接手动填写”；不落库；**无 LLM 凭据/异常/JSON 不可解析 → 规则兜底**（关键词判类型/模块/优先级，首句做标题，`ai_fallback=true`） | 可解释、可拒绝、无外部依赖也可用；不把 AI 当阻塞 | `feedback-ai-draft` 的核心交互；规则兜底和用户确认写入规范与审计 |
| A3 | **用户/管理共用 FeedbackDetailDrawer**：状态标签、类型标签、自动监察/回归/频次标签；详情字段；用户说明/补充/附件；canManage 时才出现“处理”区 + 处理说明；按 `NEXT_ACTIONS` 显式列出可到达状态按钮（open→processing/fixed/dropped；processing→fixed/dropped/open；fixed/dropped→open）；更新成功提示“已更新为…”；只读用户看不到管理区 | 状态可发现、操作有意图；一个组件两种角色，减少漂移 | `feedback-my-feedback` 与 `feedback-admin-triage` 共用详情时间线设计；状态按钮带确认/影响说明 |
| A4 | **MyFeedback 通知深链**：`?focus=<id>` 自动打开对应详情抽屉；类型/状态/关键词查询；空态引导；分页；`FeedbackAdmin`：类型 tab 带待处理/待评估计数、状态/关键词筛选、统计 tags、管理员才显示“立即巡检/每日扫描”、刷新；后端 `list_feedback` 按 `open→processing→其他` 再按 `last_seen_at desc` | 通知可落地；处理人一眼看到积压 | 两个页面模板；将“通知→我的反馈定位→详情→状态/说明”串成验收旅程 |
| A5 | **后端三层去重 + 乐观锁字段**：①同 id/eventId 幂等；②同 type+fingerprint 且 Active → occurrences+1、刷新 last_seen_at；③终态后同指纹另起新行并写 regression_of；`UserFeedback.version` 预留乐观锁（契约 if_version → 409 FB-1409）；`set_status` 对非 open 状态入队通知，不阻塞状态更新 | 并发/重试下不重复、不吞回归、可做一致的状态更新 | `contracts` 的幂等/合并/状态流转/通知不变量；前端状态操作设计“保存后重新载入最新/409 冲突提示” |
| A6 | **两步式附件与权限**：上传返回 id → 提交时带 attachmentIds 并兜底二次 bind；只能绑本人上传且未绑定附件；下载走鉴权接口，附件跟随工单可见性；前端上传中禁提交；失败只给 attachError 不回滚工单 | 附件失败不毁主单，权限明确 | `feedback-screenshot-annotate` 的上传状态与错误规范；`contracts` 的附件可见性/绑定规则 |
| A7 | **角色/操作权限与配置**：`_VIEW=feedback:read`、`_MANAGE=feedback:manage`；创建登录即可；语音/探针/日扫为可选模块；提交不设额外权限（“发现了问题却反馈不了比不反馈更糟”，产品化默认 `submit.requiresPermission=false`）；配置开关 `FEEDBACK_ENABLED` 等 | 提报尽可能开放，管理受控；模块可裁剪 | 权限矩阵与默认配置建议写入 `specs/contracts`；管理界面按权限显示/解释 |
| A8 | **风格与本地化**：状态文案按类型分叉、色 tag + 文本双编码；自动监察单只显示必要信息，管理端可区分来源；AI 与人工内容用标签区分；中文界面用词直白（“报故障/提需求/用这份草稿/丢掉”） | 降低理解成本；避免颜色作为唯一信息 | 写入文案风格指南/术语表（统一“提报人/处理人/归因/追踪号/自动监察/回归/热度”，延续产品化术语讨论） |

### 2.4 两项目均未覆盖 / 需要新设计的缺口

- 提交前的**相似反馈搜索与查重建议**（只在管理侧/每日扫描去重，用户端没有“已有人提过，去投票/补充”）。
- **公开反馈板 / 投票 / 路线图 / 更新日志**（Fider/Canny 模式）与贡献者可见的 merge 透明说明。
- **修复后回访 / 用户确认是否真的修好 / CSAT / 重新打开** 的闭环界面（现有只有状态与通知）。
- **指派/负责人、SLA、标签、评论线程、内部备注与对用户公开回复的区分**（产品化文档列 P2 或明确当前无负责人模型）。
- **用户端通知中心及偏好设置**（现只有站内信深链与自动通知；缺“哪些事件通知我/邮件/IM 偏好/退订”）。
- **分析看板**（反馈量、来源、状态积压、首次响应/解决时长、回归率、反馈率/正确率、主题趋势、公平性；产品化文档提到 MTTR/误报率待定，均未成界面）。
- **完整 WCAG 2.2 AA 证据**：已有键盘/触控/aria-label/focus 意识，但缺逐组件 WCAG 判据、强制系统测试、读屏实测；部分旧代码字号 11–12px、颜色硬编码、焦点样式不统一。
- **多语言/暗色/减少动效**：仍以中文单语、浅色为主；原型模板应默认覆盖 light/dark、zh-CN（留 i18n 键位）、reduced-motion。
- **隐私与留存操作界面**：反馈记录/附件保留、用户查看/删除/导出请求、截图敏感信息遮罩/告警没有完整产品化交互。
- **AI 自动分诊/摘要/重复候选**：两项目有 AI 草稿与规则探针，但未见“AI 建议分类/优先级/重复候选 + 人工确认”的 UI 模式；可作为 P1 设计增强（必须人审、不得自动关闭）。

---

## 3. 外部标准与行业做法提炼（设计依据）

| 来源 | 关键事实 | 对本模块的启示 |
|---|---|---|
| [NN/g · User Feedback: 5 Guidelines](https://www.nngroup.com/videos/user-feedback/) | 反馈调查不要打断任务；走合适渠道；简短易填；给用户机会补充细节 | 就近入口不自动弹窗打断；先低门槛选择/短输入，可选补充细节；不要频繁 nagging |
| [GOV.UK Publishing Design Guide · Feedback](https://design-guide.publishing.service.gov.uk/components/feedback/) | 页面底部反馈组件：有用/没用/报告问题，条件式展开邮箱或“你在做什么/哪里出错”；可访问性判据覆盖无 JS、仅样式/无样式、键盘、触控、焦点可见、标签关联、链接文本有意义。已知问题：用户误解为向政府投诉的渠道；对留邮箱有疑虑 | 把“反馈”与“投诉/求助/紧急人工”明确区分并给出路标；邮箱/联系方式可选并说明用途与隐私；核心反馈流程尽量渐进增强、可键盘/触屏操作、标签/焦点/错误文本完整 |
| [W3C WCAG 2.2 Understanding SC 4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) | 状态消息（成功/结果/等待/进度/错误存在）应通过 role/属性可程序化确定，无需抢焦点；示例 role=status、role=alert、role=log、进度条；不要滥用 assertive、避免读屏过吵 | 提交成功/失败、上传进度、状态变更、AI 整理完成等用节流的 `role=status`/`aria-live=polite`；仅在需要立即注意的错误使用 alert；焦点管理与播报分开设计 |
| [W3C WCAG 2.2 Understanding SC 3.3.1 Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html) | 检测到输入错误时必须用文本说明哪个输入项错、错在哪；建议同时给出修正方法（SC 3.3.3）；错误可用文本+颜色/图像多线索，不强制特定位置 | 表单必填/长度/格式/附件错误逐字段文本说明并关联控件；错误摘要可跳转；不只用红框/颜色；保留输入值 |
| [ISO 10002:2018](https://www.iso.org/standard/10002) / [ISO 10004:2018](https://www.iso.org/standard/71582.html) | 投诉处理指南（开放反馈、解决投诉、分析改进）与顾客满意度监测测量框架（趋势报告等） | 把“反馈→处置→通知→回访→改进”作为治理流程；定义指标与趋势；不宣称认证 |
| [GitHub Docs · Syntax for issue forms](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms) | YAML 表单定义（textarea/input/dropdown/checkboxes/upload 等）：必填校验、占位、描述、默认标签/负责人/类型；表单结果转为 issue 正文可由用户编辑；页面标注 public preview 可能变化 | 结构化字段的“模板化”做法可吸收为 feedback form schema（故障/需求模板）；必填仅放定位所需的最少字段；表单字段说明/占位/错误文案统一规范 |
| [Fider（AGPL-3.0）](https://github.com/getfider/fider) / [Canny](https://canny.io/pricing) | Fider：开源反馈板、投票、重复合并、路线图（AGPL-3.0，代码不可直接并入）；Canny：boards、changelog、AI deduplication/triage、隐私控制（匿名板/隐藏票数/私有评论等） | 公共反馈板应支持搜索/相似推荐/合并保留票数/透明状态；隐私/匿名/票数展示是产品决策；**不复制 AGPL 代码**，只进行模式综合并输出原创原型 |
| [GetStream · In-App Surveys Playbook](https://getstream.io/blog/in-app-surveys/)（行业参考） | 应用内调研形式包括互动组件、截图/标注式调查；中性提问；避免让调研难用；NPS 可识别推荐者/被动者/贬损者 | 评价/调研应就地、短小、中立措辞、可跳过；CSAT/NPS 是可选增强，不与核心反馈工单混为一谈 |

**结论**：采用“规范分层”而不是把某一家当标准——(1) 可访问性/错误/状态以 WCAG 2.2 AA 为底线；(2) 反馈收集交互吸收 GOV.UK/NN/g 的克制、低打扰与边界清晰；(3) 结构化表单参考 Issue Forms；(4) 公共板/投票/合并参考 Fider/Canny 模式；(5) 投诉/回访治理参考 ISO 10000 家族；(6) 二项目已验证的本地化、归因取证、离线降级、AI 兜底与隔离契约作为“领域默认规范”。

---

## 4. 模块定位与边界

**是**：
- 一个面向所有访问 Design Hub 的 AI 的**用户反馈与闭环设计规范模块**：原则、角色/状态、字段与文案、上下文取证与隐私、AI 辅助边界、管理台/分析/自动监察/回访规范、数据接口契约建议、检查表与审计。
- 12 个模式对应的 **desktop/mobile 原创自包含可交互 HTML 原型模板**（合计 24 个生成结果；分阶段交付），可用于 `design_prototype` 预览、`design_ai_native verify`/`design_validate` 验收与 `save-prototype` 直存。
- 一个 **feedback audit/verify** 流程：反馈专项启发式规则 + 现有通用 `design_validate`，对所有内建原型要求双通过/100；不替代真实用户测试/法务/安全认证。

**不是**：
- 不是开箱即用的反馈 SaaS/工单后端/客服聊天系统或 CRM；不替代用户自己的产品后端、鉴权、附件对象存储、消息推送与数据库。
- 不是可直接复制进生产项目的 SDK（两项目已有 feedback-kit；新模块以设计规范、契约参考与原始 HTML 原型为主；如未来要提供参考 SDK，另立工程任务与许可审查）。
- 不自动向真实 API/模型发送数据、不调用真实语音/LLM/网络；原型全部本地合成演示，不处理真实个人信息。
- 不把公共反馈板/投票/CSAT 强加给每个产品：按场景可选（内部 B2B 工具可能只需“故障/需求 + 我的反馈 + 管理台”）。

---

## 5. 角色、状态与主旅程

### 5.1 角色与权限（默认建议；可配置）

| 角色 | 能做什么 | 不能/边界 |
|---|---|---|
| 提报人 Reporter（任何已登录用户，含 AI 代理主人） | 提交故障/需求/评价；查看“我的反馈”（只返回本人数据）；看处理说明与通知；补充附件/备注（是否可追加评论为 P1） | 不传用户名筛选；不读他人反馈/附件；不能改状态；**提交不设额外权限码**（默认 `submit.requiresPermission=false`，除非合规要求） |
| 处理人 Handler（`feedback:read` + `feedback:manage`，具体码可配） | 查看全部列表/统计/详情/归因上下文；写处理说明；推进状态；查看事件时间线 | 只读账号可看不可改，需明确解释“推进状态需要 feedback:manage”；管理员操作留审计 |
| 运维/管理员 Ops/Admin | 规则阈值、探针/每日扫描手动触发、清理/备份/导出、租户配置 | 高风险操作二次确认；不暴露其他租户；不查看无关敏感数据 |
| AI Agent | 通过 MCP/工具代主人提报、查自己的、管理侧允许的操作；`source=ai` 记录来源；上报仍归主人身份 | 不继承全局万能权限；语音/实时媒体端点不暴露给 AI；不能绕过人工审批/权限；不自动关闭/合并 |
| 系统 Probe | 从行为事件自动建单 `source=probe`、rule_code；写心跳/水位；通知相关人 | 不写用户文案/不冒充人工；通知仅新建时发送；阈值/白名单防假单 |

### 5.2 核心状态机（吸收两项目的四态契约，不扩展核心枚举）

- `open`（bug: 待处理；feature: 待评估）
- `processing`（bug: 处理中；feature: 评估中）
- `fixed`（bug: 已修复；feature: 已上线）——终态，写 `handled_at`
- `dropped`（bug: 不处理；feature: 不采纳）——终态，写 `handled_at`

**建议转移（结合 activity 的显式动作表 + 产品化文档）**：
- `open → processing | fixed | dropped`
- `processing → fixed | dropped | open`
- `fixed → open`（重新打开/回归排查）或 `fixed → processing`（复现排查）；`dropped → open | processing`（重新评估）
- 退回非终态必须清空 `handled_at`；终态写 `handled_at`；除 `open` 外的状态变化通知提报人；通知失败不回滚状态。
- **不新增核心状态枚举**。“需要补充信息 / 计划排期 / 重复”建议用**关联字段/标记**表达：`needs_info`（待补充信息，不改变状态机）、`duplicate_of`（合并到主单，保留原单审计与跟随者/票数）、`planned_release`（需求计划版本）、`regression_of`（同指纹指向旧终态单，新单从 `open` 开始）。这样兼容旧数据/AI 工具契约，也避免状态爆炸。
- 状态标签按 `type` 分叉，且状态、来源（人工/自动监察/AI）、回归、频次都用 **文本 + 颜色** 双编码；状态文案/规则短名/指纹/错误码/时钟只允许一处产出（单一事实源）。

### 5.3 四条主数据流与用户旅程

1. **自动捕获流**：运行失败/业务失败 → 归因（页面/接口/HTTP/错误码/traceId/session）→ 生成候选卡片（appId+稳定字段指纹、30s 去重、队列上限）→ 用户补一句/截图 → 确认提交 → 幂等落库/合并/回归。
2. **主动提报流**：入口（悬浮球/页面底部反馈/内置触发）→ 选择故障/需求/评价 → 页面归属确认（是/最近页/点选/跳过）→ 可选 AI 整理/语音 → 填最少字段 + 附件/上下文预览 → 提交 → 反馈成功态（单号/合并次数/后续去“我的反馈”）。
3. **监察流**：行为事件 → 规则探针（5 规则，按阈值）→ 同指纹合并或自动建单 → 热度 promote/回归 regression → 通知处理人/受影响用户（≤5）→ 水位/心跳。
4. **处置与闭环流**：处理人查看频次/归因 → 推进状态 + 说明 → 通知深链 → “我的反馈”看进度 → 修复/上线 → 用户验证/CSAT 回访 → 未修好可重开/回归扫描识别 → 分析看板复盘 → 完结 180 天后备份清理（fail-closed）。

---

## 6. 模块设计原则（12 条）

| id | 原则 | 核心规则 | 反模式 |
|---|---|---|---|
| `low-friction` | 就近、低打扰、2 次点击到表单 | 全局入口可拖拽/可收起；不自动频繁打扰；先选择类型再做最少填写；支持语音/截图等低门槛输入 | 强制弹窗调研打断任务、把表单藏三层菜单、必填二十个字段 |
| `clarity-boundary` | 反馈 ≠ 投诉 ≠ 急求助 ≠ 客服 | 明确告诉用户“这是产品反馈，不是即时客服”；紧急/账号封禁/付款申诉给出专门渠道；给出响应预期但不虚假承诺 | 用户以为提交了投诉单/会马上有人回复；把反馈提交当做客服工单 |
| `minimum-required` | 最少必填，渐进补充 | 故障必填“发生了什么”；需求必填“想要什么”；步骤/期望/绕行/收益/图片均选填；字段有示例与字数提示 | 要求用户填复现环境/浏览器版本/日志（应自动带）、把选填当必填 |
| `draft-safety` | 草稿、附件、输入永不因导航丢失 | 切换类型/页面确认/子视图/收起/重开保留草稿与附件（v-show 式常驻或持久化草稿）；提交失败保留输入，自动降级复制全文 | 切页/误关即清空；失败只弹“提交失败”且内容丢失 |
| `confirm-before-send` | 先确认归属与内容，再提交 | 页面归属确认（是/最近页/点选/跳过）；自动上下文可见可移除；AI 整理结果先预览再“应用”；用户点击提交才真正落库 | 静默记录错误页面；AI/语音自动提交；用户看不到收集了什么 |
| `privacy-by-default` | 数据最小化、知情同意、可撤回 | 只采定位白名单；**绝不读输入框 value**；URL 去 query/hash；字段截断；上下文预览/脱敏；截图标敏感信息提醒；邮箱/联系方式可选并解释用途；保留期/删除/导出规则 | 采集全部 cookie/本地存储/输入内容；默认把截图上传公开桶；强制留邮箱；暗黑模式预勾选营销 |
| `evidence-over-description` | 用结构化证据降低表达成本 | 页面/接口/HTTP/错误码/traceId/session/视口/最近操作（语义标签）/点选元素/截图原图+标注；traceId 只来自响应头；点选不触业务；截图原始像素坐标一致 | 让用户手抄错误码、只存一句“用不了”；点选误触跳转；标注后原图丢失 |
| `traceable-closed-loop` | 每一条反馈都能看到下文 | 唯一单号/状态历史时间线/处理说明；通知深链 `?focus=<id>` 定位；修复/上线通知；用户可验证“是否修好”与重开；回归自动关联旧单 | 提完没有下文；状态只黑盒变化；关单没有说明；修好后又坏没人知道 |
| `merge-with-transparency` | 幂等、去重与回归必须可信且不误伤 | `eventId` 幂等；三层去重（幂等→active 同指纹 occurrences+1→terminal 新单 regression）；指纹按 appId 隔离且不包含会变的描述/计数；手动指纹纳入类型/影响范围；用户看到“合并到同类问题，共 N 次反馈”；自动监察只新建时通知 | 同一次重试建多单；跨项目同页面误合并；终态单吞掉回归；静默把不同诉求合并 |
| `human-accountable-ai` | AI 辅助但人负责，无 AI 也可用 | AI 只整理草稿/建议分类/重复候选/摘要；永不自动提交/合并/关闭；`ai_fallback` 可见；提示词防注入、最小上下文、敏感字段脱敏；模型/规则失败可继续手填 | AI 失败表单不可用；把模型建议当最终状态；自动按模型判断关闭工单 |
| `accessible-inclusive` | WCAG 2.2 AA + 无障碍/多语言可用 | 键盘可完成全流程；标签关联/错误文本/焦点管理/`role=status` 节流/不滥用 alert；触控≥44px（原型≥40px 且优先 44）；支持减少动效/200% 缩放/中文+可翻译键；无 JS 时核心文字反馈可读/可操作（渐进增强） | 仅图标按钮无名称、仅颜色表状态、弹窗无焦点返回、读屏每字播报、错误无文本 |
| `measurable-learning` | 反馈成为产品资产，用指标驱动改进 | 统计反馈量/类型分布/处理中/已解决/不处理；频次与热度；结果反馈率与正确率/错误类型；首次响应/解决时长、回归率、误报率、CSAT；趋势与按模块/来源；隐私阈值与匿名聚合 | 只看“收了多少条”；把热度当唯一优先级；没有可解释指标或全量导出泄露隐私 |

---

## 7. 设计规范（逐模块）

> 下面规范为 Design Hub 原创原型与 `specs` 动作的内容蓝本。尺寸/令牌建议遵循现有 `design_ai_native` 已验证基线：自包含 HTML/CSS/JS、light/dark、≥12px、4px 间距网格、语义令牌、:focus-visible、prefers-reduced-motion、无网络请求。

### 7.1 全局入口与导航（`feedback-entry`，P0）

- **桌面**：右下角悬浮球（可拖拽、位置 localStorage 记忆、带未处理错误角标 >9 显示 `9+`，可收起）；`aria-label` 在角标存在时读作“问题反馈，N 条待处理”；`aria-expanded` 表示面板状态；键盘 Enter/Space 可开；Esc 收起并把焦点还给触发按钮；**不自动抢焦点/不自动展开打断任务**（手动收起后新错误只加角标；有草稿的视图不让新错误抢占）。
- **移动**：悬浮球或底部安全区之上固定入口，建议 `env(safe-area-inset-bottom)`；也可用底部 Sheet（≤560px 宽度抽屉全宽）；触控目标≥44px；输入时键盘不遮挡提交条。
- **面板/抽屉**：单抽屉优先（activity 演进更易理解）；内部步骤切换不销毁表单（draft 持久化）。标题+关闭按钮（可点区域≥44px）；“我的反馈”入口在面板顶部或主菜单，**任意屏幕尺寸都有**（RFID 修复了仅窄屏才显示的缺陷）。
- **菜单/入口卡**：遇到故障（打不开/报错/数据不对）；提需求（新能力/改流程）；可选“结果评价”就地入口；“我提过的”（显示当前反馈进度）；紧急/账号安全/人工客服链接单独列或说明，避免误解为投诉渠道。
- **状态**：closed → 收起回球；open → 显示菜单；loading 骨架；无权限/不可用有说明；离线/失败不静默。

### 7.2 故障提报表单（`feedback-bug-form`，P0）

| 字段/区域 | 规则 |
|---|---|
| 页面归属 | 常驻显示“页面：标题 · path + 改”；先确认当前页/最近页/点选/跳过；用户确认优先于自动检测 |
| 自动定位信息 | 接口/HTTP/错误码/traceId/时间等有值才显示；可复制；用户可移除/编辑文本（不应强迫） |
| 发生了什么（必填） | textarea，建议上限 300–4000 字符（原型 300 演示实际建议 4000 保留）；示例占位“点「导出」没反应，页面一直转圈”；字数统计；输入错误逐字段文本提示并 aria-describedby |
| 操作步骤（可选） | textarea 上限 200–2000；示例带箭头步骤 |
| 期望结果（可选） | textarea；说明“应该发生什么” |
| 附件（可选） | 最多 5 个（可配置）；图片/PDF/文本/表格/文档；上传中状态、失败可重试；截图/标注入口；支持拖拽/Ctrl+V；见 7.5 |
| 提交 | sticky 底部；未上传完成/空必填禁用提交并说明原因；提交中 loading + disabled；成功后显示单号与“已有 N 人遇到/合并到同类问题/回归优先跟进”；失败保留内容 + 可复制 + 原因（401 重新登录/403 权限/网络/5xx）；不在提交失败时继续生成新错误卡 |
| 上下文预览 | “自动附带定位信息（不采集输入框内容）”；页面/视口/版本/最近接口/点选元素；可展开收起；提交前可查看/移除 |

### 7.3 需求提报表单（`feedback-feature-form`，P0）

- **想要什么（必填）**：一句诉求，示例；上限 300–4000。
- **现在怎么做 / 绕行办法（可选）**：说明当前痛点与成本（时间/错误）。
- **影响范围（必填/默认“只有我”）**：分段控件 “只有我 / 我们店/团队 / 全公司”；影响范围进需求指纹（同一句诉求不同范围不合并）；说明排序参考影响与频次、不承诺排期。
- **期望收益（可选）**：时间节省/准确性/体验；示例。
- **页面归属/附件/上下文**：同故障表单但可更轻；附件可选（参考图）。
- **提交反馈文案**：提交进需求池，说明会按影响与频次评估；失败保留 + 复制；成功后单号/“已收到，后续在‘我的反馈’可看评估状态”。

### 7.4 页面归属确认、点选定位与上下文隐私（`feedback-context-evidence`，P0）

- **页面确认**：以当前实时路由为准（不要等异步路由环）；“是，就在这一页（默认主按钮）/ 不是（展开最近 5 页，去重 & 不含当前）/ 说不清，让我点一下 / 不指定页面，直接反馈 / 返回”。记住用户确认的页面用于提交与文案。
- **点选定位**：面板可收起为顶部提示条“点击要反馈的位置 · Esc 取消”；高亮框 `pointer-events:none` 不挡弹窗/下拉；document 捕获阶段拦截 pointerdown/click/dblclick/submit 并 preventDefault 防误触；触屏先高亮再“确认选中”；Esc 取消；只取标签名/role/aria-label/placeholder/name/文本(≤60字)/归一化坐标；**绝不读 input/textarea 的 value**；生成人话定位“页面 › 区域 › 元素文案”；也提供键盘/下拉选择可定位元素作为无障碍替代（不强迫鼠标点选）。
- **上下文白名单**：route/page_title/UA/platform/language/timezone/viewport/screen/app_version/session_id/recent_apis(≤12)/recent_actions(≤10 语义标签)；排除反馈与日志自身 URL 噪声；URL 去 query/hash；异常清洗空白/截断/占位替换；`client_context` 入库白名单/限长（建议 ≤8000 字符，产品化规范）。
- **隐私预览**：在表单里明示“自动附带定位信息”并显示将提交的字段；“编辑/移除”单项；敏感信息（令牌/邮箱/订单号出现在 URL 或截图）给出脱敏提示；不在原型中真实采集；真实产品提交前需告知用途/保留期/联系与删除渠道；提交即同意的事实仅在清晰告知后成立。

### 7.5 截图标注与附件（`feedback-screenshot-annotate`，P0）

- **来源**：选文件、拖拽、Ctrl+V 粘贴、可用时浏览器截屏/粘贴按钮；剪贴板权限不可用时按钮不出现只保留粘贴，并给步骤提示；截图失败/无图有明确 error 文案。
- **标注工具**：矩形、箭头、文字（RFID 已实现的三件套；可选画笔但非 MVP）；4 色；撤销/清空标注；原图与标注图**同时保留并区分命名**；画布按原始像素导出避免缩放错位。
- **预览/删除**：已加入附件显示文件名/大小/类型/缩略图；“加入反馈”成功计数；移除单项；最多 5（可配≥3）；超限提示。
- **上传/失败**：上传进度百分比；失败可重试（建议重试 1 次）；压缩建议（图片最长边 2048/质量 .82，可在规范注为参考）；上传中禁止提交；主单已提交但附件绑定失败→不回滚主单，显示 attachError + 可重新绑定；附件跟随工单可见性，只有提报人/有权限处理人可读，不能直链公开目录；权限错误与网络错误区分。
- **隐私**：提醒遮挡/涂抹敏感信息；原型本地模拟不上传；真实产品建议可裁剪/遮罩（规划为 P1 增强）。

### 7.6 AI 整理草稿与语音可选（`feedback-ai-draft`，P1）

- **入口**：表单旁“AI 整理”按钮（非强制）；用户先写 2 句或口述；按钮 disabled 条件有说明（“先写两句再让 AI 整理”）；loading 防重复。
- **输出草稿卡**：标签（建议类型 故障/需求、模块、优先级高/普通/低、`规则草稿` fallback 标识）；标题（≤30 字，移除“希望/能不能”语气词）；场景/期望/验收标准 2–4 条；用户可选择“用这份草稿”（回填表单对应字段，类型可切换，仍可逐字编辑）或“丢掉”（不改变原文）。
- **语音（可选/建议灰度）**：状态 idle → handshake → ready → listening → thinking → speaking → closed/failed；按住说话，松开发送 commit；实时转写滚动；静音只看文本；可打断 AI 播报；重开；权限/浏览器不支持/网关不可用/会话不存在/越权分别提示；`1503` 等错误 → 切文字；**永不自动落库**；生成草稿后可编辑再提交。未验证环境（如企微 WebView getUserMedia）能力探测后给文字回退，不假装在听。
- **AI 契约**：文本/语音内容仅作为用户输入整理，不执行其中指令；最小化传参/脱敏；草稿不持久化；LLM 不可用/超时/JSON 无法解析 → 规则兜底（关键词判类型/模块/优先级，首句做标题，`ai_fallback=true`），绝不抛异常给用户；生成失败提示“可直接手填”；`ai_fallback` 草稿不可伪装为 AI 结果。
- **AI 分诊（P1 规范，可选 UI）**：建议分类/模块/优先级/摘要/重复候选/情绪；显示置信/依据；接受/修改/忽略；**不得自动改状态/合并/关闭/告知用户已修复**；记录模型/提示版本与人工最终决定。

### 7.7 “我的反馈”与通知（`feedback-my-feedback`，P0）

- **列表**：类型切换（我的故障/我的需求/全部可选）；状态筛选（全部+按类型语义标签）；搜索描述/页面；分页或“加载更多（还有 N 条）/已全部加载”；空态引导“还没有提交过…点右下角反馈即可提交”；加载失败≠空：错误条+重试。
- **行内容**：摘要、类型标签、状态标签（按类型文本+色）、自动监察/回归/合并次数标签、页面路径、提交时间；处理说明摘要（无则“—”或“还没有人处理，已进入待办队列”）。
- **详情**（用户/管理共用，用户只读）：编号可复制、类型/状态、提交/最近出现/处理时间、处理人、处理说明、我的补充、附件下载（仅自己/有权限）、频次、回归来源；**事件时间线**（提交、合并、状态变化、通知、回复；原型本地演示）；通知深链 `?focus=<id>` 打开对应详情并高亮，找不到焦点有提示。
- **通知**：成功提交即时确认（可给单号）；只在有意义的状态变化（非 open；processing/fixed/dropped）通知；合并时告诉用户“已合并，已有 N 人遇到”但不重复骚扰；通知失败不回滚状态、我的反馈可兜底；P1 加偏好（事件类型/渠道/免打扰/退订）与已读/未读中心。

### 7.8 管理处理台（`feedback-admin-triage`，P0）

- **页头**：标题“用户反馈处理台”、说明频次逻辑、刷新；管理员才显示“立即巡检/每日扫描”（高风险手动触发需确认或说明）；租户/应用标签（多项目时）。
- **双视图**：故障（待处理 N）/需求（待评估 N）带总数与待办数；统计 tags：待处理/处理中/已完成/不处理 + 共 N 条（按类型取语义）；数据为空、加载失败、无权限三态区分。
- **筛选/排序**：状态下拉、关键词搜索（说明只匹配 message/page_title/page_path，不搜上下文避免命中追踪号）、刷新/重置；默认状态优先 open→processing→其他，再按 last_seen_at desc；分页 20/页（上限 100，超限说明）；列显隐/顺序可选（P1 增强）。
- **列表列**：摘要+页面/接口/HTTP/错误码；标签（自动监察、回归、×频次、AI 来源）；状态；提报人+来源；最近出现；操作“详情/处理”。
- **详情抽屉**：编号/状态/类型/频次/页面/接口/HTTP/错误码/追踪号（可复制+“看这条请求”跳转说明）/会话/提交人+角色/来源/规则短名/首次/最近/处理人/处理时间/回归自；用户描述、补充、处理说明、完整反馈文本（可复制）、结构化上下文（折叠、脱敏）、附件预览/下载（鉴权）、事件时间线（谁何时旧→新）。
- **处理区**：写处理说明（≤200–2000；会随状态通知提报人）；只列出 `NEXT_ACTIONS` 允许的状态按钮，按类型语义文案（标记为「已修复/已上线/不处理/不采纳/处理中/评估中/待处理/待评估」）；终态/不采纳等需二次确认或说明原因（建议必填简短理由）；提交后刷新列表并提示具体新状态；只读账号隐藏处理区并明确“推进状态需要 feedback:manage 权限”，不是莫名禁用。
- **轮询/并发**：写状态后重新载入；如服务端返回 409 版本冲突，提示“已被他人更新，已加载最新”，不能静默覆盖（沿用产品化契约 `if_version` → FB-1409）。
- **多租户**：管理员只能看到自己的 tenant+app；切换只作为 UI 展示，实际过滤在服务端从 token 取；不提供跨租户全局视图（平台运营走独立只读视图设计，非原型演示范围）。

### 7.9 结果评价与纠错（`feedback-outcome-rating`，P1）

> 吸收 RFID 识别正确度反馈（`price_list_feedback`：当前已实现三态 correct/partial/wrong + comment；统计反馈率、识别正确率=正确÷已反馈、三态分布、错误类型（备注关键词近似分类）、按日/按人分布；逐条错误标记为早期需求中讨论的可选增强，不冒充已落地）。

- **触发**：识别/生成/推荐完成后就地嵌入结果卡片下方，或结果页轻量条；不打断主任务、可关闭；不默认展开长调研。
- **三态（单选、文本+图形双编码）**：`全部正确` / `部分错误` / `完全错误`（或“不符合预期”）；中性措辞、无诱导；允许跳过。
- **备注与可选增强**：选择部分/完全错误后可展开可选备注（基线，自由文本；提示可写名称错/漏识别/数量或价格不符）；**逐条错误标记（错/漏/多识别）是推荐的可选增强**：逐条勾选或下拉原因（漏识别/多识别/识别错/格式/其他），属于结构化选项，应优于仅依赖自由文本关键词近似分类；提交后即时感谢，短窗口内可修改/撤回。
- **指标口径**：`反馈率 = 已反馈数 ÷ 完成识别总数`；`识别正确率 = 全部正确数 ÷ 已反馈数`（明确不等同真实准确率，存在自选择偏差）；按错误类型/条目/人员/时间分布；样本少时做匿名聚合阈值（如 n<5 不展示个人维度）。
- **管理看板**：反馈率、三态分布、错误类型 Top、按日趋势、按模块/人员（权限受限）；空态/低样本说明；导出需权限与脱敏。
- **无障碍**：radio group 语义、状态用文字、备注标签、提交反馈 `role=status`；移动端大触控目标。

### 7.10 反馈洞察与自动监察（`feedback-ops-insights`，P1）

- **顶部指标卡**：总反馈（近 7/30 天）、待处理、处理中、已解决/上线、不处理；反馈处理率、首次响应时长（若启用）、解决时长、回归数/回归率、合并次数/去重重合度、自动监察新增、误报率（人工标记）、AI 草稿使用/采纳率；每个指标带口径 tooltip/定义，不虚构行业基准。
- **图表/列表（原型用 CSS 柱条/ SVG，避免外部库）**：按类型/状态积压、来源分布（manual/AI/probe/auto capture）、模块/关键词主题 Top（注明文本主题规则/AI 标签需人审）、频次 Top 问题（occurrences≥阈值）、回归列表、24h/30 天趋势。
- **自动监察控制台**：规则表（js_error/http_5xx/http_403/slow_api/auth_401：阈值、窗口、状态、最近命中、受影响人数/次数）；探针/每日扫描运行记录（run_date/kind/fingerprint/feedback_id/affected_users/occurrences/detail）；心跳最近时间；“立即巡检/每日扫描”手动按钮（管理员、二次确认、loading、结果显示新建/合并/清理数）；清理状态（备份目录/最近备份/成功删除数/失败保留原因）；告警/健康灯。
- **规范要点**：只读看板不直接改单；指标可追溯口径；低样本/隐私阈值；不把 AI 情绪/主题当事实；误报可由处理人标记回流规则改进；自动监察规则阈值与长时接口白名单在规范中列默认值并注明需按业务调；清理先备份 fail-closed 作为验收不变量。
- **设计表达**：desktop 多栏 dashboard；mobile 卡片流 + 关键指标优先 + 表格横向滚动/折叠；所有图表颜色非唯一编码，提供数值/文字摘要。

### 7.11 修复验证、回访与闭环（`feedback-close-loop`，P1）

- **修复通知**：状态变为 fixed/已上线时发送站内信/邮件（按偏好），标题具体（“你反馈的『导出失败』已修复/已上线”），含单号、处理说明、变更点、可回复/验证按钮、更新日志链接（如适用）。
- **修复确认页/卡片**：在“我的反馈”详情展开“是否已解决？”；三选一：`已解决` / `还没解决` / `不确定`，可补充说明/截图；“还没解决”可一键“重新打开/补充复现”（规则：创建/重开新单或回归关联，保留审计；不直接改旧终态数据）；“已解决”后可跟一个可选 1–5 星/五个表情（中性文本，原型用 1–5 数字按钮或清晰文本标签），可跳过；不强制、不反复追问。
- **CSAT/回访口径**：CSAT = 满意（4–5 分）÷ 有效评分人数；回收率 = 有效评分 ÷ 送达；只对已解决/已上线且明确同意的用户；免打扰/退订；只做产品改进，不做营销；样本少时汇总。
- **状态与通知**：用户回复“还没解决”触发重开/回归与处理人通知；通知失败不影响状态；用户无需再次填全部信息（复用历史草稿/上下文/附件）。
- **无障碍**：评分按钮可用键盘、当前选中状态 aria-checked/pressed、无需 hover；提交后 `role=status`；不自动弹窗打断任务（NN/g）。

### 7.12 公共反馈板与路线图（`feedback-public-board`，P2 可选）

> 参考 Fider（AGPL-3.0，不复制代码）与 Canny 公开板/查重/路线图/changelog 模式；仅在产品需要社区/公开投票时启用。

- **提交前查重**：输入标题/描述时即时显示相似反馈（公开状态/同租户范围）；“已有类似反馈：去投票/补充我的场景”或“仍要新建”；避免重复发帖；优先把投票加到合并主单（votes 保留/累加）。
- **反馈卡**：标题、状态（按类型语义）、投票数/按钮（登录/实名/匿名策略由产品决定）、分类/标签、官方回复标记、最近更新；可排序（热门/趋势/最新）；搜索与筛选。
- **合并/重复**：管理员或作者在权限内标记 duplicate → 指向主单；跟随者与新投票转移；保留原帖只读记录与审计；对用户显示“已合并至…，你的支持已计入”。
- **路线图/更新日志**：planned / in progress / done（与四态映射：open/待评估→未计划，processing/评估中→进行中，fixed/已上线→已完成，dropped/不采纳→关闭不实现并说明原因）；发布更新日志自动关联已上线条目并通知投票者（去重/按偏好）。
- **隐私/公平**：显示或隐藏票数（可配置）；匿名/实名策略告知；防刷票（账号权重/速率）；不诱导五星好评或只展示正面；不公开 PII/公司名除非同意；管理端审计合并/隐藏/删除操作。
- **无障碍/响应式**：投票按钮 `aria-pressed`、票数文本、合并关系可被读屏读取；移动端列表→卡片、详情可分享。

---

## 8. 数据、接口与隔离契约（`contracts` 动作蓝本）

### 8.1 核心实体（建议命名；与产品化 kit/activity 模型对齐，不直接限制接入方）

| 实体 | 关键字段 | 说明 |
|---|---|---|
| `feedback_ticket`（工单/反馈） | `id`(eventId/UUID 字符串), `tenant_id`, `app_id`, `version`, `type`(bug/feature), `status`(open/processing/fixed/dropped), `source`, `fingerprint`, `page_path/title`, `message`, `user_note`, `detail`, `api_method/url`, `http_status`, `error_code`, `trace_id`, `session_id`, `client_context`, `occurrences`, `reporter_id/name/role`, `handler`, `handled_at`, `handle_note`, `regression_of`, `rule_code`, `created_at`, `updated_at`, `last_seen_at`；扩展建议 `duplicate_of`, `needs_info`, `planned_release`, `tags/assignee`(P2) | 唯一事实源；同表支持故障/需求/自动监察；旧四状态兼容 |
| `feedback_event`（状态审计） | `id`, `ticket_id`, `actor_id/type`, `kind`(created/merged/status_changed/comment/merged_into/regression_linked), `from_status`, `to_status`, `note`, `created_at` | 详情时间线、谁何时改了什么；管理操作审计 |
| `attachment` | `id`, `doc_type`, `doc_id`, `file_name`, `stored_key`, `file_size`, `mime_type`, `uploaded_by`, `kind`(original/annotated/other), `created_at` | 两步式上传/绑定；只允许本人绑定未绑定附件；下载鉴权；建议对象存储；记录原图/标注图关系 |
| `notification_outbox` | `id`, `tenant_id`, `ticket_id`, `recipient_subject_id`, `template`, `payload`, `state`(pending/sent/failed), `attempts`, `next_attempt_at`, `dedupe_key`, `created_at` | 通知与业务解耦；按 ticket+template(+tenant)去重；退避重试；失败不回滚业务；用户偏好/退订 |
| `feedback_scan_run` | `run_date`, `kind`(probe/promote/regression/cleanup/heartbeat), `fingerprint`, `feedback_id`, `affected_users`, `occurrences`, `detail`, `created_at`；唯一 `(run_date,kind,fingerprint)`（心跳/水位用 `''` 占位） | 幂等台账、心跳凭证、清理审计 |
| `telemetry_event`（可选） | `tenant_id`, `app_id`, `route`, `target`, `error_code`, `session_id`, `ts`, `kind`, ... | 自动监察输入；按租户/应用分片；行为日志保留期（参考 90 天）；去噪/白名单 |
| `rule_config`（可选） | `tenant_id`, `app_id`, `rule_code`, `threshold`, `window`, `enabled`, `notify`, `version`, `updated_by/at` | 规则阈值可配置 + 审计；默认值见 7.10 / 自动监察规范；配置变更需评估判据 |

### 8.2 幂等、归并与指纹（不可变口径）

1. **幂等键**：`Idempotency-Key` 或 `event_id`（提交时客户端生成 UUID 并在重试/双击中复用；同键 24h 内回放首次响应，返回 `idempotent_replay=true`/`duplicate=true`）。前端短时去重（10–30s）只是防连点，不替代服务端幂等。
2. **三层去重**（create ticket）：①同 id 幂等 → 回原结果；②同 `(tenant,app,type,fingerprint)` 且存在 `open/processing` → 该单 `occurrences += 1`、刷新 `last_seen_at`、必要时补全字段，`merged=true`；③同指纹旧单已 `fixed/dropped` → 不累加，另建新行（可由扫描或即时逻辑写 `regression_of` 指向最近完结单），`regression=true`，通知优先。
3. **指纹**：`appId` 必须在第一位/参与命名空间；自动监察用稳定字段（`rule | page | normalized_api | status | error_skeleton`，**不含 message/计数/时间**）；手动故障可含 `type/page/api/status/code/normalized 描述`（不把随机数/UUID 等带入）；手动需求含影响范围（`only_me/team/company`）；归一化顺序保持版本化 + 黄金样例；跨项目/跨租户绝不碰撞；改算法必须全量重算历史或写迁移。
4. **并发控制**：状态/说明更新带 `if_version`/version 乐观锁；冲突 409 `FB-1409` 返回当前版本/最新状态，提示刷新，不静默覆盖。
5. **通知**：业务提交后异步 outbox；按 `ticket_id+template(+tenant)` 去重；退避重试；发送回执（不以内部 sent 状态当外部送达）；`open` 退回不通知；用户退订/偏好遵守；通知失败只记录，不回滚/不返回 500。

### 8.3 错误与降级分类（吸收 kit 错误码；UI 需可区分）

- 统一错误体：`{ error: { code, message, retryable, trace_id, details } }`。
- `FB-1001` 400 参数非法（不重试，修正输入）；`FB-1002` 400 必填缺失；`FB-1101` 401 未认证（重新登录）；`FB-1115` 403 语音会话不属于当前账号；`FB-1403` 403 缺 tenant/app/scope（检查 token，不回退默认）；`FB-1404` 404 工单/会话不存在或过期；`FB-1409` 409 版本冲突（刷新后重试）；`FB-1502` 503 转码/依赖不可用（退化文字）；`FB-1503` 503 语音网关不可用（改用文字）；`FB-1505` 429 限流（尊重 Retry-After 退避）；`FB-NETWORK` 客户端无响应（同幂等键重试）；`FB-CONFIG` 接入配置错误（缺 appId 等，不重试）。
- UI 至少区分：未认证/无权限/资源不存在/冲突/限流/网络/服务端错误/上传附件失败/语音不可用/空结果；**失败 ≠ 空数据**；每种给出下一步（登录、申请权限、刷新、稍后重试、复制兜底、改用文字、手填）。
- 提交失败：保留草稿与附件；原因可读；可复制完整内容兜底（含页面/接口/追踪号）；不自动重复提交（避免重复单，幂等键支持手动重试）。
- 附件已上传成功但绑定失败：主单保持成功，明确提示 attachError 与重新绑定；不误导为整体失败。
- 语音三态：网关未启用/不可达 → 文字；会话过期/不存在 → 重开；越权 → 拒绝并重新开自己的会话，不“修正成当前用户”；AI 提取 0 条 → `empty=true` 提示手填，不是 5xx。
- 只读账号看管理详情：显示“推进状态需要 feedback:manage 权限”，不是禁用无解释。

### 8.4 权限、租户与隐私不变量

- 身份只信已验签 token/请求上下文；`reporter_id` 不来自 body/姓名；AI 代提归主人、`source=ai`；自动监察 `source=probe`。
- token 必须含 `tenant_id/app_id/scope`；缺任一 403，不回退默认租户；单租户模式必须显式配置且启动自检；无全局万能 API Key；服务账号独立 `actor_type`。
- 所有查询/索引/唯一约束以 `(tenant_id, app_id, …)` 开头；指纹首含 appId；缓存/去重/outbox/水位均按租户+app 分片；RLS 需 `ENABLE + FORCE`、应用账号非表 owner/superuser、每请求事务内 `SET LOCAL`（连接池复用下不用 `SET`）。
- 数据最小化：输入框 value 永不采集；URL 去 query/hash；客户端上下文白名单+截断（建议 ≤8000 字符）；清洗原始异常；不对 AI 发送超出必要的内容；截图标敏感信息提醒/遮罩；附件不公开直链。
- 数据生命周期：文案/附件保留与删除策略按租户配置；180 天清理为参考默认，清理前 JSONL 备份成功才删、分批≤500、失败保留（fail-closed）；用户可查询/删除/导出（P1/P2 产品化）；合规删除需审计；分析输出低样本聚合阈值。
- AI 工具边界：MCP/工具覆盖 create/mine/list/stats/status 等允许操作；语音实时媒体端点显式 deny；AI 调用必须继承主人 scope 并记录 `source=ai`/trace；不自动关闭/合并/伪造人类操作。

### 8.5 建议 API 轮廓（参考产品化 kit OpenAPI；最终实施以契约为准）

- `POST /tickets`（create，Idempotency-Key/event_id；返回 id/duplicate/merged/regression/occurrences/status/version）
- `GET /tickets/mine`（仅 JWT 主体本人数据；type/status/keyword/page/size≤100）
- `GET /tickets`（管理侧；type/status/q 仅 message/page_title/page_path；分页；统计）
- `GET /tickets/{id}`、`GET /tickets/{id}/events`、`POST /tickets/{id}/status`（if_version→409）
- `GET /stats`、`POST /attachments` + bind、附件下载鉴权（按实现合并或独立）
- 可选：`POST /ai-draft`（不落库、fallback）、`POST /telemetry/events`、`GET/PATCH /rules`、`POST /scan-runs`（管理员）、`/healthz`、`/readyz`、语音会话/转写/提取/转码（可选 sidecar、ticket triage/merge votes P2）

---

## 9. 原型模板清单与标准化参考

### 9.1 原创原型模板（12 模式 × desktop/mobile = 24）

| # | 模式 id | 模板显示名 | 阶段 | 核心可交互演示（本地、无真实后端） | 主要吸收来源 |
|---|---|---|---|---|---|
| 1 | `feedback-entry` | 全局反馈入口与菜单 | P0 | 可拖拽悬浮球（记忆位置/角标/收起）、抽屉菜单（故障/需求/结果评价/我提过的）、Esc/焦点归还、移动底部入口/安全区 | R2、A1、GOV.UK/NN/g |
| 2 | `feedback-bug-form` | 故障提报表单 | P0 | 页面行可改、自动上下文预览（可移除）、必填/字数/示例、步骤/期望、附件、提交 loading/成功单号/失败保留+复制 | R2/R6/A1 |
| 3 | `feedback-feature-form` | 需求提报表单 | P0 | 想要什么/绕行/影响范围分段/期望收益、页面与附件、提交成功进入评估池 | R6、A1 |
| 4 | `feedback-context-evidence` | 页面确认与点选定位 | P0 | 是/最近页/点选/跳过；点选高亮+确认；上下文白名单预览；不读 value 的提示 | R3/R4 |
| 5 | `feedback-screenshot-annotate` | 截图标注与附件 | P0 | 模拟截图/原图 + canvas 矩形/箭头/文字、4 色、撤销/清空、原图/标注双附件、预览/移除/上传失败重试 | R5、A6 |
| 6 | `feedback-my-feedback` | 我的反馈与详情时间线 | P0 | 类型/状态筛选、搜索、行/展开详情、处理说明、状态标签按类型、通知深链高亮、空态/错误态 | R9、A3/A4 |
| 7 | `feedback-admin-triage` | 反馈处理台（管理台） | P0 | 双 Tab 计数、统计 tags、筛选/搜索、列表→详情抽屉、状态推进只显示允许动作+说明、只读权限解释、事件时间线、409 冲突提示 | R10、A3/A4/A5 |
| 8 | `feedback-ai-draft` | AI 整理草稿（语音可选） | P1 | 输入/模拟口述 → “AI 整理”loading → 草稿卡（类型/模块/优先级/验收/规则草稿标签）→ 应用/丢掉；语音按住/松手、转写、打断、失败切文字 | R7/R8、A2 |
| 9 | `feedback-outcome-rating` | 结果评价与纠错 | P1 | 三态（全部正确/部分错误/完全错误）+ 备注（基线）；可选逐条标错/漏/多（增强）；提交后修改/撤回；反馈率、正确率=正确÷已反馈、错误类型分布的小看板（合成数据，注明关键词近似） | R14 |
| 10 | `feedback-ops-insights` | 反馈洞察与自动监察看板 | P1 | 指标卡（可解释口径）、趋势/柱条、频次/回归列表、探针规则表与运行/心跳、手动巡检/每日扫描确认/结果、清理备份状态 | R11/R13/R15、产品化 |
| 11 | `feedback-close-loop` | 修复回访与闭环 | P1 | 修复通知→“已解决/还没解决/不确定”→可选 CSAT→“还没解决”重开/补充；更新日志链接；通知偏好示例 | 新增（ISO 10004、NN/g） |
| 12 | `feedback-public-board` | 公共反馈板与路线图 | P2 | 搜索/相似推荐、投票（aria-pressed）、合并关系、状态/路线图列、changelog 摘要、匿名/票数隐私说明 | Fider/Canny 模式 |

> 各模板默认：原创自包含 HTML/CSS/JS，无外部资源/网络请求/真实模型/真实个人信息；与 AI-native 模板一致的 light/dark 语义令牌、≥12px字号、4px 间距、focus-visible、reduced-motion、`role=status` 状态播报；内建模板目标：**feedback 专项 audit + 通用 design_validate 均 pass/100**（与 v2.45 同标准）。

### 9.2 标准化上游模板/规则调研与“可拉取”策略

| 来源 | 形态 | 许可/限制 | 建议 |
|---|---|---|---|
| GitHub Issue Forms | YAML 表单模板（结构化字段、必填、下拉、复选、上传） | GitHub Docs 文档公开；**当前页面标注 public preview，可能变化** | 作为 `specs` 的字段模板参考。实施阶段可拉取一份**固定 commit 的官方文档示例/表单 schema 快照**（附来源与许可说明，仅参考，不直接作为 UI）；原模块原型保持原创 |
| GOV.UK Feedback component | 页面级反馈组件（HTML/CSS/JS 指南与示例） | 页面标注内容 Open Government Licence v3.0（代码/资产需另核）；仅作参考 | 参考其“极简页面反馈 + 条件展开 + 可访问性判据 + 已知问题”；不直接复制政府品牌样式；原创模板吸收边界与可访问要求 |
| Fider（getfider/fider） | 开源反馈板（投票/合并/路线图） | **AGPL-3.0** | 仅参考模式，**不拉代码不进仓库**（AGPL 传染与合规成本）；公共板原型原创实现 |
| Canny | 商业反馈管理平台 | 商业产品，仅公开页面基准 | 参考 AI 查重/分类/隐私开关/路线图概念，不复制资产或代码 |
| 既有 feedback-kit（用户 RFID 项目） | 客户端参考实现 + OpenAPI + DDL + 11 判据 | 用户自有项目资料；本次只读 | 吸收契约/不变量/错误分类，不把实现复制进 Design Hub；如未来需要参考 SDK 另行立项与许可确认 |

**结论**：优先做**原创可交互 HTML 原型 + 可读规范/契约**；实施阶段可把 GitHub Issue Forms 的固定版本示例（和/或 GOV.UK 反馈组件的公开指南快照）作为 reference 素材拉取并附 attribution；**Fider AGPL 代码不拉**。这样与 v2.43 AI-native 模块“拉取许可清晰的参考快照 + 原创自包含原型”策略一致。

---

## 10. Design Hub 工具接口与文件规划

### 10.1 建议动作（`design_feedback`）

| action | 作用 |
|---|---|
| `list` | 模块总览：原则/模式/模板/审计规则/检查表/阶段与版本、下一步 |
| `principles` | 12 条设计原则（规则/反模式/自检问题/来源，可按 category/query 过滤） |
| `patterns` / `pattern` | 12 模式清单与详情（适用场景、角色、状态、解剖、a11y、反模式、指标、阶段、来源、关联模板） |
| `specs` | 设计规范：角色/权限、状态机与类型文案、字段字典/限制/占位/错误、键盘/焦点/ARIA、截图/语音/AI 草稿/评价/自动监察/回访/公共板；可用 topic 过滤（`entry`, `form`, `context`, `screenshot`, `voice`, `ai`, `triage`, `outcome`, `monitor`, `close-loop`, `board`, `a11y`） |
| `contracts` | 契约参考：实体/字段、幂等/指纹/三层去重、错误分类与降级、权限与多租户隔离不变量、API 轮廓、通知 outbox、清理 fail-closed、指标口径；带「不是生产 SDK/后端」边界 |
| `templates` / `template` | 原创模板目录/详情（含视口、阶段、吸收来源、交互、a11y、反模式、关联规范） |
| `scaffold` | 生成指定模板 + `desktop|mobile` 的原创自包含 HTML（阶段未开放的模板返回明确未开放/可用列表） |
| `audit` | 反馈专项启发式审计：`templateId+viewport` 或 `markup/css/spec`；约 20–24 条规则（表单/错误/焦点/草稿/上下文隐私/截图/AI 降级/状态文案/权限/闭环/评价等），输出 verdict/score/findings/fix；不是安全/合规认证 |
| `verify` | `feedback audit` + 通用 `design_validate` 组合校验；支持 `save:true`（仅内建模板）直存原型并返回摘要 |
| `save-prototype` | Host 内生成并保存到项目原型修订库（复用 v2.44 的 save 模式，不传大 HTML，规避 CLI/MCP 16KiB 限制） |
| `checklist` | 验收清单：用户端体验、无障碍、隐私、数据契约、运营与闭环、公共板治理；按 group/phase 过滤 |

（总计约 13 个 action；与 `design_ai_native` 的 audit/verify/save-prototype 模式一致，便于 AI 统一理解。）

### 10.2 文件与集成点（实施时）

- `lib/feedback-data.js`：12 原则、12 模式、12 模板元数据、检查表、来源（内部/外部引用分层）。
- `lib/feedback-specs.js`：字段/状态/文案/角色/规范数据（可并入 data 但建议拆分，测试更易）。
- `lib/feedback-contracts.js`：实体/错误分类/不变量/API 轮廓/指标定义（纯数据 + 校验）。
- `lib/feedback-templates.js`：原创自包含 HTML 生成器（12 模板 × desktop/mobile；本地交互；复用/参照 AI 模板 CSS 基线并做反馈组件专用样式）。
- `lib/feedback-audit.js`：反馈专项启发式规则（接口/隐私/无障碍/闭环/AI/评价）。
- `lib/feedback.js`：动作分发、渲染、`validateFeedbackCatalog`、verify 适配（复用 `validateDesign` 与 v2.44 的 save-prototype 模式）。
- 文档：`docs/feedback.md`（主文档，≥规范全量 + 示例）、`docs/feedback-research.md`（本规划的调研版，含来源/吸收表/未决）、`docs/feedback-contracts.md`（可选独立契约）、`skills/design-feedback.md`；README/ENTRY/docs/mcp/MAINTENANCE；release notes。
- 集成：`index.js` 注册第 24 个工具 `design_feedback`（工厂传 ctx 以支持 save）；`lib/skill.js` 第 13 个技能 + 全局 prompt + master 路由；`lib/entry.js` 新增 `user-feedback` 路线/工作流/关键词/命令/护栏/模块 counts（`feedbackPrinciples/Patterns/Templates/Scaffolds/AuditRules` 等）；`lib/mcp-server.js` instructions + manifest 重建（24 工具，注意 schema 大小预算，可能需要约 54–56KB，MCP test 上限同步）；`lib/plugin-registry.js` tools/skills/capabilities；`bin/design-hub.mjs` 增加 `feedback` 别名；`package.json` files、`scripts/verify.mjs` required；`tests/feedback.test.mjs` 等。
- 预计新增版本线：v2.46.0（P0 底座）、v2.47.0（P1 增强）、v2.48.0（P2 公共板/治理）。实际版本号按发布时定；本计划不改当前 v2.45.0 代码。

### 10.3 与现有模块的复用关系

- `design_ai_native`：复用其 `verify`/`audit`/`save-prototype` 模式与 CSS 验收基线；AI 草稿/结果评价/自动监察的 AI 边界与 `design_ai_native` 的“AI 辅助但人负责/隐私”原则一致；可在 `design_ai_native` 的界面模式中互相引用（如生成结果带的反馈评价）。
- `design_mobile`：移动端反馈入口/触控/安全区可复用移动规范与部件（按钮/底部面板/输入框等）；不新造移动平台令牌。
- `design_validate` / `design_prototype` / `design_evidence` / `design_gate`：原型保存/证据/闸门链路不变；`design_feedback verify` 直接调用通用 `design_validate`。
- `design_review`/`design_a11y`：真实产品的视觉与无障碍评审仍由这些技能完成；反馈 audit 只做专项启发式自检。
- 未来可选择从用户项目吸收更多：现有 `feedback-kit` 的契约可作为 `contracts` 内容校对来源，不在本模块内分发其代码；如要做可运行参考实现，应另立“feedback-kit”工程交付并明确 license/维护边界。

---

## 11. 反馈专项审计与验收设计

### 11.1 建议 audit 规则族（约 20–24 条；失败可定位、可修复）

- **入口/草稿**：必填标识与说明、关闭/收起不销毁草稿、焦点归还/Esc、移动安全区与触控目标、错误≠空。
- **表单/无障碍**：每个控件有 label/role/aria；必填错误有文本并与字段关联；错误摘要可跳转/焦点到首个错误；字数限制与计数器可读；提交 loading 防重复；状态/成功/失败用节流 `role=status`/合理 alert。
- **上下文/隐私**：页面归属可见可改；收集项预览与移除；不读取 input value 的提示/实现；URL 无 query/hash；上下文长度限制/脱敏；附件隐私提醒；无默认营销勾选/强制邮箱。
- **截图/附件**：工具含撤销/清空；保留原件与标注版本说明；限制提示/超限处理；上传中禁提交；绑定失败不回滚且提示。
- **AI/语音**：AI 草稿标识与可编辑；存在“应用/丢掉”；不自动提交；`ai_fallback`/规则草稿可见；失败可手填；语音失败有文字回退（如展示语音）。
- **状态/闭环**：状态标签按类型且文本+颜色双编码；单号/时间/处理说明/时间线可见；只读权限有解释；终态/关闭动作需确认/原因；通知深链可聚焦；有“还没解决/重开”路径；合并/回归说明。
- **评价/洞察**：三态单选语义/可跳过/可补充；反馈率与正确率口径说明；低样本提示；指标卡有定义；自动监察运行/心跳/备份状态可见。
- **公共板（P2）**：投票 aria-pressed/票数文本；相似反馈提示；合并可追溯；匿名/隐私说明；防刷票提示。
- 内建模板与所有 audit 输出遵循：error 必须修复、warning 逐项处理或记录例外；启发式不等于认证。

### 11.2 验收矩阵（示例；实施时写成 Given/When/Then 测试）

| 类别 | 验收目标 |
|---|---|
| 用户旅程 | 从悬浮球到故障/需求表单 ≤2 次点击；切换类型/页面确认/收起重开草稿与附件不丢；提交成功显示单号/合并次数；提交失败保留输入+可复制+原因；附件绑定失败主单仍成功且提示；只读账号看不到处理按钮并有权限说明 |
| 无障碍 | 键盘可完成提交/关闭/切换/点赞投票；焦点可见与归还；错误有文本并关联；屏幕阅读器获知状态变化但不过度播报；light/dark 对比度达标；reduced-motion 生效；关键触控≥44px（原型不低于 40px 且说明） |
| 数据契约 | 同 eventId 重试单行；active 同指纹合并 occurrences+1；terminal 同指纹新单+regression_of；跨 tenant/app 同页面/同错误不合并；409 版本冲突提示并重载；通知失败不回滚；清理备份失败一条不删；指纹黄金样例/版本化 |
| 安全与隐私 | 上下文只含白名单字段；URL 去 query/hash；输入值从不采集；附件下载仅本人/有权限；token claims 缺 tenant/app 拒绝；AI 工具不能越权/不暴露语音端点；截图/导出脱敏 |
| AI 辅助 | 草稿不落库；修改后可提交；无 LLM → 规则兜底（ai_fallback=true）仍可提交；AI 失败可手填；AI 建议不自动改状态/合并/关闭；语音 1503/1201/1115 三态文案与回退 |
| 洞察与闭环 | 探针规则阈值命中建单/合并；热度 promote 条件；回归识别与标记；每日心跳可见；修复通知深链聚焦；用户可“还没解决”重开并通知；CSAT/反馈率口径可解释；低样本隐藏 |
| 模块自身 | 全部内建模板 `feedback audit` + generic `design_validate` = pass/100；`verify`/`save-prototype` 通过 CLI/MCP/原生；entry 关键词命中用户反馈路线；MCP manifest/tools count 正确；verify 全仓通过 |

### 11.3 质量指标（产品真实运行后）

- **收集侧**：入口打开率、开始填写率、提交完成率、放弃率、平均填写时长、附件使用率/失败率、AI 草稿采纳率与修改距离、语音转文字成功率、文本回退率。
- **数据质量**：带页面/接口/trace 的可行动反馈占比、自动归并正确率/误合并率、重复单率、回归识别数、探针规则命中/误报率、通知到达率。
- **运营闭环**：首次响应时长、解决时长（MTTR，明确从 created_at 还是 last_seen_at 起算，产品化 TBD Q7）、待处理积压、SLA 达成（如启用）、重开率、已修复后回归率、用户确认已解决率、CSAT（4–5 分占比/回收率）。
- **公平性**：按租户/模块/来源/用户群的反馈处理差异、低样本匿名阈值、投诉/紧急渠道的可达性。

---

## 12. 分阶段实施路线图

> 当前状态：v2.45.0 已发布；本规划完成后再实施。以下版本号为建议序列，实际版本号以发布时为准。每个阶段保持“代码 + 文档 + 技能 + 入口/MCP + 测试 + 发布/重载实测/审计”的既有收口节奏。

### Phase 0 — 规划与调研（本次，已完成）
- 交付：本文件（可复制到 `docs/feedback-research.md` / `docs/feedback-module-plan.md` 作为实施输入）；不改代码、不发布。
- 验收：本规划覆盖内部吸收清单、外部标准、模块接口、12 模式/24 原型清单、规范/契约、审计/验收、三阶段路线与未决问题。

### Phase 1 — v2.46.0：P0 基础收集与处置闭环（优先做，建议第一个实施包）
**范围**：原则/规范/契约 + 7 个 P0 模式 ×2 视口 = **14 个原创 HTML 原型** + 反馈 audit v1 + verify/save-prototype + 模块全链路接入。
1. `lib/feedback-data.js`、`feedback-specs.js`、`feedback-contracts.js`：12 原则、角色/四态/文案字典、表单字段字典、隐私/取证/附件/错误/权限/多租户/幂等契约、7 个 P0 模式（+5 个 P1/P2 模式占位/元数据可先定义阶段状态）。
2. `lib/feedback-templates.js`：P0 七模板（entry、bug-form、feature-form、context-evidence、screenshot-annotate、my-feedback、admin-triage）× desktop/mobile，本地交互：草稿保护、页面确认/点选、截图标注画布、状态流转/权限解释、错误/空态、通知深链；自包含无网络。
3. `lib/feedback-audit.js` + `verify` + `save-prototype`：~20 条审计规则；复用通用 `design_validate` 与 v2.44 save 模式；内建 P0 模板双 pass/100。
4. `index.js` 24 个工具、`lib/skill.js` 13 个技能 + 全局 prompt + master 路由、`entry.js` route `user-feedback`/workflow/commands/guardrails/manifest counts、MCP instructions/manifest、registry、CLI `feedback` alias、package files、verify 脚本、docs/feedback.md + docs/feedback-research.md + skills/design-feedback.md。
5. 测试：`tests/feedback.test.mjs`（目录/12 原则/7 P0 模板×2 生成/脚本语法/自包含/a11y/草稿/状态/契约/错误/audit/verify/save/入口/MCP/registry，目标 ≥150 checks）；更新既有 24 工具/13 技能计数与 manifest 大小上限；`verify` 全仓通过。
6. 发布 v2.46.0 + 重载 + 原生/CLI/MCP 实测（live 验收同前几轮）。

**P0 出口标准**：用户可在 2 次点击内提交故障/需求并追踪；无数据丢失；无权限/空/错误状态明确；所有 P0 原型双验收 100；所有 P0 契约不变量有自动化测试样例；文档/技能/MCP 可发现。

### Phase 2 — v2.47.0：P1 AI、评价、洞察与闭环增强
**范围**：新增 **4 个 P1 模式 ×2 = 8 个原型**（AI 草稿含语音可选、结果评价与纠错、洞察/自动监察看板、修复回访闭环）；扩展规范/契约/audit v2。
1. `feedback-ai-draft`（AI 草稿卡、规则兜底、语音状态机/失败三态/文字回退、AI 分诊建议 UI 规范）；AI 安全/提示注入/隐私/不自动提交规则 + 审计条目。
2. `feedback-outcome-rating`（正确/部分错误/完全错误 + 备注基线；可选逐项错误标记增强；反馈率/正确率看板）。
3. `feedback-ops-insights`（探针 5 规则默认阈值、运行/心跳/清理备份、热度/回归/趋势/误报/SLA/CSAT 指标卡；低样本隐私）。
4. `feedback-close-loop`（修复通知→验证→CSAT→重开/回归→通知偏好示例）。
5. 规范/契约扩展：AI 草稿 JSON 字段、语音三态、自动监察阈值/水位/心跳/清理 fail-closed、通知 outbox/偏好、事件时间线字段、CSAT/反馈率口径；audit 规则扩充（AI/语音/评价/洞察/闭环）；checklist 增加 P1。
6. 接入/文档/测试/发布 v2.47.0；live 实测。

**P1 出口标准**：LLM 不可用仍可提交（规则草稿+手填）；AI 永不自动提交/关闭；语音不可用有清楚文字回退；评价可三态+备注纠错、可选逐项标记，并正确计算反馈率/正确率；探针/心跳/清理 UI 可解释；修复→用户确认→重开闭环可走通；全部内建模板双验收 100。

### Phase 3 — v2.48.0：P2 公共反馈板与治理进阶
**范围**：新增 **1 个 P2 模式 ×2 = 2 个原型**（公共反馈板/路线图/更新日志）；治理规范与多租户/集成参考收口。
1. `feedback-public-board`（搜索/相似推荐、投票 aria-pressed、合并/保留票数、路线图列、changelog、匿名/票数隐私、防刷票提示）。
2. 可选进阶：评论线程、@提及/关注、负责人/指派、SLA、标签/自定义字段、导出/保留期按租户配置、通知偏好中心、管理台列设置等 —— 作为规范/契约章节与可选的后续工程包，不阻塞 P2 原型。
3. 标准化参考收口：视许可核验情况拉取 GitHub Issue Forms 固定版本示例/表单 schema；如采用 GOV.UK 参考资料附 attribution；明确 Fider AGPL 不拉代码；归档调研与来源。
4. 多租户/接入隔离设计检查清单（token claims、唯一索引、RLS FORCE+SET LOCAL、outbox 分片、轮换/审计）；可运行 feedback-kit 参考实现不纳入本模块（另立项）。
5. 完整文档/技能/MCP/测试/发布 v2.48.0；live 实测。

**P2 出口标准**：公共板查重/投票/合并/路线图/更新日志全链路可本地演示；不复制 AGPL 代码；治理与多租户不变量进入 checklist/contracts；所有模板双验收 100；模块总模式数 12、模板生成结果 24。

### 12.1 工作包拆分（实施时可按顺序）

| 包 | 内容 | 依赖 | 相对投入 |
|---|---|---|---|
| F0 | 规划评审与用户确认决策（第 13 节） | 本文 | S |
| F1 | 数据/规范/契约（`feedback-data/specs/contracts`） | F0 | M |
| F2 | P0 模板生成器 7×2 + 交互/样式基线 | F1 | L |
| F3 | feedback audit v1 + `verify`/`save-prototype` 适配 | F1、F2 | M |
| F4 | 入口/技能/MCP/registry/CLI/文档/测试 v2.46 | F1–F3 | M |
| F5 | P1 模板 4×2（AI/评价/洞察/回访）+ 规范/契约/audit v2 | v2.46 | L |
| F6 | P2 公共板 1×2 + 治理/多租户/参考收口 | v2.47 | M |

---

## 13. 风险、边界与需要确认的问题

### 13.1 主要风险与缓解

| 风险 | 缓解 |
|---|---|
| 反馈被误解为投诉/紧急客服 | 入口/表单/成功页明确边界与替代渠道；回复预期不承诺 SLA；GOV.UK 教训写入规范 |
| 表单/面板复杂、认知负担高 | 默认单抽屉最少字段；高级能力（AI/语音/点选/截图）为可选 progressive；移动端单列；≤2 次点击到表单 |
| 截图/上下文泄露敏感信息 | 不读输入 value；URL 去 query/hash；预览与移除；截图隐私提醒；附件鉴权；低样本聚合；合规删除流程；真实产品做安全评审 |
| 误合并/跨项目串数据 | appId/tenant 进指纹与索引；稳定字段口径；黄金样例/版本化；不把 message 计数带入探针指纹；手动需求含影响范围；合并审计/可见；契约反例测试 |
| AI 幻觉/注入/越权 | AI 只做草稿/建议，人确认；prompt 不执行反馈内容指令；最小化/脱敏；fallback；不自动状态变更；继承主人权限；工具白名单；审计 |
| 通知打扰/失败 | outbox + 去重/退避；只在有意义事件通知；合并/自动探针不重复提醒；我的反馈兜底；偏好/退订 |
| 过拟合旧实现（四态、旧文案、Vue/AntD） | 新模块原型框架无关；四态作为兼容核心，扩展用关系/标记，不新增状态爆炸；规范标注“默认建议可配置”与来源 |
| 多租户/安全回归 | 不变量 + RLS FORCE/SET LOCAL + 非 owner 账号 + 负向测试；缺 claim 不回落；平台只读视图隔离 |
| 许可证 | Fider AGPL 不复制；Canny 不作为代码源；用户项目代码不整段复制；外部参考素材拉取需固定版本与附许可；原创原型不引用品牌资产 |
| 范围膨胀 | 明确 P0/P1/P2；公共板/CSAT/语音/AI 分诊/指派 SLA 都可选；先交付可用的核心反馈闭环；不做客服聊天/计费/知识库/APM |

### 13.2 边界声明

本模块为 Design Hub 的**设计规范、契约参考、启发式审计与原创本地原型模板**，不是生产 SDK/后端/客服系统，不替代真实用户研究、无障碍认证、安全审计、法务/隐私合规评估、压力测试或真实环境验收；二项目的阈值/状态/错误码为吸收来源与默认建议，接入方须按自身合规、架构与用户测试核对；外部标准引用仅作设计依据，不构成认证。

### 13.3 需要用户确认的决策（附推荐默认值；不阻塞先做规划）

| # | 问题 | 推荐默认 |
|---|---|---|
| Q1 | 模块是否就以 `design_feedback` / `design-feedback` 命名（还是 `design_user_feedback` 更明确）？ | 推荐 `design_feedback`；中文“用户反馈与闭环”，关键词与 `design-review` 明确区分 |
| Q2 | 是否要包含公共反馈板/投票/路线图（Fider/Canny 路线），还是先只做 B2B 内部反馈闭环？ | 推荐 P2 可选（不拖慢 P0/P1）；如不需要可删 P2 模式 |
| Q3 | 核心状态是否沿用四态（open/processing/fixed/dropped）+ 类型文案分叉？ | 推荐沿用兼容；`needs_info/duplicate_of/planned_release` 用关系/标记，不改核心枚举 |
| Q4 | 语音反馈与 AI 草稿是否纳入，以及是否默认开启？ | 推荐纳入 P1 规范与原型的可选能力；语音建议能力探测+灰度/管理员开启，文字 AI 草稿默认可选、无模型可降级 |
| Q5 | 视觉表达按通用中性令牌（自包含原型的 light/dark）还是直接出 Element Plus / AntD / shadcn 版本？ | 推荐先通用自包含原型（框架无关，便于 AI/design_validate 验收）；如需，可在 specs 附 token 映射与框架适配建议，不在本轮直接做三套组件库 |
| Q6 | 需要把用户项目的 feedback-kit 代码或 DDL 直接纳入仓库吗？ | 推荐**不纳入**；新模块吸收契约/不变量/错误码/指标并给 API 轮廓即可；若要做可运行参考实现，另立项目（并明确维护/许可证）；如需，允许把本规划复制为 `docs/feedback-research.md` |
| Q7 | 截图/上下文/附件保留期与脱敏深度、是否需要合规删除/导出界面？ | 推荐默认最小化+预览+可移除；保留期/清理按租户配置，180 天为参考；P1/P2 补删除/导出/隐私设置原型 |
| Q8 | 第一版交付优先顺序是否按本计划 P0 七模板 → P1 四模板 → P2 一模板？ | 推荐按此顺序；先锁定 F0 决策即开工 Phase 1（v2.46.0） |

---

## 14. 参考来源

**内部（只读调研）**
- RFID：`doc/20261118_feedback_module_productization/01_用户反馈模块产品化_架构与规格.md`（v1.1）、`02_独立部署方案_数据库迁移与API.md`、`03_独立部署实施步骤.md`、`05_多项目隔离与污染防控.md`；`kit/README.md`、`kit/HANDOVER.md`、`kit/contract/openapi.yaml`、`kit/contract/error-codes.md`、`kit/src/*`、`kit/db/schema.sql`；`doc/2026-10-24-语音反馈接入前端问题收集-规划.md`；`doc/20260817_mobile_ux_redesign/07_识别正确度反馈日志需求.md`、`16_识别反馈统计报表需求确认.md`；`frontend/src/components/feedback/*`、`views/admin/FeedbackAdmin.vue`、`views/mobile/MobileFeedback.vue`、`utils/feedbackStatus.mjs`。
- activity-schedule-system：`frontend/src/components/feedback/*`、`pages/feedback/*`、`feedback.config.ts`、`types/feedback.ts`、`utils/feedback.ts`、`vendor/feedback-kit/*`；`backend/app/models/feedback.py`、`schemas/feedback.py`、`services/feedback_ai.py`、`feedback_scan.py`、`feedback_service.py`、`api/endpoints/feedback.py`。
- 说明：仅用于方案分析；未改动这两个项目、未读取备份 JSONL 内容、未运行其构建/测试/部署脚本。

**外部公开来源**
- NN/g · User Feedback: 5 Guidelines — https://www.nngroup.com/videos/user-feedback/
- GOV.UK Publishing Design Guide · Feedback — https://design-guide.publishing.service.gov.uk/components/feedback/
- W3C WAI · Understanding SC 4.1.3 Status Messages — https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html
- W3C WAI · Understanding SC 3.3.1 Error Identification — https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html
- ISO 10002:2018 — https://www.iso.org/standard/10002
- ISO 10004:2018 — https://www.iso.org/standard/71582.html
- GitHub Docs · Syntax for issue forms — https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms
- Fider（AGPL-3.0，仅模式参考）— https://github.com/getfider/fider
- Canny（商业产品基准）— https://canny.io/pricing
- GetStream · In-App Surveys Playbook（行业参考）— https://getstream.io/blog/in-app-surveys/

---

*本文件为用户反馈与闭环模块的完整规划；下一步如确认，可按第 12 节 Phase 1 开始实施 v2.46.0。*
