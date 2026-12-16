# 授权登录与账号安全标准部件与契约（v2.40 P0 + v2.41 P1）

在 v2.39 的 7 个登录交互原型 + 5 个跨 App 授权逻辑模板之上，v2.40 把**可复用授权界面**拆成 **8 个 P0 授权标准部件**并补齐两份逻辑契约；v2.41 又追加 **8 个 P1 账号安全与恢复标准部件**，货架合计 **16 个标准部件 / 7 类**（P0 8 + P1 8，支持 `phase: "P0" | "P1"` 过滤）。两份逻辑契约不变：**AuthErrorTaxonomy**（17 个 `AUTH_*` 错误码）与 **AuthProviderAdapter v1.0.0**（方法/能力/不变量/一致性场景 + 4 家 Provider、10 个实现变体的能力声明；另有 identity-chain 的 authorization-code 编排变体，5 个逻辑模板共 11 个变体）。

> 全部属于 Design Hub **设计与实现契约 + 本地可交互演示**，不是可直接上线的组件包/SDK/后端；Provider 能力中的 `unknown` / `to_verify` 项接入前必须按官方最新文档与真实沙箱核对。演示不含真实 Provider SDK、真实二维码、短信/邮件或真实凭据。

## 1. 工具入口与生成物

```js
design_mobile({ action: 'auth-components' })                         // 16 个标准部件（P0 8 + P1 8，7 类）；可加 phase / category / query / providerId
design_mobile({ action: 'auth-components', phase: 'P1' })           // 仅 8 个 P1 账号安全与恢复部件；phase=P0 仅 P0
design_mobile({ action: 'auth-component', componentId: 'auth-result-recovery' }) // 查看完整契约
design_mobile({ action: 'auth-component', componentId: 'auth-result-recovery', platformId: 'ios' }) // 附带独立演示 html（P0）
design_mobile({ action: 'auth-component', componentId: 'account-recovery-panel', platformId: 'ios' }) // 附带独立演示 html（P1）
design_mobile({ action: 'auth-kit', platformId: 'ios' })             // 16 部件整合库（srcdoc 沙箱 iframe，约 1.1MB）
design_mobile({ action: 'auth-contracts' })                          // 错误分类 + Adapter 契约 + 能力声明 + 一致性场景
design_mobile({ action: 'auth-contracts', providerId: 'wechat' })    // 过滤单个 Provider（支持别名/flowId）
```

- CLI：`design-hub mobile action=auth-components`（可加 `phase=P1`）、`design-hub mobile action=auth-component componentId=account-recovery-panel platformId=ios`、`design-hub mobile action=auth-kit platformId=ios`、`design-hub mobile action=auth-contracts`。
- `auth-component` 不带 `platformId` 时 `demo` 为 `null`，仅返回契约元数据（`demoSpec` 描述预期演示）；带 `platformId` 时 `demo` 返回 `{ filename, platformId, bytes, html, features, ... }`。`filename` 规则来自各部件 `demoSpec.filenamePattern`（如 `auth-result-recovery-ios.html`、`auth-qr-login-panel-android.html`）。
- `auth-kit` 生成 `auth-kit-ios.html` / `auth-kit-android.html` / `auth-kit-harmonyos.html`：每个部件在独立 `iframe`（`sandbox="allow-scripts"`、`srcdoc` 注入本地 HTML）中运行，避免多组件 ID/脚本冲突；有 7 类筛选与数量播报（`role=status`）；三个平台各一份。原型中嵌入的 HTML 经 `\u003c` 转义，避免 `</script>` 注入。kit 生成物约 1.10 MB（含 16 个完整演示），属正常体积。
- 16 个标准部件**不并入**既有 25 个通用部件/5 类计数；现有 `components/component/kit` 仍为 25 个通用部件。新增单独 `auth-components` 货架 + 7 类：P0 `entry(1)` / `authorize(4)` / `binding(2)` / `account(1)`，P1 `recovery-security(3)` / `sessions(3)` / `privacy(2)`。
- `auth-components` 过滤参数：`phase: "P0" | "P1"`、`category`、`query`、`providerId`（providerId 仅校验合法值，当前 16 个标准部件均为通用编排，不按 Provider 缩减）；返回 `phaseCounts {P0:8,P1:8}`。`auth-component` 返回 `phase` 字段。
- 所有演示均使用 design_mobile 平台令牌与语义变量，支持浅/深色、reduced-motion；本地事件日志仅演示事件契约，不包含真实凭据或账号数据。

## 2. 8 个 P0 授权基础标准部件（P0）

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
- `listAuthErrorTaxonomy({category,query})` / `findAuthError(code)`；`getAuthContracts({providerId})` / `validateAuthContracts()`；`listMobileAuthComponents({phase,category,query,providerId})` / `getMobileAuthComponent(id)` / `validateMobileAuthComponents()`。


## 2B. 8 个 P1 账号安全与恢复标准部件（P1）

| id | 分类 | 名称 | 核心契约 / 错误绑定 |
| --- | --- | --- | --- |
| `account-recovery-panel` | `recovery-security` | 账号恢复向导 | props：`step`（identify/verify/reset/done）、`hint`（脱敏线索）、`verification{length,resendSeconds,ttlSeconds,maxAttempts}`、`policy{minPasswordLength:12,allowRecoveryLinks:false}`；events：`identify-submit`、`code-send`、`verify-submit`、`reset-submit`、`recovery-complete{revokedOtherSessions:true,autoLogin:false}`、`locked`、`cancel`；错误绑定：EXPIRED / RATE_LIMITED / RISK_CHALLENGE_REQUIRED / ACCOUNT_DISABLED / SESSION_ISSUE_FAILED / CANCELLED；演示：脱敏线索→验证码 123456→新密码≥12 位→完成（不自动登录、限次锁定、统一防枚举提示） |
| `reauth-dialog` | `recovery-security` | 敏感操作二次验证对话框 | props：`open`、`purpose`（bind-identity/unbind-identity/merge-accounts/manage-sessions）、`targetHint`（脱敏）、`grant{scope,ttlSeconds:300}`、`verification{codeLength:6,maxAttempts:3,resendSeconds:30}`；events：`reauth-open`、`reauth-submit`、`reauth-success{scope,expiresAt,oneTime:true}`、`reauth-failed{attemptsRemaining}`、`reauth-cancel{reason}`、`resend-code`；错误绑定：RISK_CHALLENGE_REQUIRED / CANCELLED / EXPIRED / RATE_LIMITED / SESSION_ISSUE_FAILED；演示：role=dialog、aria-modal、Tab 焦点陷阱、Esc/遮罩/取消回焦、失败保持打开、成功签发限定 scope 的 5 分钟一次性 grant |
| `risk-challenge-panel` | `recovery-security` | 风控验证挑战面板 | props：`challengeId`（会话/transaction 绑定）、`challengeType`（device-approval/otp/human-check）、`riskLevel`（low/medium/high）、`expiresAt`、`maxAttempts`；events：`challenge-verify`、`challenge-passed{riskDecisionId}`、`challenge-failed{attemptsRemaining,retryable}`、`challenge-expired`、`challenge-cancel`、`support-open`；错误绑定：RISK_CHALLENGE_REQUIRED / RATE_LIMITED / EXPIRED / CANCELLED / ACCOUNT_DISABLED；演示：三种挑战（设备允许/拒绝、短信码 123456、人机复选）、限次、过期、取消不静默放行 |
| `session-device-list` | `sessions` | 登录设备与会话列表 | props：`sessions[]`（deviceName/client/lastActiveAt/locationHint?/current/riskFlag）、`requireReauthForRevoke`、`timezone`；events：`session-revoke-request`、`session-revoke-confirm{sessionId,scope:single\|all-others,reauthGrant?}`、`session-revoke-cancel`、`session-revoked{currentSessionEnded}`、`sessions-refresh`；错误绑定：SESSION_ISSUE_FAILED / RISK_CHALLENGE_REQUIRED / CANCELLED / RATE_LIMITED；演示：本机/其他设备与“新设备”文本标记、退出单个/其他所有设备确认对话框（Tab 陷阱/Esc/遮罩回焦）、本机退出后当前会话结束 |
| `account-switcher` | `sessions` | 多账号切换面板 | props：`currentAccountId`、`accounts[]`（displayName/maskedContact/relationship?/hasUnsavedDraft?）、`allowAddAccount:true`、`maxAccounts:5`；events：`account-switch-request`、`account-switch-confirm{accountId,discardDraft}`、`account-switch-cancel`、`account-switched{fromAccountId,accountId,contextReset:true}`、`add-account-start`、`sign-out-request`；错误绑定：CANCELLED / IDENTITY_CONFLICT / PROVIDER_UNAVAILABLE / RATE_LIMITED / SESSION_ISSUE_FAILED；演示：唯一当前账号、未保存草稿确认、切换后重置上下文、添加账号走完整授权事件、取消保持原账号 |
| `guest-upgrade-sheet` | `sessions` | 游客升级为正式账号面板 | props：`guestId`、`preservedData[]`、`notMigrated[]`、`methods[]`（phone/wechat/wecom/alipay/douyin）、`contactPolicy{existingAccount:\"conflict\",requireCode:true}`；events：`upgrade-open`、`upgrade-method-select`、`upgrade-contact-submit`、`upgrade-existing-account`、`upgrade-complete{preservedCount}`、`upgrade-cancel{keepGuestData:true}`、`upgrade-later`；错误绑定：BINDING_REQUIRED / IDENTITY_CONFLICT / CANCELLED / RATE_LIMITED / RISK_CHALLENGE_REQUIRED；演示：保留购物车/收藏、不迁移本机缓存、手机号验证码 123456 或模拟微信授权、已有账号冲突事件不自动合并、暂不升级保留游客数据 |
| `auth-notice-preferences` | `privacy` | 登录安全通知偏好 | props：`channels[]`（in-app/email/sms/push 与 available/unavailableReason）、`preferences{channels[],optionalEvents[]}`、`mandatoryEvents[]`、`requireReauthToChange`；events：`preferences-change`、`preferences-save{channels,optionalEvents,reauthGrant?}`、`preferences-saved{effectiveAt,version}`、`preferences-reset`、`reauth-required`；错误绑定：RISK_CHALLENGE_REQUIRED / SESSION_ISSUE_FAILED / RATE_LIMITED；演示：应用内强制开启、邮箱/短信/推送、邮箱不可用原因、强制安全事件锁定与可选提醒、保存成功 v+1 / 模拟失败保留编辑并重试 / 恢复默认 |
| `third-party-sdk-notice` | `privacy` | 第三方 SDK 与数据共享清单 | props：`policyVersion`、`updatedAt`、`entries[]`（name/operator/role/dataCategories[]/purpose/required/privacyPath/region?/sdkVersion?）、`defaultExpandedId`；events：`sdk-list-view`、`sdk-expand{entryId,expanded}`、`sdk-privacy-open{entryId,privacyPath}`、`policy-version-change`；错误绑定：CONFIG_INVALID / CANCELLED / IDENTITY_CONFLICT；演示：三条示例（微信登录/消息推送/崩溃分析 SDK，明确示例非真实清单）、逐项展开查看运营方/数据/目的/必需或可选、版本记录、隐私政策仅记录事件不打开外链、aria-expanded/aria-controls |

P1 演示为 8 个部件 × 3 端 = 24 个独立自包含 HTML（约 58–64KB/个）；全部 16 个标准部件合计 48 个独立演示。

## 5. 验收与边界

- `tests/mobile-auth-components.test.mjs`：**319 项检查通过**，覆盖 17 错误码与 6 类/重试策略/恢复动作/信号映射、Adapter 契约/校验器/能力声明（含 unknown 断言）、17 一致性场景、16 部件契约（P0 8 + P1 8）与 phase/category 分类过滤、16×3=48 个独立演示（生成、自包含、无网络、脚本语法、标记、provider 渲染）、3 个 auth-kit 整合库（16 iframe / sandbox / srcdoc 转义 / 脚本语法）、P1 渲染与工具执行、schema/phase 参数与 validateMobileCatalog。
- 回归：`tests/mobile-auth.test.mjs` 170 项、`tests/entry.test.mjs` 86 项、`tests/mcp.test.mjs` 96 项、`tests/skills.test.mjs` 74 项、`tests/dsh-design.test.mjs` 82 项；全仓 `node scripts/verify.mjs` 应为 **39 passed, 2 skipped, 0 failed**（跳过项为既有浏览器取证与视频帧环境条件）。
- **边界**：16 个标准部件（P0 8 + P1 8）是本地 HTML/CSS/JS 演示与契约，不是 npm 组件包/React/Vue/ArkUI/Compose 绑定，也不是生产认证/风控/会话实现；iframe 演示为 `srcdoc` 本地沙箱，不发网络请求。P1 的设备、会话、账号、风控挑战、通知与第三方 SDK 清单均为合成演示数据（SDK 清单明确标注示例，不构成真实合规清单或法律证明）；真实接入需服务端校验验证码/re-auth grant、撤销范围、保存审计，第三方 SDK 披露需按实际上线 SDK/运营方/隐私政策核对。`AuthErrorTaxonomy`、`AuthProviderAdapter`、能力声明是 Design Hub 的设计/实现契约；Provider 的 `unknown` / `to_verify`、能力字段与官方返回字段需在真实接入前按官方最新文档/应用沙箱复核。`providerId` 过滤对 16 个标准件仅做合法值校验（当前所有标准件均适用于四家 Provider 的通用编排，不按 provider 缩减部件列表）。
- 配套文档：[登录交互原型与跨 App 授权逻辑](mobile-auth.md)、[P2 扩展 Provider 标准件](mobile-auth-providers.md)、[移动组件与交互模块库](mobile-kit.md)、[Skills](../skills/design-mobile.md)。
