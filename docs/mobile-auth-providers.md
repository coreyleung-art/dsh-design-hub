# P2 扩展 Provider 标准件（passkey / apple / google / enterprise-sso）

v2.42.0 把授权登录从核心四家 OAuth Provider 扩展到另外 4 家常用身份提供方：**Passkey/WebAuthn、Sign in with Apple、Google OpenID Connect、企业 SSO（OIDC + SAML 2.0）**。它们同样以「官方公开标准/文档摘录 + Design Hub adapter 契约 + 能力声明」交付，复用既有 **AuthProviderAdapter v1.0.0**、**AuthErrorTaxonomy（17 个 AUTH_* 错误码）** 和 **16 个标准部件**，不需要为每家 Provider 重写页面模板或状态机。

> **边界**：这是设计与实现标准件，不是平台官方 SDK、RP/SP/IdP 或后端实现；所有 `unknown` / `to_verify`（平台 API/SDK 版本、字段、nonce 规则、token/密钥/证书生命周期、企业 IdP 具体配置等）必须在接入前按官方最新文档与真实环境复核，不构成认证、审核或合规结论。证据捕获日期 **2026-12-16**，P2 包版本 `2026.12.3`。

## 1. 入口与生成物

```js
design_mobile({ action: 'auth-providers' })                         // 4 家 / 8 个实现变体 / 22 官方来源 / 21 专项一致性场景
design_mobile({ action: 'auth-providers', category: 'passwordless' }) // passwordless / consumer-idp / enterprise-sso
design_mobile({ action: 'auth-provider', providerId: 'passkey', variantId: 'platform-authenticator' })
design_mobile({ action: 'auth-provider', providerId: '苹果登录', variantId: 'web-redirect' }) // 别名可解析
design_mobile({ action: 'auth-provider', providerId: 'sso', variantId: 'saml2-websso' })
```

- CLI：`design-hub mobile action=auth-providers`、`design-hub mobile action=auth-provider providerId=passkey variantId=platform-authenticator`、`design-hub mobile action=auth-provider providerId=enterprise-sso variantId=saml2-websso`。
- `auth-provider` 返回：`id / name / shortName / aliases / category / summary / evidenceStatus / identity{key,subjectTypes,crossApp} / variants[]（入口、请求参数、服务端验证与存储、unknownOrToVerify） / steps[] / guardrails[] / sources[]（标题、URL、机构、更新时间） / unknowns[] / adapter{contract,contractVersion,evidenceStatus,methods{buildAuthorizeRequest,exchangeCode,normalizeIdentity,mapError},capabilities{provider,name,contractVersion,variants[],signals[],sharedUnknowns[]},conformanceCases[],coreConformance,validation} / signalMap[] / uiReuse{providerEntry,components,note}`。
- 核心 `auth-flows / auth-flow`（5 个模板：identity-chain + 企业微信/微信/抖音/支付宝）保持兼容；`auth-contracts` 的 4 家核心 Provider 能力声明保持兼容，新增 `extensionProviders` 摘要（4 家 / 8 变体）；`validateAuthProviderAdapter(adapter)` 现同时支持核心 4 家 + 扩展 4 家（共 8 家 Provider 的变体校验）。
- 复用既有标准部件：`auth-provider-list` 的 `providers` 接受任意 Provider 项（把 `uiReuse.providerEntry` 加入即可）；过程、错误、绑定、冲突、重认证分别复用 `auth-transaction-status`、`auth-result-recovery`、`phone-bind-form`、`account-conflict-resolver`、`reauth-dialog` 等。未新增 HTML 页面模板，也没有为 Passkey/SSO 新造一套状态机。

## 2. 4 家 Provider / 8 个实现变体

| Provider | 分类 | 变体 | 身份唯一键 / 主标识 | 官方来源数 | 专项场景 |
| --- | --- | --- | --- | --- | --- |
| `passkey` 通行密钥（Passkey / WebAuthn） | `passwordless` | `platform-authenticator`（平台认证器/同步 Passkey）、`cross-device-hybrid`（另一设备 hybrid） | `(provider=passkey, env, rpId, credentialId)`；保存服务端公钥、凭证元数据、signCount、BE/BS；`userHandle` 为 RP 作用域可选不透明值 | 5 | 6 |
| `apple` Sign in with Apple | `consumer-idp` | `native-app-sdk`（ASAuthorizationAppleIDProvider）、`web-redirect`（Sign in with Apple JS / REST） | `(provider=apple, env, teamId, sub)`；`sub` 在同一 Apple 开发团队关联的 App 间稳定；邮箱/姓名仅可选资料 | 7 | 5 |
| `google` Google 登录（OpenID Connect） | `consumer-idp` | `web-oidc`（服务端授权码流程）、`native-app-sdk`（Android Credential Manager Sign in with Google / iOS Google Sign-In SDK） | `(provider=google, env, sub)`；`sub` 来自服务端验证后的 ID token；`email` 必须看 `email_verified` 且不作主键 | 5 | 4 |
| `enterprise-sso` 企业单点登录 | `enterprise-sso` | `oidc-pkce`（OIDC Authorization Code + PKCE + Discovery）、`saml2-websso`（SAML 2.0 SP-initiated Web Browser SSO） | OIDC：`(provider=enterprise-sso, env, tenantId, issuer, "sub", sub)`；SAML：`(provider=enterprise-sso, env, tenantId, idpEntityId, "NameID", nameIdFormat, nameIdValue)` | 7 | 6 |

官方来源共 **22 个**（唯一 URL），均 HTTPS，来源与边界逐项在 `auth-provider` 详情的「官方来源」和 `unknowns/to_verify` 中列出。

## 3. 关键事实与官方依据（2026-12-16 取证）

### 3.1 `passkey`（WebAuthn / FIDO2）

- [W3C WebAuthn Level 3](https://www.w3.org/TR/webauthn-3/)（官方页面标注 W3C Recommendation, 2026-08-25）定义注册与认证两类 ceremony：RP 服务端生成 challenge，客户端/认证器返回签名断言；验证必须覆盖 `clientDataJSON` 的 `type`（`webauthn.create`/`webauthn.get`）、`challenge`、`origin`、`authenticatorData` 的 RP ID hash、UP/UV 策略以及使用已保存公钥验证 `signature = Sign(authData || SHA-256(clientDataJSON))`。
- 注册时保存 `credentialId`、公钥/算法、`signCount`、备份资格/备份状态（BE/BS）等；私钥与生物特征模板**永不离开认证器**，服务端绝不能接收或保存。
- `signCount` 只是克隆/异常的风险信号而非唯一证据；同步/多设备 Passkey 可能保持 0 或不递增，需结合 BE/BS 与风控策略，不能仅凭计数异常直接锁定。详见 W3C WebAuthn L3 §6.1 / §7.2 与 [FIDO Alliance Passkeys](https://fidoalliance.org/passkeys/)、[Apple Passkeys](https://developer.apple.com/passkeys/)、[Google Passkey 支持环境](https://developers.google.com/identity/passkeys/supported-environments)。
- 变体：`platform-authenticator`（平台内置认证器/同步 Passkey；WebAuthn `navigator.credentials.create/get` 或平台原生 API）；`cross-device-hybrid`（浏览器支持的 hybrid 传输，通常另一设备扫码 + 近距离校验；二维码/设备发现由浏览器/OS 实现，RP 不把二维码当作独立令牌，验证规则与平台认证器相同）。
- **to_verify**：不同浏览器/OS 对 WebAuthn L3、条件 UI、相关 origin、hybrid 的支持；原生平台 API（Android Credential Manager / Apple AuthenticationServices）版本与参数映射；企业 attestation 策略。

### 3.2 `apple`（Sign in with Apple）

- [Request an authorization to the Sign in with Apple server](https://developer.apple.com/documentation/signinwithapplerestapi/request-an-authorization-to-the-sign-in-with-apple-server)：REST 授权端点 `GET https://appleid.apple.com/auth/authorize`；成功响应的 `code` 是**单次使用、有效期为 5 分钟**的授权码（官方文档原文），`id_token` 为包含用户信息的 JWT。
- [id_token（Sign in with Apple JS）](https://developer.apple.com/documentation/signinwithapplejs/authorizationi/id_token)：`sub` 是唯一、稳定的用户主标识，并且**在同一 Apple Developer 账户的开发团队所关联的所有 App 中使用相同值**；`nonce` 用于关联客户端会话与 ID token，仅在请求传入时出现。本地身份键必须保留 `teamId` 作用域，跨团队不可用 `sub` 合并。
- [Token validation](https://developer.apple.com/documentation/signinwithapplerestapi/generate-and-validate-tokens) / [Token revocation](https://developer.apple.com/documentation/signinwithapplerestapi/revoke-tokens)：服务端向 Apple 验证 code/ID token，使用 Apple 公钥验证 JWT 签名，并校验 `iss`、`aud`、`exp`、`nonce` 等；`client_secret` 是使用 Team ID、Key ID、`.p8` 私钥签发的 ES256 JWT（**私钥与 client_secret 只在服务端**）；撤销端点 `POST https://appleid.apple.com/auth/revoke`，需要有效的 refresh/access token。[Configuring your environment](https://developer.apple.com/documentation/signinwithapplerestapi/configuring-your-environment-for-sign-in-with-apple) 与 [ASAuthorizationAppleIDCredential](https://developer.apple.com/documentation/authenticationservices/asauthorizationappleidcredential) 说明环境配置与原生返回的 `user / identityToken / authorizationCode / fullName / email`。
- 原生变体：`ASAuthorizationAppleIDProvider` + `ASAuthorizationOpenIDRequest`（可设置 `fullName`/`email` scope、`nonce`）。Web 变体：REST/JS 授权码流程，含 `state`、`nonce`、`redirect_uri`、`response_mode` 等参数。
- **易错点 / to_verify**：原生 nonce 在请求与 identityToken 中的具体哈希/比对流程以 Apple 官方 `ASAuthorizationOpenIDRequest.nonce` 及验证文档为准；姓名/邮箱可能仅首次提供或缺失，邮箱可能是 Apple 私密中继（`@privaterelay.appleid.com`），**不得作主键或自动合并依据**；client_secret 最长有效期/轮换、refresh_token 有效期、Web `response_mode` 等按 Apple 官方最新页面核对；非 Apple 平台没有统一官方原生 SDK，应使用 Web/REST 流程并核对 Apple 官方支持/审核要求。

### 3.3 `google`（OpenID Connect / Sign in with Google）

- [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) / [OpenID Connect API Reference](https://developers.google.com/identity/openid-connect/reference)：使用 OIDC 授权码流程；authorization endpoint（当前官方文档为 `https://accounts.google.com/o/oauth2/v2/auth`）、token endpoint（`https://oauth2.googleapis.com/token`）、public keys/JWKS 与 Discovery 均以 Google 官方文档/配置为准。请求包含 `openid`（必需）、按最小化添加 `profile`/`email`、`state`、`nonce`、`redirect_uri`、`response_type=code`；公共客户端/适用场景按 OAuth 安全最佳实践（RFC 9700）使用 PKCE。
- ID token 是 JWT：服务端必须用 Google 官方公钥/验证库校验签名，并校验 `iss`（Google 官方 issuer）、`aud`（当前应用 client_id）、`exp/iat`、`nonce`（对应请求且一次性）等；Google 文档明确 `nonce` 应只提供一次以防重放。`sub` 是验证后的用户标识；`email_verified` 表示邮箱是否已验证，未验证/缺失邮箱不得用于自动关联或合并。
- 原生变体：Android 使用 [Credential Manager（Sign in with Google）](https://developer.android.com/identity/sign-in/credential-manager)，iOS 使用 Google 官方 Sign-In SDK（平台 SDK 最新类名、版本、最低系统要求以官方文档为准）；客户端可获得 ID token 与可选的一次性 `serverAuthCode`，服务端验证 ID token 或兑换 serverAuthCode。`client_secret`、refresh token 只在服务端；不要信任前端解码出的 JWT payload。
- **to_verify**：各平台 SDK 具体类名/版本/最低 OS；Android 包名+SHA-1 指纹、Web client ID 与 `aud` 期望值的配置组合；授权码精确 TTL 与 refresh_token 过期/同意屏幕测试模式政策。

### 3.4 `enterprise-sso`（OIDC + SAML 2.0）

- OIDC 变体依据 [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)、[OpenID Connect Discovery 1.0](https://openid.net/specs/openid-connect-discovery-1_0.html)、[RFC 7636 PKCE](https://www.rfc-editor.org/rfc/rfc7636)、[RFC 9700 OAuth 2.0 Security BCP](https://www.rfc-editor.org/rfc/rfc9700)：授权码流程 + `state`、`nonce`、PKCE；端点/JWKS 来自管理员登记或受控 Discovery（`/.well-known/openid-configuration`）；ID token 用租户 issuer 的 JWKS 验证并校验 `iss`、`aud`、`exp/iat`、`nonce`（多 audience 按 OIDC 规则校验 `azp`）；客户端认证方式按 IdP 注册且凭证只在服务端。
- SAML 变体依据 OASIS [SAML 2.0 Core](https://docs.oasis-open.org/security/saml/v2.0/saml-core-2.0-os.pdf)、[Profiles](https://docs.oasis-open.org/security/saml/v2.0/saml-profiles-2.0-os.pdf)、[Bindings](https://docs.oasis-open.org/security/saml/v2.0/saml-bindings-2.0-os.pdf)：SP-initiated Web Browser SSO。SP 生成 `AuthnRequest`（唯一 ID、Issuer、ACS URL、可选 NameIDPolicy）经 HTTP-Redirect/POST 发送；`RelayState` 绑定本地 transaction 与返回路径；IdP 通过 HTTP-POST 返回 SAML Response 到 ACS。服务端必须验证 Response/Assertion 的签名（预配置 IdP 证书、算法白名单，防 XML 签名包装/重复 ID）、`Issuer`、`Audience`、`Destination/Recipient`、`InResponseTo`（等于原 AuthnRequest ID）、`SubjectConfirmationData`/`Conditions` 的 NotBefore/NotOnOrAfter（允许少量时钟偏差），并按 Assertion ID 做一次性重放缓存。
- 身份键：OIDC `(iss, sub)`；SAML `(idpEntityId, NameIDFormat, NameID)`。`NameID transient` 不适合作为长期主键；邮箱/UPN 只是发现提示或签名保护后的属性线索，**禁止仅凭邮箱自动合并企业身份与个人账号**；JIT 开通必须由管理员策略允许并给最小权限。
- **to_verify**：各企业 IdP（Entra ID / Okta / ADFS 等）的端点、签名位置与算法、证书轮换、NameID 格式、属性/组声明、ACR/AMR 与 SLO 支持；Discovery 抓取防 SSRF、SAML XML 解析防 XXE/签名包装需使用经过审计的库；SCIM/JIT/角色映射按租户策略。官方 SAML 规范为 PDF，本次仅引用官方入口，条款以原件为准。

## 4. 复用 AuthProviderAdapter v1.0.0（方法映射）

`auth-provider` 的 `adapter.methods` 为每家 Provider 给出四个必须方法的具体语义（不是另立接口）：

| 方法 | Passkey | Apple / Google（OAuth 类） | 企业 SSO |
| --- | --- | --- | --- |
| `buildAuthorizeRequest` | `kind="web-authn-api"` 的公开选项（一次性 challenge、rpId、UV 策略、allowCredentials/authenticatorSelection） | 原生 `kind="sdk"` 或 Web `kind="redirect"` 的官方授权请求；不含 secret/私钥 | OIDC `redirect`（state/nonce/PKCE）或 SAML `AuthnRequest` + RelayState；仅白名单租户 IdP |
| `exchangeCode` | 无 OAuth code：服务端验证断言/注册并产出规范化凭证身份 | 服务端一次性换码 + 验证 ID token（Apple 还使用 ES256 client_secret JWT 与 .p8） | 服务端换码并验证 ID token，或验证签名保护的 SAML Response/Assertion 并防重放 |
| `normalizeIdentity` | `{provider:"passkey", env, rpId, credentialId, ...}`，不跨 RP | `{provider, env, teamId/aud, subjectType:"sub", value:sub, ...}` | OIDC `{tenantId, issuer, subjectType:"sub", value:sub}`；SAML `{tenantId, idpEntityId, subjectType:"nameid", nameIdFormat, value}` |
| `mapError` | 归一化 `challenge_expired / mismatch / signature_invalid / assertion_replayed / uv_required_but_failed ...` → `AUTH_*` | `nonce/aud/iss mismatch`、`invalid_grant`、`invalid_client_secret`、取消等 → `AUTH_*` | 签名/受众/InResponseTo → `AUTH_STATE_MISMATCH`；过期 `AUTH_EXPIRED`；重放 `AUTH_TRANSACTION_CONSUMED`；租户配置 `AUTH_CONFIG_INVALID` 等 |

**全部信号映射都是 adapter 归一化后的信号，不是原始厂商错误码/DOMException 的机械映射**；adapter 必须结合上下文映射为标准 `AUTH_*` 并脱敏，未覆盖的原始错误按契约落入安全类别（如 `AUTH_UPSTREAM_ERROR`）。`validateAuthProviderAdapter` 已校验扩展 Provider 变体与 `supportsRefresh=true` 时必须实现 `refreshToken()`。

## 5. 专项一致性场景（21 个）

- **Passkey（6）**：`passkey-challenge-replay`（重放 → AUTH_TRANSACTION_CONSUMED）、`passkey-wrong-origin-or-rpid`（→ AUTH_STATE_MISMATCH）、`passkey-uv-failed`（→ AUTH_RISK_CHALLENGE_REQUIRED）、`passkey-no-discoverable-credential`（→ AUTH_PROVIDER_UNAVAILABLE）、`passkey-signcount-zero-or-anomaly`（→ AUTH_RISK_CHALLENGE_REQUIRED；BE/BS 与同步凭证）、`passkey-user-cancelled`（→ AUTH_CANCELLED）。
- **Apple（5）**：`apple-email-relay-first-auth`（无错误，sub 主键、中继邮箱/仅首次资料允许缺失）、`apple-nonce-or-aud-mismatch`（→ AUTH_STATE_MISMATCH）、`apple-invalid-client-secret`（→ AUTH_CONFIG_INVALID）、`apple-authorization-code-reuse`（→ AUTH_CODE_EXCHANGE_FAILED）、`apple-user-cancelled`（→ AUTH_CANCELLED）。
- **Google（4）**：`google-id-token-claim-mismatch`（→ AUTH_STATE_MISMATCH）、`google-email-unverified`（→ AUTH_IDENTITY_INCOMPLETE）、`google-server-auth-code-reuse`（→ AUTH_CODE_EXCHANGE_FAILED）、`google-sdk-misconfigured`（→ AUTH_CONFIG_INVALID）。
- **Enterprise SSO（6）**：`sso-unknown-domain`（统一不可用提示防枚举 → AUTH_PROVIDER_UNAVAILABLE）、`sso-oidc-id-token-mismatch`（→ AUTH_STATE_MISMATCH）、`sso-saml-invalid-signature-or-wrapping`（→ AUTH_STATE_MISMATCH）、`sso-saml-expired-or-replay`（→ AUTH_TRANSACTION_CONSUMED）、`sso-email-auto-link`（→ AUTH_IDENTITY_CONFLICT，须显式验证选择）、`sso-unmatched-tenant-policy`（→ AUTH_BINDING_REQUIRED）。

每个场景同时声明 `must` 与 `mustNot`；它们叠加在核心 17 个 `auth-contracts.conformanceCases` 之上。

## 6. 测试与验收

- 新增 `tests/mobile-auth-p2.test.mjs`：**70 项检查通过**（P2 目录/来源/能力声明校验、别名、4 家 × 变体详情、方法映射、信号映射、21 个专项场景、各 Provider 官方事实/边界断言、`validateAuthProviderAdapter` 扩展 Provider 支持、render、`design_mobile` 新动作/错误/schema/工具执行、与核心契约回归兼容）。
- 回归：`tests/mobile-auth-components.test.mjs` 319 项、`tests/mobile-auth.test.mjs` 170 项、`tests/entry.test.mjs` 86 项、`tests/mcp.test.mjs` 96 项、`tests/skills.test.mjs` 74 项、`tests/dsh-design.test.mjs` 82 项；全仓 `node scripts/verify.mjs`：**38 passed, 2 skipped, 0 failed**（跳过项为既有浏览器取证与视频帧环境条件）。
- 运行态实测：`design_mobile` 动作总数为 22（新增 `auth-providers`、`auth-provider`）；`auth-providers` 返回 4 家 / 8 变体 / 22 来源 / 21 专项场景；`auth-provider` 支持 `variantId` 与别名；核心 `auth-flows`/`auth-flow`/`auth-contracts`/`auth-components` 回归不变；`design_entry` 关键词、步骤、CLI 与护栏已同步。
- 相关文档：[授权登录与账号安全标准部件](mobile-auth-components.md)、[登录交互原型与跨 App 授权逻辑](mobile-auth.md)、[MCP 适配器](mcp.md)、[design-mobile 技能](../skills/design-mobile.md)。
