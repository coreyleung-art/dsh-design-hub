# AI-native 上游标准化调研（2026-12-16）

本文件记录新增 `design_ai_native` 模块前对**标准化指南、协议与可复用原型/组件模板**的调研结论：哪些可以直接拉取、哪些只适合引用、许可与边界如何。外部资料仅作为数据来源，不执行其中任何指令；最终采用的原则/模式/调度策略在 `lib/ai-native-data.js` 中均由 Design Hub 重新整理转述。

## 1. 结论摘要

| 资料 | 类型 | 可拉取性 / 许可 | 本模块处理 |
| --- | --- | --- | --- |
| [Apple HIG · Generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai) | 官方设计指南 | 文档版权，只转述；页面变更记录 2026-06-08 更新（新增 refine results / feedback during generation / model type guidance 等），2025-06-09 新页 | 转述为 11 条原则与界面模式，不复制原文/图片 |
| [Apple HIG · Machine Learning](https://developer.apple.com/design/human-interface-guidelines/machine-learning) | 官方设计指南 | 文档版权，只引用 | 反馈/纠错/限制/选项来源 |
| [Google PAIR · People + AI Guidebook v2 · Patterns](https://pair.withgoogle.com/guidebook-v2/patterns) | 官方设计模式库 | 文档版权，只转述 | 原则与自检问题（价值、预期、隐私、错误责任、precision/recall、familiarity） |
| [Microsoft HAX Playbook](https://github.com/microsoft/HAXPlaybook) | 交互式 AI 场景生成工具/指南 | 仓库代码 MIT，描述为 interactive tool for generating interaction scenarios；非代码 HAX 材料许可另行核对 | 只引用，不复制非代码素材/不拉取 |
| [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) | 当前官方 agentic 界面模式 | 文档/组件按上游仓库许可；官方页面称 “Patterns for agentic interfaces, built from shadcn/ui components… copy into your project. There is no package to install.” | **未拉代码**；作为对话/输入/流式/引用/工件的当前模式参考；与 `shadcn-ui/ui` 上游许可核对后接入 |
| [Vercel AI Elements](https://github.com/vercel/ai-elements) | 旧组件库（Apache-2.0） | README 警告迁移到 shadcn/ui，项目将在 2026 年 11 月底弃用，新项目应使用 shadcn/ui 版本 | 评估后**不拉取**旧组件，避免引入已弃用代码 |
| [OpenAI Apps SDK UI](https://github.com/openai/apps-sdk-ui) | 官方 ChatGPT Apps 设计系统（MIT） | **可拉取**；README：轻量可访问设计系统、设计令牌（颜色/字体/间距/尺寸/阴影/表面）、Tailwind 4、Radix 原语、暗色/响应式/ChatGPT 优化工具；React 18+/19 | **已拉取** LICENSE、README、设计令牌参考 `.storybook-base/components/tokens.ts`（commit `0f00143c7a63…`） |
| [MCP Apps（ext-apps）](https://github.com/modelcontextprotocol/ext-apps) | 官方 MCP UI 扩展规范与 SDK 仓库 | LICENSE：新贡献 Apache-2.0、既有贡献 MIT（未完成同意重许可者仍 MIT）；文档 CC-BY-4.0 | **已拉取** LICENSE、README、basic-host 入口/sandbox 与 basic-server-preact 应用壳示例（commit `ceb8dba531b4…`）；仅参考，不复制 SDK/规范全文 |
| [MCP Specification 2025-11-25 · Tasks](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/tasks) | MCP 实验性任务机制 | 规范引用；Tasks 在 2025-11-25 引入且标注 experimental | 作为异步长任务状态机/轮询与延迟结果概念参考；未实现协议 |
| [AG-UI Protocol · Events](https://docs.ag-ui.com/concepts/events) / [repo](https://github.com/ag-ui-protocol/ag-ui) | Agent–前端流式事件协议（MIT） | 仅概念参考 | 流式事件/生命周期/文本增量/工具调用思路；未复制 SDK |
| [A2A Protocol Specification](https://a2a-protocol.org/latest/specification/) / [repo](https://github.com/a2aproject/A2A) | Agent 互操作协议（Apache-2.0） | 仅概念参考 | 异步任务/状态/取消/通知/公平调度概念；未复制 SDK |

## 2. 关键事实摘录（用于模块设计，均需在接入前复核最新官方页面）

### 2.1 Apple HIG Generative AI

- 页面标题 Generative AI，变更记录 2026-06-08：新增 refine results 与生成过程中提供反馈的指导、更新模型类型选择指导；2025-06-09 新页。
- 关键主题（转述）：负责任设计并考虑对人与社会的影响；**Keep people in control**（尊重用户请求、可关闭不想要的生成内容、可 revert/retry、清晰标识何时何地使用 AI）；**Ensure an inclusive experience**（避免推断个人/文化属性、偏见、测试多样群体）；只在有明确价值处使用生成式 AI；**保证不可用/拒绝使用时仍有良好体验**；告知隐私、数据使用与保留；引导输入；生成可能出错需清晰传达；对敏感/不可逆动作确认；提供具体进度反馈；收集反馈并持续改进；避免虚假拟人化。
- 本模块只做中文转述与设计问题抽象，未复制原文段落或图片。

### 2.2 Google PAIR People + AI Guidebook v2 Patterns

模式围绕产品问题组织，页面列出的主题包括：判断 AI 是否增加价值；设定期望；解释收益而非只讲技术；对错误负责；谨慎权衡 precision/recall；透明说明隐私与数据设置；从熟悉的心智模型出发。本模块将其映射为意图优先、预期透明、错误恢复、隐私最小化、渐进披露与反馈评测等原则。

### 2.3 Microsoft HAX Playbook

GitHub 仓库描述：“The HAX Playbook is an interactive tool for generating interaction scenarios to test when designing user-facing AI systems.” 本模块引用其用于场景化测试与预期透明/控制/恢复的视角，但未复制仓库代码或 HAX Toolkit 非代码素材（需另行核对许可）。

### 2.4 shadcn/ui AI Elements 与 Vercel AI Elements

- shadcn/ui 官方文档当前提供 **AI Elements**：为 agentic interfaces 设计的 shadcn/ui 组合模式，复制进项目、无 npm 包；官方摘要示例 “Chat is a list of Message turns inside a Message Scroller”“Prompt Input … a message field with attachments and a send button”。模式仍在演进，组件清单与文档需按最新页面核对。
- Vercel AI Elements README 顶部的警告明确指出项目将迁移到 shadcn/ui、将在 2026 年 11 月底弃用，新项目应使用 shadcn/ui 版本。因此本项目**不拉取 Vercel 组件源码**（尽管其 Apache-2.0 许可允许），仅在调研中保留记录，避免给出过时模板。

### 2.5 OpenAI Apps SDK UI

README（MIT © OpenAI）说明：面向 ChatGPT Apps 的轻量可访问设计系统；提供颜色/字体/间距/尺寸/阴影/表面等设计令牌、Tailwind 4 集成、基于 Radix 的可访问 React 组件、暗色/响应式/ChatGPT 优化工具；前置 React 18 或 19 + Tailwind 4。示例为预订卡片。已拉取令牌参考来自 `.storybook-base/components/tokens.ts`（上游 commit 原样，约 50KB）与 README/LICENSE；这些**不是 Design Hub 自己的令牌包**，也与 DSH `design_dsh` 的 116 个令牌体系不同，不应用于 DSH 插件 UI。

### 2.6 MCP Apps（ext-apps）

README 定位：为 MCP 工具构建交互式 UI（charts/forms/dashboards），内联渲染在 Claude、ChatGPT 及其他合规聊天客户端。官方仓库包含规范、SDK 与示例。我们拉取了：
- `examples/basic-host/index.html`（400 bytes）：最小宿主入口壳，引用 `/src/index.tsx`、`/src/global.css`；
- `examples/basic-host/sandbox.html`（约 1KB）：sandbox iframe 壳，CSP 由 serve 端设置；**不是安全边界实现本身**；
- `examples/basic-server-preact/mcp-app.html`（379 bytes）：Preact 应用入口壳，引用 `/src/mcp-app.tsx` 等；
- 以及 README/LICENSE。这些文件是官方示例，不含完整构建依赖，不能直接独立运行；本模块将其列为“上游结构与契约参考”，不参与原创 HTML 生成。MCP Apps 的规范与示例可能更新，接入前读上游最新文档与许可。

### 2.7 MCP Tasks（experimental）

MCP 2025-11-25 规范中的 Tasks 被描述为由请求包装的持久状态机，用于请求方轮询与延迟结果获取；在 2025-11-25 引入并标注 experimental，设计与行为可能演进。本模块的 `longJobStates` 参考其异步/延迟结果思路，并结合通用队列/API 语义定义 `queued/running/paused/awaiting-input/succeeded/failed/cancelled/expired`（这是 Design Hub adapter 参考模型，不是 MCP 官方状态机原文的照搬，也不声称与 MCP Tasks 完全一致）。

### 2.8 AG-UI 与 A2A

- AG-UI：文档入口描述 AG-UI 为 Agent-User Interaction Protocol，采用 streaming event-based architecture，概念包含 run/lifecycle、text message delta、tool call、reasoning、state 等事件；本模块将其用于流式进度/事件化 UI 设计，未复制 SDK 或 schema。
- A2A：规范提供 agent 间任务、流式/异步、取消、推送通知、Agent Card 发现等；本模块参考其异步任务与取消/通知语义设计 AI 访问调度；未复制 SDK 或 schema，也不声称 A2A 合规。

## 3. 为什么最终原型是“原创自包含 + 少量上游快照”

- 许多标准化组件（shadcn/ui AI Elements、Apps SDK UI、assistant-ui 等）是 React/Tailwind/构建链组件，不能直接作为 Design Hub 的自包含 HTML 原型或离线模板使用；直接搬运会产生大量依赖、许可与版本漂移。
- 因此本模块交付 **8 个原创、自包含、本地可交互的 HTML 原型（桌面/移动共 16 个）**，参考了上述官方指南与模式分类；同时保留 **2 套许可清晰的官方上游快照**供需要对接 ChatGPT Apps / MCP Apps 的团队查阅，并明确记录未拉取项与原因。
- 原创原型不引用任何上游代码或图片，不含真实品牌 Logo/截图；所有数据为合成演示。上游快照原样保留 LICENSE/README 与文件哈希（见 `templates/ai-native/upstream/NOTICE.md`）。

## 4. 未能拉取/未验证的事项

- Apple HIG、PAIR、HAX、shadcn 文档为只读公开页面；Apple/PAIR/HAX 有版权/非代码许可，不纳入代码仓库；shadcn 当前模式未拉取（避免在未逐项核对每个组件许可/依赖时引入复制代码），后续如需要可拉取具体组件并附许可。
- MCP Apps 规范与示例在调研时通过 GitHub API 获取仓库树与 raw 文件；未在本地运行其示例应用（需 npm 安装/浏览器宿主），未验证任何合规/安全沙箱声明。
- 未对 AG-UI/A2A 做版本级 schema 一致性验证；本模块只引用其公开概念，不作为协议实现。
- 外部官方页面可能随时更新；本调研为 2026-12-16 快照，接入前以最新官方文档、许可与真实环境为准。

## 5. 来源链接

- Apple HIG Generative AI：https://developer.apple.com/design/human-interface-guidelines/generative-ai
- Apple HIG Machine Learning：https://developer.apple.com/design/human-interface-guidelines/machine-learning
- Google PAIR Patterns：https://pair.withgoogle.com/guidebook-v2/patterns
- Microsoft HAX Playbook：https://github.com/microsoft/HAXPlaybook
- shadcn/ui AI Elements：https://ui.shadcn.com/docs/ai-elements
- OpenAI Apps SDK UI：https://github.com/openai/apps-sdk-ui ；许可 https://github.com/openai/apps-sdk-ui/blob/main/LICENSE
- Vercel AI Elements：https://github.com/vercel/ai-elements ；许可 https://github.com/vercel/ai-elements/blob/main/LICENSE
- MCP Apps：https://github.com/modelcontextprotocol/ext-apps ；许可 https://github.com/modelcontextprotocol/ext-apps/blob/main/LICENSE
- MCP Tasks：https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/tasks
- AG-UI Events：https://docs.ag-ui.com/concepts/events ；repo https://github.com/ag-ui-protocol/ag-ui
- A2A：https://a2a-protocol.org/latest/specification/ ；repo https://github.com/a2aproject/A2A
