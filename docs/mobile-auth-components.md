# 授权登录标准部件与契约（v2.40 · P0）

在 v2.39 的 7 个登录交互原型 + 5 个跨 App 授权逻辑模板之上，v2.40 把**可复用授权界面**拆成 **8 个 P0 授权标准部件**，并补齐两份逻辑契约：**AuthErrorTaxonomy**（17 个 `AUTH_*` 错误码）与 **AuthProviderAdapter v1.0.0**（方法/能力/不变量/一致性场景 + 4 家 Provider、10 个实现变体的能力声明；另有 identity-chain 的 authorization-code 编排变体，5 个逻辑模板共 11 个变体）。

> 全部属于 Design Hub **设计与实现契约 + 本地可交互演示**，不是可直接上线的组件包/SDK/后端；Provider 能力中的 `unknown` / `to_verify` 项接入前必须按官方最新文档与真实沙箱核对。演示不含真实 Provider SDK、真实二维码、短信/邮件或真实凭据。

## 1. 工具入口与生成物

```js
design_mobile({ action: 'auth-components' })                         // 8 个标准部件（4 类）；可加 category / query / providerId
design_mobile({ action: 'auth-component', componentId: 'auth-result-recovery' }) // 查看完整契约
design_mobile({ action: 'auth-component', componentId: 'auth-result-recovery', platformId: 'ios' }) // 附带独立演示 html
design_mobile({ action: 'auth-kit', platformId: 'ios' })             // 8 部件整合库（srcdoc 沙箱 iframe）
design_mobile({ action: 'auth-contracts' })                          // 错误分类 + Adapter 契约 + 能力声明 + 一致性场景
design_mobile({ action: 'auth-contracts', providerId: 'wechat' })    // 过滤单个 Provider（支持别名/flowId）
```

- CLI：`design-hub mobile action=auth-components`、`design-hub mobile action=auth-component componentId=auth-result-recovery platformId=ios`、`design-hub mobile action=auth-kit platformId=ios`、`design-hub mobile action=auth-contracts`。
- `auth-component` 不带 `platformId` 时 `demo` 为 `null`，仅返回契约元数据（`demoSpec` 描述预期演示）；带 `platformId` 时 `demo` 返回 `{ filename, platformId, bytes, html, features, ... }`。`filename` 规则来自各部件 `demoSpec.filenamePattern`（如 `auth-result-recovery-ios.html`、`auth-qr-login-panel-android.html`）。
- `auth-kit` 生成 `auth-kit-ios.html` / `auth-kit-android.html` / `auth-kit-harmonyos.html`：每个部件在独立 `iframe`（`sandbox="allow-scripts"`、`srcdoc` 注入本地 HTML）中运行，避免多组件 ID/脚本冲突；有 4 类筛选与数量播报（`role=status`）；三个平台各一份。原型中嵌入的 HTML 经 `\u003c` 转义，避免 `</script>` 注入。kit 生成物约 0.5 MB（含 8 个完整演示），属正常体积。
- 8 个标准件**不并入**既有 25 个通用部件/5 类计数；现有 `components/component/kit` 仍为 25 个通用部件。新增单独 `auth-components` 货架 + 4 类：`entry(1)` / `authorize(4)` / `binding(2)` / `account(1)`。
- 所有演示均使用 design_mobile 平台令牌与语义变量，支持浅/深色、reduced-motion；本地事件日志仅演示事件契约，不包含真实凭据或账号数据。

## 2. 8 个 P0 标准部件

| id | 分类 | 名称 | 从哪些模板抽取 | 核心契约 / 错误绑定 |
| --- | --- | --- | --- | --- |
| `auth-provider-list` | `entry` | 第三方登录入口矩阵 | `auth-entry`、`app-return-auth`、`qr-login` | props：`providers`（availability：ready / loading / not-installed / disabled）、`selected`、`disabled`、`requireConsent`、`showFallback`；events：`select`、`consent-blocked`、`fallback-select`；错误绑定：CANCELLED / DENIED / PROVIDER_UNAVAILABLE；`auth.consent.explicit`、`auth.fallback.always` |
| `auth-scope-consent` | `authorize` | 授权范围同意卡 | `auth-consent`、`auth-entry` | props：`provider`、`scopes[]`（required/optional/defaultGranted:false/purpose/source）、`policyVersion`、`serviceName`；events：`consent-change`、`consent-accepted`（含 policyVersion）、`consent-declined`；错误绑定：DENIED / CANCELLED / CONFIG_INVALID；`auth.scope.minimal`、`auth.consent.explicit` |
| `auth-transaction-status` | `authorize` | 授权交易状态面板 | `auth-entry`、`app-return-auth`、`qr-login` | props：`providerName`、`phase`（launching / authorizing / callback_received / exchanging_code / resolving_identity / terminal）、`canAbort`、`retry {attempts,maxAttempts}`、`error`；events：`abort`、`limited-retry {attempt,newTransactionRequired:true}`、`alternative-login`、`resolved`；错误绑定：CANCELLED / EXPIRED / NETWORK_RETRYABLE / RATE_LIMITED / UPSTREAM_ERROR / PROVIDER_UNAVAILABLE / STATE_MISMATCH |
| `qr-login-panel` | `authorize` | 扫码登录面板 | `qr-login` | props：`provider`、`qrContent`（由 adapter/官方组件提供）、`state`（waiting / scanned / confirming / success / expired / cancelled）、`generation`、`expiresAt`、`fallbackMethods`；events：`qr-refresh`、`qr-scanned`、`qr-confirmed`、`qr-cancel`、`fallback-select`；错误绑定：EXPIRED / CANCELLED / STATE_MISMATCH / PROVIDER_UNAVAILABLE；刷新递增 generation 并作废旧码 |
| `auth-result-recovery` | `authorize` | 授权结果与错误恢复面板 | `app-return-auth`、`phone-bind`、`identity-conflict`、`auth-entry`、`qr-login` | props：`errorCode`（`AUTH_* | null`）、`context`、`onAction`；events：`recovery-action`、`alternative-login`、`retry-request`、`support-contact`；消费全部 17 个标准错误码，按 taxonomy 渲染严重级别、重试策略、恢复动作；不接收原始 Provider 错误 |
| `phone-bind-form` | `binding` | 手机号 / 邮箱绑定表单 | `phone-bind` | props：`contactType`（phone/email）、`providerName`、`existingAccountPolicy`（conflict/create）、`code {length,resendSeconds,ttlSeconds}`；events：`code-send`、`code-sent`、`bind-submit`、`bind-conflict`、`bind-verified`、`cancel`；组合已有 `otp-input` 语义；已存在账号发出 `bind-conflict`，不自动合并 |
| `account-conflict-resolver` | `binding` | 账号冲突 / 多账号决策器 | `identity-conflict` | props：`providerName`、`candidates[]`（脱敏线索）、`maxVisibleCandidates:2`、`mergeImpact {summary,irreversible,dataScopes}`、`verification {codeLength}`；events：`decision {choice: verify_and_bind|login_existing|switch_account|cancel}`、`step-up-submit`、`merge-confirmed`、`merge-cancelled`；默认不选择、合并前二次验证、`auth.no-auto-merge` |
| `linked-identity-list` | `account` | 已绑定登录方式列表 | `account-link` | props：`identities[]`（id/providerId/label/maskedAccount/status: bound|unbound|reauth-required|expiring/isPrimary/lastUsedAt/canUnbind）、`minBound:1`、`requireReauthForUnbind:true`；events：`bind-request`、`unbind-request`、`unbind-confirm`、`unbind-cancel`、`guard-blocked`；解绑确认对话框（role=dialog、aria-modal、Tab 焦点陷阱、Esc/遮罩取消回焦）+ 最后一种方式守卫 |

每个部件元数据均包含：`summary / intent / mapsToTemplates / mapsToStates / errorBindings / securityNotes / tokens / a11y / contract{props,events,slots,stateModel,composition} / demoSpec{filenamePattern,features}`；`auth-component` 渲染会输出完整契约及（带 platformId 时的）已生成演示信息。

## 3. AuthErrorTaxonomy（17 个标准错误码）

`design_mobile({ action: 'auth-contracts' })` 返回。`category` 6 类：`user`（用户选择/取消）、`provider`（第三方/上游）、`security`、`network`、`account`、`system`。每条错误含：`category`、`severity`（info/warning/error）、`flowState`（映射到 19 个 AUTH_STATES 之一）、`presentation`（notice/inline/blocking）、`messageKey`、`defaultMessage`、`retryPolicy {mode: none|user_action|limited, maxAttempts, requiresNewTransaction, requiresNewUserGesture, backoff}`、`actions[]`、`announce`（polite/assertive）、`telemetryEvent`、`securityEvent`。`listAuthErrorTaxonomy({category,query})` / `findAuthError(code)` 可查询。

| code | category / severity | flowState | 重试策略 | 恢复动作要点 |
| --- | --- | --- | --- | --- |
| `AUTH_CANCELLED` | user / info | cancelled | user_action，0 次；需新 transaction + 用户手势 | 重新授权 / 替代登录；不显示系统错误、不自动重试 |
| `AUTH_DENIED` | user / info | denied | user_action，0 次；需新 transaction + 用户手势 | 重新授权 / 替代登录 |
| `AUTH_EXPIRED` | provider / warning | expired | user_action，0 次；需新 transaction | 刷新二维码 / 重新授权 / 替代登录 |
| `AUTH_STATE_MISMATCH` | security / error | state_mismatch | none；需新 transaction；blocking | 重新登录 / 替代登录；记录脱敏安全事件，不换码 |
| `AUTH_TRANSACTION_CONSUMED` | security / error | state_mismatch | none；需新 transaction；blocking | 重新登录 |
| `AUTH_PROVIDER_UNAVAILABLE` | provider / warning | provider_unavailable | user_action，0 次；需新 transaction | 安装/更新后重试 / 替代登录；不循环拉起 |
| `AUTH_RATE_LIMITED` | provider / warning | retryable_error | limited，3 次，指数退避；需新 transaction | 稍后重试 / 替代登录 |
| `AUTH_NETWORK_RETRYABLE` | network / warning | retryable_error | limited，3 次，指数退避；需新 transaction | 重试 / 替代登录；禁止重放旧 code |
| `AUTH_UPSTREAM_ERROR` | provider / error | retryable_error | limited，2 次，指数退避；需新 transaction | 重试 / 替代登录 |
| `AUTH_CODE_EXCHANGE_FAILED` | provider / error | exchange_failed | none；需新 transaction；blocking | 重新授权 / 替代登录 |
| `AUTH_IDENTITY_INCOMPLETE` | provider / error | exchange_failed | none；需新 transaction | 替代登录 / 联系帮助；不得编造 subject 或自动建号 |
| `AUTH_CONFIG_INVALID` | system / error | exchange_failed | none；需新 transaction；blocking | 替代登录 / 联系客服；内部配置不下发客户端 |
| `AUTH_BINDING_REQUIRED` | account / info | binding_required | user_action，0 次；无需新 transaction | 绑定手机号/邮箱 / 替代登录 |
| `AUTH_IDENTITY_CONFLICT` | account / warning | identity_conflict | user_action，0 次；blocking | 验证并绑定到当前账号 / 登录已有账号 / 切换其他账号 / 取消；无自动合并动作 |
| `AUTH_ACCOUNT_DISABLED` | account / error | exchange_failed | none；blocking | 联系客服 / 使用其他账号；不自动新建绕过 |
| `AUTH_RISK_CHALLENGE_REQUIRED` | security / warning | risk_challenge | user_action，0 次 | 去验证 / 替代登录 |
| `AUTH_SESSION_ISSUE_FAILED` | system / error | retryable_error | limited，2 次，指数退避；无需新 Provider transaction | 重试（幂等，不重放 Provider code）/ 替代登录；不留半登录态 |

### 已核实的 Provider 信号映射（`AUTH_PROVIDER_SIGNAL_MAP`）

- 微信 SDK：`-2` → `AUTH_CANCELLED`；`-4` → `AUTH_DENIED`（官方移动应用微信登录开发指南）。
- 微信 OAuth：`40029` → `AUTH_CODE_EXCHANGE_FAILED`；`45011` → `AUTH_RATE_LIMITED`（官方文档错误样例 / 开发指南频率限制说明）。
- **未列入映射表的原始错误**：`mapProviderSignal(provider, channel, rawSignal)` 返回 `ok:false, mapped:false, error:'AUTH_UPSTREAM_ERROR'` 并提示 adapter 必须显式映射；不得直接展示原始 Provider 错误码/响应/密钥/令牌。Adapter 的 `mapError` 必须返回标准 `AUTH_*` 码。

## 4. AuthProviderAdapter v1.0.0 契约

`auth-contracts` 返回 `adapterContract`（`AUTH_PROVIDER_ADAPTER_CONTRACT`）与 `providerAdapters`（4 家能力声明）：

- **必须属性**：`provider`、`variant`、`contractVersion`（必须 `1.0.0`）、`capabilities`、`evidence`（至少一个官方来源）。
- **方法契约**：
  - `buildAuthorizeRequest({transactionId,state,redirectUri,variant,scopes?,extra?})` → `{kind: redirect|sdk|qr|mini-program-api, url?, sdk?, qrTicket?, expiresAt?}`；不得包含任何 secret；state 来自服务端 transaction；redirect 白名单；不自动跳转、不伪造官方页面。
  - `exchangeCode({code,state,variant,redirectUri,codeVerifier?})` → `{providerTokenSetRef, rawIdentity, scopes, expiresAt?}`；仅服务端、立即兑换、不重放 code、Provider token 只保存服务端引用、错误映射 `AUTH_*`。
  - `normalizeIdentity({rawIdentity,variant,context})` → `{provider, env, appScope, tenantId?, subjectType, subjectValue, unionScope?, profile?}`；不信任客户端标识、不跨作用域比较、不猜 union 标识、只保留最小资料。
  - `mapError({rawError,channel,variant})` → `{code: AUTH_*, providerSignal?, retryAfter?, correlationId?, safeMessageKey?}`；不泄露敏感信息；未知错误归 `AUTH_UPSTREAM_ERROR` 或更安全类别，并保留脱敏诊断。
  - 可选 `fetchProfile`（仅功能必需且已获 scope）、`refreshToken`（仅当 `capabilities.supportsRefresh === true` 时必须实现，否则不得假设可刷新）、`revokeToken`（仅当声明支持时调用；本地会话撤销仍是自己责任）。
- **能力字段**：`entryType`、`scopes`、`codeTTL`、`supportsState`（true/false/optional/sdk-dependent/to_verify）、`supportsRefresh`（true/false/unknown/to_verify）、`supportsRevoke`（true/false/unknown/not_specified_in_cited_docs/to_verify）、`requiresInstalledApp`、`subjectTypes`、`unknowns`。
- **不变量（16 条）**：全部 `AUTH_SECURITY_RULES`（`auth.secret.server-only`、`auth.code.single-use`、`auth.state.bound`、`auth.redirect.exact`、`auth.identity.server-resolved`、`auth.scope-key`、`auth.union.scope`、`auth.no-auto-merge`、`auth.session.own`、`auth.scope.minimal`、`auth.consent.explicit`、`auth.fallback.always`、`auth.risk.controls`、`auth.logout.unbind`、`auth.logs.no-secrets`、`auth.env.isolation`）。

### Provider 能力声明（`AUTH_PROVIDER_CAPABILITIES`，4 家 / 10 个实现变体；另有 identity-chain 编排变体）

| Provider | 变体 | scopes / 入口 | codeTTL 与能力声明要点 | 显式未知/待核对（示例） |
| --- | --- | --- | --- | --- |
| `wecom` | `in-app-oauth` / `web-login` | `snsapi_base`、`snsapi_privateinfo`；in-app-web / redirect | in-app-oauth：5 分钟未用过期、code 一次；subjectTypes：成员 userid / 非成员 openid；Web 登录：code 一次性/5 分钟（按官方登录身份页）；`supportsRefresh: unknown`、`supportsRevoke: not_specified_in_cited_docs` | 自建/代开发/服务商不同 access_token 获取与返回字段；sensitive 字段以 getuserdetail 官方为准；ServiceApp 参数/token |
| `wechat` | `native-app-sdk` / `web-qr-login` / `app-scan-qr` | 仅 `snsapi_userinfo` / 仅 `snsapi_login` / 应用拥有的 scope；sdk / redirect / sdk | App：code 10 分钟一次、access 约 2h、refresh 约 30 天，需安装微信（true）；网站：code 10 分钟一次、refresh 同左、需安装 false；`app-scan-qr`：sdk_ticket 7200s，authCode 兑换 TTL/refresh `to_verify`；supportsRevoke 未说明 | 原生 App 的 unionid 条件性返回；快速登录版本要求（Win 3.9.11+/macOS 4.0.0+）；扫码 SDK authCode TTL/refresh/revoke |
| `douyin` | `native-app-sdk` / `web-scan-login` | `user_info`；sdk / redirect | codeTTL 为一次性短时效，具体 TTL/TTL 与 refresh `to_verify`（按官方令牌文档）；网站应用提供扫码登录授权，JS Bridge 半屏需版本支持并可回退 `/platform/oauth/connect/`；requiresInstalledApp 移动端 platform-dependent、网站 false | authCode 精确 TTL；refresh/revoke 字段；SDK 各端方法名/版本；`union_id` 与 `unionid` 命名/资格条件 |
| `alipay` | `native-app-sdk` / `web-redirect` / `mini-program-authcode` | `auth_user`、`auth_base`；sdk / redirect / mini-program-api | auth_code 一次有效，3 分钟至 24 小时动态（官方）；网页/App/小程序入口；supportsRefresh `to_verify`；supportsRevoke 未说明 | App SDK 各端请求参数/方法；refresh/revoke；user_id→open_id 迁移期字段；state 长度限制按对应接口 |

每家 Provider 的 `sharedUnknowns`、每个变体的 `unknowns` 都在 `auth-contracts` 输出中完整给出；`providerAdapters[]` 还附 `sources` 与 `officialSources`（官方 URL/标题/更新时间）。

### 一致性场景（17 个，`AUTH_CONFORMANCE_CASES`）

`allow-new-user`、`allow-existing-linked`、`allow-union-cross-app`、`deny`、`cancel`、`expired`、`state-mismatch`、`transaction-consumed`、`provider-unavailable`、`network-retryable`、`rate-limited`、`identity-incomplete`、`config-invalid`、`identity-conflict`、`account-disabled`、`risk-challenge`、`session-issue-failed`（每个声明输入情形与期望：错误码/状态/必须做/禁止做）。

### 校验 helpers

- `validateAuthProviderAdapter(adapter)`：校验 provider/variant/contractVersion/方法/capabilities/evidence/refresh 实现/错误映射返回标准码；返回 `{ok, errors, warnings}`。
- `mapProviderSignal(provider, channel, rawSignal)`：仅返回已核实映射；未映射安全落入 `AUTH_UPSTREAM_ERROR` 提示。
- `listAuthErrorTaxonomy({category,query})` / `findAuthError(code)`；`getAuthContracts({providerId})` / `validateAuthContracts()`；`listMobileAuthComponents({category,query,providerId})` / `getMobileAuthComponent(id)` / `validateMobileAuthComponents()`。

## 5. 验收与边界

- `tests/mobile-auth-components.test.mjs`：**192 项检查通过**，覆盖 17 错误码与 6 类/重试策略/恢复动作/信号映射、Adapter 契约/校验器/能力声明（含 unknown 断言）、17 一致性场景、8 部件契约与分类过滤、8×3=24 个独立演示（生成、自包含、无网络、脚本语法、标记、provider 渲染）、3 个 auth-kit 整合库（8 iframe / sandbox / srcdoc 转义 / 脚本语法）、渲染器、`design_mobile` 动作接线、schema 与工具执行、validateMobileCatalog。
- 回归：`tests/mobile-auth.test.mjs` 170 项、`tests/entry.test.mjs` 85 项、`tests/mcp.test.mjs` 93 项、其余既有测试；全仓 `node scripts/verify.mjs` 应为 **37 passed, 2 skipped, 0 failed**（跳过项为既有浏览器取证与视频帧环境条件）。
- **边界**：8 个标准件是本地 HTML/CSS/JS 演示与契约，不是 npm 组件包/React/Vue/ArkUI/Compose 绑定，也不是生产认证实现；iframe 演示为 `srcdoc` 本地沙箱，不发网络请求。`AuthErrorTaxonomy`、`AuthProviderAdapter`、能力声明是 Design Hub 的设计/实现契约；Provider 的 `unknown` / `to_verify`、能力字段与官方返回字段需在真实接入前按官方最新文档/应用沙箱复核。`providerId` 过滤对 8 个标准件仅做参数校验（当前所有标准件均适用于四家 Provider 的通用编排，不按 provider 缩减部件列表）。
- 配套文档：[登录交互原型与跨 App 授权逻辑](mobile-auth.md)、[移动组件与交互模块库](mobile-kit.md)、[Skills](../skills/design-mobile.md)。
