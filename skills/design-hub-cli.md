---
name: design-hub-cli
description: "Design Hub CLI 与 MCP：在任意会话/终端/外部 AI 中调用设计中心的目录、选型、令牌、验收、文稿、原型、画布、资产与多域审阅；用 design-hub tools / design-hub entry 发现能力，用 key=value 或 JSON 传参，也可通过 design-hub-mcp（stdio MCP 适配器）接入 MCP 客户端。"
whenToUse: "当其他会话、脚本、CI 或外部 AI 客户端需要在不加载原生 design_* 工具的情况下调用设计中心，或需要把设计能力接进 MCP 客户端时使用；直接做当前会话的 UI 设计仍优先用 design-master 等工具。"
---

# Design Hub CLI

把设计中心的 **24 个工具** 暴露为本地 CLI；CLI 与 Agent 工具共用同一套 Host 实现。AI 首次进入直接调 `design_entry`（Agent 工具）或下面的 `design-hub entry`（CLI），一次获取能力地图、工具索引与模块目录。

## 统一入口

先运行：

```bash
design-hub entry
design-hub entry 移动端手势组件        # 按自然语言目标返回执行路线
design-hub entry --json                # 机器可读能力地图（含 tools / modules / routes）
```

它输出当前端点、24 个工具、14 个技能与领取方式，并调用 Host 的 `design_entry` 返回能力地图、25 个部件/手势模块、8 个移动模板与 8 个流程样板、7 个登录交互原型模板、5 个跨 App 授权登录逻辑模板（企业微信/微信/抖音/支付宝）、8 个页面配方、DSH 插件设计引擎、场景路由与护栏；完整说明见包内 `ENTRY.md`。

## MCP 适配器（stdio，给其他 AI 客户端）

设计中心同时提供零依赖 MCP server：`design-hub-mcp`（或 `design-hub mcp`）。它把 24 个工具通过标准 MCP stdio JSON-RPC 暴露给 Claude Desktop / Claude Code / Codex / Cursor / DSH MCP client 等；每次调用都桥接到本机运行中的 Design Hub Host，返回值与原生工具相同的渲染文本。

```powershell
design-hub mcp --print-config                 # 输出带绝对路径的 mcpServers JSON
design-hub mcp --print-config --tools core    # 只暴露 9 个高频工具，省上下文
node "<包目录>/bin/design-hub-mcp.mjs" --help  # 选项与配置说明
```

- 传输：stdio，换行分隔 JSON-RPC 2.0；协议版本 2025-11-25 / 2025-06-18 / 2025-03-26 / 2024-11-05（更新的请求协商回 2025-11-25）；`initialize` 的 `instructions` 同样引导先调 `design_entry`。
- 工具裁剪：`--tools all|core|entry|name,name` 或 `DESIGN_HUB_MCP_TOOLS`；`core` 包含 `design_entry`、`design_catalog`、`design_plan`、`design_mobile`、`design_tokens`、`design_validate`、`design_prototype`、`design_evidence`、`design_gate`。
- 前置条件：Node.js >= 20，且本机已启动启用了设计中心插件的 DeepSeek Harness（Host）。适配器只连接本机回环端点、不监听端口、不保存凭据；Host 未运行时 `tools/list` 仍可读静态清单，调用会返回明确错误。
- 项目级工具（prototype/evidence/gate/artifact/asset/context/board）建议显式传 `projectPath`。结果是一个 text content block，不返回结构化图片块/资源；工具返回 `ok:false` 时 MCP `isError:true`。
- DSH 原生的 `@deepseek-ai/dsh-mcp-client` 可用 `transport: stdio`、`command: node`、`args: ['<包目录>/bin/design-hub-mcp.mjs']`，24 个工具 schema 约 49KB，建议配置 `toolLoading: on-demand`；同 profile 已有原生设计工具时无需重复挂 MCP。详细配置见 `docs/mcp.md`。

## 发现与调用

```bash
design-hub tools
design-hub call design_entry section=modules
design-hub call design_entry goal="移动端手势组件"
design-hub mobile action=components category=gesture
design-hub mobile action=login-templates
design-hub mobile action=login-scaffold templateId=auth-entry platformId=ios
design-hub mobile action=auth-flow flowId=identity-chain
design-hub mobile action=auth-flow flowId=wechat variantId=web-qr-login
design-hub mobile action=auth-components
design-hub mobile action=auth-components phase=P1
design-hub mobile action=auth-component componentId=account-recovery-panel platformId=ios
design-hub mobile action=auth-component componentId=auth-result-recovery platformId=ios
design-hub mobile action=auth-kit platformId=ios
design-hub mobile action=auth-contracts
design-hub mobile action=auth-providers
design-hub mobile action=auth-provider providerId=passkey variantId=platform-authenticator
design-hub ai-native action=list
design-hub ai-native action=principles category=trust
design-hub ai-native action=scheduling
design-hub ai-native action=scaffold templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=audit templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=verify templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=save-prototype templateId=ai-approval-checkpoint viewport=mobile
design-hub catalog '{"query":"dashboard"}'
design-hub validate --file audit.json
design-hub asset action=stats
```

如果 PATH 里没有 `design-hub`，用稳定启动器：

```bash
~/.dsh/design-hub/design-hub.cmd tools
```

Windows 也可直接调用包内 `bin\design-hub.cmd`。

别名：catalog / bridge / validate / plan / recipe / tokens / mobile / dsh / context / export / artifact / asset / prototype / evidence / gate / graphic / 3d / video / run / board / registry。

## 端点

CLI 依次读取：

1. `--url`；
2. `DESIGN_HUB_URL`；
3. `~/.dsh/design-hub/cli-endpoint.json`；
4. `./.design-hub/cli-endpoint.json`。

Host 在注册路由时自动写 3；其他会话通常无需配置。

## 常见工作流

```bash
# 选型 + 计划
design-hub plan brief="后台数据看板" framework=vue density=compact

# 令牌验收
design-hub validate --file tokens-and-css.json

# 文稿 / 原型 / 画布
design-hub artifact action=list
design-hub prototype action=list
design-hub board action=get id=board-xxxx

# 生成运行：预检 / 队列 / 历史 / 锁 / 快照
design-hub run action=preflight baseUrl=http://127.0.0.1:8188
design-hub run action=queue baseUrl=http://127.0.0.1:8188
design-hub run action=history
design-hub run action=lock id=run-xxxx

# 资产库
design-hub asset action=query text=hero
design-hub asset action=provenance id=ast_xxxx
design-hub asset action=compare id=ast_a compareId=ast_b
```

## 约束

- 只通过本地 Host 通信，不把凭据写进命令行；
- 预览、截图、3D/视频渲染仍由 Design Hub 的 Web 面板/工具完成；
- 写操作（artifact/prototype/asset/gate/board）与 Agent 工具权限一致；
- 输出是 JSON，失败时退出码为 1，可直接接 CI。


## 标准资产登记（asset.register）

- `design-hub register-asset --file integration/asset-registration/examples/request.json --projectPath <项目> --json`（等价 `design-hub asset action=register ...`）
- 契约 `design-hub.asset-registration/v1`：`design_asset({ action:"register", projectPath, registration })`；支持 `dryRun:true` 预检、幂等回放、标准回执；详情见 `integration/asset-registration/README.md`、`skills/design-asset-registration.md`。
- MCP 标准服务：`design-hub-mcp --tools design_asset`，调用同一 tool `design_asset` action `register`。
