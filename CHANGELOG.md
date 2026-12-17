# Changelog

本项目采用 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 的结构，版本号遵循语义化版本。更早版本见 Git 历史；本地每次发布的同步审计记录保存在 `~/.dsh/design-hub/upgrade-log.jsonl`。

## [2.49.2] - 2026-12-17

# v2.49.2 — 标准 CLI `register-asset`：参数合并、长选项与标准回执输出修复

修复 v2.49.0/2.49.1 标准 CLI 实测发现的问题（均属 `bin/design-hub.mjs` 适配层，契约/工具/MCP/Host 实现不变）：

- **`--file` 与显式参数合并**：此前 `--file` 存在时会忽略 `projectPath`、`libraryRoot` 等其它参数，导致登记落到默认 cwd 并报 `AR-4003`；现在文件作为基础参数，命令行 `key=value` / `--key value` 覆盖同名项（全局 `parseToolArguments` 改进，不影响只传 `--file` 的旧用法）。
- **长选项支持**：`register-asset` 自动把 `--projectPath <值>`、`--libraryRoot <值>`、`--title <值>`、`--dryRun` 等转换为同名 `key=value`（`--dryRun` 可无值= true）；原 key=value 用法继续可用。
- **标准输出解包**：专用 `register-asset` / `asset-register` 的 stdout 现在直接输出标准登记信封（`ok/action/contract/schemaVersion/status/idempotencyKey/receipt/next`），不再包一层 CLI `{ok,tool,result}`；通用 `design-hub asset action=register` 仍保留旧包装（其中 `result` 为标准信封）。
- **退出码修复**：成功（`registered` / `planned` / `replayed`）退出码 0；业务失败 `ok:false`（如 `AR-4003`）退出码 1（此前可能因只看外层 `ok:true` 返回 0）；Host 不可达/解析异常仍退出 1。
- 文档更新：`integration/asset-registration/cli/README.md`（参数组合、标准输出与退出码）、`mcp/README.md`（明确 MCP 返回渲染文本 `content[0].text`，不伪装 `structuredContent`）、`mcp/tool-descriptor.json` 同步；主 README/技能命令不变。
- 测试：`tests/asset-registration.test.mjs` 79 → **80 checks**（新增 CLI 合并/长选项/解包/退出门控接线检查）；实测 CLI replay 输出标准信封且同一 assetId、`exit=0`；无效登记 `exit=1`。全仓 verify **41 通过 / 2 显式跳过 / 0 失败**。
- 版本：v2.49.2。

## [2.49.1] - 2026-12-17

# v2.49.1 — CLI `register-asset --file` Windows UTF-8 BOM 修复

- 修复标准资产登记 CLI 在 Windows PowerShell `Set-Content -Encoding UTF8` / 记事本保存请求 JSON（带 UTF-8 BOM）时 `JSON.parse` 报 `Unexpected token '﻿'` 的问题：`bin/design-hub.mjs` 的 `--file` 读取统一去除前导 `\uFEFF`。
- `register-asset` 标准命令、`asset action=register` 等价入口、MCP 服务 `design_asset` action `register` 与 `design-asset-registration` 技能行为不变；契约 `design-hub.asset-registration/v1` / schemaVersion 1.0 不变。
- 测试：`tests/asset-registration.test.mjs` 78 → **79 checks**（新增 CLI `--file` 带 BOM 仍能解析到传输层错误的回归检查）；全仓 verify **41 通过 / 2 显式跳过 / 0 失败**。
- 版本：v2.49.1（v2.49.0 资产登记标准化的热修复）。

## [2.49.0] - 2026-12-17

# v2.49.0 — 资产登记动作标准化：标准 MCP 服务、CLI、Skill 与契约套件

把“登记资产”从手工拼 manifest / 多次调用收敛为**一个标准动作 `asset.register`**（契约 `design-hub.asset-registration/v1`，schemaVersion `1.0`），并用同一套 Host 实现输出 **标准 MCP 服务入口、标准 CLI、标准 Skill** 与可复制的契约套件。工具数保持 **24**，技能 **13 → 14**。

## 一、标准动作：`design_asset({ action: "register", ... })`

一次真实调用完成（`dryRun:true` 仅校验并返回 plan，不写入）：

1. **校验**：`title`（必填 1–160）、`path/paths/files`（至少一个存在可读普通文件）、`kind/status/tags/notes/rights/role/localName/collection/source`、长度/枚举/未知字段；错误 `AR-4001/4002/4003` 返回 `errors[].field` 与修复提示。
2. **文件指纹**：对每个文件计算 sha256、bytes、MIME；`files` 支持 `{path,mime,width,height}`，重复路径去重；`kind` 可推断（图片/视频/html/doc/model3d/source/tokens/other）。
3. **项目 Artifact**：写入 `.design-hub/workbench/manifest.json`，透传 `runId/lineage/design/print/model3d/video/tags/notes` 等 workbench 字段；不调用印前/3D/视频审阅。
4. **全局内容寻址资产库**：写入本机库 blob + SQLite 索引 + revision；支持标准资产 kind 映射（prototype→artifact html、model3d→artifact model、source→artifact code 等，最终库内保留标准 kind）。
5. **权利治理**：默认 **`needs-review / license unknown / allowedUses ["internal"]`**；`rights.status:"clear"` 必须给非 `unknown` license，否则 `AR-4001`；不再继承旧迁移“版权未确认”限制；`allowedUses` 仅 `internal/marketing/print/resale`；支持 `attribution/restrictions/expiresAt`。
6. **项目链接**：一次标准 `role` 链接（`.design-hub/asset-refs.json`），不再生成多余的 migration role 引用；`localName` 默认 title。
7. **可选集合**：加入已有 collection（名称或 id）；不存在则登记成功并给 warning，不自动建集合。
8. **标准回执**：`{ok, action:"register", contract, schemaVersion, dryRun, status, idempotentReplay, idempotencyKey, receipt:{registrationId,title,kind,status,artifactId,assetId,revisionId,sha256,bytes,files,rights,role,localName,links,warnings}, warnings, next}`；`next` 引导 `present` 预览与 `design_asset.get/query`。
9. **幂等**：缺省键 `reg_auto_<sha256(project+kind+title+role+文件哈希列表)[:32]>` 或显式 `idempotencyKey`；同键真实调用回放原 asset/revision（`status:"replayed"`），不重复 Artifact/blob/修订；传 `rights/license` 刷新权利；台账 `.design-hub/assets/registrations.json`；台账与库不一致返回 `AR-4091`。
10. **失败语义**：导入失败/异常返回 `AR-5001/5002` 并尽力回滚新 Artifact；不把失败当成功，不返回假回执。

`design_asset` 既有 `import/import-local`（默认 dry-run）、查询、链接、权利、集合、清理等动作保持兼容；`importManifest` 新增 `autoLink:false` 选项供标准登记单次受控链接（默认行为不变），并支持 Artifact 的标准资产 kind 映射。

## 二、三入口输出（同一实现）

- **标准 MCP 服务**：既有零依赖 stdio 服务 `design-hub-mcp`（`bin/design-hub-mcp.mjs` / `.cmd`）暴露 `design_asset`，新增 `register` action 与完整入参 schema；逻辑操作名 `asset.register`。标准描述见 `integration/asset-registration/mcp/tool-descriptor.json`，客户端配置/调用示例见 `mcp/README.md`；可用 `--tools design_asset` 只暴露该工具。静态 MCP 清单已重建（24 工具，54KB 内）。
- **标准 CLI**：新增 `design-hub register-asset --file request.json --projectPath <项目> --json`（等价 `design-hub asset action=register ...`；`asset-register` 亦可）；自动设 `action="register"`；支持 `--file` JSON、扁平 `key=value`、`--json` 紧凑输出；成功（registered/planned/replayed）退出码 0，业务错误/Host 不可达退出码 1；CLI 帮助与示例已更新。
- **标准 Skill（第 14 个）**：`design-asset-registration` / `skills/design-asset-registration.md`；注册到 `lib/skill.js`（运行时技能与全局 prompt）、`lib/plugin-registry.js`、`design_entry`（技能名单、工具指南、新目标路由 `asset-registration`、workflow、guardrail、commands）；便携技能 `design-master` / `design-hub-cli` 同步。入口总览与 manifest 更新为 **24 工具 / 14 技能**。
- **契约套件 `integration/asset-registration/`**：
  - `README.md`：字段表、默认值、幂等/失败/错误码 `AR-4001/4002/4003/4091/5001/5002`、与 import/artifact 等既有动作关系；
  - `contract/asset-registration.v1.schema.json`（请求，2020-12，additionalProperties:false）、`contract/asset-registration-receipt.v1.schema.json`（回执）；
  - `mcp/tool-descriptor.json` + `mcp/README.md`；`cli/README.md`；`examples/request.json`、`request.minimal.json`、`receipt.json`。

## 三、边界（不可混淆）

- 登记 **≠ 验收/版权/合规结论**：不检查 HTML/设计质量/无障碍/印前/3D/视频；`clear` 仅调用方声明，仍需人工/法务许可复核。
- 当前为 **Host-only 本机优先**：写入本项目 `.design-hub` 与本机库；不发送网络请求、不传第三方存储、无远端通知。MCP/CLI 只经本机回环 Host。
- 登记不是 update：同键回放；新文件哈希/kind/role → 新登记；已有资产的修订/版本继续走资产库修订机制。
- 不复制用户项目/第三方受限资产；PII 入库前应评估；批量迁移继续走 `import/import-local`。
- 新技能加入后技能数 13→14；工具数保持 24；用户反馈模块（12 模式/24 原型/30 审计）与其余 23 工具不变。

## 四、测试与验证

- 新增 `tests/asset-registration.test.mjs`：**78 checks**（schema/descriptor/示例；dryRun 无写入；16 类校验错误 AR-4001/4002/4003；成功登记/标准回执/渲染；workbench Artifact 与全局资产库/权利/引用/台账/next；幂等回放、回放刷新权利、dryRun 回放；内容变化生成新登记；显式幂等键；kind 推断与模板映射、多文件、图片宽高；集合加入/不存在 warning；默认与显式权利；`design_asset` schema 与 Host execute/render；AR-4091；MCP 清单、CLI help/接线、skill 注册、entry 路由/goal、registry、package files；legacy import autoLink 兼容）。
- 既有测试更新技能计数 13→14；全仓 `node scripts/verify.mjs`：**41 通过 / 2 显式跳过 / 0 失败**（其中用户反馈 362 checks 不变）。
- 发布后 live：原生 `design_asset` register（dryRun/真实/回放/错误）、MCP stdio 调用 `design-hub-mcp --tools design_asset`、CLI `design-hub register-asset`、`design-hub skill show design-asset-registration` 与运行态计数。

## 五、发布

- 版本 v2.49.0；契约 `design-hub.asset-registration/v1`；schemaVersion 1.0。
- 新增/更新文档：`integration/asset-registration/**`、`skills/design-asset-registration.md`、`README.md` 标准资产登记章节、`docs/mcp.md`、`ENTRY.md`（技能/入口计数）。
- 零新增运行时依赖；不修改外部 RFID / activity-schedule 项目；不复制任何第三方代码。

## [2.48.0] - 2026-12-16

# v2.48.0 — 用户反馈与闭环模块 Phase 3（P2）：公共反馈板与路线图

交付范围保留的 **P2 公共反馈板**：新增 1 个原创模板 × desktop/mobile = **2 个自包含交互 HTML 原型**。用户反馈模块至此完成 **P0 7 + P1 4 + P2 1 = 12 个模式**，全部 **12 模板 × desktop/mobile = 24 个原创原型**，反馈专项审计 **30 条**；内建 24 原型均 **feedback audit + generic design_validate 双 pass / 100**。工具/技能/入口/MCP 计数保持 **24 工具 / 13 技能**。

## 一、新增 `feedback-public-board`（公共反馈板与路线图）

- **先查重再发帖**：搜索/查重 → 显示相似反馈（已有类似反馈、支持数、计划中状态）；提供“去投票 / 补充我的场景 / 仍然新建”；仍然新建展开本地新帖表单（标题/场景，可取消）。
- **投票可访问**：原生 button + `aria-pressed`，票数文本“投票支持 · N / 已投票 · N 人支持”；键盘/读屏可用；说明匿名/登录投票策略；本地演示状态切换、可取消。
- **状态筛选**：全部反馈 / 待评估 / 计划中 / 已上线 / 已合并；搜索与清空；本地刷新。
- **合并透明**：重复反馈（FB-2026-0072）合并到主帖（FB-2026-0070）；原帖只读保留审计，票数/支持者转移并计入主帖，已告知关注者；不做无说明删除。
- **路线图**：未计划/待评估 → 计划中/进行中 → 已上线 → 不采纳/已关闭（说明原因）；四态映射可见。
- **更新日志**：已上线条目关联反馈单并通知投票者/关注者（去重、按偏好、可退订）。
- **隐私与公平**：匿名/实名与登录投票；票数显示/隐藏策略（可配置）；防刷票（账号权重+限流+异常票审核）；不公开姓名/邮箱/公司名等 PII；不诱导五星好评或只展示正面；不复制 Fider（AGPL-3.0）或任何第三方代码/样式。
- 全部本地合成演示，无网络请求/真实后端/真实模型/真实个人信息；aria/label/错误 alert/状态 role=status/焦点/减少动效/触控/light-dark 基线保持。

## 二、数据、审计与入口升级

- `FEEDBACK_TEMPLATE_META` = **12 个可用模板**（P0 7 + P1 4 + P2 1）；`FEEDBACK_PLANNED_TEMPLATES` = **0**（无待开放 planned）；可用生成结果 **24**；`USER_FEEDBACK_PHASE` 更新为 `P0+P1+P2 (v2.48.0)`；roadmap P2 = available in v2.48.0；决策记录更新为全部交付；P2 范围完整保留并完成。
- 审计 26 → **30 条**，新增 4 条 P2 守卫：
  - `board.similar-search`：发帖前查重，给出相似反馈/去投票/补充场景/仍然新建；
  - `board.vote-accessible`：投票 `aria-pressed` + 票数文本 + 登录/匿名说明；
  - `board.merge-transparent`：合并到主帖保留原帖只读审计、票数/支持者计入并告知；
  - `board.privacy-roadmap`：匿名/防刷票/隐藏显示票数、路线图与更新日志/已上线、不公开 PII。
- `patterns`/`templates`/`template`/`pattern` 全部 12 个可生成，无 planned 模板；`scaffold`/`verify`/`save-prototype` 支持公共板；P2 规范、契约、检查表已就位（`specs({ topic: "board" })`）。
- `design_entry` 用户反馈路线/模块货架/guardrail/commands/nextCalls 更新到 P2（12 模板/24 原型/30 审计/全部交付）；`skills/design-user-feedback.md`、`docs/user-feedback.md`、`docs/user-feedback-research.md`、`docs/mcp.md` 版本同步；MCP manifest 重建（24 工具）。
- 测试：`tests/user-feedback.test.mjs` 335 → **362 checks**（新增 P2 模板生成/脚本语法/自包含/无存储网络、30 条审计、24 原型双 100、查重/投票/合并/路线图/隐私与原创边界等）；全仓 verify 通过。

## 三、边界与后续

- 本模块仅吸收契约与不变量；模板为 Design Hub 独立原创；公共反馈板为独立原创实现，不复制 Fider（AGPL-3.0）代码/资产，不提供第三方品牌样式。不是生产 SDK/后端/DDL/客服系统或合规认证。
- P2 模式原型已交付；评论线程/负责人/SLA/标签/自定义字段、按租户保留期/导出/删除、通知偏好中心、公共板防刷票后端与审计等仍为后续规范/工程扩展项（不阻塞本轮交付）。
- 通用语音交互设计仍另行独立立项；本模块只交付反馈采集的语音入口与边界。
- AI 草稿/语音边界保持：只出可编辑草稿、规则兜底、永不自动提交；修复验证/可选 CSAT/重开/回归、结果评价三态与正确率口径、洞察/自动监察/心跳/清理 fail-closed 继续作为 P1 内建能力。

## [2.47.0] - 2026-12-16

# v2.47.0 — 用户反馈与闭环模块 Phase 2（P1）：AI 草稿/语音采集、结果评价、洞察监察、修复回访

在 v2.46.0 的 P0 底座上交付 `design_user_feedback` 的 **P1 4 个模式**，新增 **4 个原创模板 × desktop/mobile = 8 个自包含交互 HTML 原型**；模块可用原型从 14 扩展到 **22 个（11 模板 ×2 视口）**，审计规则从 20 条扩展到 **26 条**，全部内建原型继续 **feedback audit + generic design_validate 双 pass / 100**。P2 公共反馈板继续保留在范围内（planned），不砍范围。工具仍为第 24 个、技能第 13 个（24/13 不变）。

## 一、P1 四个新增原创模板（8 个生成结果）

1. **`feedback-ai-draft` AI 草稿与语音反馈（可选采集入口）**
   - AI 只生成**可编辑草稿卡**：建议类型/模块/优先级/标题/场景/期望/验收标准；“应用草稿”后才显示提交按钮；草稿不落库，只有用户点击“提交反馈”才建单（单号 FB-2026-0051 演示）。
   - **规则兜底**：模拟无模型/异常时生成“规则草稿（ai_fallback=true）”，仍可逐字修改/手填；`AI 草稿` / `规则草稿` 来源标签可见；“丢掉草稿”不提交。
   - **语音仅作反馈采集入口**：按住说话/松开、合成转写、静音只看文字、打断播报、重开、用转写生成草稿；网关不可用时明确提示并显示“改用文字反馈”，不假装在听；**永不自动提交**。
   - 边界：不录音/不上传/不调用真实模型；通用语音交互设计后续独立立项，不在本模块扩展。
2. **`feedback-outcome-rating` 结果评价与纠错**
   - 合成识别结果页就地三态评价：全部正确 / 部分错误 / 完全错误；可跳过；感谢后短窗口可修改/撤回。
   - 基线：三态 + 可选自由文本备注；**逐条错误标记（漏识别/多识别/名称错/数量或价格不符）明确标注为可选增强**。
   - 小看板与口径：识别总数 240、已反馈 96、反馈率 40%（96÷240）、三态 66/23/7、识别正确率 68.8%（66÷96）——**不是真实准确率**；错误类型为备注关键词近似分类；低样本 `n<5` 不展示个人维度。
3. **`feedback-ops-insights` 反馈洞察与自动监察**
   - 合成指标：总量 128、待处理 9、处理中 14、已解决 89、不处理 16；解决时长均值 28.4h（从 created_at 起算，口径仍需业务确认）；回归单 3（回归率 3.4%）；自动监察新建 12、人工标记误报 2；结果评价反馈率 40%/正确率 68.8%（非真实准确率）。
   - 7 日趋势柱（数值+文字，不靠颜色唯一编码）、来源分布、高频/回归列表、探针 5 规则表（js_error≥3 / http_5xx≥1 / http_403≥3 / slow_api≥5 且 ≥3000ms / auth_401≥5）、每日扫描 02:20 参考、心跳、备份 JSONL 先成功才删（fail-closed、分批≤500、180 天参考）、长时 AI/解析接口白名单避免假单。
   - 只读视角可看不可操作并解释 `feedback:manage`；管理员“立即巡检/执行每日扫描”需 confirm，本地模拟写入结果/心跳；手动与只读切换、刷新。
4. **`feedback-close-loop` 修复验证与回访闭环**
   - 修复通知卡（FB-2026-0042，含处理说明、更新日志摘要）→ 验证三选一：已解决 / 还没解决 / 不确定；可补充说明；“稍后处理”。
   - 已解决 → 可选 1–5 分 CSAT（1 很不满意…5 很满意，可跳过、不强制、不反复追问）；说明 CSAT=4–5 分÷有效评分、回收率=有效评分÷送达；合成汇总 CSAT 84%、回收率 32%、低样本 n<5 聚合。
   - 还没解决 → 重新打开/补充复现：新单 FB-2026-0052 回归关联原单 FB-2026-0042，**原终态保留审计**、追加时间线、通知处理人（通知失败不影响状态）；无需重复填写全部信息。
   - 通知偏好：状态变更/修复回访/产品更新（默认未勾选）/免打扰时段；可保存、退出/重新开启修复回访；不预勾选营销/研究同意。

## 二、规范、审计与验证升级

- `FEEDBACK_TEMPLATE_META` 扩为 **11 个可用模板**（P0 7 + P1 4），`FEEDBACK_PLANNED_TEMPLATES` 仅保留 **1 个 P2 公共反馈板**；可用生成结果 **22**，P2 保留 2（全部 24 的完整 roadmap 不变）。
- 审计规则 20 → **26 条**，新增 6 条 P1 守卫：
  - `ai.draft-editable`：AI/规则草稿可编辑、有人工确认/不自动提交、兜底标识可见；
  - `ai.voice-fallback`：语音仅采集入口、失败可改用文字、不扩展通用语音设计；
  - `outcome.tri-state`：三态可跳过、正确率注明不是真实准确率、已反馈分母；
  - `outcome.per-item-optional`：逐条标记为可选增强、漏识别/多识别/备注基线；
  - `monitor.ops-signals`：探针阈值≥3000ms、心跳、备份失败不删 fail-closed、只读/管理员权限解释；
  - `loop.verify-options`：已解决/还没解决/不确定、CSAT 可跳过、重开路径。
- 内建 **22 原型均 feedback audit（26/26）与 generic design_validate 双 pass / 100**；`verify` / `verify({save:true})` / `save-prototype` 继续支持 P1 模板。
- `patterns`/`templates`/`template`/`pattern` 已更新 P1 可生成；`feedback-public-board` 仍为 P2 planned；`scaffold` 未开放时明确提示 P2。
- 文档更新：`docs/user-feedback.md`（v2.47.0 使用/规范/P1 口径）、`skills/design-user-feedback.md`、`docs/user-feedback-research.md` 实施状态、`docs/mcp.md` 版本标题。
- 工具/技能/入口/MCP/registry 计数保持 **24 工具 / 13 技能**；`design_entry` 用户反馈路线与模块货架、commands、guardrail、nextCalls 更新到 P1（22 原型/26 审计/P1 已交付/P2 保留）；MCP manifest 重建。

## 三、测试与发布

- `tests/user-feedback.test.mjs` 从 254 增至 **335 checks**：覆盖 11 模板 ×2 视口生成、脚本语法、自包含、无存储/网络、无障碍、关键交互、26 条审计、22 原型 verify 双 100、P1 4 模板各 2 视口、P1 守卫与文案、save-prototype、entry/skill/registry/MCP 集成。
- 全仓 verify：**40 个测试文件通过、2 个显式跳过（browser/ffmpeg）、0 失败**。
- 发布并重载运行态后，原生 `design_user_feedback` 与 CLI 实测 P1 模板 verify pass/100、save-prototype 可用。

## 边界

仅吸收契约与不变量，模板独立原创；AI 只出可编辑草稿、规则兜底、永不自动提交；语音仅作反馈采集入口，**通用语音交互设计仍另行独立立项**；P2 保留且不复制 Fider AGPL 代码。本模块不是生产 SDK/后端/DDL/客服系统或合规认证。

## [2.46.0] - 2026-12-16

# v2.46.0 — 用户反馈与闭环模块（`design_user_feedback` / `design-user-feedback`）

Design Hub 新增第 **24** 个工具 `design_user_feedback` 与第 **13** 个技能 `design-user-feedback`。本版本交付 **Phase 1（P0）**：设计原则、规范、契约与不变量参考、7 个 P0 模式 × desktop/mobile = **14 个原创自包含交互 HTML 原型**、20 条反馈专项启发式审计、`verify` 组合校验、Host 内 `save-prototype` 与 22 项验收清单；P1/P2 保留在后续版本范围。

## 已确认决策与范围

- 工具/技能命名：`design_user_feedback` / `design-user-feedback`。
- **保留 P2**：公共反馈板/路线图/更新日志保留在范围内，不砍范围；P1 4 个模式（AI 草稿与语音反馈、结果评价、洞察与自动监察、修复回访）与 P2 1 个模式（公共反馈板）已定义规范/模式/契约，生成器在后续版本交付。
- **四态 + 类型文案**：`open/processing/fixed/dropped` 为核心枚举；bug/feature 分叉状态文案（待处理/待评估、处理中/评估中、已修复/已上线、不处理/不采纳）。`needs_info/duplicate_of/planned_release/regression_of` 只做关系或标记，不新增状态。
- **AI 与语音纳入 P1，但边界明确**：AI 草稿只生成可编辑草稿，规则兜底、永不自动提交；语音反馈仅作为反馈采集的可选入口（按住说话/转写/静音/打断/重开/失败三态/文字回退）；**通用语音交互设计后续独立立项出模块/模板**，不在本模块扩展。
- **只吸收契约与不变量，模板独立原创**：吸收用户 RFID 与 activity-schedule-system 反馈模块的契约/不变量/已文档化模式；不复制项目源码、组件、DDL、品牌素材或数据。

## 新增内容

### 1. 知识库与规范（`lib/user-feedback-data.js` / `-specs.js` / `-contracts.js`）

- **12 条原则**：low-friction 就近低打扰、clarity-boundary 反馈≠客服/投诉、minimum-required 最少必填、draft-safety 草稿不丢、confirm-before-send 先确认再提交、privacy-by-default 数据最小化/知情同意、evidence-over-description 结构化证据、traceable-closed-loop 可追踪闭环、merge-with-transparency 幂等/去重/回归可信、human-accountable-ai AI 辅助但人负责、accessible-inclusive WCAG 2.2 AA、measurable-learning 指标驱动改进。
- **12 个模式**（P0 7 + P1 4 + P2 1 保留），每个含 whenToUse / anatomy / states / a11y / antiPatterns / metrics / relatedPrinciples / 来源。
- **12 个规范主题**：entry、form、context、screenshot、my-feedback、triage、accessibility（P0 详细）+ ai-voice、outcome、monitor、close-loop（P1）+ board（P2）；另有 states / roles / decisions 主题。
- **契约与不变量参考**：7 个实体；幂等 + 三层去重/回归；指纹含 appId/租户、探针不含 message；12 个 `FB-*` 错误码及 UI 动作；**15 条不变量**（身份/归因唯一源、失败≠空、通知失败不回滚、清理先备份失败不删、FORCE RLS/SET LOCAL、输入值永不采集等）；自动监察默认参考（5 探针规则、promote/regression/cleanup/heartbeat）；保留期；指标口径；API 轮廓。
- **22 项验收清单**：experience / accessibility / privacy / contract / operations / ai / analytics / community。

### 2. P0 7 个原创模板 × desktop/mobile = 14 个自包含 HTML 原型（`lib/user-feedback-templates.js`）

- `feedback-entry`：可拖拽悬浮球/角标/安全区/抽屉菜单/焦点归还/不打断；反馈≠客服边界。
- `feedback-bug-form`：页面归属+自动定位信息+最少必填（发生了什么）+步骤/期望+附件上限/上传中禁提交+失败保留/复制/重试幂等说明。
- `feedback-feature-form`：想要什么/绕行/影响范围（只有我/我们店/全公司）/期望收益；不承诺排期。
- `feedback-context-evidence`：页面确认（是/最近页/点选/跳过）、点选高亮/触屏确认/Esc、白名单上下文预览/移除、**绝不读取示例输入值**、URL 去 query/hash。
- `feedback-screenshot-attachments`：模拟截图 canvas、矩形/箭头/文字、4 色、撤销/清空、原图+标注双附件、上限/移除/上传失败/主单不回滚。
- `feedback-my-feedback`：本人反馈/类型状态筛选/搜索/状态按类型文案/处理说明/时间线/`?focus=` 深链高亮/空态与加载失败区分。
- `feedback-admin-triage`：故障/需求双 Tab+待办计数/统计/筛选/列表→详情抽屉/合法下一状态/只读权限解释/事件时间线/409 冲突重载。

全部为 Design Hub 独立原创：内联 CSS/JS、无外部依赖/网络请求、无真实后端/模型/个人信息；light/dark、focus-visible、reduced-motion、role=status、触控目标与移动安全区。

### 3. 反馈专项审计 + verify + Host save-prototype

- **20 条反馈启发式规则**：入口边界、可访问名称、表单 label、错误文本、live region、焦点、减少动效、触控目标、草稿保留、不读存储/不发请求、上下文透明、附件隐私、AI 人工确认、类型状态文案、我的反馈时间线/深链、只读权限解释、原创自包含、合成演示、不复制项目源码、失败≠空。
- `design_user_feedback({ action: "verify", templateId, viewport })`：反馈 audit + 通用 `design_validate`；14 个内建原型均 **pass / 100**。支持 `save:true` 与 `save-prototype` 在 Host 内保存原型修订库（返回 id/修订/预览 URL/审计摘要，不通过 CLI/MCP 传大 HTML）。
- 与既有模块边界：只吸收契约/不变量；不复制 Fider AGPL 代码；`audit` 为启发式自检、不执行 HTML/JS，不是安全/无障碍/隐私/合规认证。

### 4. 工具/技能/入口/文档/测试集成

- `design_feedback` → `design_user_feedback`：第 24 个工具，**13 个 action**：list / principles / patterns / pattern / specs / contracts / templates / template / scaffold / audit / verify / save-prototype / checklist。
- 新技能 `design-user-feedback`（第 13 个技能，含便携 `skills/design-user-feedback.md`），已有 master 路由/全局提示/MCP instructions 已更新。
- `design_entry`：新路线 `user-feedback`、workflow、tool guide、module shelf（12 原则/12 模式/14 个 P0 原型/5 个规划模板）、guardrail、counts、commands、nextCalls；manifest/CLI/MCP 均为 **24 工具 / 13 技能**。
- CLI 别名：`design-hub feedback ...` / `design-hub user-feedback ...`。
- 文档：`docs/user-feedback.md`（使用与规范）、`docs/user-feedback-research.md`（完整调研与吸收清单/实施基线，含已确认决策）。
- 测试：新增 `tests/user-feedback.test.mjs`（254 checks：目录、原则、模式、四态/类型文案、规范、契约、14 模板生成/脚本语法/自包含/无障碍/关键交互、20 条审计、verify 双 100、save-prototype 持久化、entry/skill/registry/MCP）；既有计数断言同步到 24/13；全仓 verify：**40 个测试文件通过、2 个显式跳过（browser/ffmpeg）、0 失败**。

## 边界

用户反馈模块是设计规范、契约参考、启发式审计与原创本地原型，**不是**生产 SDK/后端/DDL/客服系统或合规认证；不替代真实用户研究、无障碍/安全/隐私/法务评审或压测。AI/语音通用交互属于后续独立模块；P1/P2 原型生成器为后续阶段，范围保留。

## [2.45.0] - 2026-12-16

# v2.45.0 — AI-native 组合校验（`verify`）与通用 `design_validate` 验收对齐

在 v2.44 的 audit/save-prototype 之上补齐“两类验收一次跑完”的闭环，并把 16 个原创原型对齐到 Design Hub 通用确定性验收规则。`design_ai_native` 仍是第 23 个工具、`design-ai-native` 仍是第 12 个技能，动作从 11 个扩展到 **12** 个（新增 `verify`）。

## 一、模板通用验收对齐（16 个内建原型现在双验收均 pass / 100）

v2.44 的 AI-native audit 全部通过，但用通用 `design_validate` 检验时（传入 markup + 从 `<style>` 提取的 CSS）暴露 1 error + 2 warning；本次从共享 CSS 根因修复：

- **`type.min-size` error**：`.ai-kbd` 的 `font-size:11px` → `12px`，所有字号 ≥12px。
- **`space.grid` warning**：共享 CSS 中所有 padding/margin/gap 值经 `snapSpacing()` 对齐到 4 的倍数（10→12、6→8、18→20、9→8、13→12、5→4、14→16、11→12、7→8）；4px 网格检查 0 finding。
- **`color.hardcoded` warning**：新增语义 `--ai-on-accent` 令牌替代字面 `color:#fff`；`:root` 与暗色覆盖的设计令牌声明改为逐行书写（`formatTokenBlocks()`），使 token 声明从硬编码颜色启发式豁免；0 finding。
- 16 个原创原型（8 模式 × desktop/mobile）保持自包含本地交互 HTML（无外部请求、无真实模型），现在 **AI-native audit（19 条）与通用 design_validate 均为 pass / 100 分、0 finding**。

## 二、新增 `verify`：AI-native audit + 通用 design_validate 组合校验

```js
design_ai_native({ action: 'verify', templateId: 'ai-approval-checkpoint', viewport: 'mobile' })
design_ai_native({ action: 'verify', markup, css, schedule }) // 自定义；仅 schedule 也可
design_ai_native({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop', save: true, projectPath, title?, name?, note? })
```

- 运行 **AI-native 启发式审计（19 条：interface 9 + scheduling 10）** 与既有 **`design_validate` 确定性规则**（对比度、最小字号、4px 间距、硬编码颜色、alt/按钮名称/占位符/焦点/减少动效等），合并结果。
- 返回：`{ ok:true, action:'verify', templateId?, viewport?, filename?, bytes?, verdict:'pass'|'needs-attention'|'fail', score, errors, warnings, checks:{ aiNative:{verdict,score,errors,warnings,findings,rules}, genericDesign:null|{verdict,score,errors,warnings,findings,checks,manualCount} }, boundary, next }`。
  - `errors = aiNative.errors + genericDesign.errors`、`warnings` 同理；任一 error 即 `fail`；无 error 有 warning 为 `needs-attention`；全通过 `pass`。
  - `score = genericDesign ? Math.round((aiNative.score + genericDesign.score)/2) : aiNative.score`。
  - 仅提供 `schedule` 时通用界面验收为 `genericDesign:null`，仅用 audit 判定。
- **内建模板**：16 个 `verify({ templateId, viewport })` 全部 `pass / 100 / errors 0 / warnings 0`，同时 `checks.aiNative` 与 `checks.genericDesign` 均 pass 100、0 finding。
- **自定义界面示例**：合规 markup+CSS（无硬编码颜色）→ pass 100；含内联 `outline:2px solid #333` → `needs-attention` / 98 分，`genericDesign.findings` 归因 `color.hardcoded`；缺 AI 标识/控制入口 → `fail`，AI audit 给 `AIN-001/002` 等 error 与修复；坏调度规格 → fail。
- **`save: true`**：仅 `templateId + viewport` 的内建模板支持；Host 在同一调用内保存原型到项目原型修订库，返回 `saved:true` 与 `prototype:{designId,revision,title,prototype,previewUrl,filename,bytes,audit}`；默认 `save:false`，`verify` 为纯计算不写项目（测试断言不创建 `.design-hub`）。自定义 `markup` 带 `save:true` 返回 `saved:false` + `saveError`；`templateId` 与 `markup/css` 同时传、`templateId` 混入 `schedule` 均返回 `ok:false` 与错误。
- 错误参数：空输入、未知模板、非法 schedule JSON 等返回 `ok:false, action:'verify'` 与可用说明；`runAiNative({action:'verify',...})` 同样支持纯校验；`runAiNative({action:'verify',save:true})` 不访问文件系统（save 只在 Host 工具路径生效）。
- 新渲染 `renderAiNativeVerify`：输出合并 verdict/score、AI-native 审计摘要及 findings、通用 design_validate 摘要及 findings、可选保存摘要、下一步（save-prototype / design_gate / design_evidence）与边界。
- **边界**：verify 不运行真实浏览器渲染/交互、不验证真实模型行为/运行时强制隔离/性能；AI audit 是启发式、通用 design_validate 是确定性静态规则；两者通过不等于生产/无障碍/安全/隐私/合规认证，仍需 design_gate、证据与人工评审。

## 三、接入与文档

- `lib/ai-native.js`：`AI_NATIVE_ACTIONS` 11→12（`verify`）；新增 `verifyAiNative()`（import `validateDesign` from `./validate.js`）；`runAiNative` / `renderAiNativeResult` 支持 verify；list next 增加 verify；`renderAiNativeVerify`。
- `lib/ai-native-templates.js`：新增 `formatTokenBlocks` / `snapSpacing` / `AI_PREPARED_CSS`，page() 输出准备后的共享 CSS；`--ai-on-accent`、≥12px、4px 网格、逐行 token；保持 16 原型自包含与 AI-native audit 全通过。
- `index.js`：import `verifyAiNative`；description 更新 12 动作与 verify/100 分；schema 新增 `save` boolean、action description 加 verify；execute 分支 `verify`（纯校验；`save:true` 且内建模板时复用 `saveAiNativePrototype` 合并 `saved/prototype` 或 `saveError`）。
- `lib/entry.js`：TOOL_GUIDE actions/说明加 verify；场景路线/workflow/commands/nextCalls/compact/full/goal/guardrail 加 verify 组合校验说明与边界。
- `lib/skill.js` + `skills/design-ai-native.md`（新增 verify 章节、用法/示例/边界）、`skills/design-master.md`、`skills/design-hub-cli.md` 同步；全局提示加入 verify 组合校验（内建模板均 100 分）。
- `lib/mcp-server.js` instructions 加 `verify（audit + 通用 design_validate 组合校验…）`，仍 <4096 bytes（实测约 3730）；registry 新增 `ai-native-verify` 能力；`lib/mcp-tool-manifest.json` 重建（23 工具，紧凑 schema 约 50.3KB）。
- 文档：`docs/ai-native.md`（模块清单/动作/参数/5.6 组合校验/测试 192）、`README.md`（v2.43–v2.45 章节、v2.45 段落、测试 192）、`ENTRY.md`（verify 示例/动作）、`docs/mcp.md`（v2.45.0、192 项、verify schema/验证记录）；包版本/注册表/CHANGELOG 由 release prepare 更新。

## 四、测试

- `tests/ai-native.test.mjs`：**192 项通过**（v2.44 161 + 新增 31 项：verify 16 内建模板逐个双 pass/100、自定义合格双通过、内联硬编码颜色→needs-attention + `color.hardcoded` 归因、缺标识/控制 fail、仅调度 pass/fail/`genericDesign:null`、非法输入、渲染 pass/fail/error、`verify save:true` 保存/摘要无 html/持久化/标题备注、默认 save:false 不写项目、自定义 markup saveError、未知模板错误、临时目录清理）。
- 回归：entry 86、mcp 96、skills 77、dsh-design 82、mobile-auth-components 319、mobile-auth 170、mobile-auth-p2 70；全仓 `node scripts/verify.mjs`：**39 passed, 2 skipped, 0 failed**。
- 发布后计划实测：重载后 Host/runtime 2.45.0、23 工具；原生/CLI/MCP 的 verify（内建 100、自定义 warning、坏调度 fail、save:true 保存与自动审计）；verify 保存的原型可在原型库读到；MCP serverInfo 2.45.0、listTools 23、RESULT ok；核对远端/工作区与运行态。

## 五、边界

模板 CSS 对齐与 verify 仅提升静态验收一致性，不执行真实浏览器交互/真实模型/性能测试；通用 design_validate 的手动清单（manual）与 AI-native audit 的启发式 warning/error 仍需人工处理；save:true 仅保存内建模板原创原型；上游快照/指南引用边界同前。

## [2.44.0] - 2026-12-16

# v2.44.0 — AI-native 可执行启发式审计（audit）与 Host 内原型直存（save-prototype）

在 v2.43 的 AI-native 接口设计与访问调度模块之上补齐“可检查、可保存、可验收”的闭环：`design_ai_native` 仍是第 23 个工具、`design-ai-native` 仍是第 12 个技能，动作从 9 个扩展到 **11** 个（新增 `audit`、`save-prototype`）。

## 一、`audit`：19 条确定性启发式规则

```js
design_ai_native({ action: 'audit', templateId: 'ai-approval-checkpoint', viewport: 'mobile' })
design_ai_native({ action: 'audit', markup, css, schedule })
design_ai_native({ action: 'audit', schedule: { budgets: {…}, retry: {…}, idempotency: {…}, … } })
```

- 输入：`markup`（HTML/JSX 片段或完整 HTML；或 `templateId`+`viewport` 审计内建原型，二选一）、`css`（可选，markup 内嵌 `<style>` 合并检查）、`schedule`（AI 访问调度规格对象或 JSON 对象字符串）。空输入/非法 JSON/非对象 schedule/未知 templateId/templateId 与 markup 同时提供 → `ok:false` 与说明。
- 输出：`ok:true, action:'audit', scope:'interface'|'scheduling'|'both', verdict:'pass'|'needs-attention'|'fail', score, errors, warnings, infos, findings[], checked, rules, boundary`；`score = max(0, 100 - errors*15 - warnings*5)`；`verdict = errors>0 ? 'fail' : warnings>0 ? 'needs-attention' : 'pass'`；finding 含 `ruleId / severity / category / title / where / expected / actual / fix / principle`。
- **interface 9 条（AIN-001…009）**：AI 使用/生成标识（error）；可停止/取消/拒绝/撤销/重试/暂停/关闭等人类控制（error）；退款/外发/发送邮件/发布内容/付款/权限变更/删除数据等有后果动作确认门（error）；来源/引用/不确定性（warning）；aria-live / role=status|log|alert 可访问状态播报（warning）；`:focus-visible` + `prefers-reduced-motion`（warning；无 CSS 时提示未核对）；涉及记忆/数据/偏好时提供临时会话/清除/关闭/停用等可撤回控制（warning）；非 AI 回退/手工/人工路径（warning）；禁止自动批准/默认批准/自动执行退款/自动发送邮件文案（error；排除「不自动发送邮件」「不得自动批准」等否定表达）。
- **scheduling 10 条（AIN-SCH-001…010）**：预算（error）；限流 + Retry-After（warning/禁用 error）；安全有限重试（error：maxAttempts 1–5、指数退避、jitter、honorRetryAfter、可重试类别不得已含 validation/security/permission）；幂等（error）；≥2 队列等级 + fairness/权重（warning）；approval.requiredFor/approvalToken（warning）；locks/leases 带 TTL 或 revisionCheck（warning）；jobs 异步长任务状态机含终态 + cancel（warning）；observability.traceId + audit（error）与 redact/fields（warning）；circuitBreaker/fallback（warning）。
- **内建原型全部通过**：16 个原创模板（8 模式 × desktop/mobile）经 audit 均为 `pass / 100`、0 error / 0 warning；模板公共 footer 增加持续 AI 生成/可能出错提示与非 AI 回退说明，保持本地演示（无真实模型/网络/用户数据）。
- 渲染：Markdown 摘要、finding 表（严重度/规则/位置/实际/修复）与逐项修复说明、规则覆盖、边界声明。
- **边界**：启发式关键词/结构自检，不执行 HTML/JS、不解析完整 DOM、不是安全扫描器/无障碍认证/法律意见/合规审计、不验证真实模型/运行时隔离/性能；error 必须修复、warning 逐项处理或记录例外，100 分不等于生产可用。

## 二、`save-prototype`：Host 内生成并保存原型（解决 16KiB 桥接限制）

```js
design_ai_native({ action: 'save-prototype', templateId: 'ai-approval-checkpoint', viewport: 'mobile', projectPath?, title?, name?, note? })
```

- 在 Host 进程内生成原创自包含 HTML 并直接调用既有原型修订库 `applyPrototype`（等价 `design_prototype({ action:'apply' })`）；调用方只发送 templateId/viewport 等小参数，**规避 CLI/MCP HTTP 桥接 16KiB 请求体上限**（此前 v2.43 通过桥接提交完整 HTML 会超限）。
- 返回 `{ ok:true, action:'save-prototype', templateId, patternId, name, viewport, filename, bytes, project, designId, revision, title, prototype:{id,name,title,currentRevision,revisions}, previewUrl, audit:{verdict,score,errors,warnings,findings}, notice }`；**不返回 html 字段**以控制上下文体积；生成内容已持久化，可用 `design_prototype({ action:'get', id, includeHtml:true })` 或 Prototype 标签页查看。
- 自动运行 `audit({ templateId, viewport })` 并返回摘要；仍需 `design_validate`、`design_gate`、证据与人工评审。
- 纯函数 `runAiNative` 中返回明确错误（需 Host 工具路径）；非法 templateId/viewport 返回 `ok:false` 与 available 列表；`index.js` 中 `design_ai_native` 改为接收 ctx 以便 resolveProjectDir/resolveSessionId 并调用原型库。

## 三、接入与文档

- `lib/ai-native-audit.js`（新增）：19 条规则目录、`auditAiNative()` 启发式引擎、score/verdict/findings。
- `lib/ai-native.js`：动作 9→11；profile.counts.auditRules=19；`runAiNative` 支持 audit、save-prototype 给出 Host 提示并导出 audit；renderer 增加 audit 与 save-prototype 摘要；scope/list next 同步。
- `index.js`：`design_ai_native` schema 新增 action enum（audit/save-prototype）、参数 `markup/css/schedule/projectPath/title/name/note`；新增 Host 层 `saveAiNativePrototype`（生成 → audit → applyPrototype）；注册工厂传入 ctx；描述更新为 19 条规则/直存/边界。
- `lib/entry.js`：TOOL_GUIDE actions 11 项；manifest counts 新增 `aiNativeAuditRules:19`；nextCalls 增 audit/save-prototype；场景路线/workflow/commands/compact/full/goal/overview/guardrail 增加 audit 与 save-prototype 说明与边界（启发式非安全扫描、save-prototype 写项目原型库）。
- `lib/skill.js` + `skills/design-ai-native.md` + `skills/design-master.md` + `skills/design-hub-cli.md`：描述/路由/命令/完整审计规则与合格 schedule 示例、save-prototype 行为与边界同步。
- `lib/mcp-server.js` instructions（仍 <4096 bytes，实测约 3581 bytes）说明 audit/save-prototype 与启发式边界；`lib/mcp-tool-manifest.json` 重建（23 工具，紧凑 schema 约 49.8KB→文档约 49KB）。
- `lib/plugin-registry.js`：新增能力 `ai-native-audit`、`ai-native-prototype-save`，关联说明更新为含 19 条审计规则/原型直存；`package.json`/`scripts/verify.mjs` 纳入 `lib/ai-native-audit.js`。
- 文档更新：README、ENTRY、docs/ai-native.md（新增 5.4 审计与 5.5 直存章节、模块清单、动作与边界）、docs/mcp.md（v2.44.0）、docs/MAINTENANCE.md；release notes 本文件。

## 四、测试

- `tests/ai-native.test.mjs`：**161 项通过**（原 113 + 新增 48 项：19 规则目录、16 个内建模板逐个 pass/100、缺少 AI 标识/控制等错误与可操作修复、CSS focus-visible/reduced-motion 缺失、确认门缺失/具备、否定表达不误报、自动批准危险文案、隐私控制缺失、合格 schedule 100 分、JSON 字符串、坏 schedule 全规则/部分 schedule、误把 validation 列入可重试、合并范围、非法输入与渲染、audit 参数/schema、save-prototype 首次保存/返回摘要无 html/previewUrl/自动审计/持久化到原型库、第二次保存不同模板、非法模板与视口、渲染、临时目录清理）。
- 回归：entry 86、mcp 96、skills 77、dsh-design 82、mobile-auth-components 319、mobile-auth 170、mobile-auth-p2 70；全仓 `node scripts/verify.mjs`：**39 passed, 2 skipped, 0 failed**。
- 发布后计划重载运行态并实测：原生 `design_ai_native` audit（内建/自定义/坏 schedule）与 save-prototype（临时项目，返回 id/修订/自动审计）、`design_prototype get` 读取持久化、CLI 与 MCP `audit`/`save-prototype`（实测绕开桥接 16KiB 限制）、`design_entry` / MCP serverInfo 2.44.0、最终发布审计。

## 五、边界

启发式审计不是安全扫描、无障碍认证、合规审计或运行验证；save-prototype 是本地演示原型起点，不替代 design_validate/design_gate/真实用户与无障碍/安全/隐私/法务/压力测试；上游快照与指南引用边界同 v2.43 不变。

## [2.43.2] - 2026-12-16

# v2.43.2 — 为 CLI 补上 `ai-native` 别名

v2.43.0/v2.43.1 文档、技能、入口命令与 CLI 示例均使用 `design-hub ai-native action=...`，但 `bin/design-hub.mjs` 的 `ALIASES` 漏注册该别名，实际会报「未知命令：ai-native」。本次修复：

- `bin/design-hub.mjs`：`ALIASES` 新增 `'ai-native': 'design_ai_native'` 与 `ai_native: 'design_ai_native'`；`design-hub ai-native action=list|principles|patterns|pattern|scheduling|templates|template|scaffold|checklist` 现在与 `design-hub call design_ai_native ...` 等价，帮助页别名列表也会显示 `ai-native`。
- `tests/ai-native.test.mjs`：既有「entry commands AI-native」检查增加断言，要求 `bin/design-hub.mjs` 注册 `'ai-native': 'design_ai_native'`（检查总数仍为 113）。
- 文档版本号同步为 v2.43.2（docs/mcp.md、docs/ai-native.md 注明）。
- 无工具 schema/HTML 原型/知识数据行为变更。

发布后实测：`design-hub ai-native action=list` 等 CLI 动作、`--json` 结果包络（`{ok:true,tool:'design_ai_native',result:{...}}`）、scaffold 输出/文件写出与非法参数返回；重载运行态后再次检查 Host 版本 2.43.2、23 工具、12 技能。

## [2.43.1] - 2026-12-16

# v2.43.1 — 修复 design_entry 工具 schema 描述中的旧工具/技能计数

v2.43.0 新增 `design_ai_native`（第 23 个工具）与 `design-ai-native`（第 12 个技能）后，运行态全局提示、入口渲染与 MCP instructions 已更新；但 `design_entry` 的工具 schema 描述仍写着旧的「22 个工具 / 11 个技能」，`section` 的 description 也仍为「tools（22 个工具）」且未提及 AI-native 模块。本次修复：

- `index.js`：`design_entry` description 更新为 **23 个工具速查 / 12 个技能**，加入「AI-native 接口设计与访问调度（11 条设计原则 / 8 个界面模式 / 16 个原创自包含 HTML 原型 / 10 个调度模式 / 上游开放许可快照）」；`section.description` 更新为 `tools（23 个工具）` 并在 `modules` 描述加入 AI-native 模块。
- 重新生成 `lib/mcp-tool-manifest.json`，让 MCP `tools/list` 中 `design_entry` 的描述/schema 同步（仍为 23 个工具；紧凑 schema 约 49KB）。
- `tests/ai-native.test.mjs` 现有「describe tools includes 23rd tool」检查加强：断言 `design_entry` 描述含「全部 23 个工具速查、12 个技能」与「AI-native 接口设计与访问调度」，且 `section` 描述含 `tools（23 个工具）`（检查总数仍为 113）。
- 无功能行为/数据/API 变更；仅修复工具元数据与文档一致性。

测试：`tests/ai-native.test.mjs` 113 项、`tests/mcp.test.mjs` 96 项通过；全仓 `node scripts/verify.mjs` 39 passed / 2 skipped / 0 failed。发布后重载运行态并核对 `design_entry` 工具 schema 描述、MCP manifest 与服务信息版本 2.43.1。

## [2.43.0] - 2026-12-16

# v2.43.0 — 新增 AI-native 接口设计与 AI 访问调度模块（`design_ai_native`）

新增 Design Hub 第 **23** 个工具 **`design_ai_native`** 与第 **12** 个技能 **`design-ai-native`**，并通过 `design_entry`、全局提示、技能路由、MCP instructions、CLI 让所有访问 Design Hub 的 AI 都知道 **AI-native 界面如何设计**、**AI 的访问调度如何设计**。

## 一、新增模块内容（知识包版本 `2026.12.1`，捕获 `2026-12-16`）

- **11 条 AI-native 设计原则**：意图优先、能力与边界透明、人类保留控制权（取消/编辑/重试/撤销）、重要/不可逆操作先确认、有据可查/溯源与不确定性、结构化工件优先于无限聊天、渐进披露、具体诚实的过程与错误反馈、隐私与数据最小化、包容与无障碍/非 AI 回退、反馈评测与持续改进闭环。每条含 do / don't、自检问题、官方来源引用（`principles`，支持 category/query 过滤）。
- **8 个 AI-native 界面模式**：`agent-chat` 对话助手、`copilot-in-context` 上下文嵌入式副驾、`artifact-review` 生成工件审阅、`approval-checkpoint` 高风险动作审批、`long-running-task` 长任务进度与恢复、`ai-preferences-controls` AI 记忆/数据/偏好控制、`ai-access-console` AI 访问调度控制台、`agent-handoff` AI→人工无缝转接；每个含适用场景、解剖、状态、无障碍、反模式、指标、关联原则（`patterns` / `pattern({ id })`）。
- **16 个原创自包含可交互 HTML 原型**：8 模板 × `desktop` / `mobile`，每个约 15–19KB，内联 CSS/JS、无外部资源/网络请求/真实模型调用/真实用户数据；带响应式/暗色 CSS、可见焦点、语义按钮与标签、role=status/aria-live、progressbar、reduced-motion 降级；可在本地交互验证（示例提示/模拟流式/停止/引用/反馈/应用草稿/审批与拒绝/参数修改/暂停恢复取消/偏好保存/控制台刷新暂停与高负载/转人工同意与排队）。
- **AI 访问调度设计（`scheduling`）**：
  - 4 层架构：控制面 / 调度面 / 执行面 / 反馈与观测面；
  - 10 个模式：`discover-before-execute` 先发现后执行、`intent-routing` 意图路由与风险分级、`admission-budget` 准入预算、`priority-fair-queue` 优先级+加权公平+防饿死、`async-long-jobs` 异步长任务生命周期、`idempotency-retry` 幂等键+有限重试+退避抖动、`resource-leases` 租约锁+乐观并发、`context-output-budget` 上下文/输出预算、`streaming-backpressure` 流式事件/心跳/背压、`circuit-breaker-observability` 熔断/降级/全链路观测；
  - 8 字段请求信封、8 状态长任务状态机（queued/running/paused/awaiting-input/succeeded/failed/cancelled/expired）；
  - **Design Hub 参考访问策略**：4 类工具分级（read-only / generate-local / shared-write / high-risk-external）、入口模式、预算/并发建议、4 类错误重试规则（仅临时/429 可有限重试；写结果不确定仅在幂等键下重试或读状态核实）、审计字段与未来运行时演进。明确标注为设计建议、**不代表当前运行时已强制实施**。
- **16 项验收检查表**（`checklist`）：interface 8 + scheduling 8，支持 group/query 过滤。
- **11 个指南/标准来源**：Apple HIG Generative AI（页面变更记录 2026-06-08）/ Machine Learning、Google PAIR Guidebook v2 Patterns、Microsoft HAX Playbook、shadcn/ui AI Elements、OpenAI Apps SDK UI、MCP Apps、MCP Tasks（2025-11-25 experimental）、AG-UI、A2A（另记 Vercel AI Elements 迁移/弃用）。官方资料转述，不复制受限素材。

## 二、上游标准化模板调研与实际拉取

调研结论与许可记录见 `docs/ai-native-research.md`，快照与 SHA-256 见 `templates/ai-native/upstream/NOTICE.md`。

- **已拉取（开放许可，原样未修改，2026-12-16）**：
  - **OpenAI Apps SDK UI**（`openai/apps-sdk-ui`，MIT，commit `0f00143c7a639906f1621fe58e1b6be7b5bea46d`）：`LICENSE`、`README.md`、`.storybook-base/components/tokens.ts`（约 50KB 官方设计令牌参考）。MIT README 说明其为 ChatGPT Apps 的轻量可访问设计系统（设计令牌、Tailwind 4、Radix 组件、暗色/响应式工具）。
  - **MCP Apps / ext-apps**（`modelcontextprotocol/ext-apps`，Apache-2.0（新贡献）/ MIT（既有贡献）+ 文档 CC-BY-4.0，commit `ceb8dba531b4b381f9167b850ee30c221c806e8f`）：`LICENSE`、`README.md`、`examples/basic-host/index.html`、`examples/basic-host/sandbox.html`、`examples/basic-server-preact/mcp-app.html`、`examples/basic-server-preact/README.md`。官方示例壳引用构建期资源，仅作结构与契约参考，不是可直接运行的完整应用或安全沙箱。
- **仅标准/模式参考，未复制代码或素材**：当前官方 **shadcn/ui AI Elements**（复制进项目的 agentic 界面组合模式，无 npm 包）；**Vercel AI Elements**（README 明确迁移至 shadcn/ui、2026 年 11 月底弃用，故不拉取旧组件）；Apple HIG / PAIR / HAX（文档版权/非代码许可，仅引用）；AG-UI / A2A / MCP Tasks（协议概念，未复制 SDK）。
- 上游快照不参与运行时原创 HTML 生成，不代表上游对 Design Hub 认可。

## 三、接入

- `index.js`：注册 `design_ai_native` 为第 23 个工具，9 个动作 `list / principles / patterns / pattern / scheduling / templates / template / scaffold / checklist`，schema 含 `id / templateId / viewport / category / query / topic / group`；错误动作/category/origin/topic/group/template/viewport 返回 `ok:false` 与可选列表。
- `lib/ai-native-data.js`、`lib/ai-native-templates.js`、`lib/ai-native.js`：知识数据、16 个原创原型生成器、渲染/校验/动作分发。`validateAiNativeCatalog()` 校验目录/来源/模板/快照/文档。
- `lib/skill.js` + `skills/design-ai-native.md`：第 12 个全局技能；`design-master`、全局设计提示 `DESIGN_PROMPT_SECTION`（23 个工具索引/12 个技能）、`design-hub-cli` 技能内容同步 AI-native 路由/命令。`design-master` 便携副本同步。
- `lib/entry.js`：新增 `ai-native` 场景路线（关键词 AI-native、Copilot、审批门、长任务、AI 访问调度、限流、配额、幂等、熔断、MCP Apps、AG-UI、A2A 等）、workflow、模块清单/计数（`aiNativeSources/Principles/Patterns/OriginalTemplates/UpstreamSnapshots/Scaffolds/SchedulingPatterns/Checklist`）、CLI 命令、边界护栏；总览/目标/完整模块渲染已同步。
- `lib/mcp-server.js` + `lib/mcp-tool-manifest.json`：MCP instructions 更新为 23 个设计工具并说明 `design_ai_native`；manifest 重建（23 工具，紧凑 schema 约 48.8KB→文档约 49KB）；`--tools core` 仍为 9 个高频工具。
- `lib/plugin-registry.js`：版本 2.43.0，工具/技能加入 registry，新增能力 `ai-native-interface-design`、`ai-native-access-scheduling`、`ai-native-prototypes`、`ai-native-upstream-snapshots` 与关联说明；`scripts/verify.mjs` 校验新增交付物与 registry 工具/技能。
- `package.json` files 新增 3 个 lib 文件与 `templates/ai-native/upstream`。
- 文档：新增 `docs/ai-native.md`、`docs/ai-native-research.md`、`templates/ai-native/upstream/NOTICE.md`；更新 README（新增 v2.43 章节）、ENTRY、docs/mcp、docs/dsh-plugin-design、docs/mobile-auth*；既有文档的当前工具/技能计数与 verify 计数同步（23 工具/12 技能/39 passed）。

## 四、测试

- 新增 `tests/ai-native.test.mjs`：**113 项检查通过**（目录校验/计数/11 原则/8 模式/10 调度模式/4 层/16 检查表、完整调度策略字段、上游快照存在/许可/commit/文件大小、16 个原型逐个生成与 JS 语法/自包含/无网络/无障碍/交互标记、非法参数、全部渲染/工具 schema/执行/output render、mentions 23 工具/12 技能/entry goal/模块总览/技能/全局提示/MCP manifest/instructions/registry）。
- 回归：`entry` **86**、`mcp` **96**、`skills` **77**（原 74 + 3? 实际验证 77）、`dsh-design` **82**、`mobile-auth-components` **319**、`mobile-auth` **170**、`mobile-auth-p2` **70**；全仓 `node scripts/verify.mjs`：**39 passed, 2 skipped, 0 failed**（跳过项仍为既有浏览器取证与视频帧环境条件）。
- 发布后计划实测：重载 Host 后原生 `design_ai_native`（list/principles/patterns/pattern/scheduling/templates/template/scaffold desktop+mobile/invalid）、`design_entry({ goal: '设计 AI-native 助手界面与 AI 访问调度' })`；CLI `design-hub ai-native` 系列与 `design-hub tools`（23/12）；MCP serverInfo 2.43.0、listTools 23、callTool `design_ai_native`；并将原型 HTML 通过 `design_prototype apply`/`design_validate` 验证。

## 五、边界

AI-native 原则、模式、调度策略为 Design Hub adapter 整理与官方公开指南/协议转述，不是厂商认证、法律意见或合规审计；`designHubAccessPolicy` 是设计建议，不代表当前运行时已强制配额/队列/幂等/租约；16 个原创 HTML 原型是本地交互演示（不调用真实模型、无网络请求、无真实用户数据），不替代真实用户测试、无障碍/安全/隐私/法务评审、压力测试或生产审批实现；上游快照归原项目并按原许可使用、未修改、仅参考不参与运行时生成；MCP Tasks 为 experimental，协议可能演进；官方指南/组件与协议版本需接入前按最新官方来源复核。

## [2.42.0] - 2026-12-16

# v2.42.0 — P2 扩展 Provider 标准件（passkey / apple / google / enterprise-sso）

在 v2.41 的 16 个授权标准部件与核心 5 个逻辑模板（identity-chain + 企业微信/微信/抖音/支付宝）之上，新增 **4 家 P2 扩展 Provider 标准件 / 8 个实现变体**：Passkey（WebAuthn）、Sign in with Apple、Google OpenID Connect、企业 SSO（OIDC + SAML 2.0）。复用既有 **AuthProviderAdapter v1.0.0**、**AuthErrorTaxonomy（17 个 `AUTH_*` 错误码）** 与 16 个标准部件，**不新增页面模板、不重写状态机**。

## 新增动作与计数

- `design_mobile` 动作 20 → 22：新增 `auth-providers`（列表/分类/关键词过滤）、`auth-provider`（详情，支持 `variantId` 与别名）。
- 新计数：`authExtensionProviders:4`、`authExtensionVariants:8`、`authExtensionSources:22`、`authExtensionConformanceCases:21`；原有计数保持兼容：`templates:8`、`kitModules:25`、`loginTemplates:7`、`authFlows:5`、`authProviders:4`、`authVariants:11`、`authComponents:16`、`authErrorCodes:17`、`authConformanceCases:17`。
- 新包 `2026.12.3`、证据捕获 `2026-12-16`；`MOBILE_ACTIONS` 22；`design_mobile` 描述/schema 增加 `auth-providers`/`auth-provider`、`providerId`/`variantId`/`category` 扩展说明（分类 `passwordless` / `consumer-idp` / `enterprise-sso`）。
- `auth-contracts` 仍返回核心 4 家能力声明，新增 `extensionProviders` 摘要（4 家 / 8 变体）；`validateAuthProviderAdapter(adapter)` 扩展支持核心 4 家 + P2 4 家共 8 家 Provider 变体校验，并在声明 `supportsRefresh=true` 时继续要求 `refreshToken()`。

## 4 家扩展 Provider / 8 个实现变体

### `passkey` 通行密钥（Passkey / WebAuthn）— `passwordless`

- 变体：`platform-authenticator`（平台认证器/同步 Passkey；浏览器 WebAuthn `navigator.credentials.create/get` 或平台原生 API）、`cross-device-hybrid`（另一设备 hybrid；二维码/近距离校验由浏览器/OS 完成，RP 不将其当独立令牌）。
- 身份：`(provider=passkey, env, rpId, credentialId)`；`userHandle` 为 RP 作用域可选不透明值；保存公钥/算法、计数器、BE/BS；不跨 RP 匹配。
- 官方事实：W3C WebAuthn L3（官方页面标注 W3C Recommendation, 2026-08-25）与 L2、FIDO Alliance、Apple Passkeys、Google Passkey 支持环境。服务端一次性随机 challenge；验证 `clientDataJSON.type`（webauthn.create/get）、challenge、origin、RP ID hash、UP/UV 策略、签名与策略；注册保存 credentialId/公钥/签名计数/BE/BS；私钥/生物特征永不离开认证器；`signCount` 仅是风险信号，同步 Passkey 可始终为 0/不递增，需结合 BE/BS，不得仅凭计数异常判定克隆。
- 能力声明：entryType `web-authn-api`；scopes `publicKey`（非 OAuth scope）；`codeTTL` 说明为 N/A — challenge TTL 由服务端策略；`supportsRefresh/Revoke=false / N/A`；subjectTypes credentialId/userHandle。
- 信号映射（adapter 归一化）：`challenge_expired`→AUTH_EXPIRED；challenge/origin/rpId 不匹配或签名无效→AUTH_STATE_MISMATCH；重放→AUTH_TRANSACTION_CONSUMED；取消/超时→AUTH_CANCELLED；无凭证/认证器不可用→AUTH_PROVIDER_UNAVAILABLE；UV 失败或 signCount 异常→AUTH_RISK_CHALLENGE_REQUIRED。
- 专项场景 6 项（challenge replay、wrong origin/rpId、UV failed、no credential、signCount 0/anomaly、user cancelled）；并显式列出 unknown/to_verify（浏览器/OS 版本与条件 UI、相关 origin、hybrid 支持、原生平台 API 版本、企业 attestation 策略等）。

### `apple` Sign in with Apple — `consumer-idp`

- 变体：`native-app-sdk`（ASAuthorizationAppleIDProvider / ASAuthorizationAppleIDCredential）、`web-redirect`（Sign in with Apple JS / REST）。
- 身份：`(provider=apple, env, teamId, sub)`；官方 `id_token` 文档说明 `sub` 为唯一稳定标识且在同一 Apple 开发团队关联的 App 间相同；保留 teamId 作用域；邮箱可能为 `@privaterelay.appleid.com` 私密中继、姓名/邮箱可能仅首次提供，不作主键/自动合并依据。
- 官方事实：授权码为单次使用、5 分钟有效（Apple REST 文档）；授权端点 `https://appleid.apple.com/auth/authorize`；服务端 token 验证/兑换与 `client_secret` ES256 JWT（Team ID、Key ID、`.p8` 私钥，仅服务端，需轮换）；Apple 公钥验签并校验 iss/aud/exp/nonce；`id_token` 的 nonce 仅在请求传入时存在；撤销端点 `POST https://appleid.apple.com/auth/revoke`。原生使用 ASAuthorizationAppleIDProvider/Request 及 nonce；Web 使用 state/nonce/redirect_uri/response_mode。
- 能力声明：codeTTL 5 分钟单次；supportsRefresh/Revoke true（按 Apple 文档/响应）；subjectTypes sub/email；`to_verify` 标注原生 nonce 精确哈希/比对流程、client_secret 与 refresh_token 生命周期、各平台 SDK 字段差异、非 Apple 平台支持路径。
- 信号映射：取消→AUTH_CANCELLED；nonce/aud/iss 不匹配→AUTH_STATE_MISMATCH；code 过期/重放→AUTH_CODE_EXCHANGE_FAILED；无效 client_secret→AUTH_CONFIG_INVALID；invalid_grant/token 过期→AUTH_EXPIRED；上游不可用→AUTH_PROVIDER_UNAVAILABLE。
- 专项场景 5 项（含 `apple-email-relay-first-auth` 期望无错误且必须用 sub、不得用邮箱/姓名做主键，及 code reuse、invalid client secret、nonce/aud mismatch、取消）。

### `google` Google 登录（OpenID Connect）— `consumer-idp`

- 变体：`web-oidc`（服务端 OIDC 授权码流程）、`native-app-sdk`（Android Credential Manager Sign in with Google / iOS Google Sign-In SDK，具体 API/版本按官方文档）。
- 身份：`(provider=google, env, sub)`；`sub` 来自服务端验证后的 ID token；`email` 需 `email_verified`，只是可选联系线索，不作唯一主键或自动合并依据。
- 官方事实：OIDC 授权码流程；authorization endpoint/token endpoint/公钥/JWKS/Discovery 以 Google 官方文档与配置为准（当前文档为 `https://accounts.google.com/o/oauth2/v2/auth`、`https://oauth2.googleapis.com/token`）；`scope` 包含 `openid`（必需）及按最小化的 `profile`/`email`；`state`、`nonce`（仅提供一次、防重放）、`redirect_uri` 精确匹配；公共客户端按 RFC 9700 使用 PKCE；服务端用 Google 公钥/官方验证库校验 ID token 签名、`iss`、`aud`、`exp/iat`、`nonce`；原生客户端只取 ID token/一次性 `serverAuthCode`，由服务端验证/兑换，`client_secret` 与 refresh token 仅在服务端。
- 能力声明：scopes openid/profile/email；codeTTL 与 refresh/原生部分标 `to_verify`（核心文档未固定授权码秒数，按一次性短时效并测试 invalid_grant）；web supportsState yes；native entryType Credential Manager/SDK；subjectTypes sub/email。
- 信号映射：取消/拒绝→AUTH_CANCELLED；ID token iss/aud/nonce 不匹配或过期→AUTH_STATE_MISMATCH；invalid_grant/code 重放→AUTH_CODE_EXCHANGE_FAILED；invalid_client/SDK 配置→AUTH_CONFIG_INVALID；email 未验证/必要 claim 缺失→AUTH_IDENTITY_INCOMPLETE；上游不可用→AUTH_PROVIDER_UNAVAILABLE。
- 专项场景 4 项（ID token claim mismatch、email unverified、server auth code reuse、SDK misconfigured）。

### `enterprise-sso` 企业单点登录（OIDC / SAML 2.0）— `enterprise-sso`

- 变体：`oidc-pkce`（OIDC Authorization Code + PKCE + Discovery）、`saml2-websso`（SAML 2.0 SP-initiated Web Browser SSO）。
- 身份：OIDC `(provider=enterprise-sso, env, tenantId, issuer, "sub", sub)`；SAML `(provider=enterprise-sso, env, tenantId, idpEntityId, "NameID", nameIdFormat, nameIdValue)`；`NameID transient` 不适合长期主键；邮箱/UPN 仅作线索，禁止仅凭邮箱自动合并。
- 官方事实：OpenID Connect Core 1.0（errata 2）/ Discovery 1.0、RFC 7636 PKCE、RFC 9700；OASIS SAML 2.0 Core/Profiles/Bindings。OIDC：管理员登记或受控 Discovery（`/.well-known/openid-configuration`，防 SSRF/开放重定向）；授权码 + state/nonce/PKCE；租户 issuer JWKS 验签并校验 iss/aud/exp/iat/nonce、azp（多 aud 时）。SAML：AuthnRequest 唯一 ID/Issuer/ACS URL、RelayState 绑定 transaction；HTTP-POST 返回 Response 到 ACS；验证签名（预配置 IdP 证书、算法白名单、防 XML 签名包装/重复 ID）、Issuer/Audience/Destination/Recipient/InResponseTo、SubjectConfirmationData/Conditions 时间条件、Assertion ID 重放缓存；SP EntityID、时钟偏差、证书轮换。
- 能力声明：oidc scopes openid + 可选 profile/email、supportsState yes、refresh/revoke 标 to_verify；SAML supportsRefresh false（无 OAuth refresh）、supportsRevoke to_verify（SLO 依 IdP）、RelayState/InResponseTo 绑定；subjectTypes 区分 (iss,sub) 与 (IdP entityID, NameIDFormat, NameID)。
- 信号映射：未知租户/IdP 不可用→AUTH_PROVIDER_UNAVAILABLE；OIDC/SAML 签名/受众/InResponseTo 等→AUTH_STATE_MISMATCH；过期→AUTH_EXPIRED；断言/码重放→AUTH_TRANSACTION_CONSUMED；租户配置/证书错误→AUTH_CONFIG_INVALID；未验证邮箱不可自动关联→AUTH_IDENTITY_CONFLICT；无本地绑定/JIT 关闭→AUTH_BINDING_REQUIRED。
- 专项场景 6 项（unknown domain、OIDC claim mismatch、SAML invalid signature/wrapping、SAML expired/replay、email auto-link、tenant JIT policy）；大量未知项按租户 IdP metadata/官方文档标注为 to_verify。

## 结构化交付与复用

- `auth-provider` 详情返回：身份模型、官方入口/请求、服务端验证、未知/待核对、授权步骤、安全护栏、Adapter 方法映射（`buildAuthorizeRequest / exchangeCode / normalizeIdentity / mapError` 在这四类非传统 OAuth/联邦协议下的语义）、能力声明、归一化信号→`AUTH_*` 映射、专项一致性场景、官方来源（标题/URL/机构/更新时间）、`uiReuse`（`auth-provider-list.providers` 的入口元数据与可复用既有组件列表）。
- 全部官方来源 22 个、HTTPS 唯一 URL；`unknown/to_verify` 显式标注；不声称厂商审核/合规/认证结论。

## 接入入口/技能/MCP/文档

- `design_entry`：`TOOL_GUIDE`、manifest（新计数/扩展 Provider 列表/扩展目录）、`auth-login` 关键词（passkey/通行密钥/webauthn/fido2/apple/苹果登录/siwa/google/谷歌登录/gmail/企业sso/单点登录/sso/oidc/saml/身份提供方等）、路线/工作流步骤、CLI 命令、护栏与渲染（overview/modules/compact/list）全部同步。
- 技能：`design-mobile`（内嵌/便携，新增 P2 章节）、`design-master`、`design-hub-cli` 更新；`lib/mcp-server.js` instructions 新增 P2；`lib/plugin-registry.js` 新增能力 `mobile-auth-extension-providers` 及关联。
- MCP manifest 重新生成（22 工具，紧凑 schema 约 45.7KB）；`package.json` files 与 `scripts/verify.mjs` 必需文件加入 `lib/mobile-auth-p2-data.js`、`lib/mobile-auth-p2.js`、`docs/mobile-auth-providers.md`、`tests/mobile-auth-p2.test.mjs`。
- 新文档 `docs/mobile-auth-providers.md`；更新 README、ENTRY、docs/mcp.md、docs/mobile-auth.md、docs/mobile-auth-components.md、docs/MAINTENANCE.md、docs/dsh-plugin-design.md、skills/*。

## 测试与验收

- 新增 `tests/mobile-auth-p2.test.mjs`：**70 项检查通过**（目录/来源/能力声明校验、4 家×变体详情、别名、信号映射、21 专项场景、Passkey/Apple/Google/SSO 官方事实与边界断言、Adapter 校验器扩展支持、render、`design_mobile` 动作/错误/schema/工具执行、核心契约回归）。
- 回归：`mobile-auth-components` 319、`mobile-auth` 170、`entry` 86、`mcp` 96、`skills` 74、`dsh-design` 82；全仓 `node scripts/verify.mjs`：**38 passed, 2 skipped, 0 failed**。
- 发布后重载并实测原生 `design_mobile` `auth-providers`/`auth-provider`（含别名、variantId）、`design_entry` 路由、CLI、MCP（serverInfo 2.42.0 / listTools 22 / 新动作调用）与最终 publish 审计。

## 边界

P2 扩展 Provider 是官方公开标准/厂商文档摘录 + Design Hub adapter 契约与能力声明，不是平台官方 SDK、RP/SP/IdP 或后端实现；各项 `unknown/to_verify`（WebAuthn/平台 API 版本、Passkey 同步与 hybrid、Apple 原生 nonce/token/密钥生命周期与 client_secret 轮换、Google SDK 类名/版本/aud 配置与授权码 TTL、企业 IdP 元数据/证书/NameID/属性与 SLO 等）必须接入前按官方最新文档与真实环境复核；不构成认证/审核/合规结论。

## [2.41.0] - 2026-12-16

# v2.41.0 — 账号安全与恢复标准部件（P1 扩充）

在 v2.40 的 8 个 P0 授权基础部件与 AuthErrorTaxonomy / AuthProviderAdapter 契约之上，按既定路线追加 **8 个 P1 账号安全与恢复标准部件**，与 P0 合并为同一 `auth-components` 货架：**16 个标准部件 / 7 类**，支持 `phase: "P0" | "P1"` 过滤。沿用既有 `auth-components` / `auth-component` / `auth-kit` / `auth-contracts` 动作（仍 20 个动作），新增 `phase` 参数与 P1 元数据/演示，不改变 25 个通用部件/5 类计数。

## 新增 8 个 P1 标准部件（3 类）

每个部件包含 `id / phase / category / name / summary / intent / mapsToTemplates / mapsToStates / errorBindings / securityNotes / tokens / a11y / contract{props,events,slots,stateModel,composition} / demoSpec`，并生成 iOS / Android / HarmonyOS 三端本地自包含交互演示。

### `recovery-security`（3）

- **`account-recovery-panel` 账号恢复向导**：选择脱敏线索（手机号/邮箱）→ 发送验证码（6 位演示码 123456）→ 验证（错误计数、5 次上限后锁定）→ 设置新凭据（至少 12 位、两次一致）→ 完成（不自动登录，提示撤销其他设备会话）。统一提示不泄露账号是否存在；事件 `identify-submit`、`code-send`、`verify-submit`、`reset-submit`、`recovery-complete`、`locked`、`cancel`、`support-contact`；错误绑定 `AUTH_EXPIRED` / `AUTH_RATE_LIMITED` / `AUTH_RISK_CHALLENGE_REQUIRED` / `AUTH_ACCOUNT_DISABLED` / `AUTH_SESSION_ISSUE_FAILED` / `AUTH_CANCELLED`。
- **`reauth-dialog` 敏感操作二次验证对话框**：role=dialog + aria-modal、Tab 焦点陷阱、Esc/遮罩/取消关闭并回焦触发按钮；展示操作目的与影响、脱敏目标线索；失败保持对话框并提示剩余次数；成功签发短时（300 秒）、限定 scope（如 `unbind_identity`）、一次性的 reauth grant（演示不实际修改账号）。事件 `reauth-open`、`reauth-submit`、`reauth-success`、`reauth-failed`、`reauth-cancel`、`resend-code`；错误绑定 `AUTH_RISK_CHALLENGE_REQUIRED` / `AUTH_CANCELLED` / `AUTH_EXPIRED` / `AUTH_RATE_LIMITED` / `AUTH_SESSION_ISSUE_FAILED`。
- **`risk-challenge-panel` 风控验证挑战面板**：三种可插拔挑战 `device-approval`（模拟另一设备允许/拒绝）、`otp`（演示码 123456、限次 3）、`human-check`（仅本地复选演示）；展示挑战 ID/风险等级/过期；支持模拟过期、取消不静默放行、联系支持；事件 `challenge-verify`、`challenge-passed`、`challenge-failed`、`challenge-expired`、`challenge-cancel`、`support-open`；错误绑定 `AUTH_RISK_CHALLENGE_REQUIRED` / `AUTH_RATE_LIMITED` / `AUTH_EXPIRED` / `AUTH_CANCELLED` / `AUTH_ACCOUNT_DISABLED`。

### `sessions`（3）

- **`session-device-list` 登录设备与会话列表**：本机 + 两台其他设备（合成数据；其中一台带“新设备”文本风险标记）；可退出单个设备、退出其他所有设备（确认对话框说明影响范围；role=dialog、aria-modal、Tab 焦点陷阱、Esc/遮罩取消回焦）；退出本机后明确当前会话结束；每行退出按钮有含设备名的可访问名称。事件 `session-revoke-request`、`session-revoke-confirm`、`session-revoke-cancel`、`session-revoked`、`sessions-refresh`；错误绑定 `AUTH_SESSION_ISSUE_FAILED` / `AUTH_RISK_CHALLENGE_REQUIRED` / `AUTH_CANCELLED` / `AUTH_RATE_LIMITED`。
- **`account-switcher` 多账号切换面板**：唯一当前账号 + 工作账号（含未保存草稿提示）；切换前确认放弃草稿、切换后重置上下文并重绘当前账号；取消/失败保留原账号；添加账号发出 `add-account-start` 并说明走完整授权流程；退出当前账号发出 `sign-out-request`。事件 `account-switch-request`、`account-switch-confirm`、`account-switch-cancel`、`account-switched{fromAccountId,accountId,contextReset:true}`、`add-account-start`、`sign-out-request`；错误绑定 `AUTH_CANCELLED` / `AUTH_IDENTITY_CONFLICT` / `AUTH_PROVIDER_UNAVAILABLE` / `AUTH_RATE_LIMITED` / `AUTH_SESSION_ISSUE_FAILED`。
- **`guest-upgrade-sheet` 游客升级为正式账号面板**：升级前展示保留数据（购物车 3 件、收藏 2 项）与不迁移数据（本机缓存偏好）；支持手机号 + 验证码（123456）或模拟微信授权；已有账号冲突发出 `upgrade-existing-account` 并由冲突决策接管（不自动合并）；暂不升级/取消/Esc 均保留游客数据与游客状态。事件 `upgrade-open`、`upgrade-method-select`、`upgrade-contact-submit`、`upgrade-existing-account`、`upgrade-complete`、`upgrade-cancel`、`upgrade-later`；错误绑定 `AUTH_BINDING_REQUIRED` / `AUTH_IDENTITY_CONFLICT` / `AUTH_CANCELLED` / `AUTH_RATE_LIMITED` / `AUTH_RISK_CHALLENGE_REQUIRED`。

### `privacy`（2）

- **`auth-notice-preferences` 登录安全通知偏好**：应用内通知（强制、锁定）、邮箱（可模拟不可用并显示原因、禁用勾选）、短信、推送可选；强制安全事件（新设备/凭据修改/身份变更）不可关闭；可选提醒默认关闭；保存成功版本递增并展示已保存摘要；可模拟保存失败（保留编辑值、当前生效版本不变并重试）；恢复默认仅改编辑值；事件 `preferences-change`、`preferences-save`、`preferences-saved`、`preferences-reset`、`reauth-required`；错误绑定 `AUTH_RISK_CHALLENGE_REQUIRED` / `AUTH_SESSION_ISSUE_FAILED` / `AUTH_RATE_LIMITED`。
- **`third-party-sdk-notice` 第三方 SDK 与数据共享清单**：配置驱动示例数据（微信登录 SDK / 消息推送 SDK / 崩溃分析 SDK，明确标注示例非真实合规清单）；逐项可展开/收起查看运营方、数据类别、处理目的、SDK 版本与隐私政策路径；展示 policyVersion/updatedAt、必需/可选；隐私政策入口仅记录事件，不打开外链、不发网络请求；事件 `sdk-list-view`、`sdk-expand`、`sdk-privacy-open`、`policy-version-change`；错误绑定 `AUTH_CONFIG_INVALID` / `AUTH_CANCELLED` / `AUTH_IDENTITY_CONFLICT`。

## 入口、文档、MCP 与计数

- `design_mobile`：动作仍 20 个；`auth-components` 新增 `phase: "P0" | "P1"` 参数；`auth-component`/`auth-kit` 支持全部 16 个；返回 `phaseCounts {P0:8,P1:8}`。描述/schema 更新为 16 个标准部件（P0 8 + P1 8，7 类）并列出 P1 id/分类；`list` 计数新增 `authComponents:16`、`authComponentCategories:7`、`authP0Components:8`、`authP1Components:8`（`templates:8`、`kitModules:25`、`authErrorCodes:17` 等保持不变）。
- 演示：P1 8 个 × 3 端 = 24 个独立自包含 HTML（约 58–64KB/个）；叠加 P0 共 48 个独立演示；`auth-kit` 三端整合库各含 16 个独立 `srcdoc` 沙箱 iframe（约 1.10MB），7 类筛选 + 数量播报。
- `design_entry`：`TOOL_GUIDE`/manifest、`auth-login` 关键词（新增账号恢复、无法登录、二次验证、重认证、step-up、风控挑战、登录设备、设备管理、多账号切换、账号切换、游客升级、通知偏好、安全通知、第三方sdk、sdk清单、隐私清单、数据共享）、路线/工作流步骤、CLI 示例与护栏更新；manifest 计数 `mobileAuthComponents:16`、`mobileAuthComponentCategories:7`、`mobileAuthP0Components:8`、`mobileAuthP1Components:8`。
- 技能：`design-mobile`（内嵌/便携）、`design-master`、`design-hub-cli` 更新 P1 部件说明与示例；`lib/plugin-registry.js` 新增能力 `mobile-auth-p1-components` 及关联；`lib/mcp-server.js` instructions 更新 16 部件（P0 8 + P1 8）；`lib/mcp-tool-manifest.json` 重新生成（22 工具，紧凑 schema 约 44.4KB）。
- 文档：更新 `docs/mobile-auth-components.md`（新增 P1 章节/契约/边界）、`README.md`、`ENTRY.md`、`docs/mcp.md`、`docs/mobile-auth.md`、`docs/MAINTENANCE.md`、`docs/dsh-plugin-design.md`、`skills/*`；`package.json` files 与 `scripts/verify.mjs` 必需文件加入 `lib/mobile-auth-p1-components.js`。

## 验证

- `tests/mobile-auth-components.test.mjs`：**319 项检查通过**（原 P0 192 项断言扩展为 16 部件/7 类；新增 P1 元数据/契约、phase/category/query/providerId 过滤、8 个 P1 × 3 端演示生成/自包含/无网络/脚本语法/标记、3 个 16-iframe auth-kit、P1 渲染与 `design_mobile` 动作/P1 schema/工具执行断言）。
- 回归：`tests/mobile-auth.test.mjs` 170 项、`tests/entry.test.mjs` 85 项、`tests/mcp.test.mjs` 94 项、`tests/skills.test.mjs` 74 项、`tests/dsh-design.test.mjs` 82 项；全仓 `node scripts/verify.mjs`：**37 passed, 2 skipped, 0 failed**。
- 发布后重载运行态并实测原生 `design_mobile` P1 动作/契约渲染、`design_entry` P1 路由、CLI、MCP（serverInfo 2.41.0、listTools 22、P1 调用）；最终 publish 审计与远端核对。

## 边界

P1 8 个部件是本地 HTML/CSS/JS 演示与接口契约，不是生产组件包或可上线的身份/风控/会话/通知/SDK 合规实现；设备、会话、账号、风控挑战、通知与 SDK 清单均为合成演示数据（SDK 清单明确为示例），不连接真实身份/风控/会话/消息系统，不发起网络请求，不构成真实合规清单或法律证明。真实接入需服务端校验验证码/reauth grant、撤销范围与审计，并核对已登记 SDK 的运营方/数据/隐私政策。`AuthErrorTaxonomy`、`AuthProviderAdapter` 与 Provider 能力声明仍是设计/实现契约，`unknown/to_verify` 项需按官方最新文档与真实沙箱复核。

## [2.40.1] - 2026-12-16

# v2.40.1 — 授权标准部件契约计数与渲染修正

v2.40.0 的补丁版本，修正文档/控制台对 Provider 变体数量的歧义，并提升契约渲染与入口路由的准确性；功能与契约结构保持兼容。

## 修正

- **Provider 变体计数口径**：明确区分 `Provider 适配能力声明` 与逻辑模板总数——4 家 Provider 的 `AUTH_PROVIDER_CAPABILITIES` 共覆盖 **10 个实现变体**（企业微信 2 / 微信 3 / 抖音 2 / 支付宝 3）；`identity-chain` 另有 1 个 `authorization-code` 编排变体，因此 5 个逻辑模板合计 **11 个变体**。修正 README、ENTRY、docs/mobile-auth-components.md、docs/mcp.md、skills/design-mobile.md、CHANGELOG 与发布说明中的相关表述，避免把 11 个逻辑变体误写成 Provider 能力声明数量。
- **`auth-contracts` 返回与渲染增强**：返回新增 `providerVariantCount`（4 家全量时为 10，单 Provider 过滤时为对应变体数）；渲染头部显示“Provider 实现变体：10（另有 identity-chain 的 authorization-code 编排变体 1 个，逻辑模板变体合计 11）”；`AuthErrorTaxonomy` 的错误条目按 6 个分类标题分组输出（此前分类标题与条目分离）。
- **`design_entry` 目标路由权重**：auth-login 关键词补充“错误恢复”“授权标准部件”“授权标准件”“标准交互部件”“auth-contracts”，使“用授权标准部件做手机号绑定与错误恢复面板…”类目标优先命中“登录页交互原型 / 跨 App 授权登录逻辑”路线，而不是先命中通用移动部件路线。
- **测试**：`tests/mobile-auth-components.test.mjs` 增加 Provider 实现变体 = 10、逻辑模板总变体 = 11、identity-chain 编排变体、`providerVariantCount`、渲染按分类分组的断言；检查数 191 → **192 项通过**。回归：`mobile-auth` 170、`entry` 85、`mcp` 93；全仓 `node scripts/verify.mjs`：**37 passed, 2 skipped, 0 failed**。
- 文档与说明中的测试计数同步为 192；docs/mcp.md 验证记录更新为 v2.40.1。

## 边界（不变）

8 个 P0 授权标准部件仍为本地 HTML/CSS/JS 演示与接口契约；AuthErrorTaxonomy、AuthProviderAdapter、能力声明仍是设计/实现契约而非可执行 SDK/后端；`unknown/to_verify` 项需接入前按官方最新文档与真实沙箱复核。

## [2.40.0] - 2026-12-16

# v2.40.0 — 授权登录标准化部件与契约（P0）

在 v2.39.0 的 7 个登录交互原型 + 5 个跨 App 授权登录逻辑模板之上，把整页模板拆成可组合的 **8 个 P0 授权标准部件**，并补齐 **AuthErrorTaxonomy（17 个标准错误码）** 与 **AuthProviderAdapter v1.0.0** 契约。

## 新增 8 个 P0 授权标准部件（4 类）

新增 `design_mobile` 动作：`auth-components`（列表/分类/关键词/Provider 参数校验）、`auth-component`（详情；带 `platformId` 时附自包含演示 HTML）、`auth-kit`（整合部件库）。每个部件包含：
`summary / intent / mapsToTemplates / mapsToStates / errorBindings / securityNotes / tokens / a11y / contract{props,events,slots,stateModel,composition} / demoSpec`。

- **entry（1）**
  - `auth-provider-list` 第三方登录入口矩阵：ready / loading / not-installed / disabled / fallback；事件 `select`、`consent-blocked`、`fallback-select`。
- **authorize（4）**
  - `auth-scope-consent` 授权范围同意卡：必需 scope 锁定、可选默认未勾选、`consent-accepted` 带 policyVersion、`consent-declined`。
  - `auth-transaction-status` 授权交易状态面板：launching → authorizing → callback_received → exchanging_code → resolving_identity → 终态；可中止；有限重试每次新 transaction；安全失败不重试。
  - `qr-login-panel` 扫码登录面板：waiting / scanned / confirming / success / expired / cancelled；generation/TTL；刷新/过期作废旧码；原创示意二维码不可扫描；Provider 渲染可注入。
  - `auth-result-recovery` 授权结果与错误恢复面板：消费 AuthErrorTaxonomy 的 17 个标准码，按 severity/retryPolicy/actions 渲染；取消/拒绝中性展示，blocking 错误聚焦并向读屏播报。
- **binding（2）**
  - `phone-bind-form` 手机号/邮箱绑定表单：联系方式切换与校验、6 位验证码（演示码 123456）、发送倒计时、已有账号发出 `bind-conflict` 不自动合并；契约声明复用现有 `otp-input`。
  - `account-conflict-resolver` 账号冲突/多账号决策器：脱敏候选最多可见 2 个、默认不选择、验证后绑定/登录已有/切换/取消、合并前二次验证、不可逆影响说明；事件 `decision`、`step-up-submit`、`merge-confirmed`。
- **account（1）**
  - `linked-identity-list` 已绑定登录方式列表：bound/unbound 等状态徽标、绑定、解绑确认对话框（role=dialog、aria-modal、Tab 焦点陷阱、Esc/遮罩取消并回焦）、“至少保留一种方式”守卫；事件 `bind-request`、`unbind-request`、`unbind-confirm`、`unbind-cancel`、`guard-blocked`。

**演示**：8 个部件 × 3 端 = 24 个独立自包含 HTML（约 53–66KB/个；`auth-provider-list-ios.html`、`auth-scope-consent-ios.html`、`auth-transaction-status-ios.html`、`auth-qr-login-panel-ios.html`、`auth-result-recovery-ios.html`、`auth-phone-bind-form-ios.html`、`auth-account-conflict-resolver-ios.html`、`auth-linked-identity-list-ios.html` 等）；另有 3 个 `auth-kit-<platform>.html` 整合库（约 534KB：8 个 `sandbox="allow-scripts"` 的 `srcdoc` iframe，内嵌 HTML 经 `<` 转义防 `</script>` 注入；4 类筛选 + 数量播报）。本地演示不发真实网络/第三方授权/短信/邮件/二维码，不包含真实凭据或账号数据。新增货架不改变原 25 个通用部件 / 5 类计数。

## AuthErrorTaxonomy（17 个标准错误码 / 6 类）

新增 `auth-contracts` 动作（可按 providerId/flowId 过滤）返回：
- 17 个 `AUTH_*` 码：`AUTH_CANCELLED`、`AUTH_DENIED`、`AUTH_EXPIRED`、`AUTH_STATE_MISMATCH`、`AUTH_TRANSACTION_CONSUMED`、`AUTH_PROVIDER_UNAVAILABLE`、`AUTH_RATE_LIMITED`、`AUTH_NETWORK_RETRYABLE`、`AUTH_UPSTREAM_ERROR`、`AUTH_CODE_EXCHANGE_FAILED`、`AUTH_IDENTITY_INCOMPLETE`、`AUTH_CONFIG_INVALID`、`AUTH_BINDING_REQUIRED`、`AUTH_IDENTITY_CONFLICT`、`AUTH_ACCOUNT_DISABLED`、`AUTH_RISK_CHALLENGE_REQUIRED`、`AUTH_SESSION_ISSUE_FAILED`；
- 每条含 `category / severity / flowState / presentation / messageKey / defaultMessage / retryPolicy{mode,maxAttempts,requiresNewTransaction,requiresNewUserGesture,backoff} / actions / announce / telemetryEvent / securityEvent`；
- 关键策略：用户取消/拒绝为 info 且不自动重试；`AUTH_STATE_MISMATCH`、`AUTH_TRANSACTION_CONSUMED` 为 blocking 且 `retryPolicy.mode='none'`；有限重试明确 `maxAttempts`（RATE_LIMITED 3、NETWORK_RETRYABLE 3、UPSTREAM_ERROR 2、SESSION_ISSUE_FAILED 2）且需新 transaction 的错误每次重试必须新发起；`AUTH_IDENTITY_CONFLICT` 恢复动作为验证绑定/登录已有/切换/取消，无自动合并；
- 已核实信号映射：微信 SDK `-2`→AUTH_CANCELLED、`-4`→AUTH_DENIED；微信 OAuth `40029`→AUTH_CODE_EXCHANGE_FAILED、`45011`→AUTH_RATE_LIMITED（附官方来源 URL 与说明）；未映射信号由 `mapProviderSignal` 安全落入 `AUTH_UPSTREAM_ERROR` 并提示 adapter 显式映射，不直接展示原始 Provider 错误；
- `findAuthError(code)`、`listAuthErrorTaxonomy({category,query})` 可查询。

## AuthProviderAdapter v1.0.0 契约 + 4 家能力声明

- **必须属性**：`provider / variant / contractVersion / capabilities / evidence`。
- **必须方法**：`buildAuthorizeRequest`、`exchangeCode`、`normalizeIdentity`、`mapError`；**可选**：`fetchProfile`、`refreshToken`（声明 supportsRefresh=true 时必须实现）、`revokeToken`。每个方法声明输入/输出字段与安全约束（secret 不出现于请求、仅服务端换码、不重放 code、不信任客户端身份、错误返回标准 AUTH_*）。
- **能力字段**：`entryType / scopes / codeTTL / supportsState / supportsRefresh / supportsRevoke / requiresInstalledApp / subjectTypes / unknowns`；**16 条不变量**沿用全部安全规则；**17 个一致性场景**（allow-new/existing/union-cross-app、deny、cancel、expired、state-mismatch、transaction-consumed、provider-unavailable、network-retryable、rate-limited、identity-incomplete、config-invalid、identity-conflict、account-disabled、risk-challenge、session-issue-failed）。
- **4 家 Provider、10 个实现变体能力声明**（`AUTH_PROVIDER_CAPABILITIES`；另有 identity-chain 的 `authorization-code` 编排变体，5 个逻辑模板共 11 个变体）：
  - 企业微信 `wecom`：`in-app-oauth` / `web-login`；scope/时效/成员 userid vs 非成员 openid；`supportsRefresh: unknown`、`supportsRevoke: not_specified_in_cited_docs`；不同应用形态 token、敏感字段等 unknown 明示。
  - 微信 `wechat`：`native-app-sdk` / `web-qr-login` / `app-scan-qr`；scope 分别仅 `snsapi_userinfo` / `snsapi_login` / 应用拥有 scope；前两者 code 10 分钟一次、refresh 约 30 天；`app-scan-qr` 的 authCode TTL/refresh/revoke 标为 `to_verify`；unionid 条件、快速登录版本、SDK 扫码票据等 unknown 明示。
  - 抖音 `douyin`：`native-app-sdk` / `web-scan-login`；`user_info`、网站扫码登录/JS Bridge 条件；authCode TTL、refresh/revoke、SDK 方法名、`union_id/unionid` 命名与条件等 `to_verify`/unknown 明示。
  - 支付宝 `alipay`：`native-app-sdk` / `web-redirect` / `mini-program-authcode`；`auth_user`/`auth_base`、auth_code 动态 3 分钟至 24 小时；refresh/revoke、App SDK 参数、state 长度限制、user_id→open_id 过渡期字段等 `to_verify`/unknown 明示。
- **校验 helpers**：`validateAuthProviderAdapter(adapter)`（属性/方法/变体/刷新实现/错误映射校验）；`mapProviderSignal(...)`；`getAuthContracts(...)`；`validateAuthContracts()`。
- **边界**：以上均为 Design Hub adapter 设计/实现契约，不是可直接运行的 SDK/后端；能力声明中的 `unknown/to_verify` 接入前必须按官方最新文档与真实沙箱核对。

## 入口、技能、CLI、MCP 与文档

- `design_entry`：`auth-login` 路线/工作流增加 `auth-components`、`auth-component`、`auth-kit`、`auth-contracts` 步骤/命令/护栏；`section:"modules"`、`overview`、manifest 增加 8 个标准部件、4 类、契约版本、17 错误码/场景计数与 `authContracts`。
- `design_mobile`：动作 16 → 20（新增 `auth-components`、`auth-component`、`auth-kit`、`auth-contracts`）；描述/schema 同步（`componentId`/`category`/`query`）；`list` 与渲染补充标准部件与契约。
- `design-mobile` 技能（内嵌与便携）、`design-master`、`design-hub-cli` 提示同步；`lib/plugin-registry.js` 新增能力 `mobile-auth-components`、`mobile-auth-error-taxonomy`、`mobile-auth-provider-adapter` 及关联。
- MCP：`lib/mcp-tool-manifest.json` 重新生成（22 工具，紧凑 schema 约 43.6KB）；instructions 更新；`tests/mcp.test.mjs` 更新断言。
- 文档：新增 `docs/mobile-auth-components.md`；更新 README、ENTRY、docs/mcp.md、docs/mobile-auth.md、docs/dsh-plugin-design.md、docs/MAINTENANCE.md、skills/design-mobile.md、skills/design-master.md、skills/design-hub-cli.md；`package.json` files 与 `scripts/verify.mjs` 必需文件加入新模块/文档/测试。

## 测试与验收

- 新增 `tests/mobile-auth-components.test.mjs`：**192 项检查通过**（契约校验、错误分类/信号映射、Adapter 校验器、能力声明含 unknown 断言、17 场景、8 部件 metadata/分类过滤、8×3=24 个演示生成/自包含/无网络/脚本语法/标记、3 个 kit 整合库（8 iframe/sandbox/srcdoc 转义/脚本语法）、渲染器、`design_mobile` 动作接线、schema 与工具执行、校验器）。
- 回归：`tests/mobile-auth.test.mjs` 170 项（动作数断言更新为 20）、`tests/entry.test.mjs` 85 项、`tests/mcp.test.mjs` 93 项、`tests/skills.test.mjs` 74 项、`tests/dsh-design.test.mjs` 82 项；全仓 `node scripts/verify.mjs`：**37 passed, 2 skipped, 0 failed**。
- 发布后需重载运行态并实测原生 `design_mobile` 新动作、`design_entry` 登录/标准件路线、CLI、MCP（serverInfo 2.40.0 / listTools 22 / 新动作调用）；完成后再做最终幂等 publish 审计。

## [2.39.0] - 2026-12-16

### Added — 登录交互原型模板 + 跨 App 授权登录逻辑模板（design_mobile 扩充）

#### 1) 7 个登录交互原型模板（每个可生成 ios / android / harmonyos 三端自包含可交互 HTML）

新增 `design_mobile` 动作：`login-templates`（列表/过滤）、`login-template`（详情）、`login-scaffold`（生成 HTML）。共 7 个模板 × 3 平台 = 21 个生成结果；每个返回 `html / filename / features / states / providerIds / demoNotice`，可交给 `design_prototype({ action:'apply' })` 预览并用 `design_validate` 验收。原型是本地自包含演示：**不使用真实 provider SDK、不生成可扫描二维码、不发送真实短信、不保存真实凭据**。

- `auth-entry` 登录方式矩阵与第三方授权入口：企业微信/微信/抖音/支付宝四个入口 + 手机号验证码备用路径；协议默认未勾选、错误提示与聚焦；演示控制（模拟用户取消/授权失败/微信未安装）；加载禁用重复点击。
- `auth-consent` 第三方授权同意与数据范围说明：切换服务联动数据说明；基础身份登录必需、头像昵称可选且默认不勾选；同意并继续 / 暂不授权 / 返回；明确不默认获取手机号/通讯录。
- `qr-login` 扫码登录状态机：四服务切换；等待扫码 → 已扫码待确认 → 成功；模拟过期/取消/刷新（旧二维码与旧 transaction 作废、generation 递增）；手机号备用面板；原创示意 SVG 明确“不可扫描”。
- `app-return-auth` App 拉起授权与返回结果态：模拟允许/取消/拒绝/过期/未安装不可用/可重试失败/state 不匹配；完整离开→等待→返回→校验→结果状态；取消/拒绝中性说明；可中止等待；不自动循环拉起、有限次数重试（3 次上限演示）。
- `phone-bind` 首次授权后手机号绑定 / 已有账号识别：手机号格式、获取验证码倒计时、验证码校验（演示码 123456）、错误/重试；模拟已有账号冲突分支：“绑定并登录已有账号（需再次验证）/ 登录已有账号 / 取消”，**不会自动合并**。
- `account-link` 账号中心 · 登录方式与身份链绑定：手机号 + 四家第三方绑定状态；模拟授权绑定；解绑确认对话框（role=dialog、aria-modal、Tab 焦点陷阱、Esc/取消回焦、遮罩关闭）；仅剩一种登录方式时阻止解绑；变更状态 `role=status` 播报。
- `identity-conflict` 身份冲突 / 多账号合并确认：脱敏候选账号线索；验证后绑定合并 / 登录已有账号 / 切换其他登录方式 / 取消；合并前二次验证（演示码 123456）、不可逆影响与数据范围说明；取消保持原状、默认不合并。

#### 2) 5 个跨 App 授权登录逻辑模板（19 状态 / 16 条必须安全规则 / 29 个官方来源）

新增 `design_mobile` 动作：`auth-flows`（列表/过滤）、`auth-flow`（`flowId` 或 `providerId` 查询，可选 `variantId` 聚焦变体；支持 wecom/qywx/wxwork/企微、weixin/微信、抖音/dy、支付宝/zfb、generic 等别名）。

- **`identity-chain` 统一身份链编排（orchestration）**：10 步授权码流程、账号解析决策表、身份模型建议（Account / AuthIdentity / AuthTransaction / AuthEvent 唯一约束）、数据最小化与 15 条通用安全规则。核心结论：一次性 state/transaction 绑定会话与设备；code 仅服务端立即兑换；identity 只信服务端换取结果，键带 provider+环境+应用/租户作用域；**禁止静默合并账号**；签发自有会话而非复用 provider token；始终有替代登录与取消/拒绝/过期恢复；日志不落凭证。
- **`wecom` 企业微信授权登录（2 变体）**：
  - `in-app-oauth` 企业微信内 H5 OAuth2：`open.weixin.qq.com/connect/oauth2/authorize`，`snsapi_base` 静默基础 / `snsapi_privateinfo` 手动敏感信息且**必须带 agentid**（缺失按 base 处理且无 user_ticket）；回调域名需与应用可信域名一致；服务端自建应用 `gettoken` → `GET qyapi.weixin.qq.com/cgi-bin/auth/getuserinfo?access_token=&code=`（code 一次使用、5 分钟未用过期）；成员 `userid`（互联等场景可能 `CorpId/userid` 格式）、非成员 `openid`、privateinfo 且可见时返回 `user_ticket`；敏感信息按需 POST `auth/getuserdetail`；`external_userid` 不是登录身份；键含 corpId+agentId，企业租户级，不同企业不合并。
  - `web-login` Web 登录组件：`login.work.weixin.qq.com/wwlogin/sso/login?login_type=ServiceApp|CorpApp&appid=&agentid=&redirect_uri=&state=`；CorpApp 填 agentid；服务端用对应应用类型 access_token 调 getuserinfo；ServiceApp/CorpApp 凭证与 login_type 不混用。
- **`wechat` 微信授权登录（3 变体）**：
  - `native-app-sdk` 原生 App SDK 登录：`SendAuth.Req` scope **只能 `snsapi_userinfo`**；需安装微信客户端（Android 建议总显示并引导安装；iOS 建议 `isWXAppInstalled` 检测、未安装隐藏）；ErrCode 0 允许 / -4 拒绝 / -2 取消；code 仅成功时有效；scope 可含 state（URL encode，≤1K）。
  - `web-qr-login` PC/网站扫码：`open.weixin.qq.com/connect/qrconnect?...scope=snsapi_login&state=...#wechat_redirect`；redirect `?code=&state=`；用户禁止授权可能不重定向；官方支持桌面微信快速登录（Win 3.9.11+ / macOS 4.0.0+）与 wxLogin.js 内嵌二维码（stylelite 建议扫码区域 ≥220×220px 等细节）。
  - `app-scan-qr` 移动 App 内扫码登录（多设备/智能硬件）：SDK `IDiffDevOAuth` 等，onQRCode→scanned→onAuthFinish(authCode)；服务端 `cgi-bin/ticket/getticket?type=2` 获取 sdk_ticket（7200s）并签名；noncestr/timestamp/signature 规则。
  - 兑换：服务端 `GET api.weixin.qq.com/sns/oauth2/access_token?...&grant_type=authorization_code`；code **10 分钟、一次成功兑换即失效**；access_token 约 7200s；refresh_token 约 30 天，可 refresh；可选 `/sns/userinfo`。身份：`openid` = 用户+AppID（应用级）；`unionid` = 用户+同一开放平台账号（绑定同一开放平台账号的移动/网站应用、小程序、公众号等按官方条件返回）；未返回 unionid 不猜；不同开放平台账号/跨 provider 不合并。
- **`douyin` 抖音授权登录（2 变体）**：
  - `native-app-sdk` 移动应用 OpenSDK 授权：scope `user_info`，返回 authCode；服务端 `POST https://open.douyin.com/oauth/access_token/`（client_key、client_secret、grant_type=authorization_code、code，以官方字段为准）→ access_token/open_id 等；可选 `GET https://open.douyin.com/oauth/userinfo/` 获取公开资料。
  - `web-scan-login` 网站应用：官方当前提供**扫码登录授权**，重定向携带临时 code；符合版本环境可用 JS Bridge 半屏 `call-user-permission-page`，否则回退 `https://open.douyin.com/platform/oauth/connect/`；不把账号密码表单伪装为抖音登录。
  - 身份：`open_id` 为用户+当前应用 client_key（应用级）；`union_id`/`unionid` 仅在官方开发者超管账号/同主体等条件内跨应用、未绑定时可能缺失；官方不同文档字段名有差异，以最新官方返回为准；不同开发者/主体不合并。
- **`alipay` 支付宝授权登录（3 变体）**：
  - `native-app-sdk` App 支付宝登录：支付宝开放平台 App SDK 获取 auth_code；scope `auth_user` 主动授权 / `auth_base` 基础静默；服务端 `alipay.system.oauth.token` 换取 access_token 与 user_id(open_id)；按需 `alipay.user.info.share`；签名/应用私钥只在服务端。
  - `web-redirect` PC/网页：`https://openauth.alipay.com/oauth2/publicAppAuthorize.htm?app_id=&scope=auth_user|auth_base&redirect_uri=&state=`；回调携带 auth_code；仅支持 auth_user（首次用户手动同意）/auth_base；state 建议不可预测、绑定会话、注意长度/字符限制；申请/拒绝处理。
  - `mini-program-authcode` 小程序：`my.getAuthCode({ scopes:'auth_base'|'auth_user', ... })` 返回 authCode → 服务端 `alipay.system.oauth.token`。
  - `auth_code` **一次有效，有效期 3 分钟至 24 小时动态调整**（过期未用即失效）；`open_id` 为应用维度（同一用户不同应用 openid 不同）；`user_id` 为后续不再独立开放、由 open_id 替换的内部标识，仅兼容旧数据，不能当跨应用全局 ID；跨应用/跨 provider 必须本地账号显式绑定验证。
- 16 条安全规则覆盖：服务端密钥、code 一次性、state/transaction、精确 redirect 白名单、身份只信服务端、provider 作用域唯一键、union 标识作用域、禁止静默合并、自有会话、最小权限、明确告知同意、替代登录路径、风控审计、解绑/账号生命周期、日志不落敏感凭证、环境隔离。

#### 3) 工具、入口与文档同步

- `lib/mobile-auth-data.js`（交互/逻辑模板与 29 个官方来源）、`lib/mobile-auth.js`（校验、列表/详情、7 个 HTML 原型生成器、渲染器）；`lib/mobile.js` 接入 5 个新动作、计数（loginTemplates 7 / authFlows 5 / authProviders 4 / authVariants 11）与 validateMobileCatalog 质量校验。
- `index.js`：`design_mobile` schema 新增 action 枚举（总 16 动作）、`flowId`、`providerId`、`variantId` 参数，更新工具描述（7 登录原型/5 逻辑模板/11 变体/19 状态/16 规则/29 官方来源）；`renderMobileResult` 渲染新动作。
- AI 入口：`lib/entry.js` 新增 `auth-login` 路线（“登录页交互原型 / 跨 App 授权登录逻辑”）与 `auth-login` workflow、模块清单（登录交互原型模板 7 + 跨 App 逻辑模板 5）、compact/full 渲染、计数（mobileLoginTemplates/mobileAuthFlows/mobileAuthProviders/mobileAuthVariants/mobileAuthSecurityRules/mobileAuthStates）；`lib/skill.js` 全局提示与 `design-mobile` 技能描述/whenToUse 更新；`skills/design-mobile.md`、`skills/design-master.md`、`skills/design-hub-cli.md` 及内嵌副本同步；`lib/plugin-registry.js` 新增 `mobile-login-prototypes` / `mobile-auth-flows` / `mobile-cross-app-auth` / `mobile-identity-chain` 能力与关联。
- `lib/mcp-server.js` instructions 新增登录/授权工具引导；`lib/mcp-tool-manifest.json` 重新生成（仍 22 个工具，schema 约 42KB）。
- 文档：新增 `docs/mobile-auth.md`（7 原型/统一身份链/四家对照/来源/边界/验收）；README、ENTRY、docs/mcp.md、docs/MAINTENANCE.md、docs/dsh-plugin-design.md 计数/说明更新；`scripts/verify.mjs` 纳入 `docs/mobile-auth.md`、`lib/mobile-auth.js`、`lib/mobile-auth-data.js`、`tests/mobile-auth.test.mjs` 与包文件清单。

### Verification

- 新增 `tests/mobile-auth.test.mjs`：**170 项检查通过**（数据完整性；7 模板 × 3 平台 = 21 个 HTML 原型生成、标记/自包含/脚本编译/平台差异/品牌覆盖；5 流程/别名/筛选/11 变体/19 状态/16 安全规则/29 官方来源；企业微信/微信/抖音/支付宝关键端点/scope/身份字段/时效/易错点边界断言；渲染器与错误处理；`design_mobile` 动作接线、schema、`__internals.renderMobileResult`）。
- 更新后：`tests/entry.test.mjs` **84 项**、`tests/mcp.test.mjs` **91 项**、`tests/skills.test.mjs` **74 项**、`tests/dsh-design.test.mjs` **82 项**通过；全仓 `node scripts/verify.mjs`：**36 passed, 2 skipped, 0 failed**（新增测试文件后测试数由 35 增至 36；跳过项为既有浏览器取证与视频帧环境条件）。
- 发布后经稳定运行态安装到 `installed/releases/2.39.0` 并重载 Host，实时验证原生 `design_mobile` 新动作（login-templates / login-template / login-scaffold / auth-flows / auth-flow）、`design_entry` 登录/授权路线、CLI `design-hub mobile action=...` 与 MCP `listTools`（22 个、design_mobile 新枚举）及 `callTool` 登录原型/授权逻辑调用；确认双远端同步、profile 稳定与最终 publish 审计。

### Boundaries

- 7 个交互原型是本地演示模板：演示码 123456、二维码为原创示意不可扫描、无真实短信/provider SDK/网络/账号变更；不是生产认证实现。
- 5 个授权逻辑模板基于 2026-12-16 检索的官方公开文档 + Design Hub adapter 编排；官方页面多为动态站点，部分来源仅检索到摘要/入口并标注“以官方页面为准”。SDK 方法名、API 版本/字段、scope、资格条件（unionid/union_id 返回条件）、风控与合规要求会变化，生产接入前必须按对应官方最新文档与真实应用沙箱复核；模板不是可直接上线的 SDK/后端，不能据此伪造官方授权界面或声称通过平台审核。
- 既有 8 个移动模板 / 8 个流程样板 / 25 个部件与手势模块、22 个工具 / 11 个技能、22 设计系统 / 23 引擎计数保持不变（新增为 design_mobile 的动作/模板扩充）。

## [2.38.2] - 2026-12-16

### Fixed — DSH design_bridge 真实令牌值 + 提示文案（v2.38.2）

- 修复 `design_bridge({ systemId: 'dsh-plugin' })` 仍输出 Design Hub 通用蓝色基线的问题（曾出现 brand `#4d6bfe`、surface `#f7f8fa`、radius 8px、space 12px、通用 sans 与 120ms，和 `design_dsh`/目录映射自相矛盾）：
  - `lib/bridge.js` 的 `rowsFor()` 现在对 `dsh-plugin` 从 `dshTokenPack()` 读取真实浅/深色 12 槽值：bg `#FFFFFF/#151517`、surface `#FFFFFF/#232324`、fg `#0F1115/#F9FAFB`、fg.muted `#61666B/#CFD3D6`、brand `#0F1115/#F9FAFB`（中性墨色，绝不是基线蓝）、border `rgba(0,0,0,0.1)/rgba(255,255,255,0.12)`、radius 12px、space 16px（adapter）、DSH 字体栈、text 14px、elevation-prominent、motion 0.1s。
  - DSH 的 bridge CSS 暗色选择器使用 `body[data-ds-dark-theme]`；头部与最后一步改为 DSH 宿主消费约定（优先直接消费 `var(--dsw-*)`，不要用导出的 `--dsh-*` 文件覆盖宿主令牌），不再提示“替换品牌值”。其它设计系统的通用基线行为不变。
- 修复 `design_dsh({action:'list'})` 来源说明中的工具名笔误：`design-dsh` → `design_dsh`。
- 新增 `tests/dsh-design.test.mjs` 回归（76 → **82** 项）：断言 `design_bridge` 的 CSS/DTCG 使用真实 DSH 浅/深色值、DSH 深色选择器、不出现基线 `#4d6bfe`/`#f7f8fa`、步骤为“继承 DSH 宿主令牌”；`tests/smoke.mjs` 对 DSH 的 CSS 深色块断言与 DTCG 颜色断言按真实值适配（其它系统断言保持不变）。
- 验证：`tests/dsh-design.test.mjs` 82 项、`tests/entry.test.mjs` 82 项、`tests/mcp.test.mjs` 89 项、`tests/skills.test.mjs` 74 项全部通过；全仓 `node scripts/verify.mjs`：35 passed / 2 skipped / 0 failed。
- 发布后稳定运行态更新到 `installed/releases/2.38.2` 并重载 Host，实时验证原生 `design_dsh` 各动作、`design_entry` DSH 路线、`design_catalog({id:'dsh-plugin'})`、`design_bridge({systemId:'dsh-plugin'})` 真实值、CLI `design-hub dsh ...` 与 MCP `listTools`（22 个）/`tools/call design_dsh`。

## [2.38.1] - 2026-12-16

### Fixed — design_dsh 原生 Host 工具注册缺失（v2.38.0 回归修复）

- 修复 v2.38.0 中 `design_dsh` 只出现在共享工具工厂（CLI / MCP / 能力入口）而 **未注册到 Host 原生工具表** 的问题：运行中调用 `design_dsh` 曾返回 `unknown tool "design_dsh"`。
- 根因：`apply(ctx)` 中保留了一份手工维护的 `ctx.tools.register(...)` 列表，新增工具加入 `designHubToolFactories(ctx)` 后未同步该列表。现重构为 **`apply(ctx)` 遍历同一个 `designHubToolFactories(ctx)` 工厂列表注册全部原生工具**，CLI/MCP/原生三面不再各自维护工具名单；`design_dsh` 现已在 Host 原生工具表可见可调用。
- 新增 `tests/dsh-design.test.mjs` 回归：用 fake ctx 调用真实 `apply()`，断言原生注册覆盖全部 22 个工厂工具且包含 `design_dsh`（测试项 74 → **76**）。源码不再单独手工维护原生注册列表，避免下次新增工具遗漏。
- 验证记录更新：`tests/dsh-design.test.mjs` 76 项、`tests/entry.test.mjs` 82 项、`tests/mcp.test.mjs` 89 项、`tests/skills.test.mjs` 74 项全部通过；全仓 `node scripts/verify.mjs`：35 passed / 2 skipped / 0 failed。
- 发布后将稳定运行态更新到 `installed/releases/2.38.1` 并重载 Host，实测原生 `design_dsh`（list / tokens / rules / patterns / audit / export）、`design_entry` 的 DSH 路线、CLI `design-hub dsh ...`、MCP `tools/list`（22 个）与 `tools/call design_dsh` 均可用；`design-dsh-plugin` 技能已注册进可用技能目录。
- 2.38.0 的全部 DSH 插件设计引擎、令牌包与交互规则不变。

## [2.38.0] - 2026-12-16

### Added — DSH 插件设计引擎与令牌模块（专门模块）

- 新增面向 **DeepSeek Harness（DSH）插件设计与交互设计** 的专用设计引擎模块：
  - 新增目录系统 **`dsh-plugin`**（DSH Plugin UI（DeepSeek Harness））与设计引擎 **`dsh-plugin-engine`**（role codegen）；设计系统目录更新为 **22 个设计系统 / 23 个设计引擎**，`design_catalog` / `design_bridge` / `design_plan` 均可检索/使用。
  - 新增第 **22** 个工具 **`design_dsh`**（DSH 插件设计引擎入口）与第 **11** 个技能 **`design-dsh-plugin`**（同步运行时技能与 `skills/design-dsh-plugin.md` 便携副本）；`design_entry` 新增 DSH 插件目标路线、workflow、工具/技能索引；CLI 新增 `design-hub dsh action=...` 别名。
- **token pack（116 个令牌，取自本机 DSH 0.3.0-rc.2 安装包）**：`design_dsh({ action: 'tokens', theme: 'light' | 'dark' })`
  - 70 个颜色语义令牌：背景/表面（bg-base、bg-layer-1/2/3、bg-overlay、card、settings-card、menu-surface）、边框 l1–l4、文字 primary/secondary/tertiary/caption/dimmed/link、按钮 primary/ghost/contrast/elevated/floating/info、交互 hover/active/hover-solid/hover-accent/hover-danger、状态 success/warn/error/idle/done、toast/tooltip/hovercard、焦点环与 switch thumb；每个含 CSS 变量、light/dark 实际值、来源。
  - **关键事实已固化**：`--dsw-alias-brand-primary` 是中性墨色（`#0F1115` / `#F9FAFB`），**不是蓝色**；主按钮填充同它；交互强调/焦点蓝是 `--dsw-alias-state-business-primary`（`#4176E6` / `#7AAAFF`）；`done` 是紫色（`#7C3AED` / `#A78BFA`）；焦点环宽度 2px、回退到 business-primary。
  - 21 个尺度/效果令牌：圆角 `--dsw-radius-xs/sm/md/lg/xl/panel` 4/8/12/16/20/28px，hairline/focus-ring-width，motion duration 0.1/0.2/0.3s + easing `cubic-bezier(0.4, 0, 0.2, 1)`，`--dsw-shadow-lv1..lv3`，`--dsw-elevation-stroke/panel/prominent/soft`，menu blur 与 mask blur。
  - 16 个字体排版令牌：`--dsw-font-family` / `--ds-font-family-code` / `--dsw-font-family-brand`、xl-24/l-20/m-18/base-16/base-strong-16/s-14、markdown-base/small/code/code-block、内容/代码/终端字号默认值与可调范围。
  - 9 个间距 token：DSH **没有** spacing 变量；`space.1…12`（4/8/12/16/20/24/32/40/48px）为 Design Hub 4px grid **adapter**，明确标记 `evidence: "adapter"`。其余 107 个为 `official-installed-source`。
  - 12 语义槽完整映射：`color.bg/surface/fg/fg.muted/border/brand/radius.md/space.md/font.sans/text.md/shadow.overlay/motion.fast`，可交给 `design_export` 或 `design_tokens({ systemId:'dsh-plugin', tokens })`；`tokens`/`darkTokens`/`flat`/`darkFlat`/`allTokens`/`mapping`/`counts` 一次返回。
- **27 条交互与设计规则（12 类）**：`theme(1) color(5) typography(3) layout(4) controls(4) overlay(1) focus(2) motion(2) localization(1) lifecycle(2) settings(1) accessibility(1)`；可按 `category` 或 `query` 筛选。内容覆盖宿主主题继承（不自行管理主题状态）、品牌墨色/交互蓝/状态语义、双主题对比度、共享字体栈与用户字号、AppFrame 布局（侧栏 264–420/默认 280/折叠 56px/<768 抽屉/<1024 自动折叠；右栏首开 45%/上限 70%/最小 300px/中心保留 400px；Modal ≥24px 视口边距；390px/767px 窄窗）、共享原语复用与 Pill/Tag/SegmentedControl/SegmentedTabs 语义、共享控件几何（Button md H36/R12、sm H28/R8；Switch 36×20；SegmentedTabs md H42/inset4、sm H34/inset2）、焦点环契约与焦点捕获/归还、顶层菜单/Modal/Escape、共享动效时长/缓动与 reduced-motion、Client locale 本地化、插件 factory 无副作用与资源清理、slot 边界（不读其他插件 DOM/CSS、不改写 body/不建第二个 app root）、SettingsForm 设置契约与无障碍人工清单。
- **7 个插件 UI 交互模式**：`plugin-panel`、`settings-form`、`confirm-modal`、`status-feedback`、`filters-tabs`、`empty-loading`、`details-locale`；每个含 intent、结构、关键令牌、状态、关联规则、无障碍要求、常见错误与完整渲染。
- **专用审计 `design_dsh({ action: 'audit', css, markup, code })`**（返回 verdict/score/findings/8 项人工清单）：检查 `dsh.raw-color`、`dsh.focus-outline`、`dsh.reduced-motion`、`dsh.host-token-override`、`dsh.no-host-tokens`、`dsh.remote-asset`、`dsh.host-dom-mutation`、`dsh.react-root`、`dsh.inline-handler`、`dsh.img-alt`；为静态启发式，不替代运行时/DOM/完整 WCAG。
- **令牌导出 `design_dsh({ action: 'export', format, prefix? })`**：`css`（默认，命名空间 `--dh-*` 回退契约，`var(--dsw-*, fallback)` + `body[data-ds-dark-theme]`，不重定义宿主 `--dsw-*`）、`json`（116 令牌 + layout/geometry/reference）、`dtcg`（`$value/$type/$description/$extensions.design-hub`）。`profile`/`tokens`/`rules`/`patterns` 均有中文渲染与错误处理。
- **证据与许可边界**：来源记录为 DSH 0.3.0-rc.2 安装包内 `@deepseek-ai/dsh-client-ui-theme`（design-platform.css/base.css/focus.css/gradient-shadow-text.css/README）、`dsh-client-ui-primitives` README、`dsh-client-ui-layout` README、`dsh-agent-preset` 的 dsh-doc ui-plugin/plugin-details；只摘录令牌与规则，不分发 DSH 源 CSS/字体/图标或其它插件源码。

### Changed / Integration

- `lib/catalog.js`：新增系统与引擎条目（22 systems / 23 engines），`dsh-plugin` 12 槽映射注明品牌墨色、焦点蓝与 spacing adapter。
- `index.js`：新增 `dshDefinition()` 与 `designHubToolFactories` 注册（22 工具）、CLI factories、`__internals.dshDefinition`；`design_mobile` 原生 schema 仍为 v2.37.2 修正后的 25 模块/5 类。
- AI 入口/技能/MCP/registry：`lib/entry.js` 新增 `design_dsh` 工具、`design-dsh-plugin` 技能、DSH 插件路线与 workflow；`lib/skill.js` 注册第 11 个技能并更新全局提示（先调 `design_entry`、DSH 插件加载 `design-dsh-plugin`、用 `design_dsh`）；`lib/mcp-server.js` instructions 更新为 22 工具/DSH 插件设计引擎，`lib/mcp-tool-manifest.json` 重新生成（22 工具）；`lib/plugin-registry.js` 新增 `design_dsh`、dsh 能力与关联；`bin/design-hub.mjs` 新增 `dsh` 别名。
- 文档：新增 `docs/dsh-plugin-design.md`；更新 README、ENTRY、docs/mcp.md、skills/design-master.md、skills/design-hub-cli.md、skills/README.md、docs/MAINTENANCE.md 的计数、路线与用法；`scripts/verify.mjs` 纳入 `lib/dsh-design.js`、测试、新技能、新文档与 22/23 目录计数校验。

### Verification

- 新增 `tests/dsh-design.test.mjs`：**74 项检查通过**（引擎/参考版本、目录系统与引擎映射、116 令牌计数/唯一性/证据状态、关键品牌墨色与交互蓝/done/焦点/动效/排版值、WCAG 对比度抽检、12 语义槽 light/dark 实际值、dark overrides、tokens 非法主题、27 规则/12 类/筛选、7 模式和规则/令牌引用完整性、10 类审计发现与 clean pass、CSS/JSON/DTCG 导出与不重定义宿主令牌、工具定义/schema/execute/render）。
- 令牌值交叉验证（Electron Node 读取安装包 CSS）：70 个颜色令牌中除 `--dsw-focus-ring-color` 由渲染样式回退外，**69 个令牌的 light/dark 实际解析值与 DSH 源样式逐项零差异**；其余尺度/排版/阴影/焦点变量名均在安装 CSS 中核对存在（动态 `--dsh-content-font-size` / `--dsh-code-font-size` / `--dsh-terminal-font-size` / `--dsh-hairline-width` 来自运行时/README，已标注来源）。
- `tests/entry.test.mjs` **82 项**、`tests/mcp.test.mjs` **89 项**、`tests/skills.test.mjs` **74 项**全部通过；全仓 `node scripts/verify.mjs`：**35 passed, 2 skipped, 0 failed**（新增 DSH 测试文件后测试数 35）。
- 发布后经稳定运行态安装流程自动安装 `installed/releases/2.38.0` 并切换 `installed/current`；重载 Host 后验证 2.38.0 / 22 工具 / `design_dsh` CLI 与 MCP 客户端调用、`design_entry` DSH 路由及技能目录（`design-dsh-plugin` 出现）。

### Compatibility

- 原有 21 个工具、10 个技能与全部既有模块/行为保持（现为 22 工具 / 11 技能，新增 `design_dsh` / `design-dsh-plugin`）；目录新增 1 系统 1 引擎（原 21/22 → 22/23）；既有 API/包 id/路由不变。DSH 令牌快照版本 0.3.0-rc.2，升级 DSH 后需重新取证。

## [2.37.3] - 2026-12-15

### Fixed

- 修复 `scripts/runtime-install.mjs` 幂等复用逻辑：此前只比对 `releases/<version>` 基准目录；若同版本因内容变更已发布到 `releases/<version>-<timestamp>-<pid>` 且它就是 `current` 指向的版本，下一次幂等 `publish`/`install` 仍会再次创建新的时间戳目录（实测 v2.37.2 连续两次 publish 生成重复 release）。现在先检查 `installed/current` 目标的 `package.json` name/version 与源文件清单哈希，完全一致即复用当前 release；并扫描同版本的其他 release 目录（回滚后再次安装的场景），匹配哈希则复用；确实没有匹配才创建新的时间戳目录。仍绝不覆盖任何现有 release。
- `tests/runtime-install.test.mjs` 增加“时间戳 release 后再次安装必须复用同一目录、release 数量不增加、history 不重复追加”两项检查（共 25 项）；`docs/mcp.md` 验证版本更新为 2.37.3。

### Verification

- `node tests/runtime-install.test.mjs`：**25 项通过**；全仓 `node scripts/release.mjs publish` → verify **34 passed, 2 skipped, 0 failed**。
- 发布后连续两次幂等 `publish` 均应复用 `installed/releases/2.37.3`（不再生成重复时间戳目录）；重载 Host 后核对 `current`、launcher、profile realpath、`runtime == 2.37.3`、MCP `--print-config` 的稳定 `current` 路径与 DSH 内置 MCP 客户端实测。

## [2.37.2] - 2026-12-15

### Fixed

- 修复 `design_mobile` 原生工具 schema 描述与 v2.35+ 实际目录不一致：`description` 从“20 个组件”更新为 **25 个交互部件与手势模块（5 类：输入与操作 / 选择控件 / 反馈与浮层 / 结构与手势 / 手势动作）**；`componentId` 示例补充 `pull-refresh / drag-sort / swipe-dismiss / long-press-menu / double-tap-zoom` 并标注 25 个；`category` 说明补充 `gesture` 及 5 个手势模块。模型读原生工具说明或 MCP `tools/list` 时不再误以为只有 20 个模块 / 4 个分类。
- 重新生成 `lib/mcp-tool-manifest.json`（`design_mobile` 描述 3 行同步更新），MCP 静态清单与真实 Host 定义保持逐项一致；`tests/mcp.test.mjs` 增加 design_mobile 清单描述/分类/25 个模块断言，`tests/entry.test.mjs` 增加原生 schema 同步断言。

### Verification

- `node tests/mcp.test.mjs`（87 项）、`node tests/entry.test.mjs`（80 项）、`node scripts/verify.mjs`：**34 passed, 2 skipped, 0 failed**。
- 发布经稳定运行态安装流程自动更新 `installed/releases/2.37.2` 并切换 `installed/current`；重载 Host 后确认 2.37.2 / 21 工具 / `design_mobile` 新描述，MCP 客户端实测 `serverInfo.version` 为 2.37.2。

## [2.37.1] - 2026-12-15

### Changed — 运行态与开发工作树分离（路径风险修复）

- 新增**稳定运行态安装**：`scripts/runtime-install.mjs` 与 `scripts/install-runtime.mjs`，把 `npm pack` 文件清单中的发布文件复制到 `~/.dsh/design-hub/installed/releases/<version>/`，创建/切换 `installed/current` 目录联接（Windows 用 junction，非 Windows 用目录符号链接），并把 DSH profile 的 `dsh-design-hub` 依赖、`pnpm-lock.yaml` 与 `node_modules/dsh-design-hub` 链接迁移到 `link:<runtime>/current`。**开发仓库不再被 DSH 运行时直接加载**，保存中的半成品文件不会因重载被加载；旧问题（`D:/C盘备份/_gitee_scan/gh_dsh-design-hub` 下 `lib/mobile-data.js` 尚在写入时 import 失败）从运行方式上隔离。
- **版本化发布目录、绝不原地覆盖**：`releases/<version>` 已存在时比对源文件清单哈希；内容相同则复用（幂等），内容不同则新建 `releases/<version>-<timestamp>-<pid>`，绝不覆盖正在运行或保留的旧版本。复制先写 `installed/.staging-*`，成功校验 staged `package.json`（name/version）后再 `rename` 到正式 release；`.git`、debug.log、未打包文件不会进入运行态。
- **profile 安全迁移与回滚**：首次修改 profile 前把 `package.json`、`pnpm-lock.yaml`、旧依赖与链接目标备份到 `installed/backups/profile-<timestamp>-<pid>/`；只改 `dsh-design-hub` 的单条依赖（校验 JSON 其他字段不变）、pnpm-lock 唯一匹配条目与 profile 链接；任一步失败自动恢复备份/原链接/原 current。新增 `node scripts/install-runtime.mjs status|install|rollback`（`npm run runtime:status|runtime:install|runtime:rollback`）：`rollback` 恢复最近一次 profile 变更或回指上一 release；`install`/`publish` 幂等，不重复写历史。
- **发布流程集成**：`node scripts/release.mjs publish` 在 verify → 提交 → 推送 origin/gitee 之后，自动执行 `installRuntime({ root: ROOT })`（打包清单 → 稳定 releases → 切换 current → 迁移 profile 链接），审计行新增 `runtimeInstall` 字段与 `publish-runtime-install-failed` 事件；可用 `--no-runtime-install` 或 `DESIGN_HUB_NO_RUNTIME_INSTALL=1` 跳过。`release.mjs status` 新增 `runtimeInstall`（当前 current 目标、profile 依赖/解析路径、是否已稳定化、历史条数）。**稳定运行态更新后需重载/重启 DSH**，再运行一次幂等 `publish` 记录 runtime == package 版本。
- **外部 MCP 配置稳定路径**：`lib/mcp-server.js` 的 `mcpAdapterScriptPath()` 在从 `.../releases/<version>/bin/design-hub-mcp.mjs` 运行时返回 `.../current/bin/design-hub-mcp.mjs`（存在时），因此 `design-hub mcp --print-config` 在稳定运行态输出的是跨升级稳定的 `installed/current` 路径；开发仓库内仍输出仓库绝对路径。`docs/mcp.md` 更新说明与实测版本（2.37.1）。
- **维护手册与包脚本**：`docs/MAINTENANCE.md` 更新为“工作副本（仅开发/发布） ↔ 稳定运行态 `installed/releases` + `current` ↔ profile link”的关系，补充发布自动安装、重载要求、失败处理、`install-runtime.mjs` 回滚、运行态备份/状态位置与 `tests/runtime-install.test.mjs` 说明；`package.json` 新增 `runtime:install` / `runtime:status` / `runtime:rollback` 脚本；`scripts/verify.mjs` 纳入新脚本与测试文件为必需项。

### Verification

- 新增 `tests/runtime-install.test.mjs`：**23 项检查**在临时 fixture（不触碰真实 profile）中通过：npm pack 清单复制、未打包文件排除、`current` 链接指向 release、profile `package.json`/lock/链接迁移且其他依赖不变、备份创建、幂等重复安装、不覆盖同版本 live release（新内容进入新 release 目录并保留旧版）、`status` 解析、两步回滚（先回上一 release，再恢复首次迁移前的 profile 原文与旧 dev 链接）、拒绝替换真实目录。
- 全仓 `node scripts/verify.mjs`：**34 passed, 2 skipped（evidence 浏览器与 video 帧环境）, 0 failed**。
- `release.mjs status` / `install-runtime.mjs status` 迁移前确认：profile → 开发仓库（`profileIsStable:false`），runtime/package 2.37.0、21 工具；迁移后确认见运行态报告（稳定 current、profile 解析到 release、版本一致）。

### Migration / Rollback

- 本次 `v2.37.0 → v2.37.1` 发布首先自动安装稳定运行态 `installed/releases/2.37.1`、切换 `installed/current`、把 profile 从 `link:D:/C盘备份/_gitee_scan/gh_dsh-design-hub` 迁移到 `link:<runtime>/current`；随后重载 DSH 并验证 Host 2.37.1 / 21 工具 / MCP `--print-config` 的 `current` 路径。
- 回滚：`node scripts/install-runtime.mjs rollback` 恢复上一版本或首次迁移前 profile（依赖、锁文件、旧链接）；开发仓库与设计数据（各项目 `.design-hub/`、全局 `~/.dsh/design-hub/library`）不随迁移移动。
- 注意：稳定运行态下开发仓库保存不再自动影响 DSH；每次发布必须走 `release:publish`（或 `runtime:install`）更新 stable release 并重载 Host，否则运行态停留在旧版本。

## [2.37.0] - 2026-12-15

### Added

- **零依赖 stdio MCP 适配器**：新增 `design-hub-mcp`（npm bin 与 `bin/design-hub-mcp.mjs` / `.cmd`），以及 `design-hub mcp` CLI 子命令。它把设计中心全部 **21 个 `design_*` 工具**按标准 Model Context Protocol（stdio、换行分隔 JSON-RPC 2.0）暴露给 Claude Desktop / Claude Code / Codex / Cursor / DSH MCP client 等外部 AI 客户端；不需要安装任何第三方依赖。
  - `tools/list` 读取 `lib/mcp-tool-manifest.json`（由 `scripts/build-mcp-manifest.mjs` 从真实 `describeDesignHubTools()` 定义生成，约 30KB，无 `outputSchema` 与本机路径）；Host 尚未启动/探测期间也能返回工具清单，Host 离线时 `tools/call` 返回明确的「设计中心 Host 不可用」错误。
  - `tools/call` 经本机回环端点 `POST /design-hub/cli?render=1` 调用运行中的 Host，与原生工具/CLI 共用同一 `execute`、权限、项目记忆、校验、闸门；返回与原生工具相同的渲染文本（例如 `design_entry` 的中文路线、`design_mobile` 的模块目录），旧 Host 没有 `rendered` 时回退格式化 JSON。工具 `result.ok === false` 转 MCP `isError: true`；Host HTTP/网络错误转 JSON-RPC `-32603`；未知工具/非对象参数 `-32602`；未知方法 `-32601`；解析错误 `-32700` 且会话可继续；stdin 关闭时中止待处理请求并干净退出。
  - 协议：`initialize` / `notifications/initialized` / `notifications/cancelled` / `ping` / `tools/list` / `tools/call`；能力 `{ tools: { listChanged: false } }`；`resources/list` 与 `prompts/list` 返回空数组；支持 `2025-11-25` / `2025-06-18` / `2025-03-26` / `2024-11-05`，更新的客户端请求协商回 `2025-11-25`。
  - `initialize.instructions` 同样以 `design_entry({})` / `design_entry({ goal })` 为第一入口，并提示项目级工具显式传 `projectPath`、Host 必须运行、遵循 validate/gate 护栏。
  - **上下文效率**：`--tools all`（默认 21 个）/ `core`（9 个高频工具：design_entry、design_catalog、design_plan、design_mobile、design_tokens、design_validate、design_prototype、design_evidence、design_gate）/ `entry`（仅 design_entry）/ 逗号分隔自定义工具名；也可用环境变量 `DESIGN_HUB_MCP_TOOLS`；未知名称忽略并写 stderr，全部无效时回退 all 并警告。被裁剪的工具不会转发给 Host。
  - 配置辅助：`design-hub mcp --print-config [--tools core]` 或 `design-hub-mcp --print-config` 输出带当前安装绝对路径、可直接合并的 `mcpServers` JSON；`--help` 给出选项、示例与前置条件。
  - 安全与边界：只允许连接本机回环 Host（`127.0.0.1` / `localhost` / `::1`），拒绝远程 URL；不监听端口、不读取/保存凭据；DSH stdio 启动时清理凭据形状环境变量也不影响使用（端点来自 `~/.dsh/design-hub/cli-endpoint.json` 或显式 `--url`/`DESIGN_HUB_URL`）；单次调用默认 120 秒超时（`--timeout` / `DESIGN_HUB_MCP_TIMEOUT_MS`），支持 `notifications/cancelled` 中止发往 Host 的 HTTP 请求（Host 已开始的写操作不保证回滚）。
- **Host CLI 渲染支持**：`/design-hub/cli` 与 `createRouteHandler` 的 CLI POST 在 `?render=1` 时额外返回 `rendered`（调用工具定义的 `output.render`，与原生模型看到的一致）；不传该参数时响应与原来完全一致，CLI `call`/`entry` 兼容旧行为。新增 `renderToolResult()` / `wantsRenderedResult()` 辅助。
- **工具定义源整理**：`index.js` 抽出 `designHubToolFactories(ctx)` 与导出 `describeDesignHubTools(ctx)`，CLI 与 MCP 清单共用同一份工具工厂；无新增原生工具（仍 21 个），`design_entry` 能力地图不变（新增 MCP 命令提示与下钻项）。
- **文档与入口**：新增 `docs/mcp.md`（配置、工具裁剪、协议/桥接行为、排障、验证记录、已知边界）；README / ENTRY / `skills/design-hub-cli.md` / `design-master` 技能（运行时内嵌副本与便携副本）/ 全局设计提示 / `design_entry` 命令清单更新为包含 MCP 接入；`docs/MAINTENANCE.md` 增加 MCP 清单再生成与测试维护规则；`lib/plugin-registry.js` 增加 `mcp-server` 等能力与关联；`scripts/verify.mjs` 将 MCP bin/模块/清单/文档/测试与能力纳入必需检查；`package.json` 增加 `design-hub-mcp` bin、`./mcp-server` export 与相关 files。

### Changed / Verification

- 新增 `tests/mcp.test.mjs`：**86 项检查**通过，覆盖静态清单与真实 21 工具定义逐项一致、工具配置集/白名单/未知项回退、参数解析、回环端点解析（flag/env/home/workspace 优先级、远程拒绝、缺失报错）、`--print-config`/`--help`（独立 bin 与 `design-hub mcp` 子命令）、协议单元行为（initialize 回显/未来版本回退、通知静默、ping、resources/prompts 空、非法请求/未知方法/未知工具/非对象参数）、真实 stdio 子进程 + 确定性 fake Host 的完整生命周期（21 工具清单、`render=1` 桥接、原生渲染文本、JSON 回退、`isError`、HTTP 错误、解析错误后恢复、干净退出）、`core` 环境裁剪与 `--tools entry,design_validate` 参数裁剪、Host 离线时静态 tools/list 与明确错误、package bin/files/exports 与注册表能力。
- `tests/entry.test.mjs` 扩充到 **79 项检查**（增加 MCP 命令/提示/技能副本一致性检查）；全仓 `node scripts/verify.mjs`：**33 passed, 2 skipped（evidence 浏览器与 video 帧环境）, 0 failed**。
- 真实 MCP 客户端验证：
  - `@modelcontextprotocol/sdk 1.32.2`（profile 中可用副本）`StdioClientTransport` + `Client`：连接成功，`listTools` 21 个，`callTool` 的 `design_entry({goal})` 返回含 `drag-sort` 的路线文本，`design_mobile({action:'list'})` 返回含 25 个模块的目录文本，`design_recipe({id:'nope'})` 返回 `isError: true`。
  - DSH 内置 `@modelcontextprotocol/client 2.2.0`（以 DSH 自带 Electron Node 运行的 Client/StdioClientTransport）：协商 `2025-11-25`，`serverInfo {name:'design-hub', title:'设计中心（Design Hub）', version:'2.36.1'}`，`listTools` 21 个，`callTool design_entry / design_mobile` 成功，stderr 为空。
  - 运行中 Host：`design-hub/cli?render=1` 返回实际渲染文本（`design_entry({goal:'移动端拖拽排序手势组件'})` 为含 `drag-sort` 的 2955 字符路线；`design_mobile({action:'components',category:'gesture'})` 为含 `pull-refresh`、`long-press-menu` 的 966 字符模块目录）；Host 未运行场景由 fake Host/显式失联端点测试覆盖。
- 既有 21 工具、AI 入口、移动/V2.35 手势回归、CLI 与技能测试保持通过；不新增运行时依赖、不改变插件 id/包名/路由，`/design-hub/cli` 仅在 `?render=1` 时增加 `rendered` 字段。

### Limits

- MCP 适配器仅支持 stdio，不内嵌 Host 也不提供 HTTP MCP 端点；必须先运行启用了设计中心的 DSH，远程机器无法直接连接回环端点。
- 不支持 MCP resources / prompt templates / progress / listChanged / 结构化输出与图片块；结果为文本内容块。Host 运行中更新插件工具 schema 后需重连 MCP 客户端刷新 `tools/list`。
- DSH 的 `toolCallTimeoutMs` 默认 60 秒，适配器默认 120 秒；以客户端更严格者为准，可在 DSH 配置中调大或使用 `--timeout`。

## [2.36.1] - 2026-12-15

### Fixed

- `design_entry` 返回的 `version` 改为每次调用时读取 `package.json`（`currentPackageVersion()`），不再在模块顶层缓存。修复 Host 热重载后 `index.js` 已是新版本、但被 Node 模块缓存复用的 `lib/entry.js` 仍把 `version` 报成旧版本（2.36.0 实测曾报 2.35.1）的问题；能力地图现在始终显示当前发布版本。

### Verification

- `tests/entry.test.mjs` 74 项、全仓 `node scripts/verify.mjs` 32 passed / 2 skipped / 0 failed。
- 运行态验证：重载后 Host 与 `design_entry({})` 的 `version` 一致；随后 `prepare 2.36.1` 不重启 Host 时 `design_entry` 已即时返回 2.36.1，重载后 Host、CLI 与入口版本一致。
- v2.36.0 的 AI-native 入口功能（`design_entry`、CLI `design-hub entry [目标] [--json]`、自描述 `design_mobile list`、全局提示/技能首步、runtime/portable 技能同步）与兼容性保持不变。

## [2.36.0] - 2026-12-15

### Added

- 新增第 21 个 Agent 工具 **`design_entry`**：设计中心的 AI-native 统一入口。第一次进入、不知道用哪个 `design_*` 工具、或想快速知道有什么能力与模块可用时调用一次即可得到：
  - **能力地图**：21 个工具、10 个技能、21 个设计系统 / 22 个设计引擎、12 个语义槽、8 个页面配方、8 个移动模板、8 个流程样板、25 个部件/手势模块（5 类）；定位、能力覆盖、护栏与下一步调用。
  - **按目标路由**：`goal` 接受自然语言目标，按关键词返回最多 3 条最相关路线（含每步精确调用示例、相关工具/模块、命中关键词）；已覆盖移动端/部件与手势、Web UI、选型与计划、令牌换肤、原型证据与验收、平面/印前、3D、视频、资产与画布、ComfyUI、项目记忆、能力登记、首次进入共 13 条路线。
  - **分节与下钻**：`section` 支持 `overview`（默认约 6.7KB 的速览）、`tools`、`modules`、`routes`、`workflows`、`commands`、`guardrails`、`all`；`design_entry({ section: 'modules' })` 列出全部 25 个部件/手势模块（含中文名）、8 个模板/流程样板、8 个配方与 21 个系统 / 22 个引擎。
  - **实时不漂移**：工具索引与模块清单从 `lib/catalog.js`、`lib/recipes.js`、`lib/mobile-templates.js`、`lib/mobile-scaffolds.js`、`lib/mobile-kit.js` 实时汇总；版本读 `package.json`，测试校验与插件注册表、运行时技能/提示一致。
  - 同时实现 5 条常用工作流（UI 从 brief 到验收、移动样板/部件库、令牌交付、物料审阅、项目交接）与 6 条护栏（official/adapter 区分、validate error 不交付、gate 有证据才 ready、演示模块边界等）。
- **CLI 与工具共用入口**：`design-hub entry` 现在调用 Host 的 `design_entry` 并输出同一份能力地图；支持 `design-hub entry 移动端手势组件` 按目标路由、`design-hub entry --json` 返回机器可读完整清单（tools / modules / routes / workflows）、`design-hub call design_entry section=modules`；旧 Host 未加载 `design_entry` 时 CLI 用本地同版实现兜底。
- **`design_mobile({ action: 'list' })` 自描述升级**：除三端规范与 8 个模板外，现在返回 `actions`、8 个流程样板、25 个部件元数据（id/名称/分类/分类名）与 `kit` 清单（5 类各 5 个及 `counts.scaffolds/kitModules/kitCategories`）；渲染同时列出模板、流程样板、部件/手势类别与下一步调用（含 `components category=gesture`、`kit`、`scaffold`）。
- **运行时提示与技能入口**：
  - 全局设计提示（`design-hub-capability`）开头加入：不确定有哪些工具/模块时先调 `design_entry({})` 或 `design_entry({ goal: "<目标>" })`；
  - `design-master` 技能新增「进入后第一步（AI native 入口）」并补齐 21 工具清单（补上 `design_entry`、`design_mobile`、`design_registry`），同步运行时内嵌副本与 `skills/design-master.md`；
  - `design-mobile` 技能说明与 `design-hub-cli` 技能（含运行时副本与便携副本）更新为 21 工具/10 技能与 `design_entry` 入口，修正旧的 19/20 个工具计数；CLI 文档链接修正为实际存在的 `skills/design-hub-cli.md`。
- **插件注册表**：`design-hub` 记录加入 `design_entry` 工具、`ai-entry` / `capability-map` / `ai-goal-routing` 能力与 `ai-capability-entry` 关联。
- **文档**：`ENTRY.md` 重写为 AI 入口页（`design_entry` 先行、模块货架、CLI、21 工具/10 技能）；README 新增 AI-native 入口小节与 `design_entry` 工具说明；`docs/MAINTENANCE.md` 补充 AI 入口维护规则；`scripts/verify.mjs` 将 `lib/entry.js`、`tests/entry.test.mjs` 与 `design_entry` 注册纳入必需检查；`package.json` files 纳入 `lib/entry.js`。

### Verification

- 新增 `tests/entry.test.mjs`：**74 项检查**通过，覆盖 21 工具/10 技能/21 系统/22 引擎/8 配方/8 模板/8 流程样板/25 模块（5 类）计数、全部工具名与注册表对齐、25 个模块与手势 id 在速览与分节渲染中逐一出现、工具 schema/execute/render、`section` 8 种取值与非法回退、13 类自然语言目标路由与无匹配兜底、`design_mobile list` 新字段与渲染、运行时全局提示/内嵌与便携技能副本/CLI 副本一致性。
- 全仓 `node scripts/verify.mjs`：**32 passed, 2 skipped（evidence 浏览器与 video 帧环境）, 0 failed**；`design-hub`、`design-mobile` 等既有测试保持通过。
- 已重载运行中 Host 并实测：DSH 工具目录出现 `design_entry`；系统设计提示与技能目录即时显示新入口说明；`design-hub entry`、`design-hub entry 移动端手势组件`、`design-hub entry --json`（21 tools / 10 skills / 25 modules / 13 routes / 5 workflows）与 `design-hub call design_entry section=modules` 均正常返回。

### Compatibility

- 只新增工具与自描述字段；`design_mobile` 既有字段（platforms/templates/counts.platforms/templates/tokens/sources）与全部模块行为保持不变；插件 id、包名、路由与既有工具名不变。

## [2.35.1] - 2026-12-15

### Changed

- 将插件中文显示名统一从「设计中枢」改为「**设计中心**」，避免与 DeepSeek Harness 的「中枢」模块在听觉和语音识别中混淆：侧栏导航标签、面板主标题、`locale/zh.json` 元数据标题、插件自注册表显示名、设计目录工具描述、CLI 技能描述、README / ENTRY / 验收与移动调研文档全部同步。
- 英文界面与英文品牌文案保持 **Design Hub**；内部标识保持稳定不变：npm 包名 `dsh-design-hub`、插件 id `design-hub`、CLI 命令 `design-hub`、全部 `design_*` 工具名、路由 `/design-hub/*` 与技能 id 均未改动，不影响已有配置、调用与历史数据。
- 新增 `tests/brand-name.test.mjs`（11 项检查）：锁定中文导航/面板/locale 标题为「设计中心」、英文品牌仍为 Design Hub、内部包名与注册表显示名、并阻止客户端/入口/技能/主要文档残留「设计中枢」。

## [2.35.0] - 2026-12-15

### Added

- 移动组件与交互模块库新增 **gesture「手势动作」分类**，部件库扩展到 **25 个模块 / 5 个分类（每类 5 个）**。新增模块全部提供 iOS / Android / HarmonyOS 三端演示、完整交互与无障碍元数据、以及不依赖手势的按钮/键盘等价入口：
  - `pull-refresh` 下拉刷新：Pointer Events 拖动带阻力位移；实际下拉约 80px 达到 64px 阈值后显示“松开刷新”，松手进入约 900ms loading 并更新“更新于 刚刚”；短拖回弹不触发；“按钮刷新”等价入口；`aria-busy` 与 `role=status` 同步。
  - `drag-sort` 拖拽排序：按住握柄上下拖动、松手按落点重排 4 个条目；序号与“当前顺序”实时更新；每项提供“上移 / 下移”原生按钮，边界禁用，焦点所在按钮被禁用时自动转移到另一方向按钮。
  - `swipe-dismiss` 滑动关闭：提示卡片左右滑超过 80px 淡出关闭，低于阈值回弹；提供原生“关闭”按钮与“恢复提示卡片”按钮，状态消息说明滑动方向或按钮关闭，恢复后焦点回到关闭按钮。
  - `long-press-menu` 长按菜单：在清单卡片上按住约 650ms 打开原生 `<dialog>.showModal()` 管理菜单；短按/提前松手/移动 >10px 取消；菜单项选择后播报结果，取消或 Esc 回到“更多操作”按钮；阻止卡片默认 `contextmenu`。
  - `double-tap-zoom` 双击放大：在 220px 插画视口内 320ms 连续两次轻点（位移 ≤30px）在双击位置放大到 1.8×，再次双击恢复；“放大图片 / 恢复 1.0×”按钮同步 `aria-pressed`，倍率由 `role=status` 实时播报。
- `design_mobile({ action: 'kit' })` 的 3 个整合部件库页面现在包含 25 个模块、5 类筛选（含 `gesture`）；`component` 可生成 25 × 3 = **75 个单模块独立演示**；`components` 目录新增 5 个模块与 `gesture` 分类过滤。
- 更新 `docs/mobile-kit.md`（手势动作章节、手写与按钮等价说明、边界）与 `docs/assets/mobile-kit/` 下 **34 张真实浏览器截图**（含 5 个新增手势模块的 iOS 演示）。
- 新增真实浏览器手势回归：三端部件库每端 90 项，共 **270/270** 通过（原 174 项 + 新增 96 项）；覆盖真实鼠标下拉、握柄拖动重排、左右滑动关闭、760ms 长按触发与短按取消、双击定点放大及显式按钮路径。

### Fixed

- 修复 `swipe-dismiss` 与 `long-press-menu` 卡片内标题与说明文字内联挤在一起的问题：`.grow` 改为纵向弹性布局，标题与说明分行显示。
- 修复 `long-press-menu` 的“更多操作”按钮在 320px 宽度下被 flex 压缩到 44.5/45px（低于 Android/HarmonyOS 48px 触控下限）的问题：按钮禁止收缩并保持文字不换行、最小宽度为平台触控尺寸。
- 手势模块统一更新触控与焦点细节：滑动关闭阈值不足回弹、恢复按钮回焦；拖拽排序握柄 `aria-pressed` 状态与边界焦点迁移；下拉刷新按钮在刷新中禁用；双击放大 `aria-pressed` 与文字同步。

### Changed

- `tests/mobile-kit.test.mjs` 扩充到 **439 项检查**（25 模块顺序/分类/元数据、gesture 过滤、3 个 kit 与 75 个 demo 的生成、令牌、无外部 URL、脚本语法、validate 零 error、检入 kit 与生成器逐字节同步）；`tests/mobile-scaffold.test.mjs` 601 项继续通过。
- `design_validate`：3 个 kit + 75 个 demo 共 **78/78 零 error**；Android 26 页均 100 分，iOS 26 页均 90 分（原有 2 类 warning）、HarmonyOS 26 页均 95 分（原有 1 类 warning）；既有例外覆盖，无新增 warning 类别。
- `scripts/mobile-kit-acceptance.mjs` 扩到 25 模块三端交互 + 75 个单模块 demo smoke；每个手势以真实 Pointer Events（CDP 鼠标按压/移动/释放、双击）验证，并校验全部 75 个 demo 标题、平台、演示区、元数据、无横向溢出与无运行时异常。
- 3 个交互部件库 Prototype 刷新为 **r2**（25 模块）；验收项目保持 27 个原型（24 流程 + 3 部件库），`design_gate` 继续 **ready · QA pass**；design_context 追加手势分类决策与评审。
- 更新 README、design-mobile 技能、移动调研与维护手册的模块数量、分类、手势说明和复跑命令。

## [2.34.0] - 2026-12-15

### Added

- `design_mobile` 新增三个动作：
  - `components`：查询/过滤 20 个移动组件与交互模块的目录（id、名称、分类、简介、交互、无障碍、标签）。
  - `component`：读取单个模块的交互与无障碍说明；传入 `platformId` 时同时在 `demo.html` 返回可独立打开的自包含演示页面。
  - `kit`：返回整合全部 20 个模块、带分类筛选的三端交互部件库 `html`（支持 `brand` 覆盖），默认版本同步检入为 `templates/mobile/component-kit-<platform>.html`。
- 新增 **20 个原创交互模块**，分为四类各 5 个：
  - 输入与操作：`buttons`、`text-field`、`search-field`、`otp-input`、`slider`。
  - 选择控件：`segmented-control`、`checkbox-radio`、`switch`、`stepper`、`rating`。
  - 反馈与浮层：`toast`（撤销/自动隐藏）、`alert-dialog`（原生 modal 确认）、`action-sheet`（模态底部操作菜单）、`tooltip`、`progress`。
  - 结构与手势：`tabs`、`accordion`、`select-menu`（自定义 listbox）、`removable-chips`、`swipe-actions`（真实指针左拖 + 键盘“更多操作”等价入口）。
- 新增 `scripts/mobile-kit-acceptance.mjs` 与 `npm run test:kit`：Chrome CDP 真实浏览器回归，三端各 58 项、共 **174/174** 通过；并对 20 × 3 = 60 个单模块 demo 做真实页面 smoke（全部通过）。
- 新增 `tests/mobile-kit.test.mjs`（**358 项检查**）：20 模块顺序/分类/元数据、过滤/查询/错误、3 个 kit 与 60 个 demo 生成、令牌与字体、零外部 URL、脚本语法、validate 零 error、检入 kit 与生成器逐字节同步。
- 新增 `docs/mobile-kit.md` 与 `docs/assets/mobile-kit/` 下 **29 张真实浏览器截图**（3 张 gallery 初始、3 张深色、3 张 ActionSheet 状态、20 张 iOS 单模块演示）；README、design-mobile 技能、移动调研与维护手册同步更新。
- 验收项目新增 3 个「交互部件库」Prototype（iOS / Android / HarmonyOS），项目总计 27 个原型；`design_gate` QA pass。

### Fixed

- 修复部件库 ActionSheet 原生 dialog 被拉满到视口底部的问题：改用底锚定位（`inset: auto 0 0 0`）、内容自适应高度、`max-height: 85dvh` 与内部滚动，现为紧凑底部菜单。
- 修复评分模块的 radio 语义：`aria-checked="true"` 仅标记当前选中的一颗星（不再把 1–N 全部标为 checked），视觉填充改由 `data-filled` 表达，保持读屏语义与视觉一致。
- 滑动操作行显式输出初始 `data-open="false"`；关闭时归档/删除按钮 `tabindex=-1` 且 `aria-hidden=true`，不进入 Tab 顺序。
- 真实浏览器回归修复并验证了原生 dialog 关闭事件异步时序、底部弹层与 ActionSheet 关闭后回焦触发按钮，以及全部模块在 430px 与 320px 下的触控尺寸（iOS 44px、Android / HarmonyOS 48px）。

### Changed

- `scripts/build-mobile-templates.mjs` 现在同时生成 24 个流程样板与 3 个 `component-kit` 页面（共 27 个检入 HTML）；`tests/mobile-scaffold.test.mjs`（601 项）与既有流程样板真实回归 **366/366** 保持通过。
- 部件库与流程样板共用同一移动文档外壳、令牌变量表、字体栈与基础组件样式（`lib/mobile-scaffolds.js` 导出 `renderMobileShell` 与主题按钮供 `lib/mobile-kit.js` 复用）；新模块只需在 `DEFS` 中定义即可同时进入目录、单模块演示与整合部件库。
- `design_validate`：3 个 kit + 60 个 demo 共 **63/63 零 error**；Android 21 页均 100 分；iOS 21 页均 90 分（既有 2 类 warning）；HarmonyOS 21 页均 95 分（既有 1 类 warning）；既有 `design_context` 例外覆盖，无新增 warning 类别。
- npm 包 `files` 纳入 `lib/mobile-kit.js`、`docs/mobile-kit.md` 与 `docs/assets/mobile-kit/*.png`；CLI 沿用 `design-hub mobile action=...`。

## [2.33.0] - 2026-12-15

### Added

- `design_mobile scaffold` 扩充到全部 **8 个移动模板 × iOS / Android / HarmonyOS = 24 个**原创自包含可交互 HTML，新增六个模板，每个均支持三端令牌、深浅色、reduced-motion、键盘与无障碍状态：
  - `onboarding`：三步引导与进度条、上一步 / 跳过、权限准备说明（允许通知演示 / 暂不开启）、完成态与重新体验。
  - `home-tabs`：首页 / 发现 / 订单 / 我的底部 Tab（方向键、Home/End、roving tabindex）、会员权益展开、分类筛选结果播报、购物袋角标、快捷入口、订单“再来一单”。
  - `list-detail`：搜索 + 主题筛选联动、无结果空状态与清除筛选、收藏计数与列表/详情同步、动态详情内容、返回保留筛选条件与打开按钮焦点。
  - `settings`：深色外观 `role=switch` 与顶栏按钮双向同步、通知开关与计数、恢复默认设置（通知 + 跟随系统外观）、状态播报。
  - `bottom-sheet`：规格三组单选（杯型 / 温度 / 甜度）、弹层价格实时更新、`role=dialog` + `aria-modal` + inert 背景、焦点陷阱（Tab / Shift+Tab）、Esc / 遮罩 / 取消关闭回焦、确认回填。
  - `feedback-states`：加载 / 空 / 出错 / 成功 / 离线五态切换、`aria-busy` 与状态播报、骨架屏、出错重试或离线重连经加载恢复到成功并聚焦标题、空态与成功态本地操作。
- `templates/mobile/` 现有 24 个同步检入 HTML（新增 18 个，原有 sign-in / checkout 6 个刷新为同一完整模板库输出）；`npm run build:templates` 自动生成全部 24 个。
- `docs/mobile-scaffolds.md` 重写为全 8 模板三端预览（32 张仓库内真实浏览器截图）、交互清单、验证结果与边界。
- 验收项目追加 18 个新 Prototype 并刷新原 6 个至 r2（共 24 个），全部附 430×900 初始截图、状态截图与报告；`design_gate` QA pass。

### Fixed

- 修复底部弹层在触发按钮未被实际聚焦（程序化打开、Esc / 遮罩 / 取消路径）时关闭后焦点落到 `body` 或隐藏控件的问题：关闭时若记录的焦点不是可用元素则回到触发按钮。
- 修复设置页个人资料卡继承 `.card` 纵向布局导致头像、姓名、账号徽章垂直挤在一起的问题：改为可换行的横向行布局，430px 与 320px 均不溢出。
- `scripts/mobile-scaffold-acceptance.mjs` 的浏览器关闭改为带超时的 Promise.race，避免长回归中 `Browser.close` 响应竞态导致脚本挂起；扩展到 24 个样板后真实浏览器回归 **366/366** 通过。

### Changed

- `tests/mobile-scaffold.test.mjs` 扩充到 **601 项检查**：8 个入口、24 个文件与生成器逐字节同步、令牌绑定、零外部 URL、脚本语法、必需 DOM id、validate 零 error、深浅色与 reduced-motion。
- `design_validate` 覆盖 24 个 HTML：**24/24 零 error**；Android 8×100 分；iOS 8×90 分（官方 systemBlue 作为正文时 3.52:1 的提醒 + 基线白色误报，例外已登记）；HarmonyOS 8×95 分（基线白色误报）。
- 更新 README、design-mobile 技能、移动调研与验证脚本必需交付物清单；原有 6 个样板的本地视觉与交互语义保持兼容。

## [2.32.0] - 2026-12-15

### Added

- `design_mobile` 新增 `scaffold` 动作：`sign-in` 与 `checkout` × iOS / Android / HarmonyOS 共 6 个自包含、可交互的 HTML 样板，直接由当前平台令牌包生成（支持 `brand` 覆盖）。返回完整 `html`、`filename`、交互 `features` 与下一步提示，可交给 `design_prototype` 保存预览。
- 新增检入模板 `templates/mobile/*.html`（6 个，逐字节由生成器同步）与 `npm run build:templates`；npm 包包含生成器、脚本与模板。
- 登录样板：密码/验证码切换（含键盘方向键）、邮箱/手机号与密码/验证码校验、密码显隐、发送验证码倒计时、加载与成功状态、焦点管理、深浅色与 reduced-motion。
- 结算样板：配送/自提切换、地址切换、商品数量步进、时段与支付方式单选（含已约满禁用）、小计/配送费/满减/合计实时联动、加载、成功与离线错误重试。
- 新增 `scripts/mobile-scaffold-acceptance.mjs`：通过 Chrome DevTools Protocol 驱动真实浏览器回归，当前 6 个样板共 93 项通过；覆盖触控目标尺寸、320px 无横向溢出、键盘 Tab 顺序、深浅色、reduced-motion、表单错误与成功状态、结算金额联动和离线重试。
- 新增 `tests/mobile-scaffold.test.mjs`（148 项静态契约）与 `docs/mobile-scaffolds.md`（用法、交互、平台映射、验证结果与边界；附 8 张由真实浏览器生成的原型截图）。
- 6 个 HTML 样板已保存为验收项目的 Prototype 修订并完成 gate QA：6/6 `design_validate` 零 error；Android 100 分，iOS 90 分，HarmonyOS 95 分；两类 warning 例外已登记 design context。

### Fixed

- `lib/evidence.js` 支持独立的 `chrome-headless-shell`：不传其不兼容的 `--headless=new`，补 `--no-sandbox`；临时页面与浏览器 profile 放进项目 `.design-hub/evidence/.capture-*`，避免 Windows 下 Chrome 网络沙箱对系统 Temp 的写入拒绝。`tests/evidence.test.mjs` 改用工作区内临时目录，在配置 headless shell 时 5 项检查全部通过。
- `node scripts/verify.mjs --browser`（`DSH_DESIGN_BROWSER` 指向独立 headless shell）现为 30 通过、1 个视频帧环境跳过、0 失败；默认 `verify` 仍显式跳过浏览器证据测试。

### Changed

- 更新 README、移动调研报告、design-mobile 技能与维护手册，补充 scaffold 用法、截图环境配置与更新模板的再生成流程。
- 明确边界：HTML 样板是本地演示起点，不是生产认证/支付或原生 App；未做真机/WebView 与读屏软件人工验收；iOS Swift 真实编译继续按决定跳过。

## [2.31.1] - 2026-12-15

### Fixed

- 修复 Android XML 与 HarmonyOS ArkTS/`color.json` 的颜色通道顺序：在原生导出边界把 DTCG/CSS 的 RGBA `#RRGGBBAA` 转为 Android/ArkUI 要求的 ARGB `#AARRGGBB`。含 alpha 的令牌（如 HarmonyOS `font_primary #000000E5`）现在导出为 `#E5000000`，不再被原生端静默解释成透明度为 00 的错误颜色；DTCG/CSS/Swift 仍保持并注明 RGBA 顺序。
- 修复严格 ArkTS 不接受旧 `DesignTokens.ets` 的问题：移除不支持的 `as const` 与未类型化对象字面量，改为显式接口与类型注解导出 `designTokens`。真实 HarmonyOS `hvigor assembleHap` 编译通过。
- 修复 ArkTS 键名丢失成员大小写的问题（如 `fgMuted`、`onBrand`、`typeTitleLarge`、`level1`），并保持 `designTokens.color/text/space/radius/touch` 访问方式不变。

### Added

- 新增 `scripts/native-acceptance.mjs` 与 `npm run test:native`：自动生成三端导出物并在本机工具链可用时执行 Android `aapt2` 资源编译链接、HarmonyOS `hvigor` 严格 ArkTS/资源/HAP 构建、Swift `swiftc` 编译；缺失工具链会明确 SKIP。
- 新增 `docs/acceptance-2026-12-15.md`，记录 Web「移动规范」页真实点检与原生编译验收结果。Android 三套资源（115/63/63 个 `pilot_*` 符号）均完成 compile+link；HarmonyOS 生成未签名 HAP 并通过 BUILD SUCCESSFUL；Swift 因本机无 `swiftc` 跳过真实编译并保留结构检查。
- 移动测试新增原生 ARGB、严格 ArkTS 接口与 Swift 标识符回归断言，`tests/mobile.test.mjs` 现为 156 项检查。

### Changed

- 更新 README、移动调研报告与维护手册中的原生格式约定、重新加载方法和可选原生验收步骤。

## [2.31.0] - 2026-12-15

### Added

- 新增 `design_mobile` 工具、CLI 别名 `mobile` 与只读 HTTP 接口 `/design-hub/mobile`，并在 Web 面板新增「移动规范」页。
- 新增 iOS（Apple HIG）、Android（Material 3 / Expressive）、HarmonyOS（HarmonyOS Design / ArkUI）三端整理数据：共 241 项令牌（63 / 115 / 63）、86 条交互规则与 152 个来源链接；每项令牌保留 `sourceIds` 和 `official` / `official-source` / `adapter` 证据状态。
- 新增 8 个原创移动交互模板：`onboarding`、`sign-in`、`home-tabs`、`list-detail`、`settings`、`bottom-sheet`、`checkout`、`feedback-states`；支持按平台解析令牌、三端适配说明与验收。
- 新增移动令牌导出：完整 DTCG JSON、CSS 变量、Swift 常量、Android XML（含 `values-night`）、HarmonyOS ArkTS 与 `color.json` 深浅色资源；同时返回可直接交给 `design_export` 的 12 语义槽 `tokens/dark`。
- 新增 `design-mobile` 全局技能（运行时 + 便携 Markdown）、`design_plan` 的 `platformId` 平台优先选型及平台化无障碍/响应式/模板下一步。
- 设计目录新增 `ios`、`harmonyos` 系统记录，并新增 SwiftUI、UIKit、Flutter Cupertino、Jetpack Compose Material 3、Material Theme Builder、Material Color Utilities、ArkUI、DevEco Studio、ArkUI-X 等设计引擎；`material3` 条目补充 Compose / 主题引擎信息。
- 新增完整中文调研报告：`docs/mobile-design-research.md` 与 `docs/mobile-research/` 下 iOS、Android、HarmonyOS、跨端开源四份报告和机器可读 JSON。
- 新增 `scripts/verify.mjs`、`scripts/release.mjs`、`docs/MAINTENANCE.md` 与 npm scripts，建立版本同步、确定性测试、双远端推送和本地升级日志的发布流程。
- 新增 `tests/mobile.test.mjs`（147 项检查），并扩展 plan、skills、routes、client 测试覆盖平台化移动能力。

### Changed

- 合并 `origin/main` 的最新脱敏与运行治理改动（ComfyUI run preflight/queue/retry/lock/snapshot/risk gate、workflow 修订、provenance compare、model registry 等），保留其 `engines.dsh` 放宽后的兼容范围；发布说明、技能与文档不包含个人用户名或凭据。
- 令牌/目录总数更新为 21 个设计系统 × 22 个设计引擎；技能 10 个、工具 20 个。
- 文档与技能包同步移动规范入口、版本与维护说明；`package.json` 打包清单加入移动模块、CHANGELOG、docs 与维护脚本。
- 视频帧测试在 ffmpeg 或视频夹具缺失时显式跳过；浏览器截图测试支持 `DSH_DESIGN_SKIP_BROWSER_TESTS=1`，发布校验默认跳过该环境依赖项并明确列出跳过原因。

### Fixed

- 修复移动端令牌导出的 DTCG 路径冲突与 ArkTS 双重转义：规范嵌套键（`color.fgMuted`、`color.on.brand`、`color.secondarySurface` 等）并存，所有令牌均可被 DTCG 扁平化；ArkTS 输出合法字符串/数值字面量，Swift 标识符保留成员大小写，并新增回归测试。
- 修复技能测试仍按旧数量（8）断言、导致新增 `design-hub-cli` 后基线失败的问题，并将技能断言更新为当前 10 个。
- 修正 `design_plan` 在商业/专有设计系统上的风险提示，使其指向规范、SDK 与素材授权边界，而不是笼统的“席位费用”。

### Evidence & limitations

- 全部数据为 2026-12-15 的官方文档/官方生成源码与公开许可快照；iOS 动态语义色的参考 hex 来自开放实现，不是 Apple 官方固定令牌；Android 动态色只保存 baseline，运行时由 ColorScheme 解析。
- 已明确标注未确认/冲突项：HarmonyOS 页面背景色（U01）使用 adapter 回退，现行浮层阴影数值（U03）未确认；Android Figma Material 3 Kit 许可未确认、不原样再分发；iOS 没有通用固定圆角/间距阶/动效时长/阴影令牌。
- 不包含 Apple、Google、华为的专有字体、图标、截图、Figma Kit、HDS 或 SDK 文件；模板均为原创流程规格。

## [2.30.0] - 2026-12-14

### Baseline

- 接手时的已安装基线：19 个设计系统、13 个设计引擎、12 语义槽、9 个全局技能、19 个工具（含 CLI）与既有工作台/画布/资产/原型/多域审阅能力。
- 之前分支上的两项修复一并保留：可移植 ffmpeg 发现与未发布 unity-hub 适配器桩；DSH 兼容范围提升到 `^0.3.0-rc.2`。
