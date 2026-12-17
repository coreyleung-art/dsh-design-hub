# 设计中心（Design Hub）· AI 统一入口

这是设计中心（Design Hub）面向所有 AI 会话的统一领取页。**AI native 的第一原则：先发现，再执行**——进入后先调用一次 `design_entry`，就能知道这里有什么能力、有哪些模块、应该从哪个工具开始，不需要翻文档或逐个试工具。

## 1. AI 进入后先调 `design_entry`

```js
design_entry({})                          // 30 秒能力地图：工具、模块、场景路由、工作流、护栏
design_entry({ goal: '移动端拖拽排序组件' }) // 按自然语言目标返回最相关路线与工具
design_entry({ section: 'modules' })      // 全部模板 / 样板 / 25 个部件与手势模块 / 7 个登录交互原型 / 5 个跨 App 授权逻辑模板 / 16 个授权标准部件（P0 8 + P1 8，7 类）/ 4 家 P2 扩展 Provider（8 变体）/ 契约 / 配方 / 系统与引擎
design_entry({ section: 'tools' })        // 24 个工具的用途与 actions
design_entry({ section: 'routes' })       // 全部场景路由与每步调用示例
design_entry({ section: 'all' })          // 完整能力手册
```

一次 `design_entry({})` 或 `design_entry({ goal })` 返回：

- **24 个工具 / 14 个技能**：按领域给出用途与起手调用，不再遗漏或猜工具名；
- **可直接使用的模块货架**：
  - 移动模板 8 个：onboarding、sign-in、home-tabs、list-detail、settings、bottom-sheet、checkout、feedback-states；
  - 流程样板 8 × 3 端：每个模板可由 `design_mobile({ action: 'scaffold' })` 生成 iOS / Android / HarmonyOS 自包含可交互 HTML；
- 部件与手势模块 **25 个 / 5 类**：输入与操作、选择控件、反馈与浮层、结构与手势、手势动作（pull-refresh、drag-sort、swipe-dismiss、long-press-menu、double-tap-zoom）；整合页用 `kit`，单模块用 `component`；
- **登录交互原型模板 7 个**：`auth-entry` / `auth-consent` / `qr-login` / `app-return-auth` / `phone-bind` / `account-link` / `identity-conflict`；`design_mobile({ action: 'login-templates' })` 查看，`login-template` 详情，`login-scaffold({ templateId, platformId })` 生成 iOS/Android/HarmonyOS 三端自包含可交互 HTML 原型（本地演示，不连真实 provider、不生成真实二维码/短信）。
- **跨 App 授权登录逻辑模板 5 个**：统一身份链编排 `identity-chain` + 企业微信 `wecom` / 微信 `wechat` / 抖音 `douyin` / 支付宝 `alipay`（11 个实现变体、19 个状态、16 条必须安全规则、29 个官方来源，捕获 2026-12-16）；`design_mobile({ action: 'auth-flows' })` 列表，`auth-flow({ flowId | providerId, variantId? })` 获取官方入口、服务端换取、身份链、决策表与边界。
- **授权标准部件 16 个 / 7 类（P0 8 + P1 8）**：P0 `entry` `auth-provider-list`、`authorize` `auth-scope-consent` / `auth-transaction-status` / `qr-login-panel` / `auth-result-recovery`、`binding` `phone-bind-form` / `account-conflict-resolver`、`account` `linked-identity-list`；P1 `recovery-security` `account-recovery-panel` / `reauth-dialog` / `risk-challenge-panel`、`sessions` `session-device-list` / `account-switcher` / `guest-upgrade-sheet`、`privacy` `auth-notice-preferences` / `third-party-sdk-notice`。`auth-components` 列表（可按 `phase: P0|P1`、`category` 过滤）/ `auth-component` 契约（带 `platformId` 生成独立演示 HTML）/ `auth-kit` 16 部件整合库（约 1.1MB，srcdoc 沙箱 iframe）；另 `auth-contracts` 提供 **AuthErrorTaxonomy**（17 个 `AUTH_*` 错误码、重试策略、恢复动作、已核实 Provider 信号映射）与 **AuthProviderAdapter v1.0.0**（方法/能力/不变量/17 一致性场景 + 4 家 10 个实现变体能力声明（另有 identity-chain 的 authorization-code 编排变体，逻辑模板共 11 个变体），`unknown/to_verify` 显式标注）。详见 [docs/mobile-auth-components.md](docs/mobile-auth-components.md)。
- **P2 扩展 Provider 标准件 4 家 / 8 变体**：`passkey`（WebAuthn 平台认证器 / 跨设备 hybrid）、`apple`（Sign in with Apple 原生 / Web REST）、`google`（Web OIDC / 原生 Credential Manager·SDK）、`enterprise-sso`（企业 OIDC + PKCE / SAML 2.0 Web SSO）；`auth-providers` 列表（可按 category=passwordless / consumer-idp / enterprise-sso 过滤）/ `auth-provider({ providerId, variantId? })` 详情（别名支持 webauthn、通行密钥、苹果登录、siwa、谷歌登录、sso、oidc、saml）。每家含官方入口与授权步骤、身份作用域、安全护栏、AuthProviderAdapter 方法映射、能力声明、22 个官方来源与 21 个专项一致性场景，`unknown/to_verify` 显式标注；复用既有 16 个标准部件与 AuthErrorTaxonomy/AuthProviderAdapter，不重写页面或状态机。不是平台官方 SDK/RP/SP/IdP 实现。详见 [docs/mobile-auth-providers.md](docs/mobile-auth-providers.md)。
  - **AI-native 接口设计与访问调度（`design_ai_native`）**：11 条 AI-native 设计原则、8 个界面模式、16 个原创自包含可交互 HTML 原型（desktop/mobile：agent-chat / copilot-in-context / artifact-review / approval-checkpoint / long-running-task / ai-preferences-controls / ai-access-console / agent-handoff）、10 个 AI 访问调度模式（4 层：控制面/调度面/执行面/观测面）+ Design Hub 参考访问策略（工具分级/预算/重试/租约/长任务/审计，参考而非运行时强制）、16 项验收检查表 + **19 条可执行启发式审计规则**（`verify` 组合校验 = audit + 通用 design_validate；16 个原创原型两项均 pass/100 分）（`audit`：interface 9 + scheduling 10，对 markup/css/schedule 或内建模板输出 verdict/score/findings/fix；不是安全扫描/合规认证）+ **Host 内 `save-prototype` 原型直存**（生成并写入项目原型修订库，返回 designId/revision/previewUrl/自动审计摘要，避免 CLI/MCP 传大 HTML 超 16KiB）；动作：`list` / `principles` / `patterns` / `pattern` / `scheduling` / `templates` / `template` / `scaffold` / `audit` / `verify` / `save-prototype` / `checklist`。已拉取上游开放许可参考快照：OpenAI Apps SDK UI（MIT tokens/README）、MCP Apps 官方示例壳（Apache-2.0/MIT）；调研 shadcn/ui AI Elements、Vercel AI Elements（迁移/弃用未拉取）、Apple HIG Generative AI、PAIR、HAX、AG-UI、A2A、MCP Tasks。原则/策略为 adapter 整理与官方资料转述，不是厂商认证；原创原型为本地演示，不调用真实模型、不发网络请求、不处理真实用户数据。详见 [docs/ai-native.md](docs/ai-native.md)、[docs/ai-native-research.md](docs/ai-native-research.md)。
  - 页面配方 8 个：dashboard、settings-form、data-table、marketing-hero、mobile-checkout、empty-state、auth、pricing；
- 设计系统 22 个 / 设计引擎 23 个（`design_catalog({ view: 'compact' })` 查看全部，含 DSH 插件设计引擎）；
- **场景路由与工作流**：选系统、做令牌、做页面、移动样板/部件库、原型证据与验收、平面/印前、3D、视频、ComfyUI、资产与项目交接；
- **护栏**：official 与 adapter 区分、`design_validate` 有 error 不交付、`design_gate` 有证据才 ready、演示模块不等同生产等。

### DSH 插件设计引擎（`design_dsh` · `design-dsh-plugin` 技能）

为 **DeepSeek Harness（DSH）插件 UI 与交互设计**准备专用设计引擎：基于本机 DSH 0.3.0-rc.2 安装包的主题样式与公开规范，提供 116 个令牌（70 颜色 / 21 尺度动效阴影 / 16 排版 / 9 间距 adapter）、27 条交互规则、7 个插件 UI 模式与启发式审计。

```js
design_dsh({ action: 'profile' })
design_dsh({ action: 'tokens', theme: 'dark' })
design_dsh({ action: 'rules', category: 'focus' })
design_dsh({ action: 'patterns', patternId: 'confirm-modal' })
design_dsh({ action: 'audit', css, markup, code })
design_dsh({ action: 'export', format: 'css' }) // 也支持 json / dtcg
```

- **特别记住**：`--dsw-alias-brand-primary` 是中性墨色（#0F1115 / #F9FAFB），**不是蓝色**；交互强调/焦点蓝是 `--dsw-alias-state-business-primary`（#4176E6 / #7AAAFF）；`done` 是紫色（#7C3AED / #A78BFA）。
- 完整说明：[docs/dsh-plugin-design.md](docs/dsh-plugin-design.md)；为 DSH 设计插件界面时先加载 `design-dsh-plugin` 技能。

### 登录交互原型与跨 App 授权登录（`design_mobile` 扩充）

登录页、第三方授权入口、授权同意、扫码状态、App 拉起/回跳、手机号绑定、账号中心身份链与身份冲突/合并确认，统一用 `design_mobile` 的 `login-*` 动作；企业微信、微信、抖音、支付宝的跨 App 授权登录逻辑用 `auth-*` 动作。

```js
design_mobile({ action: 'login-templates' })
design_mobile({ action: 'login-template', templateId: 'identity-conflict' })
design_mobile({ action: 'login-scaffold', templateId: 'auth-entry', platformId: 'ios' }) // android / harmonyos 同样支持
design_mobile({ action: 'auth-flows' })
design_mobile({ action: 'auth-flow', flowId: 'identity-chain' })
design_mobile({ action: 'auth-flow', flowId: 'wecom', variantId: 'in-app-oauth' })
design_mobile({ action: 'auth-flow', flowId: 'wechat', variantId: 'web-qr-login' })
design_mobile({ action: 'auth-flow', flowId: 'douyin', variantId: 'web-scan-login' })
design_mobile({ action: 'auth-flow', flowId: 'alipay', variantId: 'web-redirect' })
design_mobile({ action: 'auth-components' }) // 16 个授权标准部件（P0 8 + P1 8）；phase=P0|P1；category=entry|authorize|binding|account|recovery-security|sessions|privacy
design_mobile({ action: 'auth-components', phase: 'P1' }) // 8 个账号安全与恢复部件
design_mobile({ action: 'auth-component', componentId: 'account-recovery-panel', platformId: 'ios' }) // P1 契约 + 演示
design_mobile({ action: 'auth-component', componentId: 'auth-result-recovery' }) // props/events/stateModel/错误绑定/无障碍
design_mobile({ action: 'auth-component', componentId: 'qr-login-panel', platformId: 'ios' }) // 附独立自包含演示 HTML
design_mobile({ action: 'auth-kit', platformId: 'ios' }) // 16 部件整合库（srcdoc 沙箱 iframe，约 1.1MB）
design_mobile({ action: 'auth-contracts' }) // 错误分类 + Provider Adapter 契约 + 能力声明 + 一致性场景
design_mobile({ action: 'auth-providers' }) // P2 扩展 Provider：4 家 / 8 变体 / 22 官方来源 / 21 专项场景
design_ai_native({ action: 'scheduling' }) // AI-native：4 层 / 10 调度模式 + Design Hub 参考访问策略
design_ai_native({ action: 'scaffold', templateId: 'ai-agent-chat', viewport: 'desktop' }) // 16 个原创原型之一
design_ai_native({ action: 'audit', templateId: 'ai-agent-chat', viewport: 'desktop' }) // 19 条规则启发式审计；或 audit({markup,css,schedule})
design_ai_native({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop' }) // audit + 通用 design_validate 组合校验（16 个原型均 pass/100）
design_ai_native({ action: 'save-prototype', templateId: 'ai-approval-checkpoint', viewport: 'mobile' }) // Host 内保存原型并返回自动审计
design_mobile({ action: 'auth-provider', providerId: 'passkey', variantId: 'platform-authenticator' })
design_mobile({ action: 'auth-provider', providerId: '苹果登录', variantId: 'web-redirect' }) // 别名解析
design_mobile({ action: 'auth-provider', providerId: 'enterprise-sso', variantId: 'saml2-websso' })
```

- 关键事实：企业微信成员 `userid` / 非成员 `openid`，`snsapi_privateinfo` 必须 `agentid`（否则按 base 且无敏感信息），code 一次 5 分钟；微信 App 原生 scope 只能 `snsapi_userinfo`、网站扫码 `snsapi_login`，`openid` 应用级、`unionid` 同一开放平台账号级；抖音 `open_id` 应用级、`union_id/unionid` 同开发者/同主体条件内，网站应用当前为扫码登录；支付宝 `open_id` 应用级、`user_id` 退役中，`auth_code` 一次有效 3 分钟至 24 小时动态，`auth_base` 静默基础 / `auth_user` 主动同意。
- 安全边界：密钥只在服务端；授权码一次性短时效仅服务端兑换；state/transaction 绑定会话、一次性校验；身份只信服务端换取结果；禁止静默合并账号；签发自有会话而非 provider token；始终有手机号等替代登录与取消/拒绝/过期恢复。
- 完整对照表、流程图、来源与边界：[docs/mobile-auth.md](docs/mobile-auth.md)。原型是本地交互演示，逻辑模板不是可直接上线的 SDK/后端；生产接入以官方最新文档与真实沙箱为准。

## 2. CLI 与 Agent 工具共用同一个入口

```bash
design-hub entry                    # 与 design_entry({}) 同一份能力地图
design-hub entry 移动端手势组件        # 目标路由
design-hub entry --json             # 机器可读 JSON（含 tools / modules / routes / workflows）
design-hub call design_entry section=modules
design-hub call design_entry goal="做一张 A4 海报"
design-hub tools                    # 仅 Host 工具名单（23 个）
design-hub skill list               # 仅技能名单（11 个）
design-hub mcp --print-config       # 生成 MCP 客户端配置（stdio，24 个工具）
design-hub mcp --print-config --tools core  # 只暴露 9 个高频工具
design-hub dsh action=profile       # DSH 插件设计引擎
design-hub dsh action=tokens theme=dark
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
design-hub ai-native action=list
design-hub ai-native action=scheduling
design-hub ai-native action=scaffold templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=audit templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=verify templateId=ai-agent-chat viewport=desktop
design-hub ai-native action=save-prototype templateId=ai-approval-checkpoint viewport=mobile
design-hub mobile action=auth-providers
design-hub mobile action=auth-provider providerId=passkey variantId=platform-authenticator
```

没有 `design-hub` 命令时：

```powershell
& "$env:USERPROFILE\.dsh\design-hub\design-hub.cmd" entry
& "$env:USERPROFILE\.dsh\design-hub\design-hub.cmd" entry 移动端手势组件
```

Windows 包内启动器：`design-hub/bin/design-hub.cmd`。

## 3. MCP 适配器（stdio · 给其他 AI 客户端）

设计中心提供零依赖 stdio MCP server **`design-hub-mcp`**（也可用 `design-hub mcp` 启动）。它把 24 个工具通过标准 MCP 暴露给 Claude Desktop / Claude Code / Codex / Cursor / DSH MCP client 等；每次 `tools/call` 桥接到运行中的本机 Host，返回与原生工具相同的渲染文本。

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

- 工具集：`--tools all`（默认 23）/ `core`（9 个高频）/ `entry`（只有 `design_entry`）/ 自定义逗号分隔工具名；也可用 `DESIGN_HUB_MCP_TOOLS`。
- 协议：stdio 换行分隔 JSON-RPC 2.0；支持 `2025-11-25` / `2025-06-18` / `2025-03-26` / `2024-11-05`（更新的客户端请求协商回 `2025-11-25`）；能力为 tools，`initialize.instructions` 同样引导先调 `design_entry`；工具结果带 Host 原生渲染文本，`ok:false` 转为 `isError:true`。
- 前置条件：Node.js >= 20，且本机已启动启用了设计中心插件的 DeepSeek Harness（Host 必须运行）。适配器只连回环地址，不监听端口、不保存凭据；Host 未运行时仍可从静态清单 `tools/list`，调用返回明确错误。
- 项目级工具建议显式传 `projectPath`。DSH 原生 `@deepseek-ai/dsh-mcp-client` 配置示例（`toolLoading: on-demand`）与完整边界见 [docs/mcp.md](docs/mcp.md)。

## 4. 技能（11 个）

```text
design-master     端到端 UI 设计主流程（先调 design_entry 做入口）
design-review     设计评审（只审不改）
design-tokens     令牌与主题
design-mobile     移动规范 / 三端令牌 / 模板 / 部件与手势库
design-dsh-plugin DSH 插件 UI / 交互设计（--dsw-* 令牌、原语、布局、模式、审计）
design-a11y       无障碍
design-workbench  文稿 / 原型 / 画布 / 资产库
design-graphic    平面与印前
design-3d         3D 资产
design-video      视频与动效
design-hub-cli    CLI 接入与工具发现
```

文件版：`design-hub/skills/*.md`。技能按需加载；**只知道“想做什么”而不知道用哪个技能/工具时，先调 `design_entry({ goal })`**。

## 5. 工具（23 个）

```text
design_entry      design_catalog    design_plan       design_recipe
design_tokens     design_bridge     design_mobile     design_export
design_dsh        design_validate   design_context    design_gate
design_prototype  design_evidence   design_artifact   design_asset
design_board      design_run        design_graphic    design_3d
design_video      design_registry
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
- 只做移动端规范/样板/部件与手势库，或登录页交互原型/跨 App 授权登录（企业微信/微信/抖音/支付宝）→ 加载 `design-mobile`，`design_mobile({ action: 'list' })` 会列出模板、流程样板、25 个模块、7 个登录交互原型模板与 5 个跨 App 授权登录逻辑模板；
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
