/**
 * P1 account-security & recovery standard components.
 * Eight composable components that extend the P0 auth-components shelf:
 *   recovery-security (3): account-recovery-panel, reauth-dialog, risk-challenge-panel
 *   sessions          (3): session-device-list, account-switcher, guest-upgrade-sheet
 *   privacy           (2): auth-notice-preferences, third-party-sdk-notice
 *
 * Each has a metadata/contract block and a self-contained local interactive demo.
 * All flows are Design Hub adapter UX contracts; demos use local events, demo code 123456,
 * synthetic accounts/devices and no real network, credential, SMS/email or provider SDK.
 */
import { themeToggleMarkup } from './mobile-scaffolds.js'

export const P1_AUTH_COMPONENT_CATEGORIES = [
  { id: 'recovery-security', label: '账号恢复与安全验证', description: '账号恢复向导、敏感操作二次验证、风控验证挑战' },
  { id: 'sessions', label: '会话与多账号', description: '登录设备与会话管理、多账号切换、游客升级为正式账号' },
  { id: 'privacy', label: '通知与披露', description: '登录安全通知偏好、第三方 SDK 与数据共享清单' },
]

const BASE_TOKENS = ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand', 'color.focus', 'radius.md', 'space.md', 'text.body']

export const P1_MOBILE_AUTH_COMPONENTS = [
  {
    id: 'account-recovery-panel', phase: 'P1', category: 'recovery-security', name: '账号恢复向导',
    summary: '无法登录时按“选择脱敏线索 → 验证联系方式 → 重设凭据 → 完成”的分步向导恢复账号；统一提示不泄露账号是否存在。',
    intent: '把账号恢复做成分步、限速、脱敏、可取消的向导：不通过不同的错误提示枚举账号，不允许跳过验证直接重设，恢复完成后撤销其他会话且不自动登录。',
    mapsToTemplates: ['account-link', 'phone-bind', 'identity-conflict'],
    mapsToStates: ['idle', 'identity_conflict', 'risk_challenge', 'retryable_error', 'cancelled', 'authenticated'],
    errorBindings: ['AUTH_EXPIRED', 'AUTH_RATE_LIMITED', 'AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_ACCOUNT_DISABLED', 'AUTH_SESSION_ISSUE_FAILED', 'AUTH_CANCELLED'],
    securityNotes: ['auth.risk.controls', 'auth.logs.no-secrets', 'auth.redirect.exact', 'auth.fallback.always'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['步骤标题为 h2 并随步骤更新；步骤切换后焦点移到当前步骤标题，状态通过 role=status 播报', '验证码输入 inputmode=numeric autocomplete=one-time-code；错误通过 aria-describedby 关联并明确剩余尝试次数', '提交中/锁定状态禁用重复提交；取消与联系支持入口始终可达'],
    contract: {
      props: [{ name: 'step', type: '"identify" | "verify" | "reset" | "done"', required: true, description: '当前恢复步骤（受控）；由向导事件推进' }, { name: 'hint', type: '{ maskedContact?, maskedName?, lastLoginHint? }', required: true, description: '脱敏后的账号线索；禁止传入完整手机号、邮箱、证件号或内部 subject' }, { name: 'verification', type: '{ length, resendSeconds, ttlSeconds, maxAttempts }', required: true, description: '验证码策略（服务端同样校验并限速）' }, { name: 'policy', type: '{ minPasswordLength:12, allowRecoveryLinks:false }', required: true, description: '重设凭据策略；演示不直接登录，仅完成恢复' }, { name: 'supportUrl', type: 'string', required: false, description: '人工支持入口标识（不携带任何账号明文）' }],
      events: [{ name: 'identify-submit', payload: '{ channel: "phone" | "email" }' }, { name: 'code-send', payload: '{ channel, maskedTarget }' }, { name: 'verify-submit', payload: '{ code }' }, { name: 'reset-submit', payload: '{ newCredential: "server-only" }' }, { name: 'recovery-complete', payload: '{ revokedOtherSessions: true, autoLogin: false }' }, { name: 'locked', payload: '{ retryAfterSeconds, attempts }' }, { name: 'cancel', payload: '{}' }, { name: 'support-contact', payload: '{}' }],
      slots: ['security-notes', 'support-link'],
      stateModel: ['identify', 'code-sent', 'verifying', 'reset', 'completed', 'locked', 'cancelled'],
      composition: ['risk-challenge-panel（风控加验）', 'reauth-dialog（重设后的敏感操作）', 'session-device-list（检查并撤销会话）'],
    },
    demoSpec: { filenamePattern: 'auth-account-recovery-panel-<platform>.html', features: ['脱敏账号线索与手机/邮箱验证方式选择', '6 位演示码 123456、发送倒计时与错误次数上限锁定', '新凭据规则校验（至少 12 位）与完成页（不自动登录、撤销其他会话提示）', '统一不泄露提示、步骤焦点与事件日志'] },
  },
  {
    id: 'reauth-dialog', phase: 'P1', category: 'recovery-security', name: '敏感操作二次验证对话框',
    summary: '在绑定、解绑、合并或管理设备前弹出 role=dialog 的 step-up 强认证：说明操作目的、影响与短时授权范围，失败保持原状态。',
    intent: '把敏感操作的二次验证做成标准模态：焦点陷阱、aria-modal、Esc/取消回焦；验证失败不关闭对话框，验证成功只返回短时、限定 scope 的 reauth grant（由服务端校验并绑定操作）。',
    mapsToTemplates: ['account-link', 'identity-conflict'],
    mapsToStates: ['risk_challenge', 'authenticated', 'cancelled', 'retryable_error'],
    errorBindings: ['AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_CANCELLED', 'AUTH_EXPIRED', 'AUTH_RATE_LIMITED', 'AUTH_SESSION_ISSUE_FAILED'],
    securityNotes: ['auth.risk.controls', 'auth.no-auto-merge', 'auth.logs.no-secrets', 'auth.session.own'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['role=dialog + aria-modal=true，aria-labelledby/aria-describedby 关联标题与影响说明', '打开时焦点移入对话框，Tab 焦点陷阱只在可交互控件间循环；Esc/取消关闭并把焦点还给触发按钮', '验证错误用 role=alert 且保留对话框；验证成功后关闭并聚焦结果标题'],
    contract: {
      props: [{ name: 'open', type: 'boolean', required: true, description: '受控打开状态；关闭时焦点回到 triggerRef' }, { name: 'purpose', type: '"bind-identity" | "unbind-identity" | "merge-accounts" | "manage-sessions"', required: true, description: '触发二次验证的敏感操作类别' }, { name: 'targetHint', type: '{ maskedContact?, providerName?, accountHint? }', required: true, description: '脱敏目标说明，用于确认操作对象' }, { name: 'grant', type: '{ scope, ttlSeconds: 300 }', required: true, description: '验证成功后签发的短时授权范围，仅对当前操作有效' }, { name: 'verification', type: '{ codeLength: 6, maxAttempts: 3, resendSeconds: 30 }', required: true, description: '验证码/重新认证策略（服务端校验）' }],
      events: [{ name: 'reauth-open', payload: '{ purpose }' }, { name: 'reauth-submit', payload: '{ code }' }, { name: 'reauth-success', payload: '{ scope, expiresAt, oneTime: true }' }, { name: 'reauth-failed', payload: '{ attemptsRemaining }' }, { name: 'reauth-cancel', payload: '{ reason: "escape" | "button" | "backdrop" }' }, { name: 'resend-code', payload: '{}' }],
      slots: ['impact-note', 'alternative-method'],
      stateModel: ['closed', 'open', 'submitting', 'failed', 'verified', 'expired'],
      composition: ['risk-challenge-panel（更高风险升级）', 'auth-result-recovery（错误展示）', 'session-device-list / linked-identity-list（触发方）'],
    },
    demoSpec: { filenamePattern: 'auth-reauth-dialog-<platform>.html', features: ['模拟解绑触发二次验证，展示操作目的、影响与 targetHint', '演示码 123456、错误保持在对话框内并提示剩余次数', '成功签发限定 scope 的短时 grant（5 分钟，演示）', 'role=dialog、aria-modal、Tab 循环、Esc/遮罩取消回焦'] },
  },
  {
    id: 'risk-challenge-panel', phase: 'P1', category: 'recovery-security', name: '风控验证挑战面板',
    summary: '按风险等级呈现设备确认、短信验证或人机校验步骤：挑战有 ID、过期时间、限次重试和取消/客服出口；不静默跳过。',
    intent: '把风控挑战做成可插拔的中间步骤：区分可继续的挑战与硬阻断，展示必要信息但不泄露风控规则；取消/失败保留当前会话原状并记录脱敏审计。',
    mapsToTemplates: ['app-return-auth', 'identity-conflict', 'phone-bind'],
    mapsToStates: ['risk_challenge', 'retryable_error', 'cancelled', 'authenticated'],
    errorBindings: ['AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_RATE_LIMITED', 'AUTH_EXPIRED', 'AUTH_CANCELLED', 'AUTH_ACCOUNT_DISABLED'],
    securityNotes: ['auth.risk.controls', 'auth.state.bound', 'auth.logs.no-secrets', 'auth.fallback.always'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['挑战标题与说明为语义标题/段落；挑战切换用带 aria-pressed 的按钮组', '验证结果用 role=status，错误/升级阻断用 role=alert；加载时不抢焦点', '取消/稍后/客服按钮始终可访问；form 错误通过 aria-describedby 关联'],
    contract: {
      props: [{ name: 'challengeId', type: 'string', required: true, description: '服务端签发的一次性挑战 ID，与当前会话/transaction 绑定' }, { name: 'challengeType', type: '"device-approval" | "otp" | "human-check"', required: true, description: '风控挑战类型（可插拔步骤）' }, { name: 'riskLevel', type: '"low" | "medium" | "high"', required: true, description: '决定展示强度与默认动作；不向用户暴露内部规则' }, { name: 'expiresAt', type: 'timestamp', required: true, description: '挑战过期时间' }, { name: 'maxAttempts', type: 'number', required: true, description: '最大验证尝试次数；达到上限升级为人工或阻断' }],
      events: [{ name: 'challenge-verify', payload: '{ challengeId, type, answer: "redacted" }' }, { name: 'challenge-passed', payload: '{ challengeId, riskDecisionId }' }, { name: 'challenge-failed', payload: '{ challengeId, attemptsRemaining, retryable }' }, { name: 'challenge-expired', payload: '{ challengeId }' }, { name: 'challenge-cancel', payload: '{ challengeId }' }, { name: 'support-open', payload: '{ challengeId }' }],
      stateModel: ['required', 'in-progress', 'passed', 'failed-retryable', 'expired', 'blocked', 'cancelled'],
      composition: ['reauth-dialog（复用模态交互）', 'auth-result-recovery（失败结果）', 'session-device-list（新设备确认）'],
    },
    demoSpec: { filenamePattern: 'auth-risk-challenge-panel-<platform>.html', features: ['设备确认 / 短信验证 / 人机校验三种挑战演示', '限次重试、过期与阻断状态，演示码 123456', '取消/联系支持出口，取消不改变账号/会话状态', '状态播报、挑战切换与事件日志'] },
  },
  {
    id: 'session-device-list', phase: 'P1', category: 'sessions', name: '登录设备与会话列表',
    summary: '展示当前活跃设备/会话、最近活跃与风险标记；支持退出单个设备或其他所有设备，撤销前二次确认并明确当前会话影响。',
    intent: '把设备会话管理做成可见、可撤销的标准件：清楚区分本机与其他设备，撤销动作通过确认对话框说明影响范围，不夸大全平台退出，不把设备名当作可信身份。',
    mapsToTemplates: ['account-link'],
    mapsToStates: ['authenticated', 'risk_challenge', 'retryable_error', 'cancelled'],
    errorBindings: ['AUTH_SESSION_ISSUE_FAILED', 'AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_CANCELLED', 'AUTH_RATE_LIMITED'],
    securityNotes: ['auth.session.own', 'auth.risk.controls', 'auth.logs.no-secrets', 'auth.logout.unbind'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['会话列表为语义列表；每行退出按钮可访问名称含设备名（如“退出 iPad 的登录”）', '撤销确认使用 role=dialog aria-modal + 标题/描述关联，Tab 焦点陷阱，Esc/取消回焦', '当前设备有文本徽标“当前设备”；风险标记有可见文字而不仅靠颜色'],
    contract: {
      props: [{ name: 'sessions', type: 'SessionItem[]', required: true, description: '{ id, deviceName, client, lastActiveAt, locationHint?, current:boolean, riskFlag?: suspicious|new-device|null }' }, { name: 'requireReauthForRevoke', type: 'boolean', required: true, description: '撤销前是否必须完成 step-up（reauth-dialog 返回短时 grant）' }, { name: 'timezone', type: 'string', required: false, description: '时间展示时区（默认用户本地时区，演示使用相对时间）' }],
      events: [{ name: 'session-revoke-request', payload: '{ sessionId }' }, { name: 'session-revoke-confirm', payload: '{ sessionId, scope: "single" | "all-others", reauthGrant? }' }, { name: 'session-revoke-cancel', payload: '{ sessionId }' }, { name: 'session-revoked', payload: '{ sessionId, currentSessionEnded:boolean }' }, { name: 'sessions-refresh', payload: '{}' }],
      stateModel: ['loading', 'ready', 'confirm-revoke', 'revoking', 'revoked', 'reauth-required', 'error'],
      composition: ['reauth-dialog（撤销前强认证）', 'auth-result-recovery（错误恢复）', 'auth-notice-preferences（异常登录通知）'],
    },
    demoSpec: { filenamePattern: 'auth-session-device-list-<platform>.html', features: ['本机 + 两台其他设备（其中一台带新设备风险标记）', '退出单个设备 / 退出其他所有设备的确认对话框（Tab 陷阱 + Esc/遮罩回焦）', '本机退出二次确认并展示“当前会话结束”结果（演示）', '撤销事件日志、可访问名称与文本状态徽标'] },
  },
  {
    id: 'account-switcher', phase: 'P1', category: 'sessions', name: '多账号切换面板',
    summary: '当前账号与已添加账号列表：切换前确认未保存内容，切换后切换本地会话与上下文；添加账号走完整授权；失败/取消保持原账号。',
    intent: '多账号不等于复制身份：UI 始终只有一个“当前账号”，切换必须隔离旧账号数据、重新建立目标账号会话；切换失败或取消不能停留在半切换状态。',
    mapsToTemplates: ['auth-entry', 'identity-conflict', 'account-link'],
    mapsToStates: ['authenticated', 'idle', 'provider_launching', 'identity_conflict', 'cancelled', 'consent_required'],
    errorBindings: ['AUTH_CANCELLED', 'AUTH_IDENTITY_CONFLICT', 'AUTH_PROVIDER_UNAVAILABLE', 'AUTH_RATE_LIMITED', 'AUTH_SESSION_ISSUE_FAILED'],
    securityNotes: ['auth.env.isolation', 'auth.session.own', 'auth.no-auto-merge', 'auth.consent.explicit', 'auth.logs.no-secrets'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['列表项为 button 或含 button，可访问名称含账号脱敏名与“当前”状态', '确认切换对话框用 role=dialog aria-modal；默认焦点在取消，切换中禁用重复触发', '账号切换结果用 role=status 播报当前账号名（脱敏），失败保留原账号并清晰提示'],
    contract: {
      props: [{ name: 'currentAccountId', type: 'string', required: true, description: '当前唯一活跃账号；UI 只渲染这个账号的上下文' }, { name: 'accounts', type: 'AccountItem[]', required: true, description: '{ id, displayName, maskedContact, avatarMark, relationship?: personal|work, hasUnsavedDraft?, unreadHint? }' }, { name: 'allowAddAccount', type: 'boolean', required: false, default: true, description: '是否显示添加账号入口；添加走完整授权，不跳过同意' }, { name: 'maxAccounts', type: 'number', required: false, default: 5, description: '本机可保有的账号上限；超出提示移除或改用登录页' }],
      events: [{ name: 'account-switch-request', payload: '{ accountId }' }, { name: 'account-switch-confirm', payload: '{ accountId, discardDraft:boolean }' }, { name: 'account-switch-cancel', payload: '{ accountId }' }, { name: 'account-switched', payload: '{ fromAccountId, accountId, contextReset:true }' }, { name: 'add-account-start', payload: '{}' }, { name: 'sign-out-request', payload: '{}' }],
      stateModel: ['closed', 'open', 'confirm-switch', 'switching', 'switched', 'error'],
      composition: ['auth-provider-list（添加账号完整授权）', 'auth-scope-consent（添加账号前同意）', 'auth-result-recovery（切换失败）'],
    },
    demoSpec: { filenamePattern: 'auth-account-switcher-<platform>.html', features: ['打开切换面板：当前账号 + 工作账号（含未保存草稿提示）', '选中另一账号进入确认（说明未保存内容/上下文重置），确认后切换当前账号并重绘', '添加账号触发完整授权事件（演示），不跳步', '取消/失败保留原当前账号，事件日志与 aria 状态'] },
  },
  {
    id: 'guest-upgrade-sheet', phase: 'P1', category: 'sessions', name: '游客升级为正式账号面板',
    summary: '游客/匿名用户绑定手机号或第三方身份升级为正式账号：先说明保留与不迁移的数据，取消不丢游客数据，已有账号不自动合并。',
    intent: '把匿名到正式账号的升级做成低压力、可审计的标准交互：清楚列出哪些数据会保留/不迁移，不阻断“暂不升级”，已有账号走冲突决策而不是静默合并。',
    mapsToTemplates: ['phone-bind', 'identity-conflict', 'auth-consent'],
    mapsToStates: ['idle', 'consent_required', 'binding_required', 'identity_conflict', 'session_issuing', 'authenticated', 'cancelled'],
    errorBindings: ['AUTH_BINDING_REQUIRED', 'AUTH_IDENTITY_CONFLICT', 'AUTH_CANCELLED', 'AUTH_RATE_LIMITED', 'AUTH_RISK_CHALLENGE_REQUIRED'],
    securityNotes: ['auth.consent.explicit', 'auth.no-auto-merge', 'auth.scope.minimal', 'auth.session.own', 'auth.fallback.always'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['说明清单用标题+列表语义；methods 用 aria-pressed 按钮组', '表单错误与输入用 aria-describedby 关联；提交失败保留已填写内容', '成功后结果标题 tabindex=-1 接收焦点；暂不升级与取消均不触发数据丢失'],
    contract: {
      props: [{ name: 'guestId', type: 'string', required: true, description: '匿名会话标识（不可逆/不透明；仅服务端映射）' }, { name: 'preservedData', type: 'string[]', required: true, description: '升级后保留的游客数据项（例如购物车、收藏）' }, { name: 'notMigrated', type: '{ label, reason }[]', required: true, description: '不迁移/仅保留本机的数据项及原因，须在提交前展示' }, { name: 'methods', type: '("phone" | "wechat" | "wecom" | "alipay" | "douyin")[]', required: true, description: '可用升级方式；第三方授权走通用授权流程' }, { name: 'contactPolicy', type: '{ existingAccount: "conflict", requireCode: true }', required: true, description: '已有账号必须冲突决策，不自动合并' }],
      events: [{ name: 'upgrade-open', payload: '{}' }, { name: 'upgrade-method-select', payload: '{ method }' }, { name: 'upgrade-contact-submit', payload: '{ method, contactType, contactMasked, code? }' }, { name: 'upgrade-existing-account', payload: '{ hint, requiresResolution:true }' }, { name: 'upgrade-complete', payload: '{ accountId, preservedCount }' }, { name: 'upgrade-cancel', payload: '{ keepGuestData:true }' }, { name: 'upgrade-later', payload: '{}' }],
      stateModel: ['intro', 'method-select', 'verify', 'conflict', 'success', 'cancelled'],
      composition: ['phone-bind-form（手机号/邮箱验证）', 'account-conflict-resolver（已有账号）', 'auth-scope-consent（第三方授权前）'],
    },
    demoSpec: { filenamePattern: 'auth-guest-upgrade-sheet-<platform>.html', features: ['升级前展示保留（购物车/收藏）与不迁移（本机缓存）清单', '手机号验证（演示码 123456）或模拟微信授权两种方式', '已有账号冲突事件不自动合并；成功显示保留数据数量', '暂不升级/取消不丢游客数据；焦点与 aria 状态'] },
  },
  {
    id: 'auth-notice-preferences', phase: 'P1', category: 'privacy', name: '登录安全通知偏好',
    summary: '管理新设备/密码修改/换绑等安全通知渠道与可选提醒；强制安全事件不可关闭并明确说明，保存/失败/重置状态可追踪。',
    intent: '把安全通知偏好做成可管理的设置部件：强制安全通知与可选提醒分层；可用渠道与不可用原因可见；敏感变更保存可要求 reauth；失败不丢失用户编辑但仍不宣称已生效。',
    mapsToTemplates: ['account-link'],
    mapsToStates: ['authenticated', 'idle', 'risk_challenge', 'retryable_error'],
    errorBindings: ['AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_SESSION_ISSUE_FAILED', 'AUTH_RATE_LIMITED'],
    securityNotes: ['auth.risk.controls', 'auth.logs.no-secrets', 'auth.session.own'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['频道与事件分为 fieldset/legend 组；每个 checkbox 有显式 label 与说明', '不可关闭的强制安全通知用 disabled checked + 可见“强制”文本，不仅靠禁用表达', '保存结果用 role=status；失败用 role=alert 且保留编辑值，重试按钮清晰'],
    contract: {
      props: [{ name: 'channels', type: 'NoticeChannel[]', required: true, description: '{ id: in-app|email|sms|push, label, available:boolean, unavailableReason? }' }, { name: 'preferences', type: '{ channels:string[], optionalEvents: { id:string, enabled:boolean }[] }', required: true, description: '用户可配置的频道与可选提醒；强制安全事件由组件固定展示' }, { name: 'mandatoryEvents', type: 'string[]', required: true, description: '始终生效且不可关闭的安全事件（新设备、密码/凭据修改、身份绑定/解绑）' }, { name: 'requireReauthToChange', type: 'boolean', required: true, description: '保存变更是否要求 step-up reauth（服务端校验）' }],
      events: [{ name: 'preferences-change', payload: '{ channels, optionalEvents }' }, { name: 'preferences-save', payload: '{ channels, optionalEvents, reauthGrant? }' }, { name: 'preferences-saved', payload: '{ effectiveAt, version }' }, { name: 'preferences-reset', payload: '{}' }, { name: 'reauth-required', payload: '{}' }],
      stateModel: ['loading', 'editing', 'reauth-required', 'saving', 'saved', 'error'],
      composition: ['reauth-dialog（敏感保存前强认证）', 'auth-result-recovery（错误）', 'third-party-sdk-notice（数据共享说明）'],
    },
    demoSpec: { filenamePattern: 'auth-auth-notice-preferences-<platform>.html', features: ['通知频道：应用内（强制开启）/ 邮箱 / 短信 / 推送（可切换）', '强制安全事件（锁定）与可选提醒（默认部分关闭）分开呈现', '保存草稿 / 成功生效版本 / 模拟保存失败与重试 / 重置', '邮箱渠道可模拟不可用状态并给出原因，aria 状态与事件日志'] },
  },
  {
    id: 'third-party-sdk-notice', phase: 'P1', category: 'privacy', name: '第三方 SDK 与数据共享清单',
    summary: '列出已配置的第三方 SDK/服务、运营方、数据类别、处理目的、必需/可选与隐私政策入口；支持逐项展开与版本记录。',
    intent: '把第三方 SDK 披露做成可审计的标准组件：清单数据由配置驱动，只展示已登记项；披露不等于同意，必需/可选标注清楚；隐私政策链接使用白名单/受控打开，不嵌入不可信脚本。',
    mapsToTemplates: ['auth-consent', 'account-link'],
    mapsToStates: ['idle', 'consent_required', 'authenticated'],
    errorBindings: ['AUTH_CONFIG_INVALID', 'AUTH_CANCELLED', 'AUTH_IDENTITY_CONFLICT'],
    securityNotes: ['auth.scope.minimal', 'auth.consent.explicit', 'auth.logs.no-secrets', 'auth.secret.server-only'],
    tokens: [...BASE_TOKENS, 'text.body'],
    a11y: ['清单使用列表/定义列表；每项展开按钮带 aria-expanded 与 aria-controls', '展开区域有唯一 id；状态/展开事件用 role=status 播报', '隐私政策入口名含 SDK 名称与“隐私政策”；不得只靠图标表达'],
    contract: {
      props: [{ name: 'policyVersion', type: 'string', required: true, description: '隐私政策/清单版本号，与授权同意记录关联' }, { name: 'updatedAt', type: 'timestamp', required: true, description: '清单最近更新时间' }, { name: 'entries', type: 'SDKNoticeEntry[]', required: true, description: '{ id, name, operator, role, dataCategories[], purpose, required, privacyPath, region?, sdkVersion? }' }, { name: 'defaultExpandedId', type: 'string | null', required: false, default: null, description: '默认展开项；无默认时全部收起' }],
      events: [{ name: 'sdk-list-view', payload: '{ policyVersion, entryCount }' }, { name: 'sdk-expand', payload: '{ entryId, expanded:boolean }' }, { name: 'sdk-privacy-open', payload: '{ entryId, privacyPath }' }, { name: 'policy-version-change', payload: '{ from, to }' }],
      stateModel: ['collapsed', 'expanded', 'viewing-privacy'],
      composition: ['auth-scope-consent（授权同意记录）', 'auth-notice-preferences（通知设置）', 'linked-identity-list（绑定关系）'],
    },
    demoSpec: { filenamePattern: 'auth-third-party-sdk-notice-<platform>.html', features: ['示例清单（演示数据）三条：登录、推送、崩溃分析', '每条可展开/收起查看运营方、数据类别、目的、必需/可选与隐私政策入口', '政策版本/更新时间展示；点击隐私政策仅记录事件（不打开外部链接）', 'aria-expanded/aria-controls、状态播报与事件日志'] },
  },
]

export const P1_COMPONENT_CSS = `
.p1-note { padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-bg); font-size: var(--text-caption); line-height: 1.55; color: var(--color-fg-muted); overflow-wrap: anywhere; }
.p1-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 999px; border: 1px solid var(--color-border); font-size: var(--text-caption); line-height: 1.3; color: var(--color-fg-muted); white-space: nowrap; }
.p1-badge.is-warn { border-color: var(--color-danger, #B42318); color: var(--color-danger, #B42318); }
.p1-badge.is-on { border-color: var(--color-brand); color: var(--color-brand); }
.p1-row { display: flex; flex-wrap: wrap; gap: var(--space-sm); align-items: center; }
.p1-between { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-sm); flex-wrap: wrap; }
.p1-stack { display: flex; flex-direction: column; gap: var(--space-sm); min-width: 0; }
.p1-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--space-sm); }
.p1-item { display: flex; align-items: flex-start; gap: var(--space-sm); padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); min-width: 0; }
.p1-item-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.p1-item-copy strong { overflow-wrap: anywhere; }
.p1-item-copy span { font-size: var(--text-caption); color: var(--color-fg-muted); overflow-wrap: anywhere; line-height: 1.45; }
.p1-avatar { width: 36px; height: 36px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; flex: 0 0 36px; background: var(--color-bg); border: 1px solid var(--color-border); color: var(--color-fg); font-weight: 700; }
.p1-field { display: flex; flex-direction: column; gap: 5px; }
.p1-field > label { font-size: var(--text-label); font-weight: 600; }
.p1-input { width: 100%; min-height: var(--touch-min); padding: 0 var(--space-sm); border: 1.5px solid var(--color-border); border-radius: var(--field-radius); background: var(--color-bg); color: var(--color-fg); font: inherit; }
.p1-textarea { min-height: 80px; padding: var(--space-sm); resize: vertical; }
.p1-error { margin: 0; color: var(--color-danger, #B42318); font-size: var(--text-caption); line-height: 1.45; }
.p1-actions { display: flex; gap: var(--space-sm); flex-wrap: wrap; }
.p1-actions > * { flex: 1 1 auto; }
.p1-sheet-backdrop { position: fixed; inset: 0; z-index: 60; display: flex; align-items: flex-end; justify-content: center; padding: var(--space-md); background: rgba(0, 0, 0, .48); }
.p1-sheet-backdrop[hidden] { display: none; }
.p1-sheet { width: min(100%, 440px); max-height: 86vh; overflow: auto; background: var(--color-surface); color: var(--color-fg); border: 1px solid var(--color-border); border-radius: var(--card-radius); padding: var(--space-md); box-shadow: 0 12px 36px rgba(0, 0, 0, .24); display: flex; flex-direction: column; gap: var(--space-md); }
.p1-sheet h2 { margin: 0; font-size: var(--text-title); line-height: 1.25; }
.p1-sheet p { margin: 0; font-size: var(--text-caption); line-height: 1.55; color: var(--color-fg-muted); }
.p1-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-sm); }
.p1-steps { display: flex; gap: 6px; flex-wrap: wrap; margin: 0; padding: 0; list-style: none; }
.p1-step { padding: 4px 9px; border-radius: 999px; border: 1px solid var(--color-border); font-size: var(--text-caption); color: var(--color-fg-muted); }
.p1-step.is-current { background: var(--color-brand); border-color: var(--color-brand); color: var(--color-bg); font-weight: 700; }
.p1-code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.95em; overflow-wrap: anywhere; }
.p1-log { margin: 0; padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-bg); color: var(--color-fg-muted); font-size: var(--text-caption); line-height: 1.5; max-height: 136px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
.p1-choice { display: flex; align-items: flex-start; gap: 8px; padding: var(--space-sm); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); cursor: pointer; line-height: 1.45; }
.p1-choice input { margin-top: 3px; accent-color: var(--color-brand); min-width: 18px; min-height: 18px; }
.p1-choice span { font-size: var(--text-label); }
.p1-choice small { display: block; color: var(--color-fg-muted); font-size: var(--text-caption); margin-top: 3px; line-height: 1.4; }
.p1-kv { display: grid; grid-template-columns: minmax(80px, .35fr) 1fr; gap: 4px 10px; margin: 0; font-size: var(--text-caption); line-height: 1.5; }
.p1-kv dt { color: var(--color-fg-muted); }
.p1-kv dd { margin: 0; overflow-wrap: anywhere; }
.p1-disclosure { border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg); }
.p1-disclosure summary { cursor: pointer; padding: var(--space-sm); min-height: var(--touch-min); display: flex; align-items: center; gap: var(--space-sm); list-style: none; }
.p1-disclosure summary::-webkit-details-marker { display: none; }
.p1-disclosure summary::before { content: '+'; font-weight: 700; width: 16px; text-align: center; }
.p1-disclosure[open] summary::before { content: '−'; }
.p1-disclosure-body { padding: 0 var(--space-sm) var(--space-sm); border-top: 1px solid var(--color-border); padding-top: var(--space-sm); }
.p1-sheet-trigger { width: 100%; }
`

function p1Shell(platformId, category, title, lead, body) {
  return `<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>Design Hub · P1 账号安全标准部件</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll">
    <div class="screen stack-lg">
      <div class="hero"><p class="eyebrow">STANDARD COMPONENT · P1 · ${category}</p><h1 tabindex="-1">${title}</h1><p class="lead">${lead}</p></div>
      ${body}
    </div>
  </main>
</div>`
}

// ------------------------------------------------------------ builders
function buildAccountRecovery(platformId) {
  const markup = `<section class="card" aria-labelledby="rec-card-title" data-auth-component="account-recovery-panel">
  <div class="p1-between"><h2 id="rec-card-title" style="margin:0">账号恢复向导</h2><span class="auth-draft-badge">P1 · recovery-security</span></div>
  <p class="caption">无法登录时按步骤恢复。为保证账号安全，不论账号是否存在都会显示统一提示；演示不发送真实短信/邮件、不修改真实账号。</p>
  <ol class="p1-steps" id="rec-steps" aria-label="恢复步骤"><li class="p1-step is-current" data-rec-step="identify">1 选择线索</li><li class="p1-step" data-rec-step="verify">2 验证</li><li class="p1-step" data-rec-step="reset">3 重设凭据</li><li class="p1-step" data-rec-step="done">4 完成</li></ol>
  <div class="p1-note" id="rec-identify">
    <p style="margin:0 0 6px"><strong>选择你能确认的脱敏线索</strong>（不会显示账号是否存在）</p>
    <label class="p1-choice"><input type="radio" name="rec-clue" value="phone" checked><span>手机号尾号 8000<small>验证方式：发送验证码至 138****8000（演示）</small></span></label>
    <label class="p1-choice"><input type="radio" name="rec-clue" value="email"><span>邮箱 a***@example.test<small>验证方式：发送验证码至脱敏邮箱（演示）</small></span></label>
    <div class="p1-actions"><button type="button" class="btn btn-primary" id="rec-send">发送验证码</button><button type="button" class="btn btn-secondary" id="rec-cancel">无法恢复？联系支持</button></div>
  </div>
  <div class="p1-stack" id="rec-verify" hidden>
    <h3 id="rec-verify-title" tabindex="-1" style="margin:0;font-size:var(--text-title)">输入验证码</h3>
    <p class="caption" id="rec-verify-desc">如果线索匹配，验证码将发送至脱敏联系方式。演示码：<strong>123456</strong>；超过尝试上限将暂时锁定。</p>
    <div class="p1-field"><label for="rec-code">6 位验证码</label><input class="p1-input" id="rec-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="请输入 6 位演示码" aria-describedby="rec-error rec-remaining"><p class="p1-error" id="rec-error" role="alert" hidden></p></div>
    <p class="caption" id="rec-remaining">剩余尝试次数：5</p>
    <div class="p1-actions"><button type="button" class="btn btn-primary" id="rec-verify-btn">验证并继续</button><button type="button" class="btn btn-secondary" id="rec-back">返回上一步</button></div>
  </div>
  <div class="p1-stack" id="rec-reset" hidden>
    <h3 id="rec-reset-title" tabindex="-1" style="margin:0;font-size:var(--text-title)">设置新凭据</h3>
    <p class="caption">请设置至少 <strong>12 位</strong>的新密码；恢复完成后不会自动登录，且会提示撤销其他设备的会话。</p>
    <div class="p1-field"><label for="rec-password">新密码（演示输入）</label><input class="p1-input" id="rec-password" type="password" autocomplete="new-password" placeholder="至少 12 位" aria-describedby="rec-pwd-error"><p class="p1-error" id="rec-pwd-error" role="alert" hidden></p></div>
    <div class="p1-field"><label for="rec-password2">再次输入新密码</label><input class="p1-input" id="rec-password2" type="password" autocomplete="new-password" placeholder="再次输入" aria-describedby="rec-pwd-error"></div>
    <div class="p1-actions"><button type="button" class="btn btn-primary" id="rec-reset-btn">重设凭据（演示）</button><button type="button" class="btn btn-secondary" id="rec-cancel2">取消恢复</button></div>
  </div>
  <div class="p1-stack" id="rec-done" hidden>
    <h3 id="rec-done-title" tabindex="-1" style="margin:0;font-size:var(--text-title)">凭据已重设（演示）</h3>
    <p class="p1-note">账号恢复流程已完成。真实产品应：撤销其他设备的会话、使旧恢复链接失效、发送安全通知，并要求用户重新登录；<strong>不会自动登录</strong>。</p>
    <div class="p1-actions"><button type="button" class="btn btn-primary" id="rec-restart">重新演示</button></div>
  </div>
  <p id="rec-status" class="auth-mini-note" role="status" aria-live="polite">尚未开始：选择一条你能确认的脱敏线索。统一提示，不泄露账号是否存在。</p>
  <pre class="auth-event-log" id="rec-log" aria-live="polite"><strong>events</strong>\n—</pre>
</section>`
  const script = [
    '(function(){',
    '  var logEl=document.getElementById("rec-log"),statusEl=document.getElementById("rec-status");var events=[];var attempts=5;var maxAttempts=5;var countdown=0;var timer=null;var step="identify";var channel="phone";var target="138****8000";',
    '  function log(name,payload){events.unshift(name+" "+JSON.stringify(payload));if(events.length>7)events.pop();logEl.textContent="events\\n"+events.join("\\n");}',
    '  function show(next){step=next;["identify","verify","reset","done"].forEach(function(s){document.getElementById("rec-"+s).hidden=s!==next;});Array.prototype.slice.call(document.querySelectorAll("[data-rec-step]")).forEach(function(el){el.classList.toggle("is-current",el.getAttribute("data-rec-step")===next);});var focusId=next==="verify"?"rec-verify-title":next==="reset"?"rec-reset-title":next==="done"?"rec-done-title":null;if(focusId)document.getElementById(focusId).focus();}',
    '  function setStatus(text,alert){statusEl.textContent=text;statusEl.setAttribute("role",alert?"alert":"status");}',
    '  document.getElementById("rec-send").addEventListener("click",function(){var checked=document.querySelector("input[name=rec-clue]:checked");channel=checked?checked.value:"phone";target=channel==="phone"?"138****8000":"a***@example.test";attempts=maxAttempts;document.getElementById("rec-remaining").textContent="剩余尝试次数："+attempts;document.getElementById("rec-error").hidden=true;document.getElementById("rec-code").value="";show("verify");setStatus("如果线索匹配，验证码已发送至 "+target+"（演示码 123456）。为防枚举，无论账号是否存在提示一致。",false);log("code-send",{channel:channel,maskedTarget:target});});',    
    '  document.querySelectorAll("input[name=rec-clue]").forEach(function(r){r.addEventListener("change",function(){setStatus("已选择验证方式，点击“发送验证码”继续。",false);});});',
    '  document.getElementById("rec-verify-btn").addEventListener("click",function(){if(attempts<=0){setStatus("尝试次数已用完，请稍后再试或联系支持；不会说明账号是否存在。",true);return;}var code=document.getElementById("rec-code").value.trim();if(code!=="123456"){attempts-=1;document.getElementById("rec-remaining").textContent="剩余尝试次数："+attempts;var err=document.getElementById("rec-error");err.textContent="验证码不正确，还可尝试 "+attempts+" 次（演示码 123456）。";err.hidden=false;document.getElementById("rec-code").setAttribute("aria-invalid","true");log("code-verify-failed",{attemptsRemaining:attempts});if(attempts<=0){setStatus("验证尝试已达上限，为保护账号暂时锁定。可稍后重试或联系支持。",true);log("locked",{attempts:maxAttempts,retryAfterSeconds:60});}else{setStatus("验证码不正确；请检查后重试。",true);}return;}document.getElementById("rec-error").hidden=true;document.getElementById("rec-code").removeAttribute("aria-invalid");log("code-verified",{channel:channel});show("reset");setStatus("联系方式验证通过（演示）。请设置新凭据；重设完成后不会自动登录。",false);});',
    '  document.getElementById("rec-back").addEventListener("click",function(){show("identify");setStatus("已返回线索选择；未发送任何新验证码。",false);});',
    '  function pwdError(msg){var el=document.getElementById("rec-pwd-error");el.textContent=msg;el.hidden=false;}',
    '  document.getElementById("rec-reset-btn").addEventListener("click",function(){var p1=document.getElementById("rec-password").value,p2=document.getElementById("rec-password2").value;if(p1.length<12){pwdError("新密码至少需要 12 位（演示规则）。");document.getElementById("rec-password").setAttribute("aria-invalid","true");document.getElementById("rec-password").focus();return;}if(p1!==p2){pwdError("两次输入的新密码不一致，请重新确认。");document.getElementById("rec-password2").setAttribute("aria-invalid","true");document.getElementById("rec-password2").focus();return;}document.getElementById("rec-pwd-error").hidden=true;document.getElementById("rec-password").removeAttribute("aria-invalid");document.getElementById("rec-password2").removeAttribute("aria-invalid");log("reset-submit",{credential:"<redacted-demo-only>"});log("recovery-complete",{revokedOtherSessions:true,autoLogin:false});show("done");setStatus("凭据已重设（演示）。不会自动登录；真实产品将撤销其他设备会话并发送安全通知。",false);document.getElementById("rec-password").value="";document.getElementById("rec-password2").value="";});',
    '  function cancelRecovery(){log("cancel",{});setStatus("已取消恢复，账号凭据未变更；如需帮助可联系人工支持。",false);show("identify");}',
    '  document.getElementById("rec-cancel").addEventListener("click",function(){log("support-contact",{});setStatus("已提供人工支持入口（演示）；联系支持时不要提供完整密码或验证码。",false);});',
    '  document.getElementById("rec-cancel2").addEventListener("click",cancelRecovery);document.getElementById("rec-restart").addEventListener("click",function(){attempts=maxAttempts;document.getElementById("rec-remaining").textContent="剩余尝试次数："+attempts;document.getElementById("rec-code").value="";show("identify");setStatus("已重置演示；尚未开始恢复。",false);});',
    '})();',
  ].join('\n')
  return { markup: p1Shell(platformId, 'recovery-security', '账号恢复向导', '分步找回账号，统一提示防枚举、限次验证、可取消。', markup), script }
}

function buildReauthDialog(platformId) {
  const markup = `<section class="card" aria-labelledby="reauth-card-title" data-auth-component="reauth-dialog">
  <div class="p1-between"><h2 id="reauth-card-title" style="margin:0">敏感操作二次验证对话框</h2><span class="auth-draft-badge">P1 · recovery-security</span></div>
  <p class="caption">绑定、解绑、合并或管理设备前，要求用户再次证明对该账号的控制权；仅签发短时、限定操作的 reauth grant。演示不修改真实账号。</p>
  <div id="reauth-page" class="p1-stack">
    <div class="p1-note">当前账号：林**（138****8000）· 已绑定：微信、支付宝、手机号。以下操作受保护：<strong>解绑微信登录</strong>。</div>
    <button type="button" class="btn btn-primary p1-sheet-trigger" id="reauth-open-btn">模拟解绑微信登录（打开二次验证）</button>
    <div id="reauth-result" class="p1-note" role="status" aria-live="polite" hidden></div>
  </div>
  <p id="reauth-status" class="auth-mini-note" role="status" aria-live="polite">对话框未打开；点击上方按钮触发二次验证。</p>
  <pre class="auth-event-log" id="reauth-log" aria-live="polite"><strong>events</strong>\n—</pre>
  <div id="reauth-backdrop" class="auth-dialog-backdrop" hidden>
    <div id="reauth-dialog" class="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="reauth-title" aria-describedby="reauth-desc">
      <div class="p1-dialog-head"><h2 id="reauth-title">二次验证 · 解绑微信登录</h2><span class="p1-badge">step-up</span></div>
      <p id="reauth-desc" class="caption">为保护账号，请在继续前验证当前账号。验证成功仅获得 <strong>5 分钟</strong>内执行“解绑微信登录”的短时授权，不改变其他登录方式。若取消，微信仍保持绑定。</p>
      <div class="p1-note">目标线索：<strong>138****8000</strong> · 操作范围：<span class="p1-code">unbind_identity（微信）</span> · 不可转用于合并、修改密码或其他账号。</div>
      <div class="p1-field"><label for="reauth-code">6 位验证码</label><input class="p1-input" id="reauth-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="演示码 123456" aria-describedby="reauth-error reauth-attempts"><p class="p1-error" id="reauth-error" role="alert" hidden></p></div>
      <p class="caption" id="reauth-attempts">剩余尝试次数：3 · 演示码 123456</p>
      <div class="p1-actions"><button type="button" class="btn btn-secondary" id="reauth-cancel-btn">取消，保持原状</button><button type="button" class="btn btn-primary" id="reauth-confirm-btn">确认验证</button></div>
      <p class="caption">按 Esc 也可取消；取消或失败不会关闭账号当前登录态，也不会执行敏感操作。</p>
    </div>
  </div>
</section>`
  const script = [
    '(function(){',
    '  var logEl=document.getElementById("reauth-log"),statusEl=document.getElementById("reauth-status"),backdrop=document.getElementById("reauth-backdrop"),codeEl=document.getElementById("reauth-code"),errEl=document.getElementById("reauth-error"),attemptsEl=document.getElementById("reauth-attempts"),trigger=document.getElementById("reauth-open-btn"),resultEl=document.getElementById("reauth-result");var events=[];var attempts=3;var busy=false;var lastReason="button";',
    '  function log(name,payload){events.unshift(name+" "+JSON.stringify(payload));if(events.length>7)events.pop();logEl.textContent="events\\n"+events.join("\\n");}',
    '  function setStatus(text,alert){statusEl.textContent=text;statusEl.setAttribute("role",alert?"alert":"status");}',
    '  function focusables(){return [document.getElementById("reauth-cancel-btn"),document.getElementById("reauth-confirm-btn"),document.getElementById("reauth-code")];}',
    '  function onKey(e){if(backdrop.hidden)return;if(e.key==="Escape"){e.preventDefault();closeDialog("escape");return;}if(e.key==="Tab"){var list=focusables();var i=list.indexOf(document.activeElement);if(i<0)i=e.shiftKey?0:list.length-1;var next=e.shiftKey?(i-1+list.length)%list.length:(i+1)%list.length;e.preventDefault();list[next].focus();}}',
    '  function openDialog(){if(busy)return;backdrop.hidden=false;attempts=3;errEl.hidden=true;codeEl.value="";codeEl.removeAttribute("aria-invalid");attemptsEl.textContent="剩余尝试次数：3 · 演示码 123456";document.addEventListener("keydown",onKey);log("reauth-open",{purpose:"unbind-identity",provider:"wechat",grantScope:"unbind_identity",ttlSeconds:300});setStatus("二次验证对话框已打开；焦点在对话框内。取消不会改变微信绑定。",false);codeEl.focus();}',
    '  function closeDialog(reason){backdrop.hidden=true;document.removeEventListener("keydown",onKey);lastReason=reason||"button";log("reauth-cancel",{reason:lastReason});trigger.focus();}',
    '  trigger.addEventListener("click",openDialog);',
    '  document.getElementById("reauth-cancel-btn").addEventListener("click",function(){closeDialog("button");setStatus("已取消二次验证，微信仍保持绑定；未执行任何变更。",false);});',
    '  backdrop.addEventListener("click",function(e){if(e.target===backdrop){closeDialog("backdrop");setStatus("已点击遮罩取消，微信仍保持绑定；未执行任何变更。",false);}});',
    '  document.getElementById("reauth-confirm-btn").addEventListener("click",function(){if(busy)return;var v=codeEl.value.trim();if(v!=="123456"){attempts-=1;attemptsEl.textContent="剩余尝试次数："+Math.max(0,attempts)+" · 演示码 123456";errEl.textContent=attempts>0?"验证码不正确，请重试（演示码 123456）。剩余 "+attempts+" 次。":"验证失败次数过多，本次二次验证已结束；请关闭后重新发起。";errEl.hidden=false;codeEl.setAttribute("aria-invalid","true");codeEl.focus();log("reauth-failed",{reason:"invalid-code",attemptsRemaining:Math.max(0,attempts)});setStatus("二次验证失败，对话框保持打开；未执行任何变更。",true);if(attempts<=0){document.getElementById("reauth-confirm-btn").disabled=true;}return;}busy=true;document.getElementById("reauth-cancel-btn").disabled=true;document.getElementById("reauth-confirm-btn").disabled=true;setStatus("正在验证并签发短时授权（演示）…",false);log("reauth-submit",{purpose:"unbind-identity"});window.setTimeout(function(){busy=false;backdrop.hidden=true;document.removeEventListener("keydown",onKey);var grant={scope:"unbind_identity",provider:"wechat",oneTime:true,expiresInSeconds:300};log("reauth-success",grant);resultEl.hidden=false;resultEl.textContent="二次验证通过：已签发短时授权（scope=unbind_identity · 仅限解绑微信 · 5 分钟内有效 · 一次性）。仅表示可继续执行解绑确认，真实产品仍由服务端校验授权并执行解绑。";resultEl.setAttribute("role","status");resultEl.tabIndex=-1;resultEl.focus();setStatus("二次验证成功；短时授权不会复用于其他敏感操作。",false);document.getElementById("reauth-confirm-btn").disabled=false;document.getElementById("reauth-cancel-btn").disabled=false;},600);});',
    '})();',
  ].join('\n')
  return { markup: p1Shell(platformId, 'recovery-security', '敏感操作二次验证对话框', 'step-up 强认证：说明目的、短时 grant、模态焦点管理。', markup), script }
}

function buildRiskChallenge(platformId) {
  const markup = `<section class="card" aria-labelledby="risk-card-title" data-auth-component="risk-challenge-panel">
  <div class="p1-between"><h2 id="risk-card-title" style="margin:0">风控验证挑战面板</h2><span class="auth-draft-badge">P1 · recovery-security</span></div>
  <p class="caption">风控要求继续验证时展示可插拔挑战；挑战绑定会话、有过期与限次，不静默跳过。演示不调用真实风控服务。</p>
  <div class="p1-note">挑战 ID：<span class="p1-code">rc_demo_7f2a</span> · 风险等级：<strong>中</strong> · 过期：约 2 分钟后（演示）。请选择要模拟的挑战类型：</div>
  <div class="chip-row" role="group" aria-label="选择风控挑战类型"><button type="button" class="chip" data-risk-type="device-approval" aria-pressed="true">设备确认</button><button type="button" class="chip" data-risk-type="otp" aria-pressed="false">短信验证</button><button type="button" class="chip" data-risk-type="human-check" aria-pressed="false">人机校验</button></div>
  <div id="risk-body" class="p1-stack"></div>
  <div class="p1-actions"><button type="button" class="btn btn-secondary" id="risk-support">联系支持</button><button type="button" class="btn btn-secondary" id="risk-cancel">取消并返回</button><button type="button" class="btn btn-secondary" id="risk-expire">模拟挑战过期</button></div>
  <p id="risk-status" class="auth-mini-note" role="status" aria-live="polite">请选择挑战类型并完成验证；取消不会改变当前账号状态。</p>
  <pre class="auth-event-log" id="risk-log" aria-live="polite"><strong>events</strong>\n—</pre>
</section>`
  const script = [
    '(function(){',
    '  var logEl=document.getElementById("risk-log"),statusEl=document.getElementById("risk-status"),body=document.getElementById("risk-body");var events=[];var type="device-approval";var attempts=3;var maxAttempts=3;var expired=false;var done=false;',
    '  function log(name,payload){events.unshift(name+" "+JSON.stringify(payload));if(events.length>7)events.pop();logEl.textContent="events\\n"+events.join("\\n");}',
    '  function setStatus(text,alert){statusEl.textContent=text;statusEl.setAttribute("role",alert?"alert":"status");}',
    '  function render(){if(done)return;if(expired){body.innerHTML="<div class=\\"p1-note\\" role=\\"alert\\"><strong>挑战已过期。</strong>本次挑战不能再使用；请重新发起原操作获取新挑战，取消不会改变账号状态。</div>";return;}if(type==="device-approval"){body.innerHTML="<div class=\\"p1-note\\">已向你的另一台已登录设备发送确认请求（演示）。请在该设备上核对操作并选择允许或拒绝。</div><div class=\\"p1-actions\\"><button type=\\"button\\" class=\\"btn btn-primary\\" id=\\"risk-device-ok\\">模拟另一设备已允许</button><button type=\\"button\\" class=\\"btn btn-secondary\\" id=\\"risk-device-no\\">模拟另一设备拒绝</button></div>";document.getElementById("risk-device-ok").addEventListener("click",passed);document.getElementById("risk-device-no").addEventListener("click",function(){failed("device-denied",true);});return;}if(type==="otp"){body.innerHTML="<div class=\\"p1-field\\"><label for=\\"risk-code\\">6 位短信验证码</label><input class=\\"p1-input\\" id=\\"risk-code\\" type=\\"text\\" inputmode=\\"numeric\\" autocomplete=\\"one-time-code\\" maxlength=\\"6\\" placeholder=\\"演示码 123456\\" aria-describedby=\\"risk-error\\"><p class=\\"p1-error\\" id=\\"risk-error\\" role=\\"alert\\" hidden></p></div><p class=\\"caption\\">剩余尝试次数：<strong id=\\"risk-left\\">"+attempts+"</strong>；演示码 123456，发送/校验均由服务端限速。</p><div class=\\"p1-actions\\"><button type=\\"button\\" class=\\"btn btn-primary\\" id=\\"risk-otp-btn\\">验证</button></div>";document.getElementById("risk-otp-btn").addEventListener("click",function(){var el=document.getElementById("risk-code"),err=document.getElementById("risk-error");if(el.value.trim()!=="123456"){attempts-=1;document.getElementById("risk-left").textContent=String(attempts);err.textContent="验证码不正确，还可尝试 "+attempts+" 次（演示码 123456）。";err.hidden=false;el.setAttribute("aria-invalid","true");el.focus();failed("invalid-otp",attempts>0);return;}passed();});return;}body.innerHTML="<div class=\\"p1-note\\">请完成简单的人机校验（演示）。真实接入由官方/合规风控组件完成，不在此收集设备指纹或行为数据。</div><label class=\\"p1-choice\\"><input type=\\"checkbox\\" id=\\"risk-human\\"><span>我不是机器人（演示校验）<small>仅本地演示，不发送任何数据</small></span></label><div class=\\"p1-actions\\"><button type=\\"button\\" class=\\"btn btn-primary\\" id=\\"risk-human-btn\\">完成人机校验</button></div>";document.getElementById("risk-human-btn").addEventListener("click",function(){if(!document.getElementById("risk-human").checked){failed("human-check-required",true);return;}passed();});}',
    '  function passed(){if(done||expired)return;done=true;log("challenge-verify",{challengeId:"rc_demo_7f2a",type:type});log("challenge-passed",{challengeId:"rc_demo_7f2a",riskDecisionId:"rd_demo_001"});body.innerHTML="<div class=\\"p1-note\\" role=\\"status\\"><strong>挑战通过（演示）。</strong>已签发一次性 riskDecisionId=rd_demo_001，仅可用于当前操作；仍需继续原授权/敏感操作流程。</div>";setStatus("风控挑战通过（演示）。并不等于已登录或敏感操作已完成。",false);}',
    '  function failed(reason,retryable){if(done||expired)return;log("challenge-failed",{challengeId:"rc_demo_7f2a",type:type,reason:reason,attemptsRemaining:retryable?attempts:0,retryable:retryable});if(!retryable||attempts<=0){done=true;body.innerHTML="<div class=\\"p1-note\\" role=\\"alert\\"><strong>挑战未通过且不可继续自动重试。</strong>为保护账号，请取消并稍后重试，或联系支持；不会静默放行。</div>";setStatus("风控挑战未通过，已达到限制；请稍后重试或联系支持。",true);return;}setStatus("挑战未通过，可重试；尚未获得任何授权。",true);}',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-risk-type]")).forEach(function(btn){btn.addEventListener("click",function(){if(done||expired)return;type=btn.getAttribute("data-risk-type");attempts=maxAttempts;Array.prototype.slice.call(document.querySelectorAll("[data-risk-type]")).forEach(function(el){el.setAttribute("aria-pressed",el===btn?"true":"false");});log("challenge-start",{challengeId:"rc_demo_7f2a",type:type});setStatus("已切换到新的挑战类型（演示）；验证前不会改变账号/会话状态。",false);render();var first=body.querySelector("input,button");if(first)first.focus();});});',
    '  document.getElementById("risk-expire").addEventListener("click",function(){if(done)return;expired=true;log("challenge-expired",{challengeId:"rc_demo_7f2a"});document.getElementById("risk-support").disabled=false;render();setStatus("挑战已过期；旧挑战作废，必须重新发起原操作获取新挑战。",true);});',
    '  document.getElementById("risk-cancel").addEventListener("click",function(){log("challenge-cancel",{challengeId:"rc_demo_7f2a"});done=true;setStatus("已取消风控挑战，未获得任何授权，账号与会话保持原状。",false);});',
    '  document.getElementById("risk-support").addEventListener("click",function(){log("support-open",{challengeId:"rc_demo_7f2a"});setStatus("已请求人工支持（演示）；支持人员不会索要你的验证码或密码。",false);});',
    '  render();',
    '})();',
  ].join('\n')
  return { markup: p1Shell(platformId, 'recovery-security', '风控验证挑战面板', '可插拔 challenge：限次、过期、取消不静默放行。', markup), script }
}

function buildSessionDevices(platformId) {
  const markup = `<section class="card" aria-labelledby="sess-card-title" data-auth-component="session-device-list">
  <div class="p1-between"><h2 id="sess-card-title" style="margin:0">登录设备与会话列表</h2><span class="auth-draft-badge">P1 · sessions</span></div>
  <p class="caption">查看当前账号的活跃会话；退出前确认影响范围，当前设备退出将结束本次登录。演示设备与时间为合成数据。</p>
  <div class="p1-between"><p class="caption" id="sess-summary" style="margin:0">活跃会话：3 台</p><button type="button" class="btn btn-secondary btn-sm" id="sess-all-btn">退出其他设备</button></div>
  <ul class="p1-list" id="sess-list" aria-label="活跃登录设备"></ul>
  <p id="sess-status" class="auth-mini-note" role="status" aria-live="polite">请选择要退出的设备；撤销前会先确认，不会影响其他未选设备。</p>
  <pre class="auth-event-log" id="sess-log" aria-live="polite"><strong>events</strong>\n—</pre>
  <div id="sess-backdrop" class="auth-dialog-backdrop" hidden>
    <div class="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="sess-dialog-title" aria-describedby="sess-dialog-desc">
      <h2 id="sess-dialog-title">退出登录确认</h2>
      <p id="sess-dialog-desc" class="caption"></p>
      <div class="p1-actions"><button type="button" class="btn btn-secondary" id="sess-cancel-btn">取消</button><button type="button" class="btn btn-primary" id="sess-confirm-btn">确认退出（演示）</button></div>
      <p class="caption">真实撤销前若账号开启保护，应先完成 reauth-dialog 二次验证；服务端撤销对应会话，并记录脱敏审计。</p>
    </div>
  </div>
</section>`
  const script = [
    '(function(){',
    '  var logEl=document.getElementById("sess-log"),statusEl=document.getElementById("sess-status"),listEl=document.getElementById("sess-list"),backdrop=document.getElementById("sess-backdrop"),allBtn=document.getElementById("sess-all-btn");var events=[];var pending=null;var lastTrigger=null;',
    '  var sessions=[{id:"s-cur",deviceName:"MacBook Air · Chrome",client:"桌面浏览器",lastActive:"刚刚",current:true,riskFlag:null},{id:"s-ipad",deviceName:"iPad Pro",client:"移动 App",lastActive:"2 小时前",current:false,riskFlag:"new-device"},{id:"s-win",deviceName:"Windows 台式机 · Edge",client:"桌面浏览器",lastActive:"昨天 21:10",current:false,riskFlag:null}];',
    '  function log(name,payload){events.unshift(name+" "+JSON.stringify(payload));if(events.length>7)events.pop();logEl.textContent="events\\n"+events.join("\\n");}',
    '  function setStatus(text,alert){statusEl.textContent=text;statusEl.setAttribute("role",alert?"alert":"status");}',
    '  function render(){listEl.innerHTML="";sessions.forEach(function(s){var li=document.createElement("li");li.className="p1-item";li.setAttribute("data-session-id",s.id);var copy=document.createElement("div");copy.className="p1-item-copy";var name=document.createElement("strong");name.textContent=s.deviceName+(s.current?" · 本机":"")+(s.riskFlag==="new-device"?" · 新设备":" ");var meta=document.createElement("span");meta.textContent=s.client+" · 最近活跃："+s.lastActive;copy.appendChild(name);copy.appendChild(meta);li.appendChild(copy);var badge=document.createElement("span");badge.className="p1-badge"+(s.current?" is-on":s.riskFlag?" is-warn":"");badge.textContent=s.current?"当前设备":s.riskFlag==="new-device"?"新设备":"活跃";li.appendChild(badge);var btn=document.createElement("button");btn.type="button";btn.className="btn btn-secondary btn-sm";btn.textContent=s.current?"退出本机":"退出登录";btn.setAttribute("aria-label","退出 “"+s.deviceName+"” 的登录");btn.addEventListener("click",function(){lastTrigger=btn;if(s.current){openConfirm({kind:"single",session:s});}else{openConfirm({kind:"single",session:s});}});li.appendChild(btn);listEl.appendChild(li);});var others=sessions.filter(function(s){return !s.current;}).length;document.getElementById("sess-summary").textContent="活跃会话："+sessions.length+" 台"+(sessions.some(function(s){return !s.current;})?"（其他设备 "+others+" 台）":"");allBtn.disabled=others===0;}',
    '  function openConfirm(target){pending=target;var title=document.getElementById("sess-dialog-title"),desc=document.getElementById("sess-dialog-desc");if(target.kind==="all"){title.textContent="退出其他设备";desc.textContent="将退出其他所有设备（"+sessions.filter(function(s){return !s.current;}).map(function(s){return s.deviceName;}).join("、")+"）。当前设备保持登录；被退出的设备需要重新验证登录。";}else if(target.session.current){title.textContent="退出当前设备";desc.textContent="将结束本机当前会话，你需要重新登录才能继续使用账号。其他设备不受影响。";log("session-revoke-request",{sessionId:target.session.id,scope:"current"});}else{title.textContent="退出 “"+target.session.deviceName+"”";desc.textContent="该设备的登录会话将被撤销，需要重新验证登录；当前设备不受影响。";log("session-revoke-request",{sessionId:target.session.id});}backdrop.hidden=false;document.addEventListener("keydown",onKey);document.getElementById("sess-cancel-btn").focus();}',
    '  function closeConfirm(){backdrop.hidden=true;document.removeEventListener("keydown",onKey);if(lastTrigger)lastTrigger.focus();pending=null;}',
    '  function onKey(e){if(backdrop.hidden)return;if(e.key==="Escape"){e.preventDefault();var id=pending?(pending.kind==="all"?"all-others":pending.session.id):"";closeConfirm();log("session-revoke-cancel",{target:id});setStatus("已取消退出，所有会话保持登录。",false);return;}if(e.key==="Tab"){var a=document.getElementById("sess-cancel-btn"),b=document.getElementById("sess-confirm-btn");if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus();}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus();}}}',
    '  document.getElementById("sess-cancel-btn").addEventListener("click",function(){var id=pending?(pending.kind==="all"?"all-others":pending.session.id):"";closeConfirm();log("session-revoke-cancel",{target:id});setStatus("已取消退出，所有会话保持登录。",false);});',
    '  backdrop.addEventListener("click",function(e){if(e.target===backdrop){var id=pending?(pending.kind==="all"?"all-others":pending.session.id):"";closeConfirm();log("session-revoke-cancel",{target:id});setStatus("已取消退出，所有会话保持登录。",false);}});',
    '  allBtn.addEventListener("click",function(){if(sessions.filter(function(s){return !s.current;}).length===0)return;lastTrigger=allBtn;log("session-revoke-request",{scope:"all-others"});openConfirm({kind:"all"});});',
    '  document.getElementById("sess-confirm-btn").addEventListener("click",function(){if(!pending)return;var target=pending;var id=target.kind==="all"?"all-others":target.session.id;closeConfirm();if(target.kind==="all"){sessions=sessions.filter(function(s){return s.current;});log("session-revoke-confirm",{scope:"all-others",reauthRequired:true});log("session-revoked",{scope:"all-others",currentSessionEnded:false});render();setStatus("已退出其他所有设备（演示）；当前设备保持登录。",false);return;}if(target.session.current){sessions=sessions.filter(function(s){return s.id!==target.session.id;});log("session-revoke-confirm",{sessionId:id,scope:"current"});log("session-revoked",{sessionId:id,currentSessionEnded:true});render();allBtn.disabled=true;setStatus("当前设备的会话已结束（演示）：请重新登录；其他设备不受影响。",false);}else{sessions=sessions.filter(function(s){return s.id!==target.session.id;});log("session-revoke-confirm",{sessionId:id});log("session-revoked",{sessionId:id,currentSessionEnded:false});render();setStatus("已退出 “"+target.session.deviceName+"” 的登录（演示）；当前设备仍保持登录。",false);lastTrigger=allBtn;allBtn.focus();}});',
    '  render();',
    '})();',
  ].join('\n')
  return { markup: p1Shell(platformId, 'sessions', '登录设备与会话列表', '可见、可撤销的会话管理，退出前确认并保护本机状态。', markup), script }
}

function buildAccountSwitcher(platformId) {
  const markup = `<section class="card" aria-labelledby="switch-card-title" data-auth-component="account-switcher">
  <div class="p1-between"><h2 id="switch-card-title" style="margin:0">多账号切换面板</h2><span class="auth-draft-badge">P1 · sessions</span></div>
  <p class="caption">同一设备可保有多个账号，但只有一个“当前账号”。切换会重置账号上下文；未保存内容需确认。</p>
  <div class="p1-note" role="status" aria-live="polite">当前账号：<strong id="switch-current">林**（个人）</strong> · 138****8000 · 当前页面：草稿 2 条未保存</div>
  <button type="button" class="btn btn-primary p1-sheet-trigger" id="switch-open-btn">切换账号</button>
  <p id="switch-status" class="auth-mini-note" role="status" aria-live="polite">点击“切换账号”打开账号面板；取消或失败会保留当前账号。</p>
  <pre class="auth-event-log" id="switch-log" aria-live="polite"><strong>events</strong>\n—</pre>
  <div id="switch-backdrop" class="p1-sheet-backdrop" hidden>
    <div id="switch-sheet" class="p1-sheet" role="dialog" aria-modal="true" aria-labelledby="switch-title" aria-describedby="switch-desc">
      <div class="p1-dialog-head"><h2 id="switch-title">切换账号</h2><button type="button" class="btn btn-secondary btn-sm" id="switch-close-btn" aria-label="关闭账号切换面板">关闭</button></div>
      <p id="switch-desc">选择要切换到的账号。切换后将使用该账号的独立会话与数据上下文，不会把旧账号的页面数据带到新账号。</p>
      <ul class="p1-list" id="switch-list" aria-label="已添加账号"></ul>
      <div class="p1-actions"><button type="button" class="btn btn-secondary" id="switch-add-btn">＋ 添加账号</button><button type="button" class="btn btn-secondary" id="switch-signout-btn">退出当前账号</button></div>
      <div id="switch-back" class="p1-note" role="alertdialog" aria-labelledby="switch-back-title" hidden><strong id="switch-back-title">当前页面有未保存的草稿（2 条）</strong><p>切换到 <span id="switch-target-name"></span> 将放弃当前账号未保存的草稿；账号间上下文不会共享。</p><div class="p1-actions"><button type="button" class="btn btn-secondary" id="switch-cancel-btn">留在当前账号</button><button type="button" class="btn btn-primary" id="switch-confirm-btn">放弃草稿并切换</button></div></div>
      <p class="caption">演示数据为合成账号；不会访问真实会话或读取其他账号资料。</p>
    </div>
  </div>
</section>`
  const script = [
    '(function(){',
    '  var logEl=document.getElementById("switch-log"),statusEl=document.getElementById("switch-status"),backdrop=document.getElementById("switch-backdrop"),listEl=document.getElementById("switch-list"),openBtn=document.getElementById("switch-open-btn");var events=[];var current="a-personal";var pending="";var accounts=[{id:"a-personal",name:"林**",relation:"个人",masked:"138****8000",mark:"林",draft:true},{id:"a-work",name:"林**",relation:"工作",masked:"139****4821",mark:"工",draft:false}];',
    '  function log(name,payload){events.unshift(name+" "+JSON.stringify(payload));if(events.length>7)events.pop();logEl.textContent="events\\n"+events.join("\\n");}',
    '  function currentAccount(){return accounts.filter(function(a){return a.id===current;})[0];}',
    '  function setStatus(text,alert){statusEl.textContent=text;statusEl.setAttribute("role",alert?"alert":"status");}',
    '  function render(){renderList();renderCurrent();}',
    '  function renderCurrent(){var a=currentAccount();document.getElementById("switch-current").textContent=a?a.name+"（"+a.relation+"）":"（无当前账号）";}',
    '  function renderList(){listEl.innerHTML="";accounts.forEach(function(a){var li=document.createElement("li");li.className="p1-item";var av=document.createElement("span");av.className="p1-avatar";av.setAttribute("aria-hidden","true");av.textContent=a.mark;li.appendChild(av);var copy=document.createElement("div");copy.className="p1-item-copy";var strong=document.createElement("strong");strong.textContent=a.name+"（"+a.relation+"）"+(a.id===current?" · 当前账号":"");var meta=document.createElement("span");meta.textContent=a.masked+(a.id===current&&a.draft?" · 2 条未保存草稿":"");copy.appendChild(strong);copy.appendChild(meta);li.appendChild(copy);var btn=document.createElement("button");btn.type="button";btn.className="btn "+(a.id===current?"btn-secondary":"btn-primary")+" btn-sm";btn.textContent=a.id===current?"当前":"切换";btn.setAttribute("aria-label",(a.id===current?"当前账号 ":"切换到 ")+a.name+"（"+a.relation+"）");btn.disabled=a.id===current;if(a.id!==current){btn.addEventListener("click",function(){log("account-switch-request",{accountId:a.id});if(currentAccount()&&currentAccount().draft){pending=a.id;document.getElementById("switch-target-name").textContent=a.name+"（"+a.relation+"）";document.getElementById("switch-back").hidden=false;document.getElementById("switch-cancel-btn").focus();}else{doSwitch(a.id);}});}li.appendChild(btn);listEl.appendChild(li);});}',
    '  function doSwitch(id){var target=accounts.filter(function(a){return a.id===id;})[0];if(!target)return;var from=current;document.getElementById("switch-back").hidden=true;log("account-switch-confirm",{accountId:id,discardDraft:currentAccount()?!!currentAccount().draft:false});current=id;var old=currentAccount();render();backdrop.hidden=true;document.removeEventListener("keydown",onKey);log("account-switched",{fromAccountId:from,accountId:id,contextReset:true});setStatus("已切换到 "+target.name+"（"+target.relation+"）（演示）。旧账号上下文已清理，不会带到新账号；真实产品应使用目标账号的新会话并重新加载其数据。",false);if(old)openBtn.focus();}',
    '  function onKey(e){if(backdrop.hidden)return;if(e.key==="Escape"){e.preventDefault();closeSheet("escape");return;}if(e.key==="Tab"){var items=Array.prototype.slice.call(document.getElementById("switch-sheet").querySelectorAll("button:not([disabled]),input,select,textarea")).filter(function(el){return el.offsetParent!==null;});if(items.length===0)return;var i=items.indexOf(document.activeElement);if(i<0)i=e.shiftKey?0:items.length-1;var next=e.shiftKey?(i-1+items.length)%items.length:(i+1)%items.length;e.preventDefault();items[next].focus();}}',
    '  function closeSheet(reason){if(pending){log("account-switch-cancel",{accountId:pending});pending="";}backdrop.hidden=true;document.removeEventListener("keydown",onKey);document.getElementById("switch-back").hidden=true;openBtn.focus();setStatus("已关闭账号面板（"+reason+"），当前账号保持不变。",false);}',
    '  openBtn.addEventListener("click",function(){log("account-switch-open",{currentAccountId:current});backdrop.hidden=false;document.getElementById("switch-back").hidden=true;pending="";document.addEventListener("keydown",onKey);renderList();document.getElementById("switch-close-btn").focus();setStatus("账号面板已打开；暂停与切换只影响所选账号，不会静默合并。",false);});',
    '  document.getElementById("switch-close-btn").addEventListener("click",function(){closeSheet("close");});backdrop.addEventListener("click",function(e){if(e.target===backdrop)closeSheet("backdrop");});',
    '  document.getElementById("switch-cancel-btn").addEventListener("click",function(){if(pending)log("account-switch-cancel",{accountId:pending});pending="";document.getElementById("switch-back").hidden=true;setStatus("已选择留在当前账号；未保存的草稿保留。",false);document.getElementById("switch-list").querySelector("button:not([disabled])").focus();});',
    '  document.getElementById("switch-confirm-btn").addEventListener("click",function(){if(pending)doSwitch(pending);});',
    '  document.getElementById("switch-add-btn").addEventListener("click",function(){log("add-account-start",{});pending="";document.getElementById("switch-back").hidden=true;backdrop.hidden=true;document.removeEventListener("keydown",onKey);setStatus("添加账号将进入完整授权流程：auth-provider-list → auth-scope-consent → 服务端校验并创建目标账号独立会话（演示未实际发起）。",false);if(openBtn)openBtn.focus();});',
    '  document.getElementById("switch-signout-btn").addEventListener("click",function(){log("sign-out-request",{});pending="";closeSheet("sign-out-request");setStatus("已发出退出当前账号请求（演示）。真实产品将撤销当前本地会话并回到登录页；不会删除其他已添加账号。",false);});',
    '  render();',
    '})();',
  ].join('\n')
  return { markup: p1Shell(platformId, 'sessions', '多账号切换面板', '显式当前账号、未保存内容确认与独立上下文切换。', markup), script }
}

function buildGuestUpgrade(platformId) {
  const markup = `<section class="card" aria-labelledby="guest-card-title" data-auth-component="guest-upgrade-sheet">
  <div class="p1-between"><h2 id="guest-card-title" style="margin:0">游客升级为正式账号面板</h2><span class="auth-draft-badge">P1 · sessions</span></div>
  <p class="caption">游客（匿名会话）可继续浏览；升级只在你主动选择时发生。先说明保留与不迁移的数据，取消不会丢失游客数据，也不自动合并已有账号。</p>
  <div class="p1-note"><strong>游客记录（演示）：</strong>购物车 3 件 · 收藏 2 项 · 本机缓存偏好 1 项</div>
  <button type="button" class="btn btn-primary p1-sheet-trigger" id="guest-open-btn">升级为正式账号</button>
  <p id="guest-status" class="auth-mini-note" role="status" aria-live="polite">尚未升级：你仍是游客，可继续使用当前会话；不会强制阻断浏览。</p>
  <pre class="auth-event-log" id="guest-log" aria-live="polite"><strong>events</strong>\n—</pre>
  <div id="guest-backdrop" class="p1-sheet-backdrop" hidden>
    <div id="guest-sheet" class="p1-sheet" role="dialog" aria-modal="true" aria-labelledby="guest-title" aria-describedby="guest-desc">
      <div class="p1-dialog-head"><h2 id="guest-title">升级为正式账号</h2><button type="button" class="btn btn-secondary btn-sm" id="guest-close-btn" aria-label="关闭升级面板">关闭</button></div>
      <p id="guest-desc">升级后可在其他设备同步以下数据；本机缓存偏好不会迁移。你随时可以暂不升级并继续使用游客模式。</p>
      <div class="p1-note"><strong>升级后保留</strong><ul style="margin:4px 0 8px;padding-left:20px"><li>购物车 3 件（同步到正式账号）</li><li>收藏 2 项（同步到正式账号）</li></ul><strong>不会迁移</strong><ul style="margin:4px 0 0;padding-left:20px"><li>本机缓存偏好：仅保留在这台设备，正式账号不会读取</li></ul></div>
      <div class="chip-row" role="group" aria-label="选择升级方式"><button type="button" class="chip" data-guest-method="phone" aria-pressed="true">手机号</button><button type="button" class="chip" data-guest-method="wechat" aria-pressed="false">微信授权（模拟）</button></div>
      <div id="guest-phone-fields" class="p1-stack"><div class="p1-field"><label for="guest-phone">手机号</label><input class="p1-input" id="guest-phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="11" placeholder="请输入 11 位手机号（演示）" aria-describedby="guest-phone-error"><p class="p1-error" id="guest-phone-error" role="alert" hidden>请输入 11 位手机号（演示）。</p></div><div class="p1-field"><label for="guest-code">验证码</label><input class="p1-input" id="guest-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="演示码 123456" aria-describedby="guest-code-error"><p class="p1-error" id="guest-code-error" role="alert" hidden>请输入 6 位验证码；演示码为 123456。</p></div></div>
      <div id="guest-wechat-note" class="p1-note" hidden>将调用通用第三方授权（auth-provider-list → auth-scope-consent）模拟微信授权；本演示不打开真实微信。点击下方按钮模拟授权成功。</div>
      <label class="p1-choice"><input type="checkbox" id="guest-existing"><span>模拟该联系方式已有账号（发出 upgrade-existing-account，由冲突决策接管，绝不自动合并）</span></label>
      <div class="p1-actions"><button type="button" class="btn btn-secondary" id="guest-later-btn">暂不升级</button><button type="button" class="btn btn-primary" id="guest-submit-btn">绑定并升级（演示）</button></div>
      <p class="caption">演示不发送真实短信，不访问真实第三方账号。账号合并、手机号绑定均需服务端完成验证与审计。</p>
    </div>
  </div>
</section>`
  const script = [
    '(function(){',
    '  var logEl=document.getElementById("guest-log"),statusEl=document.getElementById("guest-status"),backdrop=document.getElementById("guest-backdrop"),openBtn=document.getElementById("guest-open-btn"),sheet=document.getElementById("guest-sheet");var events=[];var method="phone";var busy=false;',
    '  function log(name,payload){events.unshift(name+" "+JSON.stringify(payload));if(events.length>7)events.pop();logEl.textContent="events\\n"+events.join("\\n");}',
    '  function setStatus(text,alert){statusEl.textContent=text;statusEl.setAttribute("role",alert?"alert":"status");}',
    '  function err(id,msg){var el=document.getElementById(id);if(msg){el.textContent=msg;el.hidden=false;}else{el.hidden=true;}}',
    '  function onKey(e){if(backdrop.hidden)return;if(e.key==="Escape"){e.preventDefault();closeSheet("escape");return;}if(e.key==="Tab"){var items=Array.prototype.slice.call(sheet.querySelectorAll("button:not([disabled]),input:not([disabled])")).filter(function(el){return el.offsetParent!==null;});if(items.length===0)return;var i=items.indexOf(document.activeElement);if(i<0)i=e.shiftKey?0:items.length-1;var next=e.shiftKey?(i-1+items.length)%items.length:(i+1)%items.length;e.preventDefault();items[next].focus();}}',
    '  function openSheet(){if(busy)return;method="phone";backdrop.hidden=false;document.getElementById("guest-phone").value="";document.getElementById("guest-code").value="";document.getElementById("guest-existing").checked=false;err("guest-phone-error",null);err("guest-code-error",null);renderMethod();log("upgrade-open",{});document.addEventListener("keydown",onKey);document.getElementById("guest-phone").focus();setStatus("升级面板已打开；可以随时选择暂不升级，不丢失游客数据。",false);}',
    '  function closeSheet(reason){backdrop.hidden=true;document.removeEventListener("keydown",onKey);log("upgrade-later",{reason:reason,keepGuestData:true});if(openBtn)openBtn.focus();setStatus("已关闭升级："+(reason==="escape"?"按 Esc 取消":"暂不升级")+"，游客数据完整保留，可继续使用。",false);}',
    '  function renderMethod(){Array.prototype.slice.call(sheet.querySelectorAll("[data-guest-method]")).forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-guest-method")===method?"true":"false");});document.getElementById("guest-phone-fields").hidden=method!=="phone";document.getElementById("guest-wechat-note").hidden=method!=="wechat";document.getElementById("guest-submit-btn").textContent=method==="phone"?"绑定并升级（演示）":"模拟微信授权并升级";}',
    '  openBtn.addEventListener("click",openSheet);document.getElementById("guest-close-btn").addEventListener("click",function(){closeSheet("close");});document.getElementById("guest-later-btn").addEventListener("click",function(){closeSheet("later");});backdrop.addEventListener("click",function(e){if(e.target===backdrop)closeSheet("backdrop");});',
    '  Array.prototype.slice.call(sheet.querySelectorAll("[data-guest-method]")).forEach(function(b){b.addEventListener("click",function(){method=b.getAttribute("data-guest-method");log("upgrade-method-select",{method:method});renderMethod();if(method==="wechat")document.getElementById("guest-submit-btn").focus();});});',
    '  document.getElementById("guest-submit-btn").addEventListener("click",function(){if(busy)return;var payload;if(method==="phone"){var phone=document.getElementById("guest-phone").value.trim(),code=document.getElementById("guest-code").value.trim();if(!/^1\\d{10}$/.test(phone)){err("guest-phone-error","请输入 11 位手机号（演示）。");document.getElementById("guest-phone").setAttribute("aria-invalid","true");document.getElementById("guest-phone").focus();return;}err("guest-phone-error",null);if(code!=="123456"){err("guest-code-error","请输入 6 位验证码；演示码为 123456。");document.getElementById("guest-code").setAttribute("aria-invalid","true");document.getElementById("guest-code").focus();return;}err("guest-code-error",null);payload={method:"phone",contactType:"phone",contactMasked:phone.slice(0,3)+"****"+phone.slice(-4),code:"<redacted>"};}else{payload={method:"wechat",contactType:"wechat",contactMasked:"demo_wx_8F2A"};}log("upgrade-contact-submit",payload);busy=true;document.getElementById("guest-submit-btn").disabled=true;if(document.getElementById("guest-existing").checked){log("upgrade-existing-account",{hint:"已有账号（脱敏演示）",requiresResolution:true});backdrop.hidden=true;document.removeEventListener("keydown",onKey);busy=false;document.getElementById("guest-submit-btn").disabled=false;setStatus("检测到该联系方式已有账号：已发出 upgrade-existing-account 事件，交给 account-conflict-resolver 让用户验证并明确选择；不会自动合并，游客数据保留。",false);if(openBtn)openBtn.focus();return;}window.setTimeout(function(){busy=false;document.getElementById("guest-submit-btn").disabled=false;backdrop.hidden=true;document.removeEventListener("keydown",onKey);log("upgrade-complete",{accountId:"demo-account-upgraded",preservedCount:2});setStatus("升级成功（演示）：购物车 3 件与收藏 2 项已随正式账号保留；本机缓存偏好未迁移。真实产品将写入绑定关系并签发正式账号会话。",false);if(openBtn)openBtn.focus();},600);});',
    '  renderMethod();',
    '})();',
  ].join('\n')
  return { markup: p1Shell(platformId, 'sessions', '游客升级为正式账号面板', '先说明保留/不迁移数据，再选择手机号或第三方授权；不强制、不合并。', markup), script }
}

function buildNoticePreferences(platformId) {
  const markup = `<section class="card" aria-labelledby="pref-card-title" data-auth-component="auth-notice-preferences">
  <div class="p1-between"><h2 id="pref-card-title" style="margin:0">登录安全通知偏好</h2><span class="auth-draft-badge">P1 · privacy</span></div>
  <p class="caption">选择接收安全通知的渠道与可选提醒。强制安全事件始终生效且不可关闭；演示不会发送真实消息。</p>
  <div class="p1-note">账号：林**（138****8000）· 当前生效版本 v3 · 保存变更需二次验证（演示以普通保存模拟）。</div>
  <fieldset style="border:0;padding:0;margin:0;min-width:0"><legend style="font-weight:700;margin-bottom:6px">通知渠道</legend><div class="p1-stack">
    <label class="p1-choice"><input type="checkbox" id="pref-inapp" checked disabled><span>应用内通知（强制）<small>账号安全事件始终可在应用内查看，不能关闭</small></span></label>
    <label class="p1-choice"><input type="checkbox" data-pref-channel="email" id="pref-email" checked><span>邮箱 <span class="p1-code">a***@example.test</span><small>用于接收新设备登录、凭据修改等安全通知</small></span></label>
    <label class="p1-choice"><input type="checkbox" data-pref-channel="sms" id="pref-sms"><span>短信 <span class="p1-code">138****8000</span><small>演示不发送真实短信；可能产生运营商费用说明由真实产品展示</small></span></label>
    <label class="p1-choice"><input type="checkbox" data-pref-channel="push" id="pref-push" checked><span>推送通知<small>可在系统设置中关闭；应用内强制安全通知仍保留</small></span></label>
    <label class="p1-choice"><input type="checkbox" id="pref-email-down"><span>模拟邮箱渠道暂时不可用<small>用于演示不可用原因展示；关闭后可重新选择</small></span></label>
  </div></fieldset>
  <fieldset style="border:0;padding:0;margin:0;min-width:0"><legend style="font-weight:700;margin-bottom:6px">安全事件</legend><div class="p1-stack">
    <label class="p1-choice"><input type="checkbox" checked disabled><span>新设备登录 / 密码或凭据修改 / 身份绑定或解绑（强制）<small>不可关闭；确保你能发现账号变更</small></span></label>
    <label class="p1-choice"><input type="checkbox" id="pref-newlogin"><span>新地点或新设备首次登录的额外提醒（可选）<small>仅作为补充信息，不替代强制安全事件</small></span></label>
    <label class="p1-choice"><input type="checkbox" id="pref-failed"><span>多次登录失败尝试提醒（可选）<small>默认关闭；开启后可能增加通知频率</small></span></label>
  </div></fieldset>
  <label class="p1-choice"><input type="checkbox" id="pref-fail"><span>模拟保存失败（演示错误状态与重试）<small>失败时不会宣称已生效，编辑值保留</small></span></label>
  <div class="p1-actions"><button type="button" class="btn btn-secondary" id="pref-reset">恢复默认</button><button type="button" class="btn btn-primary" id="pref-save">保存偏好</button></div>
  <p id="pref-status" class="auth-mini-note" role="status" aria-live="polite">修改后点击“保存偏好”才会生效；当前显示的是已保存设置（v3）。</p>
  <p id="pref-saved-summary" class="caption"></p>
  <pre class="auth-event-log" id="pref-log" aria-live="polite"><strong>events</strong>\n—</pre>
</section>`
  const script = [
    '(function(){',
    '  var logEl=document.getElementById("pref-log"),statusEl=document.getElementById("pref-status"),savedEl=document.getElementById("pref-saved-summary");var events=[];var saved={email:true,sms:false,push:true,newlogin:false,failed:false};var version=3;',
    '  function log(name,payload){events.unshift(name+" "+JSON.stringify(payload));if(events.length>7)events.pop();logEl.textContent="events\\n"+events.join("\\n");}',
    '  function setStatus(text,alert){statusEl.textContent=text;statusEl.setAttribute("role",alert?"alert":"status");}',
    '  function els(){return {email:document.getElementById("pref-email"),sms:document.getElementById("pref-sms"),push:document.getElementById("pref-push"),newlogin:document.getElementById("pref-newlogin"),failed:document.getElementById("pref-failed")};}',
    '  function current(){var e=els();return {email:e.email.checked,sms:e.sms.checked,push:e.push.checked,newlogin:e.newlogin.checked,failed:e.failed.checked};}',
    '  function apply(v){var e=els();e.email.checked=v.email;e.sms.checked=v.sms;e.push.checked=v.push;e.newlogin.checked=v.newlogin;e.failed.checked=v.failed;document.getElementById("pref-email-down").checked=false;e.email.disabled=false;renderChannels();}',
    '  function renderSummary(){var channels=["应用内（强制）"];if(saved.email)channels.push("邮箱");if(saved.sms)channels.push("短信");if(saved.push)channels.push("推送");savedEl.textContent="当前已保存（v"+version+"）："+"渠道："+channels.join(" / ")+" · 强制安全事件：新设备/凭据修改/身份变更 · 可选提醒："+(saved.newlogin?"新地点提醒 ":"")+(saved.failed?"多次失败提醒":"")+(saved.newlogin||saved.failed?"":"无")}',
    '  function renderChannels(){var down=document.getElementById("pref-email-down").checked;var email=document.getElementById("pref-email");if(down){email.checked=false;email.disabled=true;email.setAttribute("aria-describedby","pref-email-down");}else{email.disabled=false;email.removeAttribute("aria-describedby");}}',
    '  document.getElementById("pref-email-down").addEventListener("change",function(){renderChannels();var down=this.checked;log("preferences-change",{channels:current(),emailUnavailable:down});setStatus(down?"邮箱渠道已模拟不可用：已取消勾选并禁用，原因见选项说明；应用内强制安全通知不受影响。":"邮箱渠道已恢复可用，可重新选择；尚未保存。",false);});',
    '  Array.prototype.slice.call(document.querySelectorAll("input[type=checkbox]")).forEach(function(el){el.addEventListener("change",function(){if(el.id==="pref-email-down"||el.id==="pref-fail")return;log("preferences-change",{channels:current()});setStatus("偏好已修改但尚未保存；点击“保存偏好”后才会生效。",false);});});',
    '  document.getElementById("pref-reset").addEventListener("click",function(){apply({email:true,sms:false,push:true,newlogin:false,failed:false});document.getElementById("pref-fail").checked=false;log("preferences-reset",{});setStatus("已恢复默认编辑值（应用内强制、邮箱、推送；可选提醒关闭），仍需保存；当前生效设置未变。",false);});',
    '  document.getElementById("pref-save").addEventListener("click",function(){var p=current();var btn=document.getElementById("pref-save");if(document.getElementById("pref-fail").checked){btn.disabled=false;log("preferences-save-failed",{code:"AUTH_SESSION_ISSUE_FAILED",retryable:true});setStatus("保存失败：设置尚未生效，当前生效版本仍为 v3，你的编辑值已保留。可重试保存。",true);return;}btn.disabled=true;setStatus("正在保存（演示）…",false);window.setTimeout(function(){btn.disabled=false;version+=1;saved=p;renderSummary();log("preferences-save",{channels:{...p}});log("preferences-saved",{effectiveAt:"刚刚（演示）",version:version});setStatus("偏好已保存并生效（v"+version+" · 演示）。强制安全事件保持开启；真实产品保存敏感变更前应完成 reauth-dialog 二次验证。",false);},450);});',
    '  renderSummary();',
    '})();',
  ].join('\n')
  return { markup: p1Shell(platformId, 'privacy', '登录安全通知偏好', '强制安全通知与可选提醒分层，保存/失败/重置可追溯。', markup), script }
}

function buildThirdPartySdkNotice(platformId) {
  const entries = [
    { id: 'wx-login', name: '微信登录 SDK（示例）', operator: '深圳市腾讯计算机系统有限公司', role: '登录授权', data: '授权 code / openid（由服务端换取）；不向客户端返回 unionid 原始凭据', purpose: '用于微信授权登录与身份校验', required: true, path: '/legal/privacy#sdk-wechat-login', version: 'demo-1.0' },
    { id: 'push-sdk', name: '消息推送 SDK（示例）', operator: '示例消息服务有限公司', role: '推送通知', data: '设备推送令牌 / 系统版本 / 应用版本', purpose: '发送登录安全通知与用户选择的消息提醒', required: false, path: '/legal/privacy#sdk-push', version: 'demo-2.1' },
    { id: 'crash-sdk', name: '崩溃分析 SDK（示例）', operator: '示例诊断科技有限公司', role: '稳定性分析', data: '崩溃堆栈 / 脱敏设备型号 / 应用版本（不采集账号标识）', purpose: '定位崩溃与稳定性问题', required: false, path: '/legal/privacy#sdk-crash', version: 'demo-3.4' },
  ]
  const markup = `<section class="card" aria-labelledby="sdk-card-title" data-auth-component="third-party-sdk-notice">
  <div class="p1-between"><h2 id="sdk-card-title" style="margin:0">第三方 SDK 与数据共享清单</h2><span class="auth-draft-badge">P1 · privacy</span></div>
  <p class="caption">以下为<strong>演示示例数据</strong>，不是任何应用的真实合规清单。真实清单由配置驱动，只展示已登记 SDK；披露不等于授权同意。</p>
  <div class="p1-note">隐私政策版本：<span class="p1-code">demo-policy-2026-12</span> · 最近更新：<span class="p1-code">2026-12-16</span> · 已登记：${entries.length} 项（其中可选 ${entries.filter((e) => !e.required).length} 项、必需 ${entries.filter((e) => e.required).length} 项）</div>
  <ul class="p1-list" id="sdk-list" aria-label="第三方 SDK 清单"></ul>
  <div class="p1-actions"><button type="button" class="btn btn-secondary" id="sdk-policy-btn">查看完整隐私政策（演示占位）</button></div>
  <p id="sdk-status" class="auth-mini-note" role="status" aria-live="polite">展开任一 SDK 查看运营方、数据类别、处理目的与隐私政策入口；政策链接不会打开外部网页。</p>
  <pre class="auth-event-log" id="sdk-log" aria-live="polite"><strong>events</strong>\n—</pre>
</section>`
  const script = [
    '(function(){',
    '  var entries=' + JSON.stringify(entries) + ';',
    '  var logEl=document.getElementById("sdk-log"),statusEl=document.getElementById("sdk-status"),listEl=document.getElementById("sdk-list");var events=[];',
    '  function log(name,payload){events.unshift(name+" "+JSON.stringify(payload));if(events.length>7)events.pop();logEl.textContent="events\\n"+events.join("\\n");}',
    '  function setStatus(text,alert){statusEl.textContent=text;statusEl.setAttribute("role",alert?"alert":"status");}',
    '  entries.forEach(function(entry){var li=document.createElement("li");li.className="p1-item";li.style.display="block";li.style.padding="0";var details=document.createElement("details");details.className="p1-disclosure";details.style.border="0";details.dataset.sdk=entry.id;var summary=document.createElement("summary");var name=document.createElement("strong");name.textContent=entry.name;summary.appendChild(name);var req=document.createElement("span");req.className="p1-badge"+(entry.required?" is-on":"");req.textContent=entry.required?"必需":"可选";summary.appendChild(req);var role=document.createElement("span");role.className="p1-sub";role.textContent=entry.role;details.appendChild(summary);var body=document.createElement("div");body.className="p1-disclosure-body";body.id="sdk-body-"+entry.id;var dl=document.createElement("dl");dl.className="p1-kv";[["运营方",entry.operator],["处理的数据类别",entry.data],["处理目的",entry.purpose],["SDK 版本",entry.version],["隐私政策",entry.path]].forEach(function(pair){var dt=document.createElement("dt");dt.textContent=pair[0];var dd=document.createElement("dd");dd.textContent=pair[1];dl.appendChild(dt);dl.appendChild(dd);});body.appendChild(dl);var btn=document.createElement("button");btn.type="button";btn.className="btn btn-secondary btn-sm";btn.style.marginTop="8px";btn.textContent="打开隐私政策入口（演示）";btn.setAttribute("aria-label","查看 “"+entry.name+"” 的隐私政策入口");btn.addEventListener("click",function(){log("sdk-privacy-open",{entryId:entry.id,privacyPath:entry.path});setStatus("隐私政策入口："+entry.path+"（演示占位：真实产品通过受控白名单打开官方页面，本页不发起外部请求）。",false);});body.appendChild(btn);details.appendChild(body);details.addEventListener("toggle",function(){log("sdk-expand",{entryId:entry.id,expanded:details.open});if(details.open)setStatus("已展开 "+entry.name+"：运营方 "+entry.operator+"；处理目的："+entry.purpose,false);});li.appendChild(details);listEl.appendChild(li);});',
    '  document.getElementById("sdk-policy-btn").addEventListener("click",function(){log("sdk-privacy-open",{entryId:"policy",privacyPath:"/legal/privacy"});setStatus("完整隐私政策入口：/legal/privacy（演示占位，未打开外部页面）。",false);});',
    '})();',
  ].join('\n').replace(/</g, '\\u003c')
  return { markup: p1Shell(platformId, 'privacy', '第三方 SDK 与数据共享清单', '配置驱动的披露清单：运营方、数据、目的、必需/可选与隐私政策入口。', markup), script }
}

export const P1_COMPONENT_BUILDERS = {
  'account-recovery-panel': buildAccountRecovery,
  'reauth-dialog': buildReauthDialog,
  'risk-challenge-panel': buildRiskChallenge,
  'session-device-list': buildSessionDevices,
  'account-switcher': buildAccountSwitcher,
  'guest-upgrade-sheet': buildGuestUpgrade,
  'auth-notice-preferences': buildNoticePreferences,
  'third-party-sdk-notice': buildThirdPartySdkNotice,
}

/** Collect P1 demo source metadata for validation/tests. */
export function validateP1MobileAuthComponents() {
  const errors = []
  const ids = new Set()
  for (const item of P1_MOBILE_AUTH_COMPONENTS) {
    if (ids.has(item.id)) errors.push('P1 部件 id 重复：' + item.id); ids.add(item.id)
    if (item.phase !== 'P1') errors.push('P1 部件缺少 phase=P1：' + item.id)
    if (!P1_AUTH_COMPONENT_CATEGORIES.some((category) => category.id === item.category)) errors.push('P1 部件未知分类：' + item.id)
    if (typeof item.a11y !== 'undefined' && item.a11y.length < 3) errors.push('P1 部件无障碍规则不足：' + item.id)
    if (P1_COMPONENT_BUILDERS[item.id] === undefined) errors.push('P1 部件缺少演示生成器：' + item.id)
  }
  for (const id of ['account-recovery-panel', 'reauth-dialog', 'risk-challenge-panel', 'session-device-list', 'account-switcher', 'guest-upgrade-sheet', 'auth-notice-preferences', 'third-party-sdk-notice']) if (!ids.has(id)) errors.push('缺少 P1 部件：' + id)
  return { ok: errors.length === 0, errors, warnings: [], counts: { p1Components: P1_MOBILE_AUTH_COMPONENTS.length, p1Categories: P1_AUTH_COMPONENT_CATEGORIES.length, p1Demos: Object.keys(P1_COMPONENT_BUILDERS).length } }
}
