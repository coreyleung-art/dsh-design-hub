# 设计中心 MCP 适配器（v2.49.1）

设计中心现在提供一个**零依赖的 stdio MCP server**：`design-hub-mcp`。它把 23 个 `design_*` 工具（含 DSH 插件设计引擎 `design_dsh` 与 AI-native 接口设计/调度 `design_ai_native`）通过标准 Model Context Protocol 暴露给 Claude Desktop、Claude Code、Codex、Cursor 或其他支持 stdio MCP 的 AI 客户端；也提供 `design-hub mcp` 子命令作为同一实现。

**它不是重新实现一套工具**：`tools/list` 来自与 Host 工具定义同步生成的静态描述清单（启动探测时无需等待 Host），每次 `tools/call` 都通过本机回环端点调用运行中的设计中心 Host，与原生工具、CLI 共用同一套 `execute`、权限、项目记忆、校验、闸门与渲染器。调用结果返回原生渲染文本（例如 `design_entry` 的中文能力地图），不是原始 JSON。

## 1. 前置条件

1. Node.js >= 20（本适配器没有任何第三方依赖；不需要安装 `@modelcontextprotocol/sdk`）。
2. 本机运行着启用了「设计中心（Design Hub）」插件的 DeepSeek Harness——Host 负责实际执行工具，并在 `~/.dsh/design-hub/cli-endpoint.json` 写入回环端点。
3. 适配器只连接 `http://127.0.0.1` / `localhost` 回环地址，**不监听任何端口、不读取或保存凭据、不向远端发送数据**。Host 未运行时 `tools/list` 仍可用（来自静态清单），`tools/call` 返回明确的「设计中心 Host 不可用」错误。

## 2. 给 MCP 客户端配置

### 2.1 生成配置（推荐）

```powershell
design-hub mcp --print-config
# 或
design-hub-mcp --print-config
# 只看高频工具（9 个）
design-hub mcp --print-config --tools core
```

`--print-config` 输出带当前安装绝对路径的 `mcpServers` JSON（`command` 为 `node`，`args[0]` 为 `bin/design-hub-mcp.mjs` 的绝对路径），可直接合并进客户端配置。从稳定运行态（`~/.dsh/design-hub/installed/current`）运行时，输出的 `args[0]` 是稳定的 `installed/current/bin/design-hub-mcp.mjs`，后续升级无需改外部配置。没有 PATH 命令时：

```powershell
node "<设计中心包目录>/bin/design-hub-mcp.mjs" --print-config
```

### 2.2 通用 `mcpServers` 配置（Claude Desktop / Claude Code / Cursor 等）

```json
{
  "mcpServers": {
    "design-hub": {
      "command": "node",
      "args": ["<设计中心包目录>/bin/design-hub-mcp.mjs"]
    }
  }
}
```

Windows 也可以用 `--print-config` 输出的绝对路径；带 MCP 支持的客户端会自动以子进程启动并在 stdio 上传输 JSON-RPC 2.0（每行一条消息）。

### 2.3 DeepSeek Harness 的 MCP 客户端配置（可选）

DSH 内置 `@deepseek-ai/dsh-mcp-client` 的配置形状如下（来自本机已安装版本的文档）。**同一 profile 已经加载设计中心插件时，优先直接使用原生 `design_*` 工具与 `design_entry`，不必重复挂 MCP**；此配置适用于想把桥暴露给其他 DSH profile / 验证 MCP 接入的场景：

```yaml
- insert:
    - id: design-hub-mcp
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: designhub
        transport: stdio
        command: node
        args: ['<设计中心包目录>/bin/design-hub-mcp.mjs']
        toolLoading: on-demand        # 24 个工具 schema 约 51KB，建议按需加载
        startupTimeoutMs: 15000
```

连接成功后，DSH 里的工具名是 `mcp__designhub__design_entry` 等；`on-demand` 时先用 `mcp__designhub__load_tools` 加载。DSH 的 stdio 启动环境会清理含 KEY/PASSWORD/SECRET/TOKEN 的环境名；本适配器不需要任何凭据环境变量。

## 3. AI 进入后怎么用

MCP 的 `initialize` 响应带有 `instructions`：先调 `design_entry({})` 或 `design_entry({ goal: "<一句话目标>" })`，按返回路线调用具体工具。例如：

```json
{ "name": "design_entry", "arguments": { "goal": "移动端拖拽排序手势组件" } }
```

返回原生渲染的路线（`design_mobile({ action: "components", category: "gesture" })` 等），随后调用：

```json
{ "name": "design_mobile", "arguments": { "action": "list" } }
```

`design_mobile` 的目录会列出 8 个流程样板、25 个部件/手势模块与 5 个分类、下一步调用。项目级工具（`design_prototype` / `design_evidence` / `design_gate` / `design_artifact` / `design_asset` / `design_context` / `design_board`）建议显式传 `projectPath`，尤其是在 Host 默认工作区不是目标项目时。

## 4. 工具裁剪（上下文效率）

MCP 客户端通常会把 `tools/list` 的全部描述放进模型上下文。24 个工具的 schema 合计约 51KB，因此适配器支持裁剪：

| 配置 | 暴露的工具 | 适用场景 |
| --- | --- | --- |
| `all`（默认） | 全部 22 个 | 需要完整设计中心能力（含 DSH 插件设计引擎）；DSH 推荐配合 `toolLoading: on-demand` |
| `core` | 9 个：`design_entry`、`design_catalog`、`design_plan`、`design_mobile`、`design_tokens`、`design_validate`、`design_prototype`、`design_evidence`、`design_gate` | 大多数 UI / 移动端 / 验收流程，节省上下文 |
| `entry` | 1 个：`design_entry` | 仅做能力发现/路由；需要其他工具时再换配置 |
| 自定义 | 逗号分隔工具名，如 `design_entry,design_mobile,design_validate`；可与配置集混用 | 只给某个会话所需能力 |

设置方式：命令行 `--tools core`，或环境变量 `DESIGN_HUB_MCP_TOOLS=core`（命令行优先）。未知名称在启动时忽略并写入 stderr；若没有任何有效项则回退 `all` 并警告。被裁剪掉的工具在 `tools/call` 时返回 `Unknown tool`，不会转发给 Host。

## 5. 协议与行为

- **Server 标识**：`serverInfo.name = "design-hub"`、`title = "设计中心（Design Hub）"`、`version` 为当前包版本。
- **Transport**：stdio，换行分隔的 JSON-RPC 2.0；stdout 只写协议消息，诊断只写 stderr。
- **能力**：`capabilities: { tools: { listChanged: false } }`；不声明 resources / prompts。`resources/list` 与 `prompts/list` 返回空数组以容忍探测；`ping` 返回 `{}`。
- **协议版本**：支持 `2025-11-25`（最新）、`2025-06-18`、`2025-03-26`、`2024-11-05`。客户端请求其他（更新）版本时协商回 `2025-11-25`。已用 `@modelcontextprotocol/sdk 1.32.2` 与 DSH 内置 `@modelcontextprotocol/client 2.2.0` 实测握手成功。
- **方法**：`initialize`、`notifications/initialized`、`notifications/cancelled`、`ping`、`tools/list`、`tools/call`。未知方法返回 JSON-RPC `-32601`；未知工具或非对象 `arguments` 返回 `-32602`。
- **调用桥**：`POST <host>/design-hub/cli?render=1`；Host 在原有 `{ok, tool, result}` 之上附带 `rendered`（与原生工具相同的 markdown 文本）。旧 Host 没有 `rendered` 时自动回退为格式化 JSON。`result.ok === false` 变成 MCP 工具结果的 `isError: true`（内容包含原错误/渲染文案）；Host 网络、HTTP 或协议错误变成 JSON-RPC `-32603`，消息会提示 Host 不可用与启动方法。
- **超时与取消**：每次调用默认 120 秒（`--timeout` 或 `DESIGN_HUB_MCP_TIMEOUT_MS` 可覆盖）。客户端发送 `notifications/cancelled` 会中止适配器发往 Host 的 HTTP 请求；Host 侧已经开始的写操作/渲染任务不保证回滚或停止，结果以幂等操作为准。若客户端自身超时更短（DSH 默认 `toolCallTimeoutMs: 60000`），以客户端为准，必要时在 DSH 配置中调大。
- **静态工具清单**：`lib/mcp-tool-manifest.json` 由 `node scripts/build-mcp-manifest.mjs` 从真实 Host 定义生成（`describeDesignHubTools()`），不含 `outputSchema` 与机器路径；`tests/mcp.test.mjs` 强制它与当前 24 个工具定义逐项一致，新增/修改工具 schema 后必须重新生成。
- **结果形态**：文字内容块（`content: [{type:"text", text:"..."}]`），不返回 `structuredContent`、图片块或资源链接；渲染文本中如有文件路径/artifact id，按文本使用。需要机器可读结果时优先用 CLI 的 JSON 输出，或调用返回 JSON 的工具。
- **副作用与权限**：写入类工具（artifact、asset import/link、prototype、evidence、gate、board、context append 等）会像原生工具一样修改项目 `.design-hub/` 数据；适配器不额外提权，也没有独立许可系统。所有访问都在本机当前用户权限下。

## 6. 排障

| 现象 | 检查 |
| --- | --- |
| `Host 不可用` / `fetch failed` | 确认 DeepSeek Harness 已启动且「设计中心」插件启用；检查 `~/.dsh/design-hub/cli-endpoint.json` 的 `url` 可达（`design-hub doctor`） |
| `只连接本机回环 Host` | `--url` / `DESIGN_HUB_URL` 写了非回环地址；MCP 适配器不支持远程 Host（安全限制），请用本机端点 |
| 客户端看不到工具 | 先运行 `node bin/design-hub-mcp.mjs --help`、`--print-config` 确认路径；检查客户端日志中的 stderr；确认 `--tools` 没有把工具裁掉 |
| DSH 启动超时 | 配置 `startupTimeoutMs`；本适配器初始化不需要 Host，通常很快。若 `failOnStartupError` 开启且 MCP 子进程失败，检查 `node` 是否在 DSH PATH 中，或将 `command` 改为绝对 `node.exe` |
| 工具报 `Unknown tool` | 查看 `tools/list`（或 `--print-config` 中的 `--tools`）确认该工具在暴露范围内 |

## 7. 验证记录（v2.47.0）

- `tests/mcp.test.mjs`：**96 项检查**，使用确定性 fake Host + 真实 stdio 子进程覆盖握手、版本协商、tools/list（23 个与真实定义同步，含 design_ai_native（AI-native 11 原则/8 界面模式/16 原创原型/10 调度模式/19 条启发式审计规则 audit/verify 组合校验（audit + 通用 design_validate，16 原型均 100 分）/原型直存 save-prototype/上游快照）、design_dsh、design_mobile 登录/授权扩充及 16 个授权标准部件（P0 8 + P1 8，7 类，phase 过滤）+ 4 家 P2 扩展 Provider（passkey/apple/google/enterprise-sso，8 变体，22 来源，21 专项场景）/AuthErrorTaxonomy/AuthProviderAdapter 契约描述/枚举）、tools/call（渲染文本 / JSON 回退 / isError / HTTP 错误）、未知工具/参数/方法、解析错误后恢复、stdin 关闭干净退出、`core` 与自定义 `--tools` 过滤、Host 离线时静态 tools/list 与明确错误、端点解析（回环限制/优先级/缺失）、配置输出、CLI `mcp` 子命令、package bin/files 与注册表能力。
- 新增/扩充 `tests/mobile-auth-components.test.mjs`：**319 项检查**，覆盖 17 个标准错误码/重试策略/恢复动作/信号映射、AuthProviderAdapter 校验器与能力声明、16 个标准部件（P0 8 + P1 8，7 类，phase 过滤）× 3 端演示与 16 iframe 整合库、渲染与工具 schema；`tests/entry.test.mjs` 86 项；`tests/mobile-auth.test.mjs` 170 项；新增 `tests/mobile-auth-p2.test.mjs` **70 项检查**（4 家扩展 Provider / 8 变体 / 22 来源 / 21 专项场景、Adapter 校验器扩展支持、信号映射、render 与工具 schema）；新增 `tests/ai-native.test.mjs` **192 项检查**（v2.45 增加 verify 组合校验 16 模板逐项 pass/100、自定义 warning/fail、仅调度、verify save:true 保存/持久化/自定义 saveError、默认不写项目；v2.44 增加 19 条审计规则的合格/不合格/修复断言、16 个内建模板全部 audit pass/100、save-prototype 持久化与自动审计；另覆盖知识包/调度策略/16 原型生成与脚本语法/自包含/上游快照许可/工具接线/入口/技能/MCP/registry）；全仓 `scripts/verify.mjs`：**39 passed, 2 skipped, 0 failed**。
- 真实客户端验证：
  - `@modelcontextprotocol/sdk 1.32.2`（profile 中可用副本）`StdioClientTransport` + `Client`：连接成功，`listTools` 22 个，`callTool` 的 `design_entry({goal})` 与 `design_mobile({action:'list'})` 返回原生渲染文本，`design_recipe({id:'nope'})` 返回 `isError: true`。
  - DSH 内置 `@modelcontextprotocol/client 2.2.0`（用 DSH 自带 Electron Node 运行 `@deepseek-ai/dsh-mcp-client` 同款 Client/StdioClientTransport）：协商 `2025-11-25`，`serverInfo {name:'design-hub', title:'设计中心（Design Hub）', version:'2.45.0'}`，`listTools` 22 个（含 `design_dsh`），`callTool design_entry / design_mobile（含 login-templates、auth-flow、login-scaffold、auth-components、auth-component、auth-kit、auth-contracts、auth-providers、auth-provider 及 P1 phase 过滤）/ design_dsh` 均成功，stderr 为空。
- 运行中的 Host 通过 `design-hub/cli?render=1` 返回实际渲染文本：`design_entry` / `design_mobile` 返回原生路线与部件目录，`design_dsh({action:'list'})` 返回 DSH 插件设计引擎概览（116 令牌 / 27 规则 / 7 模式）。
- 全仓 `node scripts/verify.mjs`：包含新的 MCP 测试与既有测试全部通过（具体数字见发布记录）。

## 8. 已知边界

- 仅 stdio 传输，不启动 HTTP MCP 服务，也不内嵌 Host 进程；需要先运行带设计中心插件的 DSH。跨机器远程 AI 不能直接连接（回环安全边界）。
- 不提供 MCP resources、prompt templates、progress notifications、listChanged 推送或结构化输出；需要这些能力时再扩展。
- 工具 schema 是启动时从静态清单读取；Host 运行期间更新插件后，需要重启 MCP 客户端连接才能刷新工具清单（静态清单本身只在包更新/重新生成时变化）。
- 结果只保留文本，不把渲染中的图片（如 3D 转台 PNG）转成 MCP image blocks；需要看图请在「设计中心」Web 面板或通过原生证据工具/文件路径查看。
- MCP 调用与 CLI 一样依赖 Host 默认解析项目；跨项目/多工作区调用请显式传 `projectPath`。

参见：[README](../README.md)、[ENTRY](../ENTRY.md)、[skills/design-hub-cli.md](../skills/design-hub-cli.md)。
