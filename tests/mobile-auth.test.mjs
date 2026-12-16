/**
 * Login interaction prototypes + cross-app authorization logic template tests.
 * Validates catalog data, provider factual guardrails, HTML prototypes and tool wiring.
 */
import { __internals } from '../index.js'
import { runMobile, MOBILE_ACTIONS, validateMobileCatalog } from '../lib/mobile.js'
import { buildMobileTokens } from '../lib/mobile.js'
import {
  MOBILE_AUTH_PACK_VERSION, MOBILE_AUTH_FLOWS, MOBILE_LOGIN_TEMPLATES, MOBILE_AUTH_SOURCES,
  AUTH_STATES, AUTH_SECURITY_RULES, validateMobileAuthCatalog, listMobileLoginTemplates,
  getMobileLoginTemplate, createMobileLoginPrototype, listMobileAuthFlows, getMobileAuthFlow,
  renderMobileLoginTemplates, renderMobileLoginTemplate, renderMobileLoginPrototype,
  renderMobileAuthFlows, renderMobileAuthFlow,
} from '../lib/mobile-auth.js'

let checks = 0
function check(name, value) { checks += 1; if (!value) throw new Error('failed: ' + name) }
const PLATFORMS = ['ios', 'android', 'harmonyos']
const LOGIN_IDS = ['auth-entry', 'auth-consent', 'qr-login', 'app-return-auth', 'phone-bind', 'account-link', 'identity-conflict']
const FLOW_IDS = ['identity-chain', 'wecom', 'wechat', 'douyin', 'alipay']
const sourceMap = new Map(MOBILE_AUTH_SOURCES.map((source) => [source.id, source]))

// catalog integrity
const quality = validateMobileAuthCatalog()
check('auth catalog valid', quality.ok === true && quality.errors.length === 0 && quality.warnings.length === 0)
check('auth counts 7/7/5/4/11/19/16/29', quality.counts.loginTemplates === 7 && quality.counts.loginPrototypes === 7 && quality.counts.authFlows === 5 && quality.counts.providers === 4 && quality.counts.variants === 11 && quality.counts.states === 19 && quality.counts.securityRules === 16 && quality.counts.officialSources === 29)
check('catalog validator includes auth', validateMobileCatalog().ok === true && validateMobileCatalog().authCounts.loginTemplates === 7 && validateMobileCatalog().authCounts.authFlows === 5)
check('new actions exposed', ['login-templates', 'login-template', 'login-scaffold', 'auth-flows', 'auth-flow', 'auth-components', 'auth-component', 'auth-kit', 'auth-contracts', 'auth-providers', 'auth-provider'].every((action) => MOBILE_ACTIONS.includes(action)) && MOBILE_ACTIONS.length === 22)
check('pack metadata', MOBILE_AUTH_PACK_VERSION === '2026.12.2' && AUTH_STATES.length === 19 && AUTH_SECURITY_RULES.length === 16 && MOBILE_AUTH_SOURCES.length === 29)
check('sources are official https and unique', new Set(MOBILE_AUTH_SOURCES.map((source) => source.id)).size === 29 && MOBILE_AUTH_SOURCES.every((source) => /^https:\/\//.test(source.url) && typeof source.title === 'string' && typeof source.usedFor === 'string'))
check('security rules core', ['auth.secret.server-only', 'auth.code.single-use', 'auth.state.bound', 'auth.redirect.exact', 'auth.identity.server-resolved', 'auth.scope-key', 'auth.no-auto-merge', 'auth.session.own', 'auth.scope.minimal', 'auth.fallback.always', 'auth.risk.controls', 'auth.logout.unbind'].every((id) => AUTH_SECURITY_RULES.some((rule) => rule.id === id && rule.severity === 'must' && rule.appliesTo.includes('all'))))

// login templates
check('login template ids', listMobileLoginTemplates({}).count === 7 && listMobileLoginTemplates({}).total === 7 && MOBILE_LOGIN_TEMPLATES.map((item) => item.id).join(',') === LOGIN_IDS.join(','))
check('login templates complete metadata', MOBILE_LOGIN_TEMPLATES.every((item) => item.platforms.join(',') === 'ios,android,harmonyos' && item.stages.length >= 3 && item.interactions.length >= 3 && item.states.length >= 2 && item.a11y.length >= 3 && item.securityNotes.length >= 2 && item.tokens.length >= 8 && item.prototype.features.length >= 3))
const filtered = listMobileLoginTemplates({ providerId: 'wechat' })
check('login template provider filter', filtered.count === 7 && listMobileLoginTemplates({ providerId: 'wecom' }).count === 7 && listMobileLoginTemplates({ query: '扫码' }).templates.some((item) => item.id === 'qr-login') && listMobileLoginTemplates({ query: 'zzzz-no-hit' }).count === 0)
const phoneTemplate = getMobileLoginTemplate('phone-bind')
check('login template detail', phoneTemplate.ok === true && phoneTemplate.id === 'phone-bind' && phoneTemplate.name.includes('手机号绑定') && phoneTemplate.states.includes('identity_conflict'))
check('login template unknown', getMobileLoginTemplate('nope').ok === false && getMobileLoginTemplate('nope').available.join(',') === LOGIN_IDS.join(',') && getMobileLoginTemplate(null).ok === false)

// prototypes for all 7 × 3 platforms
const markers = {
  'auth-entry': ['data-provider="wecom"', 'data-provider="wechat"', 'data-provider="douyin"', 'data-provider="alipay"', 'entry-terms', '使用手机号登录', '模拟用户取消授权', 'entry-status', 'entry-phone'],
  'auth-consent': ['data-consent-provider="wechat"', 'consent-profile-check', '同意并继续', '暂不授权', 'consent-provider-note', 'auth-draft-badge'],
  'qr-login': ['data-qr-provider="wechat"', 'qr-scan', 'qr-confirm', 'qr-expire', 'qr-refresh', 'qr-phone-panel', '不可扫描', 'qr-state-badge'],
  'app-return-auth': ['return-outcome', 'return-start', '中止并返回', '模拟第三方返回结果', 'retryable_error', 'state_mismatch', 'provider_unavailable'],
  'phone-bind': ['bind-phone', 'bind-code', 'bind-send', '123456', 'bind-conflict', 'bind-merge', 'bind-switch', '不会自动合并'],
  'account-link': ['data-identity="phone"', 'data-identity="wecom"', 'data-identity="wechat"', 'data-identity="douyin"', 'data-identity="alipay"', 'role="dialog"', 'aria-modal="true"', '至少保留一种登录方式', 'link-dialog-backdrop'],
  'identity-conflict': ['conflict-verify', 'conflict-confirm', 'conflict-back', 'conflict-login-existing', '不会自动合并', '不可逆', '123456'],
}
const generated = {}
for (const templateId of LOGIN_IDS) {
  for (const platformId of PLATFORMS) {
    const bundle = buildMobileTokens({ platformId })
    check('bundle ok ' + platformId, bundle.ok === true)
    const proto = createMobileLoginPrototype(bundle, { templateId })
    generated[templateId + '/' + platformId] = proto
    check('prototype ok ' + templateId + '/' + platformId, proto.ok === true && proto.kind === 'login-prototype' && proto.templateId === templateId && proto.platformId === platformId && proto.filename === 'login-' + templateId + '-' + platformId + '.html' && proto.bytes > 45000 && proto.html === generated[templateId + '/' + platformId].html)
    check('prototype self-contained ' + templateId + '/' + platformId, proto.html.startsWith('<!doctype html>') && proto.html.includes('data-platform="' + platformId + '"') && proto.html.includes('<title>') && !/<script\b[^>]*\bsrc\s*=/.test(proto.html) && !/<link\b[^>]*\bhref\s*=\s*["']https?:/i.test(proto.html) && !/@import\s|fetch\(|XMLHttpRequest|navigator\.sendBeacon/.test(proto.html) && !/\b(?:src|href)\s*=\s*["']https?:/i.test(proto.html))
    const scriptTexts = Array.from(proto.html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map((match) => match[1])
    let scriptOk = scriptTexts.length === 2
    for (const text of scriptTexts) { try { new Function(text) } catch (error) { scriptOk = false } }
    check('prototype scripts compile ' + templateId + '/' + platformId, scriptOk)
    check('prototype markers ' + templateId + '/' + platformId, markers[templateId].every((marker) => proto.html.includes(marker)))
    check('prototype demo notice ' + templateId + '/' + platformId, proto.demoNotice.includes('不使用真实 provider SDK') && proto.demoNotice.includes('不生成可扫描二维码') && proto.states.length >= 2 && proto.features.length >= 3)
  }
}
check('prototype platform tokens differ', generated['auth-entry/ios'].html !== generated['auth-entry/android'].html && generated['auth-entry/android'].html !== generated['auth-entry/harmonyos'].html && generated['auth-entry/ios'].html.includes('data-platform="ios"'))
check('prototype invalid inputs', createMobileLoginPrototype(buildMobileTokens({ platformId: 'ios' }), { templateId: 'nope' }).ok === false && createMobileLoginPrototype({}, { templateId: 'auth-entry' }).ok === false && createMobileLoginPrototype(buildMobileTokens({ platformId: 'ios' }), { templateId: 'auth-entry' }).available === undefined)
check('brand override reaches prototype', createMobileLoginPrototype(buildMobileTokens({ platformId: 'ios', brand: '#123456' }), { templateId: 'auth-entry' }).html.includes('#123456'))

// flows & aliases
const flowsList = listMobileAuthFlows({})
check('flows list', flowsList.ok === true && flowsList.count === 5 && flowsList.total === 5 && flowsList.providers.join(',') === 'wecom,wechat,douyin,alipay' && flowsList.templates.length === 7)
check('flow ids', MOBILE_AUTH_FLOWS.map((flow) => flow.id).join(',') === FLOW_IDS.join(',') && MOBILE_AUTH_FLOWS.filter((flow) => flow.kind === 'provider').length === 4 && MOBILE_AUTH_FLOWS.find((flow) => flow.id === 'identity-chain').kind === 'orchestration')
check('flow aliases', listMobileAuthFlows({ providerId: 'weixin' }).flows.map((flow) => flow.id).join(',') === 'wechat' && listMobileAuthFlows({ providerId: '企业微信' }).flows[0].id === 'wecom' && listMobileAuthFlows({ providerId: 'generic' }).flows[0].id === 'identity-chain' && getMobileAuthFlow('qywx').flow.id === 'wecom' && getMobileAuthFlow('zfb').flow.id === 'alipay')
check('flow filters', listMobileAuthFlows({ kind: 'provider' }).count === 4 && listMobileAuthFlows({ kind: 'orchestration' }).count === 1 && listMobileAuthFlows({ query: 'unionid' }).count >= 1 && listMobileAuthFlows({ providerId: 'nope' }).ok === false && listMobileAuthFlows({ kind: 'nope' }).ok === false && getMobileAuthFlow('nope').ok === false && getMobileAuthFlow('nope').available.join(',') === FLOW_IDS.join(','))

const flows = {}
for (const flowId of FLOW_IDS) flows[flowId] = getMobileAuthFlow(flowId)
check('flows resolve cleanly', FLOW_IDS.every((id) => flows[id].ok === true && flows[id].flow.id === id && flows[id].flow.sources.length >= 4 && flows[id].flow.states.length >= 12 && flows[id].flow.securityRules.length >= 15 && flows[id].flow.sources.every((source) => source.url.startsWith('https://'))) && flows['identity-chain'].flow.securityRules.length === 15 && ['wecom', 'wechat', 'douyin', 'alipay'].every((id) => flows[id].flow.securityRules.length === 16))
check('provider variants', flows.wecom.flow.variants.map((v) => v.id).join(',') === 'in-app-oauth,web-login' && flows.wechat.flow.variants.map((v) => v.id).join(',') === 'native-app-sdk,web-qr-login,app-scan-qr' && flows.douyin.flow.variants.map((v) => v.id).join(',') === 'native-app-sdk,web-scan-login' && flows.alipay.flow.variants.map((v) => v.id).join(',') === 'native-app-sdk,web-redirect,mini-program-authcode' && flows['identity-chain'].flow.variants.map((v) => v.id).join(',') === 'authorization-code')
check('variant selection', getMobileAuthFlow('wechat', { variantId: 'web-qr-login' }).flow.selectedVariantId === 'web-qr-login' && getMobileAuthFlow('wechat', { variantId: 'web-qr-login' }).flow.selectedVariant.id === 'web-qr-login' && getMobileAuthFlow('wechat', { variantId: 'nope' }).ok === false && getMobileAuthFlow('wechat', { variantId: 'nope' }).available.length === 3)

// WeCom official facts
const wecomText = JSON.stringify(flows.wecom.flow)
check('wecom urls/scopes', wecomText.includes('https://open.weixin.qq.com/connect/oauth2/authorize?appid=CORPID&redirect_uri=REDIRECT_URI&response_type=code&scope=SCOPE&state=STATE&agentid=AGENTID#wechat_redirect') && wecomText.includes('https://login.work.weixin.qq.com/wwlogin/sso/login?login_type=LOGIN_TYPE&appid=APPID&agentid=AGENTID&redirect_uri=REDIRECT_URI&state=STATE') && wecomText.includes('https://qyapi.weixin.qq.com/cgi-bin/auth/getuserinfo?access_token=ACCESS_TOKEN&code=CODE') && wecomText.includes('snsapi_base') && wecomText.includes('snsapi_privateinfo') && wecomText.includes('agentid'))
check('wecom facts', wecomText.includes('5 分钟') && wecomText.includes('ServiceApp') && wecomText.includes('CorpApp') && wecomText.includes('external_userid') && wecomText.includes('user_ticket') && wecomText.includes('CorpId/userid') && wecomText.includes('getuserdetail') && flows.wecom.flow.identity.crossApp.includes('企业租户') && flows.wecom.flow.identity.subjectTypes.some((s) => s.type === 'openid' && s.scope.includes('非企业成员')))

// WeChat official facts
const wechatText = JSON.stringify(flows.wechat.flow)
check('wechat urls/scopes', wechatText.includes('snsapi_userinfo') && wechatText.includes('snsapi_login') && wechatText.includes('https://open.weixin.qq.com/connect/qrconnect?appid=APPID&redirect_uri=REDIRECT_URI&response_type=code&scope=snsapi_login&state=STATE#wechat_redirect') && wechatText.includes('https://api.weixin.qq.com/sns/oauth2/access_token?appid=APPID&secret=SECRET&code=CODE&grant_type=authorization_code') && wechatText.includes('https://api.weixin.qq.com/sns/oauth2/refresh_token?appid=APPID&grant_type=refresh_token&refresh_token=REFRESH_TOKEN') && wechatText.includes('https://api.weixin.qq.com/cgi-bin/ticket/getticket?access_token=ACCESS_TOKEN&type=2'))
check('wechat facts', wechatText.includes('ERR_AUTH_DENIED') && wechatText.includes('ERR_USER_CANCEL') && wechatText.includes('10 分钟') && wechatText.includes('7200') && wechatText.includes('30 天') && wechatText.includes('isWXAppInstalled') && wechatText.includes('快登录') === false && wechatText.includes('快速登录') && wechatText.includes('sdk_ticket') && flows.wechat.flow.identity.crossApp.includes('同一微信开放平台账号') && flows.wechat.flow.identity.subjectTypes.some((s) => s.type === 'openid' && s.scope.includes('AppID')) && flows.wechat.flow.identity.subjectTypes.some((s) => s.type === 'unionid'))

// Douyin official facts
const douyinText = JSON.stringify(flows.douyin.flow)
check('douyin endpoints/scopes', douyinText.includes('https://open.douyin.com/oauth/access_token/') && douyinText.includes('https://open.douyin.com/oauth/userinfo/') && douyinText.includes('https://open.douyin.com/platform/oauth/connect/') && douyinText.includes('call-user-permission-page') && douyinText.includes('user_info') && douyinText.includes('client_key') && douyinText.includes('client_secret') && douyinText.includes('grant_type=authorization_code'))
check('douyin facts', douyinText.includes('open_id') && (douyinText.includes('union_id') || douyinText.includes('unionid')) && douyinText.includes('同主体') && douyinText.includes('目前提供扫码登录授权') && flows.douyin.flow.identity.subjectTypes.some((s) => s.type === 'open_id') && flows.douyin.flow.identity.crossApp.includes('不同开发者') && flows.douyin.flow.boundaries.some((line) => line.includes('union_id 与 unionid')))

// Alipay official facts
const alipayText = JSON.stringify(flows.alipay.flow)
check('alipay urls/scopes', alipayText.includes('https://openauth.alipay.com/oauth2/publicAppAuthorize.htm?app_id=APPID&scope=SCOPE&redirect_uri=ENCODED_URL&state=STATE') && alipayText.includes('alipay.system.oauth.token') && alipayText.includes('auth_user') && alipayText.includes('auth_base') && alipayText.includes('my.getAuthCode') && alipayText.includes('https://opendocs.alipay.com'))
check('alipay facts', alipayText.includes('3 分钟到 24 小时') && alipayText.includes('一次有效') && alipayText.includes('open_id') && alipayText.includes('user_id') && alipayText.includes('不再独立开放') && alipayText.includes('应用维度') && alipayText.includes('alipay.user.info.share') && flows.alipay.flow.identity.subjectTypes.some((s) => s.type === 'open_id' && s.scope.includes('应用维度')) && flows.alipay.flow.identity.crossApp.includes('不存在微信 unionid 式') && flows.alipay.flow.boundaries.some((line) => line.includes('user_id')))

// orchestration decision / security rules
const generic = flows['identity-chain'].flow
check('orchestration flow/decision', generic.flow.length === 10 && generic.decisionTable.length >= 9 && generic.flow.some((step) => step.action.includes('创建一次性 transaction')) && generic.flow.some((step) => step.action.includes('签发自有登录会话')) && generic.decisionTable.some((row) => row.action.includes('identity_conflict')) && generic.decisionTable.some((row) => row.case.includes('state 不匹配')))
check('orchestration identity rules', generic.identity.canonicalKey.includes('issuer') && generic.identity.crossApp.includes('本地账号') && generic.identity.subjectTypes.length >= 3 && generic.securityRules.some((rule) => rule.id === 'auth.no-auto-merge' && rule.rule.includes('禁止静默合并')) && generic.securityRules.some((rule) => rule.id === 'auth.session.own') && generic.securityRules.some((rule) => rule.id === 'auth.secret.server-only') && generic.pitfalls.length >= 5 && generic.boundaries.some((line) => line.includes('不是可直接上线的 SDK')))
check('provider interactions complete', ['wecom', 'wechat', 'douyin', 'alipay'].every((id) => flows[id].flow.interactionTemplateIds.length >= 6 && flows[id].interactionTemplates.every((template) => LOGIN_IDS.includes(template.id))))
check('provider boundaries documented', ['wecom', 'wechat', 'douyin', 'alipay'].every((id) => flows[id].boundary.includes('不是 SDK') && flows[id].flow.boundaries.length >= 2 && flows[id].flow.pitfalls.length >= 4))

// renderers
const ltList = renderMobileLoginTemplates(listMobileLoginTemplates({}))
const ltDetail = renderMobileLoginTemplate(phoneTemplate)
const protoText = renderMobileLoginPrototype(generated['auth-entry/ios'])
check('login renderers', ltList.includes('# 登录交互原型模板（7 / 7）') && ltList.includes('`phone-bind`') && ltList.includes('设计商店') === false && ltDetail.startsWith('# 首次授权后手机号绑定') && ltDetail.includes('## 交互') && ltDetail.includes('## 安全规则') === false && ltDetail.includes('## 关联安全规则') && ltDetail.includes('design_mobile({ action: "login-scaffold"') && protoText.startsWith('# 登录交互原型 · 登录方式矩阵') && protoText.includes('login-auth-entry-ios.html') && protoText.includes('## 已实现交互') && protoText.includes('design_prototype'))
const afList = renderMobileAuthFlows(listMobileAuthFlows({}))
const wfText = renderMobileAuthFlow(getMobileAuthFlow('wechat', { variantId: 'web-qr-login' }))
check('auth renderers', afList.startsWith('# 跨 App 授权登录逻辑模板（5 / 5）') && afList.includes('| `wechat` | provider |') && afList.includes('| `identity-chain` | orchestration |') && wfText.startsWith('# 微信授权登录（`wechat`）') && wfText.includes('## 身份链与作用域') && wfText.includes('### `web-qr-login`') && wfText.includes('native-app-sdk') === true && wfText.includes('## 状态机（18）') && wfText.includes('## 安全规则（16 条适用）') && wfText.includes('## 官方来源（6') && wfText.includes('[微信 · 网站应用授权登录](https://') && wfText.includes('不是 SDK'))
check('renderers graceful', renderMobileLoginTemplates({ ok: false, error: 'x' }).includes('x') && renderMobileLoginTemplate({ ok: false, error: 'x' }).includes('x') && renderMobileLoginPrototype({ ok: false, error: 'x' }).includes('x') && renderMobileAuthFlows({ ok: false, error: 'x' }).includes('x') && renderMobileAuthFlow({ ok: false, error: 'x' }).includes('x') && renderMobileAuthFlows({ ok: false, error: 'x' }) !== undefined)

// design_mobile action wiring
const list = runMobile({})
check('list counts include auth', list.counts.templates === 8 && list.counts.scaffolds === 8 && list.counts.kitModules === 25 && list.counts.kitCategories === 5 && list.counts.loginTemplates === 7 && list.counts.authFlows === 5 && list.counts.authProviders === 4 && list.counts.authVariants === 11 && list.loginTemplates.length === 7 && list.authFlows.length === 5)
const actionLoginList = runMobile({ action: 'login-templates', providerId: 'wechat' })
const actionLoginDetail = runMobile({ action: 'login-template', templateId: 'identity-conflict' })
const actionLoginScaffold = runMobile({ action: 'login-scaffold', templateId: 'app-return-auth', platformId: 'android' })
const actionFlows = runMobile({ action: 'auth-flows' })
const actionFlow = runMobile({ action: 'auth-flow', providerId: '支付宝', variantId: 'web-redirect' })
check('actions login', actionLoginList.ok === true && actionLoginList.action === 'login-templates' && actionLoginList.count === 7 && actionLoginDetail.ok === true && actionLoginDetail.action === 'login-template' && actionLoginDetail.id === 'identity-conflict' && actionLoginScaffold.ok === true && actionLoginScaffold.action === 'login-scaffold' && actionLoginScaffold.filename === 'login-app-return-auth-android.html' && actionLoginScaffold.tokens['color.bg'] !== undefined && actionLoginScaffold.dark !== undefined)
check('actions auth', actionFlows.ok === true && actionFlows.action === 'auth-flows' && actionFlows.count === 5 && actionFlow.ok === true && actionFlow.action === 'auth-flow' && actionFlow.flow.id === 'alipay' && actionFlow.flow.selectedVariant.id === 'web-redirect')
check('action errors', runMobile({ action: 'login-scaffold', templateId: 'auth-entry' }).ok === false && runMobile({ action: 'login-template', templateId: 'nope' }).ok === false && runMobile({ action: 'auth-flow', flowId: 'nope' }).ok === false && runMobile({ action: 'auth-flows', providerId: 'nope' }).ok === false && runMobile({ action: 'nope' }).available.includes('auth-flow'))

// tool schema + renderer wiring
const def = __internals.mobileDefinition()
check('mobile schema documents auth', def.parameters.properties.action.enum.includes('login-templates') && def.parameters.properties.action.enum.includes('auth-flow') && def.parameters.properties.flowId.description.includes('identity-chain') && def.parameters.properties.variantId.description.includes('web-qr-login') && def.description.includes('7 个登录交互原型模板') && def.description.includes('16 条安全规则') && def.description.includes('29 个官方来源'))
check('index render mobile auth actions', __internals.renderMobileResult(actionLoginList).startsWith('# 登录交互原型模板') && __internals.renderMobileResult(actionLoginDetail).startsWith('# 身份冲突') && __internals.renderMobileResult(actionLoginScaffold).startsWith('# 登录交互原型 · App 拉起授权与返回结果态') && __internals.renderMobileResult(actionFlows).startsWith('# 跨 App 授权登录逻辑模板') && __internals.renderMobileResult(actionFlow).startsWith('# 支付宝授权登录'))
const toolRes = await def.execute({ action: 'auth-flow', flowId: 'wecom', variantId: 'in-app-oauth' })
const toolText = def.output.render({}, toolRes)[0].text
check('mobile tool auth-flow render', toolRes.ok === true && toolText.startsWith('# 企业微信授权登录') && toolText.includes('`wecom`') && toolText.includes('### `in-app-oauth`') && toolText.includes('agentid') && toolText.includes('snsapi_privateinfo'))

console.log('design-hub mobile auth templates: ' + String(checks) + ' checks passed')
