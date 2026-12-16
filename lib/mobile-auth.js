/**
 * Login interaction prototypes + cross-app authorization logic templates.
 * Pure deterministic functions; no network, no real provider redirects,
 * no credential collection. Prototype QR/short-code steps are local demos.
 */
import {
  MOBILE_AUTH_PACK_VERSION, MOBILE_AUTH_CAPTURED_AT, MOBILE_AUTH_PLATFORMS,
  MOBILE_AUTH_SOURCES, MOBILE_LOGIN_TEMPLATES, MOBILE_AUTH_FLOWS, AUTH_STATES, AUTH_SECURITY_RULES,
} from './mobile-auth-data.js'
import { renderMobileShell, themeToggleMarkup } from './mobile-scaffolds.js'

export const MOBILE_AUTH_ACTIONS = ['login-templates', 'login-template', 'login-scaffold', 'auth-flows', 'auth-flow']
export { MOBILE_AUTH_PACK_VERSION, MOBILE_LOGIN_TEMPLATES, MOBILE_AUTH_FLOWS, MOBILE_AUTH_SOURCES, AUTH_STATES, AUTH_SECURITY_RULES }

function clone(value) { return JSON.parse(JSON.stringify(value)) }
function isObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value) }
function byteLength(text) { return new TextEncoder().encode(text).length }
function templateIdOf(value) { return typeof value === 'string' ? value.trim().toLowerCase() : '' }

const FLOW_BY_ID = new Map(MOBILE_AUTH_FLOWS.map((flow) => [flow.id, flow]))
const LOGIN_BY_ID = new Map(MOBILE_LOGIN_TEMPLATES.map((item) => [item.id, item]))
const STATE_BY_ID = new Map(AUTH_STATES.map((state) => [state.id, state]))
const SOURCE_BY_ID = new Map(MOBILE_AUTH_SOURCES.map((source) => [source.id, source]))

export function normalizeAuthFlowId(value) {
  const needle = templateIdOf(value)
  if (needle === '') return ''
  if (FLOW_BY_ID.has(needle)) return needle
  for (const flow of MOBILE_AUTH_FLOWS) if ((flow.aliases || []).some((alias) => alias.toLowerCase() === needle)) return flow.id
  return ''
}

export function findMobileLoginTemplate(id) {
  const key = templateIdOf(id)
  return LOGIN_BY_ID.get(key)
}

export function findMobileAuthFlow(id) {
  const normalized = normalizeAuthFlowId(id)
  return normalized === '' ? undefined : FLOW_BY_ID.get(normalized)
}

function compactLoginTemplate(item) {
  return {
    id: item.id, name: item.name, category: item.category, summary: item.summary, intent: item.intent,
    platforms: item.platforms.slice(), providerIds: item.providerIds.slice(), stageCount: item.stages.length,
    states: item.states.slice(), prototype: { filenamePattern: item.prototype.filenamePattern, featureCount: item.prototype.features.length },
  }
}

export function listMobileLoginTemplates(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  const provider = normalizeAuthFlowId(options.providerId)
  const items = MOBILE_LOGIN_TEMPLATES.filter((item) => {
    if (provider !== '' && !item.providerIds.includes(provider)) return false
    if (query === '') return true
    return [item.id, item.name, item.summary, item.intent, item.stages.join(' '), item.interactions.join(' '), item.providerIds.join(' ')].join(' ').toLowerCase().includes(query)
  })
  return {
    ok: true, packVersion: MOBILE_AUTH_PACK_VERSION, reviewedAt: MOBILE_AUTH_CAPTURED_AT,
    count: items.length, total: MOBILE_LOGIN_TEMPLATES.length,
    templates: items.map(compactLoginTemplate),
    next: [{ tool: 'design_mobile', args: { action: 'login-template', templateId: '<id>' } }, { tool: 'design_mobile', args: { action: 'login-scaffold', templateId: '<id>', platformId: 'ios' } }],
  }
}

export function getMobileLoginTemplate(id) {
  const item = findMobileLoginTemplate(id)
  if (item === undefined) return { ok: false, error: '未知登录交互模板：' + String(id ?? ''), available: MOBILE_LOGIN_TEMPLATES.map((entry) => entry.id) }
  return { ...clone(item), ok: true, packVersion: MOBILE_AUTH_PACK_VERSION, reviewedAt: MOBILE_AUTH_CAPTURED_AT }
}

function compactFlow(flow) {
  return {
    id: flow.id, aliases: (flow.aliases || []).slice(), kind: flow.kind, name: flow.name, shortName: flow.shortName, vendor: flow.vendor,
    summary: flow.summary, status: flow.status, variantIds: (flow.variants || []).map((variant) => variant.id), variantCount: (flow.variants || []).length,
    interactionTemplateIds: (flow.interactionTemplateIds || []).slice(), identityHint: flow.identity.canonicalKey,
  }
}

export function listMobileAuthFlows(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  let provider = ''
  if (typeof options.providerId === 'string' && options.providerId.trim() !== '') {
    provider = normalizeAuthFlowId(options.providerId)
    if (provider === '') return { ok: false, error: '未知授权登录模板：' + options.providerId, available: MOBILE_AUTH_FLOWS.map((flow) => flow.id) }
  }
  const kind = typeof options.kind === 'string' ? options.kind.trim().toLowerCase() : ''
  if (kind !== '' && kind !== 'provider' && kind !== 'orchestration') return { ok: false, error: 'kind 只能是 provider 或 orchestration', available: ['provider', 'orchestration'] }
  const flows = MOBILE_AUTH_FLOWS.filter((flow) => (provider === '' || flow.id === provider) && (kind === '' || flow.kind === kind) && (query === '' || [flow.id, flow.name, flow.summary, (flow.aliases || []).join(' '), (flow.variants || []).map((variant) => variant.name + ' ' + variant.client + ' ' + JSON.stringify(variant.entry || {})).join(' '), flow.identity.crossApp].join(' ').toLowerCase().includes(query)))
  return {
    ok: true, packVersion: MOBILE_AUTH_PACK_VERSION, reviewedAt: MOBILE_AUTH_CAPTURED_AT,
    count: flows.length, total: MOBILE_AUTH_FLOWS.length,
    providers: MOBILE_AUTH_FLOWS.filter((flow) => flow.kind === 'provider').map((flow) => flow.id),
    templates: MOBILE_LOGIN_TEMPLATES.map(compactLoginTemplate),
    flows: flows.map(compactFlow),
    securityRuleCount: AUTH_SECURITY_RULES.length, stateCount: AUTH_STATES.length,
    next: [{ tool: 'design_mobile', args: { action: 'auth-flow', flowId: 'identity-chain' } }, { tool: 'design_mobile', args: { action: 'auth-flow', providerId: 'wechat' } }, { tool: 'design_mobile', args: { action: 'login-scaffold', templateId: 'auth-entry', platformId: 'ios' } }],
  }
}

function resolveFlow(flow) {
  const result = clone(flow)
  result.states = flow.states.map((id) => ({ ...STATE_BY_ID.get(id) }))
  result.securityRules = AUTH_SECURITY_RULES.filter((rule) => rule.appliesTo.includes('all') || rule.appliesTo.includes(flow.id)).map((rule) => ({ ...rule }))
  result.sources = (flow.sources || []).map((id) => SOURCE_BY_ID.get(id)).filter((source) => source !== undefined).map((source) => ({ ...source }))
  result.sourceUrls = result.sources.map((source) => source.url)
  return result
}

export function getMobileAuthFlow(flowId, options = {}) {
  const flow = findMobileAuthFlow(flowId)
  if (flow === undefined) return { ok: false, error: '未知授权登录逻辑模板：' + String(flowId ?? ''), available: MOBILE_AUTH_FLOWS.map((entry) => entry.id), aliases: { weixin: 'wechat', wecom: 'wecom', 企业微信: 'wecom', 微信: 'wechat', 抖音: 'douyin', 支付宝: 'alipay', generic: 'identity-chain' } }
  const result = resolveFlow(flow)
  const variantId = typeof options.variantId === 'string' ? options.variantId.trim() : ''
  if (variantId !== '') {
    const selected = result.variants.find((variant) => variant.id === variantId)
    if (selected === undefined) return { ok: false, error: '未知授权实现变体：' + variantId, flowId: flow.id, available: result.variants.map((variant) => variant.id) }
    result.selectedVariantId = variantId
    result.selectedVariant = selected
  }
  return {
    ok: true, packVersion: MOBILE_AUTH_PACK_VERSION, reviewedAt: MOBILE_AUTH_CAPTURED_AT, flow: result,
    interactionTemplates: (flow.interactionTemplateIds || []).map((id) => compactLoginTemplate(LOGIN_BY_ID.get(id))).filter(Boolean),
    boundary: '这是设计/逻辑模板与官方事实摘录，不是 SDK 或可直接上线的后端实现；API 版本、参数、scope、返回字段与资格条件以所引官方页面及实际沙箱为准。',
  }
}

/** Data-quality checks used by tests and release verify. */
export function validateMobileAuthCatalog() {
  const errors = []
  const warnings = []
  const loginIds = new Set()
  const flowIds = new Set()
  const stateIds = new Set(AUTH_STATES.map((state) => state.id))
  const sourceIds = new Set(MOBILE_AUTH_SOURCES.map((source) => source.id))
  for (const state of AUTH_STATES) if (!state.id || !state.phase || !state.userFacing || !state.recovery) errors.push('AUTH_STATES 条目字段不完整：' + String(state.id))
  for (const rule of AUTH_SECURITY_RULES) {
    if (!rule.id || !rule.title || !rule.rule || rule.severity !== 'must') errors.push('AUTH_SECURITY_RULES 条目字段不完整：' + String(rule.id))
    for (const target of rule.appliesTo || []) if (target !== 'all' && !['identity-chain', 'wecom', 'wechat', 'douyin', 'alipay'].includes(target)) errors.push('安全规则 ' + rule.id + ' 引用未知 provider：' + target)
  }
  for (const template of MOBILE_LOGIN_TEMPLATES) {
    if (loginIds.has(template.id)) errors.push('登录模板 id 重复：' + template.id); loginIds.add(template.id)
    if (!/^[a-z0-9-]+$/.test(template.id)) errors.push('登录模板 id 非法：' + template.id)
    for (const field of ['name', 'summary', 'intent']) if (typeof template[field] !== 'string' || template[field].length < 4) errors.push('登录模板 ' + template.id + ' 缺少 ' + field)
    if (!Array.isArray(template.platforms) || template.platforms.length !== 3 || !MOBILE_AUTH_PLATFORMS.every((platform) => template.platforms.includes(platform))) errors.push('登录模板 ' + template.id + ' 平台不完整')
    if (!Array.isArray(template.providerIds) || template.providerIds.length === 0 || template.providerIds.some((id) => !['wecom', 'wechat', 'douyin', 'alipay'].includes(id))) errors.push('登录模板 ' + template.id + ' providerIds 非法')
    if (!Array.isArray(template.stages) || template.stages.length < 3 || !Array.isArray(template.interactions) || template.interactions.length < 3 || !Array.isArray(template.states) || template.states.length < 2 || !Array.isArray(template.a11y) || template.a11y.length < 2 || !Array.isArray(template.securityNotes) || template.securityNotes.length < 1) errors.push('登录模板 ' + template.id + ' 结构不完整')
    for (const state of template.states || []) if (!stateIds.has(state)) errors.push('登录模板 ' + template.id + ' 引用未知状态：' + state)
    for (const ruleId of template.securityNotes || []) if (!AUTH_SECURITY_RULES.some((rule) => rule.id === ruleId)) errors.push('登录模板 ' + template.id + ' 引用未知安全规则：' + ruleId)
    if (!template.prototype || !template.prototype.filenamePattern || !Array.isArray(template.prototype.features) || template.prototype.features.length < 3) errors.push('登录模板 ' + template.id + ' 缺少原型定义')
    if (PROTOTYPE_BUILDERS[template.id] === undefined) errors.push('登录模板 ' + template.id + ' 缺少 HTML 原型生成器')
  }
  for (const flow of MOBILE_AUTH_FLOWS) {
    if (flowIds.has(flow.id)) errors.push('授权逻辑模板 id 重复：' + flow.id); flowIds.add(flow.id)
    if (!['provider', 'orchestration'].includes(flow.kind)) errors.push('授权模板 kind 非法：' + flow.id)
    for (const field of ['name', 'shortName', 'vendor', 'summary', 'reviewedAt', 'status']) if (typeof flow[field] !== 'string' || flow[field].length < 2) errors.push('授权模板 ' + flow.id + ' 缺少 ' + field)
    if (!Array.isArray(flow.variants) || flow.variants.length === 0) errors.push('授权模板 ' + flow.id + ' 缺少变体')
    for (const variant of flow.variants || []) {
      if (!variant.id || !variant.name || !variant.client || !Array.isArray(variant.notes) || variant.notes.length === 0) errors.push('授权模板 ' + flow.id + ' 变体不完整：' + String(variant.id))
      if (!Array.isArray(variant.pitfalls) || variant.pitfalls.length === 0) errors.push('授权模板 ' + flow.id + ' 变体缺少 pitfalls：' + String(variant.id))
      for (const src of variant.sources || []) if (!sourceIds.has(src)) errors.push('授权模板 ' + flow.id + '/' + variant.id + ' 引用未知来源：' + src)
    }
    for (const state of flow.states || []) if (!stateIds.has(state)) errors.push('授权模板 ' + flow.id + ' 引用未知状态：' + state)
    for (const src of flow.sources || []) if (!sourceIds.has(src)) errors.push('授权模板 ' + flow.id + ' 引用未知来源：' + src)
    if (!flow.identity || !flow.identity.canonicalKey || !Array.isArray(flow.identity.subjectTypes) || flow.identity.subjectTypes.length === 0 || !flow.identity.crossApp) errors.push('授权模板 ' + flow.id + ' identity 不完整')
    if (!Array.isArray(flow.flow) || flow.flow.length < 5 || !Array.isArray(flow.identityChain) || flow.identityChain.length < 2) errors.push('授权模板 ' + flow.id + ' flow/identityChain 不完整')
    if (!Array.isArray(flow.pitfalls) || flow.pitfalls.length < 3 || !Array.isArray(flow.sources) || flow.sources.length < 1) errors.push('授权模板 ' + flow.id + ' pitfalls/sources 不完整')
    for (const templateId of flow.interactionTemplateIds || []) if (!loginIds.has(templateId)) errors.push('授权模板 ' + flow.id + ' 引用未知登录模板：' + templateId)
  }
  for (const required of ['identity-chain', 'wecom', 'wechat', 'douyin', 'alipay']) if (!flowIds.has(required)) errors.push('缺少授权逻辑模板：' + required)
  for (const required of ['auth-entry', 'auth-consent', 'qr-login', 'app-return-auth', 'phone-bind', 'account-link', 'identity-conflict']) if (!loginIds.has(required)) errors.push('缺少登录交互模板：' + required)
  if (MOBILE_AUTH_SOURCES.some((source) => !/^https:\/\//.test(source.url))) errors.push('来源 URL 必须为 HTTPS 官方页面')
  return { ok: errors.length === 0, errors, warnings, counts: { loginTemplates: MOBILE_LOGIN_TEMPLATES.length, loginPrototypes: Object.keys(PROTOTYPE_BUILDERS).length, authFlows: MOBILE_AUTH_FLOWS.length, providers: MOBILE_AUTH_FLOWS.filter((flow) => flow.kind === 'provider').length, variants: MOBILE_AUTH_FLOWS.reduce((sum, flow) => sum + flow.variants.length, 0), states: AUTH_STATES.length, securityRules: AUTH_SECURITY_RULES.length, officialSources: MOBILE_AUTH_SOURCES.length } }
}

export const PROVIDERS = {
  wecom: { name: '企业微信', mark: '企', action: '打开企业微信授权', desc: '企业成员身份或非成员 openid' },
  wechat: { name: '微信', mark: '微', action: '打开微信授权', desc: '应用级 openid；同开放平台可用 unionid' },
  douyin: { name: '抖音', mark: '抖', action: '打开抖音授权', desc: '应用级 open_id；同开发者/同主体条件下可用 union 标识' },
  alipay: { name: '支付宝', mark: '支', action: '打开支付宝授权', desc: '应用级 open_id（user_id 为退役中的兼容标识）' },
}
export const PROVIDER_IDS = ['wecom', 'wechat', 'douyin', 'alipay']

function providerButton(id, attrs = '') {
  const p = PROVIDERS[id]
  return `<button type="button" class="btn btn-secondary auth-provider" data-provider="${id}" ${attrs}><span class="auth-mark" aria-hidden="true">${p.mark}</span><span class="auth-copy"><strong>${p.name}登录</strong><span>${p.action} · ${p.desc}</span></span></button>`
}

function providerChips(attrName, current = 'wechat') {
  return `<div class="chip-row" role="group" aria-label="选择登录服务">${PROVIDER_IDS.map((id) => `<button type="button" class="chip" data-${attrName}="${id}" aria-pressed="${id === current ? 'true' : 'false'}">${PROVIDERS[id].name}</button>`).join('')}</div>`
}

function screenShell(platformId, eyebrow, title, body) {
  return `<div class="app" data-platform="${platformId}">
  <header class="topbar">
    <div class="brandmark"><span class="mark" aria-hidden="true">D</span><span>Design Hub · 登录交互原型</span></div>
    ${themeToggleMarkup()}
  </header>
  <main class="app-scroll">
    <div class="screen stack-lg">
      <div class="hero"><p class="eyebrow">${eyebrow}</p><h1 tabindex="-1" id="auth-title">${title}</h1><p class="lead">本地交互演示：不连接任何真实第三方服务，不生成真实二维码，不发送真实短信；所有平台/第三方名称仅用于说明流程。</p></div>
      ${body}
    </div>
  </main>
</div>`
}

export const AUTH_CSS = `
/* Login / authorization prototype additions (uses design_mobile platform tokens). */
.auth-provider { justify-content: flex-start; width: 100%; text-align: left; gap: var(--space-sm); padding: var(--space-sm) var(--space-md); min-height: calc(var(--touch-min) + 10px); }
.auth-mark { flex: 0 0 auto; width: 36px; height: 36px; border-radius: var(--radius-md); display: inline-flex; align-items: center; justify-content: center; background: var(--color-bg); border: 1px solid var(--color-border); color: var(--color-fg); font-size: 15px; font-weight: 750; }
.auth-copy { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.auth-copy strong { font-size: var(--text-body); line-height: 1.3; }
.auth-copy span { font-size: var(--text-caption); line-height: 1.4; color: var(--color-fg-muted); font-weight: 450; overflow-wrap: anywhere; }
.auth-list { display: flex; flex-direction: column; gap: var(--space-sm); }
.auth-steps { display: flex; flex-wrap: wrap; gap: 6px; padding: 0; margin: 0; list-style: none; counter-reset: authstep; }
.auth-steps li { counter-increment: authstep; display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border: 1px solid var(--color-border); border-radius: var(--radius-pill); font-size: var(--text-caption); color: var(--color-fg-muted); }
.auth-steps li::before { content: counter(authstep); display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; border-radius: 50%; background: var(--color-fg); color: var(--color-bg); font-size: 10px; font-weight: 700; }
.auth-provider[aria-pressed="true"], .auth-chip[aria-pressed="true"] { outline: 2px solid var(--color-focus); outline-offset: 1px; }
.auth-provider:disabled { opacity: .55; }
.auth-draft-badge { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--color-border); border-radius: var(--radius-pill); padding: 3px 8px; font-size: var(--text-caption); color: var(--color-fg-muted); }
.auth-qr-wrap { display: flex; flex-direction: column; align-items: center; gap: var(--space-sm); padding: var(--space-md); border: 1px dashed var(--color-border); border-radius: var(--card-radius); background: var(--color-bg); }
.auth-qr { width: 180px; height: 180px; max-width: 62vw; color: var(--color-fg); opacity: 1; transition: opacity var(--motion-fast) ease; }
.auth-qr.is-dim { opacity: .22; }
.auth-qr-state { text-align: center; font-size: var(--text-label); font-weight: 650; }
.auth-qr-sub { text-align: center; }
.auth-dialog-backdrop { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center; padding: var(--space-md); background: rgba(0,0,0,.48); }
.auth-dialog { width: 100%; max-width: 360px; background: var(--color-surface); color: var(--color-fg); border: 1px solid var(--color-border); border-radius: var(--card-radius); padding: var(--space-lg); box-shadow: var(--shadow-overlay); display: flex; flex-direction: column; gap: var(--space-md); }
.auth-dialog h2 { font-size: var(--text-title); line-height: 1.2; }
.auth-dialog .row { flex-wrap: wrap; }
.auth-dialog .btn { flex: 1 1 120px; }
.auth-identity-row { display: flex; align-items: center; gap: var(--space-sm); padding: var(--space-sm) 0; border-bottom: 1px solid var(--color-border); }
.auth-identity-row:last-child { border-bottom: 0; }
.auth-identity-copy { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.auth-identity-copy strong { font-size: var(--text-body); line-height: 1.3; }
.auth-state-badge { display: inline-flex; align-items: center; min-height: 22px; padding: 0 8px; border: 1px solid var(--color-border); border-radius: var(--radius-pill); font-size: var(--text-caption); color: var(--color-fg-muted); white-space: nowrap; }
.auth-state-badge.is-on { background: var(--color-fg); color: var(--color-bg); border-color: transparent; }
.auth-option-list { display: flex; flex-direction: column; gap: var(--space-sm); }
.auth-option { justify-content: flex-start; text-align: left; }
.auth-code-row { display: flex; align-items: stretch; gap: var(--space-sm); }
.auth-code-row .input-wrap { flex: 1 1 auto; min-width: 0; }
.auth-code-row .btn { flex: 0 0 auto; white-space: nowrap; }
.auth-kv { display: grid; grid-template-columns: minmax(88px, 32%) 1fr; gap: 8px 12px; margin: 0; }
.auth-kv dt { color: var(--color-fg-muted); font-size: var(--text-caption); }
.auth-kv dd { margin: 0; font-size: var(--text-caption); overflow-wrap: anywhere; }
.auth-success-panel h2:focus { outline: none; }
.auth-fine { font-size: var(--text-caption); line-height: 1.5; color: var(--color-fg-muted); overflow-wrap: anywhere; }
.auth-provider-list { display: grid; grid-template-columns: 1fr; gap: var(--space-sm); }
@media (min-width: 380px) { .auth-provider-list { grid-template-columns: 1fr; } }
`

const escapeHtml = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function prototypeAuthEntry(platformId) {
  const body = `<ol class="auth-steps" aria-label="登录步骤"><li>选登录方式</li><li>同意协议</li><li>打开第三方</li><li>返回并绑定</li></ol>
      <section class="card stack" aria-labelledby="entry-methods-title">
        <div class="row between"><h2 id="entry-methods-title">其他登录方式</h2><span class="caption">第三方授权 · 演示</span></div>
        <div class="auth-list" role="group" aria-label="第三方登录方式">
          ${PROVIDER_IDS.map((id) => providerButton(id)).join('\n          ')}
        </div>
        <div class="row between"><span class="caption">首次使用第三方登录后，可能需要绑定手机号。</span><button type="button" class="btn-link" id="entry-demo-toggle" aria-expanded="false" aria-controls="entry-demo-panel">演示控制</button></div>
        <div id="entry-demo-panel" class="stack" hidden>
          <label class="choice"><input type="checkbox" id="entry-unavailable"> <span>模拟“当前设备未安装/无法打开微信”</span></label>
          <div class="row" style="flex-wrap:wrap"><button type="button" class="btn btn-secondary btn-sm" id="entry-cancel">模拟用户取消授权</button><button type="button" class="btn btn-secondary btn-sm" id="entry-fail">模拟授权失败</button></div>
        </div>
      </section>
      <section class="card stack" aria-labelledby="entry-phone-title">
        <h2 id="entry-phone-title">使用手机号登录</h2>
        <p class="caption">不依赖第三方 App 的备用方式，始终保持可用。</p>
        <div class="field"><label for="entry-phone">手机号</label><div class="input-wrap"><input id="entry-phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="11" placeholder="请输入 11 位手机号" aria-describedby="entry-phone-error"></div><p id="entry-phone-error" class="field-error" role="alert" hidden>请输入 11 位手机号（演示无需真实号码）。</p></div>
        <div class="auth-code-row"><button type="button" class="btn btn-secondary" id="entry-send-code">获取验证码（演示）</button></div>
      </section>
      <div class="stack">
        <label class="choice" for="entry-terms"><input type="checkbox" id="entry-terms"> <span>我已阅读并同意<a href="#auth-title" class="btn-link">《用户协议》</a>与<a href="#auth-title" class="btn-link">《隐私政策》</a>（演示链接）</span></label>
        <p id="entry-term-error" class="field-error" role="alert" hidden>请先勾选同意用户协议与隐私政策，再继续登录。</p>
        <button type="button" class="btn btn-primary btn-block" id="entry-continue">选择上方任一方式继续</button>
        <p id="entry-status" class="notice" role="status" aria-live="polite">尚未选择登录方式。请主动选择第三方登录或使用手机号登录。</p>
      </div>`
  const script = [
    '(function(){',
    '  var statusEl = document.getElementById("entry-status");',
    '  var termError = document.getElementById("entry-term-error");',
    '  var terms = document.getElementById("entry-terms");',
    '  var buttons = Array.prototype.slice.call(document.querySelectorAll(".auth-provider"));',
    '  var phonErr = document.getElementById("entry-phone-error");',
    '  var phoneInput = document.getElementById("entry-phone");',
    '  var sendBtn = document.getElementById("entry-send-code");',
    '  var busy = false; var lastProvider = "";',
    '  function setStatus(text, alert){ statusEl.textContent = text; statusEl.setAttribute("role", alert ? "alert" : "status"); }',
    '  function clearErrors(){ termError.hidden = true; terms.removeAttribute("aria-invalid"); phonErr.hidden = true; phoneInput.removeAttribute("aria-invalid"); }',
    '  function setBusy(value){ busy = value; buttons.forEach(function(b){ b.disabled = value; b.setAttribute("aria-busy", value ? "true" : "false"); }); document.getElementById("entry-continue").disabled = value; }',
    '  document.getElementById("entry-demo-toggle").addEventListener("click", function(e){ var p = document.getElementById("entry-demo-panel"); var open = p.hidden; p.hidden = !open; e.currentTarget.setAttribute("aria-expanded", open ? "true" : "false"); });',
    '  terms.addEventListener("change", function(){ if (terms.checked) { termError.hidden = true; terms.removeAttribute("aria-invalid"); } });',
    '  buttons.forEach(function(btn){ btn.addEventListener("click", function(){',
    '    clearErrors(); var provider = btn.getAttribute("data-provider"); lastProvider = provider; var name = btn.querySelector("strong").textContent.replace("登录", "");',
    '    if (!terms.checked) { termError.hidden = false; terms.setAttribute("aria-invalid", "true"); terms.focus(); setStatus("尚未同意用户协议与隐私政策，未发起授权。", false); return; }',
    '    if (provider === "wechat" && document.getElementById("entry-unavailable").checked) { setStatus("未检测到可用的微信客户端，未发起授权。可安装微信后重试，或直接使用手机号登录。", true); return; }',
    '    setBusy(true); setStatus("正在打开" + name + "授权（演示）…", false);',
    '    window.setTimeout(function(){ setBusy(false); setStatus("已发起" + name + "授权（演示）。真实接入将在第三方返回后由服务端校验 state 与授权码。", false); }, 650);',
    '  }); });',
    '  document.getElementById("entry-cancel").addEventListener("click", function(){ clearErrors(); setStatus("用户已取消" + (PROVIDERS[lastProvider] || PROVIDERS.wechat).name + "授权（演示）。尚未登录，可主动重新选择登录方式。", false); });',
    '  document.getElementById("entry-fail").addEventListener("click", function(){ clearErrors(); setStatus("授权未能完成（演示）。请检查网络或稍后重试，也可以使用手机号登录。", true); });',
    '  document.getElementById("entry-continue").addEventListener("click", function(){ if (!terms.checked) { termError.hidden = false; terms.setAttribute("aria-invalid", "true"); terms.focus(); setStatus("请先同意协议，再选择登录方式。", false); return; } setStatus("请选择上方的第三方登录按钮，或填写手机号获取验证码。", false); });',
    '  sendBtn.addEventListener("click", function(){ var raw = phoneInput.value.replace(/\\s+/g, ""); if (!/^1\\d{10}$/.test(raw)) { phonErr.hidden = false; phoneInput.setAttribute("aria-invalid", "true"); phoneInput.focus(); setStatus("手机号格式不正确，未发送验证码。", true); return; } phonErr.hidden = true; phoneInput.removeAttribute("aria-invalid"); sendBtn.disabled = true; var left = 10; var original = "获取验证码（演示）"; sendBtn.textContent = left + "s 后重发"; setStatus("演示：验证码已发送至 " + raw.slice(0, 3) + "****" + raw.slice(-4) + "（此原型不发送真实短信，也无真实登录）。", false); var timer = window.setInterval(function(){ left -= 1; if (left <= 0) { window.clearInterval(timer); sendBtn.disabled = false; sendBtn.textContent = original; } else { sendBtn.textContent = left + "s 后重发"; } }, 1000); });',
    '})();',
  ].join('\n').replace('(PROVIDERS[lastProvider] || PROVIDERS.wechat).name', '{ wecom:"企业微信", wechat:"微信", douyin:"抖音", alipay:"支付宝" }[lastProvider] || "第三方"')
  return { markup: screenShell(platformId, '登录方式 · LOGIN ENTRY', '选择一个登录方式', body), script }
}

function prototypeAuthConsent(platformId) {
  const body = `<nav aria-label="当前服务"><div class="row"><button type="button" class="btn-link" id="consent-back">← 返回登录方式</button></div></nav>
      ${providerChips('consent-provider', 'wechat')}
      <section class="card stack" aria-labelledby="consent-title">
        <div class="row between"><h2 id="consent-title">授权确认</h2><span class="auth-draft-badge">第三方授权前</span></div>
        <p>你选择使用 <strong id="consent-provider-name">微信</strong> 登录 Design Hub 演示应用。点击继续后将打开对应服务的官方授权页面（真实接入时）。</p>
        <ul class="stack" aria-label="登录所需信息"><li><strong>登录所需：</strong><span id="consent-basic">基础应用身份标识（用于识别本次登录）</span></li><li><strong>可选资料：</strong><span id="consent-profile">头像与昵称（用于个人资料展示）</span></li></ul>
        <p class="auth-fine">不会在登录时默认获取手机号、通讯录、位置或好友列表。具体 scope 与返回字段以对应服务官方说明和你的应用权限为准；本页面仅演示授权交互。</p>
        <div class="notice" aria-live="polite" id="consent-provider-note">微信：原生 App 登录 scope 仅 snsapi_userinfo；网站扫码 scope 为 snsapi_login。</div>
      </section>
      <section class="card stack" aria-labelledby="consent-options-title">
        <h2 id="consent-options-title">可选项</h2>
        <label class="choice" for="consent-profile-check"><input type="checkbox" id="consent-profile-check"> <span>允许获取头像与昵称，用于完善个人资料（可选）</span></label>
        <p class="caption">不勾选也可继续登录。你可以之后在账号中心随时解绑或重新授权。</p>
        <div class="row" style="flex-wrap:wrap; gap: var(--space-sm)"><button type="button" class="btn btn-primary grow" id="consent-continue">同意并继续</button><button type="button" class="btn btn-secondary grow" id="consent-decline">暂不授权</button></div>
        <p id="consent-status" class="notice" role="status" aria-live="polite">请确认后选择“同意并继续”或“暂不授权”。</p>
      </section>
      <details class="card"><summary>查看第三方信息与隐私说明（演示）</summary><p class="auth-fine" style="margin-top: var(--space-sm)">真实产品请在此列明所接入服务的名称、运营主体、处理的数据类型、用途、保存期限与隐私政策链接。请不要在本页面伪造官方授权界面或默认勾选协议。</p></details>`
  const script = [
    '(function(){',
    '  var info = { wecom: ["企业微信", "企业成员身份 userid 或非成员 openid（由服务端换取）", "成员头像/昵称等资料（仅在 snsapi_privateinfo 手动授权并按需获取）", "企业微信：H5 网页授权 snsapi_base 静默基础 / snsapi_privateinfo 手动敏感信息且必须带 agentid；Web 登录组件按 CorpApp/ServiceApp 配置。"], wechat: ["微信", "应用级 openid（同一开放平台账号下可能返回 unionid）", "头像与昵称（snsapi_userinfo / 扫码登录授权）", "微信：原生 App scope 只能 snsapi_userinfo；网站应用扫码 scope 为 snsapi_login。"], douyin: ["抖音", "应用级 open_id（同开发者/同主体条件内可能有 union 标识）", "抖音公开资料（user_info：头像、昵称等）", "抖音：移动应用 OpenSDK scope user_info；网站应用当前支持扫码登录授权。"], alipay: ["支付宝", "应用级 open_id（user_id 为兼容旧标识）", "支付宝头像、昵称等资料（auth_user 时按需获取）", "支付宝：auth_base 为基础授权，auth_user 需用户主动同意；网页授权与 App/小程序按各自入口。"] };',
    '  var current = "wechat"; var statusEl = document.getElementById("consent-status"); var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-consent-provider]"));',
    '  function setStatus(text, alert){ statusEl.textContent = text; statusEl.setAttribute("role", alert ? "alert" : "status"); }',
    '  function render(){ var d = info[current]; document.getElementById("consent-provider-name").textContent = d[0]; document.getElementById("consent-basic").textContent = d[1]; document.getElementById("consent-profile").textContent = d[2]; document.getElementById("consent-provider-note").textContent = d[3]; buttons.forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-consent-provider") === current ? "true" : "false"); }); }',
    '  buttons.forEach(function(b){ b.addEventListener("click", function(){ current = b.getAttribute("data-consent-provider"); render(); setStatus("已切换为 " + info[current][0] + "，请重新确认资料范围。", false); }); });',
    '  document.getElementById("consent-back").addEventListener("click", function(){ setStatus("已返回登录方式（演示）；未授权任何资料。", false); document.getElementById("auth-title").focus(); });',
    '  document.getElementById("consent-continue").addEventListener("click", function(){ var optional = document.getElementById("consent-profile-check").checked; setStatus("正在打开" + info[current][0] + "官方授权页（演示）… 仅请求基础身份" + (optional ? " + 可选头像昵称" : "，未勾选可选资料") + "。真实授权范围以官方页面为准。", false); });',
    '  document.getElementById("consent-decline").addEventListener("click", function(){ setStatus("你已选择暂不授权，保持未登录，不会打开第三方页面。可返回选择其他登录方式或手机号登录。", false); });',
    '  render();',
    '})();',
  ].join('\n')
  return { markup: screenShell(platformId, '授权同意 · CONSENT', '确认授权范围', body), script }
}

function qrPatternSvg() {
  // Original decorative deterministic motif; NOT a scannable/valid QR code.
  const cells = []
  for (let row = 0; row < 15; row += 1) for (let col = 0; col < 15; col += 1) {
    const corner = (row < 4 && col < 4) || (row < 4 && col > 10) || (row > 10 && col < 4)
    const finderInner = corner && ((row === 1 || row === 2 || row === 12 || row === 13) && (col === 1 || col === 2 || col === 12 || col === 13))
    const finderRing = corner && !finderInner && !(row === 0 && col === 0) && !(row === 0 && col === 3) && !(row === 3 && col === 0) && !(row === 3 && col === 3) && !(row === 0 && col === 11) && !(row === 0 && col === 14) && !(row === 3 && col === 11) && !(row === 3 && col === 14) && !(row === 11 && col === 0) && !(row === 11 && col === 3) && !(row === 14 && col === 0) && !(row === 14 && col === 3)
    if (finderInner || finderRing) { cells.push(`<rect x="${col * 10 + 10}" y="${row * 10 + 10}" width="10" height="10"/>`); continue }
    if (row < 4 && col < 4 || row < 4 && col > 10 || row > 10 && col < 4) continue
    if ((row * 7 + col * 11 + row * col) % 5 < 2) cells.push(`<rect x="${col * 10 + 10}" y="${row * 10 + 10}" width="10" height="10"/>`)
  }
  return `<svg class="auth-qr" id="qr-code" viewBox="0 0 170 170" role="img" aria-label="演示二维码示意图，不可扫描"><rect width="170" height="170" fill="none" stroke="currentColor" stroke-width="1" rx="8"/>${cells.join('')}</svg>`
}

function prototypeQrLogin(platformId) {
  const body = `<ol class="auth-steps" aria-label="扫码登录状态"><li>等待扫码</li><li>手机确认</li><li>登录成功</li><li>过期刷新</li></ol>
      ${providerChips('qr-provider', 'wechat')}
      <section class="card stack" aria-labelledby="qr-title">
        <div class="row between"><h2 id="qr-title" tabindex="-1">扫码登录</h2><span class="auth-state-badge" id="qr-state-badge">等待扫码</span></div>
        <p class="caption">使用 <strong id="qr-provider-name">微信</strong> 客户端扫描二维码并确认登录（本地交互演示，不生成真实登录码）。</p>
        <div class="auth-qr-wrap"><div id="qr-visual" aria-hidden="true">${qrPatternSvg()}</div><p class="auth-qr-state" id="qr-state-title">等待扫码</p><p class="caption auth-qr-sub" id="qr-state-desc">请打开手机客户端扫描上方示意二维码。</p></div>
        <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="qr-scan">模拟已扫码</button><button type="button" class="btn btn-secondary grow" id="qr-confirm">模拟手机确认</button></div>
        <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-secondary grow" id="qr-expire">模拟二维码过期</button><button type="button" class="btn btn-secondary grow" id="qr-refresh">刷新示意二维码</button></div>
        <button type="button" class="btn btn-secondary btn-block" id="qr-cancel">取消扫码</button>
        <button type="button" class="btn-link" id="qr-phone-toggle" aria-expanded="false" aria-controls="qr-phone-panel">使用手机号登录（备用）</button>
        <div id="qr-phone-panel" class="stack" hidden><div class="field"><label for="qr-phone">手机号</label><div class="input-wrap"><input id="qr-phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="11" placeholder="输入 11 位手机号（演示）"></div></div><button type="button" class="btn btn-secondary" id="qr-phone-send">获取验证码（演示）</button><p id="qr-phone-msg" class="caption" role="status" aria-live="polite"></p></div>
        <p id="qr-status" class="notice" role="status" aria-live="polite">等待扫码。你可以模拟扫描、确认、过期或取消；所有操作仅在本页生效。</p>
      </section>`
  const script = [
    '(function(){',
    '  var state = "waiting"; var provider = "wechat"; var generation = 1;',
    '  var pnames = { wecom: "企业微信", wechat: "微信", douyin: "抖音", alipay: "支付宝" };',
    '  var titles = { waiting: "等待扫码", scanned: "已扫码，请在手机上确认", success: "登录成功（演示）", expired: "二维码已过期", cancelled: "已取消扫码" };',
    '  var descs = { waiting: "请打开手机客户端扫描上方示意二维码。", scanned: "已扫描成功；请在手机端确认授权，尚未登录。", success: "已确认授权（演示）。真实接入此时由服务端校验 state 并换取身份、签发本地会话。", expired: "二维码与本次 transaction 已失效，请点击“刷新示意二维码”重新生成。", cancelled: "你已取消本次扫码，尚未登录；可刷新重新开始或使用手机号登录。" };',
    '  var statusEl = document.getElementById("qr-status"); var badge = document.getElementById("qr-state-badge"); var titleEl = document.getElementById("qr-state-title"); var descEl = document.getElementById("qr-state-desc"); var visual = document.getElementById("qr-visual");',
    '  function render(){ badge.textContent = titles[state].replace("（演示）", ""); titleEl.textContent = titles[state]; descEl.textContent = descs[state]; statusEl.textContent = titles[state] + "。" + descs[state]; visual.querySelector(".auth-qr").classList.toggle("is-dim", state === "expired" || state === "cancelled" || state === "success"); badge.setAttribute("aria-live", "polite"); }',
    '  function setState(next){ state = next; render(); if (next === "success" || next === "expired" || next === "cancelled") { document.getElementById("qr-phone-toggle").focus(); } }',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-qr-provider]")).forEach(function(b){ b.addEventListener("click", function(){ provider = b.getAttribute("data-qr-provider"); document.getElementById("qr-provider-name").textContent = pnames[provider]; Array.prototype.slice.call(document.querySelectorAll("[data-qr-provider]")).forEach(function(x){ x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); generation += 1; setState("waiting"); statusEl.textContent = "已切换为" + pnames[provider] + "，旧的示意二维码与本次登录事务已复位。"; }); });',
    '  document.getElementById("qr-scan").addEventListener("click", function(){ if (state !== "waiting") { statusEl.textContent = state === "success" ? "已完成演示；刷新后可重新开始。" : "当前状态为“" + titles[state] + "”，请先刷新示意二维码重新开始。"; return; } setState("scanned"); });',
    '  document.getElementById("qr-confirm").addEventListener("click", function(){ if (state !== "scanned") { statusEl.textContent = "需要先模拟已扫码，等待手机确认时才能模拟确认。"; return; } setState("success"); });',
    '  document.getElementById("qr-expire").addEventListener("click", function(){ if (state === "success") { statusEl.textContent = "已登录的演示不会过期；请刷新重新开始。"; return; } if (state === "expired") { statusEl.textContent = "二维码已过期；请点击“刷新示意二维码”。"; return; } setState("expired"); });',
    '  document.getElementById("qr-refresh").addEventListener("click", function(){ generation += 1; setState("waiting"); statusEl.textContent = "已生成新的示意二维码（第 " + generation + " 次）；旧二维码与旧 transaction 作废，需要重新扫码。"; document.getElementById("qr-title").focus(); });',
    '  document.getElementById("qr-cancel").addEventListener("click", function(){ if (state === "success") { statusEl.textContent = "演示已成功，无需取消；刷新后可重新开始。"; return; } setState("cancelled"); });',
    '  var toggle = document.getElementById("qr-phone-toggle"); toggle.addEventListener("click", function(){ var panel = document.getElementById("qr-phone-panel"); var open = panel.hidden; panel.hidden = !open; toggle.setAttribute("aria-expanded", open ? "true" : "false"); if (open) document.getElementById("qr-phone").focus(); });',
    '  document.getElementById("qr-phone-send").addEventListener("click", function(){ var raw = document.getElementById("qr-phone").value.replace(/\\s+/g, ""); var msg = document.getElementById("qr-phone-msg"); if (!/^1\\d{10}$/.test(raw)) { msg.textContent = "请输入 11 位手机号（演示）。"; return; } msg.textContent = "已发送演示验证码至 " + raw.slice(0, 3) + "****" + raw.slice(-4) + "（不发送真实短信）。"; });',
    '  render();',
    '})();',
  ].join('\n')
  return { markup: screenShell(platformId, '扫码登录 · QR LOGIN', '用手机扫描并确认', body), script }
}

function prototypeAppReturn(platformId) {
  const body = `<section class="card stack" aria-labelledby="return-setup-title">
        <h2 id="return-setup-title">模拟跨 App 授权</h2>
        <p class="caption">选择登录服务与“第三方返回结果”，点击开始；演示“离开当前 App → 返回 → 校验 → 成功/恢复”的完整状态。</p>
        <div class="chip-row" role="group" aria-label="选择登录服务">${PROVIDER_IDS.map((id) => `<button type="button" class="chip" data-return-provider="${id}" aria-pressed="${id === 'wechat' ? 'true' : 'false'}">${PROVIDERS[id].name}</button>`).join('')}</div>
        <div class="field"><label for="return-outcome">模拟第三方返回结果</label><div class="input-wrap"><select id="return-outcome" style="width:100%;min-height:var(--touch-min);border:0;background:transparent;color:var(--color-fg);font:inherit"><option value="allow">用户允许授权</option><option value="cancel">用户取消</option><option value="deny">用户拒绝</option><option value="expired">授权码/交易过期</option><option value="unavailable">未安装或第三方不可用</option><option value="retryable">网络/服务暂时出错（可重试）</option><option value="mismatch">安全校验失败（state 不匹配）</option></select></div></div>
        <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="return-start">开始授权（演示）</button><button type="button" class="btn btn-secondary grow" id="return-abort" hidden>中止并返回</button></div>
      </section>
      <section class="card stack" id="return-result" aria-labelledby="return-result-title">
        <div class="row between"><h2 id="return-result-title" tabindex="-1">等待开始</h2><span class="auth-state-badge" id="return-state-badge">idle</span></div>
        <p id="return-desc" class="auth-fine">点击“开始授权”后，将在本地模拟进入第三方授权并返回结果；不会打开外部 App，也不发送任何真实请求。</p>
        <div id="return-actions" class="row" style="flex-wrap:wrap;gap:var(--space-sm)"></div>
        <p id="return-status" class="notice" role="status" aria-live="polite">尚未发起授权。</p>
        <div id="return-phone-fallback" class="notice" hidden>备用路径：使用手机号 + 验证码登录（真实产品应始终可见或一键可达）。</div>
      </section>`
  const script = [
    '(function(){',
    '  var provider = "wechat"; var outcome = "allow"; var busy = false; var timers = []; var attempt = 0;',
    '  var pnames = { wecom: "企业微信", wechat: "微信", douyin: "抖音", alipay: "支付宝" };',
    '  var badge = document.getElementById("return-state-badge"); var titleEl = document.getElementById("return-result-title"); var descEl = document.getElementById("return-desc"); var statusEl = document.getElementById("return-status"); var actions = document.getElementById("return-actions"); var startBtn = document.getElementById("return-start"); var abortBtn = document.getElementById("return-abort"); var fallback = document.getElementById("return-phone-fallback");',
    '  function clearTimers(){ timers.forEach(function(t){ window.clearTimeout(t); }); timers = []; }',
    '  function act(label, id, primary){ var b = document.createElement("button"); b.type = "button"; b.id = id; b.className = "btn " + (primary ? "btn-primary" : "btn-secondary"); b.textContent = label; actions.appendChild(b); return b; }',
    '  function clearActions(){ while (actions.firstChild) actions.removeChild(actions.firstChild); }',
    '  function setView(state, badgeText, title, desc, note, isAlert){ badge.textContent = badgeText; titleEl.textContent = title; descEl.textContent = desc; statusEl.textContent = note; statusEl.setAttribute("role", isAlert ? "alert" : "status"); }',
    '  function finish(){ busy = false; startBtn.disabled = false; startBtn.hidden = false; abortBtn.hidden = true; }',
    '  function applyOutcome(){',
    '    clearActions(); finish(); var p = pnames[provider]; var o = outcome;',
    '    if (o === "allow") { setView("success", "authenticated", "登录成功（演示）", "已收到 " + p + " 的授权回调并通过本地校验（演示）。真实接入：服务端校验 state → 换取身份/令牌 → 查询或绑定本地账号 → 签发自有会话。", "演示完成：授权成功，未访问真实第三方或本地登录服务。", false); act("重新演示", "return-again", false); fallback.hidden = true; titleEl.focus(); return; }',
    '    if (o === "cancel") { setView("cancelled", "cancelled", "已取消授权", "你已取消 " + p + " 授权，尚未登录。取消是正常选择，不是系统故障。", "已取消授权，尚未登录。可重新授权或使用手机号登录。", false); act("重新授权", "return-again", false); fallback.hidden = false; titleEl.focus(); return; }',
    '    if (o === "deny") { setView("denied", "denied", "未获得授权", "你已拒绝授权 " + p + " 提供登录所需的基础身份。我们不会获取资料或自动再次拉起。", "授权被拒绝，尚未登录。请使用其他登录方式，或主动点击重新授权。", false); act("重新授权", "return-again", false); fallback.hidden = false; titleEl.focus(); return; }',
    '    if (o === "expired") { setView("expired", "expired", "授权已过期", "本次授权码或登录交易已过期，旧交易已作废，需要重新发起授权。", "授权已过期，请重新授权；不要重复使用旧授权码。", true); act("重新授权", "return-again", true); fallback.hidden = false; titleEl.focus(); return; }',
    '    if (o === "unavailable") { setView("provider_unavailable", "provider_unavailable", "无法打开" + p + "或服务不可用", "可能未安装客户端、版本不支持或第三方服务暂时不可达。演示中不会循环重试。", "第三方不可用，尚未登录。可以安装/更新后重试，或使用手机号登录。", true); act("我已安装，重试", "return-again", false); fallback.hidden = false; titleEl.focus(); return; }',
    '    if (o === "retryable") { setView("retryable_error", "retryable_error", "登录暂时失败", "网络或服务暂时不稳定。仅在用户主动重试时重新发起新一轮授权并生成新 transaction。", "演示：可有限次数重试（当前第 " + attempt + " 次），不要重放旧授权码。", true); act("有限重试（" + attempt + "/3）", "return-retry", true); act("重新开始", "return-again", false); fallback.hidden = false; titleEl.focus(); return; }',
    '    setView("state_mismatch", "state_mismatch", "授权校验失败", "登录交易的 state 不匹配或已被使用。为保护账号，本次授权已终止；请重新发起。", "安全校验失败，尚未登录。未接受回调、未换取授权码。", true); act("重新授权", "return-again", true); fallback.hidden = false; titleEl.focus();',
    '  }',
    '  function run(){ if (busy) return; busy = true; attempt += 1; clearTimers(); clearActions(); fallback.hidden = true; startBtn.disabled = true; abortBtn.hidden = false; setView("provider_launching", "provider_launching", "正在打开" + pnames[provider] + "授权", "演示：正在模拟拉起第三方授权（不会离开本页）。", "正在拉起" + pnames[provider] + "授权（演示）…", false);',
    '    timers.push(window.setTimeout(function(){ if (!busy) return; setView("provider_authorizing", "provider_authorizing", "等待" + pnames[provider] + "确认", "真实接入时，用户此时正在第三方 App/页面中授权。你可以返回/取消，我们不会自动重复拉起。", "等待第三方确认（演示）…", false); timers.push(window.setTimeout(function(){ if (!busy) return; setView("callback_received", "callback_received", "已返回，正在校验授权结果", "已收到演示回调；正在校验 state、交易绑定与一次性使用状态。", "正在验证授权结果（演示）…", false); timers.push(window.setTimeout(function(){ if (!busy) return; applyOutcome(); }, 550)); }, 800)); }, 600)); }',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-return-provider]")).forEach(function(b){ b.addEventListener("click", function(){ if (busy) return; clearTimers(); provider = b.getAttribute("data-return-provider"); Array.prototype.slice.call(document.querySelectorAll("[data-return-provider]")).forEach(function(x){ x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); setView("idle", "idle", "准备使用" + pnames[provider] + "授权", "点击“开始授权（演示）”；不会打开外部 App 或发送真实请求。", "已选择" + pnames[provider] + "，尚未发起授权。", false); }); });',
    '  document.getElementById("return-outcome").addEventListener("change", function(e){ outcome = e.target.value; if (!busy) statusEl.textContent = "已选择模拟结果；点击“开始授权（演示）”。"; });',
    '  startBtn.addEventListener("click", run); abortBtn.addEventListener("click", function(){ clearTimers(); busy = false; startBtn.disabled = false; abortBtn.hidden = true; setView("cancelled", "cancelled", "已中止等待", "你已中止等待并返回本 App；旧 transaction 作废，尚未登录。", "已取消授权等待，尚未登录。可主动重新开始或使用手机号登录。", false); clearActions(); act("重新开始", "return-again", false); fallback.hidden = false; titleEl.focus(); });',
    '  actions.addEventListener("click", function(e){ var id = e.target && e.target.id; if (!id) return; if (id === "return-again") { run(); return; } if (id === "return-retry") { if (attempt >= 3) { statusEl.textContent = "演示已达到 3 次重试上限；请换一种登录方式或稍后再试。"; statusEl.setAttribute("role", "alert"); return; } run(); } });',
    '  setView("idle", "idle", "等待开始", "点击“开始授权”后，将在本地模拟进入第三方授权并返回结果；不会打开外部 App，也不发送任何真实请求。", "尚未发起授权。", false);',
    '})();',
  ].join('\n').replace('setView("success"', 'setView("success"')
  // remove helper-only argument mismatch: setView signature accepts 5 args; calls above pass state label as 2nd arg intentionally not used in message.
  return { markup: screenShell(platformId, '跨 APP 授权返回 · APP RETURN', '离开 App 后，如何回来', body), script }
}

function prototypePhoneBind(platformId) {
  const body = `<section class="card stack" aria-labelledby="bind-auth-title">
        <div class="row between"><h2 id="bind-auth-title">已通过第三方授权（演示）</h2><span class="auth-state-badge is-on">已验证</span></div>
        <p class="caption">已通过 <strong id="bind-provider-name">微信</strong> 完成授权（演示）。为完成首次登录并保护账号，请绑定手机号；第三方身份只作为登录方式之一，不会公开内部标识。</p>
        <div class="chip-row" role="group" aria-label="切换演示登录服务">${PROVIDER_IDS.map((id) => `<button type="button" class="chip" data-bind-provider="${id}" aria-pressed="${id === 'wechat' ? 'true' : 'false'}">${PROVIDERS[id].name}</button>`).join('')}</div>
      </section>
      <section class="card stack" aria-labelledby="bind-phone-title">
        <h2 id="bind-phone-title">绑定手机号</h2>
        <div class="field"><label for="bind-phone">手机号</label><div class="input-wrap"><input id="bind-phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="11" placeholder="请输入 11 位手机号（演示）" aria-describedby="bind-phone-error"></div><p id="bind-phone-error" class="field-error" role="alert" hidden>请输入 11 位手机号。</p></div>
        <div class="field"><label for="bind-code">短信验证码</label><div class="auth-code-row"><div class="input-wrap"><input id="bind-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 位演示码" aria-describedby="bind-code-error"></div><button type="button" class="btn btn-secondary" id="bind-send">获取验证码</button></div><p id="bind-code-error" class="field-error" role="alert" hidden>验证码应为 6 位数字；演示码为 123456。</p></div>
        <label class="choice" for="bind-existing"><input type="checkbox" id="bind-existing"> <span>模拟“该手机号已绑定其他账号”场景</span></label>
        <button type="button" class="btn btn-primary btn-block" id="bind-submit">绑定并登录（演示）</button>
        <button type="button" class="btn-link" id="bind-cancel">取消绑定，返回其他登录方式</button>
        <p id="bind-status" class="notice" role="status" aria-live="polite">请输入手机号并获取验证码。本原型不会发送真实短信。</p>
      </section>
      <section class="card stack" id="bind-conflict" hidden aria-labelledby="bind-conflict-title">
        <h2 id="bind-conflict-title" tabindex="-1">该手机号已有账号（演示）</h2>
        <p>检测到该手机号对应一个已有本地账号。请选择接下来的操作；<strong>不会自动合并账号或复制资料</strong>。</p>
        <dl class="auth-kv"><dt>已有账号</dt><dd>林** · 手机号 139****4821 · 已绑定微信（演示脱敏线索）</dd><dt>当前操作</dt><dd>把刚授权的第三方身份绑定并登录，或切换到已有账号</dd></dl>
        <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="bind-merge">绑定并登录已有账号（需再次验证）</button><button type="button" class="btn btn-secondary grow" id="bind-switch">登录已有账号</button></div>
        <button type="button" class="btn-link" id="bind-conflict-cancel">取消，账号保持不变</button>
        <p id="bind-conflict-status" class="notice" role="status" aria-live="polite">等待你选择；默认不会执行任何绑定或合并。</p>
      </section>`
  const script = [
    '(function(){',
    '  var provider = "wechat"; var names = { wecom: "企业微信", wechat: "微信", douyin: "抖音", alipay: "支付宝" }; var countdown = 0; var timer = null; var conflict = false;',
    '  var phone = document.getElementById("bind-phone"); var code = document.getElementById("bind-code"); var sendBtn = document.getElementById("bind-send"); var statusEl = document.getElementById("bind-status"); var conflictPanel = document.getElementById("bind-conflict");',
    '  function setStatus(el, text, alert){ el.textContent = text; el.setAttribute("role", alert ? "alert" : "status"); }',
    '  function setErr(id, show, msg){ var el = document.getElementById(id); el.hidden = !show; if (msg) el.textContent = msg; }',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-bind-provider]")).forEach(function(b){ b.addEventListener("click", function(){ provider = b.getAttribute("data-bind-provider"); document.getElementById("bind-provider-name").textContent = names[provider]; Array.prototype.slice.call(document.querySelectorAll("[data-bind-provider]")).forEach(function(x){ x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); setStatus(statusEl, "已切换演示登录服务为" + names[provider] + "；仍需绑定手机号才能完成首次登录。", false); }); });',
    '  function validPhone(){ var raw = phone.value.replace(/\\s+/g, ""); if (!/^1\\d{10}$/.test(raw)) { setErr("bind-phone-error", true); phone.setAttribute("aria-invalid", "true"); phone.focus(); return ""; } setErr("bind-phone-error", false); phone.removeAttribute("aria-invalid"); return raw; }',
    '  sendBtn.addEventListener("click", function(){ if (countdown > 0) return; var raw = validPhone(); if (raw === "") return; code.focus(); setStatus(statusEl, "演示验证码 123456 已“发送”至 " + raw.slice(0, 3) + "****" + raw.slice(-4) + "（不会发送真实短信）。", false); countdown = 10; sendBtn.disabled = true; sendBtn.textContent = countdown + "s 后重发"; timer = window.setInterval(function(){ countdown -= 1; if (countdown <= 0) { window.clearInterval(timer); sendBtn.disabled = false; sendBtn.textContent = "重新获取"; } else { sendBtn.textContent = countdown + "s 后重发"; } }, 1000); });',
    '  function showConflict(){ conflict = true; conflictPanel.hidden = false; setStatus(statusEl, "该手机号已有账号；未自动绑定或合并。请在下方明确选择。", false); document.getElementById("bind-conflict-title").focus(); }',
    '  document.getElementById("bind-submit").addEventListener("click", function(){ var raw = validPhone(); if (raw === "") return; if (!/^\\d{6}$/.test(code.value.trim())) { setErr("bind-code-error", true); code.setAttribute("aria-invalid", "true"); code.focus(); setStatus(statusEl, "验证码需为 6 位数字（演示码 123456）。", true); return; } if (code.value.trim() !== "123456") { setErr("bind-code-error", true, "验证码不正确（演示码为 123456）。"); code.setAttribute("aria-invalid", "true"); code.focus(); setStatus(statusEl, "验证码不正确，请检查后重试。", true); return; } setErr("bind-code-error", false); code.removeAttribute("aria-invalid"); if (document.getElementById("bind-existing").checked) { showConflict(); return; } setStatus(statusEl, "手机号已绑定并登录成功（演示）。真实接入：验证手机号所有权 → 写入 auth_identity/绑定关系 → 签发本地会话。", false); });',
    '  document.getElementById("bind-merge").addEventListener("click", function(){ setStatus(document.getElementById("bind-conflict-status"), "已再次验证并将第三方身份绑定到已有账号（演示）；操作已记录审计。真实产品应要求二次强验证并展示合并范围。", false); });',
    '  document.getElementById("bind-switch").addEventListener("click", function(){ conflictPanel.hidden = true; setStatus(statusEl, "将登录已有账号（演示）；未合并两个账号的数据，当前页面不签发真实会话。", false); });',
    '  document.getElementById("bind-conflict-cancel").addEventListener("click", function(){ conflictPanel.hidden = true; setStatus(statusEl, "已取消，本地账号与绑定关系均未改变。可换其他登录方式。", false); document.getElementById("bind-phone-title").focus(); });',
    '  document.getElementById("bind-cancel").addEventListener("click", function(){ conflictPanel.hidden = true; setStatus(statusEl, "已取消绑定，保持未登录。可返回登录方式或选择手机号登录。", false); });',
    '})();',
  ].join('\n')
  return { markup: screenShell(platformId, '首次授权后绑定 · PHONE BIND', '还差一步：绑定手机号', body), script }
}

function prototypeAccountLink(platformId) {
  const rows = [{ id: 'phone', name: '手机号', detail: '138****8000', mark: '手', initial: true }, ...PROVIDER_IDS.map((id) => ({ id, name: PROVIDERS[id].name + '授权登录', detail: PROVIDERS[id].desc, mark: PROVIDERS[id].mark, initial: id === 'wechat' || id === 'alipay' }))]
  const body = `<section class="card stack" aria-labelledby="link-summary-title">
        <div class="row between"><h2 id="link-summary-title">已绑定登录方式</h2><span class="auth-state-badge is-on" id="link-count">已绑定 3 / 5</span></div>
        <p class="caption">这些方式都指向同一个本地账号。身份链只用于本账号登录，不代表第三方账号之间互相公开资料；绑定/解绑需要明确确认。</p>
      </section>
      <section class="card" aria-label="登录方式列表"><ul class="auth-list" id="link-list" style="list-style:none;padding:0;margin:0">${rows.map((row) => `<li class="auth-identity-row" data-identity="${row.id}"><span class="auth-mark" aria-hidden="true">${row.mark}</span><span class="auth-identity-copy"><strong>${row.name}</strong><span class="caption" data-link-detail>${row.detail}</span></span><span class="auth-state-badge" data-link-badge></span><button type="button" class="btn btn-secondary btn-sm" data-link-action>绑定</button></li>`).join('')}</ul></section>
      <div class="notice stack"><strong>至少保留一种登录方式</strong><span class="caption">尝试移除最后一种登录方式时会被阻止，避免账号失去登录入口。解绑后该方式无法再用于此账号登录，需要时可重新验证绑定。</span></div>
      <p id="link-status" class="notice" role="status" aria-live="polite">你可以绑定或解绑登录方式；解绑会先弹出确认说明。</p>
      <div id="link-dialog-backdrop" class="auth-dialog-backdrop" hidden><div class="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="link-dialog-title" aria-describedby="link-dialog-desc"><h2 id="link-dialog-title">解绑登录方式</h2><p id="link-dialog-desc">确认解绑？</p><div class="row"><button type="button" class="btn btn-secondary" id="link-dialog-cancel">取消</button><button type="button" class="btn btn-primary" id="link-dialog-confirm">确认解绑</button></div><p class="caption">原型仅演示交互，不会修改真实账号；真实解绑需要重新认证并撤销相关会话。</p></div></div>`
  const script = [
    '(function(){',
    '  var counts = { phone: true, wecom: false, wechat: true, douyin: false, alipay: true }; var names = { phone: "手机号", wecom: "企业微信授权登录", wechat: "微信授权登录", douyin: "抖音授权登录", alipay: "支付宝授权登录" }; var rows = Array.prototype.slice.call(document.querySelectorAll("[data-identity]")); var statusEl = document.getElementById("link-status"); var backdrop = document.getElementById("link-dialog-backdrop"); var pending = ""; var lastTrigger = null; var busy = false;',
    '  function total(){ return Object.keys(counts).filter(function(k){ return counts[k]; }).length; }',
    '  function setStatus(text, alert){ statusEl.textContent = text; statusEl.setAttribute("role", alert ? "alert" : "status"); }',
    '  function render(){ rows.forEach(function(row){ var id = row.getAttribute("data-identity"); var on = counts[id]; var badge = row.querySelector("[data-link-badge]"); var btn = row.querySelector("[data-link-action]"); badge.textContent = on ? "已绑定" : "未绑定"; badge.classList.toggle("is-on", on); btn.textContent = on ? "解绑" : "去绑定"; btn.setAttribute("aria-label", (on ? "解绑" : "绑定") + names[id]); row.querySelector("[data-link-detail]").textContent = id === "phone" ? "138****8000 · 主登录方式" : (on ? (id === "wechat" ? "demo_wx_8F2A · 脱敏演示线索" : id === "alipay" ? "demo_ali_3C91 · 脱敏演示线索" : "已绑定（演示）") : "未绑定；点击右侧按钮模拟授权绑定"); }); document.getElementById("link-count").textContent = "已绑定 " + total() + " / " + rows.length; }',
    '  rows.forEach(function(row){ row.querySelector("[data-link-action]").addEventListener("click", function(e){ if (busy) return; var id = row.getAttribute("data-identity"); lastTrigger = e.currentTarget; if (counts[id]) { if (total() <= 1) { setStatus("无法解绑：" + names[id] + " 是当前唯一可用的登录方式。至少保留一种登录方式。", true); return; } openDialog(id); } else { busy = true; setStatus("正在打开" + names[id] + "授权（演示）…", false); window.setTimeout(function(){ busy = false; counts[id] = true; render(); setStatus("已绑定" + names[id] + "（演示）。真实接入：完成第三方授权 → 服务端校验 → 写入该账号的 auth_identity 并审计。", false); lastTrigger = row.querySelector("[data-link-action]"); if (lastTrigger) lastTrigger.focus(); }, 650); } }); });',
    '  function openDialog(id){ pending = id; document.getElementById("link-dialog-desc").textContent = "确认解绑“" + names[id] + "”？解绑后该登录方式将无法登录此账号；重新使用需要再次验证。"; backdrop.hidden = false; document.getElementById("link-dialog-cancel").focus(); document.addEventListener("keydown", onDialogKey); }',
    '  function closeDialog(){ backdrop.hidden = true; document.removeEventListener("keydown", onDialogKey); if (lastTrigger) lastTrigger.focus(); }',
    '  function onDialogKey(e){ if (backdrop.hidden) return; if (e.key === "Escape") { e.preventDefault(); closeDialog(); setStatus("已取消解绑，登录方式保持不变。", false); return; } if (e.key === "Tab") { var c = document.getElementById("link-dialog-cancel"); var ok = document.getElementById("link-dialog-confirm"); if (e.shiftKey && document.activeElement === c) { e.preventDefault(); ok.focus(); } else if (!e.shiftKey && document.activeElement === ok) { e.preventDefault(); c.focus(); } } }',
    '  document.getElementById("link-dialog-cancel").addEventListener("click", function(){ closeDialog(); setStatus("已取消解绑，登录方式保持不变。", false); });',
    '  document.getElementById("link-dialog-confirm").addEventListener("click", function(){ if (pending === "") return; if (total() <= 1) { closeDialog(); setStatus("无法解绑：至少保留一种登录方式。", true); return; } var id = pending; counts[id] = false; pending = ""; closeDialog(); render(); setStatus("已解绑" + names[id] + "（演示）。真实接入应撤销该身份关联与相关会话，并提示用户；当前仍剩 " + total() + " 种登录方式。", false); var row = document.querySelector("[data-identity=\\"" + id + "\\"]"); if (row) row.querySelector("[data-link-action]").focus(); });',
    '  document.getElementById("link-dialog-backdrop").addEventListener("click", function(e){ if (e.target === backdrop) { closeDialog(); setStatus("已取消解绑，登录方式保持不变。", false); } });',
    '  render();',
    '})();',
  ].join('\n')
  return { markup: screenShell(platformId, '账号中心 · IDENTITY LINK', '登录方式与身份链', body), script }
}

function prototypeIdentityConflict(platformId) {
  const body = `<section class="card stack" aria-labelledby="conflict-title">
        <div class="row between"><h2 id="conflict-title" tabindex="-1">检测到身份冲突（演示）</h2><span class="auth-state-badge">需你确认</span></div>
        <p>你刚通过 <strong>抖音</strong> 授权（演示），但该第三方身份已绑定到另一个本地账号；同时当前设备已登录账号 A。系统<strong>不会自动合并</strong>，请先确认要如何处理。</p>
        <ul class="auth-list" style="list-style:none;padding:0;margin:0" aria-label="候选账号（脱敏线索）"><li class="auth-identity-row"><span class="auth-mark" aria-hidden="true">A</span><span class="auth-identity-copy"><strong>当前账号 · 林**</strong><span class="caption">138****8000 · 最近登录：微信 / 手机号 · 当前浏览器已登录</span></span><span class="auth-state-badge is-on">当前</span></li><li class="auth-identity-row"><span class="auth-mark" aria-hidden="true">B</span><span class="auth-identity-copy"><strong>已有账号 · 林**</strong><span class="caption">139****4821 · 已绑定：抖音（demo_dy_7A1C）· 最近登录 12 天前</span></span><span class="auth-state-badge">已有</span></li></ul>
        <p class="auth-fine">脱敏线索仅用于帮助你辨认账号，不展示完整 open_id、手机号或令牌。若这些账号都不是你的，请取消并使用自己的账号登录。</p>
      </section>
      <section class="card stack" aria-labelledby="conflict-options-title">
        <h2 id="conflict-options-title">选择处理方式</h2>
        <div class="auth-option-list" role="group" aria-label="身份冲突处理方式">
          <button type="button" class="btn btn-secondary auth-option" id="conflict-merge-start">验证后绑定到当前账号（合并前需再次验证）</button>
          <button type="button" class="btn btn-secondary auth-option" id="conflict-login-existing">登录已有账号（不合并数据）</button>
          <button type="button" class="btn btn-secondary auth-option" id="conflict-switch">切换其他账号 / 其他登录方式</button>
          <button type="button" class="btn btn-secondary auth-option" id="conflict-cancel">取消，保持不变</button>
        </div>
        <p id="conflict-status" class="notice" role="status" aria-live="polite">尚未执行任何操作。默认不会合并账号或变更当前登录状态。</p>
      </section>
      <section class="card stack" id="conflict-verify" hidden aria-labelledby="conflict-verify-title">
        <h2 id="conflict-verify-title">二次验证并确认合并（演示）</h2>
        <p>将把“抖音授权身份”绑定到<strong>当前账号</strong>，并把已有账号的资料/授权关联合并到当前账号（演示范围：登录方式、昵称头像、订单记录）。<strong>此操作不可逆</strong>，合并后两个账号的登录方式会汇入同一账号。</p>
        <div class="field"><label for="conflict-code">二次验证码</label><div class="input-wrap"><input id="conflict-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 位演示码（123456）" aria-describedby="conflict-error"></div><p id="conflict-error" class="field-error" role="alert" hidden>验证码不正确，请使用演示码 123456。</p></div>
        <div class="row" style="flex-wrap:wrap;gap:var(--space-sm)"><button type="button" class="btn btn-primary grow" id="conflict-confirm">确认合并并登录（演示）</button><button type="button" class="btn btn-secondary grow" id="conflict-back">返回，不合并</button></div>
        <p class="caption">真实产品需按账号安全策略执行强认证/双端确认、展示数据范围，并记录不可抵赖审计；合并失败应保持原状态可重试。</p>
      </section>`
  const script = [
    '(function(){',
    '  var statusEl = document.getElementById("conflict-status"); var verify = document.getElementById("conflict-verify"); var code = document.getElementById("conflict-code"); var err = document.getElementById("conflict-error");',
    '  function setStatus(text, alert){ statusEl.textContent = text; statusEl.setAttribute("role", alert ? "alert" : "status"); }',
    '  function reset(){ verify.hidden = true; code.value = ""; err.hidden = true; code.removeAttribute("aria-invalid"); }',
    '  document.getElementById("conflict-merge-start").addEventListener("click", function(){ verify.hidden = false; setStatus("请完成二次验证并明确确认合并；在确认前不会执行任何账号变更。", false); code.focus(); });',
    '  document.getElementById("conflict-back").addEventListener("click", function(){ reset(); setStatus("已返回，不合并任何账号；当前登录状态未变更。", false); document.getElementById("conflict-title").focus(); });',
    '  document.getElementById("conflict-confirm").addEventListener("click", function(){ if (code.value.trim() !== "123456") { err.hidden = false; code.setAttribute("aria-invalid", "true"); code.focus(); setStatus("二次验证码不正确（演示码 123456），未执行合并。", true); return; } err.hidden = true; code.removeAttribute("aria-invalid"); verify.hidden = true; setStatus("已完成二次验证并合并登录（演示）。真实产品：记录审计、更新身份链并撤销旧会话；此操作不可逆。", false); });',
    '  document.getElementById("conflict-login-existing").addEventListener("click", function(){ reset(); setStatus("已选择登录已有账号（演示）。将切换到账号 B，不会合并账号 A 与 B 的资料或身份。", false); });',
    '  document.getElementById("conflict-switch").addEventListener("click", function(){ reset(); setStatus("请重新选择登录方式或切换账号（演示）。当前未变更任何账号，返回登录方式后可重新选择。", false); document.getElementById("auth-title").textContent = "切换其他登录方式"; document.getElementById("auth-title").focus(); });',
    '  document.getElementById("conflict-cancel").addEventListener("click", function(){ reset(); setStatus("已取消，账号与登录状态均保持不变。未获得新的本地会话。", false); });',
    '})();',
  ].join('\n').replace('document.getElementById("auth-title").textContent = "切换其他登录方式";', 'document.getElementById("auth-title").textContent = "切换其他登录方式（演示）";')
  return { markup: screenShell(platformId, '身份冲突 · IDENTITY CONFLICT', '这个登录方式该归哪个账号？', body), script }
}

const PROTOTYPE_BUILDERS = {
  'auth-entry': prototypeAuthEntry,
  'auth-consent': prototypeAuthConsent,
  'qr-login': prototypeQrLogin,
  'app-return-auth': prototypeAppReturn,
  'phone-bind': prototypePhoneBind,
  'account-link': prototypeAccountLink,
  'identity-conflict': prototypeIdentityConflict,
}

export function createMobileLoginPrototype(bundle, options = {}) {
  if (bundle === null || typeof bundle !== 'object' || bundle.ok !== true || typeof bundle.platformId !== 'string') return { ok: false, error: 'login-scaffold 需要 design_mobile 的有效令牌包；请传入 platformId（ios / android / harmonyos）。' }
  const templateId = templateIdOf(options.templateId)
  const template = LOGIN_BY_ID.get(templateId)
  if (template === undefined) return { ok: false, error: '未知登录交互模板：' + String(options.templateId ?? ''), available: MOBILE_LOGIN_TEMPLATES.map((entry) => entry.id) }
  const builder = PROTOTYPE_BUILDERS[templateId]
  if (builder === undefined) return { ok: false, error: '登录原型生成器缺失：' + templateId, available: Object.keys(PROTOTYPE_BUILDERS) }
  const platformId = bundle.platformId
  const platformLabel = platformId === 'ios' ? 'iOS' : platformId === 'android' ? 'Android' : 'HarmonyOS'
  let built
  try { built = builder(platformId) } catch (error) { return { ok: false, error: '登录原型生成失败：' + (error instanceof Error ? error.message : String(error)) } }
  const title = template.name + ' · ' + platformLabel
  const html = renderMobileShell({ platformId, bundle, title, templateId: 'login-' + templateId, markup: built.markup, script: built.script, extraCss: AUTH_CSS })
  return {
    ok: true, kind: 'login-prototype', templateId, templateName: template.name, platformId, platformLabel,
    title, filename: template.prototype.filenamePattern.replace('<platform>', platformId), packVersion: bundle.packVersion,
    bytes: byteLength(html), features: template.prototype.features.slice(), states: template.states.slice(), providerIds: template.providerIds.slice(), html,
    demoNotice: '本地自包含 HTML 原型：不使用真实 provider SDK、不生成可扫描二维码、不发送真实短信、不保存真实凭据；illustrative only。',
    next: [
      { tool: 'design_prototype', args: { action: 'apply', title, html: '<返回的 html>', projectPath: '<project>' }, why: '保存为可交互原型修订并预览' },
      { tool: 'design_validate', args: { tokens: '<核心令牌>', css: '<style 内容>', markup: '<body 内容>' }, why: '检查对比度、焦点、可访问名称等' },
      { tool: 'design_mobile', args: { action: 'auth-flow', flowId: '<对应 provider 或 identity-chain>' }, why: '把原型对接到真实授权逻辑模板' },
    ],
  }
}

// ------------------------------------------------------------------ renderers
export function renderMobileLoginTemplates(value) {
  if (!value || value.ok !== true) return '登录交互模板读取失败：' + String(value?.error ?? '未知错误')
  if (value.id !== undefined) return renderMobileLoginTemplate(value)
  const lines = ['# 登录交互原型模板（' + value.count + ' / ' + value.total + '）', '', '> 每个模板对应一个可交互、自包含 HTML 原型；跨 App 授权逻辑见 `design_mobile({ action: "auth-flows" })`。', '']
  for (const item of value.templates || []) {
    lines.push('## `' + item.id + '` ' + item.name, '', item.summary, '- 适用：' + item.platforms.join(' / ') + ' · 服务：' + item.providerIds.join(' / ') + ' · 原型：`' + item.prototype.filenamePattern + '`', '- 进入详情：`design_mobile({ action: "login-template", templateId: "' + item.id + '" })`；生成原型：`design_mobile({ action: "login-scaffold", templateId: "' + item.id + '", platformId: "ios" })`', '')
  }
  return lines.join('\n').trimEnd()
}

export function renderMobileLoginTemplate(value) {
  if (!value || value.ok !== true) return '登录交互模板读取失败：' + String(value?.error ?? '未知错误')
  const t = value
  const lines = ['# ' + t.name + '（`' + t.id + '`）', '', '> ' + t.summary, '', '- 意图：' + t.intent, '- 平台：' + t.platforms.join(' / ') + ' · 服务：' + t.providerIds.join(' / ') + ' · 包：' + value.packVersion, '', '## 阶段', '', ...t.stages.map((stage, index) => (index + 1) + '. ' + stage), '', '## 交互', '', ...t.interactions.map((item) => '- ' + item), '', '## 状态', '', (t.states || []).map((state) => '`' + state + '`').join(' · '), '', '## 无障碍', '', ...t.a11y.map((item) => '- ' + item), '', '## 关联安全规则', '', ...t.securityNotes.map((rule) => '- `' + rule + '`'), '', '## 原型生成', '', '- `design_mobile({ action: "login-scaffold", templateId: "' + t.id + '", platformId: "ios" })` → `' + t.prototype.filenamePattern.replace('<platform>', 'ios') + '`', ...t.prototype.features.map((feature) => '- ' + feature), '', '关键令牌：' + t.tokens.map((token) => '`' + token + '`').join('、')]
  return lines.join('\n')
}

export function renderMobileLoginPrototype(value) {
  if (!value || value.ok !== true) return '登录原型生成失败：' + String(value?.error ?? '未知错误')
  const lines = ['# 登录交互原型 · ' + value.title, '', '- 模板：`' + value.templateId + '` · 平台：`' + value.platformId + '` · 建议文件名：`' + value.filename + '` · 令牌包：' + value.packVersion + ' · HTML ' + value.bytes + ' bytes', '- ' + value.demoNotice, '', '## 已实现交互', '', ...value.features.map((feature) => '- ' + feature), '', '## 状态', '', value.states.map((state) => '`' + state + '`').join(' · '), '', '`html` 字段是完整自包含 HTML（内联 CSS/JS/原创示意 SVG，无外部网络请求）；可用 `design_prototype({ action: "apply", title: "' + value.title + '", html })` 保存预览，再以 `design_validate` 检查。真实授权逻辑见 `design_mobile({ action: "auth-flow", flowId: "identity-chain" })` 与四家 provider 模板。', '', '## 下一步', '', ...(value.next || []).map((step) => '- `' + step.tool + '` — ' + step.why)]
  return lines.join('\n')
}

export function renderMobileAuthFlows(value) {
  if (!value || value.ok !== true) return '授权登录逻辑模板读取失败：' + String(value?.error ?? '未知错误')
  if (value.flow !== undefined) return renderMobileAuthFlow(value)
  const lines = ['# 跨 App 授权登录逻辑模板（' + value.count + ' / ' + value.total + '）', '', '- 集成逻辑与身份链规范：' + value.securityRuleCount + ' 条必须规则 / ' + value.stateCount + ' 个状态；状态与凭证按官方公开资料取证（捕获 ' + value.reviewedAt + '）。', '', '| id | 类型 | 名称 | 变体 | 身份链提示 |', '| --- | --- | --- | --- | --- |']
  for (const flow of value.flows || []) lines.push('| `' + flow.id + '` | ' + flow.kind + ' | ' + flow.name + ' | ' + flow.variantIds.join(' / ') + ' | ' + flow.identityHint.replace(/\|/g, '/') + ' |')
  lines.push('', '## 登录交互原型模板', '', ...(value.templates || []).map((item) => '- `' + item.id + '` ' + item.name))
  lines.push('', '下一步：`design_mobile({ action: "auth-flow", flowId: "identity-chain" })`；`providerId` 可用 `wecom` / `wechat` / `douyin` / `alipay`；`design_mobile({ action: "login-scaffold", templateId: "auth-entry", platformId: "ios" })` 生成登录原型。')
  return lines.join('\n')
}

export function renderMobileAuthFlow(value) {
  if (!value || value.ok !== true) return '授权登录逻辑模板读取失败：' + String(value?.error ?? '未知错误')
  const f = value.flow
  const lines = ['# ' + f.name + '（`' + f.id + '`）', '', '> ' + f.summary, '', '- 类型：`' + f.kind + '` · 厂商：' + f.vendor + ' · 证据状态：' + f.status + ' · 捕获：' + value.reviewedAt + ' · 包：' + value.packVersion, '', '## 身份链与作用域', '', '- 规范键：`' + f.identity.canonicalKey + '`', '- 跨应用规则：' + f.identity.crossApp, '', ...(f.identity.subjectTypes || []).map((subject) => '- **' + subject.type + '**：' + subject.scope + ' — ' + subject.note)]
  if (f.identityChain && f.kind === 'provider') { lines.push('', '### 身份键公式', ''); for (const entry of f.identityChain) lines.push('- **' + entry.key + '**：`' + entry.formula + '` — ' + entry.note) }
  lines.push('', '## 授权逻辑流程')
  for (const step of f.flow) lines.push(step.step + '. **' + step.actor + '** ' + step.action + ' — 数据：' + step.data + '；护栏：' + step.guard)
  lines.push('', '## 官方实现变体（' + f.variants.length + '）')
  for (const variant of f.variants) {
    if (value.selectedVariantId !== undefined && variant.id !== value.selectedVariantId) continue
    lines.push('### `' + variant.id + '` ' + variant.name, '', '- 客户端：' + variant.client, '- 能力：' + (variant.capability || variant.notes?.join('；') || ''), '')
    if (variant.entry) {
      lines.push('- 入口：' + variant.entry.type + (variant.entry.urlTemplate ? ' · `' + variant.entry.urlTemplate + '`' : variant.entry.sdk ? ' · ' + variant.entry.sdk : variant.entry.api ? ' · ' + variant.entry.api : ''))
      for (const param of variant.entry.params || []) lines.push('  - `' + param.name + '`' + (param.required ? '（必填）' : '（可选）') + '：' + param.value)
    }
    if (variant.callback) lines.push('- 回调：' + variant.callback.example + (variant.callback.note ? ' — ' + variant.callback.note : ''))
    for (const exchange of variant.exchange || []) lines.push('- ' + exchange.method + ' `' + exchange.url + '` — ' + exchange.purpose + (exchange.body ? '（' + exchange.body + '）' : '') + (exchange.notes?.length ? '；' + exchange.notes.join('；') : ''))
    if (variant.returns?.length) lines.push('- 返回/标识：' + variant.returns.join('；'))
    for (const note of variant.notes || []) lines.push('- ' + note)
    if (variant.pitfalls?.length) lines.push('- 易错：' + variant.pitfalls.join('；'))
    lines.push('')
  }
  if (f.identityChain && f.kind === 'provider') { lines.push('## 身份键汇总', ''); for (const entry of f.identityChain) lines.push('- **' + entry.key + '**：`' + entry.formula + '` — ' + entry.note); lines.push('') }
  if (f.decisionTable) { lines.push('## 账号解析决策表', ''); for (const row of f.decisionTable) lines.push('- **' + row.case + '** → ' + row.action + '（' + row.rule + '）'); lines.push('') }
  lines.push('## 状态机（' + f.states.length + '）', '')
  for (const state of f.states) lines.push('- `' + state.id + '` ' + state.label + '（' + state.phase + '）：' + state.userFacing + '；恢复：' + state.recovery)
  lines.push('', '## 安全规则（' + f.securityRules.length + ' 条适用）', '')
  for (const rule of f.securityRules) lines.push('- `' + rule.id + '` **' + rule.title + '**：' + rule.rule)
  if (f.pitfalls?.length) { lines.push('', '## 常见错误', ''); for (const pitfall of f.pitfalls) lines.push('- ' + pitfall) }
  if (f.boundaries?.length) { lines.push('', '## 边界与复核', ''); for (const boundary of f.boundaries) lines.push('- ' + boundary) }
  lines.push('', '## 官方来源（' + f.sources.length + '，捕获 ' + value.reviewedAt + '）', '')
  for (const source of f.sources) lines.push('- [' + source.title + '](' + source.url + ')' + (source.updated && source.updated !== '以官方页面为准' ? '（' + source.updated + '）' : '') + ' — ' + source.usedFor)
  lines.push('', '> ' + value.boundary, '', '下一步：`design_mobile({ action: "login-templates" })` 查看登录交互原型模板；`design_mobile({ action: "login-scaffold", templateId: "auth-entry", platformId: "ios" })` 生成可交互 HTML；`design_validate` 做通用可访问性验收。')
  return lines.join('\n')
}
