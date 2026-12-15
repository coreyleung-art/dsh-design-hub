# 设计中心（Design Hub）· AI 统一入口

这是设计中心（Design Hub）面向所有 AI 会话的统一领取页。**AI native 的第一原则：先发现，再执行**——进入后先调用一次 `design_entry`，就能知道这里有什么能力、有哪些模块、应该从哪个工具开始，不需要翻文档或逐个试工具。

## 1. AI 进入后先调 `design_entry`

```js
design_entry({})                          // 30 秒能力地图：工具、模块、场景路由、工作流、护栏
design_entry({ goal: '移动端拖拽排序组件' }) // 按自然语言目标返回最相关路线与工具
design_entry({ section: 'modules' })      // 全部模板 / 样板 / 25 个部件与手势模块 / 配方 / 系统与引擎
design_entry({ section: 'tools' })        // 21 个工具的用途与 actions
design_entry({ section: 'routes' })       // 全部场景路由与每步调用示例
design_entry({ section: 'all' })          // 完整能力手册
```

一次 `design_entry({})` 或 `design_entry({ goal })` 返回：

- **21 个工具 / 10 个技能**：按领域给出用途与起手调用，不再遗漏或猜工具名；
- **可直接使用的模块货架**：
  - 移动模板 8 个：onboarding、sign-in、home-tabs、list-detail、settings、bottom-sheet、checkout、feedback-states；
  - 流程样板 8 × 3 端：每个模板可由 `design_mobile({ action: 'scaffold' })` 生成 iOS / Android / HarmonyOS 自包含可交互 HTML；
  - 部件与手势模块 **25 个 / 5 类**：输入与操作、选择控件、反馈与浮层、结构与手势、手势动作（pull-refresh、drag-sort、swipe-dismiss、long-press-menu、double-tap-zoom）；整合页用 `kit`，单模块用 `component`；
  - 页面配方 8 个：dashboard、settings-form、data-table、marketing-hero、mobile-checkout、empty-state、auth、pricing；
  - 设计系统 21 个 / 设计引擎 22 个（`design_catalog({ view: 'compact' })` 查看全部）；
- **场景路由与工作流**：选系统、做令牌、做页面、移动样板/部件库、原型证据与验收、平面/印前、3D、视频、ComfyUI、资产与项目交接；
- **护栏**：official 与 adapter 区分、`design_validate` 有 error 不交付、`design_gate` 有证据才 ready、演示模块不等同生产等。

## 2. CLI 与 Agent 工具共用同一个入口

```bash
design-hub entry                    # 与 design_entry({}) 同一份能力地图
design-hub entry 移动端手势组件        # 目标路由
design-hub entry --json             # 机器可读 JSON（含 tools / modules / routes / workflows）
design-hub call design_entry section=modules
design-hub call design_entry goal="做一张 A4 海报"
design-hub tools                    # 仅 Host 工具名单（21 个）
design-hub skill list               # 仅技能名单（10 个）
design-hub mcp --print-config       # 生成 MCP 客户端配置（stdio，21 个工具）
design-hub mcp --print-config --tools core  # 只暴露 9 个高频工具
```

没有 `design-hub` 命令时：

```powershell
& "$env:USERPROFILE\.dsh\design-hub\design-hub.cmd" entry
& "$env:USERPROFILE\.dsh\design-hub\design-hub.cmd" entry 移动端手势组件
```

Windows 包内启动器：`design-hub/bin/design-hub.cmd`。

## 3. MCP 适配器（stdio · 给其他 AI 客户端）

设计中心提供零依赖 stdio MCP server **`design-hub-mcp`**（也可用 `design-hub mcp` 启动）。它把 21 个工具通过标准 MCP 暴露给 Claude Desktop / Claude Code / Codex / Cursor / DSH MCP client 等；每次 `tools/call` 桥接到运行中的本机 Host，返回与原生工具相同的渲染文本。

```bash
design-hub mcp --print-config                 # 带绝对路径的 mcpServers JSON
design-hub mcp --print-config --tools core    # 裁剪为 9 个高频工具，省上下文
design-hub-mcp --help                         # 选项与配置示例
```

- MCP 客户端（Claude Desktop / Claude Code / Cursor 等）通用配置：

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

- 工具集：`--tools all`（默认 21）/ `core`（9 个高频）/ `entry`（只有 `design_entry`）/ 自定义逗号分隔工具名；也可用 `DESIGN_HUB_MCP_TOOLS`。
- 协议：stdio 换行分隔 JSON-RPC 2.0；支持 `2025-11-25` / `2025-06-18` / `2025-03-26` / `2024-11-05`（更新的客户端请求协商回 `2025-11-25`）；能力为 tools，`initialize.instructions` 同样引导先调 `design_entry`；工具结果带 Host 原生渲染文本，`ok:false` 转为 `isError:true`。
- 前置条件：Node.js >= 20，且本机已启动启用了设计中心插件的 DeepSeek Harness（Host 必须运行）。适配器只连回环地址，不监听端口、不保存凭据；Host 未运行时仍可从静态清单 `tools/list`，调用返回明确错误。
- 项目级工具建议显式传 `projectPath`。DSH 原生 `@deepseek-ai/dsh-mcp-client` 配置示例（`toolLoading: on-demand`）与完整边界见 [docs/mcp.md](docs/mcp.md)。

## 4. 技能（10 个）

```text
design-master     端到端 UI 设计主流程（先调 design_entry 做入口）
design-review     设计评审（只审不改）
design-tokens     令牌与主题
design-mobile     移动规范 / 三端令牌 / 模板 / 部件与手势库
design-a11y       无障碍
design-workbench  文稿 / 原型 / 画布 / 资产库
design-graphic    平面与印前
design-3d         3D 资产
design-video      视频与动效
design-hub-cli    CLI 接入与工具发现
```

文件版：`design-hub/skills/*.md`。技能按需加载；**只知道“想做什么”而不知道用哪个技能/工具时，先调 `design_entry({ goal })`**。

## 5. 工具（21 个）

```text
design_entry      design_catalog    design_plan       design_recipe
design_tokens     design_bridge     design_mobile     design_export
design_validate   design_context    design_gate       design_prototype
design_evidence   design_artifact   design_asset      design_board
design_run        design_graphic    design_3d         design_video
design_registry
```

CLI 与 Agent 工具执行同一套 Host 实现。工具名、插件 id、包名与路由保持稳定。

## 6. 端点

CLI 依次读取：

```text
--url
DESIGN_HUB_URL
~/.dsh/design-hub/cli-endpoint.json
./.design-hub/cli-endpoint.json
```

插件启动时会写：

```text
~/.dsh/design-hub/cli-endpoint.json
~/.dsh/design-hub/design-hub.cmd
```

## 7. 使用原则

- 直接 UI 设计优先加载 `design-master`，第一件事是 `design_entry` 或 `design_entry({ goal })`；
- 只做移动端规范/样板/部件与手势库 → 加载 `design-mobile`，`design_mobile({ action: 'list' })` 会列出模板、流程样板与 25 个模块；
- 终端、CI、其他 Agent 框架用 `design-hub-cli` + `design-hub entry [goal]`；
- 其他 MCP 客户端用 `design-hub-mcp`（或 `design-hub mcp`），先用 `design-hub mcp --print-config` 获取配置；
- 不凭记忆编造设计系统、令牌、色值、印刷参数、3D 预算或视频规则；
- 写操作与 Agent 工具权限一致；CLI 只监听本机回环地址；
- 预览、截图、渲染仍在「设计中心」Web 面板或专用工具完成。

## 8. 生成运行与文档

```bash
design-hub run action=preflight baseUrl=http://127.0.0.1:8188
design-hub run action=queue baseUrl=http://127.0.0.1:8188
design-hub run action=history
design-hub run action=snapshot
```

```text
design-hub/README.md
design-hub/ENTRY.md
skills/design-hub-cli.md
docs/mcp.md
docs/mobile-design-research.md
docs/MAINTENANCE.md
design-hub/skills/README.md
```
