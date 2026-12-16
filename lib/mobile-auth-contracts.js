/**
 * Standard contracts for the mobile authorization module:
 *   - AuthErrorTaxonomy: provider-agnostic error codes, retry policy, UI recovery actions
 *   - AuthProviderAdapter: the contract every provider/variant adapter must satisfy
 *   - provider capability declarations derived from the official-source templates
 *   - conformance scenarios shared by prototype and backend tests
 *
 * This is a design/implementation contract (Design Hub adapter). Provider-specific
 * facts come from mobile-auth-data.js; uncertain capabilities are explicitly marked
 * as unknown/to-be-verified instead of being guessed.
 */
import { MOBILE_AUTH_FLOWS, MOBILE_AUTH_PACK_VERSION, MOBILE_AUTH_CAPTURED_AT, MOBILE_AUTH_SOURCES } from './mobile-auth-data.js'
import { AUTH_P2_PROVIDER_CAPABILITIES } from './mobile-auth-p2-data.js'

export const AUTH_CONTRACTS_VERSION = '1.0.0'
export const AUTH_ERROR_CATEGORY_LABELS = { user: '用户选择/取消', provider: '第三方/上游', security: '安全校验', network: '网络', account: '账号状态', system: '系统/配置' }
export const AUTH_ERROR_RETRY_MODES = ['none', 'user_action', 'limited']

export const AUTH_ERROR_TAXONOMY = [
  { code: 'AUTH_CANCELLED', category: 'user', severity: 'info', flowState: 'cancelled', presentation: 'notice', messageKey: 'auth.error.cancelled', defaultMessage: '你已取消授权，尚未登录。', retryPolicy: { mode: 'user_action', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'retry_provider', label: '重新授权', primary: false }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'polite', telemetryEvent: 'auth.cancelled', securityEvent: false },
  { code: 'AUTH_DENIED', category: 'user', severity: 'info', flowState: 'denied', presentation: 'notice', messageKey: 'auth.error.denied', defaultMessage: '你未同意本次授权，尚未登录。不会自动再次拉起。', retryPolicy: { mode: 'user_action', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'retry_provider', label: '重新授权', primary: false }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'polite', telemetryEvent: 'auth.denied', securityEvent: false },
  { code: 'AUTH_EXPIRED', category: 'provider', severity: 'warning', flowState: 'expired', presentation: 'inline', messageKey: 'auth.error.expired', defaultMessage: '授权或二维码已过期，请重新获取。', retryPolicy: { mode: 'user_action', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'refresh_qr', label: '刷新二维码', primary: true }, { id: 'retry_provider', label: '重新授权', primary: true }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'polite', telemetryEvent: 'auth.expired', securityEvent: false },
  { code: 'AUTH_STATE_MISMATCH', category: 'security', severity: 'error', flowState: 'state_mismatch', presentation: 'blocking', messageKey: 'auth.error.stateMismatch', defaultMessage: '授权校验失败，请重新登录。', retryPolicy: { mode: 'none', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'restart_login', label: '重新登录', primary: true }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'assertive', telemetryEvent: 'auth.state_mismatch', securityEvent: true },
  { code: 'AUTH_TRANSACTION_CONSUMED', category: 'security', severity: 'error', flowState: 'state_mismatch', presentation: 'blocking', messageKey: 'auth.error.transactionUsed', defaultMessage: '本次登录请求已失效，请重新发起登录。', retryPolicy: { mode: 'none', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'restart_login', label: '重新登录', primary: true }], announce: 'assertive', telemetryEvent: 'auth.transaction_consumed', securityEvent: true },
  { code: 'AUTH_PROVIDER_UNAVAILABLE', category: 'provider', severity: 'warning', flowState: 'provider_unavailable', presentation: 'inline', messageKey: 'auth.error.providerUnavailable', defaultMessage: '暂时无法打开第三方授权。可安装/更新对应客户端，或使用其他方式登录。', retryPolicy: { mode: 'user_action', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'install_or_update', label: '安装/更新后重试', primary: false }, { id: 'alternative_login', label: '使用其他方式登录', primary: true }], announce: 'assertive', telemetryEvent: 'auth.provider_unavailable', securityEvent: false },
  { code: 'AUTH_RATE_LIMITED', category: 'provider', severity: 'warning', flowState: 'retryable_error', presentation: 'inline', messageKey: 'auth.error.rateLimited', defaultMessage: '操作过于频繁，请稍后再试或使用其他方式登录。', retryPolicy: { mode: 'limited', maxAttempts: 3, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'exponential' }, actions: [{ id: 'wait_retry', label: '稍后重试', primary: false }, { id: 'alternative_login', label: '使用其他方式登录', primary: true }], announce: 'polite', telemetryEvent: 'auth.rate_limited', securityEvent: false },
  { code: 'AUTH_NETWORK_RETRYABLE', category: 'network', severity: 'warning', flowState: 'retryable_error', presentation: 'inline', messageKey: 'auth.error.network', defaultMessage: '网络暂时不稳定，请重试或使用其他方式登录。', retryPolicy: { mode: 'limited', maxAttempts: 3, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'exponential' }, actions: [{ id: 'limited_retry', label: '重试', primary: true }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'polite', telemetryEvent: 'auth.network_retryable', securityEvent: false },
  { code: 'AUTH_UPSTREAM_ERROR', category: 'provider', severity: 'error', flowState: 'retryable_error', presentation: 'inline', messageKey: 'auth.error.upstream', defaultMessage: '第三方服务暂时不可用，请稍后重试或使用其他方式登录。', retryPolicy: { mode: 'limited', maxAttempts: 2, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'exponential' }, actions: [{ id: 'limited_retry', label: '重试', primary: true }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'assertive', telemetryEvent: 'auth.upstream_error', securityEvent: false },
  { code: 'AUTH_CODE_EXCHANGE_FAILED', category: 'provider', severity: 'error', flowState: 'exchange_failed', presentation: 'blocking', messageKey: 'auth.error.exchangeFailed', defaultMessage: '本次授权未能完成，请重新发起授权。', retryPolicy: { mode: 'none', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'restart_login', label: '重新授权', primary: true }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'assertive', telemetryEvent: 'auth.code_exchange_failed', securityEvent: false },
  { code: 'AUTH_IDENTITY_INCOMPLETE', category: 'provider', severity: 'error', flowState: 'exchange_failed', presentation: 'inline', messageKey: 'auth.error.identityIncomplete', defaultMessage: '暂时无法确认你的登录身份，请重试或使用其他方式登录。', retryPolicy: { mode: 'none', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'alternative_login', label: '使用其他方式登录', primary: true }, { id: 'contact_support', label: '联系帮助', primary: false }], announce: 'assertive', telemetryEvent: 'auth.identity_incomplete', securityEvent: false },
  { code: 'AUTH_CONFIG_INVALID', category: 'system', severity: 'error', flowState: 'exchange_failed', presentation: 'blocking', messageKey: 'auth.error.unavailable', defaultMessage: '当前登录方式暂不可用，请使用其他方式登录。', retryPolicy: { mode: 'none', maxAttempts: 0, requiresNewTransaction: true, requiresNewUserGesture: false, backoff: 'none' }, actions: [{ id: 'alternative_login', label: '使用其他方式登录', primary: true }, { id: 'contact_support', label: '联系客服', primary: false }], announce: 'assertive', telemetryEvent: 'auth.config_invalid', securityEvent: false },
  { code: 'AUTH_BINDING_REQUIRED', category: 'account', severity: 'info', flowState: 'binding_required', presentation: 'inline', messageKey: 'auth.error.bindingRequired', defaultMessage: '首次使用该方式登录，需要绑定手机号或邮箱。', retryPolicy: { mode: 'user_action', maxAttempts: 0, requiresNewTransaction: false, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'bind_contact', label: '绑定手机号/邮箱', primary: true }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'polite', telemetryEvent: 'auth.binding_required', securityEvent: false },
  { code: 'AUTH_IDENTITY_CONFLICT', category: 'account', severity: 'warning', flowState: 'identity_conflict', presentation: 'blocking', messageKey: 'auth.error.identityConflict', defaultMessage: '检测到已有账号或多个账号，请验证并明确选择处理方式。', retryPolicy: { mode: 'user_action', maxAttempts: 0, requiresNewTransaction: false, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'verify_and_bind', label: '验证并绑定到当前账号', primary: false }, { id: 'login_existing', label: '登录已有账号', primary: false }, { id: 'switch_account', label: '切换其他账号', primary: false }, { id: 'cancel', label: '取消', primary: false }], announce: 'assertive', telemetryEvent: 'auth.identity_conflict', securityEvent: false },
  { code: 'AUTH_ACCOUNT_DISABLED', category: 'account', severity: 'error', flowState: 'exchange_failed', presentation: 'blocking', messageKey: 'auth.error.accountDisabled', defaultMessage: '该账号当前不可用，请联系客服处理。', retryPolicy: { mode: 'none', maxAttempts: 0, requiresNewTransaction: false, requiresNewUserGesture: false, backoff: 'none' }, actions: [{ id: 'contact_support', label: '联系客服', primary: true }, { id: 'alternative_login', label: '使用其他账号登录', primary: false }], announce: 'assertive', telemetryEvent: 'auth.account_disabled', securityEvent: false },
  { code: 'AUTH_RISK_CHALLENGE_REQUIRED', category: 'security', severity: 'warning', flowState: 'risk_challenge', presentation: 'inline', messageKey: 'auth.error.riskChallenge', defaultMessage: '为保护账号，请完成本次安全验证。', retryPolicy: { mode: 'user_action', maxAttempts: 0, requiresNewTransaction: false, requiresNewUserGesture: true, backoff: 'none' }, actions: [{ id: 'complete_challenge', label: '去验证', primary: true }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'polite', telemetryEvent: 'auth.risk_challenge_required', securityEvent: false },
  { code: 'AUTH_SESSION_ISSUE_FAILED', category: 'system', severity: 'error', flowState: 'retryable_error', presentation: 'inline', messageKey: 'auth.error.sessionIssueFailed', defaultMessage: '暂时无法完成登录，请重试。', retryPolicy: { mode: 'limited', maxAttempts: 2, requiresNewTransaction: false, requiresNewUserGesture: true, backoff: 'exponential' }, actions: [{ id: 'limited_retry', label: '重试', primary: true }, { id: 'alternative_login', label: '使用其他方式登录', primary: false }], announce: 'assertive', telemetryEvent: 'auth.session_issue_failed', securityEvent: false },
]

const ERROR_BY_CODE = new Map(AUTH_ERROR_TAXONOMY.map((item) => [item.code, item]))

/** Verified provider-signal → standard-code mappings. Unlisted raw signals MUST be mapped by each adapter. */
export const AUTH_PROVIDER_SIGNAL_MAP = [
  { provider: 'wechat', channel: 'sdk', rawSignal: '-2', code: 'AUTH_CANCELLED', evidence: '微信移动应用微信登录开发指南：ERR_USER_CANCEL = -2（用户取消）', source: 'https://developers.weixin.qq.com/doc/oplatform/Mobile_App/WeChat_Login/Development_Guide.html' },
  { provider: 'wechat', channel: 'sdk', rawSignal: '-4', code: 'AUTH_DENIED', evidence: '微信移动应用微信登录开发指南：ERR_AUTH_DENIED = -4（用户拒绝授权）', source: 'https://developers.weixin.qq.com/doc/oplatform/Mobile_App/WeChat_Login/Development_Guide.html' },
  { provider: 'wechat', channel: 'oauth', rawSignal: '40029', code: 'AUTH_CODE_EXCHANGE_FAILED', evidence: '微信授权文档错误返回样例：{"errcode":40029,"errmsg":"invalid code"}', source: 'https://developers.weixin.qq.com/doc/oplatform/developers/dev/auth/app.html' },
  { provider: 'wechat', channel: 'oauth', rawSignal: '45011', code: 'AUTH_RATE_LIMITED', evidence: '微信移动应用微信登录开发指南：超出接口调用频率会返回错误码 45011', source: 'https://developers.weixin.qq.com/doc/oplatform/Mobile_App/WeChat_Login/Development_Guide.html' },
]

export const AUTH_CONFORMANCE_CASES = [
  { id: 'allow-new-user', when: '用户允许授权，服务端换取到唯一 subject，本地无绑定', expect: { error: null, next: 'binding_required_or_new_account', mustNot: ['issue provider token to client', 'auto-merge'] } },
  { id: 'allow-existing-linked', when: '用户允许授权，subject 唯一命中 active 本地账号且风控通过', expect: { error: null, next: 'session_issuing', must: ['own session', 'audit login event'] } },
  { id: 'allow-union-cross-app', when: '同一开放平台/开发者条件内返回 union 标识，本地账号可受控匹配', expect: { error: null, next: 'existing_or_bind_flow', mustNot: ['cross-developer merge', 'guess union id'] } },
  { id: 'deny', when: '用户拒绝授权', expect: { error: 'AUTH_DENIED', state: 'denied', must: ['offer alternative login'], mustNot: ['auto-retry'] } },
  { id: 'cancel', when: '用户取消授权/关闭二维码', expect: { error: 'AUTH_CANCELLED', state: 'cancelled', must: ['offer alternative login'], mustNot: ['show blocking error', 'auto-retry'] } },
  { id: 'expired', when: '二维码/授权码/transaction 过期', expect: { error: 'AUTH_EXPIRED', state: 'expired', must: ['require new transaction'], mustNot: ['reuse expired code'] } },
  { id: 'state-mismatch', when: 'state 不匹配或 transaction 已过期', expect: { error: 'AUTH_STATE_MISMATCH', state: 'state_mismatch', must: ['record security event'], mustNot: ['exchange code'] } },
  { id: 'transaction-consumed', when: '回调重复、transaction 已消费', expect: { error: 'AUTH_TRANSACTION_CONSUMED', state: 'state_mismatch', mustNot: ['exchange code again', 'reuse code'] } },
  { id: 'provider-unavailable', when: 'Provider App 未安装/版本不支持/不可用', expect: { error: 'AUTH_PROVIDER_UNAVAILABLE', state: 'provider_unavailable', must: ['offer alternative login'], mustNot: ['loop launch'] } },
  { id: 'network-retryable', when: '换取授权码阶段网络超时且未确认上游是否消费 code', expect: { error: 'AUTH_NETWORK_RETRYABLE', state: 'retryable_error', must: ['new transaction on retry', 'finite retries'], mustNot: ['replay old code'] } },
  { id: 'rate-limited', when: 'Provider 返回频率限制（如微信 45011）', expect: { error: 'AUTH_RATE_LIMITED', state: 'retryable_error', must: ['respect retryAfter/backoff', 'alternative login'], mustNot: ['tight retry loop'] } },
  { id: 'identity-incomplete', when: 'Provider 返回缺少必要身份字段/响应异常', expect: { error: 'AUTH_IDENTITY_INCOMPLETE', state: 'exchange_failed', must: ['redacted diagnostics'], mustNot: ['invent subject', 'auto-create account'] } },
  { id: 'config-invalid', when: '应用配置/回调域名/密钥配置校验失败', expect: { error: 'AUTH_CONFIG_INVALID', state: 'exchange_failed', must: ['ops alert', 'alternative login'], mustNot: ['leak internal config to client'] } },
  { id: 'identity-conflict', when: 'subject 命中已有账号但当前意图为另一账号/存在多个候选', expect: { error: 'AUTH_IDENTITY_CONFLICT', state: 'identity_conflict', must: ['masked hints', 're-verification before merge'], mustNot: ['silent merge', 'overwrite account'] } },
  { id: 'account-disabled', when: '命中的本地账号被禁用/冻结', expect: { error: 'AUTH_ACCOUNT_DISABLED', state: 'exchange_failed', must: ['support path'], mustNot: ['auto-create a new account to bypass'] } },
  { id: 'risk-challenge', when: '风控要求二次验证/新设备确认', expect: { error: 'AUTH_RISK_CHALLENGE_REQUIRED', state: 'risk_challenge', must: ['step-up verification', 'audit risk flag'], mustNot: ['skip challenge silently'] } },
  { id: 'session-issue-failed', when: '本地会话签发暂时失败', expect: { error: 'AUTH_SESSION_ISSUE_FAILED', state: 'retryable_error', must: ['idempotent retry without replaying provider code'], mustNot: ['leave half-signed-in session'] } },
]

export const AUTH_PROVIDER_ADAPTER_CONTRACT = {
  id: 'AuthProviderAdapter', version: AUTH_CONTRACTS_VERSION, status: 'Design Hub adapter contract（设计/实现契约，不是可执行 SDK）',
  purpose: '统一每个 Provider/实现变体的授权适配边界：声明能力、构造授权、服务端换码、规范化身份、映射标准错误；让 UI 状态机与账号/会话服务不依赖厂商细节。',
  requiredProperties: [
  { name: 'provider', type: '"wecom" | "wechat" | "douyin" | "alipay" | "passkey" | "apple" | "google" | "enterprise-sso"', required: true, description: '提供方标识（4 家核心 + 4 家 P2 扩展：passkey / apple / google / enterprise-sso）' },
    { name: 'variant', type: 'string', required: true, description: '实现变体 id，与 mobile-auth-data 中 flow.variants[].id 一致' },
    { name: 'contractVersion', type: 'string', required: true, description: '必须为 ' + AUTH_CONTRACTS_VERSION },
    { name: 'capabilities', type: 'Capabilities', required: true, description: '声明 entryType、scopes、codeTTL、supportsState/Refresh/Revoke、subjectTypes、unionScope 等；不确定项必须显式标注 unknown/to_verify' },
    { name: 'evidence', type: 'OfficialSourceRef[]', required: true, description: '引用的官方来源（标题/URL/更新时间或“以官方页面为准”）' },
  ],
  methodContracts: [
    { name: 'buildAuthorizeRequest', required: true, input: ['transactionId', 'state', 'redirectUri', 'variant', 'scopes?', 'extra?'], output: ['kind: redirect|sdk|qr|mini-program-api', 'url?', 'sdk?', 'qrTicket?', 'expiresAt?'], must: ['不包含任何 client_secret/AppSecret/corpsecret/应用私钥', 'state 来自服务端 transaction', 'redirect_uri 必须在登记白名单内', '不自动跳转、不伪造第三方授权页面'] },
    { name: 'exchangeCode', required: true, input: ['code', 'state', 'variant', 'redirectUri', 'codeVerifier?'], output: ['providerTokenSetRef', 'rawIdentity', 'scopes', 'expiresAt?'], must: ['仅服务端调用', '立即兑换、不重放已消费 code', '返回的 provider token 只保存在服务端/加密 vault（引用），不返回客户端', '错误必须映射为 AUTH_* 标准码（见 mapError）'] },
    { name: 'normalizeIdentity', required: true, input: ['rawIdentity', 'variant', 'context'], output: ['provider', 'env', 'appScope', 'tenantId?', 'subjectType', 'subjectValue', 'unionScope?', 'profile?'], must: ['不得信任客户端上报的 openid/open_id/unionid/userid', '不得跨 app/tenant/developer 作用域比较 subject', '不猜测缺失的 union 标识', '只保留所需最小资料'] },
    { name: 'mapError', required: true, input: ['rawError', 'channel', 'variant'], output: ['code: AUTH_*', 'providerSignal?', 'retryAfter?', 'correlationId?', 'safeMessageKey?'], must: ['不得把原始 secret/token/code/敏感响应放进客户端错误或日志', '未知错误归为 AUTH_UPSTREAM_ERROR（或更安全类别）并保留脱敏诊断', '按 AUTH_ERROR_TAXONOMY 的 retryPolicy 与 actions 决定 UI'] },
    { name: 'fetchProfile', required: false, input: ['providerTokenSetRef', 'scopes'], output: ['minimalProfile'], must: ['仅在功能必需且已获 scope 时调用；不是登录必需；不记录敏感 token'] },
    { name: 'refreshToken', required: false, input: ['providerTokenSetRef'], output: ['providerTokenSetRef', 'expiresAt'], must: ['仅当 capabilities.supportsRefresh === true；否则不得假设可刷新'] },
    { name: 'revokeToken', required: false, input: ['providerTokenSetRef'], output: ['revoked: boolean'], must: ['仅当 capabilities.supportsRevoke 为支持时调用；不影响本地会话撤销责任'] },
  ],
  identityResultShape: ['provider', 'env', 'appScope', 'tenantId?', 'subjectType', 'subjectValue', 'unionScope?', 'displayHint?', 'profile?'],
  invariants: [
    'auth.secret.server-only', 'auth.code.single-use', 'auth.state.bound', 'auth.redirect.exact', 'auth.identity.server-resolved',
    'auth.scope-key', 'auth.union.scope', 'auth.no-auto-merge', 'auth.session.own', 'auth.scope.minimal',
    'auth.consent.explicit', 'auth.fallback.always', 'auth.risk.controls', 'auth.logout.unbind', 'auth.logs.no-secrets', 'auth.env.isolation',
  ],
  capabilityFields: [
    { name: 'entryType', required: true, values: ['redirect', 'sdk', 'qr', 'mini-program-api', 'in-app-web'], note: '按变体声明官方入口类型' },
    { name: 'scopes', required: true, values: 'string[]', note: '只列官方允许/当前流程所需的 scope' },
    { name: 'codeTTL', required: true, values: 'string', note: '官方时效；未确认时必须写 unknown/to_verify 并附来源' },
    { name: 'supportsState', required: true, values: ['true', 'false', 'optional', 'sdk-dependent', 'to_verify'], note: '不能默认所有 SDK 都支持 state；适配器负责绑定 transaction' },
    { name: 'supportsRefresh', required: true, values: ['true', 'false', 'unknown', 'to_verify'], note: '仅在官方登录/令牌文档明确时写 true' },
    { name: 'supportsRevoke', required: true, values: ['true', 'false', 'unknown', 'not_specified_in_cited_docs', 'to_verify'], note: '未在引用文档说明时不要假设有 revoke' },
    { name: 'requiresInstalledApp', required: false, values: ['true', 'false', 'platform-dependent', 'context-dependent', 'to_verify'], note: '例如微信原生 App 登录需要微信客户端；网站扫码不要求站点用户安装 App；支付宝能力待按 SDK 核对' },
    { name: 'subjectTypes', required: true, values: 'string[]', note: '从 identity.subjectTypes 派生，保留作用域说明' },
    { name: 'unknowns', required: true, values: 'string[]', note: '明确列出接入前要复核的能力/字段' },
  ],
  conformance: { cases: AUTH_CONFORMANCE_CASES.map((item) => item.id), requiredErrorCodes: AUTH_ERROR_TAXONOMY.map((item) => item.code), signalMappings: AUTH_PROVIDER_SIGNAL_MAP.map((item) => item.provider + ':' + item.channel + ':' + item.rawSignal + '→' + item.code) },
}

const FLOW_BY_ID = new Map(MOBILE_AUTH_FLOWS.map((flow) => [flow.id, flow]))
const VARIANT_SOURCE = (flowId, variantId) => {
  const flow = FLOW_BY_ID.get(flowId)
  const variant = flow?.variants.find((item) => item.id === variantId)
  return { flow, variant }
}

/** Declared capabilities per provider/variant. Unknown or unverified points stay explicit. */
export const AUTH_PROVIDER_CAPABILITIES = [
  {
    provider: 'wecom', name: '企业微信授权登录', contractVersion: AUTH_CONTRACTS_VERSION, evidenceStatus: 'official-public-docs + adapter; 具体应用形态字段以官方页面为准',
    variants: [
      { id: 'in-app-oauth', entryType: 'in-app-web', scopes: ['snsapi_base', 'snsapi_privateinfo'], codeTTL: '5 分钟未使用自动过期；code 只能使用一次（auth/getuserinfo 官方文档）', supportsState: 'optional', supportsRefresh: 'unknown', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'context-dependent（企业微信 App 内 H5 打开）', subjectTypes: ['userid（成员）', 'openid（非成员）'], notes: ['snsapi_privateinfo 必须 agentid，否则按 snsapi_base 处理且不返回敏感信息', '可信域名必须与应用配置一致'], unknowns: ['自建/代开发/服务商不同形态的 access_token 获取与返回字段', 'getuserdetail 敏感字段清单与权限以官方文档为准', 'refresh/revoke 在所引登录文档未说明'] },
      { id: 'web-login', entryType: 'redirect', scopes: ['按 login_type 对应官方 Web 登录组件配置'], codeTTL: '5 分钟（官方“获取用户登录身份”文档列出 code 一次性/5 分钟；以页面为准）', supportsState: 'optional', supportsRefresh: 'unknown', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'false（Web 登录组件由企业微信提供的浏览器登录/扫码界面）', subjectTypes: ['userid（成员）', 'openid（非成员，按官方返回）'], notes: ['login_type=ServiceApp 或 CorpApp；CorpApp 填写 agentid', 'ServiceApp 与 CorpApp 凭证/身份归属不可混用'], unknowns: ['ServiceApp 的具体 appid/agentid 组合与 token 类型以官方文档为准', 'Web 登录组件返回字段与 refresh/revoke 能力以官方页面为准'] },
    ],
    sharedUnknowns: ['不同企业 corpId 身份隔离；跨租户/消费者统一账号需本地绑定验证', '官方错误码需 adapter.mapError 映射为 AUTH_*；仅 code 过期/频率限制等按具体页面确认'],
  },
  {
    provider: 'wechat', name: '微信授权登录', contractVersion: AUTH_CONTRACTS_VERSION, evidenceStatus: 'official-public-docs + adapter; 条件性字段以实际返回与最新官方文档为准',
    variants: [
      { id: 'native-app-sdk', entryType: 'sdk', scopes: ['snsapi_userinfo'], codeTTL: '10 分钟，一次成功兑换即失效（开发指南 FAQ）', supportsState: 'optional（SDK 回传 state，应 URL encode、≤1K；服务端建议绑定 transaction）', supportsRefresh: 'true（access_token 约 2h；refresh_token 约 30 天）', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'true（官方：移动应用目前只提供原生登录方式，需要安装微信客户端）', subjectTypes: ['openid', 'unionid（条件性）'], notes: ['scope 只能 snsapi_userinfo', 'SDK ErrCode：0 允许 / -4 拒绝 / -2 取消', 'Android 官方建议总是显示按钮并引导安装；iOS 官方建议先检测安装未安装则隐藏'], unknowns: ['unionid 仅在满足官方条件时返回', 'revoke 未在所引文档说明'] },
      { id: 'web-qr-login', entryType: 'redirect', scopes: ['snsapi_login'], codeTTL: '10 分钟，一次成功兑换即失效（官方 FAQ）', supportsState: 'optional（建议随机数+ session 校验防 CSRF）', supportsRefresh: 'true（access_token 约 2h；refresh_token 约 30 天）', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'false（PC 浏览器由用户使用微信扫码/快速登录；支持版本可快速确认）', subjectTypes: ['openid', 'unionid（条件性）'], notes: ['用户禁止授权时不会发生重定向，需前端超时/取消/刷新', 'redirect_uri 域名须与审核时授权域名一致', '支持 wxLogin.js 内嵌二维码与桌面快速登录（版本条件见官方）'], unknowns: ['快速登录仅特定桌面微信版本（官方 2026-05-27 文档：Win 3.9.11+ / macOS 4.0.0+）', 'unionid 需满足官方条件；不同开放平台账号不互通'] },
      { id: 'app-scan-qr', entryType: 'sdk', scopes: ['应用拥有的 scope（多个逗号分隔，按官方扫码登录文档）'], codeTTL: 'to_verify（sdk_ticket 有效期 7200 秒；authCode 兑换 TTL 以官方令牌文档为准）', supportsState: 'sdk-dependent（签名/二维码回调与 noncestr/timestamp/signature；不假设 state 参数回传）', supportsRefresh: 'to_verify', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'false（App 内展示二维码，由已安装微信的另一设备扫码确认；App 自身仍按官方 SDK 接入）', subjectTypes: ['openid', 'unionid（条件性）'], notes: ['依赖服务端 sdk_ticket（7200s）与签名；onQrcodeScanned/onAuthFinish 回调', '适用于多设备/智能硬件/电视盒子等场景'], unknowns: ['authCode 兑换 TTL、refresh/revoke 以官方令牌/扫码登录页面为准'] },
    ],
    sharedUnknowns: ['unionid 仅在用户授权且满足官方条件时出现；不能当必然字段', '授权码为一次性、10 分钟（原生 App/网站文档）；接口频控超限 45011 已映射 AUTH_RATE_LIMITED', 'SDK 扫码登录签名/票据缓存与回调错误码按官方页面'],
  },
  {
    provider: 'douyin', name: '抖音授权登录', contractVersion: AUTH_CONTRACTS_VERSION, evidenceStatus: 'official-public-docs + adapter; SDK 方法名/字段命名以最新官方文档为准',
    variants: [
      { id: 'native-app-sdk', entryType: 'sdk', scopes: ['user_info'], codeTTL: 'one-time short-lived authCode（具体 TTL 未在所引摘要中确认，adapter 需查官方令牌文档）', supportsState: 'sdk-dependent（若 SDK/官方流程支持 state 则校验；否则服务端一次性 transaction + 回调校验）', supportsRefresh: 'to_verify（令牌响应含续期字段，按官方返回为准）', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'platform-dependent（OpenSDK 拉起抖音授权，具体各端要求以官方 SDK 文档为准）', subjectTypes: ['open_id', 'union_id/unionid（条件性）'], notes: ['OpenSDK 返回 authCode；client_secret 仅服务端', '服务端 POST https://open.douyin.com/oauth/access_token/'], unknowns: ['authCode 精确 TTL', 'refresh/revoke 能力与字段', '各端 SDK 方法名/版本要求'] },
      { id: 'web-scan-login', entryType: 'redirect', scopes: ['user_info'], codeTTL: 'one-time short-lived code（具体 TTL 未在所引摘要中确认，adapter 需查官方文档）', supportsState: 'to_verify（按官方 /platform/oauth/connect 参数与 JS Bridge 文档；适配器必须绑定并校验自己的 transaction）', supportsRefresh: 'to_verify', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'false（网站应用由扫码/官方页面授权）；JS Bridge 半屏需支持版本的抖音客户端', subjectTypes: ['open_id', 'union_id/unionid（条件性）'], notes: ['网站应用目前提供扫码登录授权', '符合版本环境可 JS Bridge call-user-permission-page 半屏授权，否则回退 /platform/oauth/connect/'], unknowns: ['state/参数名与回调字段以官方 OAuth2.0 授权文档为准', 'union_id/unionid 字段命名与返回条件以实际应用权限与接口版本为准'] },
    ],
    sharedUnknowns: ['open_id 应用级；union_id/unionid 仅在官方开发者超管账号/同主体等条件内跨应用，未绑定时可能缺失', '不同官方文档 union_id 与 unionid 字段名有差异；必须以实际 API 返回与最新版为准', 'refresh/revoke/错误码映射由 adapter 查官方文档落实；仅认证/授权状态错误映射标准 AUTH_*'],
  },
  {
    provider: 'alipay', name: '支付宝授权登录', contractVersion: AUTH_CONTRACTS_VERSION, evidenceStatus: 'official-public-docs + adapter; App SDK 参数与 user_id→open_id 过渡以官方最新文档为准',
    variants: [
      { id: 'native-app-sdk', entryType: 'sdk', scopes: ['auth_user', 'auth_base'], codeTTL: 'auth_code 一次有效，官方动态有效期 3 分钟至 24 小时（不低于 3 分钟、不超过 24 小时）', supportsState: 'adapter-controlled transaction（App SDK 请求参数按官方文档；服务端绑定并校验一次性 transaction）', supportsRefresh: 'to_verify（响应包含 access_token/refresh_token 等，按官方文档与返回）', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'platform-dependent（支付宝 App 登录 SDK；具体端要求以官方 SDK 文档为准）', subjectTypes: ['open_id', 'user_id（兼容旧标识）'], notes: ['auth_user 主动授权 / auth_base 基础静默', '签名参数/应用私钥只在服务端', '服务端 alipay.system.oauth.token 换取 access_token 与 open_id/user_id'], unknowns: ['App SDK 各端请求参数/方法以官方 SDK 文档为准', 'refresh/revoke 细节、user_id→open_id 迁移期字段以官方最新文档与返回为准'] },
      { id: 'web-redirect', entryType: 'redirect', scopes: ['auth_user', 'auth_base'], codeTTL: 'auth_code 一次有效，官方动态有效期 3 分钟至 24 小时', supportsState: 'optional（建议不可预测、与会话绑定、不含中文；长度限制按对应接口文档）', supportsRefresh: 'to_verify（响应字段按官方接口）', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'false（PC/网页浏览器支付宝授权页）', subjectTypes: ['open_id', 'user_id（兼容旧标识）'], notes: ['auth_base 基础静默；auth_user 首次需用户主动同意', '回调地址必须先在开发者中心配置'], unknowns: ['state 精确长度限制在 PC/登录授权接口文档间可能有差异，按对应接口为准', 'refresh/revoke 细节以官方接口文档为准'] },
      { id: 'mini-program-authcode', entryType: 'mini-program-api', scopes: ['auth_base', 'auth_user'], codeTTL: 'auth_code 一次有效、动态 3 分钟至 24 小时（按官方用户授权指引）', supportsState: 'adapter-controlled transaction（my.getAuthCode 回调 authCode；服务端绑定会话与 TTL）', supportsRefresh: 'to_verify', supportsRevoke: 'not_specified_in_cited_docs', requiresInstalledApp: 'false（支付宝小程序运行环境内调用 my.getAuthCode）', subjectTypes: ['open_id', 'user_id（兼容旧标识）'], notes: ['my.getAuthCode 返回 authCode 后交服务端立即兑换', 'auth_user 拒绝需展示其他登录方式'], unknowns: ['refresh/revoke 以官方接口文档为准'] },
    ],
    sharedUnknowns: ['open_id 是应用维度标识；user_id 是后续不再独立开放、由 open_id 替换的内部标识，不能跨应用识别', 'auth_code 一次有效且动态 3 分钟至 24 小时；不要缓存或重放', 'App SDK/签名/私钥与 PC 网页/小程序入口按官方对应文档接入'],
  },
]

const SOURCE_LOOKUP = new Map(MOBILE_AUTH_SOURCES.map((source) => [source.id, source]))

export function findAuthError(code) { return ERROR_BY_CODE.get(typeof code === 'string' ? code.trim().toUpperCase() : '') }

export function mapProviderSignal(provider, channel, rawSignal) {
  const normalizedProvider = typeof provider === 'string' ? provider.trim().toLowerCase() : ''
  const normalizedChannel = typeof channel === 'string' ? channel.trim().toLowerCase() : ''
  const signal = rawSignal === null || rawSignal === undefined ? '' : String(rawSignal).trim()
  const mapping = AUTH_PROVIDER_SIGNAL_MAP.find((item) => item.provider === normalizedProvider && item.channel === normalizedChannel && item.rawSignal === signal)
  if (mapping === undefined) return { ok: false, mapped: false, error: 'AUTH_UPSTREAM_ERROR', rawSignal: signal, note: '未在已核实的信号映射中；adapter.mapError 必须显式映射并脱敏，不得直接把原始错误码展示给用户。' }
  return { ok: true, mapped: true, code: mapping.code, error: ERROR_BY_CODE.get(mapping.code), evidence: mapping.evidence, source: mapping.source }
}

function isObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value) }
const KNOWN_PROVIDERS = ['wecom', 'wechat', 'douyin', 'alipay']
const ALL_PROVIDERS = [...KNOWN_PROVIDERS, ...AUTH_P2_PROVIDER_CAPABILITIES.map((capability) => capability.provider)]
const ALL_PROVIDER_CAPABILITIES = [...AUTH_PROVIDER_CAPABILITIES, ...AUTH_P2_PROVIDER_CAPABILITIES]

/** Validate an adapter implementation shape against the Design Hub contract. */
export function validateAuthProviderAdapter(adapter) {
  const errors = []
  const warnings = []
  if (!isObject(adapter)) return { ok: false, errors: ['adapter 必须是对象'], warnings }
  if (!ALL_PROVIDERS.includes(adapter.provider)) errors.push('provider 必须为 ' + ALL_PROVIDERS.join('/'))
  if (typeof adapter.variant !== 'string' || adapter.variant === '') errors.push('缺少 variant')
  if (adapter.contractVersion !== AUTH_CONTRACTS_VERSION) errors.push('contractVersion 必须为 ' + AUTH_CONTRACTS_VERSION)
  const capabilities = ALL_PROVIDER_CAPABILITIES.find((item) => item.provider === adapter.provider)
  if (capabilities !== undefined && typeof adapter.variant === 'string' && !capabilities.variants.some((variant) => variant.id === adapter.variant)) errors.push('variant 不在 ' + adapter.provider + ' 的官方变体清单：' + adapter.variant)
  for (const method of ['buildAuthorizeRequest', 'exchangeCode', 'normalizeIdentity', 'mapError']) if (typeof adapter[method] !== 'function') errors.push('缺少方法 ' + method + '()')
  if (!isObject(adapter.capabilities)) errors.push('缺少 capabilities 对象')
  else {
    for (const field of ['entryType', 'scopes', 'codeTTL', 'supportsState', 'supportsRefresh', 'supportsRevoke', 'subjectTypes', 'unknowns']) if (adapter.capabilities[field] === undefined) errors.push('capabilities 缺少 ' + field)
    const refreshDeclared = adapter.capabilities.supportsRefresh === true || (typeof adapter.capabilities.supportsRefresh === 'string' && adapter.capabilities.supportsRefresh.trim().toLowerCase().startsWith('true'))
    if (refreshDeclared && typeof adapter.refreshToken !== 'function') errors.push('声明 supportsRefresh=true 时必须实现 refreshToken()')
  }
  if (!Array.isArray(adapter.evidence) || adapter.evidence.length === 0) errors.push('evidence 必须至少包含一个官方来源')
  if (typeof adapter.mapError === 'function') {
    try {
      const mapped = adapter.mapError({ code: 40029, errmsg: 'invalid code' }, 'oauth', adapter.variant)
      if (!isObject(mapped) || typeof mapped.code !== 'string' || !ERROR_BY_CODE.has(mapped.code)) errors.push('mapError 必须返回 { code: AUTH_* } 标准码')
    } catch (error) { warnings.push('mapError 自检调用抛出（契约要求不得抛未处理异常）：' + String(error && error.message ? error.message : error)) }
  }
  return { ok: errors.length === 0, errors, warnings }
}

export function buildAuthProviderCapabilities() {
  return AUTH_PROVIDER_CAPABILITIES.map((provider) => ({
    ...JSON.parse(JSON.stringify(provider)),
    sources: (FLOW_BY_ID.get(provider.provider)?.sources || []).map((id) => SOURCE_LOOKUP.get(id)).filter(Boolean).map((source) => ({ id: source.id, title: source.title, url: source.url, updated: source.updated })),
    variants: provider.variants.map((variant) => {
      const { variant: sourceVariant } = VARIANT_SOURCE(provider.provider, variant.id)
      return { ...variant, name: sourceVariant?.name || variant.id, officialSources: (sourceVariant?.sources || []).map((id) => SOURCE_LOOKUP.get(id)).filter(Boolean).map((source) => ({ id: source.id, title: source.title, url: source.url })) }
    }),
  }))
}

export function listAuthErrorTaxonomy(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const category = typeof options.category === 'string' ? options.category.trim() : ''
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  if (category !== '' && AUTH_ERROR_CATEGORY_LABELS[category] === undefined) return { ok: false, error: '未知错误分类：' + category, available: Object.keys(AUTH_ERROR_CATEGORY_LABELS) }
  const errors = AUTH_ERROR_TAXONOMY.filter((item) => (category === '' || item.category === category) && (query === '' || (item.code + ' ' + item.defaultMessage + ' ' + item.messageKey + ' ' + item.actions.map((action) => action.id + ' ' + action.label).join(' ')).toLowerCase().includes(query)))
  return { ok: true, version: AUTH_CONTRACTS_VERSION, total: AUTH_ERROR_TAXONOMY.length, count: errors.length, categories: Object.entries(AUTH_ERROR_CATEGORY_LABELS).map(([id, label]) => ({ id, label, count: AUTH_ERROR_TAXONOMY.filter((item) => item.category === id).length })), errors: JSON.parse(JSON.stringify(errors)) }
}

export function getAuthContracts(options = {}) {
  const opts = isObject(options) ? options : {}
  const filterProvider = typeof opts.providerId === 'string' && opts.providerId.trim() !== '' ? opts.providerId.trim().toLowerCase() : ''
  if (filterProvider !== '' && !KNOWN_PROVIDERS.includes(filterProvider)) return { ok: false, error: '未知 providerId：' + filterProvider, available: KNOWN_PROVIDERS }
  const adapters = buildAuthProviderCapabilities().filter((item) => filterProvider === '' || item.provider === filterProvider)
  return {
    ok: true, action: 'auth-contracts', contractsVersion: AUTH_CONTRACTS_VERSION, packVersion: MOBILE_AUTH_PACK_VERSION, capturedAt: MOBILE_AUTH_CAPTURED_AT,
    boundary: 'Design Hub adapter 契约：用于实现与验收 Provider Adapter 的结构/安全/错误边界，不包含可执行 SDK、不替代对应官方最新文档与沙箱；能力中 unknown/to_verify 必须在接入前核对。',
    errorTaxonomy: { count: AUTH_ERROR_TAXONOMY.length, categories: Object.entries(AUTH_ERROR_CATEGORY_LABELS).map(([id, label]) => ({ id, label, count: AUTH_ERROR_TAXONOMY.filter((item) => item.category === id).length })), errors: JSON.parse(JSON.stringify(AUTH_ERROR_TAXONOMY)), providerSignalMap: JSON.parse(JSON.stringify(AUTH_PROVIDER_SIGNAL_MAP)) },
    adapterContract: JSON.parse(JSON.stringify(AUTH_PROVIDER_ADAPTER_CONTRACT)),
    providerAdapters: JSON.parse(JSON.stringify(adapters)),
    providerVariantCount: adapters.reduce((sum, provider) => sum + provider.variants.length, 0),
    extensionProviders: AUTH_P2_PROVIDER_CAPABILITIES.map((provider) => ({ provider: provider.provider, name: provider.name, contractVersion: provider.contractVersion, variantIds: provider.variants.map((variant) => variant.id), variantCount: provider.variants.length })),
    conformanceCases: JSON.parse(JSON.stringify(AUTH_CONFORMANCE_CASES)),
    helper: { validateAdapter: 'validateAuthProviderAdapter(adapter)', mapSignal: 'mapProviderSignal(provider, channel, rawSignal)', signature: 'validate(adapter) → { ok, errors, warnings }' },
  }
}

export function renderMobileAuthContracts(value) {
  if (!value || value.ok !== true) return '授权登录契约读取失败：' + String(value?.error ?? '未知错误')
  const variantCount = value.providerVariantCount ?? value.providerAdapters.reduce((sum, provider) => sum + provider.variants.length, 0)
  const variantNote = value.providerAdapters.length === 4 ? ' · Provider 实现变体：' + variantCount + '（另有 identity-chain 的 authorization-code 编排变体 1 个，逻辑模板变体合计 11）' : ' · Provider 实现变体：' + variantCount
  const lines = ['# 授权登录标准契约（' + value.contractsVersion + '）', '', '> ' + value.boundary, '', '- 令牌/模板包：' + value.packVersion + ' · 捕获：' + value.capturedAt + ' · 错误分类：' + value.errorTaxonomy.count + ' · Provider：' + value.providerAdapters.length + variantNote + ' · 测试场景：' + value.conformanceCases.length, '', '## AuthErrorTaxonomy（' + value.errorTaxonomy.count + ' 个标准错误码）', '']
  for (const category of value.errorTaxonomy.categories) {
    lines.push('### ' + category.label + '（' + category.id + '，' + category.count + '）', '')
    for (const error of value.errorTaxonomy.errors.filter((item) => item.category === category.id)) {
      lines.push('- `' + error.code + '` · ' + error.category + '/' + error.severity + ' · flowState=`' + error.flowState + '` · ' + error.defaultMessage)
      lines.push('  - 重试策略：mode=' + error.retryPolicy.mode + ' · maxAttempts=' + error.retryPolicy.maxAttempts + ' · 新 transaction=' + (error.retryPolicy.requiresNewTransaction ? '需要' : '不需要') + ' · 需用户手势=' + (error.retryPolicy.requiresNewUserGesture ? '是' : '否') + ' · backoff=' + error.retryPolicy.backoff)
      lines.push('  - 恢复动作：' + error.actions.map((action) => action.id + '「' + action.label + '」').join(' / ') + ' · messageKey=`' + error.messageKey + '` · aria-live=' + error.announce)
    }
    lines.push('')
  }
  lines.push('', '### 已核实的 Provider 信号映射', '')
  for (const map of value.errorTaxonomy.providerSignalMap) lines.push('- `' + map.provider + '` ' + map.channel + ' `' + map.rawSignal + '` → `' + map.code + '` — ' + map.evidence)
  lines.push('', '## AuthProviderAdapter 契约（' + value.adapterContract.version + '）', '', value.adapterContract.purpose, '', '### 必须属性', '')
  for (const prop of value.adapterContract.requiredProperties) lines.push('- `' + prop.name + '`（' + prop.type + '，' + (prop.required ? '必需' : '可选') + '）：' + prop.description)
  lines.push('', '### 方法契约', '')
  for (const method of value.adapterContract.methodContracts) lines.push('- `' + method.name + '(' + method.input.join(', ') + ')`' + (method.required ? '（必须）' : '（可选）') + ' → ' + method.output.join(', ') + ' — ' + method.must.join('；'))
  lines.push('', '### 不变量', '', value.adapterContract.invariants.map((id) => '`' + id + '`').join(' · '), '', '## Provider 能力声明', '')
  for (const provider of value.providerAdapters) {
    lines.push('### `' + provider.provider + '` ' + provider.name, '', '- 契约：' + provider.contractVersion + ' · 证据：' + provider.evidenceStatus)
    for (const variant of provider.variants) lines.push('- 变体 `' + variant.id + '` ' + variant.name + '：entryType=`' + variant.entryType + '` · scopes=' + variant.scopes.join('/') + ' · codeTTL=' + variant.codeTTL + ' · supportsState=' + variant.supportsState + ' · supportsRefresh=' + variant.supportsRefresh + ' · supportsRevoke=' + variant.supportsRevoke + ' · requiresInstalledApp=' + variant.requiresInstalledApp + ' · subjectTypes=' + variant.subjectTypes.join('/'))
    for (const unknown of provider.sharedUnknowns) lines.push('  - 复核：' + unknown)
    lines.push('')
  }
  lines.push('## 一致性测试场景（' + value.conformanceCases.length + '）', '')
  for (const item of value.conformanceCases) lines.push('- **' + item.id + '**：' + item.when + ' → ' + JSON.stringify(item.expect))
  lines.push('', '### P2 扩展 Provider（' + (value.extensionProviders || []).length + ' 家 / ' + (value.extensionProviders || []).reduce((sum, provider) => sum + provider.variantCount, 0) + ' 变体）', '')
  for (const provider of value.extensionProviders || []) lines.push('- `' + provider.provider + '` ' + provider.name + ' · 变体：' + provider.variantIds.join(' / ') + ' → 用 `design_mobile({ action: "auth-provider", providerId: "' + provider.provider + '" })` 查看官方入口/能力声明/错误信号映射')
  lines.push('', '### 校验 helper', '', '- `validateAuthProviderAdapter(adapter)`：检查属性/方法/变体/错误码映射（支持 4 家核心 + 4 家 P2 扩展 Provider）；返回 `{ ok, errors, warnings }`。', '- `mapProviderSignal(provider, channel, rawSignal)`：已核实信号映射；未映射信号返回 `AUTH_UPSTREAM_ERROR` 提示 adapter 显式映射。', '', '下一步：`design_mobile({ action: "auth-components" })` 获取 16 个标准化交互部件；`design_mobile({ action: "auth-flows" })` 查看核心 Provider 逻辑模板；`design_mobile({ action: "auth-providers" })` 查看 P2 扩展 Provider 标准件。')
  return lines.join('\n')
}

export function validateAuthContracts() {
  const errors = []
  const warnings = []
  if (AUTH_ERROR_TAXONOMY.length < 15) errors.push('AUTH_ERROR_TAXONOMY 过少')
  const codes = new Set()
  const stateIds = new Set(['idle', 'consent_required', 'provider_launching', 'provider_authorizing', 'callback_received', 'exchanging_code', 'resolving_identity', 'binding_required', 'identity_conflict', 'risk_challenge', 'session_issuing', 'authenticated', 'cancelled', 'denied', 'expired', 'provider_unavailable', 'state_mismatch', 'exchange_failed', 'retryable_error'])
  for (const item of AUTH_ERROR_TAXONOMY) {
    if (codes.has(item.code)) errors.push('错误码重复：' + item.code); codes.add(item.code)
    if (!/^AUTH_[A-Z_]+$/.test(item.code)) errors.push('错误码格式非法：' + item.code)
    for (const field of ['category', 'severity', 'flowState', 'presentation', 'messageKey', 'defaultMessage', 'actions', 'announce', 'telemetryEvent']) if (item[field] === undefined) errors.push(item.code + ' 缺少字段 ' + field)
    if (!AUTH_ERROR_CATEGORY_LABELS[item.category]) errors.push(item.code + ' 未知 category')
    if (!['info', 'warning', 'error'].includes(item.severity)) errors.push(item.code + ' severity 非法')
    if (!stateIds.has(item.flowState)) errors.push(item.code + ' flowState 未映射到 AUTH_STATES：' + item.flowState)
    if (!AUTH_ERROR_RETRY_MODES.includes(item.retryPolicy?.mode)) errors.push(item.code + ' retryPolicy.mode 非法')
    if (!Array.isArray(item.actions) || item.actions.length === 0) errors.push(item.code + ' 缺少恢复动作')
    if (item.retryPolicy?.mode === 'limited' && !(item.retryPolicy.maxAttempts > 0)) errors.push(item.code + ' 有限重试必须设置 maxAttempts')
    if (item.category === 'user' && item.severity !== 'info') errors.push(item.code + ' 用户取消/拒绝应为 info')
    if (item.flowState === 'state_mismatch' && item.retryPolicy?.mode !== 'none') errors.push(item.code + ' 安全校验失败不允许自动重试')
    if (item.presentation === 'blocking' && !['identity_conflict', 'state_mismatch', 'exchange_failed', 'provider_unavailable'].includes(item.flowState) && item.code !== 'AUTH_ACCOUNT_DISABLED') warnings.push(item.code + ' blocking 展示需按场景复核')
  }
  for (const map of AUTH_PROVIDER_SIGNAL_MAP) {
    if (!KNOWN_PROVIDERS.includes(map.provider)) errors.push('信号映射未知 provider：' + map.provider)
    if (!codes.has(map.code)) errors.push('信号映射未知错误码：' + map.code)
    if (!/^https:\/\//.test(map.source)) errors.push('信号映射缺少官方 https 来源：' + map.provider)
  }
  for (const id of ['buildAuthorizeRequest', 'exchangeCode', 'normalizeIdentity', 'mapError']) if (!AUTH_PROVIDER_ADAPTER_CONTRACT.methodContracts.some((method) => method.name === id && method.required === true)) errors.push('Adapter 契约缺少必要方法：' + id)
  for (const id of AUTH_PROVIDER_ADAPTER_CONTRACT.invariants) if (!id.startsWith('auth.')) errors.push('Adapter 不变量 id 非法：' + id)
  if (new Set(AUTH_PROVIDER_CAPABILITIES.map((item) => item.provider)).size !== 4) errors.push('Provider 能力声明应覆盖 4 家')
  for (const provider of AUTH_PROVIDER_CAPABILITIES) {
    const flow = FLOW_BY_ID.get(provider.provider)
    if (!flow) { errors.push('能力声明对应 flow 缺失：' + provider.provider); continue }
    for (const variant of provider.variants) {
      if (!flow.variants.some((item) => item.id === variant.id)) errors.push('能力声明变体不在 flow 中：' + provider.provider + '/' + variant.id)
      for (const field of ['entryType', 'scopes', 'codeTTL', 'supportsState', 'supportsRefresh', 'supportsRevoke', 'subjectTypes', 'unknowns']) if (variant[field] === undefined) errors.push(provider.provider + '/' + variant.id + ' 缺少能力字段 ' + field)
      if (!Array.isArray(variant.scopes) || variant.scopes.length === 0) errors.push(provider.provider + '/' + variant.id + ' scopes 为空')
    }
    if (provider.variants.length !== flow.variants.length) errors.push('能力声明的变体数量与 flow 不一致：' + provider.provider)
    if (!Array.isArray(provider.unknowns) && provider.sharedUnknowns.length === 0) warnings.push(provider.provider + ' 未列出 unknowns')
  }
  // Self-check: a minimal conforming fake adapter must pass; missing methods must fail.
  const fake = { provider: 'wechat', variant: 'native-app-sdk', contractVersion: AUTH_CONTRACTS_VERSION, capabilities: { entryType: 'sdk', scopes: ['snsapi_userinfo'], codeTTL: '10 分钟', supportsState: 'optional', supportsRefresh: 'true', supportsRevoke: 'not_specified_in_cited_docs', subjectTypes: ['openid'], unknowns: [] }, evidence: [{ title: 'fixture', url: 'https://developers.weixin.qq.com/doc/oplatform/developers/dev/auth/app.html' }], buildAuthorizeRequest() {}, exchangeCode() {}, normalizeIdentity() {}, mapError(raw) { return { code: raw && raw.code === 40029 ? 'AUTH_CODE_EXCHANGE_FAILED' : 'AUTH_UPSTREAM_ERROR' } }, refreshToken() {} }
  if (!validateAuthProviderAdapter(fake).ok) errors.push('契约自检 fixture 未通过：' + validateAuthProviderAdapter(fake).errors.join('；'))
  if (validateAuthProviderAdapter({ provider: 'wechat', variant: 'native-app-sdk', contractVersion: AUTH_CONTRACTS_VERSION }).ok) errors.push('契约校验未拒绝无方法 adapter')
  return { ok: errors.length === 0, errors, warnings }
}

export const __authContractInternals = { ERROR_BY_CODE, SOURCE_LOOKUP, VARIANT_SOURCE }
