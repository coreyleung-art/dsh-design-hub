# 登录交互原型模板与跨 App 授权登录逻辑模板（v2.39；标准部件见 v2.40）

设计中心移动模块新增授权登录扩充，补齐“登录页不只是手机号/验证码”的跨 App 授权场景：

- **7 个登录交互原型模板**：每个模板可生成 `ios / android / harmonyos` 三端自包含、可交互 HTML 原型（本地演示，不连接真实 provider）。
- **5 个跨 App 授权登录逻辑模板**：统一身份链编排 `identity-chain` + 四家 provider（`wecom` 企业微信、`wechat` 微信、`douyin` 抖音、`alipay` 支付宝），共 **11 个实现变体**、**19 个状态**、**16 条必须安全规则**、**29 个官方来源**。
- 令牌包仍是 `design_mobile` 原有平台令牌包；新增内容不改变 8 个移动模板、8 个流程样板、25 个部件/手势模块的既有计数，而是新增 `loginTemplates: 7`、`authFlows: 5`、`authProviders: 4`、`authVariants: 11` 计数。

> 证据捕获日期：**2026-12-16**（授权包 `2026.12.2`）。所有官方链接为公开文档；不同 provider 的文档更新节奏、SDK 版本与资格条件会变化，生产接入前必须按官方最新文档与真实应用沙箱复核。

## 1. 工具入口

```js
design_mobile({ action: 'login-templates' })                     // 7 个登录交互原型模板；可加 query / providerId 过滤
design_mobile({ action: 'login-template', templateId: 'phone-bind' })
design_mobile({ action: 'login-scaffold', templateId: 'auth-entry', platformId: 'ios' }) // ios/android/harmonyos，可加 brand
design_mobile({ action: 'auth-flows' })                           // 5 个逻辑模板（identity-chain + 4 家）
design_mobile({ action: 'auth-flow', flowId: 'identity-chain' })
design_mobile({ action: 'auth-flow', flowId: 'wechat', variantId: 'web-qr-login' })
design_mobile({ action: 'auth-flow', providerId: '企业微信' })     // 别名也可：wecom/qywx/wxwork/企微、weixin/微信、抖音/dy、支付宝/zfb
```

AI 入口也会命中新路线：

```js
design_entry({ goal: '设计一个企业微信授权登录的登录页，并说明微信/抖音/支付宝身份链' })
```

CLI：

```bash
design-hub mobile action=login-templates
design-hub mobile action=login-template templateId=auth-entry
design-hub mobile action=login-scaffold templateId=auth-entry platformId=ios
design-hub mobile action=auth-flows
design-hub mobile action=auth-flow flowId=identity-chain
design-hub mobile action=auth-flow flowId=wechat variantId=web-qr-login
```

MCP（`design-hub-mcp`）自动获得同一 `design_mobile` 工具与新 schema（本版本仍为 22 个工具 / 11 个技能）。技能 `design-mobile` 的说明与便携副本已同步更新。

## 2. 登录交互原型模板（7 个）

| id | 名称 | 核心交互与状态 | 原型文件 |
| --- | --- | --- | --- |
| `auth-entry` | 登录方式矩阵与第三方授权入口 | 企业微信/微信/抖音/支付宝四个入口 + 手机号验证码备用路径；协议默认未勾选、错误聚焦；模拟取消/失败/微信未安装；防重复点击 | `login-auth-entry-<platform>.html` |
| `auth-consent` | 第三方授权同意与数据范围说明 | 切换服务联动数据范围；基础身份必需、头像昵称可选默认不勾选；同意并继续 / 暂不授权 / 返回；Provider 备注 | `login-auth-consent-<platform>.html` |
| `qr-login` | 扫码登录状态机 | 四服务切换；等待扫码 → 已扫码待确认 → 成功；模拟过期、取消、刷新（旧二维码/旧 transaction 作废）；手机号备用面板；示意二维码不可扫描 | `login-qr-login-<platform>.html` |
| `app-return-auth` | App 拉起授权与返回结果态 | 模拟允许/取消/拒绝/过期/未安装不可用/可重试失败/state 不匹配；离开→等待→返回→校验→结果；取消中性说明、不自动循环拉起、有限重试 | `login-app-return-auth-<platform>.html` |
| `phone-bind` | 首次授权后手机号绑定 / 已有账号识别 | 手机号与验证码校验（演示码 123456）、获取倒计时；模拟已有账号分支：绑定并登录已有账号 / 登录已有账号 / 取消；禁止自动合并 | `login-phone-bind-<platform>.html` |
| `account-link` | 账号中心 · 登录方式与身份链绑定 | 手机号 + 四家第三方绑定状态；绑定模拟授权；解绑确认对话框（role=dialog、aria-modal、Tab 陷阱、Esc/取消回焦）；仅剩一种方式时禁止解绑 | `login-account-link-<platform>.html` |
| `identity-conflict` | 身份冲突 / 多账号合并确认 | 脱敏候选账号；验证后合并 / 登录已有账号 / 切换其他账号 / 取消；合并前二次验证（演示码 123456）、不可逆影响说明；取消保持原状 | `login-identity-conflict-<platform>.html` |

每个原型返回：

- `kind: "login-prototype"`、`templateId`、`platformId`、`platformLabel`、`title`、`filename`、`packVersion`、`bytes`；
- `features / states / providerIds / html / demoNotice / next`；
- `html` 是完整自包含 HTML（平台令牌驱动的深浅色、内联 CSS/JS、原创示意 SVG，无外部网络请求），可交给 `design_prototype({ action: 'apply', title, html })` 保存、预览，再用 `design_validate` 做通用验收。
- **演示边界**：不使用真实 provider SDK、不生成可扫描二维码、不发送真实短信、不保存真实凭据；手机号/验证码/绑定/合并/解绑均为本地演示，不产生真实账号变更。各原型有 10s 发送倒计时等演示节奏，不应当作生产交互时长。

## 3. 统一身份链编排（`identity-chain`）

`design_mobile({ action: 'auth-flow', flowId: 'identity-chain' })` 返回与 provider 无关的 10 步逻辑模板与决策表：

1. 用户主动选择登录方式并同意说明；记录 intent / scope / 白名单内的相对 returnTo。
2. 服务端创建一次性 transaction：随机 state/nonce（足够熵）、provider/variant、设备/会话绑定、TTL；服务端只存哈希，日志不落明文。
3. 客户端用官方 SDK/官方授权页/二维码拉起 provider；携带 appId/client_key/corpId+agentId、registered redirect_uri、scope、state 等官方参数；客户端不含 secret。
4. 用户在 provider 侧允许/拒绝/取消后返回授权码与 state（或 SDK 回调）；拒绝/取消是正常终态。
5. 服务端校验 transaction：state 匹配、一次性消费、TTL、回调地址/设备绑定、错误码；不匹配即终止并审计，禁止继续换 code。
6. 服务端用 code 向 provider 换令牌/身份；client_secret/corpsecret/私钥只在服务端；code 单次短时效立即兑换。
7. 解析并规范化身份：provider + 环境 + 应用/租户作用域 + subject 类型/值；可选资料仅按 scope 按需取。
8. 用 `auth_identities` 唯一键查本地账号；不信任客户端上报的 openid/open_id/unionid/userid；不自动合并。
9. 根据决策表：签发会话，或进入绑定手机号/邮箱、身份冲突、二次验证；已有账号必须验证所有权并明确选择绑定/登录已有/切换/取消。
10. 本地签发短时访问会话/令牌 + 可轮换刷新令牌（安全 Cookie 或系统安全存储），绑定设备与撤销版本；**不把 provider access_token 当本地会话**，不把 provider token 返回给客户端。

建议的数据边界：

- `Account(id, status, ...)`：本地用户与资料、权限、订单等只挂本地 `account_id`。
- `AuthIdentity(id, account_id, issuer, env, app_scope, tenant_id?, subject_type, subject_value, union_scope?, verified_at, status)`，唯一约束 `(issuer, env, app_scope, tenant_id, subject_type, subject_value)`。
- `AuthTransaction(id, provider, variant, state_hash, pkce_verifier_hash?, device_binding, return_to, expires_at, status)`。
- `AuthEvent(id, account_id?, txn_id, provider, stage, result, risk_flags, created_at)`：不存 code/token/secret/完整敏感资料。

### 账号解析决策表（摘要）

- subject 唯一命中 active 账号 → 通过风控后签发本地会话；账号禁用/冻结 → 状态说明/客服，不自动新建规避。
- subject 未命中 → 新建或按产品策略先要求已验证手机号/邮箱绑定；企业 SSO 预配也需校验租户/应用范围。
- subject 命中 A、当前意图是 B / 已验证手机号命中另一账号 → 进入 `identity_conflict`，脱敏线索 + 验证所有权 + 明确选择；**禁止静默合并**；合并需双端/二次强认证并审计。
- 同一 subject 命中多个本地账号（数据异常）→ 阻断自动登录，走冲突/人工支持。
- 只返回 openid 或无跨应用标识 → 按应用作用域作为独立身份；仍可与同一本地账号已验证的其他身份绑定；不猜 unionid。
- 用户取消/拒绝 → 返回登录方式，保留其他登录；不产生账号或会话；只有用户主动再次点击才重新发起。
- state 不匹配/transaction 已消费/TTL 过期 → 拒绝并废弃 transaction，记录安全事件。
- provider 可重试网络错误 → 有限次数退避重试；重试新发起必须新 transaction/state/code，不重放旧 code。
- 切换账号 → 以当前有效身份查找；不把旧账号资料复制给新账号。

### 状态机（19 个）

`idle` → `consent_required` → `provider_launching` → `provider_authorizing` → `callback_received` → `exchanging_code` → `resolving_identity` → 可能进入 `binding_required` / `identity_conflict` / `risk_challenge` → `session_issuing` → `authenticated`；另含终态/恢复态：`cancelled`、`denied`、`expired`、`provider_unavailable`、`state_mismatch`、`exchange_failed`、`retryable_error`。每个状态含 `phase / userFacing / recovery`，见 `auth-flow` 输出的 `flow.states`。

### 16 条必须安全规则

`auth.secret.server-only`、`auth.code.single-use`、`auth.state.bound`、`auth.redirect.exact`、`auth.identity.server-resolved`、`auth.scope-key`、`auth.union.scope`、`auth.no-auto-merge`、`auth.session.own`、`auth.scope.minimal`、`auth.consent.explicit`、`auth.fallback.always`、`auth.risk.controls`、`auth.logout.unbind`、`auth.logs.no-secrets`、`auth.env.isolation`。

（`identity-chain` 适用 15 条通用规则，`auth.union.scope` 专门面向四家 provider；四家 provider 均适用全部 16 条。）

## 4. 四家 Provider 逻辑模板对照

| Provider | 官方入口/变体 | 关键入口与 scope | 服务端换取 | 身份键与跨应用边界 |
| --- | --- | --- | --- | --- |
| **企业微信 `wecom`** | `in-app-oauth`（企业微信内 H5 OAuth2）；`web-login`（Web 登录组件：`ServiceApp` / `CorpApp`） | H5：`open.weixin.qq.com/connect/oauth2/authorize?...&scope=snsapi_base|snsapi_privateinfo&agentid=...`；`snsapi_privateinfo` **必须 agentid**（否则按 base、不返回敏感信息）；可信域名；Web：`login.work.weixin.qq.com/wwlogin/sso/login?login_type=...&agentid=...`（CorpApp 填 agentid） | 服务端按应用类型取 access_token（自建应用 `gettoken`）→ `GET qyapi.weixin.qq.com/cgi-bin/auth/getuserinfo?access_token=&code=`（code 一次 5 分钟）；privateinfo 且可见时返回 `user_ticket` → 可选 POST `auth/getuserdetail` | 成员 `userid`（互联/上下游等可能 `CorpId/userid` 格式）；非成员 `openid`；`external_userid` 是客户联系标识不是登录身份。键含 `corpId + agentId`，**企业租户级**，不同企业不合并；跨租户统一需本地账号绑定 |
| **微信 `wechat`** | `native-app-sdk`（原生 App SDK 登录）；`web-qr-login`（PC/网站扫码与快速登录）；`app-scan-qr`（移动 App 内扫码登录，多设备/硬件） | App：`SendAuth.Req`，scope **只能 `snsapi_userinfo`**，需安装微信；返回 0 允许 / -4 拒绝 / -2 取消；iOS 建议 `isWXAppInstalled`（未安装隐藏），Android 建议显示并引导安装。网站：`open.weixin.qq.com/connect/qrconnect?...scope=snsapi_login&state=...`；用户禁止授权可能不重定向。扫码 SDK：`IDiffDevOAuth` 等，服务端缓存 7200s `sdk_ticket` 并签名 | 服务端 `GET api.weixin.qq.com/sns/oauth2/access_token?...&code=&grant_type=authorization_code`（code 10 分钟、一次成功兑换；access_token 约 2h；refresh_token 约 30 天、可 refresh；可选 `/sns/userinfo`、`/sns/auth`；扫码 SDK 先 `cgi-bin/ticket/getticket?type=2`） | `openid` = 用户 + AppID（**应用级**）；`unionid` = 用户 + 同一微信开放平台账号（移动应用/网站应用/小程序/公众号等绑定同一开放平台时，满足官方返回条件）；未返回 unionid 不猜测；跨开放平台/跨 provider 需本地绑定 |
| **抖音 `douyin`** | `native-app-sdk`（移动应用 OpenSDK）；`web-scan-login`（网站应用目前提供**扫码登录授权**；支持环境可用 JS Bridge `call-user-permission-page` 半屏原生授权，回退 `open.douyin.com/platform/oauth/connect/`） | OpenSDK scope `user_info`，返回 authCode；网站应用配置 `redirect_uri`/`client_key`/`scope`/`state` 后重定向携带临时 code；参数以官方 OAuth2.0 文档为准 | 服务端 `POST open.douyin.com/oauth/access_token/`：`client_key、client_secret、grant_type=authorization_code、code`（以官方字段为准）；可选 `GET open.douyin.com/oauth/userinfo/`（access_token） | `open_id` = 用户 + 当前应用 client_key（**应用级**）；`union_id`/`unionid` 在官方开发者超管账号/同主体等条件内跨应用，未绑定开发者账号可能无该字段；不同文档字段名有差异，以实际官方响应/最新版为准；不同开发者/主体不合并 |
| **支付宝 `alipay`** | `native-app-sdk`（App 支付宝登录 OpenSDK）；`web-redirect`（PC/网页 `publicAppAuthorize.htm`）；`mini-program-authcode`（支付宝小程序 `my.getAuthCode`） | 网页：`openauth.alipay.com/oauth2/publicAppAuthorize.htm?app_id=&scope=auth_user|auth_base&redirect_uri=&state=`；scope 仅 `auth_user`（主动同意）/`auth_base`（基础静默）；state 防 CSRF、与会话绑定、注意长度/字符限制；App SDK 与服务端签名请求按官方 SDK 文档；小程序 `my.getAuthCode({scopes,...})` | 服务端 `alipay.system.oauth.token`：`grant_type=authorization_code、code=auth_code`（签名由服务端完成）→ access_token/refresh_token 等 + `open_id`/兼容 `user_id`；可选 `auth_user` 时 `alipay.user.info.share` | `open_id` = 用户 + 应用（**应用维度**，同一用户不同应用 openid 不同）；`user_id` 为后续不再独立开放、由 open_id 替换的内部标识，仅兼容历史数据，不能当跨应用全局 ID；跨应用/跨 provider 必须本地账号显式绑定 |

### 各 provider 关键时效/错误与易错点

- **企业微信**：`code` 最大 512 字节、一次使用、5 分钟未用过期（`auth/getuserinfo` 文档）；`snsapi_privateinfo` 忘传 `agentid` 会被当 `snsapi_base`、无 `user_ticket`；非成员 `openid` 与成员 `userid` 不互认；`getuserdetail` 使用 POST（官方社区指出）；ServiceApp 与 CorpApp token/登录类型不可混用；企业应用需配置可信域名。
- **微信**：App 登录 scope 填 `snsapi_base` 是错的（只能 `snsapi_userinfo`）；网站应用 `snsapi_login`、`redirect_uri` 域名须审核一致；用户拒绝授权可能不重定向（PC 扫码页面需超时/取消/刷新）；App 取消(-2)/拒绝(-4) 不是系统错误；`openid` 不跨 AppID 相等；`unionid` 条件性返回；AppSecret/refresh_token 不存客户端；官方提示同一 openid 调授权接口有频率限制（超限错误 45011）。
- **抖音**：`authCode` 是临时票据不是身份/会话；`open_id` 不跨应用；`union_id`/`unionid` 需要官方开发者超管账号/同主体等条件且可能缺失，字段名在不同官方文档有差异；网站应用官方当前为扫码登录授权，不要把自建账号密码表单伪装成抖音登录；JS Bridge 半屏需要版本支持，不支持时回退官方授权页；`client_secret` 只在服务端。
- **支付宝**：`auth_code` 一次有效、有效期在 **3 分钟至 24 小时**之间按官方规则动态调整，过期未使用即失效；`auth_base` 是基础/静默、`auth_user` 需主动同意（拒绝要容错，不捆绑资料授权）；`open_id` 应用维度，`user_id` 退役中，不能跨应用识别；PC 网页授权回调地址需在开发者中心配置；state 应不可预测且与登录会话绑定（登录授权接口文档建议不超过 100 字符、不含中文）；应用私钥/签名只在服务端。

## 5. 证据与来源（29 个官方来源）

- 来源 URL、标题、适用场景与更新日期保存在 `lib/mobile-auth-data.js` 的 `MOBILE_AUTH_SOURCES`；`auth-flow` 输出会把每个模板实际引用的来源解析为 `flow.sources`（含 `title/url/updated/usedFor`）。
- 官方文档多为动态站点；检索时能直接读取到正文的条目（如微信移动应用授权登录、网站应用授权登录、移动应用扫码登录、开放平台 UnionID 机制介绍）已按正文核对；其余来自官方页面的搜索摘要/入口并在来源中标注“以官方页面为准”（更新日期未知或字段可能变化的部分）。**不要把这部分当作可免复核的最终契约。**
- 所有来源均为 `https://` 官方域名：`developer.work.weixin.qq.com`（企业微信）、`developers.weixin.qq.com`（微信开放平台）、`developer.open-douyin.com`（抖音开放平台）、`opendocs.alipay.com` / `opendoc.alipay.com`（支付宝开放平台）。
- 安全编排、账号解析决策、状态机、16 条安全规则为 Design Hub adapter（通用 OAuth/OIDC 安全实践与产品交互规范），不是任一 provider 的官方 SDK 文档原文；provider 特有的 scope、字段、时限、接口均标注来源与边界。

## 6. 验收与边界

- 新增 `tests/mobile-auth.test.mjs`：**170 项检查通过**，覆盖数据完整性、7×3=21 个原型的生成/自包含/脚本编译/标记、7 模板与 5 逻辑模板/别名/筛选/变体、四家关键事实（端点/scope/身份作用域/时效/边界）、19 状态/16 安全规则、渲染器、`design_mobile` 动作接线、schema 与 `__internals.renderMobileResult`。
- 全仓回归（v2.41 更新）：`tests/mobile-auth.test.mjs` 170 项、`tests/mobile-auth-components.test.mjs` 319 项、`tests/entry.test.mjs` 86 项、`tests/mcp.test.mjs` 96 项、`tests/mobile-auth-p2.test.mjs` 70 项、`tests/dsh-design.test.mjs` 82 项、`tests/skills.test.mjs` 74 项等；`node scripts/verify.mjs` 为 **38 passed, 2 skipped, 0 failed**（跳过项为既有浏览器取证与视频帧环境条件）。
- 标准部件与契约（v2.40 扩充）：基于本页 7 个交互原型与 5 个逻辑模板，新增 **8 个 P0 授权标准部件**（`auth-components` / `auth-component` / `auth-kit`）和 **AuthErrorTaxonomy（17 个错误码）+ AuthProviderAdapter v1.0.0 契约**（`auth-contracts`）；v2.41 进一步追加 **8 个 P1 账号安全与恢复标准部件**（账号恢复、二次验证对话框、风控挑战、设备会话、多账号切换、游客升级、通知偏好、第三方 SDK 清单），标准部件货架合计 **16 个 / 7 类**（P0 8 + P1 8，支持 phase 过滤）。完整说明见 [授权登录标准部件与契约](mobile-auth-components.md)；v2.42 新增 4 家 P2 扩展 Provider（passkey/apple/google/enterprise-sso，8 变体），见 [P2 扩展 Provider 标准件](mobile-auth-providers.md)。
- 设计验证：`design_validate` 可用于原型 HTML 的通用对比度/焦点/按钮名称/alt 检查；但 `login-prototype` 是演示原型，不替代真实授权回归、真实 OAuth 沙箱、实际 SDK 回调、风控与合规审查。
- 生产实现建议：先按 `auth-flow` 选择 provider + variant，再对照官方最新文档确认端点/字段/scope/资格；后端实现 transaction、state 校验、服务端换码、身份链唯一约束与审计；最后用真实沙箱账号覆盖允许/拒绝/取消/过期/未安装/可重试失败/state 不匹配、绑定手机号/已有账号/身份冲突合并/解绑最后方式等回归。
