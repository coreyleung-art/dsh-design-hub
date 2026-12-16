/**
 * P0 auth standard components + AuthErrorTaxonomy + AuthProviderAdapter contract tests.
 */
import { __internals } from '../index.js'
import { buildMobileTokens, runMobile, MOBILE_ACTIONS, validateMobileCatalog } from '../lib/mobile.js'
import { listMobileAuthFlows } from '../lib/mobile-auth.js'
import {
  AUTH_CONTRACTS_VERSION, AUTH_ERROR_TAXONOMY, AUTH_ERROR_CATEGORY_LABELS, AUTH_PROVIDER_SIGNAL_MAP,
  AUTH_CONFORMANCE_CASES, AUTH_PROVIDER_ADAPTER_CONTRACT, AUTH_PROVIDER_CAPABILITIES,
  getAuthContracts, findAuthError, mapProviderSignal, validateAuthProviderAdapter, validateAuthContracts,
  listAuthErrorTaxonomy, renderMobileAuthContracts,
} from '../lib/mobile-auth-contracts.js'
import {
  AUTH_COMPONENT_CATEGORIES, MOBILE_AUTH_COMPONENTS, listMobileAuthComponents, getMobileAuthComponent,
  createMobileAuthComponentDemo, createMobileAuthKit, validateMobileAuthComponents,
  renderMobileAuthComponents, renderMobileAuthComponent, renderMobileAuthComponentDemo, renderMobileAuthKit,
} from '../lib/mobile-auth-components.js'

let checks = 0
function check(name, value) { checks += 1; if (!value) throw new Error('failed: ' + name) }
const PLATFORMS = ['ios', 'android', 'harmonyos']
const COMPONENT_IDS = ['auth-provider-list', 'auth-scope-consent', 'auth-transaction-status', 'qr-login-panel', 'auth-result-recovery', 'phone-bind-form', 'account-conflict-resolver', 'linked-identity-list']
const ERROR_CODES = new Set(AUTH_ERROR_TAXONOMY.map((item) => item.code))

// contracts / error taxonomy
const contractQuality = validateAuthContracts()
check('contracts validate', contractQuality.ok === true && contractQuality.errors.length === 0 && contractQuality.warnings.length === 0)
check('error taxonomy count/categories', AUTH_ERROR_TAXONOMY.length === 17 && Object.keys(AUTH_ERROR_CATEGORY_LABELS).length === 6 && Object.values(AUTH_ERROR_CATEGORY_LABELS).every((label) => label.length > 0))
check('error codes unique + standard names', new Set(AUTH_ERROR_TAXONOMY.map((item) => item.code)).size === 17 && AUTH_ERROR_TAXONOMY.every((item) => /^AUTH_[A-Z_]+$/.test(item.code)))
check('taxonomy required codes', ['AUTH_CANCELLED', 'AUTH_DENIED', 'AUTH_EXPIRED', 'AUTH_STATE_MISMATCH', 'AUTH_TRANSACTION_CONSUMED', 'AUTH_PROVIDER_UNAVAILABLE', 'AUTH_RATE_LIMITED', 'AUTH_NETWORK_RETRYABLE', 'AUTH_UPSTREAM_ERROR', 'AUTH_CODE_EXCHANGE_FAILED', 'AUTH_IDENTITY_INCOMPLETE', 'AUTH_CONFIG_INVALID', 'AUTH_BINDING_REQUIRED', 'AUTH_IDENTITY_CONFLICT', 'AUTH_ACCOUNT_DISABLED', 'AUTH_RISK_CHALLENGE_REQUIRED', 'AUTH_SESSION_ISSUE_FAILED'].every((code) => ERROR_CODES.has(code)))
check('taxonomy complete fields', AUTH_ERROR_TAXONOMY.every((item) => item.category && item.severity && item.flowState && item.presentation && item.messageKey && item.defaultMessage && Array.isArray(item.actions) && item.actions.length > 0 && item.retryPolicy && ['none', 'user_action', 'limited'].includes(item.retryPolicy.mode) && typeof item.retryPolicy.requiresNewTransaction === 'boolean' && typeof item.retryPolicy.requiresNewUserGesture === 'boolean' && item.announce && item.telemetryEvent))
check('user cancel/deny are info + no auto retry', ['AUTH_CANCELLED', 'AUTH_DENIED'].every((code) => { const e = findAuthError(code); return e.severity === 'info' && e.category === 'user' && e.retryPolicy.mode === 'user_action' && e.retryPolicy.maxAttempts === 0 && e.actions.some((a) => a.id === 'alternative_login') }))
check('security state mismatch is blocking + never', (() => { const e = findAuthError('AUTH_STATE_MISMATCH'); return e.severity === 'error' && e.category === 'security' && e.retryPolicy.mode === 'none' && e.retryPolicy.requiresNewTransaction === true && e.presentation === 'blocking' && e.securityEvent === true })())
check('limited retry bounded', ['AUTH_NETWORK_RETRYABLE', 'AUTH_RATE_LIMITED', 'AUTH_UPSTREAM_ERROR', 'AUTH_SESSION_ISSUE_FAILED'].every((code) => { const p = findAuthError(code).retryPolicy; return p.mode === 'limited' && p.maxAttempts > 0 && p.backoff === 'exponential' }))
check('no auto merge on identity conflict', (() => { const e = findAuthError('AUTH_IDENTITY_CONFLICT'); return e.actions.some((a) => a.id === 'verify_and_bind') && e.actions.some((a) => a.id === 'login_existing') && e.actions.some((a) => a.id === 'cancel') && !e.actions.some((a) => a.id === 'auto_merge') })())
check('findAuthError case-insensitive', findAuthError(' auth_cancelled ')?.code === 'AUTH_CANCELLED' && findAuthError('nope') === undefined)
check('provider signal map verified', AUTH_PROVIDER_SIGNAL_MAP.length === 4 && mapProviderSignal('wechat', 'sdk', '-2').code === 'AUTH_CANCELLED' && mapProviderSignal('wechat', 'sdk', '-4').code === 'AUTH_DENIED' && mapProviderSignal('wechat', 'oauth', '40029').code === 'AUTH_CODE_EXCHANGE_FAILED' && mapProviderSignal('wechat', 'oauth', '45011').code === 'AUTH_RATE_LIMITED')
check('provider signal unknown safe fallback', (() => { const r = mapProviderSignal('douyin', 'sdk', '999'); return r.ok === false && r.mapped === false && r.error === 'AUTH_UPSTREAM_ERROR' && r.note.includes('adapter.mapError') })())
check('signal map has official sources', AUTH_PROVIDER_SIGNAL_MAP.every((item) => item.evidence && /^https:\/\//.test(item.source) && ERROR_CODES.has(item.code)))
const errFilter = listAuthErrorTaxonomy({ category: 'security' }); const errQuery = listAuthErrorTaxonomy({ query: '重试' })
check('error taxonomy list/filter', errFilter.ok === true && errFilter.count === 3 && errFilter.categories.length === 6 && errQuery.ok === true && errQuery.count >= 1 && listAuthErrorTaxonomy({ category: 'nope' }).ok === false)

// adapter contract + capabilities
const adapterContract = getAuthContracts({})
check('getAuthContracts ok', adapterContract.ok === true && adapterContract.contractsVersion === AUTH_CONTRACTS_VERSION && adapterContract.errorTaxonomy.errors.length === 17 && adapterContract.providerAdapters.length === 4 && adapterContract.conformanceCases.length === 17)
check('provider adapter variants 10 vs logic total 11', adapterContract.providerVariantCount === 10 && adapterContract.providerAdapters.reduce((sum, provider) => sum + provider.variants.length, 0) === 10 && getAuthContracts({ providerId: 'wechat' }).providerVariantCount === 3 && listMobileAuthFlows({}).flows.reduce((sum, flow) => sum + flow.variantCount, 0) === 11 && listMobileAuthFlows({}).flows.find((flow) => flow.id === 'identity-chain').variantIds.join(',') === 'authorization-code')
check('adapter contract methods', ['buildAuthorizeRequest', 'exchangeCode', 'normalizeIdentity', 'mapError'].every((name) => AUTH_PROVIDER_ADAPTER_CONTRACT.methodContracts.some((method) => method.name === name && method.required === true)) && AUTH_PROVIDER_ADAPTER_CONTRACT.methodContracts.some((method) => method.name === 'refreshToken' && method.required === false))
check('adapter contract invariants 16', AUTH_PROVIDER_ADAPTER_CONTRACT.invariants.length === 16 && AUTH_PROVIDER_ADAPTER_CONTRACT.invariants.includes('auth.secret.server-only') && AUTH_PROVIDER_ADAPTER_CONTRACT.invariants.includes('auth.no-auto-merge') && AUTH_PROVIDER_ADAPTER_CONTRACT.invariants.includes('auth.session.own'))
check('adapter contract capability schema', AUTH_PROVIDER_ADAPTER_CONTRACT.capabilityFields.length === 9 && AUTH_PROVIDER_ADAPTER_CONTRACT.capabilityFields.every((field) => field.name && field.required !== undefined && field.note) && AUTH_PROVIDER_ADAPTER_CONTRACT.conformance.cases.length === 17 && AUTH_PROVIDER_ADAPTER_CONTRACT.conformance.requiredErrorCodes.length === 17)
check('provider capabilities counts variants', AUTH_PROVIDER_CAPABILITIES.map((p) => p.provider + ':' + p.variants.length).join(',') === 'wecom:2,wechat:3,douyin:2,alipay:3' && AUTH_PROVIDER_CAPABILITIES.every((p) => p.contractVersion === AUTH_CONTRACTS_VERSION && p.sharedUnknowns.length >= 2 && p.variants.every((v) => Array.isArray(v.unknowns) && v.unknowns.length > 0)))
check('provider capability unknowns explicit', AUTH_PROVIDER_CAPABILITIES.every((p) => p.variants.every((v) => v.codeTTL && v.supportsState && v.supportsRefresh && v.supportsRevoke && v.requiresInstalledApp && Array.isArray(v.subjectTypes) && v.subjectTypes.length > 0 && Array.isArray(v.scopes) && v.scopes.length > 0)))
check('wecom capabilities facts', (() => { const p = AUTH_PROVIDER_CAPABILITIES.find((x) => x.provider === 'wecom'); const v = p.variants.find((x) => x.id === 'in-app-oauth'); return v.scopes.includes('snsapi_base') && v.scopes.includes('snsapi_privateinfo') && v.codeTTL.includes('5 分钟') && v.subjectTypes.some((s) => s.includes('userid')) && v.subjectTypes.some((s) => s.includes('openid')) })())
check('wechat capabilities facts', (() => { const p = AUTH_PROVIDER_CAPABILITIES.find((x) => x.provider === 'wechat'); const app = p.variants.find((x) => x.id === 'native-app-sdk'); const web = p.variants.find((x) => x.id === 'web-qr-login'); return app.scopes.join(',') === 'snsapi_userinfo' && app.supportsRefresh.startsWith('true') && app.requiresInstalledApp.startsWith('true') && web.scopes.join(',') === 'snsapi_login' && web.codeTTL.includes('10 分钟') && p.variants.some((x) => x.id === 'app-scan-qr') })())
check('douyin capabilities facts', (() => { const p = AUTH_PROVIDER_CAPABILITIES.find((x) => x.provider === 'douyin'); return p.variants.every((v) => v.scopes.includes('user_info')) && p.variants.some((v) => v.id === 'web-scan-login' && v.notes.some((n) => n.includes('扫码登录'))) && p.sharedUnknowns.some((u) => u.includes('union_id')) })())
check('alipay capabilities facts', (() => { const p = AUTH_PROVIDER_CAPABILITIES.find((x) => x.provider === 'alipay'); return p.variants.find((v) => v.id === 'web-redirect').scopes.join(',') === 'auth_user,auth_base' && p.variants.every((v) => v.codeTTL.includes('3 分钟至 24 小时')) && p.sharedUnknowns.some((u) => u.includes('user_id')) })())
check('contracts filter', getAuthContracts({ providerId: 'wechat' }).providerAdapters.map((p) => p.provider).join(',') === 'wechat' && getAuthContracts({ providerId: 'nope' }).ok === false && getAuthContracts({ providerId: 'wecom' }).providerAdapters[0].variants[0].officialSources.length >= 1)
const fakeAdapter = { provider: 'wechat', variant: 'native-app-sdk', contractVersion: AUTH_CONTRACTS_VERSION, capabilities: { entryType: 'sdk', scopes: ['snsapi_userinfo'], codeTTL: '10 分钟', supportsState: 'optional', supportsRefresh: 'true', supportsRevoke: 'not_specified_in_cited_docs', subjectTypes: ['openid'], unknowns: [] }, evidence: [{ title: 'fixture', url: 'https://developers.weixin.qq.com/doc/oplatform/developers/dev/auth/app.html' }], buildAuthorizeRequest() {}, exchangeCode() {}, normalizeIdentity() {}, mapError(raw) { return { code: raw && raw.code === 40029 ? 'AUTH_CODE_EXCHANGE_FAILED' : 'AUTH_UPSTREAM_ERROR' } }, refreshToken() {} }
check('adapter validator pass', validateAuthProviderAdapter(fakeAdapter).ok === true)
check('adapter validator failures', validateAuthProviderAdapter({ provider: 'wechat', variant: 'native-app-sdk', contractVersion: AUTH_CONTRACTS_VERSION }).ok === false && validateAuthProviderAdapter({ ...fakeAdapter, variant: 'nope' }).ok === false && validateAuthProviderAdapter({ ...fakeAdapter, refreshToken: undefined }).ok === false && validateAuthProviderAdapter({ ...fakeAdapter, contractVersion: '0.0.1' }).ok === false && validateAuthProviderAdapter({ ...fakeAdapter, capabilities: { ...fakeAdapter.capabilities, entryType: undefined } }).ok === false)
check('conformance cases complete', AUTH_CONFORMANCE_CASES.length === 17 && new Set(AUTH_CONFORMANCE_CASES.map((c) => c.id)).size === 17 && AUTH_CONFORMANCE_CASES.every((c) => c.when && c.expect && (c.expect.error === null || ERROR_CODES.has(c.expect.error))) && AUTH_CONFORMANCE_CASES.filter((c) => c.expect.error !== null).every((c) => typeof c.expect.must !== 'undefined' || typeof c.expect.mustNot !== 'undefined'))
const contractsText = renderMobileAuthContracts(adapterContract)
check('contracts render', contractsText.startsWith('# 授权登录标准契约（1.0.0）') && contractsText.includes('Provider 实现变体：10（另有 identity-chain 的 authorization-code 编排变体 1 个，逻辑模板变体合计 11）') && contractsText.includes('## AuthErrorTaxonomy（17 个标准错误码）') && contractsText.includes('### 用户选择/取消（user，2）') && contractsText.indexOf('AUTH_CANCELLED') < contractsText.indexOf('AUTH_EXPIRED') && contractsText.indexOf('AUTH_EXPIRED') < contractsText.indexOf('### 安全校验（security，3）') && contractsText.includes('### 已核实的 Provider 信号映射') && contractsText.includes('## AuthProviderAdapter 契约（1.0.0）') && contractsText.includes('### `wechat` 微信授权登录') && contractsText.includes('## 一致性测试场景（17）') && contractsText.includes('validateAuthProviderAdapter'))
check('contracts render error', renderMobileAuthContracts({ ok: false, error: 'x' }).includes('x'))

// components metadata
const componentQuality = validateMobileAuthComponents()
check('components validate', componentQuality.ok === true && componentQuality.errors.length === 0 && componentQuality.counts.components === 8 && componentQuality.counts.categories === 4 && componentQuality.counts.demos === 8)
check('categories counts', AUTH_COMPONENT_CATEGORIES.map((c) => c.id + ':' + JSON.stringify(c)).length === 4 && listMobileAuthComponents({}).categories.map((c) => c.id + ':' + c.count).join(',') === 'entry:1,authorize:4,binding:2,account:1')
check('component ids exact', listMobileAuthComponents({}).count === 8 && listMobileAuthComponents({}).total === 8 && MOBILE_AUTH_COMPONENTS.map((item) => item.id).join(',') === COMPONENT_IDS.join(',') && MOBILE_AUTH_COMPONENTS.every((item, index) => item.contract.props.length > 0 && item.contract.events.length > 0 && item.contract.stateModel.length > 0 && item.a11y.length >= 3 && item.demo.features.length >= 3 && item.summary.length > 10))
check('components filter', listMobileAuthComponents({ category: 'authorize' }).count === 4 && listMobileAuthComponents({ category: 'binding' }).components.map((c) => c.id).join(',') === 'phone-bind-form,account-conflict-resolver' && listMobileAuthComponents({ category: 'account' }).count === 1 && listMobileAuthComponents({ query: 'qr' }).components.some((c) => c.id === 'qr-login-panel') && listMobileAuthComponents({ providerId: 'wechat' }).count === 8 && listMobileAuthComponents({ query: 'zzz-no-hit' }).count === 0 && listMobileAuthComponents({ category: 'nope' }).ok === false && listMobileAuthComponents({ providerId: 'nope' }).ok === false)
const recovery = getMobileAuthComponent('auth-result-recovery')
check('component detail', recovery.ok === true && recovery.id === 'auth-result-recovery' && recovery.category === 'authorize' && recovery.errorBindings.length === 17 && recovery.contract.props.some((p) => p.name === 'errorCode') && recovery.contract.events.some((e) => e.name === 'recovery-action') && recovery.contract.composition.some((line) => line.includes('AuthErrorTaxonomy')) && recovery.a11y.length >= 3 && recovery.securityNotes.includes('auth.fallback.always'))
check('component unknown', getMobileAuthComponent('nope').ok === false && getMobileAuthComponent('nope').available.join(',') === COMPONENT_IDS.join(',') && getMobileAuthComponent(null).ok === false)
check('component scope consent semantics', (() => { const c = getMobileAuthComponent('auth-scope-consent'); return c.contract.props.some((p) => p.name === 'scopes' && p.type === 'AuthScope[]') && c.contract.events.some((e) => e.name === 'consent-accepted' && e.payload.includes('policyVersion')) && c.securityNotes.includes('auth.scope.minimal') })())
check('component provider list states', (() => { const c = getMobileAuthComponent('auth-provider-list'); return c.contract.stateModel.includes('not-installed') && c.contract.stateModel.includes('disabled') && c.contract.events.some((e) => e.name === 'select') && c.mapsToTemplates.includes('auth-entry') })())
check('component transaction state', (() => { const c = getMobileAuthComponent('auth-transaction-status'); return c.errorBindings.includes('AUTH_STATE_MISMATCH') && c.contract.props.some((p) => p.name === 'retry') && c.contract.events.some((e) => e.name === 'limited-retry' && e.payload.includes('newTransactionRequired')) && c.contract.stateModel.includes('cancelled') })())
check('component QR model', (() => { const c = getMobileAuthComponent('qr-login-panel'); return c.contract.props.some((p) => p.name === 'generation') && c.contract.stateModel.includes('expired') && c.contract.stateModel.includes('cancelled') && c.a11y.some((line) => line.includes('可访问名称')) })())
check('component phone bind model', (() => { const c = getMobileAuthComponent('phone-bind-form'); return c.contract.props.some((p) => p.name === 'existingAccountPolicy') && c.contract.events.some((e) => e.name === 'bind-conflict') && c.a11y.some((line) => line.includes('inputmode=tel')) })())
check('component conflict model', (() => { const c = getMobileAuthComponent('account-conflict-resolver'); return c.contract.props.some((p) => p.name === 'maxVisibleCandidates') && c.contract.events.some((e) => e.name === 'decision' && e.payload.includes('switch_account')) && c.contract.events.some((e) => e.name === 'step-up-submit') && c.securityNotes.includes('auth.no-auto-merge') })())
check('component linked list model', (() => { const c = getMobileAuthComponent('linked-identity-list'); return c.contract.props.some((p) => p.name === 'minBound') && c.contract.events.some((e) => e.name === 'unbind-confirm') && c.contract.events.some((e) => e.name === 'guard-blocked') && c.a11y.some((line) => line.includes('role=dialog')) })())

// component demos × 3 platforms
const markers = {
  'auth-provider-list': ['data-auth-component="auth-provider-list"', 'pl-wechat-missing', 'pl-wecom-disabled', 'pl-fallback', 'pl-log', '未安装微信客户端'],
  'auth-scope-consent': ['data-auth-component="auth-scope-consent"', 'data-sc-provider="wechat"', 'sc-required', 'sc-optional', 'consent-accepted', '暂不授权', 'policyVersion'],
  'auth-transaction-status': ['data-auth-component="auth-transaction-status"', 'data-ts-phase="provider_launching"', 'data-ts-terminal="retryable"', 'state_mismatch', '最多 3 次', 'limited-retry'],
  'qr-login-panel': ['data-auth-component="qr-login-panel"', 'data-qrp-provider="wechat"', 'qrp-generation', 'qrp-scan', 'qrp-confirm', 'qrp-expire', 'qrp-refresh', 'qrp-cancel', '不可扫描'],
  'auth-result-recovery': ['data-auth-component="auth-result-recovery"', 'ar-code', 'AUTH_CANCELLED', 'AUTH_STATE_MISMATCH', 'AUTH_SESSION_ISSUE_FAILED', 'limited_retry', 'recovery-action', 'retryPolicy'],
  'phone-bind-form': ['data-auth-component="phone-bind-form"', 'data-pb-type="email"', 'pb-contact', 'pb-code', '123456', 'bind-conflict', 'pb-existing', 'otp-input'],
  'account-conflict-resolver': ['data-auth-component="account-conflict-resolver"', 'cr-candidates', 'cr-verify-start', 'cr-confirm', 'cr-login-existing', 'cr-switch', 'cr-cancel', '不可逆', '123456'],
  'linked-identity-list': ['data-auth-component="linked-identity-list"', 'data-il-identity="phone"', 'data-il-identity="wechat"', 'data-il-identity="alipay"', 'role="dialog"', 'aria-modal="true"', 'il-dialog-backdrop', '至少保留一种登录方式'],
}
const generated = {}
for (const componentId of COMPONENT_IDS) {
  for (const platformId of PLATFORMS) {
    const bundle = buildMobileTokens({ platformId })
    const demo = createMobileAuthComponentDemo(bundle, { componentId })
    generated[componentId + '/' + platformId] = demo
    check('demo ok ' + componentId + '/' + platformId, demo.ok === true && demo.kind === 'auth-component-demo' && demo.componentId === componentId && demo.platformId === platformId && demo.filename === MOBILE_AUTH_COMPONENTS.find((item) => item.id === componentId).demo.filenamePattern.replace('<platform>', platformId) && demo.bytes > 50000 && demo.features.length >= 3)
    check('demo self-contained ' + componentId + '/' + platformId, demo.html.startsWith('<!doctype html>') && demo.html.includes('data-platform="' + platformId + '"') && !/<script\b[^>]*\bsrc\s*=/.test(demo.html) && !/\bhttps?:\/\//i.test(demo.html) && !/@import\s|fetch\(|XMLHttpRequest|navigator\.sendBeacon/.test(demo.html))
    const scripts = Array.from(demo.html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map((m) => m[1])
    let scriptOk = scripts.length === 2
    for (const text of scripts) { try { new Function(text) } catch (error) { scriptOk = false } }
    check('demo script syntax ' + componentId + '/' + platformId, scriptOk)
    check('demo markers ' + componentId + '/' + platformId, markers[componentId].every((marker) => demo.html.includes(marker)))
    check('demo notice ' + componentId + '/' + platformId, demo.demoNotice.includes('不发起真实第三方授权') && demo.next.some((step) => step.tool === 'design_prototype') && demo.next.some((step) => step.tool === 'design_validate'))
  }
}
check('demo platform variants/brand', generated['auth-provider-list/ios'].html !== generated['auth-provider-list/android'].html && generated['auth-provider-list/android'].html !== generated['auth-provider-list/harmonyos'].html && createMobileAuthComponentDemo(buildMobileTokens({ platformId: 'ios', brand: '#123456' }), { componentId: 'auth-scope-consent' }).html.includes('#123456'))
check('demo invalid inputs', createMobileAuthComponentDemo(buildMobileTokens({ platformId: 'ios' }), { componentId: 'nope' }).ok === false && createMobileAuthComponentDemo({}, { componentId: 'auth-provider-list' }).ok === false && createMobileAuthComponentDemo(buildMobileTokens({ platformId: 'ios' }), { componentId: 'nope' }).available.join(',') === COMPONENT_IDS.join(','))
for (const platformId of PLATFORMS) {
  const kit = createMobileAuthKit(buildMobileTokens({ platformId }))
  check('kit ok ' + platformId, kit.ok === true && kit.kind === 'auth-kit' && kit.filename === 'auth-kit-' + platformId + '.html' && kit.componentCount === 8 && kit.categoryCount === 4 && kit.components.join(',') === COMPONENT_IDS.join(',') && kit.bytes > 400000 && kit.features.length >= 4 && kit.demoNotice.includes('srcdoc'))
  check('kit iframes ' + platformId, (kit.html.match(/<iframe/g) || []).length === 8 && kit.html.includes('sandbox="allow-scripts"') && kit.html.includes('data-auth-filter="authorize"') && kit.html.includes('data-auth-frame="auth-result-recovery"') && COMPONENT_IDS.every((id) => kit.html.includes('data-auth-frame="' + id + '"')))
  const scripts = Array.from(kit.html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map((m) => m[1])
  let scriptOk = scripts.length === 2
  for (const text of scripts) { try { new Function(text) } catch (error) { scriptOk = false } }
  check('kit script syntax ' + platformId, scriptOk)
  check('kit no raw closing script injection ' + platformId, scripts.length === 2 && (kit.html.match(/<\/script>/g) || []).length === 2 && kit.html.includes('\\u003c!doctype') === true && kit.html.includes('srcdoc ='))
}
check('kit invalid', createMobileAuthKit({}).ok === false && createMobileAuthKit(buildMobileTokens({ platformId: 'ios' })).html !== createMobileAuthKit(buildMobileTokens({ platformId: 'android' })).html)

// renderers
const compListText = renderMobileAuthComponents(listMobileAuthComponents({}))
const compDetailText = renderMobileAuthComponent(recovery)
const compDemoText = renderMobileAuthComponentDemo(generated['auth-provider-list/ios'])
const kitText = renderMobileAuthKit(createMobileAuthKit(buildMobileTokens({ platformId: 'ios' })))
check('component renderers', compListText.startsWith('# 授权登录标准部件（8 / 8）') && compListText.includes('| `auth-result-recovery` |') && compListText.includes('authorize') && compDetailText.startsWith('# 授权结果与错误恢复面板（`auth-result-recovery`）') && compDetailText.includes('## 契约 · props') && compDetailText.includes('## 契约 · events') && compDetailText.includes('## 状态模型') && compDetailText.includes('## 无障碍') && compDetailText.includes('## 安全规则绑定') && compDetailText.includes('auth-result-recovery-ios.html') && compDemoText.startsWith('# 第三方登录入口矩阵 · iOS') && compDemoText.includes('auth-provider-list-ios.html') && compDemoText.includes('design_prototype') && kitText.startsWith('# 授权登录标准部件库 · iOS') && kitText.includes('`auth-provider-list`') && kitText.includes('8 个标准部件 / 4 类'))
check('component demo render on detail result', renderMobileAuthComponent(runMobile({ action: 'auth-component', componentId: 'auth-result-recovery', platformId: 'ios' })).includes('## 已生成演示'))
check('renderers graceful', renderMobileAuthComponents({ ok: false, error: 'x' }).includes('x') && renderMobileAuthComponent({ ok: false, error: 'x' }).includes('x') && renderMobileAuthComponentDemo({ ok: false, error: 'x' }).includes('x') && renderMobileAuthKit({ ok: false, error: 'x' }).includes('x'))

// design_mobile wiring
check('mobile actions 20', MOBILE_ACTIONS.length === 20 && ['auth-components', 'auth-component', 'auth-kit', 'auth-contracts'].every((action) => MOBILE_ACTIONS.includes(action)))
const list = runMobile({})
check('list counts include auth standards', list.counts.templates === 8 && list.counts.kitModules === 25 && list.counts.authComponents === 8 && list.counts.authComponentCategories === 4 && list.counts.authErrorCodes === 17 && list.counts.authConformanceCases === 17 && list.authComponents.length === 8 && list.authContracts.version === '1.0.0')
const aComponents = runMobile({ action: 'auth-components', category: 'authorize' })
const aComponent = runMobile({ action: 'auth-component', componentId: 'linked-identity-list' })
const aDemo = runMobile({ action: 'auth-component', componentId: 'qr-login-panel', platformId: 'android' })
const aKit = runMobile({ action: 'auth-kit', platformId: 'harmonyos' })
const aContracts = runMobile({ action: 'auth-contracts' })
const aWecomContracts = runMobile({ action: 'auth-contracts', providerId: '企业微信' })
check('actions auth-components/component', aComponents.ok === true && aComponents.action === 'auth-components' && aComponents.count === 4 && aComponent.ok === true && aComponent.action === 'auth-component' && aComponent.id === 'linked-identity-list' && aComponent.demo === null && aComponent.demoSpec.filenamePattern === 'auth-linked-identity-list-<platform>.html')
check('actions demo/kit/contracts', aDemo.ok === true && aDemo.action === 'auth-component' && aDemo.demo.filename === 'auth-qr-login-panel-android.html' && aDemo.demo.bytes > 50000 && aKit.ok === true && aKit.action === 'auth-kit' && aKit.filename === 'auth-kit-harmonyos.html' && aKit.componentCount === 8 && aContracts.ok === true && aContracts.action === 'auth-contracts' && aContracts.providerAdapters.length === 4 && aContracts.errorTaxonomy.errors.length === 17 && aWecomContracts.providerAdapters.map((p) => p.provider).join(',') === 'wecom')
check('actions errors', runMobile({ action: 'auth-component', componentId: 'nope' }).ok === false && runMobile({ action: 'auth-component', componentId: 'auth-provider-list', platformId: 'nope' }).ok === false && runMobile({ action: 'auth-kit' }).ok === false && runMobile({ action: 'auth-components', category: 'nope' }).ok === false && runMobile({ action: 'auth-contracts', providerId: 'nope' }).ok === false && runMobile({ action: 'nope' }).available.includes('auth-components'))
check('catalog validator includes components/contracts', validateMobileCatalog().ok === true && validateMobileCatalog().authCounts.components === 8 && validateMobileCatalog().authCounts.categories === 4 && validateMobileCatalog().authCounts.contracts.errorCodes === 17 && validateMobileCatalog().authCounts.contracts.conformanceCases === 17)
check('renderMobileResult auth actions', __internals.renderMobileResult(aComponents).startsWith('# 授权登录标准部件（4 / 8）') && __internals.renderMobileResult(aComponent).startsWith('# 已绑定登录方式列表') && __internals.renderMobileResult(aDemo).startsWith('# 扫码登录面板') && __internals.renderMobileResult(aKit).startsWith('# 授权登录标准部件库 · HarmonyOS') && __internals.renderMobileResult(aContracts).startsWith('# 授权登录标准契约（1.0.0）'))

// schema / tool definition
const def = __internals.mobileDefinition()
check('mobile schema/description documents standards', def.parameters.properties.action.enum.includes('auth-components') && def.parameters.properties.action.enum.includes('auth-component') && def.parameters.properties.action.enum.includes('auth-kit') && def.parameters.properties.action.enum.includes('auth-contracts') && def.parameters.properties.componentId.description.includes('auth-provider-list') && def.parameters.properties.category.description.includes('entry / authorize / binding / account') && def.description.includes('8 个 P0 授权标准部件') && def.description.includes('17 个 AUTH_* 标准错误码') && def.description.includes('AuthProviderAdapter'))
const toolContracts = await def.execute({ action: 'auth-contracts' })
const toolContractsText = def.output.render({}, toolContracts)[0].text
check('mobile tool auth-contracts render', toolContracts.ok === true && toolContractsText.includes('# 授权登录标准契约（1.0.0）') && toolContractsText.includes('AUTH_IDENTITY_CONFLICT') && toolContractsText.includes('AuthProviderAdapter') && toolContractsText.includes('validateAuthProviderAdapter'))
const toolComp = await def.execute({ action: 'auth-component', componentId: 'auth-scope-consent', platformId: 'ios' })
const toolCompText = def.output.render({}, toolComp)[0].text
check('mobile tool auth-component render', toolComp.ok === true && toolCompText.includes('# 授权范围同意卡（`auth-scope-consent`）') && toolCompText.includes('auth-scope-consent-ios.html') && toolCompText.includes('## 已生成演示'))

console.log('design-hub mobile auth standard components: ' + String(checks) + ' checks passed')
