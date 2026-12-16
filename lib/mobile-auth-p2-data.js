/**
 * P2 provider extension standard parts (Design Hub adapter + official source data).
 * Extends the authorization module beyond the four core Chinese OAuth providers:
 *   passkey (WebAuthn), apple (Sign in with Apple), google (OpenID Connect / Google Sign-In),
 *   enterprise-sso (OIDC + SAML 2.0 Web Browser SSO).
 *
 * Shape mirrors the core mobile-auth-data flows/capabilities so existing components
 * (auth-provider-list, auth-transaction-status, auth-result-recovery...) and the
 * AuthProviderAdapter contract / AuthErrorTaxonomy can be reused without new pages.
 *
 * Facts are extracted from official public standards/vendor docs captured 2026-12-16;
 * uncertain/platform-specific details are explicitly marked to_verify / unknown.
 * This is NOT a production SDK, RP, SP or IdP implementation.
 */
export const MOBILE_AUTH_P2_PACK_VERSION = '2026.12.3'
export const MOBILE_AUTH_P2_CAPTURED_AT = '2026-12-16'

export const MOBILE_AUTH_P2_SOURCES = [
  { id: 'w3c-webauthn3', title: 'W3C · Web Authentication: An API for accessing Public Key Credentials Level 3（W3C Recommendation, 2026-08-25）', url: 'https://www.w3.org/TR/webauthn-3/', updated: '2026-08-25', org: 'W3C' },
  { id: 'w3c-webauthn2', title: 'W3C · Web Authentication Level 2（W3C Recommendation, 2021-04-08）', url: 'https://www.w3.org/TR/webauthn-2/', updated: '2021-04-08', org: 'W3C' },
  { id: 'fido-passkeys', title: 'FIDO Alliance · Passkeys', url: 'https://fidoalliance.org/passkeys/', updated: '以官方页面为准', org: 'FIDO Alliance' },
  { id: 'apple-passkeys', title: 'Apple Developer · Passkeys', url: 'https://developer.apple.com/passkeys/', updated: '以官方页面为准', org: 'Apple' },
  { id: 'google-passkeys-env', title: 'Google for Developers · Passkey support on Android and Chrome', url: 'https://developers.google.com/identity/passkeys/supported-environments', updated: '2025-05-19', org: 'Google' },
  { id: 'apple-authz', title: 'Apple Developer · Request an authorization to the Sign in with Apple server', url: 'https://developer.apple.com/documentation/signinwithapplerestapi/request-an-authorization-to-the-sign-in-with-apple-server', updated: '以官方页面为准', org: 'Apple' },
  { id: 'apple-token-validation', title: 'Apple Developer · Token validation（Generate and validate tokens）', url: 'https://developer.apple.com/documentation/signinwithapplerestapi/generate-and-validate-tokens', updated: '以官方页面为准', org: 'Apple' },
  { id: 'apple-revoke', title: 'Apple Developer · Token revocation', url: 'https://developer.apple.com/documentation/signinwithapplerestapi/revoke-tokens', updated: '以官方页面为准', org: 'Apple' },
  { id: 'apple-id-token', title: 'Apple Developer · id_token（Sign in with Apple JS 文档）', url: 'https://developer.apple.com/documentation/signinwithapplejs/authorizationi/id_token', updated: '以官方页面为准', org: 'Apple' },
  { id: 'apple-native-auth', title: 'Apple Developer · Implementing User Authentication with Sign in with Apple', url: 'https://developer.apple.com/documentation/authenticationservices/implementing-user-authentication-with-sign-in-with-apple', updated: '以官方页面为准', org: 'Apple' },
  { id: 'apple-config', title: 'Apple Developer · Configuring your environment for Sign in with Apple', url: 'https://developer.apple.com/documentation/signinwithapple/configuring-your-environment-for-sign-in-with-apple', updated: '以官方页面为准', org: 'Apple' },
  { id: 'apple-credential', title: 'Apple Developer · ASAuthorizationAppleIDCredential', url: 'https://developer.apple.com/documentation/authenticationservices/asauthorizationappleidcredential', updated: '以官方页面为准', org: 'Apple' },
  { id: 'google-oidc', title: 'Google for Developers · OpenID Connect（Sign in with Google）', url: 'https://developers.google.com/identity/openid-connect/openid-connect', updated: '以官方页面为准', org: 'Google' },
  { id: 'google-oidc-ref', title: 'Google for Developers · OpenID Connect API Reference', url: 'https://developers.google.com/identity/openid-connect/reference', updated: '以官方页面为准', org: 'Google' },
  { id: 'google-credential-manager', title: 'Android Developers · Sign in with Google with Credential Manager', url: 'https://developer.android.com/identity/sign-in/credential-manager', updated: '以官方页面为准', org: 'Google / Android' },
  { id: 'oidc-core', title: 'OpenID Foundation · OpenID Connect Core 1.0 incorporating errata set 2', url: 'https://openid.net/specs/openid-connect-core-1_0.html', updated: '2023-12-15', org: 'OpenID Foundation' },
  { id: 'oidc-discovery', title: 'OpenID Foundation · OpenID Connect Discovery 1.0 incorporating errata set 1', url: 'https://openid.net/specs/openid-connect-discovery-1_0.html', updated: '以官方页面为准', org: 'OpenID Foundation' },
  { id: 'rfc7636', title: 'IETF RFC 7636 · Proof Key for Code Exchange by OAuth Public Clients', url: 'https://www.rfc-editor.org/rfc/rfc7636', updated: '2015-09', org: 'IETF' },
  { id: 'rfc9700', title: 'IETF RFC 9700 · Best Current Practice for OAuth 2.0 Security', url: 'https://www.rfc-editor.org/rfc/rfc9700', updated: '2025-01', org: 'IETF' },
  { id: 'saml-core', title: 'OASIS · SAML 2.0 Core（saml-core-2.0-os）', url: 'https://docs.oasis-open.org/security/saml/v2.0/saml-core-2.0-os.pdf', updated: '2005-03-15', org: 'OASIS' },
  { id: 'saml-profiles', title: 'OASIS · SAML 2.0 Profiles（saml-profiles-2.0-os）', url: 'https://docs.oasis-open.org/security/saml/v2.0/saml-profiles-2.0-os.pdf', updated: '2005-03-15', org: 'OASIS' },
  { id: 'saml-bindings', title: 'OASIS · SAML 2.0 Bindings（saml-bindings-2.0-os）', url: 'https://docs.oasis-open.org/security/saml/v2.0/saml-bindings-2.0-os.pdf', updated: '2005-03-15', org: 'OASIS' },
]

const SOURCES = new Map(MOBILE_AUTH_P2_SOURCES.map((source) => [source.id, source]))
const sourceRefs = (ids) => ids.map((id) => { const s = SOURCES.get(id); return s ? { id: s.id, title: s.title, url: s.url, updated: s.updated, org: s.org } : { id, title: id, url: '', updated: '', org: '' } })

export const AUTH_P2_EXTENSION_CATEGORIES = [
  { id: 'passwordless', label: '无密码 / 通行密钥', description: 'WebAuthn / FIDO2 公私钥凭证，不使用共享密码或客户端密钥' },
  { id: 'consumer-idp', label: '消费级身份提供方', description: 'Apple / Google 标准 OIDC 或原生身份授权' },
  { id: 'enterprise-sso', label: '企业 SSO', description: '按租户配置的企业 OIDC / SAML 2.0 单点登录' },
]

export const AUTH_P2_EXTENSION_CONFORMANCE_CASES = [
  { id: 'passkey-challenge-replay', provider: 'passkey', when: '同一个 WebAuthn challenge/credential 断言被重复提交', expect: { error: 'AUTH_TRANSACTION_CONSUMED', must: ['在消费前验证并立即失效 challenge'], mustNot: ['重复接受同一断言', '仅凭 credentialId 登录'] } },
  { id: 'passkey-wrong-origin-or-rpid', provider: 'passkey', when: 'clientDataJSON.origin 不在允许 origin 或 authenticatorData 的 RP ID hash 不等于服务端 rpId hash', expect: { error: 'AUTH_STATE_MISMATCH', must: ['验证 origin、RP ID hash、type 与 challenge', '记录脱敏安全事件'], mustNot: ['继续验证签名并登录'] } },
  { id: 'passkey-uv-failed', provider: 'passkey', when: '策略要求 userVerification=required 但断言 UV 标志为 false 或验证未完成', expect: { error: 'AUTH_RISK_CHALLENGE_REQUIRED', must: ['按策略拒绝并提示替代验证'], mustNot: ['把 UP 当作 UV 通过', '静默降低安全等级'] } },
  { id: 'passkey-no-discoverable-credential', provider: 'passkey', when: '无用户名 discoverable credential 登录未找到可用凭证', expect: { error: 'AUTH_PROVIDER_UNAVAILABLE', must: ['提供用户名 + passkey、其他登录方式或引导注册', '保持统一提示防枚举'], mustNot: ['泄露账号是否存在', '回落为可被钓鱼的共享密码流程'] } },
  { id: 'passkey-signcount-zero-or-anomaly', provider: 'passkey', when: '同步/多设备通行密钥 signCount 保持 0，或单设备计数器异常回退', expect: { error: 'AUTH_RISK_CHALLENGE_REQUIRED', must: ['记录 BE/BS 备份状态与计数', '按策略做风险信号'], mustNot: ['仅凭 signCount 不递增判定为克隆或直接锁定', '把 signCount 当唯一防克隆证据'] } },
  { id: 'passkey-user-cancelled', provider: 'passkey', when: '用户在平台认证器提示中取消或超时（NotAllowedError 需结合上下文）', expect: { error: 'AUTH_CANCELLED', must: ['提供其他登录方式', '说明可能原因而不暴露内部细节'], mustNot: ['自动循环拉起认证器', '将取消显示为系统错误'] } },
  { id: 'apple-email-relay-first-auth', provider: 'apple', when: '用户首次授权并选择隐藏邮箱，Apple 返回私密中继地址且可能仅首次提供姓名/邮箱', expect: { error: null, must: ['用 sub 作为稳定主键（团队范围）', '仅将首次返回的姓名/邮箱按最小化保存', '允许没有邮箱时完成绑定或补充资料'], mustNot: ['把邮箱或姓名当稳定主键', '跨开发团队用 sub 合并账号'] } },
  { id: 'apple-nonce-or-aud-mismatch', provider: 'apple', when: 'ID token 的 nonce 与本次请求不匹配，或 aud 不等于本应用/Service ID', expect: { error: 'AUTH_STATE_MISMATCH', must: ['服务端验证 JWT 签名/iss/aud/exp/nonce', '使用 Apple 公钥验证'], mustNot: ['信任客户端解码后的 token 内容'] } },
  { id: 'apple-invalid-client-secret', provider: 'apple', when: '服务端 client_secret JWT 签名/Team ID/Key ID/client_id 配置错误或过期', expect: { error: 'AUTH_CONFIG_INVALID', must: ['仅在服务端持有 .p8 私钥并签发短期 client secret', '运维告警并提示替代登录'], mustNot: ['把私钥或 client_secret 下发客户端', '把配置错误归咎于用户'] } },
  { id: 'apple-authorization-code-reuse', provider: 'apple', when: 'authorization code 超过 5 分钟或第二次兑换', expect: { error: 'AUTH_CODE_EXCHANGE_FAILED', must: ['服务端立即一次性兑换'], mustNot: ['缓存或重放 code'] } },
  { id: 'apple-user-cancelled', provider: 'apple', when: '用户取消 Apple 授权界面', expect: { error: 'AUTH_CANCELLED', must: ['保持其他登录方式'], mustNot: ['自动重复拉起'] } },
  { id: 'google-id-token-claim-mismatch', provider: 'google', when: 'ID token 的 iss 不是 Google 官方 issuer、aud 不匹配、nonce 不匹配或已过期', expect: { error: 'AUTH_STATE_MISMATCH', must: ['服务端验证签名、iss、aud、exp、nonce', '使用 Google 官方公钥/验证库'], mustNot: ['只依赖前端解析的 JWT payload', '接受其他 client 的 aud'] } },
  { id: 'google-email-unverified', provider: 'google', when: 'Google 返回 email_verified=false 或未返回已验证邮箱', expect: { error: 'AUTH_IDENTITY_INCOMPLETE', must: ['用 sub 作为主身份', '邮箱未验证不得用于自动关联/合并'], mustNot: ['按未验证邮箱自动建绑或合并账号'] } },
  { id: 'google-server-auth-code-reuse', provider: 'google', when: 'serverAuthCode/authorization code 已在别处或重复兑换', expect: { error: 'AUTH_CODE_EXCHANGE_FAILED', must: ['服务端一次性兑换或验证 ID token'], mustNot: ['在多个环境复用同一 code'] } },
  { id: 'google-sdk-misconfigured', provider: 'google', when: 'Android/iOS 客户端 ID、Web client ID、SHA-1 指纹或回调配置错误', expect: { error: 'AUTH_CONFIG_INVALID', must: ['按 Google 官方控制台/平台配置核对并告警'], mustNot: ['向用户暴露内部配置或客户端密钥'] } },
  { id: 'sso-unknown-domain', provider: 'enterprise-sso', when: '用户输入的邮箱域/租户无法匹配已配置企业 IdP', expect: { error: 'AUTH_PROVIDER_UNAVAILABLE', must: ['显示统一不可用提示、联系管理员或使用其他方式', '防止租户/账号枚举'], mustNot: ['将域名直接作为重定向目标', '泄露某企业是否已开通'] } },
  { id: 'sso-oidc-id-token-mismatch', provider: 'enterprise-sso', when: 'OIDC ID token 的 iss 与配置的租户 issuer 不一致、aud 不匹配或 nonce 不匹配', expect: { error: 'AUTH_STATE_MISMATCH', must: ['使用该租户 issuer 的 JWKS 验证签名并校验 iss/aud/exp/nonce'], mustNot: ['在不同租户间共用 issuer/JWKS 信任', '只依赖 email claim'] } },
  { id: 'sso-saml-invalid-signature-or-wrapping', provider: 'enterprise-sso', when: 'SAML 断言/响应签名无效、证书不匹配或存在 XML 签名包装/重复 ID', expect: { error: 'AUTH_STATE_MISMATCH', must: ['按预配置 IdP 证书与允许算法验证原始签名', '拒绝重复 ID/可疑引用'], mustNot: ['信任未签名的 NameID/属性', '使用不安全的 XML 解析或跳过签名验证'] } },
  { id: 'sso-saml-expired-or-replay', provider: 'enterprise-sso', when: 'SAML Conditions/SubjectConfirmationData 过期，或同一 Assertion ID 被重放', expect: { error: 'AUTH_TRANSACTION_CONSUMED', must: ['校验 NotBefore/NotOnOrAfter/时间偏差', '一次性消费断言并记录重放缓存'], mustNot: ['在过期窗口外接受', '允许同一断言二次登录'] } },
  { id: 'sso-email-auto-link', provider: 'enterprise-sso', when: '企业 IdP 返回的邮箱与已有个人账号相同，但尚无显式绑定', expect: { error: 'AUTH_IDENTITY_CONFLICT', must: ['按 issuer/NameID 作用域解析身份', '要求二次验证并明确选择绑定/登录已有/取消'], mustNot: ['仅凭邮箱自动合并企业账号与个人账号'] } },
  { id: 'sso-unmatched-tenant-policy', provider: 'enterprise-sso', when: '企业 SSO 身份无本地绑定且租户未配置 JIT 开通策略', expect: { error: 'AUTH_BINDING_REQUIRED', must: ['由管理员预配/邀请或进入明确的绑定流程'], mustNot: ['自动创建高权限账号', '跳过租户策略'] } },
]

export const MOBILE_AUTH_P2_FLOWS = [
  {
    id: 'passkey', kind: 'provider', extension: true, category: 'passwordless', name: '通行密钥登录（Passkey / WebAuthn）', shortName: 'Passkey',
    aliases: ['passkey', 'passkeys', 'webauthn', 'fido2', '通行密钥', '密钥登录', '生物识别登录'],
    summary: '使用平台认证器或跨设备混合传输完成 WebAuthn 公私钥登录：服务端签发一次性 challenge，客户端返回签名断言，服务端验证 origin/RP ID/类型/挑战/签名/UV 策略后签发自有会话。',
    evidenceStatus: 'official-standards（W3C WebAuthn L3 / L2、FIDO、Apple、Google） + Design Hub adapter（安全编排与状态机）',
    identity: {
      key: '(provider=passkey, env, rpId, credentialId) → auth_identity → local account_id；credentialId 仅在所属 RP 作用域内有意义；userHandle 为 RP 作用域不透明值，可空且不是邮箱/用户名。',
      subjectTypes: [
        { type: 'credentialId', note: '注册时生成的凭证 ID；服务端保存 credentialId → 公钥/算法/计数器/BE/BS/账号绑定；不可把 credentialId 当 bearer 凭据单独登录。' },
        { type: 'userHandle', note: 'RP 定义的不可猜测用户句柄（可选）；仅用于匹配/展示提示，仍需验证签名，不承载邮箱或明文资料。' },
      ],
      crossApp: '通行密钥凭证按 RP ID（通常为网站有效域）绑定；不同 RP/域之间不可假定互通。同步/多设备凭证（BE=true）可跨同一生态设备同步，但验证始终在服务端按 RP ID 进行。',
    },
    variants: [
      {
        id: 'platform-authenticator', name: '平台认证器通行密钥（本机/同步）', client: 'Web：浏览器的 WebAuthn API（navigator.credentials.create/get）；原生：平台提供的通行密钥 API（如 Apple AuthenticationServices / Android Credential Manager，具体能力按平台版本）',
        capability: '使用平台内置认证器（PIN/生物识别），可创建可发现/可同步 Passkey；无共享密码；支持条件 UI 的平台可自动填充。',
        entry: { type: 'web-authn-api / platform-native-api', note: '不是 OAuth 重定向入口；由浏览器/平台 API 返回 PublicKeyCredential 断言或注册凭据。' },
        request: { creation: ['challenge（服务端一次性随机）', 'rp{id,name}', 'user{id（不透明不可猜测）,name,displayName}', 'pubKeyCredParams（推荐 ES256/RS256 等）', 'authenticatorSelection（residentKey=preferred/required，userVerification=required/preferred，authenticatorAttachment=platform 视策略）', 'attestation=none 通常足够（仅合规/设备策略需要时验证证明）'], authentication: ['challenge（新的一次性随机，绝不复用）', 'rpId（服务端固定有效域，非客户端任意值）', 'allowCredentials（可空以支持 discoverable credential）', 'userVerification=required/preferred（按风险策略）'] },
        server: ['生成并保存 challenge 到服务端 transaction，绑定会话/设备与短 TTL；消费后立即失效', '解析 clientDataJSON：type 必须为 webauthn.create / webauthn.get、challenge 必须匹配且未被使用、origin 必须在白名单', '校验 authenticatorData：RP ID hash 等于 rpId 的 SHA-256、UP 必须为 1（除非有明确策略），UV 按策略要求', '注册：解析 attestationObject/authData 保存 credentialId、公钥、算法、计数器、BE/BS；认证：用保存公钥验证 signature = Sign(authData || SHA-256(clientDataJSON))', 'signCount：仅作风险信号而非克隆唯一证据；同步 Passkey 可能始终为 0/不递增，必须结合 BE/BS 与风控', '凭据未匹配时不得泄露账号是否存在；签发自己的本地会话，不存任何共享口令'],
        unknownOrToVerify: ['不同浏览器/OS 版本对 WebAuthn L3、条件 UI、相关 origin、跨设备混合传输的支持差异', '平台原生认证器 API（Android Credential Manager/Apple AuthenticationServices）版本与参数映射', '企业证明策略（attestation）是否必需与允许的 AAGUID/证书策略'],
      },
      {
        id: 'cross-device-hybrid', name: '跨设备通行密钥（Hybrid / 另一设备扫码）', client: '支持 WebAuthn 的浏览器与另一台设备上的平台认证器；W3C 将 hybrid 列为传输方式，典型体验为扫二维码 + 近距离校验（如手机侧蓝牙/平台实现）',
        capability: '当前设备没有本机可用凭证时，让用户在另一台设备（通常手机）选用该 RP 的 Passkey 并批准；RP 仍以服务端 challenge 与同一 WebAuthn 验证规则校验。',
        entry: { type: 'web-authn-api（hybrid transport）', note: '不把二维码当作独立登录令牌；二维码/设备发现细节由浏览器/OS 实现，RP 不依赖具体二维码格式。' },
        request: { creation: ['通常由另一端设备创建 RP 的 discoverable credential；是否允许跨设备注册由平台/浏览器与策略决定'], authentication: ['challenge、rpId、userVerification 策略；不强制 allowCredentials 以支持无用户名的 discoverable credential（若产品需要则按策略）'] },
        server: ['验证与 platform-authenticator 相同：challenge/type/origin/rpIdHash/UP/UV/签名/BE/BS/计数器策略', '向用户展示正在登录的 RP 与目标账号提示，防止在远端设备确认错 RP', '等待超时/用户取消须回到可重试或其他登录方式；不得循环无限拉起', '若用户使用另一设备上已同步的 Passkey，服务器看到的仍是同一 RP 凭证类型与验证要求'],
        unknownOrToVerify: ['具体浏览器/OS/hybrid 支持范围与蓝牙可用性要求', '平板/手机作为跨设备认证器时的账号名/头像展示行为', '无发现凭证时是否允许混合传输、以及平台二维码有效期（由客户端/平台控制，RP 仅控服务端 challenge TTL）'],
      },
    ],
    steps: [
      { actor: '用户', action: '在登录入口选择“通行密钥登录”或由条件 UI 自动填充选中凭据', data: '无密码/生物识别提示；不需要先输入密码', guardrail: '提供手机号/邮箱验证码或安全密钥/其他方式作为替代；不强制隐藏替代入口' },
      { actor: '本地后端', action: '创建一次性 WebAuthn transaction，生成高熵随机 challenge 并保存 rpId、origin 白名单、绑定会话与短 TTL', data: 'transactionId、challenge、rpId、timeout、userVerification 策略', guardrail: 'challenge 绝不复用；不下发任何私钥；origin/rpId 使用服务端配置' },
      { actor: '客户端 ↔ 平台认证器', action: '调用 navigator.credentials.get（或条件 UI/原生平台 API）；平台认证器验证用户手势/生物识别后返回断言', data: 'credentialId、authenticatorData、clientDataJSON、signature、可选 userHandle', guardrail: '用户取消或失败不得自动循环；不读取/不上传生物特征原始数据' },
      { actor: '本地后端', action: '服务端验证断言：消费 transaction（一次性）→ 检查 type/challenge/origin/rpIdHash/UP/UV → 以保存公钥验证签名', data: 'CBOR/JSON 解析后的认证器数据；数据库中的 credential record', guardrail: '任何验证失败返回 AUTH_STATE_MISMATCH / AUTH_EXPIRED 等标准错误并记录脱敏安全事件；不跳过签名/来源校验' },
      { actor: '本地后端', action: '按 credentialId + RP 作用域查询 auth_identity，评估 BE/BS、signCount 异常与风险策略', data: 'credentialId→account_id；signCount、BE/BS、上次使用时间', guardrail: '未知 credential 统一提示，不泄露账号存在性；signCount 异常触发风控/加验而非仅凭它锁定' },
      { actor: '本地后端', action: '解析租户/环境作用域，处理首次绑定/冲突（必要时 reauth-dialog 或 account-conflict-resolver），签发自有本地会话', data: 'account_id、session；不返回认证器私钥', guardrail: '禁止静默合并；会话独立于凭证；账号可绑定多个 Passkey 并至少保留一种可用恢复方式' },
      { actor: '用户 ↔ 账号中心', action: '注册/管理通行密钥：登录后使用 navigator.credentials.create 注册新凭证，命名设备并支持吊销单个凭证', data: '注册 attestation 可选（常用 none）；凭证昵称、最后使用时间、BE/BS、备份状态提示', guardrail: '注册需要已登录与二次验证；删除最后一个凭证前要求其他可用恢复方式；不把平台同步等同于服务端备份' },
    ],
    guardrails: ['服务端必须验证 challenge/type/origin/rpIdHash/signature/UP/UV 策略；不信任客户端传来的 credentialId/userHandle 作为登录成功证明', 'challenge 一次性且短 TTL；transaction 消费后重放返回 AUTH_TRANSACTION_CONSUMED', '绝不接收或保存用户生物特征模板/私钥；仅保存公钥、凭证元数据与必要的备份状态', 'signCount 仅作风险信号；同步 Passkey 可能计数为 0，不能仅凭计数判定克隆', '提供替代登录与账号恢复，避免单一设备丢失导致永久锁定', '日志脱敏：不记录完整断言、challenge、userHandle 或公钥原始载荷到分析系统', 'RP ID/origin 必须精确匹配配置；相关 origin 需按 W3C 规则显式配置，不动态信任任意来源'],
    sources: ['w3c-webauthn3', 'w3c-webauthn2', 'fido-passkeys', 'apple-passkeys', 'google-passkeys-env'],
    unknowns: ['WebAuthn L3 为 2026-08-25 W3C Recommendation；旧客户端可能仅支持 Level 2 特性（按浏览器/平台能力降级）', '平台同步 Passkey 的 BE/BS 标志与计数行为因认证器而异，服务端不得假定所有同步凭证计数递增', '无官方单一 OAuth 端点：Web 用 W3C API；Android/iOS 原生实现分别使用对应平台推荐 API，版本/类名需按官方最新文档核对', '证明（attestation）与企业策略需按合规要求另行设计；attestation 不是用户身份证明'],
    adapterSignals: [
      { signal: 'challenge_expired', code: 'AUTH_EXPIRED', note: '服务端 transaction/challenge TTL 到期' },
      { signal: 'challenge_or_origin_or_rpid_mismatch', code: 'AUTH_STATE_MISMATCH', note: 'clientDataJSON.challenge/type/origin 或 authenticatorData.rpIdHash 不匹配' },
      { signal: 'signature_invalid', code: 'AUTH_STATE_MISMATCH', note: '签名验证失败或凭证记录异常' },
      { signal: 'assertion_replayed', code: 'AUTH_TRANSACTION_CONSUMED', note: '已消费的 challenge/transaction 再次提交' },
      { signal: 'user_cancelled_or_timed_out', code: 'AUTH_CANCELLED', note: '需适配器结合上下文区分用户取消/超时与其他 DOMException' },
      { signal: 'no_credential_or_authenticator_unavailable', code: 'AUTH_PROVIDER_UNAVAILABLE', note: '无可用认证器/discoverable credential 未命中' },
      { signal: 'uv_required_but_failed', code: 'AUTH_RISK_CHALLENGE_REQUIRED', note: '策略要求 UV 但标志不满足或用户验证失败' },
      { signal: 'sign_count_anomaly', code: 'AUTH_RISK_CHALLENGE_REQUIRED', note: '仅风险信号；同步凭证可能保持 0，不直接判定克隆' },
    ],
  },
  {
    id: 'apple', kind: 'provider', extension: true, category: 'consumer-idp', name: 'Sign in with Apple', shortName: 'Apple',
    aliases: ['apple', 'siwa', 'appleid', 'sign in with apple', '苹果登录', '苹果账号登录'],
    summary: 'Apple 原生授权（ASAuthorizationAppleIDProvider）或 Web/REST 授权：客户端获取 authorization code 与 identity token，服务端用 Apple 公钥与 client_secret（ES256 JWT，私钥仅在服务端）校验/换码，使用团队内稳定的 sub 作为主键。',
    evidenceStatus: 'official-public-docs（Apple Sign in with Apple REST / AuthenticationServices / JS id_token） + Design Hub adapter；平台字段与政策以官方最新页面为准',
    identity: {
      key: '(provider=apple, env, teamId, sub) → auth_identity → local account_id；sub 在同一 Apple Developer Team 的 App 间相同、对用户稳定；不得跨 Team 用 sub 合并。',
      subjectTypes: [
        { type: 'sub', note: 'id_token 中的稳定用户主标识；官方说明在同一开发团队关联的 App 间使用相同值。aud 校验仍必须匹配当前 client_id（Bundle ID / Service ID）；本地身份键保留 teamId 作用域。' },
        { type: 'email', note: '可能为 Apple 私密中继地址（@privaterelay.appleid.com）；可能仅在首次授权时随响应返回。只作可选联系线索；不应用邮箱/姓名单独登录或自动关联已有账号。' },
      ],
      crossApp: '同一开发团队的不同 App 可拿到相同 sub（官方 id_token 文档）；跨团队/跨 Apple Developer 账号不可假定相同；本地仍按 teamId + sub 建唯一身份，不能用邮箱跨团队合并。',
    },
    variants: [
      {
        id: 'native-app-sdk', name: 'Apple 平台原生授权（ASAuthorizationAppleIDProvider）', client: 'iOS / iPadOS / macOS 等 Apple 平台原生 App；使用 AuthenticationServices 的 ASAuthorizationAppleIDProvider 与 ASAuthorizationController',
        capability: '系统原生 Sign in with Apple 表单；请求 fullName/email scope；返回 ASAuthorizationAppleIDCredential（user、identityToken、authorizationCode、fullName、email 等，部分字段依授权阶段可能缺失）。',
        entry: { type: 'sdk（AuthenticationServices）', note: 'Apple 平台原生弹窗；无 Apple 平台的官方统一原生 SDK，非 Apple 设备应使用 Web/REST 流程或按官方可用平台评估。' },
        request: { native: ['创建 ASAuthorizationAppleIDRequest，设置 desiredScopes（fullName/email，按最小需要）', '为请求设置 nonce（ASAuthorizationOpenIDRequest.nonce）并与服务端 transaction 绑定；verify identityToken nonce claim 与请求按 Apple 官方文档规则匹配（注意原生 nonce 处理方式）', '通过 ASAuthorizationController 执行请求并处理成功/取消/错误回调'] },
        server: ['将 authorizationCode 与 identityToken 发送到服务端；服务端用 Apple 公钥验证 ID token 的签名、iss（https://appleid.apple.com）、aud（Bundle ID/对应 client_id）、exp 与 nonce', '服务端使用授权码向 Apple token endpoint 兑换/校验（如需要 refresh_token）；使用 Team ID + Key ID + .p8 私钥生成的 ES256 client_secret JWT，私钥与 client_secret 绝不下发客户端', '使用 sub + teamId 查/建身份；保存首次返回的姓名/邮箱仅用于资料展示/联系（按最小化）；邮箱为中继时清楚展示', '不把 Apple ID token 当本地会话；签发自有会话并支持解绑/注销时撤销 Apple 授权'],
        unknownOrToVerify: ['原生 nonce 在请求与 identityToken 中的具体编码/哈希处理按 Apple 官方 ASAuthorizationOpenIDRequest.nonce 与验证文档核对', '不同 Apple 平台/系统版本的 ASAuthorizationAppleIDCredential 字段与 fullName/email 返回时机', 'refresh_token 有效期、client_secret 过期与轮换策略按 Apple 官方 Token validation / Configuring your environment 页面核对'],
      },
      {
        id: 'web-redirect', name: 'Web / REST 授权（Sign in with Apple JS 或服务端重定向）', client: 'Web 浏览器 / 无法直接使用原生 AuthenticationServices 的服务；使用 Sign in with Apple JS 或 REST GET /auth/authorize + POST /auth/token',
        capability: 'OAuth 风格授权码流程：authorization endpoint、token endpoint 与公钥验证；支持 state/nonce、redirect_uri、response_mode 等参数。',
        entry: { type: 'redirect（https://appleid.apple.com/auth/authorize）', note: '通过 HTTPS 跳转/弹窗与 Apple 授权页交互；不使用自建密码表单冒充 Apple 登录。' },
        request: { authorize: ['GET https://appleid.apple.com/auth/authorize', 'response_type=code、client_id（Service ID）、redirect_uri（注册且精确匹配的 HTTPS 回调）、scope=name email（按需）、state（防 CSRF，服务端绑定 transaction）、nonce（绑定 ID token）、response_mode（如 form_post/query/fragment，按官方文档与客户端选择）'], token: ['POST https://appleid.apple.com/auth/token（服务端）', 'grant_type=authorization_code、code、client_id、client_secret（ES256 JWT）、redirect_uri（如适用）'] },
        server: ['服务端校验 state 后使用一次性 code（官方文档：单次使用、5 分钟有效期）立即兑换；不重放、不缓存明文 code', '验证 id_token：Apple 公钥（https://appleid.apple.com/auth/keys）验签，校验 iss/aud/exp/iat 与 nonce；不要相信前端解析结果', 'client_secret 为 ES256 JWT（iss=Team ID、kid=Key ID、sub=client_id 等，期限按 Apple 限制），仅服务端保存 .p8 并在到期前轮换', '注销/解除关联时使用 refresh/access token 调用 POST https://appleid.apple.com/auth/revoke（如无 token，可先服务端兑换）'],
        unknownOrToVerify: ['response_mode 具体支持值/推荐模式与 Sign in with Apple JS 最新配置按 Apple 官方 REST/JS 文档核对', 'client_secret JWT 最长有效期与 Team ID/Key ID/Service ID 的配置细节以 Apple 官方 Configuring your environment 与 Token validation 为准', 'refresh_token/access_token 实际有效期与账号迁移/注销政策以 Apple 官方表格与审核指南为准'],
      },
    ],
    steps: [
      { actor: '用户', action: '点击 Sign in with Apple 按钮（原生按钮或符合 Apple 人机界面规范的 Web 按钮）', data: '用户选择共享/隐藏邮箱、姓名；Apple 账户密码不经过应用', guardrail: '按 Apple 品牌与按钮规范；提供其他登录方式；不显示伪造 Apple 页面' },
      { actor: '客户端', action: '生成并绑定 nonce（Web 另含 state）；发起原生授权或重定向到 Apple authorization endpoint', data: '请求的 fullName/email scope、redirect_uri、client_id；nonce 由服务端/客户端安全随机并绑定 transaction', guardrail: '私钥与 client_secret 不进入客户端；state/nonce 一次性、不可预测' },
      { actor: 'Apple', action: '用户在 Apple 界面授权/取消；返回 authorization code、identityToken（JWT），首次可能同时返回全名/邮箱', data: 'code（REST 文档：单次使用、5 分钟有效）、id_token、可选 user/fullName/email', guardrail: '取消/拒绝走标准取消流程；姓名/邮箱可能缺失/为中继，不得当必填主键' },
      { actor: '本地后端', action: '校验 state/transaction，服务端立即兑换 code；使用 Apple 公钥验证 identity token 的签名/iss/aud/exp/nonce', data: 'Team ID、Key ID、.p8 私钥（仅服务端）、Apple token endpoint 响应', guardrail: '不信任客户端解码结果；code 不重放；client_secret 只在服务端生成；日志不记录 code/token/私钥' },
      { actor: '本地后端', action: '用 teamId + sub 解析本地身份；按需保存首次提供的姓名/邮箱线索；处理首次绑定、已有账号与冲突', data: 'auth_identity、local account_id；邮箱可能为 @privaterelay.appleid.com', guardrail: '邮箱未验证/中继不得用于自动合并；禁止静默合并；sub 不跨 Team 合并' },
      { actor: '本地后端', action: '签发自有本地会话；注销/解绑时调用 Apple revoke 并撤销本地会话', data: '本地 session；Apple refresh/access token 加密保管（仅服务端）', guardrail: '不把 Apple tokens 当本地会话；注销按 Apple 要求撤销授权；解绑至少保留一种登录方式' },
    ],
    guardrails: ['ID token 必须服务端验证：Apple 公钥签名、iss、aud（匹配对应 client_id）、exp、nonce；拒绝仅前端解码后直接登录', 'authorization code 单次使用、官方 REST 文档有效期为 5 分钟；服务端立即兑换，绝不重放', 'client_secret JWT 的 .p8 私钥仅存服务端密钥管理系统，绝不下发客户端/日志；按官方限制轮换', 'sub 是团队内稳定的主标识；保留 teamId 作用域；不要用邮箱/姓名作为唯一身份键', '姓名/邮箱可能仅首次或缺失、邮箱可能为私密中继；允许用户后续补充资料，不阻断登录', '不把 Apple 授权码/refresh token 当作本地会话；退出/注销/解绑撤销本地会话并按官方 revoke 接口撤销授权', '遵循 Apple 登录按钮与隐私/账号删除政策；不将 Apple 数据用于未授权用途'],
    sources: ['apple-authz', 'apple-token-validation', 'apple-revoke', 'apple-id-token', 'apple-native-auth', 'apple-config', 'apple-credential'],
    unknowns: ['原生 nonce 的精确哈希/比对规则、各平台 SDK 字段行为以 Apple 官方 AuthenticationServices 文档为准', 'client_secret 最长有效期/轮换、refresh_token 有效期按 Apple 官方 Token validation/环境配置页面核对', 'Apple 各平台原生 SDK 的字段可用性（fullName/email 首次返回、凭证状态检查）按实际系统版本与官方文档验证', '非 Apple 平台没有统一官方原生 SDK；使用 Web/REST 流程时须按官方支持的流程与审核要求'],
    adapterSignals: [
      { signal: 'user_cancelled', code: 'AUTH_CANCELLED', note: '用户取消授权界面' },
      { signal: 'nonce_or_aud_or_iss_mismatch', code: 'AUTH_STATE_MISMATCH', note: 'ID token 验证失败' },
      { signal: 'authorization_code_expired_or_reused', code: 'AUTH_CODE_EXCHANGE_FAILED', note: '单次 5 分钟 code 已被消费或过期' },
      { signal: 'invalid_client_secret', code: 'AUTH_CONFIG_INVALID', note: 'Team ID/Key ID/client_id/.p8 配置错误或 secret 过期；仅运维可见细节' },
      { signal: 'invalid_grant_or_token_expired', code: 'AUTH_EXPIRED', note: '换码/刷新失败且不可重试' },
      { signal: 'upstream_unavailable', code: 'AUTH_PROVIDER_UNAVAILABLE', note: 'Apple 授权/验证服务不可用' },
    ],
  },
  {
    id: 'google', kind: 'provider', extension: true, category: 'consumer-idp', name: 'Google 登录（OpenID Connect）', shortName: 'Google',
    aliases: ['google', 'google login', 'google-oidc', 'gmail', '谷歌登录', '谷歌账号登录', 'sign in with google'],
    summary: '使用 Google OpenID Connect：Web 服务端授权码流程或原生 Google Sign-In/Credential Manager 获取 ID token 与服务端授权码；服务端验证 Google 签名、iss、aud、exp、nonce 后用 sub 识别用户。',
    evidenceStatus: 'official-public-docs（Google OpenID Connect / Android Credential Manager） + Design Hub adapter；客户端 SDK 名与版本以官方最新页面为准',
    identity: {
      key: '(provider=google, env, sub) → auth_identity → local account_id；sub 由 Google 签发为用户的稳定标识；不要以邮箱作为唯一身份键。',
      subjectTypes: [
        { type: 'sub', note: 'Google ID token 的用户标识；以 Google 验证后的 ID token claim 为准。' },
        { type: 'email', note: '需检查 email_verified；即使已验证也仅作联系/展示线索，不作为唯一主键或自动合并依据。' },
      ],
      crossApp: '不同 Google OAuth client_id 可能属于不同应用；服务端必须校验 aud 匹配本应用 client_id。本地仍按 provider+env+sub 建唯一身份；不要把 Web/Android/iOS 多个 client 的 token 无校验互认。',
    },
    variants: [
      {
        id: 'web-oidc', name: 'Web 服务端 OpenID Connect 授权码流程', client: 'Web 浏览器 + 服务端；Google 的 OIDC Authorization Code Flow（服务端流程）',
        capability: '浏览器重定向/弹出 Google 账号选择与同意；后端用授权码换 ID token/access token（可选 refresh token），验证 ID token 后登录。',
        entry: { type: 'redirect（OAuth 2.0 / OIDC authorization endpoint）', note: '使用 Google 官方账号授权页，不自建密码表单；redirect_uri 精确匹配已登记 URI。' },
        request: { authorize: ['Google OAuth 2.0 / OIDC authorization endpoint（官方文档；当前为 https://accounts.google.com/o/oauth2/v2/auth，以官方最新 Discovery/文档为准）', 'response_type=code、client_id、redirect_uri（精确）、scope=openid profile email（最小需要，openid 必需）、state（防 CSRF 绑定会话）、nonce（防 ID token 重放）、PKCE 参数（公共客户端推荐/必需场景按官方与 RFC 9700）'], token: ['服务端向 Google token endpoint（当前为 https://oauth2.googleapis.com/token，以官方文档为准）提交 code + client_id/client_secret（或适用客户端认证）+ redirect_uri + code_verifier（如使用 PKCE）'] },
        server: ['验证并一次性消费 state；服务端用 code 换 token；绝不把 client_secret 放在前端', '验证 ID token：使用 Google 公布的公钥/官方验证库验证 JWT 签名，检查 iss（Google 官方 issuer）、aud==当前 client_id、exp/iat、nonce 与本次请求一致；多个 aud 时按官方 azp 规则校验', '读取 sub 作为主身份；如使用 email 需检查 email_verified；不要仅凭前端 JWT payload 或未验证邮箱登录', '需要长期离线访问时才按最小范围申请 offline access；保管 refresh token 于服务端加密存储；退出/解绑按需要 revoke'],
        unknownOrToVerify: ['Google 各语言的官方验证库名称/版本与 JWKS 缓存刷新策略以 Google 官方页面为准', 'refresh_token 过期/撤销策略、测试应用同意屏幕限制与同意屏幕配置以 Google 官方文档为准', '授权码具体 TTL 未在核心 OIDC 文档固定；按一次性短时效处理，遇 invalid_grant 重新授权而不得重放'],
      },
      {
        id: 'native-app-sdk', name: '原生 Google 登录（Android Credential Manager / iOS Google Sign-In SDK）', client: 'Android：Credential Manager 的 Sign in with Google（官方文档）；iOS：官方 Google Sign-In SDK（平台 SDK 类名/配置以官方最新文档为准）',
        capability: '原生 UI 获取 Google ID token 与可选 serverAuthCode；适合移动端；服务端必须验证 ID token 或用 serverAuthCode 换 token，不信任客户端解析结果。',
        entry: { type: 'sdk（平台原生 / Credential Manager）', note: 'Android 推荐使用 Credential Manager；iOS 使用 Google Sign-In SDK；具体 API 名称、最低 OS/SDK 版本与接入步骤以各平台官方文档为准。' },
        request: { native: ['配置 OAuth client（Android 需登记包名 + 签名指纹 SHA-1；iOS 需 client ID、URL Scheme 等；服务端另需对应 Web client ID 验证 aud，具体配置按官方文档）', '请求 Google ID token；若后端需要 Google API 离线访问，另请求一次性 serverAuthCode 交服务端兑换', '在服务端将 ID token 交由官方验证库校验（签名/iss/aud/exp/nonce 等）；客户端不存储任何 client_secret'] },
        server: ['校验 ID token 的签名、iss（Google）、aud（对应平台/服务端期望的 client_id，按官方验证规则）、exp、iat，以及适用时的 nonce 与 azp', '如使用 serverAuthCode：服务端用其向 Google token endpoint 兑换 access token/refresh token；code 单次使用不重放', '以验证后的 sub 为主键；不要把客户端提供的 email/头像作为可信身份', '所有 Google client_secret/refresh token 仅服务端保存；错误按标准 AUTH_* 脱敏输出'],
        unknownOrToVerify: ['Android Credential Manager 当前推荐 API（GetGoogleIdOption/GetCredentialRequest 等）与 Google ID 支持版本、备用凭据提供器行为以官方最新文档为准', 'iOS Google Sign-In SDK 最新版本、配置项与 serverAuthCode 支持情况以 Google 官方文档为准', '不同平台应使用的 client_id/aud 组合与 SHA-1 指纹配置需按 Google Cloud Console 核对'],
      },
    ],
    steps: [
      { actor: '用户', action: '点击 Google 登录入口（Web 按钮或原生 Credential Manager/SDK 界面）', data: '选择 Google 账号；凭证输入在 Google 界面完成', guardrail: '不自建或仿冒 Google 密码页；提供其他登录方式；遵循 Google 品牌规范' },
      { actor: '客户端 / 本地后端', action: 'Web：构造含 state、nonce、PKCE（如适用）的授权请求并重定向；原生：请求 Google ID token / serverAuthCode', data: 'client_id、redirect_uri / 平台配置、scope=openid profile email、state/nonce', guardrail: 'state/nonce 密码学随机、服务端绑定 transaction；redirect_uri 精确白名单；不用隐式流程替代可用的服务端流程' },
      { actor: 'Google', action: '用户认证并同意授权；返回 authorization code（Web）或 ID token/serverAuthCode（原生）', data: 'code（短时效一次性）、ID token JWT（aud/iss/sub/nonce 等）', guardrail: '用户取消/拒绝按标准错误处理；不自动重复拉起' },
      { actor: '本地后端', action: 'Web：校验 state 后服务端换码；原生：使用官方库/公钥验证 ID token，必要时兑换 serverAuthCode', data: 'client_secret（仅服务端）、code+code_verifier、Google token endpoint 响应', guardrail: 'ID token 必须验证签名/iss/aud/exp/nonce；不在客户端存放 client_secret；不信任前端解码 payload' },
      { actor: '本地后端', action: '取验证后的 sub 查/建 auth_identity；仅按需读取已验证 email；处理首次绑定/冲突', data: 'sub、email_verified、最小资料；本地账号/绑定', guardrail: 'email 未验证不得做身份主键或自动合并；冲突走明确选择，禁止静默合并' },
      { actor: '本地后端', action: '签发本地会话；按需加密保存 refresh token 并支持撤销', data: '本地 session；Google token 仅服务端加密存储；退出/解绑按需 revoke', guardrail: '不把 Google access token 当本地会话；日志脱敏；解绑至少保留一种登录方式' },
    ],
    guardrails: ['服务端验证 ID token 的 Google 签名、iss、aud、exp/iat 与 nonce；不得仅凭客户端传来的 email/sub/头像登录', 'Web 服务端流程使用授权码 + state/nonce（公共客户端场景使用 PKCE）；redirect_uri 精确匹配', 'client_secret 与 refresh_token 仅服务端保存；不写入客户端代码、URL、日志或埋点', 'sub 是主键；email 仅在 email_verified 且符合最小化时使用；禁止未验证邮箱自动合并', '原生端不信任客户端解码出的 JWT 内容；由后端使用官方验证库/JWKS 校验', '退出/解绑/注销撤销本地会话并按要求撤销 Google 授权；防止账号枚举；提供替代登录'],
    sources: ['google-oidc', 'google-oidc-ref', 'google-credential-manager', 'oidc-core', 'rfc9700'],
    unknowns: ['Google SDK 各语言/平台的具体类名、版本、最低 OS 与配置以官方最新文档为准', '授权码具体 TTL 未在核心文档固定；按一次性短时效处理并测试 invalid_grant', 'refresh_token 过期/同意屏幕测试模式/应用验证要求以 Google 官方文档为准', '原生平台应使用的 client_id 与 aud 期望值需按 Google Cloud 项目配置与官方验证指南核对'],
    adapterSignals: [
      { signal: 'user_cancelled_or_denied', code: 'AUTH_CANCELLED', note: '用户关闭/拒绝 Google 授权（拒绝用途时可用 AUTH_DENIED）' },
      { signal: 'id_token_iss_aud_nonce_or_expired', code: 'AUTH_STATE_MISMATCH', note: 'Google ID token 验证失败；过期可按策略映射 AUTH_EXPIRED 并由 adapter 记录细节' },
      { signal: 'invalid_grant_or_code_replay', code: 'AUTH_CODE_EXCHANGE_FAILED', note: 'code/serverAuthCode 无效、过期或已使用' },
      { signal: 'invalid_client_or_sdk_misconfigured', code: 'AUTH_CONFIG_INVALID', note: 'client_id/secret/平台配置错误，仅运维可见详情' },
      { signal: 'email_unverified_or_missing_required_claim', code: 'AUTH_IDENTITY_INCOMPLETE', note: '必要的已验证声明缺失；不要据未验证邮箱自动建绑' },
      { signal: 'upstream_unavailable', code: 'AUTH_PROVIDER_UNAVAILABLE', note: 'Google 授权/验证服务不可用' },
    ],
  },
  {
    id: 'enterprise-sso', kind: 'provider', extension: true, category: 'enterprise-sso', name: '企业单点登录（Enterprise SSO：OIDC / SAML 2.0）', shortName: 'Enterprise SSO',
    aliases: ['enterprise-sso', 'sso', '企业sso', '企业单点登录', '单点登录', '企业登录', 'oidc', 'saml', 'saml2', 'okta', 'azure ad', 'entra', 'adfs'],
    summary: '按租户配置的企业身份提供方接入：支持 OIDC Authorization Code + PKCE（含 Discovery）与 SAML 2.0 SP-initiated Web Browser SSO；通过租户发现/管理员预配定位 IdP，严格校验 issuer/签名/受众/重放，以租户作用域身份解析账号。',
    evidenceStatus: 'official-standards（OpenID Connect Core/Discovery、RFC 7636、RFC 9700、OASIS SAML 2.0 Core/Profiles/Bindings） + Design Hub adapter；不绑定特定 IdP 厂商端点',
    identity: {
      key: 'OIDC: (provider=enterprise-sso, env, tenantId, issuer, "sub", sub) → auth_identity；SAML: (provider=enterprise-sso, env, tenantId, idpEntityId, "NameID", nameIdFormat, nameIdValue) → auth_identity → local account_id。',
      subjectTypes: [
        { type: 'oidc (iss, sub)', note: '优先使用 issuer + sub（sub 在 issuer 内唯一且不复用）；含 pairwise sub 时按 issuer+sub 保持稳定。' },
        { type: 'saml NameID', note: '使用 IdP entityID + NameID Format + NameID 值；持久标识符（persistent）不依赖邮箱；transient 标识不能作为长期账号主键。' },
        { type: 'email/UPN/attributes', note: '仅作租户发现线索、显示或管理员策略下的待验证属性；未经 IdP 签名验证与本地策略不得作为唯一身份或自动合并依据。' },
      ],
      crossApp: '企业身份属于特定租户/IdP issuer 作用域：同一邮箱在不同企业或消费者账号中不得自动合并；同一 OIDC sub 仅在相同 issuer 下有效；SAML NameID 必须带 IdP entityID 与 NameID 格式作用域。',
    },
    variants: [
      {
        id: 'oidc-pkce', name: '企业 OIDC Authorization Code + PKCE（含 Discovery）', client: 'Web/桌面/移动客户端 + 服务端 RP；通过 IdP Discovery 或管理员静态配置的 issuer/endpoints',
        capability: 'OIDC 授权码流程 + PKCE；state 防 CSRF、nonce 防 ID token 重放；ID token 使用租户 IdP 的 JWKS 验证，支持 MFA 由 IdP 强制执行。',
        entry: { type: 'redirect（OIDC authorization endpoint，按租户 metadata）', note: '端点和密钥来自租户 issuer 的 Discovery（/.well-known/openid-configuration）或管理员预配；绝不接受用户任意 URL 作为 issuer。' },
        request: { discovery: ['由管理员登记的 issuer 构造 Discovery URL（/.well-known/openid-configuration）；校验 issuer 精确匹配、HTTPS，限制可配置域/SSRF，缓存但设刷新周期', '从 metadata 获取 authorization_endpoint、token_endpoint、jwks_uri 等'], authorize: ['response_type=code、client_id、redirect_uri（精确白名单）、scope=openid（按需 profile/email，最小化）、state、nonce、code_challenge + code_challenge_method=S256（PKCE，按 RFC 7636）'], token: ['服务端向租户 token_endpoint 提交 code + redirect_uri + client_id + code_verifier；客户端认证方式按 IdP 注册（client_secret/private_key_jwt 等），凭证仅服务端'] },
        server: ['验证并消费 state/transaction，校验 redirect_uri 与租户配置；服务端立即换码，不重放 code', '使用租户 issuer 对应 JWKS 验证 ID token 签名；严格校验 iss==配置 issuer、aud 包含 client_id、exp/iat（允许少量时钟偏差）、nonce 匹配；多 aud 按 OIDC 规则校验 azp', '按 issuer+sub 查/建身份；仅按已验证 claim 和租户策略读取 email/组/属性；JIT 开通需管理员策略', '将 MFA/ACR/AMR 或 IdP 声明按租户策略映射为登录保证级别；会话仍由本系统签发'],
        unknownOrToVerify: ['不同企业 IdP（如 Microsoft Entra ID、Okta 等）的客户端认证方法、token 响应与声明映射需按各 IdP 官方文档与租户实际配置核对', 'RFC 7636 PKCE 在特定 IdP 的支持/强制范围；Discovery 元数据缓存与密钥轮换策略', '组/角色/ACR/AMR 声明名称因 IdP 而异，需管理员映射；不假设统一格式'],
      },
      {
        id: 'saml2-websso', name: 'SAML 2.0 SP-Initiated Web Browser SSO', client: '浏览器 + 企业 SP（本系统）+ 租户 IdP；HTTP-Redirect 或 HTTP-POST binding 发送 AuthnRequest，HTTP-POST binding 返回 Response 到 ACS',
        capability: 'SP-initiated SAML 2.0 Web Browser SSO；IdP 签名断言/响应；属性与 NameID 由管理员配置；可选 SLO 按 IdP 支持。',
        entry: { type: 'web-browser-sso（HTTP-Redirect / HTTP-POST）', note: '不使用 OIDC code/token 端点；SP 元数据（EntityID、ACS URL）需与企业 IdP 管理员交换/登记。' },
        request: { authnRequest: ['生成 AuthnRequest（唯一 ID、IssueInstant、Issuer、AssertionConsumerServiceURL、ProtocolBinding、可选 NameIDPolicy/ForceAuthn）', '通过 HTTP-Redirect（DEFLATE+Base64+URL encode，签名可选）或 HTTP-POST binding 发送到租户 IdP SSO endpoint；RelayState 绑定本地 transaction 与返回路径'], response: ['IdP 通过浏览器自动提交 HTTP-POST 到 SP ACS URL，包含 SAML Response 与 RelayState', '服务端解析并验证 Response/Assertion；失败返回标准 AUTH_*，不展示 XML/内部细节'] },
        server: ['校验 RelayState 对应的 transaction/浏览器绑定；验证 Response 及/或 Assertion 的数字签名（白名单算法、预配置 IdP 签名证书，支持轮换；防 XML 签名包装/重复 ID）', '验证 Issuer==租户 IdP entityID、Destination/Recipient==ACS URL、Audience 包含 SP EntityID、InResponseTo==原 AuthnRequest ID（SP-initiated 必须）、SubjectConfirmationData 的 Recipient/NotOnOrAfter/InResponseTo、Conditions NotBefore/NotOnOrAfter（允许少量时钟偏差）', '防重放：按 Assertion ID（及必要时的 Response ID/InResponseTo）一次性消费并设 TTL 缓存；过期/重放拒绝', '从验证后的 NameID 提取身份：idpEntityId + NameID Format + NameID 值；按租户映射/管理员 JIT 策略开通；属性需在签名保护的断言内', '建立自有会话；SLO 按 IdP 支持配置，不假定所有 IdP 支持 Back-Channel/前端 SLO'],
        unknownOrToVerify: ['SAML 各 IdP 的签名位置（Response vs Assertion）、签名/摘要算法、NameID 格式、加密断言/证书轮换与时钟偏差要求不同，必须按租户 IdP metadata 与官方文档核对', 'SP 元数据生成（EntityID/ACS/SLO URL）与 IdP 管理员登记流程、SLO 支持程度因厂商而异', '组/角色属性命名、JIT 与 SCIM 供应策略需按租户管理员配置；不在通用模板断言具体厂商字段'],
      },
    ],
    steps: [
      { actor: '用户', action: '输入企业邮箱/企业代码或选择已配置企业入口（租户发现）', data: '仅域名/企业代码作为路由提示，不做身份认证；对应管理员配置的 IdP/协议', guardrail: '不把用户输入直接作为跳转 URL；统一提示防租户/账号枚举；不泄露某企业是否开通；始终提供其他登录方式' },
      { actor: '本地后端', action: '定位租户配置，创建一次性 transaction，构造 OIDC 授权请求或 SAML AuthnRequest', data: 'tenantId、issuer/IdP entityID、state/nonce 或 AuthnRequest ID/RelayState、redirect_uri/ACS 白名单', guardrail: '只使用管理员登记/Discovery 白名单的 IdP；state/RelayState 绑定会话与 transaction；禁止开放重定向' },
      { actor: '用户 ↔ 企业 IdP', action: '企业 IdP 完成认证及策略要求（MFA、设备合规、条件访问等）；可能返回错误或取消', data: '认证上下文/ACR/AMR 或 AuthnContext；用户身份由 IdP 确认', guardrail: '应用不收集企业密码、不绕过 IdP MFA/条件访问；取消/失败提供替代方式并记录脱敏原因' },
      { actor: '本地后端', action: 'OIDC：校验 state，服务端用 code+PKCE 换 token 并用租户 JWKS 验证 ID token；SAML：校验 RelayState、签名、Issuer/Audience/InResponseTo/时间条件并防重放', data: 'OIDC：ID token/access token（若需要）；SAML：签名保护的 Response/Assertion/NameID', guardrail: '严格按 issuer/IdP 作用域校验；任何签名/受众/挑战/时间/重放失败拒绝登录并记脱敏安全事件' },
      { actor: '本地后端', action: '按作用域身份键查/建 auth_identity；执行租户 JIT/预配/角色映射策略', data: 'OIDC iss+sub；SAML idpEntityID+NameFormat+NameID；签名保护属性', guardrail: '仅凭未验证邮箱不得自动关联/合并个人账号；JIT 仅在管理员策略允许时创建最小权限账号；无匹配按绑定/邀请流程' },
      { actor: '本地后端', action: '签发自有本地会话；注销/解绑时撤销本地会话并按 IdP 能力执行 SLO/撤销', data: 'session、会话索引（如适用）；审计事件', guardrail: '本地会话独立于 IdP 会话；解绑至少保留一种方式；管理员禁用/离职回收按租户策略处理' },
    ],
    guardrails: ['所有 OIDC issuer/JWKS/端点与 SAML IdP entityID/签名证书只来自管理员登记或受控 Discovery，禁止用户控制 issuer 或开放重定向', 'OIDC 必须验证 state、nonce、issuer、audience、签名与 exp；SAML 必须验证签名、Issuer、Audience、Destination/Recipient、InResponseTo、时间条件并防 XML 签名包装', '一次性消费 code/transaction 并记录断言重放缓存；验证失败统一标准错误，日志不回显 token/断言/敏感属性', '身份键保留租户与 issuer/IdP 作用域；邮箱/UPN/属性仅作已签名线索，不允许自动合并企业身份与消费者账号', 'IdP 管理员可配置 MFA/条件访问；应用按 ACR/AMR/AuthnContext 及租户策略映射保证级别，不静默降级', 'JIT 开通/角色映射/SCIM 预配必须显式策略与最小权限；离职/禁用回收会话；始终保留本地管理员恢复或其他登录方式', '证书/密钥轮换和时钟偏差有监控与告警；不同租户之间不共享签名信任或密钥缓存'],
    sources: ['oidc-core', 'oidc-discovery', 'rfc7636', 'rfc9700', 'saml-core', 'saml-profiles', 'saml-bindings'],
    unknowns: ['具体企业 IdP 的端点、客户端认证方式、声明/属性名称、NameID 格式与证书轮换方式以租户实际 metadata 与厂商官方文档为准', 'OIDC Discovery 动态拉取/缓存策略与 SSRF 防护实现由各平台工程决定；不能假定所有企业提供 Discovery', 'SAML 单点注销（SLO）与前端/后端通道支持各异；Back-Channel 日志/证书配置以 IdP 为准', 'SCIM/JIT/组角色映射、条件访问与 ACR/AMR 语义需按租户策略核对，不在通用模板中假定', 'OASIS SAML 2.0 官方规范为 PDF；本次仅引用官方规范入口，具体条款以官方原件为准'],
    adapterSignals: [
      { signal: 'unknown_tenant_or_idp_unavailable', code: 'AUTH_PROVIDER_UNAVAILABLE', note: '域名未匹配已配置 IdP 或 IdP 不可达；统一提示防枚举' },
      { signal: 'oidc_state_nonce_iss_aud_mismatch_or_invalid_signature', code: 'AUTH_STATE_MISMATCH', note: 'OIDC 请求/ID token 验证失败' },
      { signal: 'saml_invalid_signature_or_wrapping_or_audience_or_inresponseto', code: 'AUTH_STATE_MISMATCH', note: 'SAML 签名/受众/InResponseTo/Destination 验证失败' },
      { signal: 'oidc_or_saml_expired', code: 'AUTH_EXPIRED', note: 'code/transaction/断言时间条件过期' },
      { signal: 'saml_assertion_replay_or_oidc_code_reuse', code: 'AUTH_TRANSACTION_CONSUMED', note: '重放检测命中' },
      { signal: 'invalid_tenant_configuration_or_cert', code: 'AUTH_CONFIG_INVALID', note: '租户 IdP 配置/证书/客户端认证错误；运维告警，不泄露细节' },
      { signal: 'unverified_email_no_auto_link', code: 'AUTH_IDENTITY_CONFLICT', note: '邮箱命中已有账号但无显式绑定或 JIT 策略不允许自动关联' },
      { signal: 'no_local_binding_jit_disabled', code: 'AUTH_BINDING_REQUIRED', note: '租户未启用 JIT 且无绑定，按管理员预配/邀请/绑定流程' },
    ],
  },
]

/** Extension Provider capability declarations compatible with AuthProviderAdapter v1.0.0. */
export const AUTH_P2_PROVIDER_CAPABILITIES = [
  {
    provider: 'passkey', name: '通行密钥登录（Passkey / WebAuthn）', contractVersion: '1.0.0', evidenceStatus: 'official-standards + Design Hub adapter；不提供统一 OAuth 端点',
    variants: [
      { id: 'platform-authenticator', entryType: 'web-authn-api（浏览器 WebAuthn / 平台原生 Passkey API）', scopes: ['publicKey（WebAuthn 协议；非 OAuth scope）'], codeTTL: 'N/A — 一次性 challenge TTL 由服务端策略配置（非 OAuth code）；challenge 消费即失效', supportsState: 'challenge bound to server transaction（非 OAuth state）', supportsRefresh: 'false / N/A（无 OAuth token；会话由 RP 自有签发）', supportsRevoke: 'false / N/A（在 RP 侧吊销/删除凭证绑定；不等于从平台同步账号中删除）', requiresInstalledApp: 'false（浏览器或平台内置认证器）；原生 App 需按平台 API 支持', subjectTypes: ['credentialId（RP 作用域）', 'userHandle（RP 作用域，可选）'], notes: ['公钥/计数器/BE/BS 保存于服务端；私钥与生物特征不离开认证器', 'signCount 仅风险信号，同步 Passkey 可为 0'], unknowns: ['WebAuthn L2/L3 与平台原生 API 版本差异', '条件 UI/相关 origin/同步 Passkey 行为依浏览器/OS 版本', '企业证明（attestation）策略需按合规单独定义'] },
      { id: 'cross-device-hybrid', entryType: 'web-authn-api（hybrid transport / 另一设备认证器）', scopes: ['publicKey（WebAuthn 协议；非 OAuth scope）'], codeTTL: 'N/A — 服务端 challenge TTL + 浏览器/平台混合传输超时（后者由客户端控制）', supportsState: 'challenge bound to server transaction（非 OAuth state）', supportsRefresh: 'false / N/A', supportsRevoke: 'false / N/A（RP 侧删除凭证绑定）', requiresInstalledApp: 'platform-dependent（需另一设备已启用平台通行密钥且浏览器支持 hybrid；不要求登录设备安装同一 App）', subjectTypes: ['credentialId（RP 作用域）', 'userHandle（RP 作用域，可选）'], notes: ['二维码/蓝牙接近校验由浏览器/OS 实现；RP 不依赖具体二维码格式', '服务端验证规则与 platform-authenticator 完全一致'], unknowns: ['浏览器/OS 的 hybrid 支持范围与蓝牙/近距离要求', '无发现凭证时是否允许混合传输及认证器端二维码有效期', '另一设备显示账号名/头像的隐私行为因平台而异'] },
    ],
    signals: [
      { rawSignal: 'challenge_expired', code: 'AUTH_EXPIRED' }, { rawSignal: 'challenge_or_origin_or_rpid_mismatch', code: 'AUTH_STATE_MISMATCH' }, { rawSignal: 'signature_invalid', code: 'AUTH_STATE_MISMATCH' }, { rawSignal: 'assertion_replayed', code: 'AUTH_TRANSACTION_CONSUMED' }, { rawSignal: 'user_cancelled_or_timed_out', code: 'AUTH_CANCELLED' }, { rawSignal: 'no_credential_or_authenticator_unavailable', code: 'AUTH_PROVIDER_UNAVAILABLE' }, { rawSignal: 'uv_required_but_failed', code: 'AUTH_RISK_CHALLENGE_REQUIRED' }, { rawSignal: 'sign_count_anomaly', code: 'AUTH_RISK_CHALLENGE_REQUIRED' },
    ],
    sharedUnknowns: ['认证器/平台差异（同步凭证、硬件密钥、混合传输）导致 signCount/BE/BS 不同；不可假定固定行为', 'RP ID 必须是有效域/精确配置；本地开发与生产 origin/rpId 隔离', '跨设备与备份策略依平台生态，不保证由本系统直接备份'],
  },
  {
    provider: 'apple', name: 'Sign in with Apple', contractVersion: '1.0.0', evidenceStatus: 'official-public-docs + Design Hub adapter；原生 nonce/平台字段与 token 生命周期按 Apple 最新文档复核',
    variants: [
      { id: 'native-app-sdk', entryType: 'sdk（AuthenticationServices / ASAuthorizationAppleIDProvider）', scopes: ['fullName', 'email（按最小需要）'], codeTTL: '5 分钟，单次使用（Apple REST 文档对 authorization code 的说明；原生换取同样应视一次性短时效）', supportsState: 'sdk-dependent（原生用 nonce/请求绑定；不假设 OAuth state；adapter 仍需绑定服务端 transaction）', supportsRefresh: 'true（按 Apple token validation 响应包含 refresh_token；时长/轮换以官方文档为准）', supportsRevoke: 'true（POST https://appleid.apple.com/auth/revoke，需 refresh/access token）', requiresInstalledApp: 'false（Apple 平台系统能力，无需额外安装 Apple App；非 Apple 平台应使用 Web/REST 流程）', subjectTypes: ['sub（同一开发团队内稳定）', 'email（可选；可能为私密中继且非每次返回）'], notes: ['使用 ASAuthorizationAppleIDCredential；name/email 可能仅首次提供', 'client_secret 为 ES256 JWT，.p8 私钥仅在服务端'], unknowns: ['原生 nonce 编码/哈希比对规则按官方 ASAuthorizationOpenIDRequest.nonce 文档', 'refresh_token 有效期、client_secret 过期/轮换与各平台 SDK 字段差异', '非 Apple 平台官方支持路径需按 Apple 文档评估'] },
      { id: 'web-redirect', entryType: 'redirect（https://appleid.apple.com/auth/authorize → POST /auth/token）', scopes: ['name', 'email（按需）'], codeTTL: '5 分钟，单次使用（Apple REST 文档）', supportsState: 'yes/建议（state 绑定事务；nonce 绑定 ID token；Apple 对 state 的具体规则按 REST 文档）', supportsRefresh: 'true（token endpoint 返回 refresh_token，按官方 token validation 响应）', supportsRevoke: 'true（POST https://appleid.apple.com/auth/revoke）', requiresInstalledApp: 'false（浏览器 Web 流程）', subjectTypes: ['sub（同一开发团队内稳定）', 'email（可能为 @privaterelay.appleid.com 中继）'], notes: ['client_secret 由 Team ID/Key ID/Service ID/.p8 签发 ES256 JWT，仅服务端', 'Token 验证：Apple 公钥、iss、aud、exp、nonce；id_token 的 sub 团队内稳定'], unknowns: ['response_mode 支持/推荐值与 Sign in with Apple JS 配置按官方最新文档', 'client_secret 最长有效期/轮换与 refresh token 生命周期', '私密中继邮箱行为与是否仅首次返回姓名/邮箱以实际 Apple 响应与官方文档为准'] },
    ],
    signals: [{ rawSignal: 'user_cancelled', code: 'AUTH_CANCELLED' }, { rawSignal: 'nonce_or_aud_or_iss_mismatch', code: 'AUTH_STATE_MISMATCH' }, { rawSignal: 'authorization_code_expired_or_reused', code: 'AUTH_CODE_EXCHANGE_FAILED' }, { rawSignal: 'invalid_client_secret', code: 'AUTH_CONFIG_INVALID' }, { rawSignal: 'invalid_grant_or_token_expired', code: 'AUTH_EXPIRED' }, { rawSignal: 'upstream_unavailable', code: 'AUTH_PROVIDER_UNAVAILABLE' }],
    sharedUnknowns: ['sub 在开发团队内跨 App 稳定，但不同开发团队/Apple 账号之间不可假定相同；本地保留 teamId 作用域', 'Apple 授权码官方 REST 文档为 5 分钟单次使用；实际错误码/响应需以 Apple 返回为准', 'Email/姓名可能缺失、仅首次提供或为中继地址；不得作为唯一身份键'],
  },
  {
    provider: 'google', name: 'Google 登录（OpenID Connect）', contractVersion: '1.0.0', evidenceStatus: 'official-public-docs + Design Hub adapter；SDK 平台类名/版本与 token TTL 需按官方最新页面复核',
    variants: [
      { id: 'web-oidc', entryType: 'redirect（OIDC Authorization Code Flow）', scopes: ['openid', 'profile', 'email（按最小需要）'], codeTTL: 'to_verify（授权码单次使用短时效；核心文档未固定秒数，按 Google 实际响应并禁止重放）', supportsState: 'yes（state 绑定会话；nonce 绑定 ID token）', supportsRefresh: 'true（授权码流程可获得 refresh_token；按 Google OIDC 文档与用户授权/范围）', supportsRevoke: 'true（按 Google OAuth 2.0 token revocation 官方文档）', requiresInstalledApp: 'false（Web 浏览器）', subjectTypes: ['sub（验证后的 ID token claim）', 'email（需 email_verified，非主键）'], notes: ['issuer/认证端点/token 端点/公钥均按 Google 官方 OIDC 文档与 Discovery', 'PKCE 适用于公共客户端；client_secret 仅服务端'], unknowns: ['授权码精确 TTL 与 refresh_token 过期/撤销策略以官方最新文档为准', 'Google 官方验证库/JWKS 缓存刷新策略与版本', '应用同意屏幕/测试用户/验证要求依 Google Cloud 项目政策'] },
      { id: 'native-app-sdk', entryType: 'sdk（Android Credential Manager Sign in with Google / iOS Google Sign-In SDK）', scopes: ['openid', 'profile', 'email（按最小需要）'], codeTTL: 'to_verify（ID token 短时效；serverAuthCode 单次使用，精确 TTL 按 Google 官方文档与响应）', supportsState: 'sdk/adapter transaction（原生 SDK 交互；服务端必须校验 ID token 的 nonce/aud/iss 等）', supportsRefresh: 'to_verify（申请 serverAuthCode/offline access 时服务端兑换可能得到 refresh_token；按 Google 官方文档与平台支持）', supportsRevoke: 'true（服务端按 Google OAuth 文档撤销 token）', requiresInstalledApp: 'platform-dependent（Android/iOS 原生 SDK/Credential Manager；具体最低版本与 API 按官方文档）', subjectTypes: ['sub（验证后的 ID token claim）', 'email（需 email_verified，非主键）'], notes: ['Android 推荐 Credential Manager；iOS 使用 Google Sign-In SDK（按官方最新文档）', '客户端只负责获取 token/serverAuthCode；服务端负责验证签名、aud、iss、exp、nonce'], unknowns: ['Android Credential Manager 当前 API（GetGoogleIdOption/GetCredentialRequest 等）与支持版本', 'iOS Google Sign-In SDK 最新版本/配置与 serverAuthCode 获取方式', '各平台对应的 client_id/aud 期望、SHA-1 指纹与 Web client ID 配置以 Google Cloud 与官方验证指南为准'] },
    ],
    signals: [{ rawSignal: 'user_cancelled_or_denied', code: 'AUTH_CANCELLED' }, { rawSignal: 'id_token_iss_aud_nonce_or_expired', code: 'AUTH_STATE_MISMATCH' }, { rawSignal: 'invalid_grant_or_code_replay', code: 'AUTH_CODE_EXCHANGE_FAILED' }, { rawSignal: 'invalid_client_or_sdk_misconfigured', code: 'AUTH_CONFIG_INVALID' }, { rawSignal: 'email_unverified_or_missing_required_claim', code: 'AUTH_IDENTITY_INCOMPLETE' }, { rawSignal: 'upstream_unavailable', code: 'AUTH_PROVIDER_UNAVAILABLE' }],
    sharedUnknowns: ['Google ID token 验证必须由服务端使用官方公钥/验证库执行，不信任客户端解码结果', 'Web/Android/iOS 不同 OAuth client_id 的 aud 期望与 Web client ID 关系需按 Google 官方文档配置', 'email_verified 为 false/未返回时不得用邮箱自动建绑或合并'],
  },
  {
    provider: 'enterprise-sso', name: '企业单点登录（Enterprise SSO：OIDC / SAML 2.0）', contractVersion: '1.0.0', evidenceStatus: 'official-standards + Design Hub adapter；具体 IdP 端点、属性、NameID 格式、证书与 SLO 能力按租户 metadata 与厂商文档复核',
    variants: [
      { id: 'oidc-pkce', entryType: 'redirect（OIDC Authorization Code + PKCE，端点来自租户 Discovery/管理员配置）', scopes: ['openid', 'profile / email（可选，最小化）'], codeTTL: 'to_verify（授权码一次性短时效；按各 IdP 文档与实际响应，不复用）', supportsState: 'yes（state 防 CSRF；nonce 绑定 ID token）', supportsRefresh: 'to_verify（按租户 IdP token 响应与管理员配置；非所有流程都需要）', supportsRevoke: 'to_verify（按租户 IdP 的 revocation/会话管理能力与官方文档）', requiresInstalledApp: 'false（浏览器 + 服务端 RP）', subjectTypes: ['(iss, sub)（issuer 作用域内唯一）', 'email/组属性（仅签名保护的已配置声明，按租户策略）'], notes: ['Discovery/JWKS/端点只来自受控 issuer 白名单，防 SSRF/开放重定向', 'PKCE 按 RFC 7636；客户端认证方式按 IdP 注册（client_secret/private_key_jwt 等，仅服务端）'], unknowns: ['各企业 IdP（Entra ID/Okta/ADFS 等）的端点、客户端认证与声明映射差异', 'PKCE 支持范围、Discovery 缓存/密钥轮换与时钟偏差', '组/角色/ACR/AMR 声明名称与保证级别映射按 IdP 与租户策略核对'] },
      { id: 'saml2-websso', entryType: 'web-browser-sso（SP-initiated SAML 2.0 Web Browser SSO；AuthnRequest + HTTP-POST Response）', scopes: ['SAML 属性/NameID（按租户 IdP 与 SP 约定；非 OAuth scope）'], codeTTL: 'N/A — AuthnRequest/RelayState transaction 与断言 Conditions/SubjectConfirmationData 时效由 SP/IdP 配置；一次性消费并防重放', supportsState: 'True（RelayState + InResponseTo 绑定 transaction；禁止 open redirect）', supportsRefresh: 'false（SAML Web SSO 以断言建立会话，不提供 OAuth refresh_token；长期会话由 SP 策略）', supportsRevoke: 'to_verify（SLO 支持因 IdP 而异；本地会话撤销始终由 SP 负责）', requiresInstalledApp: 'false（企业浏览器 + SP 服务端）', subjectTypes: ['(idpEntityId, NameIDFormat, NameID)', '组/角色属性（仅签名保护的 Assertion 属性，按管理员映射）'], notes: ['验证原始 XML 签名、证书/算法白名单、Issuer/Audience/Destination/Recipient/InResponseTo/时间条件，防签名包装与重放', 'NameID transient 不适合作为长期主键；使用持久格式/实际值 + IdP 作用域'], unknowns: ['各 IdP 的签名位置（Response/Assertion）、签名/摘要算法、加密断言与证书轮换流程', 'NameID 格式/持久性与属性命名、组映射、JIT/SCIM 策略按租户 IdP 实际配置', 'SLO 支持与绑定方式（前端/后端通道）因 IdP 不同；OASIS 规范为 PDF 本次引用官方入口'] },
    ],
    signals: [{ rawSignal: 'unknown_tenant_or_idp_unavailable', code: 'AUTH_PROVIDER_UNAVAILABLE' }, { rawSignal: 'oidc_state_nonce_iss_aud_mismatch_or_invalid_signature', code: 'AUTH_STATE_MISMATCH' }, { rawSignal: 'saml_invalid_signature_or_wrapping_or_audience_or_inresponseto', code: 'AUTH_STATE_MISMATCH' }, { rawSignal: 'oidc_or_saml_expired', code: 'AUTH_EXPIRED' }, { rawSignal: 'saml_assertion_replay_or_oidc_code_reuse', code: 'AUTH_TRANSACTION_CONSUMED' }, { rawSignal: 'invalid_tenant_configuration_or_cert', code: 'AUTH_CONFIG_INVALID' }, { rawSignal: 'unverified_email_no_auto_link', code: 'AUTH_IDENTITY_CONFLICT' }, { rawSignal: 'no_local_binding_jit_disabled', code: 'AUTH_BINDING_REQUIRED' }],
    sharedUnknowns: ['租户域名只是发现提示，不是身份；身份键必须是 (iss, sub) 或 (idpEntityId, NameFormat, NameID)', '不同租户/IdP 的签名证书、算法、NameID 格式与属性不同，禁止共享信任或自动邮箱合并', 'Discovery 抓取、SAML XML 解析与签名验证必须使用经过审计的库并防止 SSRF/XXE/签名包装'],
  },
]

export const AUTH_P2_BY_ID = new Map(MOBILE_AUTH_P2_FLOWS.map((flow) => [flow.id, flow]))
export const AUTH_P2_CAP_BY_PROVIDER = new Map(AUTH_P2_PROVIDER_CAPABILITIES.map((cap) => [cap.provider, cap]))
export { sourceRefs as resolveP2Sources }
