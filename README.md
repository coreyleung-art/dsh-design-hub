# 设计中心 · Design Hub

> 给智能体的设计能力层，给项目的设计工作台。

Design Hub 把三件事放进同一个 DSH 插件：

1. **设计知识**：22 个设计系统 × 23 个设计引擎，12 个语义槽位，8 个页面配方，3 个移动平台令牌包（iOS / Android / HarmonyOS）、DSH 插件设计引擎、8 个原创移动交互模板、7 个登录交互原型模板、5 个跨 App 授权登录逻辑模板（统一身份链 + 企业微信/微信/抖音/支付宝）与 16 个授权标准部件（P0 8 + P1 8，7 类）+ 4 家 P2 扩展 Provider（passkey/apple/google/enterprise-sso，8 变体）+ 错误分类/Provider Adapter 契约，可执行验收标准；
2. **设计能力**：24 个全局工具与 14 个全局技能（`design-master` / `design-review` / `design-tokens` / `design-a11y` / `design-workbench` / `design-graphic` / `design-3d` / `design-video` / `design-hub-cli` / `design-mobile` / `design-dsh-plugin` / `design-ai-native` / `design-user-feedback` / `design-asset-registration`），任何 Agent 都能按需加载；**AI 进入先调 `design_entry`**，一次拿到能力地图、工具索引、模块清单与目标路由；
3. **设计过程**：项目记忆、Artifact / Run 索引、批注、缩略图、方案画布、平面/印前预检、3D 资产审阅/转台/交互查看/Blender PBR、视频交付预检、官方右侧栏预览、验收与交付卡。

它不替代 Figma、ComfyUI 或组件库，而是把**选型 → 令牌 → 页面规格 → 生成/实现 → 文稿归集 → 评审 → 验收**串成一条可复用的流程。
目录只是入口，不是插件全部。

### AI native：进入后先调 `design_entry`

```js
design_entry({})                               // 能力地图：21 工具 / 10 技能 / 模块货架 / 场景路由 / 护栏
design_entry({ goal: '移动端拖拽排序组件' })   // 按自然语言目标返回最相关路线、工具与模块
design_entry({ section: 'modules' })           // 8 模板 + 8 流程样板 + 25 部件/手势模块(5 类) + 8 配方 + 系统/引擎
```

CLI 同样可用：`design-hub entry`、`design-hub entry 移动端手势组件`、`design-hub entry --json`。完整的模块清单、工作流和下一步调用都在这一个入口里；`design_mobile({ action: 'list' })` 也直接列出模板、流程样板、25 个部件/手势模块与 5 个分类。

### MCP 适配器（v2.37 · stdio · 给其他 AI 客户端）

新增零依赖 stdio MCP server **`design-hub-mcp`**（或 `design-hub mcp`）：把 23 个 `design_*` 工具按标准 Model Context Protocol 暴露给 Claude Desktop、Claude Code、Codex、Cursor、其他支持 stdio MCP 的 AI 客户端与 DSH MCP client。`tools/list` 读取与真实 Host 定义同步的静态清单（Host 启动探测期间也可用），每次 `tools/call` 经本机回环端点调用运行中的设计中心 Host，与原生工具共用 `execute` 与权限，并返回**原生渲染文本**（如 `design_entry` 的中文路线、`design_mobile` 的模块目录、`design_dsh` 的插件令牌/规则）。

```powershell
design-hub mcp --print-config                 # 输出带绝对路径的 mcpServers JSON
design-hub mcp --print-config --tools core    # 裁剪为 9 个高频工具，省上下文
node "<设计中心包目录>/bin/design-hub-mcp.mjs" --help
```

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

- 工具集：默认 `all` 22 个；`core` 9 个高频工具；`entry` 只有 `design_entry`；或逗号分隔自定义名字。`--tools` 或 `DESIGN_HUB_MCP_TOOLS` 控制。
- 协议：stdio 换行分隔 JSON-RPC 2.0，能力 `tools`；支持 `2025-11-25` / `2025-06-18` / `2025-03-26` / `2024-11-05`（更新版本协商回 `2025-11-25`）；`initialize.instructions` 同样引导先调 `design_entry`。工具级 `ok:false` 转为 MCP `isError:true`，Host 故障返回 JSON-RPC 错误。
- 要求：Node.js >= 20，且本机正在运行启用了设计中心的 DeepSeek Harness（Host 必须运行）；适配器只连本机回环地址，不监听端口、不保存凭据。Host 未运行时仍可从静态清单 `tools/list`，调用会返回明确错误；项目级工具建议显式传 `projectPath`。
- 真实兼容验证：`@modelcontextprotocol/sdk 1.32.2` 与 DSH 内置 `@modelcontextprotocol/client 2.2.0` 均握手成功（协商 `2025-11-25`），`listTools` 23 个（含 `design_dsh`、`design_ai_native`），`design_entry` / `design_mobile`（含登录原型、授权逻辑、标准部件/契约）/ `design_ai_native`（11 原则/8 模式/16 原创原型/10 调度模式/上游快照）/ `design_dsh` 调用返回渲染文本；`tests/mcp.test.mjs` 96 项检查通过。完整配置、DSH YAML 示例、边界与排障见 [docs/mcp.md](docs/mcp.md)。

### 登录交互原型与跨 App 授权登录（v2.39 · `design_mobile` 扩充）

把“登录页只会手机号/验证码”的缺口补上：`design_mobile` 新增 **7 个登录交互原型模板** 与 **5 个跨 App 授权登录逻辑模板**（统一身份链编排 `identity-chain` + 四家 provider：`wecom` 企业微信、`wechat` 微信、`douyin` 抖音、`alipay` 支付宝；共 11 个实现变体、19 个状态、16 条必须安全规则、29 个官方来源，证据捕获 2026-12-16）。

```js
design_mobile({ action: 'login-templates' }) // 7 个交互原型模板；login-template 看详情
design_mobile({ action: 'login-scaffold', templateId: 'auth-entry', platformId: 'ios' }) // 生成三端自包含 HTML 原型
design_mobile({ action: 'auth-flows' }) // 5 个跨 App 授权逻辑模板
design_mobile({ action: 'auth-flow', flowId: 'identity-chain' }) // 统一身份链、决策表、状态机、安全规则
design_mobile({ action: 'auth-flow', flowId: 'wechat', variantId: 'web-qr-login' }) // 微信网站应用扫码
```

- **7 个登录交互原型**：`auth-entry`（企业微信/微信/抖音/支付宝入口 + 手机号备用 + 协议校验）、`auth-consent`（授权同意与数据范围，头像昵称可选不默认勾选）、`qr-login`（扫码等待/已扫待确认/成功/过期/取消/刷新作废旧交易）、`app-return-auth`（App 拉起与返回：允许/取消/拒绝/过期/不可用/可重试/state 不匹配，不自动循环拉起）、`phone-bind`（首次授权后手机号绑定、已有账号不自动合并）、`account-link`（账号中心身份链绑定/解绑、至少保留一种方式、确认对话框焦点陷阱/Esc 回焦）、`identity-conflict`（脱敏候选账号、二次验证后合并、默认不合并）。每个可生成 `ios/android/harmonyos` 三端可交互 HTML；原型不连接真实 provider SDK、不生成可扫描二维码、不发送真实短信、不保存真实凭据。
- **四家身份链关键事实**：企业微信成员 `userid` / 非成员 `openid`（`snsapi_privateinfo` 必须 `agentid`，否则降级 base；code 一次 5 分钟）；微信 App 原生 scope 只能 `snsapi_userinfo`、网站扫码 `snsapi_login`，`openid` 应用级而 `unionid` 同开放平台账号级，code 10 分钟一次兑换、access_token 约 2h/refresh 约 30 天；抖音 `open_id` 应用级，`union_id/unionid` 仅在官方开发者/同主体条件内，网站应用当前为扫码登录（JS Bridge 半屏有版本条件并回退官方授权页）；支付宝 `open_id` 应用级、`user_id` 退役中，`auth_code` 一次有效且 3 分钟至 24 小时动态有效期，`auth_base` 基础静默 / `auth_user` 主动同意。
- **统一安全结论**：密钥/secret/私钥只在服务端；授权码一次性短时效、仅服务端兑换；state/transaction 随机绑定会话设备且一次性校验；身份只信服务端换取结果，身份键带 provider+环境+应用/租户作用域；禁止静默合并账号；签发自有会话而非复用 provider token；必须有手机号等替代登录方式与取消/拒绝/过期恢复；日志不落凭证；解绑/注销撤销关联会话并保留至少一种登录方式。
- **边界**：这是设计/逻辑模板与官方事实摘录（官方链接与“以官方页面为准”项见 data/输出），不是可直接上线的 SDK 或后端实现；真实接入需按官方最新文档、应用审核/scope/资格与真实沙箱复核。详见 [登录交互原型与跨 App 授权登录](docs/mobile-auth.md)。

### 授权登录标准部件与契约（v2.40 · `design_mobile` P0 扩充）

把整页原型进一步拆成**可组合的授权标准件**：新增 8 个 P0 交互标准部件（4 类：`entry` 登录入口 / `authorize` 授权过程 / `binding` 绑定与冲突 / `account` 账号安全），并补齐两份逻辑契约：`AuthErrorTaxonomy`（17 个 `AUTH_*` 标准错误码、6 类、重试策略/恢复动作/已核实 Provider 信号映射）与 `AuthProviderAdapter v1.0.0`（方法/能力/16 条不变量/17 个一致性场景 + 4 家 Provider、10 个实现变体的能力声明（另有 identity-chain 的 authorization-code 编排变体，逻辑模板共 11 个变体；未知/待核对项显式标注）。

```js
design_mobile({ action: 'auth-components' }) // 8 个 P0 标准部件；可按 category=entry|authorize|binding|account 过滤
design_mobile({ action: 'auth-component', componentId: 'auth-result-recovery' }) // 完整 props/events/stateModel/错误绑定/无障碍契约
design_mobile({ action: 'auth-component', componentId: 'qr-login-panel', platformId: 'ios' }) // 附独立自包含演示 HTML
design_mobile({ action: 'auth-kit', platformId: 'ios' }) // 8 部件整合库（每个演示在独立 srcdoc 沙箱 iframe）
design_mobile({ action: 'auth-contracts' }) // AuthErrorTaxonomy + AuthProviderAdapter + 能力声明 + 一致性场景
```

- **8 个标准件**：`auth-provider-list`（入口矩阵，ready/loading/not-installed/disabled/fallback）、`auth-scope-consent`（必需/可选 scope，可选默认未勾选，同意记录带 policyVersion）、`auth-transaction-status`（阶段/中止/有限重试/终态）、`qr-login-panel`（waiting/scanned/confirming/success/expired/cancelled，generation/TTL，刷新作废旧码）、`auth-result-recovery`（消费标准错误码渲染文案/重试策略/恢复动作）、`phone-bind-form`（手机号/邮箱、验证码节流、已有账号发 `bind-conflict` 不自动合并；复用 `otp-input`）、`account-conflict-resolver`（脱敏候选≤2、默认不选、二次验证后合并/登录已有/切换/取消）、`linked-identity-list`（绑定/解绑确认对话框焦点陷阱+Esc、至少保留一种方式守卫）。
- **契约要点**：用户取消/拒绝为 info 且不自动重试；`AUTH_STATE_MISMATCH` / `AUTH_TRANSACTION_CONSUMED` 为 blocking、禁止自动重试；有限重试有 `maxAttempts` 且新发起需新 transaction；`AUTH_IDENTITY_CONFLICT` 无自动合并动作；已核实信号映射：微信 SDK `-2`→CANCELLED、`-4`→DENIED，OAuth `40029`→CODE_EXCHANGE_FAILED、`45011`→RATE_LIMITED；未映射信号要求 adapter 显式映射。Adapter 方法 `buildAuthorizeRequest / exchangeCode / normalizeIdentity / mapError`（必须）+ `fetchProfile / refreshToken / revokeToken`（可选）；`unknown/to_verify` 项（如扫码 authCode TTL、抖音 WebBridge 参数、refresh/revoke 能力等）必须接入前核对官方文档。
- **演示生成物**：8 个部件 × 3 端 = 24 个独立 HTML 演示（约 53–66KB/个）+ 3 个 `auth-kit-<platform>.html` 整合库（约 534KB，含 8 个 `sandbox="allow-scripts"` 的 `srcdoc` iframe；嵌入 HTML 经 `<` 转义防脚本注入）；本地演示不含真实 SDK/二维码/短信/邮件/凭据，不发起网络请求；均使用平台令牌与语义变量，支持深浅色与 reduced-motion。单独 `auth-components` 货架不改变原 25 个通用部件/5 类。
- **验收（v2.41 更新）**：`tests/mobile-auth-components.test.mjs` **319 项通过**；回归 `mobile-auth` 170、`entry` 86、`mcp` 96，全仓 `verify` **39 passed, 2 skipped, 0 failed**。详见 [授权登录标准部件与契约](docs/mobile-auth-components.md)。

### 账号安全与恢复标准部件（v2.41 · P1 扩充）

在 P0 8 个授权基础件之上，同一 `auth-components` 货架追加 **8 个 P1 账号安全与恢复标准部件**（3 类），合计 **16 个标准部件 / 7 类**；可用 `phase: "P0" | "P1"` 过滤，`auth-kit` 整合库现在含 16 个独立沙箱 iframe（约 1.10 MB）。

```js
design_mobile({ action: 'auth-components', phase: 'P1' }) // 8 个 P1 账号安全与恢复部件
design_mobile({ action: 'auth-components', category: 'sessions' }) // recovery-security / sessions / privacy
design_mobile({ action: 'auth-component', componentId: 'account-recovery-panel', platformId: 'ios' }) // 契约 + 独立演示
design_mobile({ action: 'auth-kit', platformId: 'ios' }) // 16 部件整合库
```

- **P1 `recovery-security`（3）**：`account-recovery-panel` 账号恢复向导（脱敏线索→验证→重设凭据，6 位演示码 123456、限次锁定、统一提示防枚举、不自动登录）；`reauth-dialog` 敏感操作二次验证对话框（role=dialog/aria-modal、焦点陷阱、Esc/取消回焦、失败保持打开、成功签发限定 scope 的短时 grant）；`risk-challenge-panel` 风控验证挑战（device-approval / otp / human-check、挑战 ID/过期/限次、取消与客服出口）。
- **P1 `sessions`（3）**：`session-device-list` 登录设备与会话列表（当前/其他设备、风险文本标记、退出单个/其他所有设备确认对话框、本机退出后当前会话结束）；`account-switcher` 多账号切换面板（唯一当前账号、未保存草稿确认、切换后上下文重置、添加账号走完整授权、取消保持原账号）；`guest-upgrade-sheet` 游客升级正式账号（保留/不迁移数据清单、手机号或模拟第三方授权、已有账号冲突不自动合并、暂不升级不丢数据）。
- **P1 `privacy`（2）**：`auth-notice-preferences` 登录安全通知偏好（强制安全通知不可关闭、可选提醒、渠道不可用原因、保存/失败重试/重置版本）；`third-party-sdk-notice` 第三方 SDK 与数据共享清单（示例配置驱动、运营方/数据类别/目的/必需或可选/隐私政策入口、版本记录、不打开外链）。
- **演示与验收**：8 个 P1 × 3 端 = 24 个独立自包含 HTML（约 58–64KB/个），连同 P0 共 48 个独立演示；`tests/mobile-auth-components.test.mjs` 扩至 **319 项通过**（P1 元数据/契约、phase/category 筛选、P1 演示自包含与脚本语法、16 iframe 整合库、P1 渲染与工具 schema）；P1 数据均为合成演示（设备/账号/风控/SDK 清单），不连接真实身份、风控、会话、消息系统，不构成合规证明。

### P2 扩展 Provider 标准件（v2.42 · passkey / apple / google / enterprise-sso）

把授权登录从核心四家 Provider 扩展到 `passkey`（WebAuthn 平台认证器 / 跨设备 hybrid）、`apple`（Sign in with Apple 原生 / Web REST）、`google`（Web OIDC / 原生 Credential Manager·SDK）、`enterprise-sso`（企业 OIDC + PKCE / SAML 2.0 SP-initiated Web SSO）：**4 家 / 8 个实现变体 / 22 个官方来源 / 21 个专项一致性场景**；复用既有 `AuthProviderAdapter v1.0.0`、`AuthErrorTaxonomy`（17 错误码）与 16 个标准部件，**不重写页面或状态机**。

```js
design_mobile({ action: 'auth-providers' }) // 4 家 / 8 变体；可按 category=passwordless|consumer-idp|enterprise-sso 过滤
design_mobile({ action: 'auth-provider', providerId: 'passkey', variantId: 'platform-authenticator' })
design_mobile({ action: 'auth-provider', providerId: '苹果登录', variantId: 'web-redirect' }) // 别名解析
design_mobile({ action: 'auth-provider', providerId: 'enterprise-sso', variantId: 'saml2-websso' })
```

- **Passkey**：W3C WebAuthn L3（官方页面标注 2026-08-25 Recommendation）服务端一次性 challenge；验证 type/challenge/origin、RP ID hash、UP/UV 策略与保存公钥签名；保存 credentialId/公钥/signCount/BE/BS；signCount 只是风险信号（同步 Passkey 可为 0），绝不保存生物特征/私钥。
- **Apple**：授权码官方 REST 文档为单次使用、5 分钟有效；`sub` 在同一 Apple 开发团队关联 App 间稳定（保留 teamId 作用域）；ID token 以 Apple 公钥验证签名/iss/aud/exp/nonce；`client_secret` 为 ES256 JWT（Team ID/Key ID/.p8 仅服务端）；姓名/邮箱可能仅首次且邮箱可能为私密中继，不作主键；支持 `POST https://appleid.apple.com/auth/revoke`。
- **Google**：OIDC 授权码流程 + state/nonce/PKCE；服务端用 Google 公钥/官方验证库校验 ID token 的签名/iss/aud/exp/nonce；以 `sub` 为主键，`email_verified` 未验证不得自动关联；Android 推荐 Credential Manager、iOS 用官方 SDK，客户端仅取 ID token/serverAuthCode，secret 只在服务端。
- **企业 SSO**：OIDC Authorization Code + PKCE + Discovery（state/nonce、按租户 issuer JWKS 验证）；SAML 2.0 SP-initiated Web Browser SSO（签名/证书/算法、Issuer/Audience/Destination/Recipient/InResponseTo/时间条件、防签名包装与断言重放）；身份键 OIDC=(iss,sub)、SAML=(IdP entityID, NameIDFormat, NameID)；禁止仅凭邮箱自动合并。
- **验收**：新增 `tests/mobile-auth-p2.test.mjs` **70 项通过**；回归 `mobile-auth-components` 319、`mobile-auth` 170、`entry` 86、`mcp` 96；全仓 `verify` **39 passed, 2 skipped, 0 failed**。
- **边界**：官方公开标准/文档摘录 + Design Hub adapter 契约与能力声明，**不是平台官方 SDK、RP/SP/IdP 或后端实现**；各项 `unknown/to_verify`（平台 API/版本、Apple 原生 nonce/token 与密钥生命周期、Google SDK 配置与 TTL、企业 IdP 元数据/证书/NameID/属性/SLO 等）需接入前按官方最新文档与真实环境复核。详见 [P2 扩展 Provider 标准件](docs/mobile-auth-providers.md)。

### AI-native 接口设计与访问调度（v2.43–v2.45 · `design_ai_native`）

新增第 **23** 个工具 **`design_ai_native`** 与第 **12** 个技能 **`design-ai-native`**：让所有访问 Design Hub 的 AI 都知道 AI-native 界面怎么设计、AI 的访问调度怎么设计。知识包（捕获 2026-12-16）包含 **11 条设计原则、8 个界面模式、16 个原创自包含可交互 HTML 原型（8 模板 × desktop/mobile）、10 个 AI 访问调度模式（4 层架构）+ Design Hub 参考访问策略、16 项验收检查表、11 个官方/标准来源**，19 条可执行启发式审计规则（v2.44 audit）、**verify 组合校验**（v2.45：audit + 通用 `design_validate`，16 个原创原型两项均 pass/100 分）与 **Host 内原型直存**（v2.44 save-prototype），并实际拉取 **2 套开放许可的上游参考快照**（OpenAI Apps SDK UI MIT tokens/README；MCP Apps 官方示例壳），调研记录涵盖 shadcn/ui AI Elements（当前）、Vercel AI Elements（已迁移/将弃用，未拉取）、Apple HIG Generative AI、PAIR、HAX、AG-UI、A2A、MCP Tasks。

```js
design_ai_native({ action: 'list' })
design_ai_native({ action: 'principles', category: 'trust' })
design_ai_native({ action: 'patterns' }); design_ai_native({ action: 'pattern', id: 'approval-checkpoint' })
design_ai_native({ action: 'scheduling' }); design_ai_native({ action: 'scheduling', topic: 'retry' })
design_ai_native({ action: 'templates' }); design_ai_native({ action: 'template', id: 'openai-apps-sdk-ui' })
design_ai_native({ action: 'scaffold', templateId: 'ai-agent-chat', viewport: 'desktop' })
design_ai_native({ action: 'checklist', group: 'scheduling' })
```

- **11 条原则**：意图优先、能力透明、人类控制、确认门、溯源、工件优先、渐进披露、诚实反馈、隐私最小化、包容与回退、评测闭环；每条含 do / don't、自检问题与官方来源。
- **8 个界面模式 / 16 个原创原型**：`agent-chat`、`copilot-in-context`、`artifact-review`、`approval-checkpoint`、`long-running-task`、`ai-preferences-controls`、`ai-access-console`、`agent-handoff`；每个模板生成 desktop / mobile 两个自包含 HTML（内联 CSS/JS、无外部请求、本地交互、无真实模型/用户数据），可 `design_prototype({ action: 'apply' })` 预览并 `design_validate` / `checklist` 验收。
- **AI 访问调度 10 模式**：先发现后执行、意图路由风险分级、准入预算、优先级 + 加权公平队列、异步长任务生命周期、幂等键 + 有限重试 + 退避抖动、短租约 + 乐观并发、上下文/输出预算、流式事件 + 背压、熔断 + 全链路观测；附请求信封字段、异步状态机，以及 **Design Hub 参考访问策略**（只读自动 / 项目内生成 / 共享写入 / 高风险外部操作分级、预算与重试、审计字段；明确标注为设计建议、**不代表当前运行时已强制实施**）。
- **v2.45 通用验收对齐与 verify 组合校验**：修复模板共享 CSS 的 11px 字号错误（≥12px）、间距对齐 4px 网格、语义 `--ai-on-accent` 令牌替代字面 `#fff` 并逐行声明 token；16 个原创原型现在同时通过 AI-native audit（19 条）与通用 deterministic `design_validate`（对比度/字号/间距/硬编码颜色/alt/按钮名/焦点/减少动效等），两项均 **pass / 100 分、0 finding**。`design_ai_native({ action: 'verify', templateId, viewport })` 合并运行两类检查，返回 `verdict/score/errors/warnings/checks{aiNative,genericDesign}`；支持 `markup+css+schedule` 自定义校验；`save:true`（仅内建模板）会在校验同时直存项目原型修订库并返回 `prototype` 摘要。
- **v2.44 可执行审计与原型直存**：`design_ai_native({ action: 'audit', templateId, viewport })` 或 `audit({ markup, css, schedule })` 跑 **19 条启发式规则**（interface 9 + scheduling 10：AI 标识、停止/取消、确认门、来源、可访问播报、焦点/减少动效、隐私控制、非 AI 回退、禁止自动批准；预算、限流、有限安全重试、幂等、公平队列、审批、租约、异步任务、可观测性、熔断）；返回 `verdict / score / findings(ruleId,severity,where,expected,actual,fix)`。16 个原创内建原型均 pass/100。`save-prototype` 在 Host 内生成并直接写入项目原型修订库，返回 `designId / revision / previewUrl / 自动审计摘要`（不含大 HTML），避免 CLI/MCP HTTP 桥接 16KiB 请求体限制；仍需 `design_validate` / `design_gate` / 真实评审。
- **上游标准化调研与拉取**：实际拉取 `openai/apps-sdk-ui`（MIT，commit `0f00143c7a63…`：LICENSE / README / 约 51KB tokens.ts）与 `modelcontextprotocol/ext-apps`（Apache-2.0 / MIT transition，commit `ceb8dba531b4…`：LICENSE / README / basic-host 入口与 sandbox / basic-server-preact 应用壳）到 `templates/ai-native/upstream/`，原样未修改并附 NOTICE 与 SHA-256；原创原型不复制上游代码；[调研笔记](docs/ai-native-research.md)记录了哪些未拉取及原因（如 Vercel AI Elements 已迁移至 shadcn/ui、2026-11 底弃用）。
- **测试 / 验收**：新增 `tests/ai-native.test.mjs` **192 项通过**；回归 `entry` 86、`mcp` 96、`skills` 77、`dsh-design` 82、`mobile-auth-components` 319、`mobile-auth` 170、`mobile-auth-p2` 70；全仓 `verify` **39 passed, 2 skipped, 0 failed**。原生 / CLI / MCP 实测见交付记录。
- **边界**：原则 / 调度策略为 Design Hub adapter 整理与官方公开资料转述，**不是厂商认证 / 法律意见 / 合规审计**；原创原型为本地演示，不替代真实用户 / 无障碍 / 安全 / 隐私 / 法务测试、压力测试或生产审批实现；上游快照归原项目并按原许可使用、仅参考不参与运行时生成；MCP Tasks 为 experimental。详见 [AI-native 接口设计与访问调度](docs/ai-native.md) 与 [上游调研](docs/ai-native-research.md)。

### DSH 插件设计引擎与令牌模块（v2.38 · `design_dsh`）

面向 **DeepSeek Harness（DSH）插件设计与交互设计** 的专用设计引擎与令牌模块：目录新增系统 `dsh-plugin` 与引擎 `dsh-plugin-engine`，新增第 22 个工具 **`design_dsh`** 和第 11 个技能 **`design-dsh-plugin`**。令牌与规则直接取自本机 DSH `0.3.0-rc.2` 安装包（主题样式与官方包说明），不凭记忆编造。

```js
design_dsh({ action: 'profile' })                    // 定位、AppFrame 布局、控件几何、来源与边界
design_dsh({ action: 'tokens', theme: 'light' })      // 12 语义槽 + 116 个令牌（70 颜色 / 21 尺度动效 / 16 排版 / 9 间距 adapter）
design_dsh({ action: 'rules', category: 'focus' })    // 27 条交互规则，12 类
design_dsh({ action: 'patterns', patternId: 'settings-form' }) // 7 个插件 UI 交互模式
design_dsh({ action: 'audit', css, markup, code })    // DSH 契约启发式审计（原始颜色/焦点/降级/宿主 DOM 等）
design_dsh({ action: 'export', format: 'css' })       // css（--dh-* 回退契约）/ json / dtcg
```

- **关键事实**：`--dsw-alias-brand-primary` 是中性墨色（`#0F1115` / `#F9FAFB`），**不是蓝色**；交互强调/焦点蓝是 `--dsw-alias-state-business-primary`（`#4176E6` / `#7AAAFF`）；`done` 状态是紫色（`#7C3AED` / `#A78BFA`）。焦点环宽度 `2px`、回退到 business-primary；圆角 xs/sm/md/lg/xl/panel = 4/8/12/16/20/28px；动效 0.1/0.2/0.3s + `cubic-bezier(0.4, 0, 0.2, 1)`；正文默认 14px 跟随 `--dsh-content-font-size`、代码默认 11px。
- **27 条规则 / 7 个模式**：主题继承、颜色语义、字体排版、AppFrame 布局与 390px/767px 窄窗、共享原语与控件几何、Modal 焦点/顶层、reduced-motion、locale、插件生命周期、SettingsForm 契约、人工无障碍检查；7 个模式为 plugin-panel / settings-form / confirm-modal / status-feedback / filters-tabs / empty-loading / details-locale。
- **证据边界**：107 个 official-installed-source 令牌 + 9 个间距 adapter（DSH 无 spacing 变量，4px grid 为 Design Hub 适配）；不再分发 DSH 源 CSS/字体/图标。`design_bridge({ systemId: 'dsh-plugin' })` 也使用这套真实 12 槽值（不会输出通用蓝色基线）；`audit` 是静态启发式，不替代 DSH 运行时、真实主题截图与读屏验收。详见 [DSH 插件设计引擎与令牌模块](docs/dsh-plugin-design.md)。

## 对外一句话

**Design Hub 是 DSH 的设计能力层与项目设计工作台：让任意智能体按同一套设计系统、令牌与验收标准完成选型、生成、归集、评审和交付。**

- 对智能体：13 个全局技能 + 24 个工具，先用 `design_entry`（或 `design_entry({ goal })`）发现能力、工具与模块，再按需加载技能，不靠记忆编造设计系统、令牌、DSH 插件规范、移动平台规范、印刷参数、3D 预算或视频交付规则；
- 对项目：品牌、系统、例外、Artifact、Run、批注与评审结论可跨会话延续；
- 对前端：12 个语义槽位 → 5 种契约格式，另有移动端完整分层令牌包 → DTCG / CSS / Swift / Android XML / HarmonyOS ArkTS 导出，附源令牌映射与可执行验收；
- 对协作：复用官方 `present` / 右侧栏预览，不重复造预览器。

## 适合谁 / 不适合谁

**适合**

- 用 DSH 做前端/设计系统/多端令牌的团队与个人；
- 需要跨会话继承品牌、系统、例外与评审结论的项目；
- 用 ComfyUI、Figma 导出或手工产物做设计过程管理，需要文稿与 Run 谱系；
- 希望“任意智能体”在需要设计时自动走同一套标准。

**不适合**

- 需要多人实时像素级协作画布：用 Figma 或专门的 Design Studio 插件；
- 需要插件托管 Docker / ComfyUI 运行时：本插件只做 HTTP adapter，不管理容器；
- 纯后端、数据或运维任务。

## 它解决什么

设计系统的「令牌」通常散落在：

- 组件库文档（Ant Design 的 Seed/Map/Alias、Element Plus 的 `--el-*`、MUI 的 `palette.*`……）
- 设计工具（Figma Variables、Penpot 令牌）
- 令牌管线（Style Dictionary、Tokens Studio）
- 生成式工具（v0、Onlook、Anima、Locofy）

本插件把这些知识与过程收进一个面板、五个工作区：

1. **设计系统**：22 个系统 × 23 个引擎，可按框架、许可、角色筛选，查看令牌模型、令牌层、令牌格式、组件规模与前端契合度。
2. **设计引擎**：按角色查看输入 → 输出，区分设计工具、令牌管线、代码生成与文档协作。
3. **桥接工作台**：把 12 个语义槽位（颜色 / 圆角 / 间距 / 字体 / 字号 / 阴影 / 动效）导出为
   - DTCG JSON（W3C 设计令牌格式）
   - CSS 变量
   - Tailwind v4 `@theme`
   - Style Dictionary 配置
   - TypeScript 契约

   每一行都保留「源令牌名」注释（例如 `--ds-color-bg: #ffffff; /* colorBgLayout */`），方便把设计稿、组件库和代码对上。
4. **工作台**：归集图片/HTML/视频/令牌 Artifact，记录 Run 与 prompt/seed/model/workflow，支持缩略图、并排对比、批注、批准/拒绝；在「画廊 / 画布」间切换，画布节点只引用 Artifact id，支持平移/缩放/拖拽/自动布局/连线。
5. **对比**：最多 3 个设计系统横向对照，先看令牌模型与格式，再决定选型。
6. **平面/印前**：格式预设、成品尺寸、出血、安全区、DPI、CMYK/ICC、页数与印前预检；作为 `design-graphic` 技能与 `design_graphic` 工具。
7. **3D 资产审阅**：GLB/GLTF/OBJ/STL 的网格/材质/贴图/动画/LOD/单位统计、交接预检、四角度转台、浏览器交互查看器与可选 Blender PBR 渲染；作为 `design-3d` 技能与 `design_3d` 工具。
8. **视频/动效**：MP4/MOV 的分辨率/帧率/时长/编码/音轨/码率与横竖版/方图/4:5 交付预检；作为 `design-video` 技能与 `design_video` 工具。

## 安装

在 Harness 里安装本目录（绝对路径）：

```text
plugin_manager(action: "install_bundle", target: "C:\\Users\\YOUR_USERNAME\\Documents\\deepseek-harness\\default-workspace\\design-hub")
```

安装后左侧栏出现「设计中心」图标。若页面未出现，刷新一次 Web 页面；首次安装本地 bundle 若提示
`restart-required`，刷新后仍未出现时再重启 DSH。
卸载：`plugin_manager(action: "remove_bundle", target: "dsh-design-hub")`。

## 给智能体：全局设计能力层

安装后，插件在全局技能层注册十一个技能，所有智能体都能看到并按需加载，无需修改每个 Agent 的提示词：

| 技能 | 何时用 | 产出 |
|---|---|---|
| `design-master` | 从零设计/改造页面、组件、设计系统 | DesignDecision + PageSpec + ReviewReport |
| `design-review` | 只评审现有页面/组件/截图/代码 | 带 ruleId/where/fix 的 ReviewReport |
| `design-tokens` | 令牌、主题、品牌色、暗色、换肤、多端导出 | 12 槽位契约 + 迁移建议 |
| `design-mobile` | iOS / Android / HarmonyOS 交互规范、设计引擎、移动令牌与模板 | 带来源/证据状态的移动规范、12 槽投影、多端文件与 8 个模板 |
| `design-a11y` | 无障碍专项审计与修复 | WCAG 问题清单 + 修复顺序 |
| `design-workbench` | 文稿归集、ComfyUI/外部引擎过程记录 | Artifact/Run 索引 + 谱系 |

另有一条全局系统提示（`design-hub-capability`）：设计/UI 任务先加载 `design-master`，
评审/令牌/无障碍/文稿过程分别路由到对应技能。它不改变非设计任务，也不需要模式预设。

`design-master` 的固定工作流：

1. **约束**：先 `design_context get` 继承系统/品牌/例外；
2. **方向**：3–5 个关键词；有风格技能时最多加载一个；
3. **计划**：`design_plan`（方向、选型、PageSpec、令牌覆盖、风险）；
4. **令牌**：`design_tokens` 导入 → `design_bridge` / `design_export` 生成；
5. **规格**：先写 PageSpec，再写代码；
6. **验收**：`design_validate`，有 error 不得交付；
7. **交付**：DesignDecision + PageSpec + ReviewReport；生成文件用 `design_artifact` 登记，并写回项目记忆。

三个交付物都有固定 JSON 契约（见 Skill 正文）。这让“设计大师”从口号变成可复现的流程，而不是依赖模型自由发挥。

## 设计计划与配方

`design_plan` 把一句 brief 变成决策记录与页面规格：

- 推断页面配方（8 个）、平台、框架、方向与密度；
- 按契合度给设计系统打分，输出首选、理由与被拒方案；
- 输出 12 槽位覆盖、令牌覆盖项、PageSpec（分区/组件/状态/响应式/无障碍）、风险与下一步；
- 支持强制 `systemId` / `recipe` / `platform` / `framework`，也支持品牌色、暗色与紧凑密度。

8 个配方：dashboard、settings-form、data-table、marketing-hero、mobile-checkout、empty-state、auth、pricing。
每个配方都带分区、组件、状态、令牌、a11y、响应式与验收清单，可用 `design_recipe` 单独查看。

已有项目可用 `design_tokens({ systemId, tokens })` 导入 DTCG/扁平令牌，得到覆盖、缺口、暗色缺口、
非语义令牌与目标系统源令牌映射，再决定迁移。

6 个基准 brief 与 100 分 rubric 在 `lib/evals.js`，`node tests/evals.test.mjs` 自动评分。

## 项目记忆与多端导出

`design_context` 在工作区 `.design-hub/context.json` 保存：

- 已选设计系统、品牌色/字体/Logo、令牌前缀与暗色设置；
- 决策记录、已接受的标准例外、评审结论。

新会话先 `get` 继承，交付时 `set` + `append`，下一个智能体不用重新选型。文件是普通 JSON（0600），可审阅、可入版本库。

`design_export` 把令牌编译成 CSS 变量、SCSS、ESM、JSON、Swift、Android XML；纯函数、无外部构建依赖。
`design_tokens` 与 `design_export` 都接受 DTCG、扁平键值、Tokens Studio 导出和 Figma Variables JSON；
Figma 的 RGBA 颜色、Light/Dark modes、Tokens Studio 的 `global/dark` sets 与 `{alias}` 会被自动归一化。

## 移动端规范、令牌与模板（v2.31）

`design_mobile` 把 iOS（Apple HIG）、Android（Material 3 / Expressive）、HarmonyOS（HarmonyOS Design / ArkUI）的公开规范整理成可重复调用的模块；Web 面板新增「移动规范」页，`design_plan({ platformId })` 会优先选择对应平台并生成平台化 PageSpec。

```js
design_mobile({ action: 'list' })
design_mobile({ action: 'profile', platformId: 'ios' })
design_mobile({ action: 'tokens', platformId: 'android', brand: '#14532d' })
design_mobile({ action: 'template', platformId: 'harmonyos', templateId: 'checkout' })
design_mobile({ action: 'compare', platformIds: ['ios', 'android', 'harmonyos'] })
design_mobile({ action: 'export', platformId: 'ios', targets: ['json','css','swift','android','harmony'] })
```

- **令牌包**：iOS 63 项、Android 115 项、HarmonyOS 63 项；每项带 `sourceIds` 与 `official` / `official-source` / `adapter` 证据状态，不把适配基线说成官方规范。`tokens/dark` 是可交给 `design_export` 的 12 语义槽投影，`mobileTokens` 是完整 DTCG 分层包。
- **导出**：完整移动包可导出 DTCG JSON、CSS（预览 px）、Swift 常量、Android `values` / `values-night` XML、HarmonyOS ArkTS `DesignTokens.ets` 与 `color.json` 深浅色资源。DTCG/CSS/Swift 使用 `#RRGGBBAA`（RGBA），Android XML 与 ArkUI 原生文件自动转换为 `#AARRGGBB`（ARGB）；`DesignTokens.ets` 采用显式接口注解以通过严格 ArkTS 编译。
- **原生验收**：`node scripts/native-acceptance.mjs --out <dir>`（`npm run test:native`）会在本机有工具链时用 Android `aapt2` 编译链接 XML、用 HarmonyOS `hvigor` 做严格 ArkTS/资源编译并打包 HAP、用 `swiftc` 编译 Swift 消费者；缺失工具链显式跳过。2026-12-15 实测 Android 三套资源与 HarmonyOS HAP 均编译通过，Swift 本机缺编译器，详见 [验收记录](docs/acceptance-2026-12-15.md)。
- **模板库**：`onboarding` / `sign-in` / `home-tabs` / `list-detail` / `settings` / `bottom-sheet` / `checkout` / `feedback-states` 共 8 个原创流程规格；带页面/区块/状态、令牌解析、无障碍、三端适配与验收，不复制任何专有字体、图标、截图或 UI Kit 文件。
- **调研与边界**：完整中文调研见 [移动端设计调研](docs/mobile-design-research.md)，逐项来源见 [docs/mobile-research](docs/mobile-research/)；重点未确认/冲突项（例如 HarmonyOS 页面背景色与现行浮层阴影、Android Figma Kit 许可、iOS 无统一动效时长）均显式记录。
- **维护**：`node scripts/verify.mjs` 核验目录/数据/测试；`docs/MAINTENANCE.md` 与 `scripts/release.mjs` 约定版本、线上仓库、本地链接安装与 `~/.dsh/design-hub/upgrade-log.jsonl` 升级日志的闭环。

### 可交互移动样板（v2.33 · 全部 8 个模板 × 三端 = 24 个）

`design_mobile({ action: 'scaffold', platformId: 'ios' | 'android' | 'harmonyos', templateId })` 返回完整、自包含的 HTML 样板（`html` 字段），覆盖全部 8 个移动模板：`onboarding`（三步引导、跳过、权限准备与完成态）、`sign-in`（密码/验证码、校验、显隐、加载/成功）、`home-tabs`（四 Tab 底栏、权益展开、分类筛选、购物袋角标、再来一单）、`list-detail`（搜索/筛选/空态/收藏联动、详情与返回保留状态和焦点）、`settings`（深色与通知开关、主题同步、恢复默认）、`bottom-sheet`（规格单选、实时价格、焦点陷阱、Esc/遮罩关闭、inert 背景）、`checkout`（配送/自提、地址、数量改价、时段/支付、离线重试）、`feedback-states`（加载/空/出错/成功/离线五态、重试恢复与 `aria-busy`）。深浅色、reduced-motion、键盘 Tab 与 44/48px 触控目标均已接入平台令牌；`templates/mobile/*.html` 有 24 个同步检入的默认版本，`npm run build:templates` 可从令牌重新生成。

<img src="docs/assets/mobile-scaffolds/home-tabs-ios.png" width="195" alt="iOS 首页导航样板"> <img src="docs/assets/mobile-scaffolds/list-detail-android-state.png" width="195" alt="Android 列表详情样板"> <img src="docs/assets/mobile-scaffolds/bottom-sheet-android-state.png" width="195" alt="Android 底部弹层样板"> <img src="docs/assets/mobile-scaffolds/feedback-states-harmonyos-state.png" width="195" alt="HarmonyOS 反馈状态出错态">

- **真实交互回归**：`node scripts/mobile-scaffold-acceptance.mjs --browser <chrome-headless-shell> --out <dir>`（CDP）实测 24 个样板 **366/366** 通过；静态契约 **601** 项；`design_validate` **24/24 零 error**（Android 8×100，iOS 8×90，HarmonyOS 8×95，warning 例外已登记）。
- **Prototype / Gate**：验收项目保存 24 个原型（原 6 个刷新为 r2，新 18 个 r1）及 24 张初始截图与状态/报告证据；`design_gate` **ready · QA pass**。
- **详细文档**：[移动可交互样板](docs/mobile-scaffolds.md)（全部 8 个模板的三端预览、交互清单、验证结果与边界）。样板是 HTML 演示起点，不包含真实认证/支付/通知，也不替代原生 WebView、真机与读屏软件验收；Swift 真实编译按决定跳过。

### 移动组件与交互模块库（v2.35 · 25 个模块 × 三端）

`design_mobile` 提供三个动作：`components`（查询/过滤 25 个模块目录）、`component`（模块详情 + 指定平台独立演示 `demo.html`）、`kit`（整合全部 25 个模块与分类筛选的交互部件库页面）。模块分成 **输入与操作 / 选择控件 / 反馈与浮层 / 结构与手势 / 手势动作** 五类，共 25 个：

- **输入与操作**：buttons 按钮、text-field 输入框、search-field 搜索框、otp-input 六位验证码、slider 滑块。
- **选择控件**：segmented-control 分段控件、checkbox-radio 复选与单选、switch 开关、stepper 数字步进器、rating 五星评分。
- **反馈与浮层**：toast 轻提示（撤销/自动隐藏）、alert-dialog 确认对话框（原生 modal）、action-sheet 操作菜单、tooltip 工具提示、progress 进度与加载。
- **结构与手势**：tabs 顶部标签页、accordion 折叠面板、select-menu 下拉选择、removable-chips 可删除标签、swipe-actions 滑动操作（真实指针拖动 + 键盘“更多操作”替代入口）。
- **手势动作（v2.35 新增）**：pull-refresh 下拉刷新、drag-sort 拖拽排序、swipe-dismiss 滑动关闭、long-press-menu 长按上下文菜单、double-tap-zoom 双击定点放大；全部基于 Pointer Events，并各自提供按钮或键盘等价入口。

<img src="docs/assets/mobile-kit/component-kit-ios-initial.png" width="180" alt="iOS 交互部件库"> <img src="docs/assets/mobile-kit/component-drag-sort-ios.png" width="180" alt="拖拽排序手势模块"> <img src="docs/assets/mobile-kit/component-pull-refresh-ios.png" width="180" alt="下拉刷新手势模块"> <img src="docs/assets/mobile-kit/component-long-press-menu-ios.png" width="180" alt="长按菜单手势模块"> <img src="docs/assets/mobile-kit/component-double-tap-zoom-ios.png" width="180" alt="双击放大手势模块">

```js
design_mobile({ action: 'components', category: 'gesture' }) // input | selection | feedback | structure | gesture
design_mobile({ action: 'component', componentId: 'otp-input', platformId: 'ios' }) // demo.html
design_mobile({ action: 'kit', platformId: 'harmonyos' }) // 整合 25 模块的部件库 html
```

- **真实回归**：`node scripts/mobile-kit-acceptance.mjs --browser <chrome-headless-shell> --out <dir>` 实测三端 **270/270** 项通过（每端 90 项），覆盖每个模块真实交互、触控/320px、键盘、模态、指针拖动、下拉刷新、按住触发与双击；75 个单模块 demo 全部真实页面 smoke 通过。静态契约 **439** 项；`design_validate` 对 **78 个页面（3 个 kit + 75 个 demo）全部零 error**。
- **检入与文档**：[templates/mobile/component-kit-*.html](templates/mobile/) 共 3 个同步页面（流程样板 24 个 + kit 3 个 = 27 个检入 HTML）；完整模块说明、预览与边界见 [移动组件与交互模块库](docs/mobile-kit.md)。

## 全局资产库（P0）

`design_asset` 提供本地优先的全局资产层：

```text
~/.dsh/design-hub/library/
  index.sqlite
  blobs/sha256/...
  thumbs/
  exports/
```

- 内容寻址：同一文件只存一个 blob；
- SQLite + FTS5：查询、过滤、分页；
- 资产/修订/文件分离；
- 项目只写 `.design-hub/asset-refs.json`，不复制大文件；
- 默认 `import` 是 dry-run，确认后才写入；
- 迁移资产默认 `rights: needs-review`，不会把 `approved` 当成版权清晰。

### 标准资产登记（asset.register · v1）

日常把交付物登记为资产，统一用 **一个标准动作** `design_asset({ action: "register", projectPath, registration })`（契约 `design-hub.asset-registration/v1`）：

- 一次完成：校验 → 文件 sha256 指纹 → 项目 workbench Artifact → 全局内容寻址资产库 → 权利 → 按 `role` 项目链接 → 可选已有集合 → **标准回执**（`receipt.artifactId / assetId / revisionId / sha256 / rights / links / next`）。
- 默认安全权利 `needs-review / unknown / internal`；`rights.status:"clear"` 必须显式给非 `unknown` 许可；不继承旧迁移默认限制。
- 幂等：同 `idempotencyKey`（缺省由 project+kind+title+role+文件哈希生成）重复调用回放同一资产，不重复 blob/Artifact/修订；台账 `.design-hub/assets/registrations.json`。
- 先 `dryRun:true` 预检（不写入）；默认 `dryRun:false` 真实登记。
- **三入口同一实现**：
  - MCP：标准服务 `design-hub-mcp` 暴露 `design_asset` action `register`（`--tools design_asset` 可只暴露该工具）；
  - CLI：`design-hub register-asset --file request.json --projectPath <项目> --json`（等价 `design-hub asset action=register ...`）；
  - Skill：`design-asset-registration`（第 14 个技能，`design-hub skill show design-asset-registration` 或 `skills/design-asset-registration.md`）。
- 契约 schema、MCP 描述、CLI 指南与示例在 [`integration/asset-registration/`](integration/asset-registration/README.md)。

```js
design_asset({ action: "register", projectPath, dryRun: true, registration: { title: "Hero 原型", path: "dist/hero.html", kind: "prototype", tags: ["hero"], license: "internal-only", rights: { status: "needs-review", allowedUses: ["internal"] }, role: "prototype" } })
design_asset({ action: "register", projectPath, registration: { title: "Hero 原型", path: "dist/hero.html", kind: "prototype", role: "prototype" } })
```

> `import` / `import-local` 仍用于批量迁移（默认 dry-run）；登记不是验收/版权结论，`design_validate`、`design_gate` 与人工许可复核仍需单独完成。

```js
design_asset({ action: 'import', dryRun: true })
design_asset({ action: 'import', dryRun: false })
design_asset({ action: 'query', text: 'hero', kind: 'image' })
design_asset({ action: 'get', id: 'ast_...' })
design_asset({ action: 'link', id: 'ast_...', projectPath, role: 'hero' })
design_asset({ action: 'verify' })
design_asset({ action: 'export' })
```

P0 只做索引与迁移；资产库 UI 在 P1。

### 资产库面板（P1）

Design Hub 新增「资产库」Tab：

- 全部资产 / 本项目切换；
- 搜索、类型、状态、权利筛选；
- 图片卡片使用 `/design-hub/assets/file` 直接预览；
- 资产详情抽屉：id、类型、状态、权利、标签、修订、使用项目；
- 只读；写操作继续走 `design_asset` 工具。

只读路由：

```text
GET /design-hub/assets?q=&kind=&status=&rights=&project=&scope=&limit=&offset=
GET /design-hub/assets/get?id=
GET /design-hub/assets/file?id=&fileId=
GET /design-hub/assets/stats
```

### 缩略图、本地入库与加入项目（P2）

- 图片卡片优先读取 `/design-hub/assets/thumb`，失败回退原文件；
- `design_asset({ action: 'import-local', dryRun: true/false })` 扫描：
  - `.design-hub/evidence/*.png`
  - `.design-hub/gate/directions.svg`
  - `.design-hub/prototypes.json` 的当前修订
- 资产详情可「加入项目」，写入当前项目 `.design-hub/asset-refs.json`；
- 新增路由：

```text
GET  /design-hub/assets/thumb?id=
POST /design-hub/assets/link
```

P2 仍不做集合编辑、权利审核和画布投放。

### 集合、权利与批量加入（P3）

- `design_asset({ action: 'link-all' })`：把全部资产批量加入当前项目；
- `collection-create` / `collection-add` / `collections`：集合与筛选；
- `rights`：更新 `clear` / `needs-review` 等权利状态；
- 资产库面板支持「全部加入本项目」、集合筛选和详情内的权利状态操作。

```js
design_asset({ action: 'link-all', role: 'library' })
design_asset({ action: 'collection-create', name: 'Design Review' })
design_asset({ action: 'collection-add', collection: 'Design Review', id: 'ast_...' })
design_asset({ action: 'rights', id: 'ast_...', rights: { status: 'clear', allowedUses: ['internal'] } })
```

### 画布、全量修订、清理与集合 UI（P4）

- `design_asset({ action: 'canvas', id: 'ast_...' })`：把资产作为 `asset:<id>` 节点加入最近画布；
- `import-local` 现在导入 Prototype 的**全部历史修订**，不只是当前修订；
- `design_asset({ action: 'cleanup', dryRun: true/false })`：扫描并清理未被文件表引用的孤儿 blob；
- 资产库面板支持新建、重命名、删除集合，以及「加入画布」。

```text
POST /design-hub/assets/canvas
POST /design-hub/assets/cleanup
```

### 收尾（P5）

- 校对中英文界面文案，修复编码事故留下的 `?` 占位；
- 资产详情支持选择集合并加入；
- 集合支持「当前页加入集合」批量写入；
- 资产库支持「清理孤儿」：先 dry-run，确认后删除无引用 blob。

## Artifact / Run 索引

`design_artifact` 与 `design_run` 把设计产物和生成过程登记成一份可审阅的 manifest：

```text
<workspace>/.design-hub/workbench/manifest.json
```

- Artifact：标题、类型（image/video/html/pdf/code/tokens/doc）、文件、状态、标签、Run、lineage（prompt/seed/model/workflow）、design（systemId/decisionId/tokens）、批注。
- 批注：`x/y` 为 0–1 归一化坐标，可选 `w/h`，支持保存/删除。
- Run：引擎、状态、input、logs、error、outputs；输出 Artifact 自动挂到 Run。
- 状态：`draft → candidate → approved / rejected / archived`。
- `design_artifact add` 返回 `next.present` 建议：用官方 `present` 交付卡/右侧栏预览，**不自建预览器**。

这是 P0 的“文稿记忆”；并排对比与缩略图墙已由下面的 Client Gallery 提供，批注仍待做。

### ComfyUI 执行

`design_run` 已支持 ComfyUI：

```json
{ "action": "submit", "workflowPath": "flows/cafe.json", "overrides": { "6": { "text": "green cafe poster" } }, "params": { "3.seed": 42 }, "input": { "prompt": "green cafe poster", "seed": 42 } }
```

- `submit`：提交 API 格式 workflow，记录 `prompt_id` / workflowHash；
- `status`：轮询 `/history/{prompt_id}`，更新状态；
- `collect`：下载输出到 `.design-hub/workbench/outputs/<runId>/`，自动登记为 Artifact；
- `cancel`：先 `/queue delete`，失败再 `/interrupt`；
- 默认只允许本机 ComfyUI 地址；远程需 `allowRemote: true`；
- 不管理 Docker，不代理 ComfyUI UI；预览仍用 `present`/右侧栏。

### Client Gallery

面板的「工作台」Tab：

- 按 `kind` / `status` 筛选 Artifact；
- 图片显示**缩略图缓存**（首次请求生成 `thumbs/*.jpg`，之后直接复用）；
- 选中 2–4 个图片并排对比；
- 点击图片/「批注」打开详情：点击图片放置 0–1 归一化批注，支持保存/删除；
- 可批准 / 拒绝（写回 manifest）；
- 运行记录表显示 engine/status/label/outputs；
- 顶部可填项目路径，默认使用当前工作区；路径保存在浏览器 localStorage；
- 点击「打开」优先调用官方右侧栏预览（`dsh-resource://file/session/...`），失败时回退到新标签。

缩略图通过 `/design-hub/workbench/thumb?id=...&index=...` 读取；源文件较新时会重新生成，Windows 用 System.Drawing，其他平台回退原图。批注通过 `/design-hub/workbench/annotation` 写入 manifest。官方 `present` / 右侧栏预览保持不变。

### HTML 原型（Prototype）

面板新增「原型」Tab：

- `design_prototype` 保存 HTML 方案与修订链；
- 整页 `apply`，或 `oldString` + `newString` 定点修改；
- 实时 iframe 预览，支持 Desktop / Tablet / Mobile 宽度；
- 方案 / 修订切换；
- 并排对比：baseline 修订 vs 当前修订；
- 「点选」模式：点击预览元素，选择器、文本、outerHTML、位置回传并写入 manifest；
- 点选按 DSH 会话隔离：同一方案在不同会话各有一份 selection，互不覆盖；
- 模型用 `design_prototype({ action: 'selection', id })` 读取当前会话的点选反馈；
- 预览使用 `sandbox="allow-scripts"` + CSP sandbox，不能读取 Harness 主页面或同源 API。

存储：

```text
<workspace>/.design-hub/prototypes.json
```

限制：每方案 40 修订、单份 HTML 400k 字符、最多 32 个方案。该能力参考社区 Design 面板的修订/点选思路，但实现、存储与 API 均为本插件自有。

### 插件内浏览器取证（Evidence）

`design_evidence` 用**插件自带的隔离无头浏览器 profile**截取 Prototype 修订：

```js
design_evidence({ action: 'capture', prototypeId, revision, width, height })
design_evidence({ action: 'list' })
```

约束：

- 只接受 `design_prototype` 生成的 HTML，不接受任意 URL；
- 每次使用临时 profile，结束后删除；
- `--host-resolver-rules=MAP * ~NOTFOUND` 阻断外部 DNS；
- 禁用扩展、同步、后台网络、组件更新；
- 截图写入 `.design-hub/evidence/`；
- 可用 `DSH_DESIGN_BROWSER` 指定 Edge/Chrome/Chromium 路径。

QA 可自动取证：

```js
design_gate({
  action: 'qa',
  checks: [{ id: 'layout', status: 'pass' }],
  prototypeId: 'proto-...',
  revision: 2,
  width: 1440,
  height: 1000
})
```

未传 `evidence` 时，`design_gate qa` 会先截图，再把证据路径写入 gate。

### 设计流程闸门（Gate）

`design_gate` 把“三方向 / QA 不过不算完成”变成可执行记录：

```js
design_gate({ action: 'brief', goal, user, constraints, visualTarget })
design_gate({ action: 'directions', directions, selectedDirection })
design_gate({ action: 'select', index })
design_gate({ action: 'qa', checks, evidence, summary })
design_gate({ action: 'status' })
```

方向保存或切换选择时，会自动生成 **三方向图**：

```text
<workspace>/.design-hub/gate/directions.svg
```

`gate.directionsBoard` 记录路径与尺寸；`directions` 支持可选的 `palette`（最多 5 个 `#RRGGBB`），不传时使用方向内置的中性色板。

状态：

```json
{
  "ready": false,
  "blockers": ["需要恰好 3 个方向，当前 0", "QA 尚未通过"]
}
```

规则：

- 没有视觉目标（`visualTarget:false`）时必须先给 3 个方向；
- QA 必须所有 checks 为 `pass`，且 evidence 至少有一项是存在的文件或 `http(s)` 链接，才返回 `ready:true`；
- `visualTarget:true` 时跳过“恰好 3 个方向”的要求，但仍必须有 QA 证据；
- 有 blocker 时不得把 Artifact 标为 `approved`，也不得回复“完成”。

存储：

```text
<workspace>/.design-hub/gate.json
```

### 方案画布

「工作台」顶部可在「画廊 / 画布」间切换：

- Artifact 作为节点，节点只保存 `artifactId` 与坐标，不复制文件；
- 平移、缩放、拖拽、Fit、自动布局；
- 自动布局按 Artifact 时间排序，4 列网格；可按 Run / 标签 / 类型生成分组 Frame；
- 图示布局：网格 / 分组 / 架构图（分层 DAG）/ 力导向图 / 树图；
- 领域节点：Artifact / system / engine / run / token / component / note；可用「系统图谱」一键生成设计系统 → 引擎关系图；
- 节点 Inspector：编辑节点类型、名称、refId；点击边可编辑语义类型与标签；
- 语义边：manual / lineage / depends-on / contains / derived-from / validates / uses，带不同线型与颜色；
- Frame 可手动新建、拖拽、缩放到合适区域，双击标题重命名；
- 支持多选与框选、Shift 点选、批量删除、全选；
- 左键拖空白框选，空格/中键拖平移，Delete 删除选中；
- 导出 PNG（Canvas 合成）或独立 HTML（图片内嵌 data URL）；
- lineage（`parentId`）自动连边，也可显式 `connect`；
- 节点可预览（官方右侧栏）或打开批注弹窗；
- 画布存 `.design-hub/workbench/canvases/<boardId>.json`，工具为 `design_board`。

画布是**空间视图**，不是 Figma/Miro 替代品；多用户协作、自由手绘、组件/Frame 不在 P0。

图示术语：这类“节点 + 连线”的图统称 **图可视化（Graph Visualization）** / **节点-链接图（Node-Link Diagram）** / **关系图或网络图**。本插件提供：

- **架构图（Architecture Diagram）**：按连线/层级排布，适合系统→引擎→交付物；
- **力导向图（Force-Directed Graph）**：节点互斥、连线吸引，适合观察聚类与关系；
- **树图（Tree）**：按 `parentId`/连线层级排布；
- **分组 Frame**：按 Run / 标签 / 类型做视觉分区。

### 领域节点与系统图谱

画布节点不只有 Artifact，现在支持：

```text
artifact | system | engine | run | token | component | note
```

节点可以引用 `artifactId` 或 `refId`（catalog 的 system/engine id、run id 等），因此可以画：

- 设计系统 → 引擎的兼容关系
- Run → 输出 Artifact
- 令牌 / 组件 / 页面之间的依赖
- 手工备注节点

「系统图谱」按钮会用当前 catalog 生成 22 个 system + 23 个 engine 节点，并按架构图布局连出兼容边。Agent 可用：

```js
design_board({ action: 'buildCatalog' })
design_board({ action: 'addDomainNodes', id, nodes, edges })
```

### Inspector 与语义边

- 单选节点 → 右侧 Inspector：类型、名称、refId、节点 id；Artifact 节点显示文稿标题/状态；
- 点击连线 → 选中边，Inspector 显示起点/终点；
- 边类型可改为：
  - `manual`
  - `lineage`
  - `depends-on`
  - `contains`
  - `derived-from`
  - `validates`
  - `uses`
- 边支持自定义 label，画布上用颜色/虚实线区分；
- Delete 或 Inspector 按钮可删除选中节点/边。

Agent 工具：

```js
design_board({ action: 'connect', id, from, to, kind: 'depends-on' })
design_board({ action: 'updateEdge', id, edgeId, kind: 'validates', label: 'review gate' })
design_board({ action: 'removeEdge', id, edgeId })
```

### 平面 / 印前

`design-graphic` 技能 + `design_graphic` 工具：

```js
design_graphic({ action: 'formats' })
design_graphic({ action: 'plan', formatId: 'a2-poster', pages: 1 })
design_graphic({ action: 'preflight', artifactId: 'art-...' })
```

支持格式：

- A2 / A3 海报
- A4 传单
- 名片 85×54
- 社媒方图 / 竖版
- A4 画册内页
- 包装自定义

印前元数据写入 Artifact：

```js
design_artifact({
  action: 'add',
  paths: ['poster.png'],
  print: { formatId: 'a2-poster', widthMm: 420, heightMm: 594, bleedMm: 3, dpi: 300, colorSpace: 'cmyk', pages: 1 }
})
```

预检覆盖：DPI、出血、安全区、CMYK/RGB、字体嵌入、PDF/X、图片有效 DPI、页数。  
不做 PDF 渲染、ICC 转换、拼版/陷印/专色分色；这些交给印厂或专业工具。

### 3D 资产审阅

`design-3d` 技能 + `design_3d` 工具：

```js
design_3d({ action: 'inspect', path: 'hero.glb' })
design_3d({ action: 'preflight', artifactId: 'art-...' })
design_3d({ action: 'snapshot', artifactId: 'art-...' })
design_3d({ action: 'blender' })
design_3d({ action: 'render', artifactId: 'art-...', engine: 'cycles', samples: 32 })
```

- 解析 GLB / GLTF / OBJ / STL；
- 统计 mesh / node / 顶点 / 三角面 / 材质 / 贴图 / 动画 / 骨骼 / LOD / 单位 / 轴向 / 包围盒；
- 贴图检查：尺寸、MIME、sRGB/linear 角色、外部/内嵌图片可读性；
- 材质通道：normal 贴图是否带 TANGENT、alphaMode BLEND 提示；
- 动画检查：片段名、通道数、时长；
- 预检面数预算（2M warning / 5M error）、材质/贴图数量、单位缺失、LOD 缺失；
- 四角度 SVG 转台快照（0/90/180/270°），只投影几何，不是 PBR 渲染；
- 工作台「3D 查看」：Canvas 几何查看器，可拖拽旋转、滚轮缩放、自动旋转；
- 可选 Blender PBR：`design_3d({ action: 'blender' })` 检查环境，`design_3d({ action: 'render', artifactId })` 输出多角度 PNG 并自动登记 Run/Artifact；
- Blender 默认 Cycles，也可选 Eevee；输出 `.design-hub/workbench/renders/<name>-pbr/`；
- Blender 自动探测 `BLENDER_PATH`、系统安装目录与项目 `tools/blender-*/…/blender.exe`；
- FBX/USDZ/BLEND 仅登记元数据，不解析网格；
- 不做建模、PBR 渲染、减面、UV、烘焙；查看器不显示贴图/灯光。

Artifact 使用 `kind: 'model'` + `model3d` 元数据；工作台卡片显示 `3d` 标记。

### 视频 / 动效

`design-video` 技能 + `design_video` 工具：

```js
design_video({ action: 'formats' })
design_video({ action: 'plan', formatId: 'vertical-1080x1920' })
design_video({ action: 'inspect', path: 'promo.mp4' })
design_video({ action: 'preflight', artifactId: 'art-...', formatId: 'vertical-1080x1920' })
```

- MP4/MOV 直接解析 ISO BMFF：分辨率、时长、帧率、编码、音轨、码率；
- 预设：横版 1080p/4K、竖版 1080×1920、方图 1080、竖版 4:5、电影 4K；
- 预检：分辨率、帧率、时长、画幅、音轨、字幕、码率；
- Artifact 使用 `kind: 'video'` + `video` 元数据；详情弹窗使用 `<video controls>`；
- 不做转码、剪辑、烧字幕、混音；WebM/AV1 只登记文件信息。

### designHub service

Host 现在对外提供 `designHub` service，领域包无需复制内部模块：

```js
const hub = ctx.get('designHub')
hub.artifacts.add(input, projectPath)
hub.artifacts.list(filter, projectPath)
hub.runs.create(input, projectPath)
hub.context.append(entry, projectPath)
hub.boards.create({ artifactIds }, projectPath)
```

返回值与内部 workbench 一致，项目目录在调用时解析。

## 面板

面板按「工具」而非「落地页」组织：紧凑页头 + 一行统计、吸顶 tab、内容区独立滚动。

- **设计系统**：搜索 + 框架/许可筛选（有筛选时出现「清空筛选」）；卡片展示许可、框架、组件规模、前端契合度与映射置信度。
  选中的卡片有明确描边，tab 栏实时出现「已选 2/3 · 查看对比」入口；详情页给出令牌模型、令牌层级、
  12 个槽位映射表（未映射槽位高亮）、可衔接引擎、优势与注意事项。
- **设计引擎**：按角色（设计工具 / 令牌管线 / 代码生成 / 文档协作 / 测试）与许可筛选，展示输入 → 输出。
- **桥接工作台**：左侧「桥接设置」、右侧「生成结果」；输出形态、变量前缀、命名风格与暗色覆盖自动生成，
  复制 / 下载固定在结果区右上，复制成功后按钮变为「已复制」；下方是槽位映射表与交接步骤。
- **工作台**：Artifact 缩略图墙、kind/status 筛选、2–4 图并排对比、批准/拒绝、Run 记录表、项目路径切换；画廊/画布切换，画布支持平移缩放、拖拽、Frame 编辑、多选/框选与导出。
- **对比**：最多 3 个系统横向对照，支持逐列移除、清空与跳回挑选；表格可横向滚动。
- **键盘与焦点**：tab 支持左右方向键 / Home / End，所有按钮与输入保持可见焦点环；Escape 关闭详情。

内容宽度上限 960px，随可用宽度自适应；窄窗口优先保证筛选、刷新与操作按钮不被裁切。

## Agent 工具

Host 注册 **24 个工具**，覆盖“入口发现 → 记忆 → 计划 → 选型 → 配方 → 令牌 → 导出 → 移动规范/模板/部件库 → AI-native 接口设计与访问调度 → DSH 插件设计引擎/令牌 → 原型/证据 → 验收闸门 → 文稿/运行 → 画布 → 平面/印前 → 3D 审阅 → 视频交付”；外加 13 个全局技能。

### `design_entry`（AI 入口 · v2.36 新增）

```json
{ "goal": "移动端拖拽排序组件" }
```

第一次进入设计中心、不知道用哪个 `design_*` 工具、或想快速知道「有什么能力 / 有哪些模块可用」时先调用。不传参数返回总览：24 个工具、14 个技能、8 个移动模板、8 个流程样板、25 个部件/手势模块（5 类）、8 个页面配方、22 个设计系统 / 23 个设计引擎（含 DSH 插件设计引擎）、AI-native 接口设计与访问调度（11 原则 / 8 界面模式 / 16 原创原型 / 10 调度模式 / 上游快照）、场景路由、高频工作流、护栏与下钻调用。传 `goal` 按目标返回最多 3 条路线与相关工具/模块；`section` 可选 `overview` / `tools` / `modules` / `routes` / `workflows` / `commands` / `guardrails` / `all`。模块清单从 `lib/mobile-kit.js` 等实时目录汇总，不会与生成器漂移。CLI：`design-hub entry [目标] [--json]`。

### `design_artifact`

```json
{ "action": "add", "title": "Hero A", "paths": ["shots/hero.png"], "runId": "run-abc123", "tags": ["hero"], "lineage": { "prompt": "cafe poster", "seed": 42 } }
```

`action` 取 `add` / `list` / `get` / `update` / `archive` / `annotate` / `removeAnnotation`；文件只登记路径，不复制、不渲染。

### `design_run`

```json
{ "action": "create", "engine": "comfyui", "label": "Hero variants", "input": { "workflow": "cafe-v1" } }
```

`action` 取 `create` / `submit` / `status` / `collect` / `cancel` / `list` / `get` / `update` / `attach`。
`submit/status/collect/cancel` 用于 ComfyUI；其他引擎用 `create/update` 记录。

### `design_context`

```json
{ "action": "append", "entry": { "kind": "review", "score": 92, "verdict": "warn", "summary": "2 accepted warnings" } }
```

`action` 取 `get` / `set` / `append` / `reset`；`patch` 写系统/品牌/令牌；`entry.kind` 取 `decision` / `exception` / `review`。

### `design_export`

```json
{ "tokens": { "color.bg": "#ffffff" }, "prefix": "acme", "format": "auto", "targets": ["css", "scss", "js", "json", "swift", "android"] }
```

接受 DTCG、扁平、Tokens Studio、Figma Variables JSON；返回多端文件，未覆盖的槽位列在 `missing`。

### `design_plan`

```json
{ "brief": "Vue 3 中后台的账号设置表单，含头像、密码、通知" }
```

返回 `decision`（system/why/rejected/tokens/risks）与 `pageSpec`（sections/components/layout/a11y/responsive）。
可传 `platform` / `framework` / `systemId` / `recipe` / `brand` / `density` / `darkMode` / `prefix`。

### `design_recipe`

```json
{ "id": "dashboard" }
```

不传 id 时列出 8 个配方；传 id 返回分区、组件、状态、令牌、a11y、响应式与验收。

### `design_tokens`

```json
{ "systemId": "antd", "tokens": { "color.bg": "#ffffff", "color.fg": "#16181d" }, "format": "auto" }
```

接受 DTCG、扁平、Tokens Studio（`global`/`dark` sets、`{alias}`）、Figma Variables（`valuesByMode`、RGBA、Light/Dark modes）。
返回槽位覆盖、暗色缺口、非语义令牌、源令牌映射与 `design_validate` 摘要。

### `design_catalog`

```json
{ "query": "vue", "kind": "system", "license": "open", "limit": 10 }
```

默认 `view: "compact"`，返回 id/名称/许可/框架/契合度/令牌格式/角色，适合先选型。
需要细节时：

```json
{ "id": "antd", "view": "detail" }
```

返回完整记录（令牌模型、层级、组件规模、映射、优势/注意、仓库）。`facets: false` 可省略分面。

### `design_bridge`

```json
{ "systemId": "element-plus", "format": "css", "prefix": "el", "naming": "kebab", "dark": true }
```

返回代码文件、槽位映射、交接步骤与警告。`format` 取 `dtcg` / `css` / `tailwind` /
`style-dictionary` / `ts`。结果里 `warnings` 会提示「部分映射」与未映射槽位。
只要映射表时传 `includeFiles: false`；只要文件时传 `includeMapping: false`。

### `design_validate`

```json
{
  "tokens": { "color.bg": "#ffffff", "color.fg": "#16181d", "color.brand": "#2450d8" },
  "css": ".btn { color: var(--ds-color-fg); } .btn:focus-visible { outline: 2px solid currentColor; }",
  "markup": "<button>保存</button>"
}
```

返回 `verdict`（pass/warn/fail）、`score`、`findings`（`ruleId`、`severity`、`where`、`expected`、
`actual`、`fix`）与 `manual` 清单。`listRules: true` 可只列规则。

## 设计标准（可执行）

`lib/standards.js` 是唯一事实源，`design_validate` 按它执行。当前 v0.1 覆盖：

- 对比度（正文 4.5:1、UI 3:1）
- 模板品牌色未替换、缺少语义槽位、暗色槽位不完整
- 字号过小、间距脱离 4px 网格
- 硬编码颜色、CSS 中仍是基线值
- 缺少 `:focus-visible`、缺少 `prefers-reduced-motion`
- 图片缺 alt、按钮缺可访问名称、div/span 绑定点击

另有 6 项人工检查（触控 44px、不只靠颜色、状态齐全、320/768/1280、文案、许可）。
规则 id 稳定，findings 可直接写进 `ReviewReport`。

## HTTP 接口

面板通过同源路由取数；只有工作台状态与批注更新会写 manifest：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/design-hub/catalog` | 目录、统计、分面、12 个槽位、标签与格式表 |
| POST | `/design-hub/bridge` | 生成一次契约；要求 `content-type: application/json`，同源校验，body ≤ 16 KiB |
| GET | `/design-hub/workbench?project=...` | Artifact/Run 列表；project 省略时用默认工作区 |
| GET | `/design-hub/workbench/file?id=...&index=...` | 只服务 manifest 登记的文件，不暴露绝对路径 |
| GET | `/design-hub/workbench/thumb?id=...&index=...` | 缩略图缓存；失败回退原图 |
| POST | `/design-hub/workbench/annotation` | 新增/删除批注；同源 JSON，写 manifest |
| POST | `/design-hub/workbench/artifact` | 更新 Artifact 状态；同源 JSON，写 manifest |
| GET | `/design-hub/canvas?project=...` | 最近画布 + 画布列表 |
| POST | `/design-hub/canvas` | create / save / autoLayout；同源 JSON，写 canvases/ |

## 数据模型

### 语义槽位

桥接只围绕 12 个语义槽位，避免把原始色阶直接铺进业务代码：

`color.bg` · `color.surface` · `color.fg` · `color.fg.muted` · `color.border` · `color.brand` ·
`radius.md` · `space.md` · `font.sans` · `text.md` · `shadow.overlay` · `motion.fast`

基线值取中性明/暗两套；实际品牌值需要团队替换（生成文件里有明确提示）。

### 映射置信度

- `high`：令牌名直接来自该系统的公开文档，跨版本相对稳定。
- `partial`：部分槽位按规范近似，或该系统以 JS 对象 / SCSS 变量消费，需要按版本核对。

所有系统记录都带 `mappingNote`，面板与工具输出会原样展示。

## 目录内容

设计系统：Ant Design、shadcn/ui、MUI、Material Design 3、IBM Carbon、Chakra UI、Radix UI / Themes、
Fluent UI、Adobe Spectrum、Arco Design、Semi Design、Element Plus、Naive UI、Vant、Tailwind CSS、
daisyUI、Mantine、GitHub Primer、Open Props。

设计引擎：Figma、Penpot、Framer、Style Dictionary、Tokens Studio、Supernova、v0、Onlook、Anima、
Locofy、Storybook、Chromatic、Zeroheight。

## 文件结构

```
design-hub/
├─ package.json          # bundle 清单 + dsh.client
├─ cordis.patch.yml      # 插入 design-hub 行
├─ index.js              # Host 工具 + 全局 skill + Web 路由
├─ lib/catalog.js        # 目录数据、分面、检索
├─ lib/bridge.js         # 5 种格式的契约生成器
├─ lib/recipes.js        # 8 个页面/组件配方
├─ lib/plan.js           # design_plan 决策与 PageSpec
├─ lib/tokens.js         # 令牌导入/覆盖/迁移
├─ lib/adapters.js       # DTCG / Tokens Studio / Figma Variables 归一化
├─ lib/export.js         # 多端令牌编译（CSS/SCSS/JS/JSON/Swift/Android）
├─ lib/context.js        # 项目设计记忆（.design-hub/context.json）
├─ lib/graphic.js        # 平面格式、印前计划与预检
├─ lib/model3d.js        # GLB/GLTF/OBJ/STL 统计与 3D 预检
├─ lib/model-preview.js  # 几何投影与四角度 SVG 转台
├─ lib/blender.js        # Blender 检测与 PBR 多角度渲染桥
├─ lib/video.js          # MP4/MOV 元数据、视频交付预设与预检
├─ lib/service.js        # 对领域包公开的 designHub service
├─ lib/workbench.js      # Artifact/Run 索引（.design-hub/workbench/manifest.json）
├─ lib/thumbs.js         # Windows System.Drawing 缩略图缓存
├─ lib/canvas.js         # 画布节点/边/自动布局（workbench/canvases/）
├─ lib/engines/comfyui.js # ComfyUI submit/status/collect/cancel
├─ lib/evals.js          # 6 个基准 brief + 100 分 rubric
├─ lib/standards.js      # 可执行规则 + manual 清单
├─ lib/validate.js       # 确定性验收器（对比度/尺度/焦点/无障碍）
├─ lib/entry.js          # AI-native 入口：能力地图、工具索引、模块清单与目标路由
├─ lib/dsh-design.js     # DSH 插件设计引擎：--dsw-* 令牌、交互规则、模式、审计与导出
├─ lib/mobile-auth.js    # 登录交互原型生成器 + 跨 App 授权逻辑模型/渲染器
├─ lib/mobile-auth-data.js # 7 登录原型 + 5 授权逻辑模板（企业微信/微信/抖音/支付宝）+ 29 官方来源
├─ lib/skill.js          # 11 个全局技能与设计提示
├─ client.js             # Web 面板（5 个工作区，含画布模式）
├─ locale/{zh,en}.json   # 插件管理页显示元数据
├─ icon.svg              # 原始图标
├─ tests/smoke.mjs       # 1739 项目录/桥接/工具检查
├─ tests/validator.test.mjs # 29 项标准验收检查
├─ tests/plan.test.mjs   # 92 项计划/配方检查
├─ tests/tokens.test.mjs # 18 项令牌导入检查
├─ tests/adapters.test.mjs # 25 项格式适配检查
├─ tests/export.test.mjs # 15 项多端导出检查
├─ tests/context.test.mjs # 18 项项目记忆检查
├─ tests/workbench.test.mjs # 41 项 Artifact/Run/批注/印前元数据检查
├─ tests/comfyui.test.mjs # 24 项 ComfyUI 适配/回收检查
├─ tests/graphic.test.mjs # 23 项平面/印前检查
├─ tests/model3d.test.mjs # 31 项 3D 资产审阅/贴图/材质/转台检查
├─ tests/blender.test.mjs # 10 项 Blender 检测/脚本/状态检查
├─ tests/video.test.mjs  # 12 项视频解析/预设/预检检查
├─ tests/service.test.mjs # 13 项 designHub service 检查
├─ tests/canvas.test.mjs # 36 项画布/布局/分组/图示/领域节点/语义边检查
├─ tests/client.test.mjs # 45 项工作台/画布/3D 查看器/视频装配检查
├─ tests/skills.test.mjs # 54 项全局技能/提示检查
├─ tests/mobile.test.mjs # 147 项移动令牌/模板/导出/数据校验
├─ tests/evals.test.mjs  # 21 项基准评分检查
├─ tests/routes.mjs      # 41 项 HTTP 路由与同源检查
├─ scripts/verify.mjs    # 一键核验版本/目录/数据/确定性测试
├─ scripts/release.mjs   # 版本准备、双远端推送与本地升级日志
└─ README.md
```

## 测试

```powershell
node scripts/verify.mjs
# 或运行单个文件，例如：
node tests/mobile.test.mjs
node tests/smoke.mjs
node tests/validator.test.mjs
node tests/plan.test.mjs
node tests/tokens.test.mjs
node tests/adapters.test.mjs
node tests/export.test.mjs
node tests/context.test.mjs
node tests/workbench.test.mjs
node tests/graphic.test.mjs
node tests/model3d.test.mjs
node tests/blender.test.mjs
node tests/video.test.mjs
node tests/service.test.mjs
node tests/comfyui.test.mjs
node tests/canvas.test.mjs
node tests/client.test.mjs
node tests/skills.test.mjs
node tests/mobile.test.mjs
node tests/evals.test.mjs
node tests/routes.mjs
```

覆盖：AI 入口能力地图/目标路由/模块清单、登录交互原型（7×3=21 个 HTML 生成/脚本编译/自包含）与 5 个跨 App 授权登录逻辑模板（企业微信/微信/抖音/支付宝身份链、状态机、安全规则、官方来源）、DSH 插件设计引擎令牌/规则/模式/审计/导出、目录/桥接/24 个工具、紧凑/详情与裁剪、对比度数学、全部规则、seeded 违规、
6 个 brief 的计划与 100 分评分、令牌导入/缺口/暗色/非语义、Tokens Studio/Figma 适配、
多端导出、项目记忆读写/reset、Artifact/Run 索引、批注、缩略图、平面/印前预检、3D 资产审阅/贴图/材质/转台、视频解析/预检、designHub service、画布/布局/分组/图示/领域节点/语义边/Inspector/Frame 编辑/PNG/HTML 导出、ComfyUI submit/status/collect、Blender 检测/脚本/状态、工作台前端装配/3D 查看器/视频播放、移动三端规范/令牌/模板/导出、全局技能注册/路由/提示、路由与同源检查。

## 说明

- 目录是**设计系统选型与令牌交接**入口；插件同时提供全局能力层、项目记忆、文稿/运行索引、批注与验收，不替代 Figma、ComfyUI 或各系统官方文档。
- 映射表刻意保留「建议」属性：生成结果是带来源注释的基线，不是品牌最终值。
- 验收器是确定性的：同一输入同一结果；它不能替代人眼对“美”的判断，但能守住可执行的底线。
- `design-master` 等十一个技能是全局 runtime skill；插件卸载或禁用时随之移除。
- HTTP 接口默认只读；`design_context` 写 `.design-hub/context.json`，`design_artifact`/`design_run`、批注与工作台状态接口写 `.design-hub/workbench/manifest.json`（0600，普通 JSON，可审阅）；`design_board`/画布接口写 `.design-hub/workbench/canvases/*.json`。
- 官方右侧栏预览只在文件位于当前 Session 工作区且 `sidebarRight` 可用时启用；否则回退新标签。
- 缩略图缓存依赖 Windows PowerShell + System.Drawing；非 Windows 或生成失败时回退原图。

## 下一步

- 全局能力层已落地：14 个技能 + 全局提示 + 24 个工具（`design_entry` 提供 AI native 能力地图与目标路由；`design_ai_native` 提供 AI-native 接口设计与 AI 访问调度；`design_user_feedback` 提供用户反馈与闭环设计规范/契约/原创原型/审计）；移动规范模块与 **DSH 插件设计引擎**（`design_dsh`，116 个 --dsw-* 令牌 / 27 条交互规则 / 7 个插件 UI 模式 / 启发式审计 / CSS·JSON·DTCG 导出）已接入设计目录、计划、令牌、规则、原型与发布维护脚本；
- Artifact/Run 索引、ComfyUI adapter、Client Gallery、批注、缩略图缓存、方案画布、官方右侧栏预览已落地；
- 画布 P0/P1 已做 Artifact 节点、平移缩放、拖拽、自动布局、分组 Frame、Frame 手动编辑、多选/框选、PNG/HTML 导出；多用户协作、自由手绘、组件/Frame 编辑未做；
- ComfyUI 的真实 workflow 节点校验、队列取消语义仍需在真实实例上验收；
- 可选：设计模式预设（把 `design-master` + 工具 + 风格技能组合成一个会话模式），不阻塞全局复用；
- 可选接入真实 Style Dictionary 构建管线（当前 `design_mobile` 为零依赖内置导出）；Figma REST 拉取（当前支持导出 JSON 导入）；
- 视觉回归与截图评审；更多行业配方与基准 brief。

## CLI 与技能包

- `bin/design-hub.mjs`：24 个工具的本地 CLI，命令与 Agent 工具共用实现；`design-hub entry [目标] [--json]` 调用同一份 `design_entry` 能力地图；`design-hub dsh action=tokens` 可直接取 DSH 令牌；
- `bin/design-hub-mcp.mjs`：零依赖 stdio MCP 适配器（`design-hub-mcp` / `design-hub mcp`）；`lib/mcp-tool-manifest.json` 为与真实 Host 工具定义同步的静态描述清单，`node scripts/build-mcp-manifest.mjs` 重新生成，`tests/mcp.test.mjs` 强制同步；
- `skills/*.md`：14 个技能的便携副本，含 `design-hub-cli`、`design-mobile`、`design-ai-native` 与 `design-dsh-plugin`；
- Host 注册路由时写入 `~/.dsh/design-hub/cli-endpoint.json`，CLI 自动发现地址；
- 详细用法见 `skills/design-hub-cli.md` 与 `ENTRY.md`。

```bash
design-hub tools
design-hub asset action=stats
design-hub skill show design-hub-cli
design-hub mcp --print-config --tools core
```

## 统一入口

任何会话先调用 **`design_entry({})`**（或 `design_entry({ goal })`）；终端则运行 `design-hub entry [目标]` 或 `design-hub entry --json`。它们返回同一份 AI 能力地图：24 个工具、14 个技能、25 个部件/手势模块、8 个模板与流程样板、8 个页面配方、22 个设计系统 / 23 个引擎、AI-native 接口设计与访问调度（11 原则 / 8 界面模式 / 16 原创原型 / 10 调度模式 / 上游快照）、DSH 插件设计引擎、场景路由、护栏与下钻调用；`ENTRY.md` 是同一入口的说明页。

## ComfyUI 运行治理

- `design_run preflight`：节点/模型/必填输入预检；
- `queue / history / cancel / retry`：运行队列与历史；
- `lock`：每次 submit 生成 workflow/model/environment 锁文件；
- `snapshot / restore`：只快照 `.design-hub` 元数据；
- `kill-switch / risk / policy`：本地/远程/高风险动作闸门；
- `workflow-save/get/restore` 与 `template`：命名 workflow 修订与变量实例化。

资产侧新增 `provenance / compare / favorite / cover / gallery` 与模型库 `model-register / model-list / model-scan`。
