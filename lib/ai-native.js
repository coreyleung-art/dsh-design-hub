/**
 * Design Hub · AI-native interface design + AI access scheduling module.
 * Curated adapter guidance (grounded in official guidelines/protocols), an interface pattern
 * catalog, scheduling patterns + Design Hub reference access policy, and 16 original portable
 * HTML prototypes plus vendored permissive upstream reference snapshots.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AI_NATIVE_PACK_VERSION, AI_NATIVE_CAPTURED_AT, AI_NATIVE_SOURCES, AI_NATIVE_PRINCIPLES,
  AI_NATIVE_PATTERNS, AI_NATIVE_SCHEDULING, AI_NATIVE_CHECKLIST, AI_NATIVE_TEMPLATE_META,
  AI_NATIVE_UPSTREAM_TEMPLATES, resolveAiNativeSources,
} from './ai-native-data.js'
import { AI_NATIVE_VIEWPORTS, createAiNativeScaffold as buildScaffold } from './ai-native-templates.js'
import { auditAiNative, AI_NATIVE_AUDIT_RULES } from './ai-native-audit.js'
export { auditAiNative, AI_NATIVE_AUDIT_RULES }
import { validateDesign } from './validate.js'

export const AI_NATIVE_ACTIONS = ['list', 'principles', 'patterns', 'pattern', 'scheduling', 'templates', 'template', 'scaffold', 'audit', 'verify', 'save-prototype', 'checklist']
export const AI_NATIVE_MODULE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PRINCIPLE_IDS = new Set(AI_NATIVE_PRINCIPLES.map((p) => p.id))
const PATTERN_IDS = new Set(AI_NATIVE_PATTERNS.map((p) => p.id))
const TEMPLATE_BY_ID = new Map(AI_NATIVE_TEMPLATE_META.map((t) => [t.id, t]))
const UPSTREAM_BY_ID = new Map(AI_NATIVE_UPSTREAM_TEMPLATES.map((t) => [t.id, t]))
const clone = (value) => JSON.parse(JSON.stringify(value))
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

export const AI_NATIVE_UPSTREAM_SURVEY = [
  { id: 'shadcn-ai-elements', status: 'current-standard-reference-not-vendored', repo: 'https://ui.shadcn.com/docs/ai-elements', license: '上游文档/组件按其仓库许可；仅引用模式名称，不复制代码', note: '当前官方 AI Elements 为 agentic interfaces 的 shadcn/ui 组合模式（复制进项目、无 npm 包）；本模块的对话/输入/流式/引用/工件模式参考其概念。' },
  { id: 'vercel-ai-elements', status: 'deprecated-upstream-not-vendored', repo: 'https://github.com/vercel/ai-elements', license: 'Apache-2.0', note: 'README 标注迁移到 shadcn/ui、项目将于 2026 年 11 月底弃用；新项目应使用 shadcn/ui AI Elements，因此未拉取旧组件源码。' },
  { id: 'openai-apps-sdk-ui', status: 'vendored-snapshot', repo: 'https://github.com/openai/apps-sdk-ui', license: 'MIT', note: '已拉取 LICENSE、README 与设计令牌参考（tokens.ts，约 50KB 快照）至 templates/ai-native/upstream/openai/apps-sdk-ui；作为 ChatGPT Apps 设计系统参考，不参与运行时生成。' },
  { id: 'mcp-apps-examples', status: 'vendored-snapshot', repo: 'https://github.com/modelcontextprotocol/ext-apps', license: 'Apache-2.0 / MIT transition + docs CC-BY-4.0', note: '已拉取 LICENSE、README、官方 basic-host 入口/sandbox 与 basic-server-preact 应用壳快照至 templates/ai-native/upstream/modelcontextprotocol/ext-apps；仅作结构与契约参考。' },
  { id: 'ag-ui', status: 'protocol-reference-not-vendored', repo: 'https://github.com/ag-ui-protocol/ag-ui', license: 'MIT', note: '流式 agent-frontend 事件协议（lifecycle、text delta、tool calls、state 等）为 AI-native UI 的流式状态/进度设计参考，未复制 SDK 代码。' },
  { id: 'a2a', status: 'protocol-reference-not-vendored', repo: 'https://github.com/a2aproject/A2A', license: 'Apache-2.0', note: 'Agent2Agent 任务/流式/取消等协议为 AI 访问调度（异步任务、状态、通知）参考，未复制 SDK 代码。' },
  { id: 'microsoft-hax', status: 'official-guideline-reference-not-vendored', repo: 'https://github.com/microsoft/HAXPlaybook', license: '代码仓库 MIT；非代码 HAX 材料另行核对（不得默认复制）', note: 'HAX Playbook / Toolkit 仅作指南引用；未拉取非代码素材。' },
  { id: 'apple-hig-genai', status: 'official-guideline-reference-not-vendored', repo: 'https://developer.apple.com/design/human-interface-guidelines/generative-ai', license: 'Apple 文档版权，仅作引用与转述', note: '生成式 AI HIG：负责设计、人类控制、透明度、隐私、确认、具体反馈、反馈闭环、非 AI 回退等，仅转述不复制原文/图片。' },
  { id: 'google-pair', status: 'official-guideline-reference-not-vendored', repo: 'https://pair.withgoogle.com/guidebook-v2/patterns', license: 'Google PAIR 文档版权，仅作引用与转述', note: 'PAIR People + AI Guidebook v2 patterns，仅转述设计问题与原则。' },
]

export function aiNativeProfile() {
  return {
    packVersion: AI_NATIVE_PACK_VERSION, capturedAt: AI_NATIVE_CAPTURED_AT,
    counts: { sources: AI_NATIVE_SOURCES.length, principles: AI_NATIVE_PRINCIPLES.length, patterns: AI_NATIVE_PATTERNS.length, originalTemplates: AI_NATIVE_TEMPLATE_META.length, upstreamSnapshots: AI_NATIVE_UPSTREAM_TEMPLATES.length, viewports: AI_NATIVE_VIEWPORTS.length, scaffolds: AI_NATIVE_TEMPLATE_META.length * AI_NATIVE_VIEWPORTS.length, schedulingPatterns: AI_NATIVE_SCHEDULING.patterns.length, schedulingLayers: AI_NATIVE_SCHEDULING.layers.length, checklist: AI_NATIVE_CHECKLIST.length, auditRules: AI_NATIVE_AUDIT_RULES.length },
    scope: 'AI-native 界面设计原则/模式 + AI 访问调度设计（控制面/调度面/执行面/观测面）+ 8 个原创可交互 HTML 原型模板（desktop/mobile 共 16 个）+ 启发式审计 audit（19 条规则：interface 9 + scheduling 10）+ Host 内 save-prototype 原型直存 + 上游开放许可参考快照（OpenAI Apps SDK UI tokens、MCP Apps 示例壳）',
    boundary: '知识包为 Design Hub adapter 整理与官方公开资料转述，不是任何厂商认证或合规结论；模板为原创本地演示（无真实模型/网络/用户数据）；上游快照归原项目并按原许可使用，未修改，仅作参考不参与运行时生成。',
  }
}

export function listAiNative() {
  const profile = aiNativeProfile()
  return {
    ok: true, action: 'list', name: 'AI-native 接口设计与访问调度模块', packVersion: AI_NATIVE_PACK_VERSION, capturedAt: AI_NATIVE_CAPTURED_AT, profile,
    principles: AI_NATIVE_PRINCIPLES.map((p) => ({ id: p.id, name: p.name, category: p.category, summary: p.summary })),
    patterns: AI_NATIVE_PATTERNS.map((p) => ({ id: p.id, name: p.name, category: p.category, summary: p.summary, templateId: p.templateId })),
    scheduling: { title: AI_NATIVE_SCHEDULING.title, summary: AI_NATIVE_SCHEDULING.summary, layerCount: AI_NATIVE_SCHEDULING.layers.length, patternCount: AI_NATIVE_SCHEDULING.patterns.length, policyStatus: AI_NATIVE_SCHEDULING.designHubAccessPolicy.status },
    templates: AI_NATIVE_TEMPLATE_META.map((t) => ({ id: t.id, name: t.name, patternId: t.patternId, origin: t.origin, viewports: t.viewports })),
    upstream: AI_NATIVE_UPSTREAM_TEMPLATES.map((t) => ({ id: t.id, name: t.name, repo: t.repo, commit: t.commit, license: t.license, localPath: t.localPath })),
    checklistCount: AI_NATIVE_CHECKLIST.length,
    next: [{ tool: 'design_ai_native', args: { action: 'principles' } }, { tool: 'design_ai_native', args: { action: 'patterns' } }, { tool: 'design_ai_native', args: { action: 'scheduling' } }, { tool: 'design_ai_native', args: { action: 'templates' } }, { tool: 'design_ai_native', args: { action: 'scaffold', templateId: 'ai-agent-chat', viewport: 'desktop' } }, { tool: 'design_ai_native', args: { action: 'audit', templateId: 'ai-agent-chat', viewport: 'desktop' } }, { tool: 'design_ai_native', args: { action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop' } }, { tool: 'design_ai_native', args: { action: 'save-prototype', templateId: 'ai-agent-chat', viewport: 'desktop' } }, { tool: 'design_ai_native', args: { action: 'checklist' } }],
  }
}

export function listAiNativePrinciples(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const category = typeof options.category === 'string' ? options.category.trim().toLowerCase() : ''
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  const categories = [...new Set(AI_NATIVE_PRINCIPLES.map((p) => p.category))]
  if (category !== '' && !categories.includes(category)) return { ok: false, error: '未知原则分类：' + category, available: categories }
  const items = AI_NATIVE_PRINCIPLES.filter((p) => (category === '' || p.category === category) && (query === '' || [p.id, p.name, p.summary, p.do.join(' '), p.dont.join(' '), p.category].join(' ').toLowerCase().includes(query))).map((p) => ({ ...clone(p), sources: resolveAiNativeSources(p.sources) }))
  return { ok: true, action: 'principles', packVersion: AI_NATIVE_PACK_VERSION, count: items.length, total: AI_NATIVE_PRINCIPLES.length, categories: categories.map((c) => ({ id: c, count: AI_NATIVE_PRINCIPLES.filter((p) => p.category === c).length })), principles: items, boundary: aiNativeProfile().boundary }
}

export function listAiNativePatterns(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const category = typeof options.category === 'string' ? options.category.trim().toLowerCase() : ''
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  const categories = [...new Set(AI_NATIVE_PATTERNS.map((p) => p.category))]
  if (category !== '' && !categories.includes(category)) return { ok: false, error: '未知模式分类：' + category, available: categories }
  const items = AI_NATIVE_PATTERNS.filter((p) => (category === '' || p.category === category) && (query === '' || [p.id, p.name, p.summary, p.category, p.whenToUse.join(' '), p.anatomy.join(' ')].join(' ').toLowerCase().includes(query))).map((p) => ({ id: p.id, name: p.name, category: p.category, summary: p.summary, whenToUse: p.whenToUse, templateId: p.templateId, template: clone(p.template), principles: p.relatedPrinciples }))
  return { ok: true, action: 'patterns', packVersion: AI_NATIVE_PACK_VERSION, count: items.length, total: AI_NATIVE_PATTERNS.length, categories: categories.map((c) => ({ id: c, count: AI_NATIVE_PATTERNS.filter((p) => p.category === c).length })), patterns: items }
}

export function getAiNativePattern(id) {
  const key = typeof id === 'string' ? id.trim().toLowerCase() : ''
  const p = AI_NATIVE_PATTERNS.find((item) => item.id === key || item.templateId === key)
  if (!p) return { ok: false, error: '未知 AI-native 模式：' + String(id ?? ''), available: AI_NATIVE_PATTERNS.map((item) => item.id) }
  return { ok: true, action: 'pattern', packVersion: AI_NATIVE_PACK_VERSION, ...clone(p), templateMeta: clone(TEMPLATE_BY_ID.get(p.templateId)), principlesDetail: p.relatedPrinciples.map((pid) => { const pr = AI_NATIVE_PRINCIPLES.find((x) => x.id === pid); return pr ? { id: pr.id, name: pr.name } : { id: pid, name: pid } }), sources: AI_NATIVE_SOURCES.map((s) => ({ id: s.id, title: s.title, url: s.url, org: s.org })) }
}

export function getAiNativeScheduling(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const topic = typeof options.topic === 'string' ? options.topic.trim().toLowerCase() : ''
  const data = clone(AI_NATIVE_SCHEDULING)
  if (topic !== '') {
    const matched = data.patterns.filter((p) => [p.id, p.name, p.problem, p.design.join(' '), p.guardrails.join(' ')].join(' ').toLowerCase().includes(topic))
    if (matched.length === 0) return { ok: false, error: '未找到调度主题：' + topic, available: data.patterns.map((p) => p.id) }
    data.patterns = matched
  }
  return { ok: true, action: 'scheduling', packVersion: AI_NATIVE_PACK_VERSION, capturedAt: AI_NATIVE_CAPTURED_AT, ...data, boundary: 'AI 访问调度设计为 Design Hub adapter 设计参考；designHubAccessPolicy 是建议策略，不代表当前运行时已强制实施。MCP Tasks 在 2025-11-25 标注为 experimental，规范可能演进；AG-UI/A2A 仅作概念参考，不复制其 SDK。', sources: resolveAiNativeSources(['mcp-spec-tasks', 'ag-ui', 'a2a', 'mcp-apps', 'apple-hig-genai']) }
}

export function listAiNativeTemplates(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const origin = typeof options.origin === 'string' ? options.origin.trim().toLowerCase() : ''
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  if (origin !== '' && !['original-portable', 'upstream-snapshot'].includes(origin)) return { ok: false, error: '未知模板来源：' + origin, available: ['original-portable', 'upstream-snapshot'] }
  const originals = AI_NATIVE_TEMPLATE_META.filter((t) => (origin === '' || origin === 'original-portable') && (query === '' || [t.id, t.name, t.summary, t.upstreamReference, t.patternId].join(' ').toLowerCase().includes(query))).map((t) => ({ ...clone(t), scaffoldReady: true }))
  const upstream = AI_NATIVE_UPSTREAM_TEMPLATES.filter((t) => (origin === '' || origin === 'upstream-snapshot') && (query === '' || [t.id, t.name, t.repo, t.whatItProvides, t.kind].join(' ').toLowerCase().includes(query))).map((t) => ({ ...clone(t), licenseFile: t.localPath + '/LICENSE' }))
  return { ok: true, action: 'templates', packVersion: AI_NATIVE_PACK_VERSION, count: originals.length + upstream.length, originalCount: originals.length, upstreamCount: upstream.length, total: { original: AI_NATIVE_TEMPLATE_META.length, upstream: AI_NATIVE_UPSTREAM_TEMPLATES.length }, originals, upstream, upstreamSurvey: clone(AI_NATIVE_UPSTREAM_SURVEY), boundary: aiNativeProfile().boundary }
}

export function getAiNativeTemplate(id) {
  const key = typeof id === 'string' ? id.trim().toLowerCase() : ''
  const original = TEMPLATE_BY_ID.get(key)
  if (original) {
    const pattern = AI_NATIVE_PATTERNS.find((p) => p.id === original.patternId)
    return { ok: true, action: 'template', origin: 'original-portable', ...clone(original), pattern: pattern ? { id: pattern.id, name: pattern.name, summary: pattern.summary, a11y: pattern.a11y, antiPatterns: pattern.antiPatterns } : null, availableViewports: original.viewports.slice(), boundary: aiNativeProfile().boundary }
  }
  const upstream = UPSTREAM_BY_ID.get(key)
  if (upstream) {
    const root = path.join(AI_NATIVE_MODULE_ROOT, upstream.localPath)
    const files = upstream.files.map((file) => { const full = path.join(root, file); let exists = false, size = 0; try { const st = fs.statSync(full); exists = st.isFile(); size = st.size } catch { /* not present */ } return { path: file, exists, bytes: size } })
    return { ok: true, action: 'template', origin: 'upstream-snapshot', ...clone(upstream), files, availableLocally: files.every((f) => f.exists), boundary: aiNativeProfile().boundary }
  }
  return { ok: false, error: '未知 AI-native 模板：' + String(id ?? ''), available: [...TEMPLATE_BY_ID.keys(), ...UPSTREAM_BY_ID.keys()] }
}

export function createAiNativeScaffold(templateId, viewport = 'desktop') { return buildScaffold(templateId, viewport) }

export function getAiNativeChecklist(filter = {}) {
  const options = isObject(filter) ? filter : {}
  const group = typeof options.group === 'string' ? options.group.trim().toLowerCase() : ''
  const query = typeof options.query === 'string' ? options.query.trim().toLowerCase() : ''
  const groups = [...new Set(AI_NATIVE_CHECKLIST.map((c) => c.group))]
  if (group !== '' && !groups.includes(group)) return { ok: false, error: '未知检查表分组：' + group, available: groups }
  const items = AI_NATIVE_CHECKLIST.filter((c) => (group === '' || c.group === group) && (query === '' || [c.id, c.group, c.question, c.accept].join(' ').toLowerCase().includes(query))).map((c) => clone(c))
  return { ok: true, action: 'checklist', packVersion: AI_NATIVE_PACK_VERSION, count: items.length, total: AI_NATIVE_CHECKLIST.length, groups: groups.map((g) => ({ id: g, count: AI_NATIVE_CHECKLIST.filter((c) => c.group === g).length })), items }
}

export function validateAiNativeCatalog() {
  const errors = []
  const warnings = []
  const ids = new Set()
  for (const p of AI_NATIVE_PRINCIPLES) { if (ids.has('pr-' + p.id)) errors.push('原则 id 重复：' + p.id); ids.add('pr-' + p.id); for (const f of ['id', 'name', 'summary', 'category']) if (!p[f]) errors.push('原则缺少 ' + f); if (p.do.length < 2 || p.dont.length < 2 || p.sources.length === 0) errors.push('原则内容不足：' + p.id); for (const s of p.sources) if (!AI_NATIVE_SOURCES.some((src) => src.id === s)) errors.push('原则引用未知来源：' + p.id + '/' + s) }
  if (AI_NATIVE_PRINCIPLES.length < 8) errors.push('AI-native 原则过少')
  const srcUrls = new Set(AI_NATIVE_SOURCES.map((s) => s.url)); if (srcUrls.size !== AI_NATIVE_SOURCES.length) errors.push('来源 URL 重复')
  for (const s of AI_NATIVE_SOURCES) if (!/^https:\/\//.test(s.url) || !s.title || !s.org) errors.push('来源元数据不完整：' + s.id)
  for (const p of AI_NATIVE_PATTERNS) {
    for (const f of ['id', 'name', 'summary', 'category']) if (!p[f]) errors.push('模式缺少 ' + f)
    if (!TEMPLATE_BY_ID.has(p.templateId)) errors.push('模式引用未知模板：' + p.id + '/' + p.templateId)
    for (const r of p.relatedPrinciples) if (!PRINCIPLE_IDS.has(r)) errors.push('模式引用未知原则：' + p.id + '/' + r)
    for (const f of ['whenToUse', 'anatomy', 'states', 'a11y', 'antiPatterns', 'metrics']) if (!Array.isArray(p[f]) || p[f].length < 2) errors.push('模式字段不足：' + p.id + '/' + f)
    if (!p.template || p.template.viewports.join(',') !== AI_NATIVE_VIEWPORTS.join(',') || !p.template.filenamePattern) errors.push('模式模板元数据不完整：' + p.id)
  }
  if (AI_NATIVE_PATTERNS.length !== 8) errors.push('AI-native 模式数应为 8')
  for (const t of AI_NATIVE_TEMPLATE_META) {
    if (!PATTERN_IDS.has(t.patternId)) errors.push('模板引用未知模式：' + t.id)
    const p = AI_NATIVE_PATTERNS.find((x) => x.id === t.patternId); if (p && p.templateId !== t.id) errors.push('模板/模式映射不一致：' + t.id)
    if (t.origin !== 'original-portable' || t.license.indexOf('original') < 0) errors.push('原创模板元数据错误：' + t.id)
    for (const vp of AI_NATIVE_VIEWPORTS) { const sc = createAiNativeScaffold(t.id, vp); if (sc.ok !== true || !sc.html.startsWith('<!doctype html>') || sc.bytes < 4000) errors.push('模板生成失败：' + t.id + '/' + vp) }
  }
  for (const u of AI_NATIVE_UPSTREAM_TEMPLATES) {
    if (!/^https:\/\//.test('https://' + u.repo) || !u.commit || !u.license || !u.files.includes('LICENSE')) errors.push('上游快照元数据不完整：' + u.id)
    const root = path.join(AI_NATIVE_MODULE_ROOT, u.localPath)
    for (const file of u.files) { const full = path.join(root, file); if (!fs.existsSync(full)) errors.push('上游快照缺失：' + u.id + '/' + file); else if (fs.statSync(full).size === 0) errors.push('上游快照为空：' + u.id + '/' + file) }
    if (!fs.existsSync(path.join(root, 'LICENSE'))) errors.push('上游快照缺少 LICENSE：' + u.id)
  }
  const sched = AI_NATIVE_SCHEDULING
  if (!sched || sched.layers.length !== 4 || sched.patterns.length < 8 || sched.requestEnvelope.length < 6 || sched.longJobStates.length < 6) errors.push('调度模型不完整')
  for (const p of sched.patterns) for (const f of ['id', 'name', 'problem', 'design', 'guardrails', 'antiPatterns']) if (p[f] === undefined || p[f].length === 0) errors.push('调度模式字段不足：' + (p.id || '?') + '/' + f)
  if (!sched.designHubAccessPolicy || sched.designHubAccessPolicy.toolClasses.length !== 4 || sched.designHubAccessPolicy.retryPolicy.length < 3) errors.push('Design Hub 访问策略参考不完整')
  if (AI_NATIVE_CHECKLIST.length < 12 || !AI_NATIVE_CHECKLIST.some((c) => c.group === 'interface') || !AI_NATIVE_CHECKLIST.some((c) => c.group === 'scheduling')) errors.push('检查表不完整')
  if (AI_NATIVE_UPSTREAM_SURVEY.length < 6) warnings.push('上游调研记录较少')
  return { ok: errors.length === 0, errors, warnings, counts: aiNativeProfile().counts }
}

/**
 * Combined verification: AI-native heuristic audit + generic deterministic design_validate.
 * Pure (no project writes); Host wraps it for optional save/prototype persistence.
 */
export function verifyAiNative(input = {}) {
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
    if (options.schedule !== undefined && options.schedule !== null && options.schedule !== '') return { ok: false, action: 'verify', error: 'verify 的 templateId 只做模板界面校验；调度规格请单独用 audit({ schedule }) 审计。' }
    const built = createAiNativeScaffold(templateId, viewport)
    if (built.ok !== true) return { ...built, action: 'verify' }
    markup = built.html
    css = [...markup.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n')
    template = { id: built.templateId, name: built.name, viewport: built.viewport, filename: built.filename, bytes: built.bytes }
  }
  if (markup.trim() === '' && css.trim() === '' && (options.schedule === undefined || options.schedule === null || options.schedule === '')) return { ok: false, action: 'verify', error: 'verify 需要 templateId + viewport，或 markup/css（可加 schedule）。' }
  const audit = template !== null ? auditAiNative({ templateId: template.id, viewport: template.viewport }) : auditAiNative({ markup, css, ...(options.schedule !== undefined ? { schedule: options.schedule } : {}) })
  if (audit.ok !== true) return { ...audit, action: 'verify' }
  let genericDesign = null
  if (markup.trim() !== '' || css.trim() !== '') {
    let raw
    try { raw = validateDesign({ markup, css }) } catch (error) { return { ok: false, action: 'verify', error: '通用 design_validate 执行失败：' + (error instanceof Error ? error.message : String(error)) } }
    const findings = Array.isArray(raw.findings) ? raw.findings : []
    genericDesign = {
      verdict: raw.verdict, score: raw.score, errors: findings.filter((f) => f.severity === 'error').length, warnings: findings.filter((f) => f.severity === 'warning').length,
      findings: findings.map((f) => ({ ruleId: f.ruleId, severity: f.severity, where: f.where, expected: f.expected, actual: f.actual, fix: f.fix })),
      checks: Array.isArray(raw.checks) ? raw.checks.length : undefined, manualCount: Array.isArray(raw.manual) ? raw.manual.length : undefined,
    }
  }
  const errors = audit.errors + (genericDesign ? genericDesign.errors : 0)
  const warnings = audit.warnings + (genericDesign ? genericDesign.warnings : 0)
  const verdict = errors > 0 ? 'fail' : warnings > 0 ? 'needs-attention' : 'pass'
  const score = genericDesign ? Math.round((audit.score + genericDesign.score) / 2) : audit.score
  return {
    ok: true, action: 'verify', packVersion: AI_NATIVE_PACK_VERSION, ...(template ? { templateId: template.id, viewport: template.viewport, filename: template.filename, bytes: template.bytes } : {}), verdict, score, errors, warnings,
    checks: { aiNative: { verdict: audit.verdict, score: audit.score, errors: audit.errors, warnings: audit.warnings, findings: audit.findings, rules: audit.rules }, genericDesign },
    boundary: '组合自检：AI-native audit 为关键词/结构启发式（不执行 HTML/JS）；generic design_validate 为确定性规则（对比度、字号、4px 间距、硬编码颜色、alt/按钮名称/焦点/减少动效等）。两者通过不等于生产、真实浏览器渲染/交互、无障碍、安全、隐私或合规认证；仍需 design_gate、design_evidence 与真实评审。',
    next: [{ tool: 'design_ai_native', args: { action: 'save-prototype', templateId: template ? template.id : '<templateId>', viewport: template ? template.viewport : 'desktop' }, why: '保存原创原型到项目原型修订库（含自动 audit）' }, { tool: 'design_validate', args: { markup: '<html>', css: '<css>' }, why: '通用确定性验收（本 verify 已运行其规则摘要）' }, { tool: 'design_gate', args: { action: 'qa' }, why: '结合证据与人工 QA 决定是否交付' }],
  }
}

// ------------------------------------------------------------------ renderers
const sourceLine = (s) => '- [' + s.title + '](' + s.url + ')（' + s.org + '）'

export function renderAiNativeList(value) {
  if (!value || value.ok !== true) return 'AI-native 模块读取失败：' + String(value?.error ?? '未知错误')
  const p = value.profile
  const c = p.counts
  const lines = ['# AI-native 接口设计与访问调度模块（' + value.packVersion + '）', '', '> ' + p.scope, '', '- 捕获日期：' + value.capturedAt + ' · 官方/标准来源：' + c.sources + ' · 设计原则：' + c.principles + ' · 界面模式：' + c.patterns + ' · 原创原型模板：' + c.originalTemplates + '（desktop/mobile 共 ' + c.scaffolds + ' 个生成结果）· 上游开放许可快照：' + c.upstreamSnapshots + ' 套 · 调度模式：' + c.schedulingPatterns + ' · 检查表：' + c.checklist + ' 项', '', '## AI-native 设计原则（' + c.principles + '）', '']
  for (const item of value.principles) lines.push('- `' + item.id + '` **' + item.name + '** — ' + item.summary)
  lines.push('', '## AI-native 界面模式与原创原型模板（' + c.patterns + '）', '')
  for (const item of value.patterns) lines.push('- `' + item.id + '` ' + item.name + ' → 模板 `' + item.templateId + '`（desktop / mobile）— ' + item.summary)
  lines.push('', '## AI 访问调度设计（' + c.schedulingLayers + ' 层 / ' + c.schedulingPatterns + ' 个模式）', '', value.scheduling.summary, '', '- 策略状态：' + value.scheduling.policyStatus, '', '## 上游标准化模板调研与已拉取快照', '')
  for (const item of value.upstream) lines.push('- `' + item.id + '` ' + item.name + ' · `' + item.repo + '` · 许可：' + item.license + ' · 本地：`' + item.localPath + '`')
  lines.push('', '## 下一步', '', '- `design_ai_native({ action: "principles" })` 查看设计原则（do/don\'t/自检问题/来源）', '- `design_ai_native({ action: "patterns" })` / `pattern({ id })` 查看界面模式与无障碍/反模式', '- `design_ai_native({ action: "scheduling" })` 查看 AI 访问调度设计 + Design Hub 参考访问策略', '- `design_ai_native({ action: "templates" })` / `template({ id })` 查看原创模板与上游快照', '- `design_ai_native({ action: "scaffold", templateId: "ai-agent-chat", viewport: "desktop" })` 生成自包含交互原型 HTML', '- `design_ai_native({ action: "checklist" })` 获取验收检查表', '', '> ' + p.boundary)
  return lines.join('\n')
}

export function renderAiNativePrinciples(value) {
  if (!value || value.ok !== true) return 'AI-native 原则读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# AI-native 设计原则（' + value.count + ' / ' + value.total + '）', '', '> 面向所有访问 AI：先理解「用户保留控制、能力透明、有据可查、可恢复、可访问、可评测」，再选择界面模式。原则为 Design Hub adapter 整理，来源为官方公开指南；不是厂商认证。', '']
  for (const p of value.principles) {
    lines.push('## `' + p.id + '` ' + p.name, '', p.summary, '', '- 分类：`' + p.category + '`', '- **应该做**：' + p.do.join('；'), '- **避免**：' + p.dont.join('；'), '- 自检问题：' + p.designQuestions.join(' '), '- 来源：' + p.sources.map((s) => '[' + s.title + '](' + s.url + ')').join(' · '), '')
  }
  lines.push('> ' + value.boundary)
  return lines.join('\n')
}

export function renderAiNativePatterns(value) {
  if (!value || value.ok !== true) return 'AI-native 模式读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# AI-native 界面模式（' + value.count + ' / ' + value.total + '）', '', '| id | 名称 | 分类 | 适用 | 模板 |', '| --- | --- | --- | --- | --- |']
  for (const p of value.patterns) lines.push('| `' + p.id + '` | ' + p.name + ' | ' + p.category + ' | ' + p.summary + ' | `' + p.templateId + '`（' + p.template.filenamePattern + '） |')
  lines.push('', '下一步：`design_ai_native({ action: "pattern", id })` 查看解剖、状态、无障碍、反模式与指标；`scaffold({ templateId: "ai-agent-chat", viewport: "desktop" })` 生成 HTML 原型；`scheduling` 设计 AI 访问调度。')
  return lines.join('\n')
}

export function renderAiNativePattern(value) {
  if (!value || value.ok !== true) return 'AI-native 模式读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# ' + value.name + '（`' + value.id + '`）', '', '> ' + value.summary, '', '- 分类：`' + value.category + '` · 原型模板：`' + value.templateId + '`（viewport：' + value.template.viewports.join(' / ') + '）', '', '## 何时使用', ...value.whenToUse.map((x) => '- ' + x), '', '## 界面解剖', ...value.anatomy.map((x) => '- ' + x), '', '## 状态模型', '`' + value.states.join('` · `') + '`', '', '## 无障碍要点', ...value.a11y.map((x) => '- ' + x), '', '## 反模式', ...value.antiPatterns.map((x) => '- ' + x), '', '## 推荐指标', ...value.metrics.map((x) => '- ' + x), '', '## 关联原则', ...value.principlesDetail.map((x) => '- `' + x.id + '` ' + x.name), '', '## 官方/标准参考（转述，非代码复制）', ...value.sources.map(sourceLine), '', '## 生成原型', '- `design_ai_native({ action: "scaffold", templateId: "' + value.templateId + '", viewport: "desktop" })` 或 `viewport: "mobile"`：返回自包含 HTML（' + value.template.filenamePattern + '）；保存预览用 `design_prototype({ action: "apply", title, html })`，再做通用 `design_validate`。', '- 边界：原创本地交互演示，不调用真实模型；上游标准参考见 `templates` / `template`。']
  return lines.join('\n')
}

export function renderAiNativeScheduling(value) {
  if (!value || value.ok !== true) return 'AI 访问调度读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# ' + value.title, '', '> ' + value.summary, '', '## 设计目标', ...value.goals.map((g) => '- ' + g), '', '## 四层架构', '']
  for (const layer of value.layers) { lines.push('### ' + layer.name + '（`' + layer.id + '`）', ''); for (const r of layer.responsibilities) lines.push('- ' + r); lines.push('') }
  lines.push('## 调度设计模式（' + value.patterns.length + '）', '')
  for (const p of value.patterns) { lines.push('### `' + p.id + '` ' + p.name, '', '- 问题：' + p.problem, '- 设计：' + p.design.join('；'), '- 护栏：' + p.guardrails.join('；'), '- 反模式：' + p.antiPatterns.join('；'), '') }
  lines.push('## 请求信封字段', '', ...value.requestEnvelope.map((f) => '- `' + f.field + '`' + (f.required ? '（' + f.required + '）' : '') + '：' + f.note), '', '## 异步长任务状态机', '', '| 状态 | 终态 | 说明 |', '| --- | --- | --- |', ...value.longJobStates.map((s) => '| `' + s.state + '` | ' + (s.terminal ? '是' : '否') + ' | ' + s.note + ' |'), '', '## Design Hub 参考访问调度策略', '', '- 状态：' + value.designHubAccessPolicy.status, '- 总纲：' + value.designHubAccessPolicy.summary, '- 入口模式：' + value.designHubAccessPolicy.entryPattern, '', '### 工具/操作分级', '')
  for (const c of value.designHubAccessPolicy.toolClasses) { lines.push('- **' + c.class + '**（' + c.priority + '）：' + c.examples.join('、'), '  - 策略：' + c.policy) }
  lines.push('', '### 预算与并发建议', ...value.designHubAccessPolicy.budgets.map((b) => '- **' + b.dimension + '**：' + b.policy), '', '### 错误与重试策略', ...value.designHubAccessPolicy.retryPolicy.map((r) => '- **' + r.error + '**：可重试=' + r.retryable + ' → ' + r.action), '', '### 审计字段与脱敏', '- 字段：' + value.designHubAccessPolicy.observability.fields.map((f) => '`' + f + '`').join(' · '), '- 保留/脱敏：' + value.designHubAccessPolicy.observability.retention, '', '### 建议的运行时演进', ...value.designHubAccessPolicy.futureRuntime.map((x) => '- ' + x), '', '### 标准参考', ...value.sources.map(sourceLine), '', '> ' + value.boundary)
  return lines.join('\n')
}

export function renderAiNativeTemplates(value) {
  if (!value || value.ok !== true) return 'AI-native 模板目录读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# AI-native 标准化原型模板目录（原创 ' + value.originalCount + ' / 上游快照 ' + value.upstreamCount + '）', '', '> ' + value.boundary, '', '## 原创可生成原型（' + value.originalCount + ' 个模式 × desktop/mobile = ' + (value.originalCount * AI_NATIVE_VIEWPORTS.length) + ' 个自包含 HTML）', '', '| 模板 id | 名称 | 关联模式 | 视口 | 文件 |', '| --- | --- | --- | --- | --- |']
  for (const t of value.originals) lines.push('| `' + t.id + '` | ' + t.name + ' | `' + t.patternId + '` | ' + t.viewports.join(' / ') + ' | `' + t.filenamePattern + '` |')
  lines.push('', '生成：`design_ai_native({ action: "scaffold", templateId: "ai-agent-chat", viewport: "desktop" })`；详情：`template({ id })`。原创原型可直接用于 `design_prototype` 预览与 `design_validate` 验收（本地演示，不调用真实模型）。', '', '## 已拉取的上游开放许可参考快照（' + value.upstreamCount + ' 套，仅参考不参与运行时生成）', '')
  for (const u of value.upstream) lines.push('- `' + u.id + '` ' + u.name + ' · `' + u.repo + '@' + u.commit.slice(0, 12) + '` · 许可：' + u.license, '  - 本地：`' + u.localPath + '/`；文件：' + u.files.map((f) => '`' + f + '`').join('、'), '  - 价值：' + u.whatItProvides, '  - 边界：' + u.note)
  lines.push('', '## 上游标准化调研记录', '')
  for (const s of value.upstreamSurvey) lines.push('- `' + s.id + '`（' + s.status + '）· ' + s.repo + ' — ' + s.note)
  return lines.join('\n')
}

export function renderAiNativeTemplate(value) {
  if (!value || value.ok !== true) return 'AI-native 模板读取失败：' + String(value?.error ?? '未知错误')
  if (value.origin === 'upstream-snapshot') {
    const lines = ['# ' + value.name + '（`' + value.id + '`）', '', '> ' + value.whatItProvides, '', '- 来源仓库：`' + value.repo + '` · commit：`' + value.commit + '`', '- 许可：' + value.license + ' · 本地目录：`' + value.localPath + '/`', '- 适用场景：' + value.useWhen, '- 边界：' + value.note, '', '## 已拉取文件（上游原样快照，未修改）', '']
    for (const f of value.files) lines.push('- `' + f.path + '` — ' + (f.exists ? f.bytes + ' bytes' : '缺失'))
    lines.push('', '快照用于参考标准化令牌/结构；不是完整可运行应用。需要原创、自包含 HTML 原型请用 `templates` 中的原创模板并 `scaffold` 生成。')
    return lines.join('\n')
  }
  const lines = ['# ' + value.name + '（`' + value.id + '`）', '', '> ' + value.summary, '', '- 关联模式：`' + value.patternId + '` · 来源：' + value.origin + ' · 许可：' + value.license, '- 视口：' + value.viewports.join(' / ') + ' · 文件模式：`' + value.filenamePattern + '`', '- 上游模式参考（概念，不是代码复制）：' + value.upstreamReference, '', '## 交互与内容', ...(value.pattern?.anatomy || []).map((x) => '- ' + x), '', '## 无障碍', ...(value.pattern?.a11y || []).map((x) => '- ' + x), '', '## 反模式', ...(value.pattern?.antiPatterns || []).map((x) => '- ' + x), '', '## 生成原型', '- `design_ai_native({ action: "scaffold", templateId: "' + value.id + '", viewport: "desktop" })` 或 `viewport: "mobile"` → 自包含 HTML/CSS/JS，本地交互演示，无网络请求。', '- 保存预览：`design_prototype({ action: "apply", title, html })`；验收：`design_validate` + `design_ai_native({ action: "checklist" })`。']
  return lines.join('\n')
}

export function renderAiNativeScaffold(value) {
  if (!value || value.ok !== true) return 'AI-native 原型生成失败：' + String(value?.error ?? '未知错误')
  return ['# ' + value.title, '', '- 模板：`' + value.templateId + '` · 模式：`' + value.patternId + '` · 视口：`' + value.viewport + '` · 文件名：`' + value.filename + '` · ' + value.bytes + ' bytes', '- ' + value.notice, '', '## 特性', ...value.features.map((f) => '- ' + f), '', '`html` 字段是完整自包含 HTML（内联 CSS/JS、无外部依赖、无网络请求）；不调用真实模型、不处理真实用户数据。下一步：`design_prototype({ action: "apply", title: "' + value.name + '", html })` 保存预览，再用 `design_validate` 与 `design_ai_native({ action: "checklist" })` 验收。'].join('\n')
}

export function renderAiNativeChecklist(value) {
  if (!value || value.ok !== true) return 'AI-native 检查表读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# AI-native 设计验收检查表（' + value.count + ' / ' + value.total + '）', '']
  for (const g of value.groups) { lines.push('## ' + (g.id === 'interface' ? 'AI-native 界面与信任（interface）' : 'AI 访问调度（scheduling）') + '（' + g.count + '）', ''); for (const item of value.items.filter((c) => c.group === g.id)) lines.push('- [ ] **`' + item.id + '`** ' + item.question + ' — 通过标准：' + item.accept); lines.push('') }
  lines.push('> 本检查表为设计自检/评审清单，不替代真实用户测试、无障碍审计、安全评审、法务合规或运行时压测。可用 `design_ai_native({ action: "checklist", group: "interface" | "scheduling" })` 过滤。')
  return lines.join('\n')
}

export function runAiNative(args = {}) {
  const options = isObject(args) ? args : {}
  const action = typeof options.action === 'string' && options.action.trim() !== '' ? options.action.trim() : 'list'
  if (!AI_NATIVE_ACTIONS.includes(action)) return { ok: false, action, error: '未知 AI-native 动作：' + action, available: AI_NATIVE_ACTIONS }
  if (action === 'list') return listAiNative()
  if (action === 'principles') return listAiNativePrinciples(options)
  if (action === 'patterns') return listAiNativePatterns(options)
  if (action === 'pattern') return getAiNativePattern(options.id ?? options.patternId)
  if (action === 'scheduling') return getAiNativeScheduling(options)
  if (action === 'templates') return listAiNativeTemplates(options)
  if (action === 'template') return getAiNativeTemplate(options.id ?? options.templateId)
  if (action === 'scaffold') {
    const created = createAiNativeScaffold(options.templateId ?? options.id, options.viewport ?? 'desktop')
    return { ...created, action: 'scaffold' }
  }
  if (action === 'audit') return auditAiNative(options)
  if (action === 'verify') return verifyAiNative(options)
  if (action === 'save-prototype') return { ok: false, action: 'save-prototype', error: 'save-prototype 需通过 Host 的 design_ai_native 工具执行（会生成并写入项目原型修订库）；纯函数 runAiNative 不访问项目文件。' }
  return getAiNativeChecklist(options)
}

export function renderAiNativeResult(value) {
  const action = value !== null && typeof value === 'object' ? value.action : undefined
  if (value && value.ok === false) {
    const renderers = { principles: renderAiNativePrinciples, patterns: renderAiNativePatterns, pattern: renderAiNativePattern, scheduling: renderAiNativeScheduling, templates: renderAiNativeTemplates, template: renderAiNativeTemplate, scaffold: renderAiNativeScaffold, audit: renderAiNativeAudit, verify: renderAiNativeVerify, 'save-prototype': renderAiNativeSavePrototype, checklist: renderAiNativeChecklist }
    return (renderers[action] || renderAiNativeList)(value)
  }
  if (action === 'principles') return renderAiNativePrinciples(value)
  if (action === 'patterns') return renderAiNativePatterns(value)
  if (action === 'pattern') return renderAiNativePattern(value)
  if (action === 'scheduling') return renderAiNativeScheduling(value)
  if (action === 'templates') return renderAiNativeTemplates(value)
  if (action === 'template') return renderAiNativeTemplate(value)
  if (action === 'scaffold') return renderAiNativeScaffold(value)
  if (action === 'audit') return renderAiNativeAudit(value)
  if (action === 'verify') return renderAiNativeVerify(value)
  if (action === 'save-prototype') return renderAiNativeSavePrototype(value)
  if (action === 'checklist') return renderAiNativeChecklist(value)
  return renderAiNativeList(value)
}

export function renderAiNativeAudit(value) {
  if (!value || value.ok !== true) return 'AI-native 审计失败：' + String(value?.error ?? '未知错误') + (value?.hint ? '\n\n' + value.hint : '')
  const lines = ['# AI-native 设计审计（' + value.verdict + ' · ' + value.score + ' 分）', '', '- 范围：`' + value.scope + '` · errors：' + value.errors + ' · warnings：' + value.warnings + ' · info：' + value.infos, '- 检查量：markup ' + value.checked.markupBytes + ' bytes · css ' + value.checked.cssBytes + ' bytes' + (value.checked.template ? ' · 内建模板 `' + value.checked.template.id + '` / ' + value.checked.template.viewport : '') + (value.checked.schedule ? ' · schedule 字段 ' + value.checked.scheduleFields + ' 个' : ''), '']
  if (value.findings.length === 0) lines.push('未发现命中问题（启发式规则全部通过）。仍需真实用户测试、无障碍/安全/隐私/法务评审与运行验收。')
  else {
    lines.push('## 发现（' + value.findings.length + '）', '', '| 严重度 | 规则 | 标题 | 位置 | 实际 | 修复 |', '| --- | --- | --- | --- | --- | --- |')
    for (const f of value.findings) lines.push('| ' + f.severity + ' | `' + f.ruleId + '` | ' + f.title + ' | `' + f.where + '` | ' + String(f.actual).replace(/\|/g, '\\|') + ' | ' + f.fix.replace(/\|/g, '\\|') + ' |')
    lines.push('', '## 逐项说明', '')
    for (const f of value.findings) lines.push('- **' + f.severity + ' · `' + f.ruleId + '` ' + f.title + '**（`' + f.where + '`）', '  - 期望：' + f.expected, '  - 实际：' + f.actual, '  - 修复：' + f.fix, '  - 关联原则：`' + f.principle + '`')
  }
  lines.push('', '## 规则覆盖', '', '- interface：' + value.rules.interface.join(' '), '- scheduling：' + value.rules.scheduling.join(' '), '', '> ' + value.boundary)
  return lines.join('\n')
}

export function renderAiNativeSavePrototype(value) {
  if (!value || value.ok !== true) return 'AI-native 保存原型失败：' + String(value?.error ?? '未知错误')
  const p = value.prototype || {}
  const a = value.audit || {}
  return ['# 已保存 AI-native 原型：' + String(p.title || value.title || value.filename || ''), '', '- 模板：`' + value.templateId + '` · 视口：`' + value.viewport + '` · 文件：`' + value.filename + '` · ' + value.bytes + ' bytes', '- 原型 id：`' + String(p.id ?? '') + '` · 修订：r' + String(p.currentRevision ?? '?') + ' · 路径：`' + String(value.project ?? '') + '`', '- 自动审计：' + String(a.verdict ?? '?') + ' · ' + String(a.score ?? '?') + ' 分 · errors ' + String(a.errors ?? '?') + ' · warnings ' + String(a.warnings ?? '?'), '- 预览：`' + String(value.previewUrl || '') + '`', '- 下一步：在 Design Hub 的 Prototype 标签页预览；运行 `design_validate`（通用规则）与 `design_gate`；审计 warning 按 `design_ai_native({ action: "audit", templateId: "' + value.templateId + '", viewport: "' + value.viewport + '" })` 查看并修复。', '', '> ' + String(value.notice || 'Design Hub 原创 AI-native 本地演示；不调用真实模型、不发网络请求。') + ' 审计是启发式设计自检，不是安全/无障碍/合规认证。'].join('\n')
}

export function renderAiNativeVerify(value) {
  if (!value || value.ok !== true) return 'AI-native 验收校验失败：' + String(value?.error ?? '未知错误')
  const lines = ['# AI-native 验收校验（' + value.verdict + ' · ' + value.score + ' 分）', '', '- 范围：' + (value.templateId ? '内建模板 `' + value.templateId + '` / ' + value.viewport + ' · ' + value.filename + ' · ' + value.bytes + ' bytes' : '自定义界面/调度规格') + ' · errors：' + value.errors + ' · warnings：' + value.warnings, '']
  const ai = value.checks?.aiNative
  const gd = value.checks?.genericDesign
  lines.push('## 1. AI-native 启发式审计（19 条规则）', '', '- `' + (ai?.verdict ?? '?') + '` · ' + (ai?.score ?? '?') + ' 分 · errors ' + (ai?.errors ?? '?') + ' · warnings ' + (ai?.warnings ?? '?'))
  for (const f of ai?.findings ?? []) lines.push('- **' + f.severity + ' · `' + f.ruleId + '` ' + f.title + '**（`' + f.where + '`）：' + f.actual + ' → ' + f.fix)
  if ((ai?.findings ?? []).length === 0) lines.push('- 未命中问题（启发式规则全部通过）。')
  lines.push('', '## 2. 通用 design_validate（确定性规则）', '')
  if (gd === null || gd === undefined) lines.push('- 本次未提供界面 markup/css，仅校验调度规格（跳过通用界面验收）。')
  else {
    lines.push('- `' + gd.verdict + '` · ' + gd.score + ' 分 · errors ' + gd.errors + ' · warnings ' + gd.warnings + ' · checks ' + String(gd.checks ?? '?') + ' · manual ' + String(gd.manualCount ?? '?'))
    for (const f of gd.findings ?? []) lines.push('- **' + f.severity + ' · `' + f.ruleId + '`**（`' + f.where + '`）：期望 ' + f.expected + '；实际 ' + f.actual + ' → ' + f.fix)
    if ((gd.findings ?? []).length === 0) lines.push('- 未命中问题（字号 ≥12px、4px 间距、硬编码颜色、对比度与标记规则等全部通过）。')
  }
  if (value.saved === true && value.prototype) lines.push('', '## 3. 已保存原型', '', '- `' + String(value.prototype.designId ?? '') + '` · 修订 r' + String(value.prototype.revision ?? '?') + ' · `' + String(value.prototype.previewUrl ?? '') + '`', '- 保存摘要：' + String(value.prototype.filename ?? '') + ' · ' + String(value.prototype.bytes ?? '') + ' bytes · 自动审计 ' + String(value.prototype.audit?.verdict ?? '?'))
  if (value.saveError) lines.push('', '## 保存失败', '', '- ' + String(value.saveError))
  lines.push('', '## 下一步', '', '- `design_ai_native({ action: "save-prototype", templateId, viewport, projectPath? })`：保存到项目原型修订库（save-prototype 自动审计）；`design_gate({ action: "qa", checks, evidence })` 与 `design_evidence` 做最终 QA/证据。', '', '> ' + String(value.boundary || ''))
  return lines.join('\n')
}
