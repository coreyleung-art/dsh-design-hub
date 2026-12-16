/**
 * P2 provider extension standard parts: list/detail/render/validation helpers.
 * Four extension providers (passkey, apple, google, enterprise-sso), 8 variants.
 * These are Design Hub adapter + official-source templates that implement the same
 * AuthProviderAdapter contract, AuthErrorTaxonomy codes, and compose with the
 * existing P0/P1 standard components — no new page template or state machine is required.
 */
import { AUTH_ERROR_TAXONOMY, AUTH_CONTRACTS_VERSION } from './mobile-auth-contracts.js'
import {
  MOBILE_AUTH_P2_PACK_VERSION, MOBILE_AUTH_P2_CAPTURED_AT, MOBILE_AUTH_P2_SOURCES,
  AUTH_P2_EXTENSION_CATEGORIES, AUTH_P2_EXTENSION_CONFORMANCE_CASES, MOBILE_AUTH_P2_FLOWS,
  AUTH_P2_PROVIDER_CAPABILITIES, AUTH_P2_BY_ID, AUTH_P2_CAP_BY_PROVIDER, resolveP2Sources,
} from './mobile-auth-p2-data.js'

export const AUTH_P2_PROVIDER_IDS = ['passkey', 'apple', 'google', 'enterprise-sso']
export const AUTH_P2_PROVIDER_COUNT = MOBILE_AUTH_P2_FLOWS.length
export const AUTH_P2_VARIANT_COUNT = MOBILE_AUTH_P2_FLOWS.reduce((sum, flow) => sum + flow.variants.length, 0)
const P2_CATEGORY_BY_ID = new Map(AUTH_P2_EXTENSION_CATEGORIES.map((category) => [category.id, category]))
const ERROR_CODES = new Set(AUTH_ERROR_TAXONOMY.map((item) => item.code))
const ALIASES = new Map()
for (const flow of MOBILE_AUTH_P2_FLOWS) { ALIASES.set(flow.id.toLowerCase(), flow.id); for (const alias of flow.aliases) ALIASES.set(String(alias).toLowerCase(), flow.id) }

const ADAPTER_METHOD_MAPPING = {
  passkey: {
    buildAuthorizeRequest: '返回 kind="web-authn-api" 的公开选项（不是 URL/SDK 跳转）：服务端生成一次性 challenge、rpId、timeout、userVerification、allowCredentials/authenticatorSelection；原生平台需映射到平台 API 参数，客户端无法提供私钥。',
    exchangeCode: '本协议没有 OAuth code；由服务端 verifyAssertion/verifyRegistration 验证 clientDataJSON/authenticatorData/签名/RP ID/origin 后产出 rawIdentity={credentialId, userHandle?, credentialPublicKey?, flags:{UP,UV,BE,BS}, signCount}；注册时保存公钥与凭证元数据。失败按 mapError 返回标准码。',
    normalizeIdentity: '输出 {provider:"passkey", env, rpId, credentialId, subjectType:"credentialId", value, userHandle?, displayHint?}；不把 userHandle/credentialId 当 bearer 凭据；不跨 RP ID 匹配。',
    mapError: '根据验证阶段与上下文把 challenge_expired/challenge_or_origin_or_rpid_mismatch/signature_invalid/assertion_replayed/user_cancelled_or_timed_out/no_credential_or_authenticator_unavailable/uv_required_but_failed 等映射为 AUTH_*；不可直接把原始 DOMException 细节当标准码或泄露内部验证原因。',
  },
  apple: {
    buildAuthorizeRequest: '原生返回 kind="sdk"（AuthenticationServices 请求描述与 nonce），Web 返回 kind="redirect" 的 https://appleid.apple.com/auth/authorize URL（含 client_id、redirect_uri、scope、state/nonce、response_mode）；绝不放入 .p8 私钥或 client_secret。',
    exchangeCode: '仅服务端：用一次性 authorizationCode（官方 REST 文档 5 分钟有效）与 ES256 client_secret JWT 调 https://appleid.apple.com/auth/token；用 Apple 公钥验证 identityToken 的签名/iss/aud/exp/nonce；返回规范化身份与仅服务端的 refresh token 引用。',
    normalizeIdentity: '输出 {provider:"apple", env, teamId, subjectType:"sub", value:sub, aud, email?, emailIsPrivateRelay?, displayHint?}；sub 在同一开发团队稳定，保留 teamId 作用域；姓名/邮箱只作可选资料，不作为主键。',
    mapError: '把 user_cancelled/nonce_or_aud_or_iss_mismatch/authorization_code_expired_or_reused/invalid_client_secret/invalid_grant_or_token_expired/upstream_unavailable 等映射到 AUTH_*；不得记录 code、id_token 或 .p8/client_secret。',
  },
  google: {
    buildAuthorizeRequest: 'Web 返回 kind="redirect" 的 Google OIDC 授权 URL（client_id、redirect_uri、response_type=code、scope=openid profile email、state、nonce、PKCE 参数）；原生返回 kind="sdk" 的 Google Sign-In/Credential Manager 请求描述（按平台官方文档）。secret 不入客户端。',
    exchangeCode: 'Web：服务端校验 state 后用 code+redirect_uri+client_secret（或适用客户端认证）+code_verifier 调 Google token endpoint；原生：服务端用 Google 官方验证库/公钥验证 ID token（或兑换 serverAuthCode）；校验 iss/aud/exp/iat/nonce；返回身份与服务端 token 引用。',
    normalizeIdentity: '输出 {provider:"google", env, subjectType:"sub", value:sub, aud, email?, emailVerified?, displayHint?}；只信任服务端验证后的 ID token claims；未验证 email 不用于自动关联。',
    mapError: '把 user_cancelled_or_denied/id_token_iss_aud_nonce_or_expired/invalid_grant_or_code_replay/invalid_client_or_sdk_misconfigured/email_unverified_or_missing_required_claim/upstream_unavailable 等映射到 AUTH_*；不得输出原始 token 或 Google 错误详情中的敏感值。',
  },
  'enterprise-sso': {
    buildAuthorizeRequest: '先校验租户发现/管理员配置与域白名单：OIDC 返回 kind="redirect" 授权 URL（含 state、nonce、PKCE code_challenge）；SAML 返回 kind="web-browser-sso" AuthnRequest 描述（RelayState 绑定本地 transaction 与返回路径）。绝不把用户输入直接当跳转目标。',
    exchangeCode: 'OIDC：校验 issuer/Discovery 白名单后在服务端换码并用该租户 issuer 的 JWKS 验证 ID token；SAML：验证 Response/Assertion 签名/证书、Issuer/Audience/Destination/Recipient/InResponseTo/时间条件、防签名包装与断言重放后返回 rawIdentity；不重放 code/断言。',
    normalizeIdentity: 'OIDC 输出 {provider:"enterprise-sso", env, tenantId, issuer, subjectType:"sub", value:sub, ...}；SAML 输出 {provider:"enterprise-sso", env, tenantId, idpEntityId, subjectType:"nameid", nameIdFormat, value:nameIdValue, ...}；仅使用签名保护的已配置属性，禁止仅按邮箱自动关联。',
    mapError: '把 unknown_tenant_or_idp_unavailable/oidc_state_nonce_iss_aud_mismatch_or_invalid_signature/saml_invalid_signature_or_wrapping_or_audience_or_inresponseto/oidc_or_saml_expired/saml_assertion_replay_or_oidc_code_reuse/invalid_tenant_configuration_or_cert/unverified_email_no_auto_link/no_local_binding_jit_disabled 等映射到 AUTH_*；不回显 XML、断言、token 或内部租户配置。',
  },
}

function clone(value) { return JSON.parse(JSON.stringify(value)) }
function isObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value) }

export function normalizeAuthExtensionProviderId(input) {
  if (typeof input !== 'string') return ''
  return ALIASES.get(input.trim().toLowerCase()) || ''
}

export function listAuthExtensionProviders(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const category = typeof options.category === 'string' ? options.category.trim().toLowerCase() : ''
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  if (category !== '' && !P2_CATEGORY_BY_ID.has(category)) return { ok: false, error: '未知扩展 Provider 分类：' + category, available: AUTH_P2_EXTENSION_CATEGORIES.map((item) => item.id) }
  const items = MOBILE_AUTH_P2_FLOWS.filter((flow) => (category === '' || flow.category === category) && (query === '' || [flow.id, flow.name, flow.shortName, flow.summary, flow.aliases.join(' '), flow.category, ...flow.variants.map((variant) => variant.id + ' ' + variant.name + ' ' + variant.client), flow.identity.key, flow.unknowns.join(' ')].join(' ').toLowerCase().includes(query)))
  return {
    ok: true, action: 'auth-providers', packVersion: MOBILE_AUTH_P2_PACK_VERSION, capturedAt: MOBILE_AUTH_P2_CAPTURED_AT, count: items.length, total: MOBILE_AUTH_P2_FLOWS.length,
    providerIds: MOBILE_AUTH_P2_FLOWS.map((flow) => flow.id), variantCount: AUTH_P2_VARIANT_COUNT, sourceCount: MOBILE_AUTH_P2_SOURCES.length, conformanceCases: AUTH_P2_EXTENSION_CONFORMANCE_CASES.length,
    categories: AUTH_P2_EXTENSION_CATEGORIES.map((entry) => ({ ...entry, count: MOBILE_AUTH_P2_FLOWS.filter((flow) => flow.category === entry.id).length })),
    providers: items.map((flow) => ({ id: flow.id, name: flow.name, shortName: flow.shortName, category: flow.category, categoryLabel: P2_CATEGORY_BY_ID.get(flow.category).label, summary: flow.summary, variantIds: flow.variants.map((variant) => variant.id), variantCount: flow.variants.length, aliases: flow.aliases.slice(), sourceCount: flow.sources.length, evidenceStatus: flow.evidenceStatus })),
    boundary: 'P2 扩展 Provider 标准件（4 家 / 8 变体）：官方公开标准/厂商文档摘录 + Design Hub adapter 契约与能力声明；不是 SDK/RP/SP/IdP 实现。',
    next: [{ tool: 'design_mobile', args: { action: 'auth-provider', providerId: 'passkey' } }, { tool: 'design_mobile', args: { action: 'auth-contracts' } }, { tool: 'design_mobile', args: { action: 'auth-components' } }],
  }
}

export function getAuthExtensionProvider(providerId, options = {}) {
  const opts = isObject(options) ? options : {}
  const id = normalizeAuthExtensionProviderId(providerId)
  const flow = AUTH_P2_BY_ID.get(id)
  if (flow === undefined) return { ok: false, error: '未知扩展 Provider：' + String(providerId ?? ''), available: AUTH_P2_PROVIDER_IDS, aliases: ['webauthn', '通行密钥', 'siwa', '苹果登录', 'google-oidc', '谷歌登录', 'sso', 'saml', 'oidc'] }
  const capabilities = AUTH_P2_CAP_BY_PROVIDER.get(id)
  const requested = typeof opts.variantId === 'string' && opts.variantId.trim() !== '' ? opts.variantId.trim() : ''
  if (requested !== '' && !flow.variants.some((variant) => variant.id === requested)) return { ok: false, error: '未知实现变体：' + requested, providerId: id, available: flow.variants.map((variant) => variant.id) }
  const selectedVariants = requested === '' ? flow.variants : flow.variants.filter((variant) => variant.id === requested)
  const selectedCapabilities = requested === '' ? capabilities.variants : capabilities.variants.filter((variant) => variant.id === requested)
  const detail = clone(flow)
  detail.action = 'auth-provider'
  detail.providerId = id
  detail.capturedAt = MOBILE_AUTH_P2_CAPTURED_AT
  detail.packVersion = MOBILE_AUTH_P2_PACK_VERSION
  detail.selectedVariantId = requested || null
  detail.sources = resolveP2Sources(flow.sources)
  detail.variants = clone(selectedVariants)
  if (requested !== '') detail.variants[0].capabilityDeclaration = clone(selectedCapabilities[0])
  detail.adapter = {
    contract: 'AuthProviderAdapter', contractVersion: AUTH_CONTRACTS_VERSION, evidenceStatus: capabilities.evidenceStatus,
    methods: clone(ADAPTER_METHOD_MAPPING[id]),
    capabilities: { provider: id, name: capabilities.name, contractVersion: capabilities.contractVersion, evidenceStatus: capabilities.evidenceStatus, variants: clone(selectedCapabilities), signals: clone(capabilities.variants[0] ? capabilities.signals : capabilities.signals), sharedUnknowns: clone(capabilities.sharedUnknowns) },
    conformanceCases: clone(AUTH_P2_EXTENSION_CONFORMANCE_CASES.filter((item) => item.provider === id)),
    coreConformance: { source: 'auth-contracts.conformanceCases', count: 17 },
    validation: 'validateAuthProviderAdapter(adapter)（contracts 已支持 4 家核心 + 4 家 P2 扩展 Provider）',
  }
  detail.unknowns = [...flow.unknowns, ...capabilities.sharedUnknowns]
  detail.signalMap = clone(capabilities.signals).map((signal) => ({ ...signal, note: (flow.adapterSignals || []).find((item) => item.signal === signal.rawSignal)?.note || '' }))
  detail.uiReuse = {
    note: '复用既有标准组件，不新增页面模板：把 ui 元数据作为 auth-provider-list.providers 的一项；过程与终态交给既有组件和 AuthErrorTaxonomy。',
    providerEntry: { id, name: flow.shortName, mark: id === 'passkey' ? '钥' : id === 'apple' ? '果' : id === 'google' ? 'G' : '企', actionLabel: '登录', description: flow.shortName, availability: 'ready' },
    components: id === 'passkey' ? ['auth-provider-list（入口按钮/不可用/回退）', 'auth-transaction-status（等待平台认证器 → 服务端验证）', 'auth-result-recovery（取消/无凭证/过期/加验）', 'reauth-dialog（注册/删除通行密钥前二次验证）'] : id === 'apple' || id === 'google' ? ['auth-provider-list', 'auth-scope-consent（首次授权前说明获取 sub/可选 email）', 'auth-transaction-status', 'auth-result-recovery', 'phone-bind-form（首次需补充联系方式）', 'account-conflict-resolver（邮箱命中已有账号时）'] : ['sso-tenant-input（提案/P3 可选；先可用 auth-provider-list 静态企业入口）', 'auth-transaction-status（IdP 跳转/断言校验）', 'auth-result-recovery', 'auth-scope-consent（按企业策略）', 'reauth-dialog（绑定/解绑企业身份）'],
  }
  return { ok: true, ...detail }
}

export function renderAuthExtensionProviders(value) {
  if (!value || value.ok !== true) return '扩展 Provider 列表读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# P2 扩展 Provider 标准件（' + value.count + ' / ' + value.total + ' 家 · ' + value.variantCount + ' 个实现变体）', '', '> ' + value.boundary, '', '- 包版本：' + value.packVersion + ' · 捕获：' + value.capturedAt + ' · 官方来源：' + value.sourceCount + ' 个 · 复用 AuthProviderAdapter v' + AUTH_CONTRACTS_VERSION + ' / AuthErrorTaxonomy（' + AUTH_ERROR_TAXONOMY.length + ' 错误码）', '']
  for (const category of value.categories || []) lines.push('- `' + category.id + '` ' + category.label + '（' + category.count + '）— ' + category.description)
  lines.push('', '| id / 别名 | 名称 | 变体 | 官方来源 |', '| --- | --- | --- | --- |')
  for (const provider of value.providers || []) lines.push('| `' + provider.id + '`（' + provider.aliases.slice(0, 5).join(' / ') + '） | ' + provider.name + ' | ' + provider.variantIds.join(' / ') + ' | ' + provider.sourceCount + ' |')
  lines.push('', '下一步：`design_mobile({ action: "auth-provider", providerId })` 查看官方入口、步骤、身份键、Adapter 方法映射、能力声明、信号映射、一致性场景与来源；`variantId` 可聚焦单个变体。原有 `auth-flows`/`auth-flow`（5 个核心模板）保持兼容；`auth-components` 16 个标准部件可直接复用。')
  return lines.join('\n')
}

export function renderAuthExtensionProvider(value) {
  if (!value || value.ok !== true) return '扩展 Provider 读取失败：' + String(value?.error ?? '未知错误')
  const c = value
  const lines = ['# ' + c.name + '（`' + c.id + '`）', '', '> ' + c.summary, '', '- 分类：`' + c.category + '` · 类型：扩展 Provider 标准件（P2）· 变体：' + c.variants.map((v) => '`' + v.id + '`').join(' / ') + (c.selectedVariantId ? ' · 已聚焦变体 `' + c.selectedVariantId + '`' : ''), '- 证据状态：' + c.evidenceStatus, '- 包版本：' + c.packVersion + ' · 捕获：' + c.capturedAt + ' · Adapter 契约：AuthProviderAdapter v' + c.adapter.contractVersion + '（' + c.adapter.validation + '）', '', '## 身份链与作用域', '', '- 唯一键：' + c.identity.key]
  for (const subject of c.identity.subjectTypes) lines.push('- **' + subject.type + '**：' + subject.note)
  lines.push('- 跨应用/作用域：' + c.identity.crossApp, '', '## 官方入口与实现变体（' + c.variants.length + '）', '')
  for (const variant of c.variants) {
    lines.push('### `' + variant.id + '` ' + variant.name, '', '- 客户端：' + variant.client, '- 能力：' + variant.capability, '- 入口：`' + variant.entry.type + '` — ' + variant.entry.note, '', '**请求侧**', '')
    for (const line of [...(variant.request.creation || []), ...(variant.request.authentication || []), ...(variant.request.native || []), ...(variant.request.authorize || []), ...(variant.request.discovery || []), ...(variant.request.authnRequest || []), ...(variant.request.token || []), ...(variant.request.response || [])]) lines.push('- ' + line)
    lines.push('', '**服务端验证/存储**', '')
    for (const line of variant.server) lines.push('- ' + line)
    lines.push('', '**未知/待核对（to_verify）**', '')
    for (const line of variant.unknownOrToVerify) lines.push('- ' + line)
    if (variant.capabilityDeclaration) { const cap = variant.capabilityDeclaration; lines.push('', '**能力声明（AuthProviderAdapter.capabilities）**', '', '- entryType：' + cap.entryType + ' · scopes：' + cap.scopes.join(' / ') + ' · codeTTL：' + cap.codeTTL + ' · supportsState：' + cap.supportsState + ' · supportsRefresh：' + cap.supportsRefresh + ' · supportsRevoke：' + cap.supportsRevoke + ' · requiresInstalledApp：' + cap.requiresInstalledApp + ' · subjectTypes：' + cap.subjectTypes.join(' / ')) }
    lines.push('')
  }
  lines.push('## 授权逻辑流程（' + c.steps.length + ' 步）', '')
  c.steps.forEach((step, index) => lines.push(String(index + 1) + '. **' + step.actor + '**：' + step.action + ' — 数据：' + step.data + ' — 护栏：' + step.guardrail))
  lines.push('', '## 安全护栏', '', ...c.guardrails.map((line) => '- ' + line), '', '## Adapter 方法映射（复用 AuthProviderAdapter v' + c.adapter.contractVersion + '）', '')
  for (const method of ['buildAuthorizeRequest', 'exchangeCode', 'normalizeIdentity', 'mapError']) lines.push('- `' + method + '`：' + c.adapter.methods[method])
  lines.push('', '## 能力声明与错误信号映射', '')
  for (const cap of c.adapter.capabilities.variants) lines.push('- 变体 `' + cap.id + '`：entryType=`' + cap.entryType + '` · scopes=' + cap.scopes.join(' / ') + ' · codeTTL=' + cap.codeTTL + ' · supportsState=' + cap.supportsState + ' · supportsRefresh=' + cap.supportsRefresh + ' · supportsRevoke=' + cap.supportsRevoke + ' · requiresInstalledApp=' + cap.requiresInstalledApp + ' · subjectTypes=' + cap.subjectTypes.join(' / '))
  lines.push('', '**Adapter 归一化信号 → 标准错误码（非原始厂商错误码；由 adapter.mapError 结合上下文映射）**', '')
  for (const signal of c.signalMap) lines.push('- `' + signal.rawSignal + '` → `' + signal.code + '`' + (signal.note ? ' — ' + signal.note : ''))
  lines.push('', '## Provider 专项一致性场景（' + c.adapter.conformanceCases.length + ' 项 + 核心 ' + c.adapter.coreConformance.count + ' 项）', '')
  for (const item of c.adapter.conformanceCases) lines.push('- **' + item.id + '**：' + item.when + ' → `' + String(item.expect.error) + '`；必须：' + item.expect.must.join('；') + '；禁止：' + item.expect.mustNot.join('；'))
  lines.push('', '## 复用既有标准组件（无需重写页面/状态机）', '', '- ' + c.uiReuse.note, '- Provider 入口项：`' + JSON.stringify(c.uiReuse.providerEntry) + '`', '- 建议组合：' + c.uiReuse.components.join('；'), '', '## 未知/待核对（unknown / to_verify）', '', ...c.unknowns.map((line) => '- ' + line), '', '## 官方来源（' + c.sources.length + '）', '')
  for (const source of c.sources) lines.push('- [' + source.title + '](' + source.url + ')（' + source.org + ' · 更新：' + source.updated + '）')
  lines.push('', '> 边界：本模板是 Design Hub adapter + 官方公开资料摘录，不是 Apple/Google/Passkey 厂商或企业 IdP 的官方 SDK/RP/SP 实现，也不代表任何认证或合规结论。所有 `unknown/to_verify` 项、平台 SDK/API 版本、字段与密钥/证书细节必须在接入前按官方最新文档与真实环境复核。')
  return lines.join('\n')
}

export function validateAuthExtensionCatalog() {
  const errors = []
  const warnings = []
  const ids = new Set()
  const sourceIds = new Set(MOBILE_AUTH_P2_SOURCES.map((source) => source.id))
  if (MOBILE_AUTH_P2_SOURCES.length < 20) errors.push('P2 官方来源过少')
  for (const source of MOBILE_AUTH_P2_SOURCES) { if (!/^https:\/\//.test(source.url)) errors.push('来源须为 https：' + source.id); if (!source.title || !source.org || !source.updated) errors.push('来源元数据不完整：' + source.id) }
  if (new Set(MOBILE_AUTH_P2_SOURCES.map((s) => s.id)).size !== MOBILE_AUTH_P2_SOURCES.length) errors.push('来源 id 重复')
  for (const flow of MOBILE_AUTH_P2_FLOWS) {
    if (ids.has(flow.id)) errors.push('扩展 Provider id 重复：' + flow.id); ids.add(flow.id)
    if (!AUTH_P2_EXTENSION_CATEGORIES.some((category) => category.id === flow.category)) errors.push('未知分类：' + flow.id)
    if (!Array.isArray(flow.variants) || flow.variants.length < 2) errors.push('扩展 Provider 至少需要 2 个变体：' + flow.id)
    for (const field of ['name', 'shortName', 'summary', 'evidenceStatus']) if (typeof flow[field] !== 'string' || flow[field].length < 4) errors.push(flow.id + ' 缺少 ' + field)
    for (const sourceId of flow.sources) if (!sourceIds.has(sourceId)) errors.push(flow.id + ' 引用未知来源：' + sourceId)
    if (!flow.identity || !flow.identity.key || !Array.isArray(flow.identity.subjectTypes) || flow.identity.subjectTypes.length === 0) errors.push(flow.id + ' 身份模型不完整')
    if (!Array.isArray(flow.steps) || flow.steps.length < 5) errors.push(flow.id + ' 授权步骤不足')
    if (!Array.isArray(flow.guardrails) || flow.guardrails.length < 5) errors.push(flow.id + ' 安全护栏不足')
    if (!Array.isArray(flow.unknowns) || flow.unknowns.length < 3) errors.push(flow.id + ' 需要列出 unknowns/to_verify')
    for (const variant of flow.variants) {
      for (const field of ['id', 'name', 'client', 'capability']) if (typeof variant[field] !== 'string' || variant[field].length < 3) errors.push(flow.id + '/' + (variant.id || '?') + ' 缺少 ' + field)
      if (!variant.entry || !variant.entry.type || !variant.entry.note) errors.push(flow.id + '/' + variant.id + ' 入口说明不完整')
      if (!Array.isArray(variant.server) || variant.server.length < 3) errors.push(flow.id + '/' + variant.id + ' 服务端验证不足')
      if (!Array.isArray(variant.unknownOrToVerify) || variant.unknownOrToVerify.length === 0) errors.push(flow.id + '/' + variant.id + ' 未标注 to_verify')
    }
    const cap = AUTH_P2_CAP_BY_PROVIDER.get(flow.id)
    if (!cap) { errors.push('缺少能力声明：' + flow.id); continue }
    if (cap.contractVersion !== AUTH_CONTRACTS_VERSION) errors.push(flow.id + ' 能力声明版本不一致')
    if (cap.variants.length !== flow.variants.length || cap.variants.some((variant) => !flow.variants.some((item) => item.id === variant.id))) errors.push(flow.id + ' 能力声明变体与流程不一致')
    for (const variant of cap.variants) { for (const field of ['entryType', 'scopes', 'codeTTL', 'supportsState', 'supportsRefresh', 'supportsRevoke', 'requiresInstalledApp', 'subjectTypes', 'unknowns']) if (variant[field] === undefined) errors.push(flow.id + '/' + variant.id + ' 能力缺少 ' + field); if (!Array.isArray(variant.scopes) || variant.scopes.length === 0 || !Array.isArray(variant.unknowns) || variant.unknowns.length === 0) errors.push(flow.id + '/' + variant.id + ' scopes/unknowns 不足') }
    if (!Array.isArray(cap.sharedUnknowns) || cap.sharedUnknowns.length < 2) errors.push(flow.id + ' sharedUnknowns 不足')
    for (const signal of cap.signals || []) { if (!ERROR_CODES.has(signal.code)) errors.push(flow.id + ' 信号映射到未知错误码：' + signal.code); if (!signal.rawSignal) errors.push(flow.id + ' 信号缺少 rawSignal') }
    for (const item of flow.adapterSignals || []) if (!ERROR_CODES.has(item.code)) errors.push(flow.id + ' adapterSignals 未知错误码：' + item.code)
  }
  for (const id of AUTH_P2_PROVIDER_IDS) if (!ids.has(id)) errors.push('缺少扩展 Provider：' + id)
  if (AUTH_P2_PROVIDER_CAPABILITIES.length !== 4 || AUTH_P2_PROVIDER_CAPABILITIES.reduce((sum, item) => sum + item.variants.length, 0) !== 8) errors.push('扩展能力声明计数应为 4 家 / 8 变体')
  for (const item of AUTH_P2_EXTENSION_CONFORMANCE_CASES) { if (!AUTH_P2_PROVIDER_IDS.includes(item.provider)) errors.push('一致性场景未知 Provider：' + item.id); if (item.expect.error !== null && !ERROR_CODES.has(item.expect.error)) errors.push('一致性场景错误码未知：' + item.id); if (!item.when || !Array.isArray(item.expect.must) || !Array.isArray(item.expect.mustNot)) errors.push('一致性场景不完整：' + item.id) }
  for (const id of AUTH_P2_PROVIDER_IDS) if (!AUTH_P2_EXTENSION_CONFORMANCE_CASES.some((item) => item.provider === id)) errors.push('缺少专项一致性场景：' + id)
  if (AUTH_P2_EXTENSION_CONFORMANCE_CASES.length < 20) warnings.push('扩展专项一致性场景少于 20 项')
  return { ok: errors.length === 0, errors, warnings, counts: { extensionProviders: MOBILE_AUTH_P2_FLOWS.length, extensionVariants: AUTH_P2_VARIANT_COUNT, extensionSources: MOBILE_AUTH_P2_SOURCES.length, extensionConformanceCases: AUTH_P2_EXTENSION_CONFORMANCE_CASES.length } }
}
