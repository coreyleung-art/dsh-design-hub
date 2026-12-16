/**
 * Design user feedback & closed loop module (design_user_feedback / design-user-feedback).
 * Phase 1 v2.46.0: principles/specs/contracts + 7 original P0 prototypes (desktop/mobile = 14)
 * + feedback audit/verify/save-prototype. P1 (AI draft/voice feedback, outcome rating, ops insights,
 * close loop) and P2 (public board) remain in scope as planned roadmap; general voice interaction
 * design is intentionally a separate future module.
 */
import {
  USER_FEEDBACK_PACK_VERSION, USER_FEEDBACK_CAPTURED_AT, USER_FEEDBACK_PHASE, FEEDBACK_SOURCES,
  FEEDBACK_PRINCIPLES, FEEDBACK_PATTERNS, FEEDBACK_TEMPLATE_META, FEEDBACK_PLANNED_TEMPLATES,
  FEEDBACK_CHECKLIST, FEEDBACK_STATES, FEEDBACK_TRANSITIONS, FEEDBACK_RELATIONS, FEEDBACK_ROLES,
  resolveFeedbackSources,
} from './user-feedback-data.js'
import { FEEDBACK_SPECS, getFeedbackStates, getFeedbackRoles } from './user-feedback-specs.js'
import { USER_FEEDBACK_CONTRACTS } from './user-feedback-contracts.js'
import { FEEDBACK_VIEWPORTS, createUserFeedbackScaffold as buildScaffold } from './user-feedback-templates.js'
import { auditUserFeedback, USER_FEEDBACK_AUDIT_RULES } from './user-feedback-audit.js'
import { validateDesign } from './validate.js'

export { auditUserFeedback, USER_FEEDBACK_AUDIT_RULES, buildScaffold as createUserFeedbackScaffold }
export const USER_FEEDBACK_ACTIONS = ['list', 'principles', 'patterns', 'pattern', 'specs', 'contracts', 'templates', 'template', 'scaffold', 'audit', 'verify', 'save-prototype', 'checklist']
export const USER_FEEDBACK_DECISIONS = {
  name: 'design_user_feedback / design-user-feedback（用户确认）',
  p2Scope: '保留 P2 公共反馈板/路线图/changelog 在范围内（P1/P2 在后续阶段交付，不砍范围）',
  statusModel: '沿用四态 open/processing/fixed/dropped + 按 bug/feature 分叉文案；needs_info/duplicate_of/planned_release/regression_of 只做关系或标记',
  aiVoice: 'AI 草稿与语音反馈纳入模块（P1）；语音仅作为反馈采集的可选入口；通用语音交互设计后续独立立项，另出设计模块/模板',
  origin: '只吸收契约与不变量；不复制项目源码/组件/DDL/品牌；模板为 Design Hub 独立原创',
}
const clone = (v) => JSON.parse(JSON.stringify(v))
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const byId = (arr, id) => arr.find((x) => x.id === id)
const matchQuery = (value, query) => !query || JSON.stringify(value).toLowerCase().includes(String(query).trim().toLowerCase())
const P0 = FEEDBACK_TEMPLATE_META

export function userFeedbackProfile() {
  const p0 = FEEDBACK_PATTERNS.filter((p) => p.phase === 'P0').length
  const p1 = FEEDBACK_PATTERNS.filter((p) => p.phase === 'P1').length
  const p2 = FEEDBACK_PATTERNS.filter((p) => p.phase === 'P2').length
  return {
    version: USER_FEEDBACK_PACK_VERSION, capturedAt: USER_FEEDBACK_CAPTURED_AT, phase: USER_FEEDBACK_PHASE,
    name: '用户反馈与闭环（User Feedback & Closed Loop）', tool: 'design_user_feedback', skill: 'design-user-feedback',
    counts: { sources: FEEDBACK_SOURCES.length, principles: FEEDBACK_PRINCIPLES.length, patterns: FEEDBACK_PATTERNS.length, patternPhases: { P0: p0, P1: p1, P2: p2 }, availableTemplates: FEEDBACK_TEMPLATE_META.length, availableScaffolds: FEEDBACK_TEMPLATE_META.length * FEEDBACK_VIEWPORTS.length, plannedTemplates: FEEDBACK_PLANNED_TEMPLATES.length, plannedScaffolds: FEEDBACK_PLANNED_TEMPLATES.length * FEEDBACK_VIEWPORTS.length, specs: FEEDBACK_SPECS.length, auditRules: USER_FEEDBACK_AUDIT_RULES.length, checklist: FEEDBACK_CHECKLIST.length },
    roadmap: { P0: { status: 'available in v2.46.0', count: 7 }, P1: { status: 'planned (in scope; AI draft & voice feedback, outcome rating, ops insights, close loop)', count: 4 }, P2: { status: 'planned (retained in scope; public board & roadmap, original implementation, no Fider AGPL code)', count: 1 } },
    decisions: USER_FEEDBACK_DECISIONS,
    scope: '用户反馈与闭环设计规范：12 原则、12 模式（P0 7/P1 4/P2 1）、四态+类型文案、契约参考（幂等/去重/指纹/错误/隔离/权限/通知/留存）、原创自包含 HTML 原型（P0 7 模板 × desktop/mobile = 14 个）、20 条反馈专项启发式审计 + verify（audit + generic design_validate）、save-prototype、22 项验收清单。',
    boundary: '设计规范/契约参考/启发式自检/原创本地原型；不是生产 SDK、后端、数据库迁移、客服系统或合规认证；原型无网络请求、无真实模型/真实个人信息。',
    next: [{ tool: 'design_user_feedback', args: { action: 'principles' } }, { tool: 'design_user_feedback', args: { action: 'patterns' } }, { tool: 'design_user_feedback', args: { action: 'templates' } }, { tool: 'design_user_feedback', args: { action: 'specs', topic: 'form' } }, { tool: 'design_user_feedback', args: { action: 'verify', templateId: 'feedback-bug-form', viewport: 'desktop' } }],
  }
}

export function listUserFeedback() {
  return {
    ok: true, action: 'list', ...userFeedbackProfile(),
    principles: clone(FEEDBACK_PRINCIPLES.map((p) => ({ id: p.id, category: p.category, name: p.name, summary: p.summary }))),
    patterns: clone(FEEDBACK_PATTERNS.map((p) => ({ id: p.id, phase: p.phase, category: p.category, name: p.name, summary: p.summary, templateId: p.templateId, scaffoldReady: p.phase === 'P0' }))),
    templates: clone(FEEDBACK_TEMPLATE_META), planned: clone(FEEDBACK_PLANNED_TEMPLATES),
  }
}

export function listUserFeedbackPrinciples(filter = {}) {
  const f = isObject(filter) ? filter : {}
  let items = FEEDBACK_PRINCIPLES.slice()
  if (f.category) items = items.filter((p) => p.category === String(f.category))
  if (f.query) items = items.filter((p) => matchQuery(p, f.query))
  return { ok: true, action: 'principles', packVersion: USER_FEEDBACK_PACK_VERSION, total: items.length, principles: clone(items), categories: [...new Set(FEEDBACK_PRINCIPLES.map((p) => p.category))], note: '12 条原则来自公开标准 + 两项目已文档化的领域实践；只吸收契约/不变量，模板独立原创。' }
}

export function listUserFeedbackPatterns(filter = {}) {
  const f = isObject(filter) ? filter : {}
  let items = FEEDBACK_PATTERNS.slice()
  if (f.phase) items = items.filter((p) => p.phase === String(f.phase).toUpperCase())
  if (f.category) items = items.filter((p) => p.category === String(f.category))
  if (f.query) items = items.filter((p) => matchQuery(p, f.query))
  return { ok: true, action: 'patterns', packVersion: USER_FEEDBACK_PACK_VERSION, total: items.length, patterns: clone(items.map((p) => ({ ...p, scaffoldReady: p.phase === 'P0' }))), phases: { P0: 7, P1: 4, P2: 1 }, note: 'P0 7 个已提供原始可交互原型；P1/P2 保留在范围内，规范与模式已定义，生成器在后续阶段交付。' }
}

export function getUserFeedbackPattern(id) {
  const key = typeof id === 'string' ? id.trim() : ''
  if (!key) return { ok: false, action: 'pattern', error: 'pattern 需要 id（如 feedback-bug-form / feedback-ai-draft / feedback-public-board）', available: FEEDBACK_PATTERNS.map((p) => p.id) }
  let pattern = byId(FEEDBACK_PATTERNS, key)
  if (!pattern) { const t = byId(FEEDBACK_TEMPLATE_META, key) || byId(FEEDBACK_PLANNED_TEMPLATES, key); if (t) pattern = byId(FEEDBACK_PATTERNS, t.patternId) }
  if (!pattern) return { ok: false, action: 'pattern', error: '未知用户反馈模式：' + key, available: FEEDBACK_PATTERNS.map((p) => p.id) }
  const sourceRefs = resolveFeedbackSources(pattern.sources)
  const available = pattern.phase === 'P0' ? byId(FEEDBACK_TEMPLATE_META, pattern.templateId) : null
  const planned = pattern.phase === 'P0' ? null : byId(FEEDBACK_PLANNED_TEMPLATES, pattern.templateId)
  return { ok: true, action: 'pattern', packVersion: USER_FEEDBACK_PACK_VERSION, pattern: clone({ ...pattern, scaffoldReady: pattern.phase === 'P0' }), sources: sourceRefs, template: available ? { ...clone(available), available: true } : planned ? { ...clone(planned), available: false, note: planned.phase + ' 阶段保留；当前 v2.46.0 尚未提供生成器' } : null, note: pattern.phase === 'P0' ? '可用 scaffold/templateId 生成原创原型。' : pattern.phase + ' 模式：设计规范已定义；生成器将在后续阶段交付，范围保留。' }
}

export function getUserFeedbackSpecs(filter = {}) {
  const f = isObject(filter) ? filter : {}
  const topic = typeof f.topic === 'string' ? f.topic.trim() : (typeof f.id === 'string' ? f.id.trim() : '')
  if (topic === 'states') return { ok: true, action: 'specs', topic: 'states', packVersion: USER_FEEDBACK_PACK_VERSION, ...getFeedbackStates(), source: '四态契约 + 类型文案；不新增核心状态枚举' }
  if (topic === 'roles') return { ok: true, action: 'specs', topic: 'roles', packVersion: USER_FEEDBACK_PACK_VERSION, ...getFeedbackRoles() }
  if (topic === 'decisions') return { ok: true, action: 'specs', topic: 'decisions', packVersion: USER_FEEDBACK_PACK_VERSION, decisions: USER_FEEDBACK_DECISIONS }
  if (topic) {
    const key = topic.toLowerCase()
    const hit = FEEDBACK_SPECS.find((s) => s.id === key) || FEEDBACK_SPECS.find((s) => s.title.toLowerCase().includes(key) || s.summary.includes(topic))
    if (!hit) return { ok: false, action: 'specs', error: '未知规范主题：' + topic, topics: FEEDBACK_SPECS.map((s) => ({ id: s.id, title: s.title, phase: s.phase })).concat([{ id: 'states' }, { id: 'roles' }, { id: 'decisions' }]) }
    return { ok: true, action: 'specs', topic: hit.id, packVersion: USER_FEEDBACK_PACK_VERSION, ...clone(hit), states: getFeedbackStates(), boundary: '设计规范/契约参考；P1/P2 细化为后续阶段范围，语音通用交互另行立项。' }
  }
  let items = FEEDBACK_SPECS.slice()
  if (f.phase) items = items.filter((s) => s.phase === String(f.phase).toUpperCase())
  if (f.query) items = items.filter((s) => matchQuery(s, f.query))
  return { ok: true, action: 'specs', packVersion: USER_FEEDBACK_PACK_VERSION, total: items.length, specs: clone(items), topics: FEEDBACK_SPECS.map((s) => ({ id: s.id, title: s.title, phase: s.phase })), extraTopics: ['states', 'roles', 'decisions'], states: getFeedbackStates(), roles: getFeedbackRoles(), note: '按 topic 获取单个规范；topics 覆盖 P0 详细规范 + P1/P2 范围规范。' }
}

export function getUserFeedbackContracts(filter = {}) {
  const f = isObject(filter) ? filter : {}
  const topic = typeof f.topic === 'string' ? f.topic.trim().toLowerCase() : ''
  const c = USER_FEEDBACK_CONTRACTS
  const sections = ['entities', 'states', 'dedupe', 'errors', 'invariants', 'autoMonitor', 'isolationChecklist', 'retention', 'metrics', 'apiOutline', 'statusActions']
  if (topic) {
    const key = { dedup: 'dedupe', dedupe: 'dedupe', idempotency: 'dedupe', fingerprint: 'dedupe', errors: 'errors', error: 'errors', invariants: 'invariants', isolation: 'isolationChecklist', tenants: 'isolationChecklist', retention: 'retention', privacy: 'retention', metrics: 'metrics', api: 'apiOutline', 'api-outline': 'apiOutline', states: 'states', status: 'states', entities: 'entities', data: 'entities', monitor: 'autoMonitor', 'auto-monitor': 'autoMonitor', notifications: 'invariants' }[topic] || topic
    if (!sections.includes(key)) return { ok: false, action: 'contracts', error: '未知契约主题：' + topic, topics: sections }
    return { ok: true, action: 'contracts', topic: key, packVersion: c.packVersion, version: c.version, boundary: c.boundary, [key]: clone(c[key]), note: '只吸收契约/不变量；不是生产 SDK/后端/DDL/合规认证。' }
  }
  return { ok: true, action: 'contracts', packVersion: c.packVersion, version: c.version, boundary: c.boundary, contract: clone(c), topics: sections, note: '只吸收契约与不变量；模板独立原创。' }
}

export function listUserFeedbackTemplates(filter = {}) {
  const f = isObject(filter) ? filter : {}
  if (f.phase && String(f.phase).toUpperCase() !== 'P0') {
    return { ok: true, action: 'templates', packVersion: USER_FEEDBACK_PACK_VERSION, phase: String(f.phase).toUpperCase(), available: [], availableTotal: 0, planned: clone(FEEDBACK_PLANNED_TEMPLATES.filter((t) => String(f.phase).toUpperCase() === 'ALL' || t.phase === String(f.phase).toUpperCase())), note: '当前 v2.46.0 已提供 P0 7 模板 ×2 视口；P1/P2 范围保留，待后续阶段生成器。' }
  }
  let items = FEEDBACK_TEMPLATE_META.slice()
  if (f.query) items = items.filter((t) => matchQuery(t, f.query))
  return { ok: true, action: 'templates', packVersion: USER_FEEDBACK_PACK_VERSION, availableTotal: items.length, available: clone(items.map((t) => ({ ...t, available: true }))), planned: clone(FEEDBACK_PLANNED_TEMPLATES), scaffoldsReady: items.length * FEEDBACK_VIEWPORTS.length, totalPatterns: FEEDBACK_PATTERNS.length, totalPlannedResult: FEEDBACK_TEMPLATE_META.length * 2 + FEEDBACK_PLANNED_TEMPLATES.length * 2, note: 'P0 7 模板已可用（desktop/mobile，共 14 个）；P1 4 个 + P2 1 个已保留为 planned，spec/pattern 中可用，生成器后续阶段。' }
}

export function getUserFeedbackTemplate(id) {
  const key = typeof id === 'string' ? id.trim() : ''
  if (!key) return { ok: false, action: 'template', error: 'template 需要 id（如 feedback-bug-form）', available: FEEDBACK_TEMPLATE_META.map((t) => t.id).concat(FEEDBACK_PLANNED_TEMPLATES.map((t) => t.id)) }
  const av = byId(FEEDBACK_TEMPLATE_META, key)
  if (av) return { ok: true, action: 'template', packVersion: USER_FEEDBACK_PACK_VERSION, available: true, template: clone({ ...av, viewportCount: av.viewports.length }), pattern: clone(byId(FEEDBACK_PATTERNS, av.patternId)), next: [{ tool: 'design_user_feedback', args: { action: 'scaffold', templateId: av.id, viewport: 'desktop' } }, { tool: 'design_user_feedback', args: { action: 'verify', templateId: av.id, viewport: 'desktop' } }] }
  const pl = byId(FEEDBACK_PLANNED_TEMPLATES, key)
  if (pl) return { ok: true, action: 'template', packVersion: USER_FEEDBACK_PACK_VERSION, available: false, phase: pl.phase, status: 'planned', template: clone(pl), pattern: clone(byId(FEEDBACK_PATTERNS, pl.patternId)), note: '范围保留；当前 v2.46.0 尚未提供生成器（scaffold 不可用）。可先使用该模式的规范/审计条目设计；生成器在后续阶段交付。' }
  return { ok: false, action: 'template', error: '未知用户反馈模板：' + key, available: FEEDBACK_TEMPLATE_META.map((t) => t.id), planned: FEEDBACK_PLANNED_TEMPLATES.map((t) => t.id) }
}

export function getUserFeedbackChecklist(filter = {}) {
  const f = isObject(filter) ? filter : {}
  let items = FEEDBACK_CHECKLIST.slice()
  if (f.group) items = items.filter((i) => i.group === String(f.group))
  if (f.phase) items = items.filter((i) => i.phase === String(f.phase).toUpperCase())
  if (f.query) items = items.filter((i) => matchQuery(i, f.query))
  return { ok: true, action: 'checklist', packVersion: USER_FEEDBACK_PACK_VERSION, total: items.length, checklist: clone(items), groups: [...new Set(FEEDBACK_CHECKLIST.map((i) => i.group))], boundary: '验收/评审清单；不替代真实用户测试、无障碍/安全/隐私/法务合规或压力测试。' }
}

export function validateUserFeedbackCatalog() {
  const errors = []
  const cap = (label, ok) => { if (!ok) errors.push(label) }
  cap('principles.count=12', FEEDBACK_PRINCIPLES.length === 12)
  cap('patterns.count=12', FEEDBACK_PATTERNS.length === 12)
  cap('pattern.ids.unique', new Set(FEEDBACK_PATTERNS.map((p) => p.id)).size === FEEDBACK_PATTERNS.length)
  cap('templates.available=7', FEEDBACK_TEMPLATE_META.length === 7)
  cap('plannedTemplates=5', FEEDBACK_PLANNED_TEMPLATES.length === 5)
  cap('all.patterns.have.template', FEEDBACK_PATTERNS.every((p) => FEEDBACK_TEMPLATE_META.some((t) => t.patternId === p.id) || FEEDBACK_PLANNED_TEMPLATES.some((t) => t.patternId === p.id)))
  cap('specs.count=12', FEEDBACK_SPECS.length === 12)
  cap('checklist.items', FEEDBACK_CHECKLIST.length >= 20)
  cap('audit.rules=20', USER_FEEDBACK_AUDIT_RULES.length === 20)
  cap('states=4', FEEDBACK_STATES.length === 4 && FEEDBACK_TRANSITIONS && FEEDBACK_RELATIONS.length === 4)
  cap('roles=5', FEEDBACK_ROLES.length === 5)
  for (const t of FEEDBACK_TEMPLATE_META) { for (const vp of FEEDBACK_VIEWPORTS) { const b = buildScaffold(t.id, vp); if (!b.ok) errors.push('scaffold ' + t.id + '/' + vp + ' failed') } }
  return { valid: errors.length === 0, errors, counts: { principles: FEEDBACK_PRINCIPLES.length, patterns: FEEDBACK_PATTERNS.length, templates: FEEDBACK_TEMPLATE_META.length, planned: FEEDBACK_PLANNED_TEMPLATES.length, specs: FEEDBACK_SPECS.length, auditRules: USER_FEEDBACK_AUDIT_RULES.length, checklist: FEEDBACK_CHECKLIST.length } }
}

export function verifyUserFeedback(input = {}) {
  const options = isObject(input) ? input : {}
  const templateId = typeof options.templateId === 'string' ? options.templateId.trim() : ''
  const viewport = typeof options.viewport === 'string' && options.viewport.trim() !== '' ? options.viewport.trim().toLowerCase() : 'desktop'
  const markupInput = typeof options.markup === 'string' ? options.markup : ''
  const cssInput = typeof options.css === 'string' ? options.css : ''
  let markup = markupInput
  let css = cssInput
  let template = null
  if (templateId !== '') {
    if (markupInput.trim() !== '' || cssInput.trim() !== '') return { ok: false, action: 'verify', error: 'verify 的 templateId 不能与 markup/css 同时提供；请校验内建模板或自定义界面二选一。' }
    const built = buildScaffold(templateId, viewport)
    if (built.ok !== true) return { ...built, action: 'verify' }
    markup = built.html
    css = [...markup.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n')
    template = { id: built.templateId, name: built.name, viewport: built.viewport, filename: built.filename, bytes: built.bytes }
  }
  if (markup.trim() === '' && css.trim() === '') return { ok: false, action: 'verify', error: 'verify 需要 templateId + viewport，或 markup/css 进行自定义界面校验。' }
  const audit = template !== null ? auditUserFeedback({ templateId: template.id, viewport: template.viewport }) : auditUserFeedback({ markup, css })
  if (audit.ok !== true) return { ...audit, action: 'verify' }
  let raw
  try { raw = validateDesign({ markup, css }) } catch (error) { return { ok: false, action: 'verify', error: '通用 design_validate 执行失败：' + (error instanceof Error ? error.message : String(error)) } }
  const findings = Array.isArray(raw.findings) ? raw.findings : []
  const genericDesign = { verdict: raw.verdict, score: raw.score, errors: findings.filter((f) => f.severity === 'error').length, warnings: findings.filter((f) => f.severity === 'warning').length, findings: findings.map((f) => ({ ruleId: f.ruleId, severity: f.severity, where: f.where, expected: f.expected, actual: f.actual, fix: f.fix })), checks: Array.isArray(raw.checks) ? raw.checks.length : undefined, manualCount: Array.isArray(raw.manual) ? raw.manual.length : undefined }
  const errors = audit.errors + genericDesign.errors
  const warnings = audit.warnings + genericDesign.warnings
  const verdict = errors > 0 ? 'fail' : warnings > 0 ? 'needs-attention' : 'pass'
  const score = Math.round((audit.score + genericDesign.score) / 2)
  return {
    ok: true, action: 'verify', packVersion: USER_FEEDBACK_PACK_VERSION, ...(template ? { templateId: template.id, viewport: template.viewport, filename: template.filename, bytes: template.bytes } : {}), verdict, score, errors, warnings,
    checks: { userFeedback: { verdict: audit.verdict, score: audit.score, errors: audit.errors, warnings: audit.warnings, findings: audit.findings, rules: audit.rules }, genericDesign },
    boundary: '组合自检：userFeedback audit 为关键词/结构启发式（不执行 HTML/JS）；generic design_validate 为确定性规则（对比度、字号、4px 间距、硬编码颜色、alt/按钮名称/焦点/减少动效等）。两者通过不代表真实浏览器渲染/交互、无障碍、安全、隐私或合规认证；仍需 design_gate、design_evidence、用户测试与真实评审。',
    next: [{ tool: 'design_user_feedback', args: { action: 'save-prototype', templateId: template ? template.id : '<templateId>', viewport: template ? template.viewport : 'desktop' }, why: 'Host 内保存原创原型到项目原型修订库（含 audit 摘要）' }, { tool: 'design_gate', args: { action: 'qa' }, why: '结合证据与人工 QA 决定是否交付' }],
  }
}

export function runUserFeedback(args = {}) {
  const options = isObject(args) ? args : {}
  const action = typeof options.action === 'string' && options.action.trim() !== '' ? options.action.trim() : 'list'
  if (!USER_FEEDBACK_ACTIONS.includes(action)) return { ok: false, action, error: '未知用户反馈动作：' + action, available: USER_FEEDBACK_ACTIONS }
  if (action === 'list') return listUserFeedback()
  if (action === 'principles') return listUserFeedbackPrinciples(options)
  if (action === 'patterns') return listUserFeedbackPatterns(options)
  if (action === 'pattern') return getUserFeedbackPattern(options.id ?? options.patternId)
  if (action === 'specs') return getUserFeedbackSpecs(options)
  if (action === 'contracts') return getUserFeedbackContracts(options)
  if (action === 'templates') return listUserFeedbackTemplates(options)
  if (action === 'template') return getUserFeedbackTemplate(options.id ?? options.templateId)
  if (action === 'scaffold') { const created = buildScaffold(options.templateId ?? options.id, options.viewport ?? 'desktop'); return { ...created, action: 'scaffold' } }
  if (action === 'audit') return auditUserFeedback(options)
  if (action === 'verify') return verifyUserFeedback(options)
  if (action === 'save-prototype') return { ok: false, action: 'save-prototype', error: 'save-prototype 需通过 Host 的 design_user_feedback 工具执行（会生成并写入项目原型修订库）；纯函数 runUserFeedback 不访问项目文件。' }
  return getUserFeedbackChecklist(options)
}

export function renderUserFeedbackResult(value) {
  const v = isObject(value) ? value : {}
  const action = v.action
  if (v.ok === false) return ['用户反馈模块返回错误：' + String(v.error || '未知错误'), ...(Array.isArray(v.available) ? ['可用：' + v.available.join(' / ')] : [])].join('\n')
  if (action === 'list') {
    const c = v.counts || {}
    return ['# 用户反馈与闭环（design_user_feedback）', '', '- 版本：' + v.version + ' · 阶段：' + v.phase + ' · 工具：design_user_feedback / 技能：design-user-feedback', '- 计数：' + c.principles + ' 原则 / ' + c.patterns + ' 模式（P0 ' + (c.patternPhases?.P0 ?? '') + ' / P1 ' + (c.patternPhases?.P1 ?? '') + ' / P2 ' + (c.patternPhases?.P2 ?? '') + '）/ 可用原型 ' + c.availableScaffolds + '（' + c.availableTemplates + ' 模板 × ' + FEEDBACK_VIEWPORTS.length + ' 视口；P1/P2 ' + c.plannedTemplates + ' 模板保留为后续范围）/ ' + c.auditRules + ' 条反馈审计 / ' + c.checklist + ' 项检查表', '', '## 已确认决策', ...Object.entries(v.decisions || {}).map(([k, s]) => '- ' + k + '：' + s), '', '## 范围', v.scope, '', '## 下一步', ...(v.next || []).map((n) => '- `' + n.tool + '` ' + JSON.stringify(n.args))].join('\n')
  }
  if (action === 'principles') return ['# 用户反馈设计原则（' + v.total + '）', '', ...(v.principles || []).map((p) => '- **' + p.id + ' · ' + p.name + '** — ' + p.summary)].join('\n')
  if (action === 'patterns') return ['# 用户反馈模式（' + v.total + '）', '', ...(v.patterns || []).map((p) => '- [' + p.phase + '] **' + p.id + ' · ' + p.name + '**' + (p.scaffoldReady ? '（原型可生成）' : '（规划保留）') + ' — ' + p.summary)].join('\n')
  if (action === 'pattern') { const p = v.pattern || {}; return ['# ' + p.name + '（' + p.id + '）', '', '- 阶段：' + p.phase + ' · 可生成原型：' + (p.scaffoldReady ? '是' : '否（后续阶段）'), '', p.summary, '', '## 何时用', ...(p.whenToUse || []).map((s) => '- ' + s), '', '## 结构', ...(p.anatomy || []).map((s) => '- ' + s), '', '## 无障碍', ...(p.a11y || []).map((s) => '- ' + s), '', '## 反模式', ...(p.antiPatterns || []).map((s) => '- ' + s)].join('\n') }
  if (action === 'specs') {
    if (v.topic === 'states') return ['# 用户反馈状态机', '', ...(v.states || []).map((s) => '- ' + s.id + '（' + (s.terminal ? '终态' : '进行中') + '）：故障=' + s.labels.bug + ' / 需求=' + s.labels.feature + ' — ' + s.meaning), '', '## 允许转移', ...Object.entries(v.transitions || {}).map(([k, t]) => '- ' + k + ' → ' + t.join(' / ')), '', '## 关系/标记', ...(v.relations || []).map((r) => '- ' + r.field + '（' + r.type + '）：' + r.note)].join('\n')
    if (v.topic === 'roles') return ['# 角色与权限', '', ...(v.roles || []).map((r) => '- **' + r.name + '**：' + r.permissions.join('；') + '；不能：' + r.cannot.join('；'))].join('\n')
    if (v.topic === 'decisions') return ['# 已确认决策', ...Object.entries(v.decisions || {}).map(([k, s]) => '- ' + k + '：' + s)].join('\n')
    if (v.topic && v.title) return ['# ' + v.title + '（' + v.id + ' · ' + v.phase + '）', '', v.summary, '', '## 规则', ...(v.rules || []).map((r) => '- ' + r), ...(v.fields ? ['', '## 字段', ...v.fields.map((f) => '- ' + f.label + (f.required ? '（必填）' : '（可选）') + ' — ' + (f.placeholder || f.note || f.type))] : []), '', '## 反模式', ...(v.antiPatterns || []).map((r) => '- ' + r)].join('\n')
    return ['# 用户反馈设计规范（' + v.total + ' 个主题）', '', ...(v.specs || []).map((s) => '- [' + s.phase + '] **' + s.id + ' · ' + s.title + '** — ' + s.summary), '', '按 topic 查看：' + (v.topics || []).map((t) => t.id).join(' / ') + ' / states / roles / decisions'].join('\n')
  }
  if (action === 'contracts') {
    if (v.topic) return ['# 用户反馈契约 · ' + v.topic, '', v.boundary || '', '', String(JSON.stringify(v[v.topic], null, 2)).slice(0, 5000)].join('\n')
    const c = v.contract || {}; return ['# 用户反馈契约与不变量参考', '', v.boundary || '', '', '- 实体：' + (c.entities || []).map((e) => e.name).join(' / '), '- 核心状态：' + (c.states?.canonical || []).join(' / ') + ' + 类型文案分叉', '- 错误码：' + (c.errors || []).map((e) => e.code).join(' / '), '- 不变量：' + (c.invariants || []).length + ' 条；隔离检查：' + (c.isolationChecklist || []).length + ' 条；指标：' + (c.metrics || []).map((m) => m.name).join(' / '), '', '按 topic 查看：' + (v.topics || []).join(' / ')].join('\n')
  }
  if (action === 'templates') return ['# 用户反馈原创模板', '', '## 可用（P0 × desktop/mobile = ' + (v.scaffoldsReady || 0) + '）', ...(v.available || []).map((t) => '- **' + t.id + ' · ' + t.name + '**（' + (t.viewports || []).join('/') + '） — ' + t.summary), '', '## 规划保留（后续阶段，范围不删）', ...(v.planned || []).map((t) => '- [' + t.phase + '] **' + t.id + ' · ' + t.name + '** — ' + t.summary)].join('\n')
  if (action === 'template') { const t = v.template || {}; return ['# ' + t.name + '（' + t.id + '）', '', '- 可用：' + (v.available ? '是' : '否（' + (v.phase || '') + ' 规划保留）'), '', t.summary || '', v.note ? '\n' + v.note : ''].join('\n') }
  if (action === 'scaffold') return ['# 已生成用户反馈原创原型：' + v.name + '（' + v.viewport + '）', '', '- 模板：' + v.templateId + ' · 文件：' + v.filename + ' · ' + v.bytes + ' bytes', '- 这是原创自包含 HTML/CSS/JS；本地合成演示，无网络请求/真实数据/模型。', '- 下一步：使用 design_prototype apply 保存 html 后预览，或使用 design_user_feedback verify/save-prototype。', '', 'HTML 见返回对象 html 字段（' + v.bytes + ' bytes）。'].join('\n')
  if (action === 'audit') return ['# 用户反馈启发式审计：' + v.verdict + ' · ' + v.score + ' 分', '', '- ' + (v.passed ?? '?') + '/' + (v.total ?? '?') + ' 通过；errors=' + v.errors + ' warnings=' + v.warnings + (v.templateId ? '；模板=' + v.templateId + '/' + v.viewport : ''), ...(v.findings || []).map((f) => '- [' + f.severity + '] ' + f.ruleId + ' @ ' + f.where + '：' + f.actual + ' → ' + f.fix), '', v.boundary || ''].join('\n')
  if (action === 'verify') return ['# 用户反馈组合校验：' + v.verdict + ' · ' + v.score + ' 分', '', '- 整体：errors=' + v.errors + ' warnings=' + v.warnings + (v.templateId ? '；模板=' + v.templateId + '/' + v.viewport + '（' + v.filename + '）' : ''), '- userFeedback audit：' + (v.checks?.userFeedback?.verdict) + ' / ' + (v.checks?.userFeedback?.score), '- generic design_validate：' + (v.checks?.genericDesign?.verdict) + ' / ' + (v.checks?.genericDesign?.score), ...(v.checks?.userFeedback?.findings || []).map((f) => '  - [feedback] ' + f.ruleId + '：' + f.fix), ...(v.checks?.genericDesign?.findings || []).slice(0, 8).map((f) => '  - [generic] ' + f.ruleId + '：' + f.fix), '', v.boundary || ''].join('\n')
  if (action === 'save-prototype') return ['# 已保存用户反馈原型' + (v.title ? '：' + v.title : ''), '', v.project ? '- 项目：' + v.project : '', v.designId ? '- 原型：' + v.designId + ' · 修订 ' + v.revision + ' · 预览：' + v.previewUrl : '', v.audit ? '- 审计：' + v.audit.verdict + ' / ' + v.audit.score + ' · errors ' + v.audit.errors + ' / warnings ' + v.audit.warnings : ''].join('\n')
  if (action === 'checklist') return ['# 用户反馈验收清单（' + v.total + '）', '', ...(v.checklist || []).map((i) => '- [' + i.phase + '/' + i.group + '] **' + i.id + '**：' + i.question + ' — 通过标准：' + i.accept)].join('\n')
  return JSON.stringify(v, null, 2).slice(0, 6000)
}
