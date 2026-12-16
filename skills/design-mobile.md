# Design Mobile

移动端设计规范与令牌模块：把 iOS（Apple HIG）、Android（Material 3 / Jetpack Compose）、HarmonyOS（ArkUI / HarmonyOS Design）的交互规则、设计引擎与分层令牌接入 Design Hub 的同一套工作流；另含 **7 个登录交互原型模板**、**跨 App 授权登录逻辑模板**（统一身份链 + 企业微信 / 微信 / 抖音 / 支付宝）、**8 个 P0 授权标准部件**与 **AuthErrorTaxonomy / AuthProviderAdapter 契约**。

> AI 入口：进入设计中心可先 `design_entry({ goal: '移动端 …' })` 一次看到移动模板、流程样板、25 个部件/手势模块与路由；也可直接 `design_mobile({ action: 'list' })`，它会返回三端规范、8 个模板、8 个流程样板与 25 个部件/手势模块（5 类）的清单。

## 何时使用

- 要做 iOS、Android、HarmonyOS 原生或跨端移动界面，需要平台手势、触控区、导航、权限、字体与无障碍规则；
- 需要三端令牌、平台差异对比，或希望把移动令牌包导出为 Swift / Android XML / ArkTS / CSS / DTCG；
- 需要从原创移动模板（引导、登录、首页导航、列表详情、设置、底部弹层、结算、反馈态）开始写 PageSpec；
- 需要设计登录页、第三方授权入口、授权同意与数据范围、扫码登录状态、App 拉起/返回结果态、首次授权后绑定手机号、账号中心身份链或身份冲突/合并确认；
- 需要评估企业微信、微信、抖音、支付宝的跨 App 授权登录逻辑（入口参数、SDK/二维码/网页流程、服务端换取、openid/open_id/unionid/userid 作用域、状态机、安全规则与常见错误）。
- 需要把授权界面拆成可复用标准件（Provider 入口矩阵、授权同意卡、交易状态面板、扫码面板、错误恢复面板、手机号/邮箱绑定表单、账号冲突决策器、已绑定登录方式列表），或落地统一错误分类/Provider Adapter 契约时。

## 流程

1. 先 `design_context({ action: 'get' })` 继承项目品牌、系统与例外。
2. 发现能力：`design_mobile({ action: 'list' })`；读取平台规范：`design_mobile({ action: 'profile', platformId: 'ios' | 'android' | 'harmonyos' })`。
3. 令牌：
   - 需要完整平台包：`design_mobile({ action: 'tokens', platformId, brand? })`。返回 `tokens` / `dark`（12 语义槽，可直接交给 `design_export`）以及 `mobileTokens`（完整 DTCG 分层令牌包）与 `flat`。品牌色只覆盖浅色 `color.brand`，暗色保留平台基线并需复核对比度。
   - 只要 12 语义槽的现有导出：把返回的 `{ ...tokens, dark }` 交给 `design_export({ tokens, prefix, targets: ['css','json','swift','android'] })`。
   - 需要可落地文件：`design_mobile({ action: 'export', platformId, targets: ['json','css','swift','android','harmony'], prefix })`。
4. 模板：`design_mobile({ action: 'templates' })` 看目录；`design_mobile({ action: 'template', platformId, templateId })` 获取页面、区块、组件、状态、令牌解析与平台适配说明。模板是原创流程规格，不包含专有截图、图标或字体文件。
   需要可运行起点时，用 `design_mobile({ action: 'scaffold', platformId, templateId, brand? })` 生成自包含可交互 HTML 样板，**全部 8 个模板**都可生成（iOS / Android / HarmonyOS 各一份）：`onboarding`（三步引导、跳过、权限准备与完成态）、`sign-in`（密码/验证码、校验、显隐、加载与成功）、`home-tabs`（四 Tab 底栏、会员权益、分类筛选、购物袋角标、再来一单）、`list-detail`（搜索/筛选/空态/收藏联动、详情与返回保留筛选和焦点）、`settings`（深色与通知开关、主题同步、恢复默认）、`bottom-sheet`（规格单选、实时价格、焦点陷阱、Esc/遮罩/取消关闭并回焦、inert 背景）、`checkout`（配送/自提、地址、数量、时段、支付、金额联动、成功与离线重试）、`feedback-states`（加载/空/出错/成功/离线五态、重试恢复、`aria-busy`）。返回 `html` 可直接交给 `design_prototype({ action: 'apply', title, html, projectPath? })`；生成物使用当前平台令牌包，支持深浅色、reduced-motion、44/48px 触控目标与 320px 宽度。`templates/mobile/<templateId>-<platformId>.html` 是 24 个同步检入的默认品牌版本，可用 `node scripts/build-mobile-templates.mjs` 重新生成；全部样板的交互清单、截图与边界见 `docs/mobile-scaffolds.md`。
   需要**零部件与不同交互方式**时，用 `design_mobile({ action: 'components', category?, query? })` 查询 **25 个模块**目录（分类：`input` 输入与操作 / `selection` 选择控件 / `feedback` 反馈与浮层 / `structure` 结构与手势 / `gesture` 手势动作）；`design_mobile({ action: 'component', componentId, platformId })` 获取模块的交互与无障碍说明，并在 `demo.html` 返回该平台独立演示页面；`design_mobile({ action: 'kit', platformId, brand? })` 返回整合全部 25 个模块、可分类筛选的交互部件库 `html`。模块包括 buttons、text-field、search-field、otp-input、slider、segmented-control、checkbox-radio、switch、stepper、rating、toast、alert-dialog、action-sheet、tooltip、progress、tabs、accordion、select-menu、removable-chips、swipe-actions，以及 v2.35 新增的**手势动作**：pull-refresh（真实下拉松手刷新）、drag-sort（握柄拖动或上移/下移按钮排序）、swipe-dismiss（左右滑走卡片或按钮关闭/恢复）、long-press-menu（按住约 650ms 打开原生菜单，更多操作按钮等价）、double-tap-zoom（双击定点放大到 1.8×，显式按钮等价）。全部手势以 Pointer Events 实现并提供不依赖手势的按钮/键盘入口。默认 3 个部件库同步检入为 `templates/mobile/component-kit-<platform>.html`，详见 `docs/mobile-kit.md`。
5. 对比：`design_mobile({ action: 'compare', platformIds: ['ios','android','harmonyos'] })` 用于发现平台差异，**不是**把同一套圆角、字号或触控尺寸硬套三端。
6. 把移动规范接入原有流程：`design_catalog` 中 `ios` / `material3` / `harmonyos` 系统记录可参与 `design_plan({ platformId, ... })` 选型；实现后用 `design_validate` 与 `design_gate` 验收并留存证据。

## 登录交互原型与跨 App 授权登录（v2.39 扩充）

不要让通用移动模板的 `sign-in`（手机号/验证码/密码基础登录）承担所有跨 App 授权场景；授权登录有独立的交互状态与安全边界：

1. `design_mobile({ action: 'login-templates' })` 列出 **7 个登录交互原型模板**（可用 `query` / `providerId` 过滤）：
   - `auth-entry` 登录方式矩阵与第三方授权入口（企业微信/微信/抖音/支付宝 + 手机号备用 + 协议勾选）
   - `auth-consent` 第三方授权同意与数据范围说明（基础身份必选、头像昵称可选不默认勾选、暂不授权）
   - `qr-login` 扫码登录状态机（等待扫码 / 已扫码待确认 / 成功 / 过期 / 取消 / 刷新作废旧交易）
   - `app-return-auth` App 拉起授权与返回结果态（允许/取消/拒绝/过期/未安装不可用/可重试失败/state 不匹配；不自动循环拉起）
   - `phone-bind` 首次授权后手机号绑定与已有账号识别（演示码 123456；已有账号提示“绑定并登录 / 登录已有账号 / 取消”，不自动合并）
   - `account-link` 账号中心身份链绑定/解绑（至少保留一种登录方式；解绑确认对话框、焦点陷阱、Esc 回焦）
   - `identity-conflict` 身份冲突/多账号合并确认（脱敏线索；二次验证后才可合并；默认不合并、取消保持原状）
2. `design_mobile({ action: 'login-template', templateId })` 查看阶段、交互、状态、无障碍、关联安全规则与原型特征；`design_mobile({ action: 'login-scaffold', templateId, platformId: 'ios'|'android'|'harmonyos', brand? })` 生成对应三端自包含可交互 HTML（`login-<templateId>-<platform>.html`），可交给 `design_prototype({ action: 'apply', title, html })`。**原型不连接真实 provider SDK、不生成可扫描二维码、不发送真实短信、不保存真实凭据**；二维码/验证码均为本地演示。
3. `design_mobile({ action: 'auth-flows' })` 列出 **5 个跨 App 授权登录逻辑模板**：`identity-chain`（统一身份链编排，orchestration）+ `wecom` / `wechat` / `douyin` / `alipay`（4 家 provider，11 个实现变体）；`design_mobile({ action: 'auth-flow', flowId: 'identity-chain' })` 或 `providerId: 'wecom'|'wechat'|'douyin'|'alipay'`（别名支持 weixin、企业微信、微信、抖音、支付宝等）并可带 `variantId` 聚焦入口。返回包含身份链/作用域、授权流程、入口参数、回调、服务端换取、状态机（19 状态）、16 条必须安全规则、官方来源与边界。
4. 核心安全结论（所有 provider 通用）：
   - 授权码/临时票据一次性、短时效，只能在服务端立即兑换；AppSecret/client_secret/corpsecret/应用私钥永不下发客户端、不进 URL/日志；
   - 每次登录随机 state/transaction，服务端绑定会话/设备、一次性消费并校验；redirect_uri/回调地址精确白名单；
   - 身份只信服务端换取结果；身份键包含 provider + 环境 + 应用/租户作用域 + subject 类型；禁止静默合并账号，已有账号需验证并让用户明确选择；
   - 签发自己的短时会话/可轮换刷新令牌，不把 provider access_token 当本地登录态；必须提供手机号等替代登录路径与取消/拒绝/过期恢复；
   - 日志/埋点不记录 code/state 明文/token/密钥/完整敏感资料；解绑/注销撤销关联会话并至少保留一种登录方式。
5. 四家关键差异：
   - **企业微信 `wecom`**：企业微信内 H5 OAuth2（`snsapi_base` 静默基础 / `snsapi_privateinfo` 手动敏感信息，**必须带 agentid**，否则按 `snsapi_base` 且不返回敏感信息；回调域名需与应用可信域名一致）与 Web 登录组件（`login_type` 为 `ServiceApp` 或 `CorpApp`，CorpApp 填 `agentid`）。服务端 `auth/getuserinfo` 用 code（一次性、5 分钟）换取：成员 `userid`（互联等场景可能 `CorpId/userid` 格式）、非成员 `openid`、可见且 privateinfo 时 `user_ticket`；敏感信息用 POST `auth/getuserdetail`（仅按需）。`external_userid` 是客户联系标识不是登录身份。身份键必须带 `corpId + agentId`，不同企业不合并。
   - **微信 `wechat`**：原生 App SDK `SendAuth` scope **只能 `snsapi_userinfo`**，需安装微信客户端（Android 建议总显示并引导安装；iOS 建议先 `isWXAppInstalled`，未安装隐藏并给其他方式）；回调 ErrCode 0 允许 / -4 拒绝 / -2 取消，code 仅成功时有效。网站应用扫码 `qrconnect` scope **只能 `snsapi_login`**，`redirect_uri?code&state`；用户禁止授权可能不重定向；官方支持桌面微信快速登录与 wxLogin.js 内嵌二维码。App 内扫码登录是独立 SDK（`IDiffDevOAuth` 等，服务端取/缓存 7200s `sdk_ticket` 并签名）。服务端 `sns/oauth2/access_token` 换 access_token（约 2h）、refresh_token（约 30 天）、openid、条件性 unionid；**code 10 分钟且一次兑换**。`openid` 是应用级（用户+AppID），`unionid` 是同一微信开放平台账号级（用户+开放平台账号，需绑定与官方返回条件）；未返回 unionid 不得猜测。
   - **抖音 `douyin`**：移动应用 OpenSDK 授权（scope `user_info`，返回 authCode）与网站应用授权（官方当前提供**扫码登录授权**；符合版本环境可用 JS Bridge 半屏 `call-user-permission-page`，否则回退 `/platform/oauth/connect/`）。服务端 `POST https://open.douyin.com/oauth/access_token/` 用 `client_key/client_secret/grant_type=authorization_code/code` 换取 access_token、open_id 等；`GET https://open.douyin.com/oauth/userinfo/` 按需取公开资料。`open_id` 是应用级；`union_id`/`unionid` 仅在官方开发者超管账号/同主体等条件内跨应用（不同文档字段命名有差异，且未绑定时可能缺失，以最新官方返回为准）。
   - **支付宝 `alipay`**：App 支付宝登录（OpenSDK auth_code）、PC/网页 `publicAppAuthorize.htm`（scope 仅 `auth_user` / `auth_base`；auth_base 基础/静默，auth_user 需用户主动同意）与小程序 `my.getAuthCode`。服务端 `alipay.system.oauth.token`（`grant_type=authorization_code`、`code`）换取 access_token 与用户标识；**auth_code 一次有效，官方动态有效期 3 分钟至 24 小时**（过期未用即失效）。`open_id` 是应用维度标识（同一用户不同应用 openid 不同）；`user_id` 是后续不再独立开放、被 open_id 替换的内部标识，仅兼容历史数据，不能当跨应用全局账号。网页/登录授权 `state` 不可预测并绑定会话（注意长度/字符限制）。
   - 详细字段、官方链接与边界见 `design_mobile({ action: 'auth-flow', ... })` 与 `docs/mobile-auth.md`；每家模板都列出未确认/易变项，接入前以对应官方最新文档与真实应用沙箱复核。

## 授权登录标准部件与契约（P0 扩充）

从整页原型进一步抽出 **16 个可组合标准部件**（单独 `auth-components` 货架，不改变既有 25 个通用部件计数）：**8 个 P0 授权基础件** + **8 个 P1 账号安全与恢复件**（7 类，支持 `phase: "P0" | "P1"` 过滤），并配套 **2 份逻辑契约**；另含 **4 家 P2 扩展 Provider 标准件**（passkey / apple / google / enterprise-sso，8 个实现变体）：

1. `design_mobile({ action: 'auth-components' })` 列出 16 个标准部件（P0 8 + P1 8；7 类：P0 `entry` / `authorize` / `binding` / `account`，P1 `recovery-security` / `sessions` / `privacy`；可按 `phase`、`category`、`query`、`providerId` 过滤）；`design_mobile({ action: 'auth-component', componentId })` 看完整契约（`props` / `events` / `stateModel` / `slots` / `composition` / `errorBindings` / `a11y` / `securityNotes` / 令牌）；带 `platformId: 'ios'|'android'|'harmonyos'` 时返回独立演示 `html`（`demo` 字段，文件 `auth-<name>-<platform>.html`），可直接 `design_prototype({ action: 'apply', title, html })`。`design_mobile({ action: 'auth-kit', platformId })` 生成全部 16 个标准部件的整合部件库（约 1.1MB，每个演示在独立 `srcdoc` 沙箱 iframe，文件 `auth-kit-<platform>.html`）。
   - `entry`：`auth-provider-list` 第三方登录入口矩阵（ready / loading / not-installed / disabled / fallback，事件 `select` / `consent-blocked` / `fallback-select`）
   - `authorize`：`auth-scope-consent` 授权范围同意卡（必需不可取消、可选默认未勾选、`consent-accepted` 带 `policyVersion`）；`auth-transaction-status` 授权交易状态面板（阶段/可中止/有限重试/终态收口）；`qr-login-panel` 扫码登录面板（waiting/scanned/confirming/success/expired/cancelled，generation/TTL，刷新作废旧码）；`auth-result-recovery` 授权结果与错误恢复面板（消费 AuthErrorTaxonomy）
   - `binding`：`phone-bind-form` 手机号/邮箱绑定表单（复用 `otp-input` 语义，发送节流、校验、已有账号 `bind-conflict` 事件，不自动合并）；`account-conflict-resolver` 账号冲突/多账号决策器（脱敏候选最多可见 2 个、默认不选择、验证后绑定/登录已有/切换/取消、合并前二次验证）
   - `account`：`linked-identity-list` 已绑定登录方式列表（bound/unbound 等状态、绑定、解绑确认对话框焦点陷阱/Esc 回焦、最后一种方式守卫）
   - **P1 `recovery-security`**：`account-recovery-panel` 账号恢复向导（脱敏线索→验证→重设凭据、限次锁定、不泄露账号是否存在、不自动登录）；`reauth-dialog` 敏感操作二次验证对话框（role=dialog/aria-modal、焦点陷阱、Esc/取消回焦、失败保持打开、成功签发限定 scope 短时 grant）；`risk-challenge-panel` 风控验证挑战（device-approval / otp / human-check，挑战 ID/过期/限次，取消与支持出口）
   - **P1 `sessions`**：`session-device-list` 登录设备与会话列表（本机/其他设备、风险标记、退出单个/其他所有设备确认对话框、当前会话结束提示）；`account-switcher` 多账号切换面板（唯一当前账号、未保存草稿确认、切换后上下文重置、添加账号走完整授权）；`guest-upgrade-sheet` 游客升级正式账号（保留/不迁移数据清单、手机号或第三方授权、已有账号冲突不自动合并、暂不升级不丢数据）
   - **P1 `privacy`**：`auth-notice-preferences` 登录安全通知偏好（强制安全通知不可关闭、可选提醒、渠道不可用原因、保存/失败重试/重置版本）；`third-party-sdk-notice` 第三方 SDK 与数据共享清单（配置驱动示例、运营方/数据类别/目的/必需或可选/隐私政策入口、版本记录、不打开外链）
2. `design_mobile({ action: 'auth-contracts' })`（可带 `providerId` / `flowId` 过滤）获取两份标准契约：
   - **AuthErrorTaxonomy**：17 个 `AUTH_*` 标准错误码（6 类：user / provider / security / network / account / system）。每个含 `severity / flowState / presentation / messageKey / defaultMessage / retryPolicy{mode,maxAttempts,requiresNewTransaction,requiresNewUserGesture,backoff} / actions / announce / telemetryEvent`。用户取消/拒绝为 info 且不自动重试；`AUTH_STATE_MISMATCH` / `AUTH_TRANSACTION_CONSUMED` 为 blocking、禁止自动重试；有限重试必须 `maxAttempts` 且新发起需新 transaction；`AUTH_IDENTITY_CONFLICT` 只提供验证绑定/登录已有/切换/取消，无自动合并动作。已核实 Provider 信号映射：微信 SDK `-2`→AUTH_CANCELLED、`-4`→AUTH_DENIED，微信 oauth `40029`→AUTH_CODE_EXCHANGE_FAILED、`45011`→AUTH_RATE_LIMITED；未映射信号落入 `AUTH_UPSTREAM_ERROR` 提示，要求 adapter 显式映射。
   - **AuthProviderAdapter v1.0.0**：必须属性 `provider / variant / contractVersion / capabilities / evidence`；方法 `buildAuthorizeRequest`、`exchangeCode`、`normalizeIdentity`、`mapError`（必须），可选 `fetchProfile`、`refreshToken`、`revokeToken`；能力字段 `entryType / scopes / codeTTL / supportsState / supportsRefresh / supportsRevoke / requiresInstalledApp / subjectTypes / unknowns`；16 条不变量沿用安全规则。4 家 Provider 能力声明覆盖 10 个实现变体（另有 identity-chain 的 `authorization-code` 编排变体，逻辑模板变体合计 11 个）：**明确写出 unknowns / to_verify**（例如微信 `app-scan-qr` 的 authCode TTL、抖音 WebBridge 参数/TTL、企业微信不同应用形态 token、支付宝 refresh/revoke 与 user_id→open_id 过渡），未在引用文档明确的 refresh/revoke 不假设为 true。另有 17 个一致性场景（allow-new、allow-existing、deny/cancel/expired、state-mismatch、transaction-consumed、provider-unavailable、network-retryable、rate-limited、identity-conflict、account-disabled、risk-challenge、session-issue-failed 等）。工具侧可用 `validateAuthProviderAdapter(adapter)`、`mapProviderSignal(provider, channel, rawSignal)` 辅助校验。
3. 实现提示：标准件只组合语义令牌与通用部件（`otp-input`、`alert-dialog`、`toast`、`progress` 等），不把 16 个标准件塞进通用部件库；事件通过 `events` 契约上抛，错误统一由 `auth-result-recovery` 消费 `AUTH_*` 呈现；不要在页面里复制 provider 原始错误码/文案。完整契约、错误码表与测试场景见 `design_mobile({ action: 'auth-contracts' })` 与 `docs/mobile-auth-components.md`。

## P2 扩展 Provider 标准件（auth-providers / auth-provider）

在核心 4 家 OAuth Provider 与 16 个标准部件之上，`design_mobile` 新增 **4 家 P2 扩展 Provider 标准件**（8 个实现变体），以官方公开标准/文档 + Design Hub adapter 定义，**复用既有 AuthProviderAdapter v1.0.0 契约、AuthErrorTaxonomy（17 错误码）与 16 个标准部件，不需要重写页面或状态机**：

- `design_mobile({ action: 'auth-providers' })` 列出 4 家 / 8 变体 / 22 官方来源 / 21 专项一致性场景；可加 `category: 'passwordless' | 'consumer-idp' | 'enterprise-sso'` 或 `query`。
- `design_mobile({ action: 'auth-provider', providerId, variantId? })` 获取单个 Provider/变体详情（`passkey` 的 platform-authenticator / cross-device-hybrid；`apple` 的 native-app-sdk / web-redirect；`google` 的 web-oidc / native-app-sdk；`enterprise-sso` 的 oidc-pkce / saml2-websso；支持别名 webauthn / 通行密钥 / siwa / 苹果登录 / google-oidc / 谷歌登录 / sso / saml / oidc 等）。
- 每个 Provider 详情含：身份链与作用域、官方入口/请求参数、服务端验证与存储、未知/待核对（unknown/to_verify）、授权步骤、安全护栏、Adapter 方法映射（buildAuthorizeRequest / exchangeCode / normalizeIdentity / mapError 的非 OAuth 语义）、能力声明、Adapter 归一化信号→AUTH_* 映射、专项一致性场景、官方来源（标题/URL/日期/机构）与 UI 复用建议（auth-provider-list.providers 传入即可）。
- 关键事实（截至 2026-12-16 取证）：**Passkey/WebAuthn**（W3C WebAuthn L3 为 2026-08-25 Recommendation）：服务端一次性随机 challenge、严格验证 clientDataJSON.type/challenge/origin、RP ID hash、UP/UV 策略与保存公钥签名；保存公钥/计数器/BE/BS；signCount 仅风险信号，同步 Passkey 可能为 0；绝不保存生物特征/私钥。**Apple**：authorization code 官方 REST 文档为单次使用、5 分钟有效；sub 在同一开发团队关联 App 间稳定；id_token 用 Apple 公钥验证签名/iss/aud/exp/nonce；client_secret 为 ES256 JWT（Team ID/Key ID/.p8，私钥仅服务端）；姓名/邮箱可能仅首次提供且邮箱可能为私密中继，不作主键；支持 POST /auth/revoke。**Google**：OIDC 授权码流程 + state/nonce（公共客户端 PKCE）；服务端用 Google 公钥/官方验证库校验 ID token 的签名、iss、aud、exp、nonce；以 sub 为主键、email 需 email_verified 且不自动合并；原生 Android 推荐 Credential Manager、iOS 用官方 SDK，后台用 ID token/serverAuthCode 验证/兑换；client_secret 仅服务端。**企业 SSO**：OIDC Authorization Code + PKCE + Discovery（state/nonce、按租户 issuer JWKS 验证 ID token）；SAML 2.0 SP-initiated Web Browser SSO（校验签名/证书/算法、Issuer/Audience/Destination/Recipient/InResponseTo/时间条件、防签名包装与断言重放）；身份键 OIDC=(iss,sub)、SAML=(IdP entityID, NameIDFormat, NameID)；邮箱/UPN 只是发现提示或已验证线索，禁止自动邮箱合并。
- **边界**：不是平台官方 SDK、RP/SP/IdP 或后端实现；所有 unknown/to_verify（WebAuthn/平台 API 版本、Passkey 同步与 hybrid 支持、Apple 原生 nonce/token 生命周期与 client_secret 轮换、Google SDK 类名/版本/aud 配置、企业 IdP 元数据/证书/NameID/属性/SLO 等）必须接入前按官方最新文档与真实环境复核；不构成认证/合规结论。

## 证据与边界

- 令牌的 `status` 区分 `official` / `official-source`（可追溯到官方来源）与 `adapter`（官方没有单一固定令牌时，Design Hub 为 12 语义槽互通提供的可替换基线）。**不要把 adapter 值称为平台强制规定。**
- 安全区、运行时边距等以平台 API 的运行时值为准；数据中的 `layout.*` 规则与未确认项（`unconfirmed`）不得写成固定设备常量。
- 官方文档与品牌资源受各自许可约束；本插件只整合可引用的事实、映射与原创模板，不再分发 Apple、Google、华为的专有字体、图标、截图或 UI Kit 文件。
- 颜色、字体、圆角等生成结果是基线，落地前需替换品牌值并用真实设备/模拟器检查深浅色、大字号、无障碍与平台版本。
- `scaffold` 是可交互 HTML 演示起点，不是生产认证、支付、通知或网络 SDK：账号、验证码、通知开关、订单号、金额与库存都是本地演示数据，引导不会请求真实系统权限；正式接入时必须替换为真实认证、幂等提交、支付与风控逻辑。24 个样板交互由真实浏览器脚本 `scripts/mobile-scaffold-acceptance.mjs` 回归（366 项），但仍需在目标平台 WebView/原生容器与读屏软件下复检。
- 组件与交互模块（`components` / `component` / `kit`）是可复用的语义 HTML/CSS/JS 模式演示，不是 npm 组件包或 React/Vue/ArkUI/Compose/SwiftUI 绑定；原生 `<dialog>` 的顶层模态依赖现代 WebView；指针拖动已在 headless Chromium 验证，但真机触屏、旧 WebView 与读屏软件仍需复检。详见 `docs/mobile-kit.md`。
- **登录/授权扩充边界**：7 个登录交互原型是本地自包含 HTML 交互模板（演示码 123456、示意二维码不可扫描、不发送真实短信、不连接真实第三方 SDK/网络），不保存真实账号或凭据；它们不是生产认证实现。5 个跨 App 授权逻辑模板（`identity-chain` + 四家 provider）基于 2026-12-16 检索的官方公开文档与 Design Hub adapter 编排（29 个官方来源、19 个状态、16 条安全规则），**不是可直接上线的 SDK 或后端**；API 版本、SDK 方法、scope、返回字段、资格条件（如 unionid 出现条件）、风控与合规要求以对应官方最新文档和实际沙箱为准。不得把模板中的端点/参数示例当作免验证的生产契约，也不得在模板基础上伪造官方授权页面。
- **标准件与契约边界**：16 个授权标准部件（P0 8 + P1 8）是本地 HTML/CSS/JS 演示 + props/events/stateModel 契约；P2 扩展 Provider 为官方公开标准/文档摘录 + Design Hub adapter 契约与能力声明（事件日志、演示码 123456、状态切换均为本地演示；P1 的设备、会话、账号、风控、SDK 清单均为合成演示数据，不连接真实身份/风控/会话/消息系统），不是生产组件包/SDK；`AuthErrorTaxonomy`、`AuthProviderAdapter` 与能力声明是 Design Hub 实现/验收契约，不是可直接运行的 SDK 或后端；能力声明中的 `unknown/to_verify`（以及 provider 的 refresh/revoke、SDK 版本/字段、资格条件）接入前必须按官方最新文档与真实沙箱核对；未在已核实信号映射表中的 Provider 原始错误由 adapter.mapError 映射，不得直接将原始错误/密钥/令牌展示给用户。

## 工具

- `design_mobile`：`list` / `profile` / `tokens` / `templates` / `template` / `compare` / `export` / `scaffold` / `components` / `component` / `kit` / `login-templates` / `login-template` / `login-scaffold` / `auth-flows` / `auth-flow` / `auth-components` / `auth-component` / `auth-kit` / `auth-contracts`。
- `design_export`：消费 `design_mobile` 返回的 12 语义槽令牌。
- `design_plan` / `design_catalog`：平台化选型与计划。
- `design_prototype` / `design_evidence` / `design_gate`：原型、证据与验收。
