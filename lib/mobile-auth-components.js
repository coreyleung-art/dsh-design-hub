/**
 * Standardized authorization UI components (P0 + P1 shelves).
 * Sixteen composable components (8 P0 extracted from the login prototypes +
 * 8 P1 account-security/recovery components), each with:
 *   contract (props/events/state model/slots/composition), error bindings,
 *   accessibility/security/tokens metadata, a self-contained interactive demo
 *   for iOS/Android/HarmonyOS, and an integrated auth-kit gallery.
 *
 * Demos are local illustrative HTML: no real provider SDK, QR, SMS or network.
 */
import { AUTH_CSS, PROVIDERS, PROVIDER_IDS } from './mobile-auth.js'
import { renderMobileShell, themeToggleMarkup } from './mobile-scaffolds.js'
import { AUTH_ERROR_TAXONOMY, AUTH_ERROR_CATEGORY_LABELS, AUTH_CONTRACTS_VERSION, findAuthError, mapProviderSignal } from './mobile-auth-contracts.js'
import { AUTH_STATES, AUTH_SECURITY_RULES } from './mobile-auth-data.js'
import { P1_AUTH_COMPONENT_CATEGORIES, P1_MOBILE_AUTH_COMPONENTS, P1_COMPONENT_BUILDERS, P1_COMPONENT_CSS, validateP1MobileAuthComponents } from './mobile-auth-p1-components.js'

const P0_AUTH_COMPONENT_CATEGORIES = [
  { id: 'entry', label: '登录入口', description: '第三方登录入口按钮与 Provider 矩阵' },
  { id: 'authorize', label: '授权过程', description: '范围同意、交易状态、扫码面板与结果恢复' },
  { id: 'binding', label: '绑定与冲突', description: '手机号/邮箱绑定表单、已有账号与身份冲突决策' },
  { id: 'account', label: '账号安全', description: '已绑定登录方式管理与解绑守卫' },
]
export const AUTH_COMPONENT_CATEGORIES = [...P0_AUTH_COMPONENT_CATEGORIES.map((category) => ({ phase: 'P0', ...category })), ...P1_AUTH_COMPONENT_CATEGORIES.map((category) => ({ phase: 'P1', ...category }))]

const STATE_IDS = new Set(AUTH_STATES.map((state) => state.id))
const RULE_IDS = new Set(AUTH_SECURITY_RULES.map((rule) => rule.id))
const ERROR_CODES = new Set(AUTH_ERROR_TAXONOMY.map((item) => item.code))

const BASE_TOKENS = ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.focus', 'radius.md', 'space.md', 'text.body']

const P0_AUTH_COMPONENTS = [
  {
    id: 'auth-provider-list', name: '第三方登录入口矩阵', category: 'entry',
    summary: '统一 Provider 入口按钮/列表：ready、loading、not-installed、disabled 等可用性状态与替代登录槽位。',
    intent: '让所有跨 App 授权入口共享同一套可用性、加载、禁用、无障碍与事件契约，不在每个页面重复写四个入口。',
    mapsToTemplates: ['auth-entry', 'app-return-auth', 'qr-login'],
    mapsToStates: ['idle', 'consent_required', 'provider_launching', 'provider_unavailable'],
    errorBindings: ['AUTH_CANCELLED', 'AUTH_DENIED', 'AUTH_PROVIDER_UNAVAILABLE'],
    securityNotes: ['auth.consent.explicit', 'auth.fallback.always'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['每个入口是真实 button，可访问名称包含 Provider 与状态（如“微信登录，未安装”）', '未安装/禁用原因用可见文本表达，不仅用颜色或禁用属性', '列表可使用 role=group + aria-label；状态变化经 role=status 播报'],
    contract: {
      props: [{ name: 'providers', type: 'AuthProviderItem[]', required: true, description: '{id, name, mark, description, availability: ready|not-installed|disabled|loading, reason?, actionLabel?}' }, { name: 'selected', type: 'providerId | null', required: false, default: null, description: '当前选中/最近发起项' }, { name: 'disabled', type: 'boolean', required: false, default: false, description: '整体禁用（如未同意必要条款/网络不可用）' }, { name: 'requireConsent', type: 'boolean', required: false, default: false, description: '为 true 时未同意前不发出 select 事件' }, { name: 'showFallback', type: 'boolean', required: false, default: true, description: '展示手机号等替代登录插槽' }],
      events: [{ name: 'select', payload: '{ provider, availability }' }, { name: 'consent-blocked', payload: '{ provider }' }, { name: 'fallback-select', payload: '{ method: "phone" | "other" }' }],
      slots: ['provider-icon', 'status', 'fallback'],
      stateModel: ['ready', 'loading', 'not-installed', 'disabled', 'fallback-visible'],
      composition: ['auth-scope-consent（拉起前授权说明）', 'auth-transaction-status（选中后的等待面板）'],
    },
    demo: { filenamePattern: 'auth-provider-list-<platform>.html', features: ['四个 Provider 入口的真实按钮状态', '可切换模拟微信未安装 / 企业微信维护中（disabled）', '选择事件日志与加载锁定演示', '键盘焦点与状态播报'] },
  },
  {
    id: 'auth-scope-consent', name: '授权范围同意卡', category: 'authorize',
    summary: '按 scope 列出必需/可选资料、用途与来源；必需项不可取消，可选项默认不勾选，输出同意记录事件。',
    intent: '把“最小权限、明确告知、可选项不默认勾选”固化为可复用卡片和可审计事件，而不是每个页面手写一段隐私说明。',
    mapsToTemplates: ['auth-consent', 'auth-entry'],
    mapsToStates: ['consent_required', 'provider_launching', 'denied', 'cancelled'],
    errorBindings: ['AUTH_DENIED', 'AUTH_CANCELLED', 'AUTH_CONFIG_INVALID'],
    securityNotes: ['auth.scope.minimal', 'auth.consent.explicit'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['必需 scope 使用禁用勾选框/状态文本表达不可取消，不能伪装为可选项', '可选项有独立可访问名称、用途说明与 checkbox；默认未勾选', '同意/暂不按钮名称可区分；焦点顺序为服务说明→资料列表→可选→操作按钮'],
    contract: {
      props: [{ name: 'provider', type: 'AuthProvider', required: true, description: '{id, name, mark}' }, { name: 'scopes', type: 'AuthScope[]', required: true, description: '{id, label, dataCategories[], purpose, required, defaultGranted:false, source?}' }, { name: 'policyVersion', type: 'string', required: true, description: '同意记录关联的隐私/授权说明版本' }, { name: 'serviceName', type: 'string', required: true, description: '登录目标服务名称' }],
      events: [{ name: 'consent-change', payload: '{ scopeIds, optionalScopeIds, requiredScopeIds }' }, { name: 'consent-accepted', payload: '{ providerId, scopeIds, policyVersion, decidedAt }' }, { name: 'consent-declined', payload: '{ providerId, reason: "declined" }' }],
      slots: ['provider-note', 'policy-links', 'optional-extension'],
      stateModel: ['required-only', 'optional-selected', 'accepted', 'declined'],
      composition: ['auth-provider-list（决定 provider）', 'auth-transaction-status（同意后拉起）'],
    },
    demo: { filenamePattern: 'auth-scope-consent-<platform>.html', features: ['服务切换联动资料范围说明', '必需基础身份（锁定）与可选头像昵称（默认未勾选）', '同意记录/暂不授权事件与状态播报', '键盘与读屏语义'] },
  },
  {
    id: 'auth-transaction-status', name: '授权交易状态面板', category: 'authorize',
    summary: '把“正在打开→等待第三方→收到回调→校验→换取身份”的过程统一为带可中止、有限重试和终态恢复的状态面板。',
    intent: '避免每个原型各写一套 loading/cancel/retry；统一把取消当正常终态、把可重试错误与安全校验失败区分开。',
    mapsToTemplates: ['auth-entry', 'app-return-auth', 'qr-login'],
    mapsToStates: ['provider_launching', 'provider_authorizing', 'callback_received', 'exchanging_code', 'resolving_identity', 'cancelled', 'expired', 'retryable_error', 'provider_unavailable', 'state_mismatch'],
    errorBindings: ['AUTH_CANCELLED', 'AUTH_EXPIRED', 'AUTH_NETWORK_RETRYABLE', 'AUTH_RATE_LIMITED', 'AUTH_UPSTREAM_ERROR', 'AUTH_PROVIDER_UNAVAILABLE', 'AUTH_STATE_MISMATCH'],
    securityNotes: ['auth.state.bound', 'auth.code.single-use', 'auth.fallback.always'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['加载面板通过 role=status aria-live=polite 宣告阶段变化；错误/安全失败用 role=alert', '可中止按钮在允许中止的阶段始终可键盘触达；加载中锁定重复发起但不锁死退出', '结果标题 tabindex=-1 并在终态接收焦点，避免读屏停留在已禁用按钮'],
    contract: {
      props: [{ name: 'providerName', type: 'string', required: true, description: '展示用服务名称' }, { name: 'phase', type: 'AuthPhase', required: true, description: 'idle|provider_launching|provider_authorizing|callback_received|exchanging_code|resolving_identity|terminal' }, { name: 'canAbort', type: 'boolean', required: false, default: true, description: '是否显示中止/返回' }, { name: 'retry', type: '{ attempts, maxAttempts, retryAfterMs? }', required: false, description: '有限重试状态；每次重试必须开启新 transaction' }, { name: 'error', type: 'AuthErrorCode | null', required: false, description: '终态错误码' }],
      events: [{ name: 'abort', payload: '{ reason: "user" }' }, { name: 'limited-retry', payload: '{ attempt, newTransactionRequired: true }' }, { name: 'alternative-login', payload: '{}' }, { name: 'resolved', payload: '{ next: "authenticated" | "binding_required" | "identity_conflict" }' }],
      stateModel: ['launching', 'authorizing', 'callback_received', 'exchanging_code', 'resolving_identity', 'cancelled', 'expired', 'retryable_error', 'provider_unavailable', 'state_mismatch'],
      composition: ['auth-provider-list（来源）', 'auth-result-recovery（终态）', 'auth-transaction-service（后端）'],
    },
    demo: { filenamePattern: 'auth-transaction-status-<platform>.html', features: ['逐步模拟下发→等待→回调→换码→解析身份', '模拟中止/超时/不可用/安全失败/可重试失败', '有限重试计数与“新 transaction”提示', '状态播报与终态焦点'] },
  },
  {
    id: 'qr-login-panel', name: '扫码登录面板', category: 'authorize',
    summary: '标准二维码容器与状态机：等待、已扫待确认、确认中、成功、过期、取消、刷新；generation/TTL 与备用登录插槽。',
    intent: '把扫码登录的展示状态与后端交易状态分开：二维码刷新/过期必须作废旧交易；二维码渲染由 Provider adapter/官方组件注入，不写死。',
    mapsToTemplates: ['qr-login'],
    mapsToStates: ['provider_authorizing', 'authenticated', 'expired', 'cancelled', 'provider_unavailable', 'state_mismatch'],
    errorBindings: ['AUTH_EXPIRED', 'AUTH_CANCELLED', 'AUTH_STATE_MISMATCH', 'AUTH_PROVIDER_UNAVAILABLE'],
    securityNotes: ['auth.state.bound', 'auth.code.single-use', 'auth.redirect.exact', 'auth.fallback.always'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['二维码容器有可访问名称与文本替代（“演示二维码，不可扫描”）；不把状态仅放在图像上', '等待/已扫/成功用 role=status polite；过期/失败用 alert', '刷新/取消/备用登录按钮在键盘顺序中可达，禁用态有文本原因'],
    contract: {
      props: [{ name: 'provider', type: 'AuthProvider', required: true, description: '当前服务' }, { name: 'qrContent', type: 'QRRenderInput', required: true, description: '由 adapter/官方组件生成的二维码描述或图像；本模块仅演示原创示意 SVG' }, { name: 'state', type: 'QrState', required: true, description: 'waiting|scanned|confirming|success|expired|cancelled' }, { name: 'generation', type: 'number', required: true, description: '每次刷新递增；旧 generation 回调必须丢弃' }, { name: 'expiresAt', type: 'timestamp', required: true, description: '二维码/交易 TTL' }, { name: 'fallbackMethods', type: 'string[]', required: false, description: '手机号等备用方式' }],
      events: [{ name: 'qr-refresh', payload: '{ generation, reason: "expired" | "user" }' }, { name: 'qr-scanned', payload: '{ generation }' }, { name: 'qr-confirmed', payload: '{ generation, code }' }, { name: 'qr-cancel', payload: '{ generation }' }, { name: 'fallback-select', payload: '{ method }' }],
      stateModel: ['waiting', 'scanned', 'confirming', 'success', 'expired', 'cancelled'],
      composition: ['auth-transaction-status（可复用阶段展示）', 'auth-result-recovery（终态/失败）'],
    },
    demo: { filenamePattern: 'auth-qr-login-panel-<platform>.html', features: ['Provider 切换与 generation 递增', '等待→已扫→确认中→成功；过期/取消/刷新作废旧码', '原创示意二维码（明确不可扫描）', '备用登录插槽与状态播报'] },
  },
  {
    id: 'auth-result-recovery', name: '授权结果与错误恢复面板', category: 'authorize',
    summary: '消费 AuthErrorTaxonomy 的标准错误码，渲染严重级别、用户文案、重试策略与恢复动作，不让页面自行发明错误文案。',
    intent: '统一“取消/拒绝/过期/安全校验失败/可重试故障/账号状态”的展示和动作策略；禁止重放旧 code、无限重试、把内部错误泄露给用户。',
    mapsToTemplates: ['app-return-auth', 'phone-bind', 'identity-conflict', 'auth-entry', 'qr-login'],
    mapsToStates: ['authenticated', 'cancelled', 'denied', 'expired', 'provider_unavailable', 'state_mismatch', 'exchange_failed', 'retryable_error', 'binding_required', 'identity_conflict', 'risk_challenge'],
    errorBindings: ['AUTH_CANCELLED', 'AUTH_DENIED', 'AUTH_EXPIRED', 'AUTH_STATE_MISMATCH', 'AUTH_TRANSACTION_CONSUMED', 'AUTH_PROVIDER_UNAVAILABLE', 'AUTH_RATE_LIMITED', 'AUTH_NETWORK_RETRYABLE', 'AUTH_UPSTREAM_ERROR', 'AUTH_CODE_EXCHANGE_FAILED', 'AUTH_IDENTITY_INCOMPLETE', 'AUTH_CONFIG_INVALID', 'AUTH_BINDING_REQUIRED', 'AUTH_IDENTITY_CONFLICT', 'AUTH_ACCOUNT_DISABLED', 'AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_SESSION_ISSUE_FAILED'],
    securityNotes: ['auth.fallback.always', 'auth.logs.no-secrets', 'auth.state.bound'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['终态标题 tabindex=-1 并接收焦点；notice 用 role=status，blocking/error 用 role=alert', '错误仅展示安全文案；诊断码/内部信息不放在用户可见文本中', '主操作不超过一个；取消/拒绝不显示为红色系统错误'],
    contract: {
      props: [{ name: 'errorCode', type: 'AUTH_* | null', required: true, description: 'null 表示成功结果；否则必须存在于 AuthErrorTaxonomy' }, { name: 'context', type: '{ provider, correlationId?, retryAfter?, attempt? }', required: false, description: '脱敏上下文，用于动作与有限重试展示' }, { name: 'onAction', type: '(actionId) => void', required: false, description: '恢复动作回调；UI 不自行重放旧授权码' }],
      events: [{ name: 'recovery-action', payload: '{ actionId, code }' }, { name: 'alternative-login', payload: '{}' }, { name: 'retry-request', payload: '{ code, attempt, requireNewTransaction }' }, { name: 'support-contact', payload: '{ correlationId? }' }],
      stateModel: ['success', 'notice', 'inline-error', 'blocking-error', 'retry-available', 'retry-exhausted'],
      composition: ['auth-transaction-status（过程）', 'AuthErrorTaxonomy（错误数据源）', 'auth-provider-list（替代登录）'],
    },
    demo: { filenamePattern: 'auth-result-recovery-<platform>.html', features: ['17 个 AUTH_* 标准错误码选择器', '按 taxonomy 渲染严重级别、文案、重试策略与恢复动作', '有限重试计数与耗尽态；恢复动作事件日志', '用户取消/拒绝中性展示、安全错误阻断重试'] },
  },
  {
    id: 'phone-bind-form', name: '手机号/邮箱绑定表单', category: 'binding',
    summary: '首次第三方授权后的联系方式绑定：手机号/邮箱切换、格式校验、验证码发送倒计时、错误重试与已有账号冲突事件。',
    intent: '把验证码输入、发送节流、验证码校验与“该联系方式已有账号”分支从页面中抽出；复用现有 otp-input，不在每个登录模板中重写表单。',
    mapsToTemplates: ['phone-bind'],
    mapsToStates: ['binding_required', 'identity_conflict', 'risk_challenge', 'session_issuing', 'retryable_error'],
    errorBindings: ['AUTH_BINDING_REQUIRED', 'AUTH_IDENTITY_CONFLICT', 'AUTH_RATE_LIMITED', 'AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_ACCOUNT_DISABLED'],
    securityNotes: ['auth.no-auto-merge', 'auth.identity.server-resolved', 'auth.risk.controls', 'auth.session.own'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['手机号 inputmode=tel autocomplete=tel；邮箱 type=email autocomplete=email；有显式 label 与错误描述关联', '发送结果/倒计时用 role=status；错误用 role=alert，不自动抢焦点超过一次', '已有账号提示的每个选择按钮可区分，不以颜色作为唯一状态表达'],
    contract: {
      props: [{ name: 'contactType', type: '"phone" | "email"', required: true, default: 'phone', description: '绑定联系方式类型' }, { name: 'providerName', type: 'string', required: true, description: '已授权的第三方服务' }, { name: 'existingAccountPolicy', type: '"conflict" | "create"', required: true, description: '命中已有账号时不得静默合并：conflict 发出冲突事件' }, { name: 'code', type: '{ length, resendSeconds, ttlSeconds }', required: true, description: '验证码策略（发送节流与重试上限由服务端校验）' }],
      events: [{ name: 'code-send', payload: '{ contactType, contact }' }, { name: 'code-sent', payload: '{ contactMasked, resendAfter }' }, { name: 'bind-submit', payload: '{ contactType, contact, code }' }, { name: 'bind-conflict', payload: '{ contactMasked, hint }' }, { name: 'bind-verified', payload: '{ accountId }' }, { name: 'cancel', payload: '{}' }],
      stateModel: ['editing', 'code-sent', 'verifying', 'invalid-code', 'existing-account-conflict', 'bound'],
      composition: ['existing otp-input（验证码输入）', 'account-conflict-resolver（冲突接管）', 'auth-transaction-status（提交中）'],
    },
    demo: { filenamePattern: 'auth-phone-bind-form-<platform>.html', features: ['手机号/邮箱切换与格式校验', '发送倒计时、6 位演示码 123456、错误重试', '模拟已有账号冲突：发出 bind-conflict，不自动合并', '键盘/读屏与状态播报'] },
  },
  {
    id: 'account-conflict-resolver', name: '账号冲突 / 多账号决策器', category: 'binding',
    summary: '展示脱敏候选账号、要求明确选择“验证后绑定 / 登录已有 / 切换 / 取消”，合并前二次验证，禁止默认或静默合并。',
    intent: '把最敏感的账号合并决策标准化：候选展示有上限、默认不选择、错误与取消不改变原状态；合并影响可审计、可测试。',
    mapsToTemplates: ['identity-conflict'],
    mapsToStates: ['identity_conflict', 'risk_challenge', 'binding_required', 'authenticated', 'cancelled', 'retryable_error'],
    errorBindings: ['AUTH_IDENTITY_CONFLICT', 'AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_ACCOUNT_DISABLED', 'AUTH_SESSION_ISSUE_FAILED'],
    securityNotes: ['auth.no-auto-merge', 'auth.identity.server-resolved', 'auth.risk.controls', 'auth.redirect.exact'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['候选账号为语义列表，每项含脱敏名称、联系方式线索与当前状态', '默认焦点在标题/说明；不把合并/绑定按钮设为自动焦点，取消始终可达', '二次验证错误用 aria-describedby 关联；合并确认后焦点移到结果标题'],
    contract: {
      props: [{ name: 'providerName', type: 'string', required: true, description: '刚完成授权的服务' }, { name: 'candidates', type: 'AccountCandidate[]', required: true, description: '{ accountId, maskedName, maskedContact, lastLoginHint, linkedProviders[] }；UI 最多展示 maxVisibleCandidates' }, { name: 'maxVisibleCandidates', type: 'number', required: false, default: 2, description: '可见候选上限；更多进入切换/联系支持' }, { name: 'mergeImpact', type: 'MergeImpact', required: true, description: '{ summary, irreversible:boolean, dataScopes:string[] }' }, { name: 'verification', type: '{ codeLength:number }', required: true, description: '二次验证策略（实际验证由服务端完成）' }],
      events: [{ name: 'decision', payload: '{ choice: "verify_and_bind" | "login_existing" | "switch_account" | "cancel", accountId? }' }, { name: 'step-up-submit', payload: '{ accountId, code }' }, { name: 'merge-confirmed', payload: '{ accountId, auditId }' }, { name: 'merge-cancelled', payload: '{}' }],
      stateModel: ['conflict', 'verifying', 'merge-confirmed', 'login-existing', 'switched', 'cancelled', 'error'],
      composition: ['auth-result-recovery（错误）', 'reauth-dialog/step-up（后续 P1）', 'AccountMergePolicy（后端）'],
    },
    demo: { filenamePattern: 'auth-account-conflict-resolver-<platform>.html', features: ['脱敏候选账号列表与最多 2 项限制', '默认不选择；四种明确决策与事件日志', '合并前二次验证（演示码 123456）、不可逆影响说明', '取消/失败保持原状态、焦点与读屏'] },
  },
  {
    id: 'linked-identity-list', name: '已绑定登录方式列表', category: 'account',
    summary: '账号中心的登录方式清单：bound/unbound/reauth-required 状态、绑定、解绑确认对话框、重新认证提示与“至少保留一种方式”守卫。',
    intent: '把身份链的可见性与可逆性做成标准部件：用户能看见绑定了哪些方式，解绑前明确确认，不能移除最后一种登录方式。',
    mapsToTemplates: ['account-link'],
    mapsToStates: ['authenticated', 'consent_required', 'identity_conflict', 'cancelled', 'retryable_error'],
    errorBindings: ['AUTH_IDENTITY_CONFLICT', 'AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_SESSION_ISSUE_FAILED', 'AUTH_CANCELLED'],
    securityNotes: ['auth.logout.unbind', 'auth.no-auto-merge', 'auth.risk.controls', 'auth.session.own'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['每行是语义列表项，操作按钮有包含登录方式名称的可访问名称（如“解绑微信登录”）', '解绑确认使用 role=dialog aria-modal、标题与描述关联、Tab 焦点陷阱、Esc 取消并回焦', '绑定状态显示文字徽标（已绑定/未绑定），不只用颜色区分'],
    contract: {
      props: [{ name: 'identities', type: 'LinkedIdentity[]', required: true, description: '{ id, providerId, label, maskedAccount, status: bound|unbound|reauth-required|expiring, isPrimary?, lastUsedAt?, canUnbind? }' }, { name: 'minBound', type: 'number', required: false, default: 1, description: '至少保留的已绑定方式数量' }, { name: 'requireReauthForUnbind', type: 'boolean', required: false, default: true, description: '解绑前要求重新认证（由后端验证）' }],
      events: [{ name: 'bind-request', payload: '{ identityId, providerId }' }, { name: 'unbind-request', payload: '{ identityId }' }, { name: 'unbind-confirm', payload: '{ identityId, reauthToken? }' }, { name: 'unbind-cancel', payload: '{ identityId }' }, { name: 'guard-blocked', payload: '{ identityId, reason: "min-bound" }' }],
      stateModel: ['list','bind-authorizing','unbind-confirm','unbind-pending','unbind-cancelled','guard-blocked'],
      composition: ['auth-provider-list（绑定授权）', 'auth-result-recovery（失败反馈）', 'session-device-list（后续 P1）'],
    },
    demo: { filenamePattern: 'auth-linked-identity-list-<platform>.html', features: ['手机号 + 四个 Provider 绑定状态列表', '模拟绑定授权、解绑确认对话框（焦点陷阱/Esc/遮罩回焦）', '至少保留一种方式的守卫与事件日志', '状态徽标文本 + 可访问名称'] },
  },
] 
export const MOBILE_AUTH_COMPONENTS = [...P0_AUTH_COMPONENTS.map((item) => ({ phase: 'P0', ...item })), ...P1_MOBILE_AUTH_COMPONENTS.map((item) => ({ ...item, demo: item.demoSpec }))]

const COMPONENT_BY_ID = new Map(MOBILE_AUTH_COMPONENTS.map((item) => [item.id, item]))
const CATEGORY_BY_ID = new Map(AUTH_COMPONENT_CATEGORIES.map((category) => [category.id, category]))

const COMPONENT_CSS = `
.auth-component-card { display: flex; flex-direction: column; gap: var(--space-md); }
.auth-event-log { margin: 0; padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-bg); color: var(--color-fg-muted); font-size: var(--text-caption); line-height: 1.5; max-height: 140px; overflow: auto; overflow-wrap: anywhere; }
.auth-event-log strong { color: var(--color-fg); }
.auth-toolbar { display: flex; flex-wrap: wrap; gap: var(--space-sm); align-items: center; }
.auth-select { width: 100%; min-height: var(--touch-min); padding: 0 var(--space-sm); border: 1.5px solid var(--color-border); border-radius: var(--field-radius); background: var(--color-bg); color: var(--color-fg); font: inherit; }
.auth-mini-note { padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-surface); font-size: var(--text-caption); line-height: 1.5; color: var(--color-fg-muted); overflow-wrap: anywhere; }
.auth-divider { border: 0; border-top: 1px solid var(--color-border); margin: 0; }
.auth-kit-screen { gap: var(--space-lg); }
.auth-kit-group { display: flex; flex-direction: column; gap: var(--space-md); }
.auth-kit-grid { display: flex; flex-direction: column; gap: var(--space-md); }
.auth-kit-card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--card-radius); padding: var(--space-md); display: flex; flex-direction: column; gap: var(--space-md); min-width: 0; }
.auth-kit-card > h3 { margin: 0; font-size: max(var(--text-label), 16px); line-height: 1.3; }
.auth-kit-card > p { margin: 0; }
.auth-kit-demo { display: flex; flex-direction: column; gap: var(--space-sm); min-width: 0; }
` + P1_COMPONENT_CSS

function clone(value) { return JSON.parse(JSON.stringify(value)) }
function isObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value) }

export function listMobileAuthComponents(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const category = typeof options.category === 'string' ? options.category.trim().toLowerCase() : ''
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  const provider = typeof options.providerId === 'string' ? options.providerId.trim().toLowerCase() : ''
  const phase = typeof options.phase === 'string' ? options.phase.trim().toUpperCase() : ''
  if (category !== '' && !CATEGORY_BY_ID.has(category)) return { ok: false, error: '未知授权部件分类：' + category, available: AUTH_COMPONENT_CATEGORIES.map((item) => item.id) }
  if (provider !== '' && !['all', ...PROVIDER_IDS].includes(provider)) return { ok: false, error: '未知 providerId：' + provider, available: ['all', ...PROVIDER_IDS] }
  if (phase !== '' && !['P0', 'P1'].includes(phase)) return { ok: false, error: '未知授权部件阶段：' + phase, available: ['P0', 'P1'] }
  const items = MOBILE_AUTH_COMPONENTS.filter((item) => (category === '' || item.category === category) && (phase === '' || item.phase === phase) && (query === '' || [item.id, item.name, item.summary, item.intent, item.category, item.phase, item.mapsToTemplates.join(' '), item.contract.props.map((prop) => prop.name + ' ' + prop.description).join(' '), item.contract.events.map((event) => event.name).join(' '), item.a11y.join(' ')].join(' ').toLowerCase().includes(query)))
  return {
    ok: true, packVersion: AUTH_CONTRACTS_VERSION, count: items.length, total: MOBILE_AUTH_COMPONENTS.length,
    phaseCounts: { P0: MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P0').length, P1: MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P1').length },
    categories: AUTH_COMPONENT_CATEGORIES.map((entry) => ({ ...entry, count: MOBILE_AUTH_COMPONENTS.filter((item) => item.category === entry.id).length })),
    components: items.map((item) => ({ id: item.id, name: item.name, phase: item.phase, category: item.category, categoryLabel: CATEGORY_BY_ID.get(item.category).label, summary: item.summary, mapsToTemplates: item.mapsToTemplates.slice(), propCount: item.contract.props.length, eventCount: item.contract.events.length, errorBindings: item.errorBindings.slice(), filenamePattern: item.demo.filenamePattern })),
    next: [{ tool: 'design_mobile', args: { action: 'auth-component', componentId: '<id>' } }, { tool: 'design_mobile', args: { action: 'auth-component', componentId: '<id>', platformId: 'ios' } }, { tool: 'design_mobile', args: { action: 'auth-kit', platformId: 'ios' } }],
  }
}

export function getMobileAuthComponent(componentId) {
  const key = typeof componentId === 'string' ? componentId.trim().toLowerCase() : ''
  const item = COMPONENT_BY_ID.get(key)
  if (item === undefined) return { ok: false, error: '未知授权标准部件：' + String(componentId ?? ''), available: MOBILE_AUTH_COMPONENTS.map((entry) => entry.id) }
  return { ok: true, ...clone(item), categoryLabel: CATEGORY_BY_ID.get(item.category).label, contractsVersion: AUTH_CONTRACTS_VERSION }
}

function componentShell(platformId, eyebrow, title, lead, body) {
  return `<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>Design Hub · 授权标准部件</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll">
    <div class="screen stack-lg">
      <div class="hero"><p class="eyebrow">${eyebrow}</p><h1 tabindex="-1" id="auth-component-title">${title}</h1><p class="lead">${lead}</p></div>
      ${body}
    </div>
  </main>
</div>`
}

function providerButtonMarkup(id, attrs = '') {
  const p = PROVIDERS[id]
  return `<button type="button" class="btn btn-secondary auth-provider" data-provider="${id}" ${attrs}><span class="auth-mark" aria-hidden="true">${p.mark}</span><span class="auth-copy"><strong>${p.name}登录</strong><span>${p.action} · ${p.desc}</span></span></button>`
}

function providerChipsMarkup(provider, attr = 'data-component-provider') {
  return `<div class="chip-row" role="group" aria-label="选择登录服务">${PROVIDER_IDS.map((id) => `<button type="button" class="chip" ${attr}="${id}" aria-pressed="${id === provider ? 'true' : 'false'}">${PROVIDERS[id].name}</button>`).join('')}</div>`
}

function miniQrSvg() {
  const cells = []
  for (let row = 0; row < 13; row += 1) for (let col = 0; col < 13; col += 1) {
    const corner = (row < 3 && col < 3) || (row < 3 && col > 9) || (row > 9 && col < 3)
    if (corner) { if (row % 2 === 0 && col % 2 === 0) cells.push(`<rect x="${col * 10 + 30}" y="${row * 10 + 30}" width="10" height="10"/>`); continue }
    if ((row * 5 + col * 7 + row * col) % 4 < 2) cells.push(`<rect x="${col * 10 + 30}" y="${row * 10 + 30}" width="10" height="10"/>`)
  }
  return `<svg class="auth-qr" id="qr-component-svg" viewBox="0 0 190 190" role="img" aria-label="原创示意二维码，不可扫描"><rect x="25" y="25" width="140" height="140" fill="none" stroke="currentColor" stroke-width="1" rx="8"/>${cells.join('')}</svg>`
}

// ------------------------------------------------------------ component builders
function buildProviderList(platformId) {
  const body = `<section class="card auth-component-card" aria-labelledby="pl-title" data-auth-component="auth-provider-list">
    <div class="row between"><h2 id="pl-title">第三方登录入口矩阵</h2><span class="auth-draft-badge">P0 · entry</span></div>
    <p class="caption">统一展示可用性：ready / not-installed / disabled / loading；通过事件向表单/状态面板传递选择。本演示不发起真实授权。</p>
    <div class="auth-list" role="group" aria-label="第三方登录方式">
      ${PROVIDER_IDS.map((id) => providerButtonMarkup(id)).join('\n      ')}
      <button type="button" class="btn btn-secondary auth-provider" data-provider="phone" id="pl-fallback"><span class="auth-mark" aria-hidden="true">手</span><span class="auth-copy"><strong>手机号登录</strong><span>fallback 槽位 · 不依赖第三方 App</span></span></button>
    </div>
    <hr class="auth-divider">
    <div class="auth-toolbar"><label class="choice" for="pl-wechat-missing"><input type="checkbox" id="pl-wechat-missing"> <span>模拟微信未安装（not-installed）</span></label><label class="choice" for="pl-wecom-disabled"><input type="checkbox" id="pl-wecom-disabled"> <span>模拟企业微信维护中（disabled）</span></label></div>
    <button type="button" class="btn btn-secondary" id="pl-reset">重置演示状态</button>
    <p id="pl-status" class="notice" role="status" aria-live="polite">选择任一登录方式；事件将记录在下方。</p>
    <pre class="auth-event-log" id="pl-log" aria-live="polite"><strong>events</strong>\n—</pre>
  </section>`
  const script = [
    '(function(){',
    '  var providers = { wecom: "企业微信", wechat: "微信", douyin: "抖音", alipay: "支付宝", phone: "手机号" }; var busy = false; var logEl = document.getElementById("pl-log"); var statusEl = document.getElementById("pl-status"); var events = [];',
    '  function log(name, payload){ events.unshift(name + " " + JSON.stringify(payload)); if (events.length > 6) events.pop(); logEl.textContent = "events\\n" + events.join("\\n"); }',
    '  function render(){ var missing = document.getElementById("pl-wechat-missing").checked; var disabled = document.getElementById("pl-wecom-disabled").checked; var buttons = Array.prototype.slice.call(document.querySelectorAll(".auth-component-card [data-provider]")); buttons.forEach(function(btn){ var id = btn.getAttribute("data-provider"); var p = providers[id]; var copy = btn.querySelector(".auth-copy span"); var original = btn.getAttribute("data-original-desc") || (copy ? copy.textContent : ""); if (btn.getAttribute("data-original-desc") === null) btn.setAttribute("data-original-desc", original); if (id === "wechat" && missing) { btn.disabled = true; copy.textContent = "未安装微信客户端 · 请改用其他方式"; btn.setAttribute("aria-label", p + "登录，未安装，不可用"); } else if (id === "wecom" && disabled) { btn.disabled = true; copy.textContent = "企业微信服务维护中 · 暂不可用"; btn.setAttribute("aria-label", p + "登录，维护中，不可用"); } else { btn.disabled = busy; copy.textContent = original; btn.removeAttribute("aria-label"); } }); }',
    '  Array.prototype.slice.call(document.querySelectorAll(".auth-component-card [data-provider]")).forEach(function(btn){ btn.addEventListener("click", function(){ if (busy) return; var id = btn.getAttribute("data-provider"); if (id === "phone") { statusEl.textContent = "已选择备用方式：手机号登录；发出 fallback-select 事件（演示）。"; log("fallback-select", { method: "phone" }); return; } busy = true; render(); statusEl.textContent = "已选择 " + providers[id] + "登录，发出 select 事件并进入 loading（演示）…"; log("select", { provider: id, availability: "ready" }); window.setTimeout(function(){ busy = false; render(); statusEl.textContent = providers[id] + "入口已恢复可点击；真实接入应交给 auth-transaction-status 显示等待过程。"; }, 650); }); });',
    '  document.getElementById("pl-wechat-missing").addEventListener("change", function(){ render(); statusEl.textContent = "已切换微信可用性：not-installed 状态会隐藏不可用入口语义并提供其他方式。"; log("availability-change", { provider: "wechat", availability: document.getElementById("pl-wechat-missing").checked ? "not-installed" : "ready" }); });',
    '  document.getElementById("pl-wecom-disabled").addEventListener("change", function(){ render(); statusEl.textContent = "已切换企业微信可用性：disabled 需展示原因文本。"; log("availability-change", { provider: "wecom", availability: document.getElementById("pl-wecom-disabled").checked ? "disabled" : "ready" }); });',
    '  document.getElementById("pl-reset").addEventListener("click", function(){ document.getElementById("pl-wechat-missing").checked = false; document.getElementById("pl-wecom-disabled").checked = false; events = []; busy = false; render(); logEl.textContent = "events\\n—"; statusEl.textContent = "已重置演示状态；未发生任何真实授权。"; });',
    '  document.getElementById("pl-fallback").setAttribute("data-original-desc", "fallback 槽位 · 不依赖第三方 App"); render();',
    '})();',
  ].join('\n')
  return { markup: componentShell(platformId, '标准化部件 · ENTRY', '第三方登录入口矩阵', '统一可用性、加载与 fallback 的 Provider 入口部件。', body), script }
}

function buildScopeConsent(platformId) {
  const body = `<section class="card auth-component-card" aria-labelledby="sc-title" data-auth-component="auth-scope-consent">
    <div class="row between"><h2 id="sc-title">授权范围同意卡</h2><span class="auth-draft-badge">P0 · authorize</span></div>
    <p class="caption">必需 scope 不可取消；可选 scope 默认未勾选。同意后输出带 policyVersion 的记录，供服务端留痕。</p>
    ${providerChipsMarkup('wechat', 'data-sc-provider')}
    <div class="auth-mini-note" id="sc-service-note">微信：基础应用身份标识用于识别本次登录；可选头像昵称用于个人资料展示。</div>
    <fieldset class="fieldset-reset" style="border:0;padding:0;margin:0;min-width:0"><legend class="sr-only">授权范围</legend>
      <div class="auth-list">
        <label class="choice" for="sc-required"><input type="checkbox" id="sc-required" checked disabled> <span>基础身份标识（必需）<br><span class="caption">用于识别本次登录；不包含手机号、通讯录或好友列表。</span></span></label>
        <label class="choice" for="sc-optional"><input type="checkbox" id="sc-optional"> <span>头像与昵称（可选）<br><span class="caption">用于完善个人资料；不勾选也可继续登录，之后可撤销授权。</span></span></label>
      </div>
    </fieldset>
    <p class="caption">policyVersion：<code>demo-policy-2026-12</code> · 选择变化实时记录在事件日志中。</p>
    <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="sc-accept">同意并继续</button><button type="button" class="btn btn-secondary grow" id="sc-decline">暂不授权</button></div>
    <p id="sc-status" class="notice" role="status" aria-live="polite">尚未同意；可选项默认未勾选。</p>
    <pre class="auth-event-log" id="sc-log" aria-live="polite"><strong>events</strong>\n—</pre>
  </section>`
  const script = [
    '(function(){',
    '  var notes = { wecom: "企业微信：成员 userid 或非成员 openid（服务端换取）；可选资料仅在 snsapi_privateinfo 且必需时申请。", wechat: "微信：基础应用身份标识用于识别本次登录；可选头像昵称用于个人资料展示。", douyin: "抖音：基础 open_id（应用级）；可选公开资料用于个人资料展示。", alipay: "支付宝：auth_base 基础授权 / auth_user 主动同意；可选资料仅在 auth_user 且功能需要时获取。" };',
    '  var current = "wechat"; var logEl = document.getElementById("sc-log"); var statusEl = document.getElementById("sc-status"); var optional = document.getElementById("sc-optional"); var events = [];',
    '  function log(name, payload){ events.unshift(name + " " + JSON.stringify(payload)); if (events.length > 6) events.pop(); logEl.textContent = "events\\n" + events.join("\\n"); }',
    '  function selectedIds(){ return optional.checked ? ["basic_identity", "profile_optional"] : ["basic_identity"]; }',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-sc-provider]")).forEach(function(btn){ btn.addEventListener("click", function(){ current = btn.getAttribute("data-sc-provider"); Array.prototype.slice.call(document.querySelectorAll("[data-sc-provider]")).forEach(function(x){ x.setAttribute("aria-pressed", x === btn ? "true" : "false"); }); document.getElementById("sc-service-note").textContent = notes[current]; statusEl.textContent = "已切换服务为" + ({ wecom: "企业微信", wechat: "微信", douyin: "抖音", alipay: "支付宝" })[current] + "；请重新确认授权范围。"; log("consent-change", { providerId: current, scopeIds: selectedIds(), requiredScopeIds: ["basic_identity"], optionalScopeIds: optional.checked ? ["profile_optional"] : [] }); }); });',
    '  optional.addEventListener("change", function(){ statusEl.textContent = optional.checked ? "已选择可选头像昵称；同意记录将包含 profile_optional。" : "已取消可选头像昵称；仅保留必需基础身份标识。"; log("consent-change", { providerId: current, scopeIds: selectedIds(), requiredScopeIds: ["basic_identity"], optionalScopeIds: optional.checked ? ["profile_optional"] : [] }); });',
    '  document.getElementById("sc-accept").addEventListener("click", function(){ statusEl.textContent = "已同意并继续（演示）：将记录同意范围与 policyVersion；真实接入请携带记录版本并由服务端保存。"; log("consent-accepted", { providerId: current, scopeIds: selectedIds(), requiredScopeIds: ["basic_identity"], optionalScopeIds: optional.checked ? ["profile_optional"] : [], policyVersion: "demo-policy-2026-12" }); });',
    '  document.getElementById("sc-decline").addEventListener("click", function(){ statusEl.textContent = "已暂不授权：不发起拉起、不记录同意；请保留其他登录方式。"; log("consent-declined", { providerId: current, reason: "declined" }); });',
    '  logEl.textContent = "events\\n—";',
    '})();',
  ].join('\n')
  return { markup: componentShell(platformId, '标准化部件 · AUTHORIZE', '授权范围同意卡', '最小权限、必需/可选区分、可审计的授权同意事件。', body), script }
}

function buildTransactionStatus(platformId) {
  const body = `<section class="card auth-component-card" aria-labelledby="ts-title" data-auth-component="auth-transaction-status">
    <div class="row between"><h2 id="ts-title">授权交易状态面板</h2><span class="auth-draft-badge">P0 · authorize</span></div>
    <p class="caption">统一阶段展示与恢复策略：取消/拒绝是正常终态；可重试故障最多 3 次且每次必须开启新 transaction；安全校验失败不重试。</p>
    <div class="auth-toolbar"><span class="auth-state-badge is-on" id="ts-phase-badge">idle</span><span id="ts-provider-label" class="caption">服务：微信</span></div>
    <p id="ts-desc" class="auth-mini-note">选择阶段或模拟错误，观察状态面板如何变化；本演示不打开任何外部 App。</p>
    <div class="auth-toolbar" role="group" aria-label="模拟流程阶段"><button type="button" class="btn btn-secondary btn-sm" data-ts-phase="provider_launching">正在打开</button><button type="button" class="btn btn-secondary btn-sm" data-ts-phase="provider_authorizing">等待确认</button><button type="button" class="btn btn-secondary btn-sm" data-ts-phase="callback_received">已返回</button><button type="button" class="btn btn-secondary btn-sm" data-ts-phase="exchanging_code">服务端换取</button><button type="button" class="btn btn-secondary btn-sm" data-ts-phase="resolving_identity">解析身份</button></div>
    <div class="auth-toolbar" role="group" aria-label="模拟终态"><button type="button" class="btn btn-secondary btn-sm" data-ts-terminal="cancelled">模拟中止</button><button type="button" class="btn btn-secondary btn-sm" data-ts-terminal="expired">模拟过期</button><button type="button" class="btn btn-secondary btn-sm" data-ts-terminal="unavailable">模拟不可用</button><button type="button" class="btn btn-secondary btn-sm" data-ts-terminal="mismatch">模拟 state 不匹配</button><button type="button" class="btn btn-secondary btn-sm" data-ts-terminal="retryable">模拟可重试网络错误</button></div>
    <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="ts-action">发出事件/重试</button><button type="button" class="btn btn-secondary grow" id="ts-reset">重置</button></div>
    <p id="ts-status" class="notice" role="status" aria-live="polite">当前为 idle；尚未开始授权。</p>
    <pre class="auth-event-log" id="ts-log" aria-live="polite"><strong>events</strong>\n—</pre>
  </section>`
  const script = [
    '(function(){',
    '  var phase = "idle"; var attempts = 0; var maxAttempts = 3; var provider = "微信"; var logEl = document.getElementById("ts-log"); var statusEl = document.getElementById("ts-status"); var badge = document.getElementById("ts-phase-badge"); var descEl = document.getElementById("ts-desc"); var actionBtn = document.getElementById("ts-action"); var events = [];',
    '  var labels = { idle: "idle", provider_launching: "provider_launching", provider_authorizing: "provider_authorizing", callback_received: "callback_received", exchanging_code: "exchanging_code", resolving_identity: "resolving_identity", cancelled: "cancelled", expired: "expired", provider_unavailable: "provider_unavailable", state_mismatch: "state_mismatch", retryable_error: "retryable_error" };',
    '  var descs = { idle: "选择阶段或模拟错误，观察状态面板如何变化；本演示不打开任何外部 App。", provider_launching: "正在打开" + provider + "授权（演示）…此阶段通常允许用户返回中止，禁止重复发起。", provider_authorizing: "等待第三方确认（演示）…用户可能允许、拒绝、取消或超时；不要自动循环拉起。", callback_received: "已收到授权回调（演示）…先校验 state/transaction，通过前不得换取 code。", exchanging_code: "服务端换取凭证（演示）…客户端不接触 secret；失败时区分可重试网络故障与无效 code。", resolving_identity: "解析/规范化身份（演示）…身份只信服务端换取结果，不展示内部 openid。", cancelled: "用户已中止等待，尚未登录。旧 transaction 作废，可主动重新开始或使用其他方式。", expired: "授权码/交易已过期，旧交易作废；重新发起将生成新 transaction 与新的授权码。", provider_unavailable: "Provider 未安装/版本不支持/不可用；不循环拉起，提供安装或替代登录。", state_mismatch: "state 不匹配或交易已使用：安全失败，不换码、不自动重试，记录脱敏安全事件。", retryable_error: "可重试网络错误：仅允许有限重试（最多 3 次），每次重试必须开启新 transaction，不复用旧 code。" };',
    '  function log(name, payload){ events.unshift(name + " " + JSON.stringify(payload)); if (events.length > 6) events.pop(); logEl.textContent = "events\\n" + events.join("\\n"); }',
    '  function setPhase(next){ phase = next; badge.textContent = labels[next] || next; badge.className = "auth-state-badge" + ((next === "cancelled" || next === "expired" || next === "state_mismatch" || next === "retryable_error" || next === "provider_unavailable") ? "" : " is-on"); descEl.textContent = descs[next] || ""; var terminal = ["cancelled","expired","provider_unavailable","state_mismatch","retryable_error"].indexOf(next) >= 0; statusEl.setAttribute("role", terminal && next !== "cancelled" ? "alert" : "status"); statusEl.textContent = (descs[next] || "") + (next === "retryable_error" ? "（尝试 " + attempts + "/" + maxAttempts + "）" : ""); actionBtn.textContent = next === "retryable_error" ? (attempts >= maxAttempts ? "重试已耗尽" : "有限重试（重新生成 transaction）") : (terminal ? "发起新授权" : "中止等待"); actionBtn.disabled = next === "retryable_error" && attempts >= maxAttempts; log("state-change", { phase: next, attempts: attempts }); }',
    '  function startNew(){ attempts = 0; setPhase("provider_launching"); }',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-ts-phase]")).forEach(function(btn){ btn.addEventListener("click", function(){ if (["cancelled","expired","provider_unavailable","state_mismatch","retryable_error"].indexOf(phase) >= 0) { return; } setPhase(btn.getAttribute("data-ts-phase")); }); });',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-ts-terminal]")).forEach(function(btn){ btn.addEventListener("click", function(){ var t = btn.getAttribute("data-ts-terminal"); if (t === "retryable") { attempts = phase === "retryable_error" ? attempts : 1; setPhase("retryable_error"); } else if (t === "cancelled") { log("abort", { reason: "user" }); setPhase("cancelled"); } else if (t === "expired") { setPhase("expired"); } else if (t === "unavailable") { setPhase("provider_unavailable"); } else { setPhase("state_mismatch"); } }); });',
    '  actionBtn.addEventListener("click", function(){ if (phase === "retryable_error") { if (attempts >= maxAttempts) { statusEl.textContent = "已达到 3 次重试上限；演示要求改用其他登录方式或稍后再试，不继续重试旧授权码。"; return; } attempts += 1; log("limited-retry", { attempt: attempts, newTransactionRequired: true }); setPhase("retryable_error"); statusEl.textContent = "第 " + attempts + " 次重试：已创建新的 transaction（演示）；不得重放旧 code。"; } else if (phase === "provider_launching" || phase === "provider_authorizing") { log("abort", { reason: "user" }); setPhase("cancelled"); } else { startNew(); } });',
    '  document.getElementById("ts-reset").addEventListener("click", function(){ attempts = 0; events = []; logEl.textContent = "events\\n—"; setPhase("idle"); });',
    '})();',
  ].join('\n')
  return { markup: componentShell(platformId, '标准化部件 · AUTHORIZE', '授权交易状态面板', '把等待、校验、中止与有限重试收进一个可复用的状态部件。', body), script }
}

function buildQrPanel(platformId) {
  const body = `<section class="card auth-component-card" aria-labelledby="qr-title" data-auth-component="qr-login-panel">
    <div class="row between"><h2 id="qr-title" tabindex="-1">扫码登录面板</h2><span class="auth-draft-badge">P0 · authorize</span></div>
    <p class="caption">展示层状态机与后端交易分离：每次刷新递增 generation 并作废旧码；二维码由 Provider adapter/官方组件提供，本页为原创示意。</p>
    ${providerChipsMarkup('wechat', 'data-qrp-provider')}
    <div class="auth-qr-wrap"><div id="qrp-qr-visual" aria-hidden="true">${miniQrSvg()}</div><p class="auth-qr-state" id="qrp-state-title">等待扫码</p><div class="row"><span class="auth-state-badge" id="qrp-generation">generation 1</span><span class="auth-state-badge" id="qrp-ttl">TTL 99s</span></div><p class="caption auth-qr-sub" id="qrp-desc">请使用 <strong id="qrp-provider-name">微信</strong> 客户端扫描示意二维码；此图不可扫描。</p></div>
    <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="qrp-scan">模拟已扫码</button><button type="button" class="btn btn-secondary grow" id="qrp-confirm">模拟手机确认</button></div>
    <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-secondary grow" id="qrp-expire">模拟过期</button><button type="button" class="btn btn-secondary grow" id="qrp-refresh">刷新二维码</button></div>
    <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-secondary grow" id="qrp-cancel">取消扫码</button><button type="button" class="btn btn-secondary grow" id="qrp-fallback">备用登录</button></div>
    <p id="qrp-status" class="notice" role="status" aria-live="polite">等待扫码；刷新会生成新 generation 并作废旧交易。</p>
    <pre class="auth-event-log" id="qrp-log" aria-live="polite"><strong>events</strong>\n—</pre>
  </section>`
  const script = [
    '(function(){',
    '  var state = "waiting"; var generation = 1; var provider = "wechat"; var ttl = 99; var timer = null; var pnames = { wecom: "企业微信", wechat: "微信", douyin: "抖音", alipay: "支付宝" }; var labels = { waiting: "等待扫码", scanned: "已扫码，待确认", confirming: "手机确认中（演示）", success: "登录成功（演示）", expired: "二维码已过期", cancelled: "已取消扫码" };',
    '  var statusEl = document.getElementById("qrp-status"); var descEl = document.getElementById("qrp-desc"); var titleEl = document.getElementById("qrp-state-title"); var logEl = document.getElementById("qrp-log"); var events = [];',
    '  function log(name, payload){ events.unshift(name + " " + JSON.stringify(payload)); if (events.length > 7) events.pop(); logEl.textContent = "events\\n" + events.join("\\n"); }',
    '  function render(){ titleEl.textContent = labels[state]; document.getElementById("qrp-generation").textContent = "generation " + generation; document.getElementById("qrp-ttl").textContent = state === "expired" ? "TTL 0s" : "TTL " + ttl + "s"; document.getElementById("qrp-qr-visual").firstElementChild.classList.toggle("is-dim", state !== "waiting" && state !== "scanned"); document.getElementById("qrp-provider-name").textContent = pnames[provider]; }',
    '  function setState(next, note){ state = next; render(); statusEl.textContent = note || ({ waiting: "等待扫码（generation " + generation + "）。", scanned: "已收到扫码事件，等待手机确认；尚未登录。", confirming: "正在等待手机端确认（演示）…", success: "手机已确认（演示）；真实接入由服务端校验 state 并换取身份、签发本地会话。", expired: "二维码/transaction 已过期，请刷新生成新 generation；旧码不可复用。", cancelled: "已取消扫码，旧 generation 作废；尚未登录。" })[next]; statusEl.setAttribute("role", next === "expired" ? "alert" : "status"); log("qr-state", { state: next, generation: generation, provider: provider }); }',
    '  function startGeneration(reason){ generation += 1; ttl = 99; state = "waiting"; render(); document.getElementById("qrp-ttl").textContent = "TTL 99s"; statusEl.textContent = "已刷新为 generation " + generation + "（" + reason + "）；旧 generation 的回调将被丢弃，需重新扫码。"; statusEl.setAttribute("role", "status"); log("qr-refresh", { generation: generation, reason: reason }); titleEl.focus(); }',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-qrp-provider]")).forEach(function(btn){ btn.addEventListener("click", function(){ provider = btn.getAttribute("data-qrp-provider"); Array.prototype.slice.call(document.querySelectorAll("[data-qrp-provider]")).forEach(function(x){ x.setAttribute("aria-pressed", x === btn ? "true" : "false"); }); startGeneration("provider-change"); }); });',
    '  document.getElementById("qrp-scan").addEventListener("click", function(){ if (state !== "waiting") { statusEl.textContent = "仅 waiting 状态可模拟已扫码；当前为" + labels[state] + "。"; return; } setState("scanned"); log("qr-scanned", { generation: generation }); });',
    '  document.getElementById("qrp-confirm").addEventListener("click", function(){ if (state !== "scanned" && state !== "confirming") { statusEl.textContent = "需先模拟已扫码；当前为" + labels[state] + "。"; return; } setState("confirming"); window.setTimeout(function(){ if (state === "confirming") { setState("success"); log("qr-confirmed", { generation: generation, code: "<server-only-demo>" }); } }, 500); });',
    '  document.getElementById("qrp-expire").addEventListener("click", function(){ if (state === "success") { statusEl.textContent = "已成功（演示）；刷新可开始新一轮。"; return; } ttl = 0; setState("expired"); });',
    '  document.getElementById("qrp-refresh").addEventListener("click", function(){ startGeneration("user-refresh"); });',
    '  document.getElementById("qrp-cancel").addEventListener("click", function(){ if (state === "success") { statusEl.textContent = "本轮已成功（演示）；如需重新开始请刷新。"; return; } setState("cancelled"); log("qr-cancel", { generation: generation }); });',
    '  document.getElementById("qrp-fallback").addEventListener("click", function(){ statusEl.textContent = "已请求备用登录方法（演示）：将发出 fallback-select 事件并展示手机号/其他方式，不继续等待扫码。"; log("fallback-select", { method: "phone" }); statusEl.setAttribute("role", "status"); });',
    '  render(); logEl.textContent = "events\\n—";',
    '})();',
  ].join('\n')
  return { markup: componentShell(platformId, '标准化部件 · AUTHORIZE', '扫码登录面板', 'generation/TTL 与过期/刷新/取消规则统一的二维码状态部件。', body), script }
}

function buildResultRecovery(platformId) {
  const errorOptions = AUTH_ERROR_TAXONOMY.map((item) => `<option value="${item.code}">${item.code} · ${item.category}</option>`).join('')
  const body = `<section class="card auth-component-card" aria-labelledby="ar-title" data-auth-component="auth-result-recovery">
    <div class="row between"><h2 id="ar-title">授权结果与错误恢复面板</h2><span class="auth-draft-badge">P0 · authorize</span></div>
    <p class="caption">数据源：<code>AuthErrorTaxonomy</code>（17 个标准错误码）；面板只依据标准码渲染，不接收未经映射的原始 Provider 错误。</p>
    <div class="field"><label for="ar-code">选择标准错误码（或成功结果）</label><div class="input-wrap"><select id="ar-code" class="auth-select"><option value="">success · 登录成功</option>${errorOptions}</select></div></div>
    <div id="ar-result" class="stack" aria-live="polite"></div>
    <p id="ar-status" class="notice" role="status" aria-live="polite">选择一个错误码以查看标准文案、重试策略与恢复动作。</p>
    <pre class="auth-event-log" id="ar-log"><strong>events</strong>\n—</pre>
  </section>`
  const script = [
    '(function(){',
    '  var taxonomy = ' + JSON.stringify(AUTH_ERROR_TAXONOMY).replace(/</g, '\\u003c') + ';',
    '  var byCode = {}; taxonomy.forEach(function(item){ byCode[item.code] = item; }); var attempts = 0; var currentCode = ""; var current = null; var logEl = document.getElementById("ar-log"); var events = []; var resultEl = document.getElementById("ar-result"); var statusEl = document.getElementById("ar-status");',
    '  function log(name, payload){ events.unshift(name + " " + JSON.stringify(payload)); if (events.length > 6) events.pop(); logEl.textContent = "events\\n" + events.join("\\n"); }',
    '  function render(){ resultEl.innerHTML = ""; statusEl.setAttribute("role", "status"); var wrap = document.createElement("div"); wrap.className = "stack"; var head = document.createElement("div"); head.className = "row between"; var h = document.createElement("h3"); h.tabIndex = -1; h.id = "ar-result-title"; h.style.margin = "0"; h.style.fontSize = "var(--text-title)"; h.style.lineHeight = "1.2"; var badge = document.createElement("span"); badge.className = "auth-state-badge" + (current === null || current.severity === "info" ? "" : " is-on");',
    '    if (current === null) { h.textContent = "登录成功（演示）"; badge.textContent = "success"; wrap.appendChild(head); head.appendChild(h); head.appendChild(badge); var ok = document.createElement("p"); ok.className = "auth-mini-note"; ok.textContent = "已通过授权并签发本地会话（演示）。无错误码；可进入目标页面或到账号中心管理登录方式。"; wrap.appendChild(ok); resultEl.appendChild(wrap); return; }',
    '    h.textContent = current.defaultMessage; badge.textContent = current.category + " · " + current.severity; wrap.appendChild(head); head.appendChild(h); head.appendChild(badge);',
    '    var meta = document.createElement("p"); meta.className = "auth-mini-note"; meta.textContent = "code=" + current.code + " · flowState=" + current.flowState + " · messageKey=" + current.messageKey + " · retry mode=" + current.retryPolicy.mode + (current.retryPolicy.maxAttempts ? "（最多 " + current.retryPolicy.maxAttempts + " 次）" : "") + " · 新 transaction=" + (current.retryPolicy.requiresNewTransaction ? "必需" : "不需要"); wrap.appendChild(meta);',
    '    var actions = document.createElement("div"); actions.className = "row"; actions.style.flexWrap = "wrap"; actions.style.gap = "var(--space-sm)"; current.actions.forEach(function(action, index){ var b = document.createElement("button"); b.type = "button"; b.className = "btn " + (action.primary ? "btn-primary" : "btn-secondary") + " grow"; b.textContent = action.label; b.setAttribute("data-ar-action", action.id); b.disabled = current.code === "AUTH_SESSION_ISSUE_FAILED" && action.id === "limited_retry" && attempts >= 2; actions.appendChild(b); }); wrap.appendChild(actions);',
    '    resultEl.appendChild(wrap); if (current.severity === "error" || current.presentation === "blocking") statusEl.setAttribute("role", "alert"); statusEl.textContent = current.defaultMessage + "（展示来自标准错误码；不会显示任何原始 token/密钥/内部错误。）"; log("render-error", { code: current.code, flowState: current.flowState, retryable: current.retryPolicy.mode }); }',
    '  function choose(code){ currentCode = code; attempts = 0; current = code === "" ? null : (byCode[code] || null); render(); }',
    '  document.getElementById("ar-code").addEventListener("change", function(e){ choose(e.target.value); log("select-code", { errorCode: e.target.value }); });',
    '  resultEl.addEventListener("click", function(e){ var btn = e.target.closest ? e.target.closest("[data-ar-action]") : null; if (!btn) return; var id = btn.getAttribute("data-ar-action"); if (current && id === "limited_retry") { var max = current.retryPolicy.maxAttempts || 0; if (attempts >= max) { statusEl.textContent = "已达到该错误码的有限重试上限；请改用替代登录方式或稍后再试。"; statusEl.setAttribute("role", "alert"); log("retry-exhausted", { code: current.code, maxAttempts: max }); return; } attempts += 1; log("limited-retry", { code: current.code, attempt: attempts, newTransactionRequired: current.retryPolicy.requiresNewTransaction }); statusEl.textContent = "第 " + attempts + "/" + max + " 次重试（演示）：" + (current.retryPolicy.requiresNewTransaction ? "将开启新 transaction，禁止重放旧授权码。" : "由幂等会话签发重试，不复用 Provider code。"); statusEl.setAttribute("role", "status"); render(); return; } log("recovery-action", { actionId: id, code: current ? current.code : "success" }); statusEl.textContent = "已发出恢复动作 recovery-action：" + id + "（演示）；真实产品由外层路由/页面执行对应流程。"; statusEl.setAttribute("role", "status"); });',
    '  document.getElementById("ar-code").value = "AUTH_CANCELLED"; choose("AUTH_CANCELLED"); logEl.textContent = "events\\n—";',
    '})();',
  ].join('\n')
  return { markup: componentShell(platformId, '标准化部件 · AUTHORIZE', '授权结果与错误恢复面板', '消费 AuthErrorTaxonomy 的数据驱动结果/错误面板。', body), script }
}

function buildPhoneBindForm(platformId) {
  const body = `<section class="card auth-component-card" aria-labelledby="pb-title" data-auth-component="phone-bind-form">
    <div class="row between"><h2 id="pb-title">手机号 / 邮箱绑定表单</h2><span class="auth-draft-badge">P0 · binding</span></div>
    <p class="caption">组合已有 otp-input 语义与通用校验；联系方式发送节流由服务端再次校验。演示码 123456，不发送真实短信/邮件。</p>
    <div class="chip-row" role="group" aria-label="选择绑定联系方式类型"><button type="button" class="chip" data-pb-type="phone" aria-pressed="true">手机号</button><button type="button" class="chip" data-pb-type="email" aria-pressed="false">邮箱</button></div>
    <div class="field"><label for="pb-contact" id="pb-contact-label">手机号</label><div class="input-wrap"><input id="pb-contact" type="tel" inputmode="numeric" autocomplete="tel" maxlength="11" placeholder="请输入 11 位手机号（演示）" aria-describedby="pb-contact-error"></div><p id="pb-contact-error" class="field-error" role="alert" hidden>请输入 11 位手机号。</p></div>
    <div class="field"><label for="pb-code">验证码</label><div class="auth-code-row"><div class="input-wrap"><input id="pb-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 位演示码" aria-describedby="pb-code-error"></div><button type="button" class="btn btn-secondary" id="pb-send">获取验证码</button></div><p id="pb-code-error" class="field-error" role="alert" hidden>验证码应为 6 位数字；演示码为 123456。</p></div>
    <label class="choice" for="pb-existing"><input type="checkbox" id="pb-existing"> <span>模拟“该联系方式已有账号”（发出 bind-conflict，不自动合并）</span></label>
    <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="pb-submit">绑定并登录（演示）</button><button type="button" class="btn btn-secondary grow" id="pb-cancel">取消</button></div>
    <p id="pb-status" class="notice" role="status" aria-live="polite">请选择联系方式类型并填写信息。</p>
    <pre class="auth-event-log" id="pb-log" aria-live="polite"><strong>events</strong>\n—</pre>
  </section>`
  const script = [
    '(function(){',
    '  var type = "phone"; var countdown = 0; var timer = null; var logEl = document.getElementById("pb-log"); var statusEl = document.getElementById("pb-status"); var contact = document.getElementById("pb-contact"); var code = document.getElementById("pb-code"); var sendBtn = document.getElementById("pb-send"); var events = [];',
    '  function log(name, payload){ events.unshift(name + " " + JSON.stringify(payload)); if (events.length > 6) events.pop(); logEl.textContent = "events\\n" + events.join("\\n"); }',
    '  function setErr(id, show, message){ var el = document.getElementById(id); el.hidden = !show; if (message) el.textContent = message; }',
    '  function mask(value){ if (type === "phone") return value.slice(0,3) + "****" + value.slice(-4); var at = value.indexOf("@"); return (at > 1 ? value.slice(0,1) + "***" + value.slice(at - 1) : "***" + value.slice(at)); }',
    '  function validateContact(){ var raw = contact.value.trim(); if (type === "phone") { if (!/^1\\d{10}$/.test(raw.replace(/\\s+/g, ""))) { setErr("pb-contact-error", true, "请输入 11 位手机号。"); contact.setAttribute("aria-invalid", "true"); contact.focus(); return ""; } raw = raw.replace(/\\s+/g, ""); } else { if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(raw)) { setErr("pb-contact-error", true, "请输入有效邮箱地址。"); contact.setAttribute("aria-invalid", "true"); contact.focus(); return ""; } } setErr("pb-contact-error", false); contact.removeAttribute("aria-invalid"); return raw; }',
    '  function render(){ document.getElementById("pb-contact-label").textContent = type === "phone" ? "手机号" : "邮箱地址"; contact.setAttribute("type", type === "phone" ? "tel" : "email"); contact.setAttribute("inputmode", type === "phone" ? "numeric" : "email"); contact.setAttribute("autocomplete", type === "phone" ? "tel" : "email"); contact.setAttribute("maxlength", type === "phone" ? "11" : "120"); contact.setAttribute("placeholder", type === "phone" ? "请输入 11 位手机号（演示）" : "请输入邮箱地址（演示）"); Array.prototype.slice.call(document.querySelectorAll("[data-pb-type]")).forEach(function(btn){ btn.setAttribute("aria-pressed", btn.getAttribute("data-pb-type") === type ? "true" : "false"); }); }',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-pb-type]")).forEach(function(btn){ btn.addEventListener("click", function(){ if (countdown > 0) { statusEl.textContent = "验证码发送倒计时中，暂不能切换联系方式类型。"; return; } type = btn.getAttribute("data-pb-type"); contact.value = ""; code.value = ""; setErr("pb-contact-error", false); setErr("pb-code-error", false); render(); statusEl.textContent = "已切换为" + (type === "phone" ? "手机号" : "邮箱") + "绑定；请填写对应联系方式。"; log("contact-type-change", { contactType: type }); contact.focus(); }); });',
    '  sendBtn.addEventListener("click", function(){ if (countdown > 0) return; var raw = validateContact(); if (raw === "") return; code.focus(); log("code-send", { contactType: type, contactMasked: mask(raw) }); statusEl.textContent = "演示验证码 123456 已“发送”至 " + mask(raw) + "（不发送真实短信/邮件）。"; countdown = 10; sendBtn.disabled = true; sendBtn.textContent = countdown + "s 后重发"; timer = window.setInterval(function(){ countdown -= 1; if (countdown <= 0) { window.clearInterval(timer); sendBtn.disabled = false; sendBtn.textContent = "重新获取"; } else { sendBtn.textContent = countdown + "s 后重发"; } }, 1000); });',
    '  document.getElementById("pb-submit").addEventListener("click", function(){ var raw = validateContact(); if (raw === "") return; if (!/^\\d{6}$/.test(code.value.trim())) { setErr("pb-code-error", true, "验证码应为 6 位数字；演示码为 123456。"); code.setAttribute("aria-invalid", "true"); code.focus(); statusEl.textContent = "请填写 6 位验证码（演示码 123456）。"; statusEl.setAttribute("role", "alert"); return; } if (code.value.trim() !== "123456") { setErr("pb-code-error", true, "验证码不正确（演示码为 123456）。"); code.setAttribute("aria-invalid", "true"); code.focus(); statusEl.textContent = "验证码不正确，请重试（演示码 123456）。"; statusEl.setAttribute("role", "alert"); log("bind-error", { reason: "invalid-code" }); return; } setErr("pb-code-error", false); code.removeAttribute("aria-invalid"); var ok = { contactType: type, contactMasked: mask(raw) }; log("bind-submit", ok); if (document.getElementById("pb-existing").checked) { log("bind-conflict", { contactType: type, contactMasked: mask(raw), hint: "existing-account（脱敏演示）" }); statusEl.textContent = "已发出 bind-conflict 事件：该联系方式已有账号。由 account-conflict-resolver 接管，绝不自动合并。"; statusEl.setAttribute("role", "status"); return; } log("bind-verified", { contactType: type, contactMasked: mask(raw), accountId: "demo-account-new" }); statusEl.textContent = "绑定并登录成功（演示）：已通过联系方式验证；真实接入将写入绑定关系并签发本地会话。"; statusEl.setAttribute("role", "status"); });',
    '  document.getElementById("pb-cancel").addEventListener("click", function(){ log("cancel", {}); statusEl.textContent = "已取消绑定，保持未登录；可返回其他登录方式。"; statusEl.setAttribute("role", "status"); });',
    '  render(); logEl.textContent = "events\\n—";',
    '})();',
  ].join('\n')
  return { markup: componentShell(platformId, '标准化部件 · BINDING', '手机号 / 邮箱绑定表单', '复用 otp-input 语义，覆盖联系方式校验、发送节流与已有账号冲突事件。', body), script }
}

function buildConflictResolver(platformId) {
  const body = `<section class="card auth-component-card" aria-labelledby="cr-title" data-auth-component="account-conflict-resolver">
    <div class="row between"><h2 id="cr-title" tabindex="-1">账号冲突 / 多账号决策器</h2><span class="auth-draft-badge">P0 · binding</span></div>
    <p class="caption">默认不选择、不自动合并；候选账号脱敏展示，最多可见 2 个；合并前必须二次验证并确认不可逆影响。</p>
    <div class="auth-mini-note">检测到抖音授权身份已绑定到另一个账号，同时当前设备已登录“当前账号”。请验证并明确选择处理方式；取消不会改变任何账号。</div>
    <ul class="auth-list" id="cr-candidates" style="list-style:none;padding:0;margin:0" aria-label="候选账号（脱敏线索）">
      <li class="auth-identity-row"><span class="auth-mark" aria-hidden="true">A</span><span class="auth-identity-copy"><strong>当前账号 · 林**</strong><span class="caption">138****8000 · 最近登录：微信/手机号 · 当前浏览器已登录</span></span><span class="auth-state-badge is-on">当前</span></li>
      <li class="auth-identity-row"><span class="auth-mark" aria-hidden="true">B</span><span class="auth-identity-copy"><strong>已有账号 · 林**</strong><span class="caption">139****4821 · 已绑定：抖音（demo_dy_7A1C）· 最近登录 12 天前</span></span><span class="auth-state-badge">已有</span></li>
    </ul>
    <div class="auth-toolbar" role="group" aria-label="冲突处理决策"><button type="button" class="btn btn-secondary" id="cr-verify-start">验证后绑定到当前账号</button><button type="button" class="btn btn-secondary" id="cr-login-existing">登录已有账号</button><button type="button" class="btn btn-secondary" id="cr-switch">切换其他账号</button><button type="button" class="btn btn-secondary" id="cr-cancel">取消</button></div>
    <div id="cr-verify" class="stack" hidden aria-labelledby="cr-verify-title"><h3 id="cr-verify-title" style="margin:0;font-size:var(--text-title)">二次验证并确认合并（演示）</h3><p class="caption">将把抖音身份绑定到当前账号，并合并已有账号的登录方式、昵称头像等资料（演示范围）。<strong>此操作不可逆</strong>；合并后两个账号的登录方式会汇入同一账号。</p><div class="field"><label for="cr-code">二次验证码</label><div class="input-wrap"><input id="cr-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 位演示码（123456）" aria-describedby="cr-error"></div><p id="cr-error" class="field-error" role="alert" hidden>验证码不正确，请使用演示码 123456。</p></div><div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="cr-confirm">确认合并并登录（演示）</button><button type="button" class="btn btn-secondary grow" id="cr-back">返回，不合并</button></div></div>
    <p id="cr-status" class="notice" role="status" aria-live="polite">尚未执行任何操作。默认不会合并账号或变更当前登录状态。</p>
    <pre class="auth-event-log" id="cr-log" aria-live="polite"><strong>events</strong>\n—</pre>
  </section>`
  const script = [
    '(function(){',
    '  var logEl = document.getElementById("cr-log"); var statusEl = document.getElementById("cr-status"); var verify = document.getElementById("cr-verify"); var code = document.getElementById("cr-code"); var err = document.getElementById("cr-error"); var events = [];',
    '  function log(name, payload){ events.unshift(name + " " + JSON.stringify(payload)); if (events.length > 6) events.pop(); logEl.textContent = "events\\n" + events.join("\\n"); }',
    '  function reset(){ verify.hidden = true; code.value = ""; err.hidden = true; code.removeAttribute("aria-invalid"); }',
    '  document.getElementById("cr-verify-start").addEventListener("click", function(){ verify.hidden = false; statusEl.textContent = "请完成二次验证并明确确认合并；在确认前不会执行任何账号变更。"; statusEl.setAttribute("role", "status"); log("decision", { choice: "verify_and_bind", accountId: "existing-B" }); code.focus(); });',
    '  document.getElementById("cr-back").addEventListener("click", function(){ reset(); statusEl.textContent = "已返回，不合并任何账号；当前登录状态未变更。"; statusEl.setAttribute("role", "status"); log("merge-cancelled", {}); document.getElementById("cr-title").focus(); });',
    '  document.getElementById("cr-confirm").addEventListener("click", function(){ if (code.value.trim() !== "123456") { err.hidden = false; code.setAttribute("aria-invalid", "true"); code.focus(); statusEl.textContent = "二次验证码不正确（演示码 123456），未执行合并。"; statusEl.setAttribute("role", "alert"); log("merge-error", { reason: "invalid-code" }); return; } err.hidden = true; code.removeAttribute("aria-invalid"); verify.hidden = true; statusEl.textContent = "已完成二次验证并合并登录（演示）：真实产品需要记录审计、更新身份链并撤销旧会话，此操作不可逆。"; statusEl.setAttribute("role", "status"); log("merge-confirmed", { accountId: "existing-B", auditId: "demo-audit-001" }); });',
    '  document.getElementById("cr-login-existing").addEventListener("click", function(){ reset(); statusEl.textContent = "已选择登录已有账号（演示）：将切换到账号 B，不合并账号 A 与 B 的资料或身份。"; statusEl.setAttribute("role", "status"); log("decision", { choice: "login_existing", accountId: "existing-B" }); });',
    '  document.getElementById("cr-switch").addEventListener("click", function(){ reset(); statusEl.textContent = "请重新选择登录方式或切换账号（演示）：当前未变更任何账号。"; statusEl.setAttribute("role", "status"); log("decision", { choice: "switch_account" }); document.getElementById("cr-title").focus(); });',
    '  document.getElementById("cr-cancel").addEventListener("click", function(){ reset(); statusEl.textContent = "已取消，账号与登录状态均保持不变；未获得新的本地会话。"; statusEl.setAttribute("role", "status"); log("decision", { choice: "cancel" }); document.getElementById("cr-title").focus(); });',
    '  logEl.textContent = "events\\n—";',
    '})();',
  ].join('\n')
  return { markup: componentShell(platformId, '标准化部件 · BINDING', '账号冲突 / 多账号决策器', '禁止静默合并，让用户验证并明确选择的多账号决策部件。', body), script }
}

function buildLinkedIdentityList(platformId) {
  const rows = [{ id: 'phone', name: '手机号', detail: '138****8000', mark: '手', initial: true }, ...PROVIDER_IDS.map((id) => ({ id, name: PROVIDERS[id].name + '授权登录', detail: PROVIDERS[id].desc, mark: PROVIDERS[id].mark, initial: id === 'wechat' || id === 'alipay' }))]
  const body = `<section class="card auth-component-card" aria-labelledby="il-title" data-auth-component="linked-identity-list">
    <div class="row between"><h2 id="il-title">已绑定登录方式列表</h2><span class="auth-draft-badge">P0 · account</span></div>
    <div class="row between"><p class="caption" id="il-summary">查看/管理该账号的登录方式与身份链；解绑前需确认，至少保留一种方式。</p><span class="auth-state-badge is-on" id="il-count">已绑定 3 / 5</span></div>
    <ul class="auth-list" id="il-list" style="list-style:none;padding:0;margin:0">${rows.map((row) => `<li class="auth-identity-row" data-il-identity="${row.id}"><span class="auth-mark" aria-hidden="true">${row.mark}</span><span class="auth-identity-copy"><strong>${row.name}</strong><span class="caption" data-il-detail>${row.detail}</span></span><span class="auth-state-badge" data-il-badge></span><button type="button" class="btn btn-secondary btn-sm" data-il-action>绑定</button></li>`).join('')}</ul>
    <div class="auth-mini-note"><strong>至少保留一种登录方式</strong>：尝试解绑最后一种方式会被阻止；解绑/绑定都会发出事件供账号服务处理。状态徽标使用文本（已绑定/未绑定），不只用颜色。</div>
    <p id="il-status" class="notice" role="status" aria-live="polite">你可以绑定或解绑登录方式；解绑会先弹出确认对话框。</p>
    <pre class="auth-event-log" id="il-log" aria-live="polite"><strong>events</strong>\n—</pre>
    <div id="il-dialog-backdrop" class="auth-dialog-backdrop" hidden><div class="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="il-dialog-title" aria-describedby="il-dialog-desc"><h2 id="il-dialog-title">解绑登录方式</h2><p id="il-dialog-desc">确认解绑？</p><div class="row"><button type="button" class="btn btn-secondary" id="il-dialog-cancel">取消</button><button type="button" class="btn btn-primary" id="il-dialog-confirm">确认解绑</button></div><p class="caption">真实解绑前需要重新认证、撤销相关会话并记录审计；原型只演示交互，不修改真实账号。</p></div></div>
  </section>`
  const script = [
    '(function(){',
    '  var counts = { phone: true, wecom: false, wechat: true, douyin: false, alipay: true }; var names = { phone: "手机号", wecom: "企业微信授权登录", wechat: "微信授权登录", douyin: "抖音授权登录", alipay: "支付宝授权登录" }; var rows = Array.prototype.slice.call(document.querySelectorAll("[data-il-identity]")); var statusEl = document.getElementById("il-status"); var backdrop = document.getElementById("il-dialog-backdrop"); var pending = ""; var lastTrigger = null; var busy = false; var logEl = document.getElementById("il-log"); var events = [];',
    '  function log(name, payload){ events.unshift(name + " " + JSON.stringify(payload)); if (events.length > 6) events.pop(); logEl.textContent = "events\\n" + events.join("\\n"); }',
    '  function total(){ return Object.keys(counts).filter(function(k){ return counts[k]; }).length; }',
    '  function setStatus(text, alert){ statusEl.textContent = text; statusEl.setAttribute("role", alert ? "alert" : "status"); }',
    '  function render(){ rows.forEach(function(row){ var id = row.getAttribute("data-il-identity"); var on = counts[id]; var badge = row.querySelector("[data-il-badge]"); var btn = row.querySelector("[data-il-action]"); badge.textContent = on ? "已绑定" : "未绑定"; badge.classList.toggle("is-on", on); btn.textContent = on ? "解绑" : "去绑定"; btn.setAttribute("aria-label", (on ? "解绑" : "绑定") + names[id]); row.querySelector("[data-il-detail]").textContent = id === "phone" ? "138****8000 · 主登录方式" : (on ? (id === "wechat" ? "demo_wx_8F2A · 脱敏演示线索" : id === "alipay" ? "demo_ali_3C91 · 脱敏演示线索" : "已绑定（演示）") : "未绑定；点击右侧按钮模拟授权绑定"); }); document.getElementById("il-count").textContent = "已绑定 " + total() + " / " + rows.length; }',
    '  function onDialogKey(e){ if (backdrop.hidden) return; if (e.key === "Escape") { e.preventDefault(); closeDialog(); setStatus("已取消解绑，登录方式保持不变。", false); log("unbind-cancel", { identityId: pending }); return; } if (e.key === "Tab") { var c = document.getElementById("il-dialog-cancel"); var ok = document.getElementById("il-dialog-confirm"); if (e.shiftKey && document.activeElement === c) { e.preventDefault(); ok.focus(); } else if (!e.shiftKey && document.activeElement === ok) { e.preventDefault(); c.focus(); } } }',
    '  function openDialog(id){ pending = id; document.getElementById("il-dialog-desc").textContent = "确认解绑“" + names[id] + "”？解绑后该登录方式将无法登录此账号；重新使用需要再次验证。"; backdrop.hidden = false; document.getElementById("il-dialog-cancel").focus(); document.addEventListener("keydown", onDialogKey); }',
    '  function closeDialog(){ backdrop.hidden = true; document.removeEventListener("keydown", onDialogKey); if (lastTrigger) lastTrigger.focus(); }',
    '  rows.forEach(function(row){ row.querySelector("[data-il-action]").addEventListener("click", function(e){ if (busy) return; var id = row.getAttribute("data-il-identity"); lastTrigger = e.currentTarget; if (counts[id]) { log("unbind-request", { identityId: id }); if (total() <= 1) { setStatus("无法解绑：" + names[id] + " 是当前唯一可用的登录方式。至少保留一种登录方式。", true); log("guard-blocked", { identityId: id, reason: "min-bound" }); return; } openDialog(id); } else { busy = true; log("bind-request", { identityId: id, providerId: id }); setStatus("正在打开" + names[id] + "授权（演示）…", false); window.setTimeout(function(){ busy = false; counts[id] = true; render(); log("bind-verified", { identityId: id }); setStatus("已绑定" + names[id] + "（演示）：真实接入应完成授权/服务端校验并写入 auth_identity 与审计。", false); lastTrigger = row.querySelector("[data-il-action]"); if (lastTrigger) lastTrigger.focus(); }, 650); } }); });',
    '  document.getElementById("il-dialog-cancel").addEventListener("click", function(){ var id = pending; closeDialog(); setStatus("已取消解绑，登录方式保持不变。", false); log("unbind-cancel", { identityId: id }); });',
    '  document.getElementById("il-dialog-confirm").addEventListener("click", function(){ if (pending === "") return; if (total() <= 1) { closeDialog(); setStatus("无法解绑：至少保留一种登录方式。", true); return; } var id = pending; counts[id] = false; pending = ""; closeDialog(); render(); log("unbind-confirm", { identityId: id, reauthRequired: true }); setStatus("已解绑" + names[id] + "（演示）：真实接入应撤销该身份关联与相关会话并审计；当前仍剩 " + total() + " 种登录方式。", false); var row = document.querySelector("[data-il-identity=\\"" + id + "\\"]"); if (row) row.querySelector("[data-il-action]").focus(); });',
    '  document.getElementById("il-dialog-backdrop").addEventListener("click", function(e){ if (e.target === backdrop) { var id = pending; closeDialog(); setStatus("已取消解绑，登录方式保持不变。", false); log("unbind-cancel", { identityId: id }); } });',
    '  render(); logEl.textContent = "events\\n—";',
    '})();',
  ].join('\n')
  return { markup: componentShell(platformId, '标准化部件 · ACCOUNT', '已绑定登录方式列表', '可逆身份链管理：绑定/解绑、确认对话框与最后一种方式守卫。', body), script }
}

const COMPONENT_BUILDERS = {
  'auth-provider-list': buildProviderList,
  'auth-scope-consent': buildScopeConsent,
  'auth-transaction-status': buildTransactionStatus,
  'qr-login-panel': buildQrPanel,
  'auth-result-recovery': buildResultRecovery,
  'phone-bind-form': buildPhoneBindForm,
  'account-conflict-resolver': buildConflictResolver,
  'linked-identity-list': buildLinkedIdentityList,
  ...P1_COMPONENT_BUILDERS,
}

const COMPONENT_INFO = new Map(MOBILE_AUTH_COMPONENTS.map((item) => [item.id, item]))

function byteLength(text) { return new TextEncoder().encode(text).length }
function platformLabel(platformId) { return platformId === 'ios' ? 'iOS' : platformId === 'android' ? 'Android' : 'HarmonyOS' }

export function createMobileAuthComponentDemo(bundle, options = {}) {
  if (bundle === null || typeof bundle !== 'object' || bundle.ok !== true || typeof bundle.platformId !== 'string') return { ok: false, error: 'auth-component 演示需要有效令牌包；请传入 platformId（ios / android / harmonyos）。' }
  const componentId = typeof options.componentId === 'string' ? options.componentId.trim().toLowerCase() : ''
  const info = COMPONENT_INFO.get(componentId)
  const builder = COMPONENT_BUILDERS[componentId]
  if (info === undefined || builder === undefined) return { ok: false, error: '未知授权标准部件：' + String(options.componentId ?? ''), available: MOBILE_AUTH_COMPONENTS.map((entry) => entry.id) }
  const platformId = bundle.platformId
  const built = builder(platformId)
  const title = info.name + ' · ' + platformLabel(platformId)
  const html = renderMobileShell({ platformId, bundle, title, templateId: 'auth-component-' + componentId, markup: built.markup, script: built.script, extraCss: AUTH_CSS + COMPONENT_CSS })
  return {
    ok: true, kind: 'auth-component-demo', componentId, name: info.name, phase: info.phase, category: info.category, platformId, platformLabel: platformLabel(platformId), title,
    filename: info.demo.filenamePattern.replace('<platform>', platformId), packVersion: bundle.packVersion, bytes: byteLength(html), features: info.demo.features.slice(), html,
    demoNotice: '本地自包含标准部件演示：不发起真实第三方授权/风控/会话或消息请求、不发送短信/邮件、不生成可扫描二维码；设备、账号与事件日志均为本地演示数据，不包含真实凭据或账号数据。',
    next: [{ tool: 'design_prototype', args: { action: 'apply', title, html: '<返回的 html>', projectPath: '<project>' }, why: '保存原型并预览' }, { tool: 'design_validate', args: { tokens: '<核心令牌>', css: '<style 内容>', markup: '<body 内容>' }, why: '通用可访问性验收' }, { tool: 'design_mobile', args: { action: 'auth-contracts' }, why: '对接 AuthErrorTaxonomy 与 AuthProviderAdapter 契约' }],
  }
}

export function createMobileAuthKit(bundle) {
  if (bundle === null || typeof bundle !== 'object' || bundle.ok !== true || typeof bundle.platformId !== 'string') return { ok: false, error: 'auth-kit 需要有效令牌包；请传入 platformId（ios / android / harmonyos）。' }
  const platformId = bundle.platformId
  const meta = platformLabel(platformId)
  const filterButtons = [{ id: 'all', label: '全部' }, ...AUTH_COMPONENT_CATEGORIES].map((category) => `<button type="button" class="chip auth-kit-filter" data-auth-filter="${category.id}" aria-pressed="${category.id === 'all' ? 'true' : 'false'}">${category.label}</button>`).join('\n        ')
  const categorySections = AUTH_COMPONENT_CATEGORIES.map((category) => {
    const items = MOBILE_AUTH_COMPONENTS.filter((item) => item.category === category.id)
    const cards = items.map((item) => {
      const demo = createMobileAuthComponentDemo(bundle, { componentId: item.id })
      return `<article class="auth-kit-card" data-auth-card data-category="${item.category}" data-phase="${item.phase}" aria-labelledby="kit-title-${item.id}"><div class="row between"><span class="auth-draft-badge">${item.phase} · ${item.category}</span><span class="caption">${item.contract.props.length} props · ${item.contract.events.length} events</span></div><h3 id="kit-title-${item.id}">${item.name}</h3><p class="caption">${item.summary}</p><iframe class="auth-kit-frame" title="${item.name} 可交互演示" data-auth-frame="${item.id}" style="width:100%;height:780px;border:1px solid var(--color-border);border-radius:var(--radius-md);background:var(--color-bg)" sandbox="allow-scripts"></iframe></article>`
    }).join('\n          ')
    return `<section class="auth-kit-group" data-auth-group="${category.id}" aria-labelledby="auth-cat-${category.id}"><div class="row between"><h2 id="auth-cat-${category.id}" style="margin:0">${category.label}（${items.length}）</h2><span class="caption">${category.description}</span></div>${cards}</section>`
  }).join('\n        ')
  const markup = `<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>Design Hub · 授权标准部件库</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll">
    <div class="screen stack-lg auth-kit-screen">
      <div class="hero"><p class="eyebrow">AUTH COMPONENT KIT · ${meta} · ${MOBILE_AUTH_COMPONENTS.length} 个标准部件（P0 ${MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P0').length} + P1 ${MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P1').length}）</p><h1>授权登录与账号安全标准部件库</h1><p class="lead">${MOBILE_AUTH_COMPONENTS.length} 个可组合授权标准件（P0 8 + P1 8），配有 props / events / stateModel / 错误绑定 / 无障碍与安全契约；每个演示在独立沙箱 iframe 中运行。本地演示，不连接真实 Provider、风控或真实账号。</p></div>
      <div class="chip-row" role="group" aria-label="按类别筛选授权标准部件">${filterButtons}</div>
      <p id="auth-kit-count" class="caption" role="status" aria-live="polite">显示 ${MOBILE_AUTH_COMPONENTS.length} 个标准部件</p>
      ${categorySections}
      <p class="caption">契约版本 ${AUTH_CONTRACTS_VERSION} · 模块只使用 design_mobile 语义令牌与系统字体；iframe 为同源 srcdoc 注入的本地演示，不发网络请求。</p>
    </div>
  </main>
</div>`
  const scripts = MOBILE_AUTH_COMPONENTS.map((item) => { const demo = createMobileAuthComponentDemo(bundle, { componentId: item.id }); return `  (function(){ var frame = document.querySelector('[data-auth-frame="${item.id}"]'); if (frame) frame.srcdoc = ${JSON.stringify(demo.html).replace(/</g, '\\u003c')}; })();` }).join('\n')
  const galleryScript = [
    '(function(){',
    '  function byId(id){ return document.getElementById(id); }',
    '  var buttons = Array.prototype.slice.call(document.querySelectorAll(".auth-kit-filter")); var cards = Array.prototype.slice.call(document.querySelectorAll("[data-auth-card]")); var groups = Array.prototype.slice.call(document.querySelectorAll("[data-auth-group]"));',
    '  function apply(category){ buttons.forEach(function(button){ button.setAttribute("aria-pressed", button.getAttribute("data-auth-filter") === category ? "true" : "false"); }); var visible = 0; var counts = {}; cards.forEach(function(card){ var show = category === "all" || card.getAttribute("data-category") === category; card.hidden = !show; if (show) { visible += 1; counts[card.getAttribute("data-category")] = (counts[card.getAttribute("data-category")] || 0) + 1; } }); groups.forEach(function(group){ group.hidden = !(counts[group.getAttribute("data-auth-group")] > 0); }); byId("auth-kit-count").textContent = "显示 " + visible + " 个标准部件"; }',
    '  buttons.forEach(function(button){ button.addEventListener("click", function(){ apply(button.getAttribute("data-auth-filter")); }); });',
    '})();',
  ].join('\n')
  const html = renderMobileShell({ platformId, bundle, title: '授权登录标准部件库 · ' + meta, templateId: 'auth-kit', markup, script: scripts + '\n' + galleryScript, extraCss: AUTH_CSS + COMPONENT_CSS })
  return { ok: true, kind: 'auth-kit', platformId, platformLabel: meta, title: '授权登录标准部件库 · ' + meta, filename: 'auth-kit-' + platformId + '.html', packVersion: bundle.packVersion, componentCount: MOBILE_AUTH_COMPONENTS.length, categoryCount: AUTH_COMPONENT_CATEGORIES.length, phaseCounts: { P0: MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P0').length, P1: MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P1').length }, components: MOBILE_AUTH_COMPONENTS.map((item) => item.id), categories: AUTH_COMPONENT_CATEGORIES.map((category) => ({ id: category.id, label: category.label, phase: category.phase, count: MOBILE_AUTH_COMPONENTS.filter((item) => item.category === category.id).length })), bytes: byteLength(html), html, features: [`${MOBILE_AUTH_COMPONENTS.length} 个标准部件的独立沙箱 iframe 演示（P0 ${MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P0').length} + P1 ${MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P1').length}）`, '7 类筛选（entry / authorize / binding / account / recovery-security / sessions / privacy）与数量播报', '每个演示保留自己的 props/events 状态机与无障碍语义', '深浅色外观切换、reduced-motion 与本地自包含（无网络）'], demoNotice: '本地部件库演示；各 iframe 为 srcdoc 本地 HTML，不发起真实第三方授权、风控、账号变更、短信/邮件或网络请求。' }
}

export function validateMobileAuthComponents() {
  const errors = []
  const warnings = []
  const ids = new Set()
  for (const item of MOBILE_AUTH_COMPONENTS) {
    if (ids.has(item.id)) errors.push('部件 id 重复：' + item.id); ids.add(item.id)
    if (!/^[a-z][a-z0-9-]+$/.test(item.id)) errors.push('部件 id 非法：' + item.id)
    if (!CATEGORY_BY_ID.has(item.category)) errors.push('部件 ' + item.id + ' 未知分类：' + item.category)
    for (const field of ['name', 'summary', 'intent']) if (typeof item[field] !== 'string' || item[field].length < 4) errors.push('部件 ' + item.id + ' 缺少 ' + field)
    for (const templateId of item.mapsToTemplates) if (!['auth-entry', 'auth-consent', 'qr-login', 'app-return-auth', 'phone-bind', 'account-link', 'identity-conflict'].includes(templateId)) errors.push('部件 ' + item.id + ' 引用未知模板：' + templateId)
    for (const stateId of item.mapsToStates) if (!STATE_IDS.has(stateId)) errors.push('部件 ' + item.id + ' 引用未知状态：' + stateId)
    for (const errorCode of item.errorBindings) if (!ERROR_CODES.has(errorCode)) errors.push('部件 ' + item.id + ' 引用未知错误码：' + errorCode)
    for (const ruleId of item.securityNotes) if (!RULE_IDS.has(ruleId)) errors.push('部件 ' + item.id + ' 引用未知安全规则：' + ruleId)
    if (!Array.isArray(item.a11y) || item.a11y.length < 3) errors.push('部件 ' + item.id + ' 无障碍规则不足')
    if (!item.contract || !Array.isArray(item.contract.props) || item.contract.props.length === 0 || !Array.isArray(item.contract.events) || item.contract.events.length === 0 || !Array.isArray(item.contract.stateModel) || item.contract.stateModel.length === 0) errors.push('部件 ' + item.id + ' 契约不完整')
    if (COMPONENT_BUILDERS[item.id] === undefined) errors.push('部件 ' + item.id + ' 缺少演示生成器')
    if (!item.demo || !item.demo.filenamePattern.includes('<platform>') || item.demo.features.length < 3) errors.push('部件 ' + item.id + ' 演示元数据不完整')
    if (!item.demo.filenamePattern.endsWith('.html')) errors.push('部件 ' + item.id + ' 演示文件名非法')
  }
  for (const id of ['auth-provider-list', 'auth-scope-consent', 'auth-transaction-status', 'qr-login-panel', 'auth-result-recovery', 'phone-bind-form', 'account-conflict-resolver', 'linked-identity-list']) if (!ids.has(id)) errors.push('缺少 P0 标准部件：' + id)
  for (const id of ['account-recovery-panel', 'reauth-dialog', 'risk-challenge-panel', 'session-device-list', 'account-switcher', 'guest-upgrade-sheet', 'auth-notice-preferences', 'third-party-sdk-notice']) if (!ids.has(id)) errors.push('缺少 P1 标准部件：' + id)
  const p1Quality = validateP1MobileAuthComponents()
  errors.push(...p1Quality.errors)
  warnings.push(...p1Quality.warnings)
  return { ok: errors.length === 0, errors, warnings, counts: { components: MOBILE_AUTH_COMPONENTS.length, categories: AUTH_COMPONENT_CATEGORIES.length, demos: Object.keys(COMPONENT_BUILDERS).length, p0Components: MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P0').length, p1Components: MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P1').length } }
}

// ------------------------------------------------------------------ renderers
export function renderMobileAuthComponents(value) {
  if (!value || value.ok !== true) return '授权标准部件目录读取失败：' + String(value?.error ?? '未知错误')
  if (value.id !== undefined) return renderMobileAuthComponent(value)
  const lines = ['# 授权登录标准部件（' + value.count + ' / ' + value.total + '）', '', '> P0 + P1 标准件（P0 8 + P1 8）：可组合的交互部件 + 契约；配套 `auth-contracts` 提供 AuthErrorTaxonomy 与 AuthProviderAdapter。可用 `phase: "P0" | "P1"` 筛选阶段。', '']
  for (const category of value.categories || []) lines.push('- `' + category.id + '` ' + category.label + '（' + (category.phase ? category.phase + ' · ' : '') + category.count + '）— ' + category.description)
  lines.push('', '| id | 名称 | 阶段 / 分类 | props/events | 文件 |', '| --- | --- | --- | --- | --- |')
  for (const item of value.components || []) lines.push('| `' + item.id + '` | ' + item.name + ' | ' + (item.phase || 'P0') + ' · ' + item.categoryLabel + ' | ' + item.propCount + ' / ' + item.eventCount + ' | `' + item.filenamePattern + '` |')
  lines.push('', '下一步：`design_mobile({ action: "auth-component", componentId })` 查看契约与错误绑定；带 `platformId` 返回独立演示 HTML；`design_mobile({ action: "auth-kit", platformId: "ios" })` 生成整合部件库；`design_mobile({ action: "auth-contracts" })` 获取错误分类与 Adapter 契约。')
  return lines.join('\n')
}

export function renderMobileAuthComponent(value) {
  if (!value || value.ok !== true) return '授权标准部件读取失败：' + String(value?.error ?? '未知错误')
  const c = value
  const demoSpec = c.demoSpec || (c.demo && c.demo.filenamePattern !== undefined ? c.demo : null)
  const generated = c.demo && c.demo.filename !== undefined ? c.demo : null
  const lines = ['# ' + c.name + '（`' + c.id + '`）', '', '> ' + c.summary, '', '- 分类：`' + c.category + '` ' + (c.categoryLabel || c.category) + ' · 阶段：' + (c.phase || 'P0') + ' · 意图：' + c.intent, '- 从模板抽取：' + c.mapsToTemplates.map((id) => '`' + id + '`').join(' / ') + ' · 契约版本：' + (c.contractsVersion || AUTH_CONTRACTS_VERSION), '', '## 契约 · props', '', ...c.contract.props.map((prop) => '- `' + prop.name + '`：`' + prop.type + '`' + (prop.required ? '（必需）' : '（可选）') + (prop.default !== undefined ? ' · 默认 `' + String(prop.default) + '`' : '') + ' — ' + prop.description), '', '## 契约 · events', '', ...c.contract.events.map((event) => '- `' + event.name + '` — `' + event.payload + '`'), '', '## 状态模型', '', c.contract.stateModel.map((state) => '`' + state + '`').join(' · '), '', '## 状态映射 / 错误绑定', '', '- 流程状态：' + c.mapsToStates.map((state) => '`' + state + '`').join(' · '), '- 错误码：' + c.errorBindings.map((code) => '`' + code + '`').join(' · '), '', '## 组合关系', '', ...(c.contract.composition || []).map((line) => '- ' + line), '', '## 无障碍', '', ...c.a11y.map((line) => '- ' + line), '', '## 安全规则绑定', '', c.securityNotes.map((rule) => '`' + rule + '`').join(' · '), '', '## 演示生成', '', '- `design_mobile({ action: "auth-component", componentId: "' + c.id + '", platformId: "ios" })` → `' + (demoSpec ? demoSpec.filenamePattern.replace('<platform>', 'ios') : '<componentId>-<platform>.html') + '`；`auth-kit({ platformId })` 可一次生成全部 ' + MOBILE_AUTH_COMPONENTS.length + ' 个标准部件库。', ...(demoSpec ? demoSpec.features : []).map((feature) => '- ' + feature)]
  if (generated !== null) lines.push('', '## 已生成演示', '', '- `' + generated.filename + '` · ' + generated.bytes + ' bytes · 平台 `' + generated.platformId + '`；`html` 为完整自包含 HTML。')
  return lines.join('\n')
}

export function renderMobileAuthComponentDemo(value) {
  if (!value || value.ok !== true) return '授权标准部件演示生成失败：' + String(value?.error ?? '未知错误')
  return ['# ' + value.title, '', '- 部件：`' + value.componentId + '` · 平台：`' + value.platformId + '` · 文件名：`' + value.filename + '` · ' + value.bytes + ' bytes', '- ' + value.demoNotice, '', '## 演示特性', '', ...value.features.map((feature) => '- ' + feature), '', '`html` 字段是完整自包含 HTML（平台令牌、内联 CSS/JS/原创示意 SVG，无外部网络请求）；可交给 `design_prototype({ action: "apply", title: "' + value.title + '", html })` 保存预览，再用 `design_validate` 验收。', '', '下一步：`design_mobile({ action: "auth-component", componentId: "' + value.componentId + '" })` 看完整契约；`design_mobile({ action: "auth-contracts" })` 看错误分类与 Adapter 契约。'].join('\n')
}

export function renderMobileAuthKit(value) {
  if (!value || value.ok !== true) return '授权标准部件库生成失败：' + String(value?.error ?? '未知错误')
  return ['# ' + value.title, '', '- 平台：`' + value.platformId + '` · 文件名：`' + value.filename + '` · ' + value.componentCount + ' 个标准部件 / ' + value.categoryCount + ' 类 · ' + value.bytes + ' bytes', '- ' + value.demoNotice, '', '## 包含部件', '', ...value.components.map((id) => '- `' + id + '`'), '', '## 已实现', '', ...value.features.map((feature) => '- ' + feature), '', '`html` 字段是完整自包含部件库；每个演示位于独立 `srcdoc` 沙箱 iframe（仅允许脚本，不发网络），可用 `design_prototype({ action: "apply", title: "' + value.title + '", html })` 预览，并用 `design_validate` 做通用验收。'].join('\n')
}
