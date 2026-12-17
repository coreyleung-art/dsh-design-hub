import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  USER_FEEDBACK_ACTIONS, USER_FEEDBACK_DECISIONS, userFeedbackProfile, listUserFeedback, listUserFeedbackPrinciples,
  listUserFeedbackPatterns, getUserFeedbackPattern, getUserFeedbackSpecs, getUserFeedbackContracts,
  listUserFeedbackTemplates, getUserFeedbackTemplate, createUserFeedbackScaffold, getUserFeedbackChecklist,
  validateUserFeedbackCatalog, auditUserFeedback, verifyUserFeedback, runUserFeedback, renderUserFeedbackResult,
} from '../lib/user-feedback.js'
import {
  USER_FEEDBACK_PACK_VERSION, USER_FEEDBACK_PHASE, FEEDBACK_SOURCES, FEEDBACK_PRINCIPLES, FEEDBACK_PATTERNS,
  FEEDBACK_TEMPLATE_META, FEEDBACK_PLANNED_TEMPLATES, FEEDBACK_CHECKLIST, FEEDBACK_STATES, FEEDBACK_TRANSITIONS,
  FEEDBACK_RELATIONS, FEEDBACK_ROLES, resolveFeedbackSources,
} from '../lib/user-feedback-data.js'
import { FEEDBACK_SPECS } from '../lib/user-feedback-specs.js'
import { USER_FEEDBACK_CONTRACTS } from '../lib/user-feedback-contracts.js'
import { USER_FEEDBACK_AUDIT_RULES } from '../lib/user-feedback-audit.js'
import { DESIGN_SKILLS, DESIGN_PROMPT_SECTION, USER_FEEDBACK_SKILL_NAME } from '../lib/skill.js'
import { buildDesignEntryManifest, buildDesignEntry, renderEntry } from '../lib/entry.js'
import { describeDesignHubTools, __internals } from '../index.js'
import { PLUGIN_REGISTRY } from '../lib/plugin-registry.js'
import { getPrototype } from '../lib/prototype.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let checks = 0
function check(name, value) { checks += 1; if (!value) throw new Error('failed: ' + name) }
const P0_IDS = ['feedback-entry', 'feedback-bug-form', 'feedback-feature-form', 'feedback-context-evidence', 'feedback-screenshot-attachments', 'feedback-my-feedback', 'feedback-admin-triage']

// 1. catalog integrity & confirmed decisions
const valid = validateUserFeedbackCatalog()
check('catalog validates', valid.valid === true && valid.errors.length === 0)
check('catalog counts', valid.counts.principles === 12 && valid.counts.patterns === 12 && valid.counts.templates === 12 && valid.counts.planned === 0 && valid.counts.specs === 12 && valid.counts.auditRules === 30 && valid.counts.checklist === 22)
check('sources 10 unique https official', FEEDBACK_SOURCES.length === 10 && new Set(FEEDBACK_SOURCES.map((s) => s.url)).size === 10 && FEEDBACK_SOURCES.every((s) => s.url.startsWith('https://') && s.title && s.org && s.note))
check('sources include standards/user projects boundary', ['nng-feedback', 'govuk-feedback', 'wcag-status', 'wcag-errors', 'iso-10002', 'iso-10004', 'github-issue-forms', 'fider', 'canny'].every((id) => FEEDBACK_SOURCES.some((s) => s.id === id)))
check('decisions name', USER_FEEDBACK_DECISIONS.name.includes('design_user_feedback') && USER_FEEDBACK_DECISIONS.name.includes('design-user-feedback'))
check('decisions keep P2', USER_FEEDBACK_DECISIONS.p2Scope.includes('保留 P2') && USER_FEEDBACK_DECISIONS.p2Scope.includes('v2.48.0 交付'))
check('decisions four states + labels', USER_FEEDBACK_DECISIONS.statusModel.includes('四态') && USER_FEEDBACK_DECISIONS.statusModel.includes('bug/feature'))
check('decisions AI/voice boundary', USER_FEEDBACK_DECISIONS.aiVoice.includes('独立立项') && USER_FEEDBACK_DECISIONS.aiVoice.includes('仅作为反馈采集'))
check('decisions contracts-only & independent templates', USER_FEEDBACK_DECISIONS.origin.includes('只吸收契约与不变量') && USER_FEEDBACK_DECISIONS.origin.includes('独立原创'))
const profile = userFeedbackProfile()
check('profile version/tool/skill', profile.tool === 'design_user_feedback' && profile.skill === 'design-user-feedback' && profile.version === USER_FEEDBACK_PACK_VERSION && profile.phase === USER_FEEDBACK_PHASE)
check('profile counts', profile.counts.principles === 12 && profile.counts.patterns === 12 && profile.counts.patternPhases.P0 === 7 && profile.counts.patternPhases.P1 === 4 && profile.counts.patternPhases.P2 === 1 && profile.counts.availableTemplates === 12 && profile.counts.availableScaffolds === 24 && profile.counts.plannedTemplates === 0 && profile.counts.auditRules === 30 && profile.counts.checklist === 22)
check('profile roadmap keeps P1/P2', profile.roadmap.P1.status.includes('available in v2.47.0') && profile.roadmap.P2.status.includes('available in v2.48.0') && profile.roadmap.P2.status.includes('AGPL'))
check('profile boundary not SDK', profile.boundary.includes('不是生产 SDK') && profile.boundary.includes('Compliance') === false && profile.boundary.includes('合规认证'))
check('list action', listUserFeedback().ok === true && listUserFeedback().action === 'list')
check('actions 13', USER_FEEDBACK_ACTIONS.length === 13 && ['specs', 'contracts', 'verify', 'save-prototype', 'audit'].every((a) => USER_FEEDBACK_ACTIONS.includes(a)))

// 2. principles
check('principles structure', FEEDBACK_PRINCIPLES.length === 12 && FEEDBACK_PRINCIPLES.every((p) => p.id && p.name && p.summary && p.do.length >= 2 && p.dont.length >= 2 && p.designQuestions.length >= 1 && p.sources.length >= 1))
check('principles ids unique & sources resolve', new Set(FEEDBACK_PRINCIPLES.map((p) => p.id)).size === 12 && FEEDBACK_PRINCIPLES.every((p) => resolveFeedbackSources(p.sources).every((s) => s.url)))
check('principles key ids', ['low-friction', 'clarity-boundary', 'minimum-required', 'draft-safety', 'confirm-before-send', 'privacy-by-default', 'evidence-over-description', 'traceable-closed-loop', 'merge-with-transparency', 'human-accountable-ai', 'accessible-inclusive', 'measurable-learning'].every((id) => FEEDBACK_PRINCIPLES.some((p) => p.id === id)))
check('privacy principle never input value', FEEDBACK_PRINCIPLES.find((p) => p.id === 'privacy-by-default').dont.join(' ').includes('输入值'))
check('AI principle human-accountability + separate voice module', FEEDBACK_PRINCIPLES.find((p) => p.id === 'human-accountable-ai').dont.join(' ').includes('语音交互设计另行独立立项') && FEEDBACK_PRINCIPLES.find((p) => p.id === 'human-accountable-ai').do.join(' ').includes('应用/丢掉'))
check('clarity boundary not complaint', FEEDBACK_PRINCIPLES.find((p) => p.id === 'clarity-boundary').summary.includes('不是即时人工客服'))
check('merge transparency regression & appId', FEEDBACK_PRINCIPLES.find((p) => p.id === 'merge-with-transparency').do.join(' ').includes('regression_of') && FEEDBACK_PRINCIPLES.find((p) => p.id === 'merge-with-transparency').summary.includes('appId'))
check('list principles filters', listUserFeedbackPrinciples({ category: 'privacy' }).total === 1 && listUserFeedbackPrinciples({ query: 'WCAG' }).total >= 1)

// 3. patterns
check('patterns 12 & unique', FEEDBACK_PATTERNS.length === 12 && new Set(FEEDBACK_PATTERNS.map((p) => p.id)).size === 12)
check('patterns phase distribution', FEEDBACK_PATTERNS.filter((p) => p.phase === 'P0').length === 7 && FEEDBACK_PATTERNS.filter((p) => p.phase === 'P1').length === 4 && FEEDBACK_PATTERNS.filter((p) => p.phase === 'P2').length === 1)
check('patterns complete shape', FEEDBACK_PATTERNS.every((p) => p.summary && p.whenToUse.length >= 1 && p.anatomy.length >= 3 && p.states.length >= 4 && p.a11y.length >= 2 && p.antiPatterns.length >= 2 && p.metrics.length >= 2 && p.relatedPrinciples.length >= 1 && p.sources.length >= 1))
check('patterns principles & sources resolve', FEEDBACK_PATTERNS.every((p) => p.relatedPrinciples.every((id) => FEEDBACK_PRINCIPLES.some((x) => x.id === id)) && p.sources.every((id) => FEEDBACK_SOURCES.some((s) => s.id === id))))
check('P0 patterns map to available templates', FEEDBACK_PATTERNS.filter((p) => p.phase === 'P0').every((p) => FEEDBACK_TEMPLATE_META.some((t) => t.id === p.templateId)))
check('all 12 patterns map to available templates', FEEDBACK_PATTERNS.every((p) => FEEDBACK_TEMPLATE_META.some((t) => t.id === p.templateId)) && FEEDBACK_PATTERNS.filter((p) => p.phase === 'P2').every((p) => FEEDBACK_TEMPLATE_META.some((t) => t.id === p.templateId && t.phase === 'P2')))
check('P1 ai draft boundary voice + fallback', (() => { const p = FEEDBACK_PATTERNS.find((x) => x.id === 'feedback-ai-draft'); return p.phase === 'P1' && p.antiPatterns.join(' ').includes('通用语音交互') && p.name.includes('可选') && p.summary.includes('语音不可用可切文字') && p.a11y.length >= 3 })())
check('P1 outcome rating optional per-item + accuracy caveat', (() => { const p = FEEDBACK_PATTERNS.find((x) => x.id === 'feedback-outcome-rating'); return p.phase === 'P1' && p.anatomy.join(' ').includes('可选逐条') && p.metrics.join(' ').includes('已反馈') })())
check('P2 public board retained & original', (() => { const p = FEEDBACK_PATTERNS.find((x) => x.id === 'feedback-public-board'); return p.phase === 'P2' && p.summary.includes('原创') && p.summary.includes('AGPL') && p.antiPatterns.join(' ').includes('照抄 Fider') })())
check('patterns list & phase filters', listUserFeedbackPatterns().total === 12 && listUserFeedbackPatterns({ phase: 'P0' }).total === 7 && listUserFeedbackPatterns({ phase: 'P2' }).total === 1)
const patDemo = getUserFeedbackPattern('feedback-bug-form')
check('pattern detail P0', patDemo.ok && patDemo.pattern.id === 'feedback-bug-form' && patDemo.pattern.scaffoldReady === true && patDemo.template.available === true && patDemo.sources.length >= 1)
const patP1 = getUserFeedbackPattern('feedback-ai-draft')
check('pattern detail P1 available', patP1.ok && patP1.pattern.scaffoldReady === true && patP1.template.available === true && patP1.template.phase === 'P1' && patP1.note.includes('可用 scaffold'))
check('pattern detail P2 available & original', getUserFeedbackPattern('feedback-public-board').ok && getUserFeedbackPattern('feedback-public-board').pattern.scaffoldReady === true && getUserFeedbackPattern('feedback-public-board').template.phase === 'P2' && getUserFeedbackPattern('feedback-public-board').template.available === true)
check('pattern detail unknown', getUserFeedbackPattern('nope').ok === false && getUserFeedbackPattern('').ok === false)
check('pattern detail accepts template id', getUserFeedbackPattern('feedback-bug-form').pattern.id === 'feedback-bug-form')

// 4. states/specs/roles
check('states exactly four', FEEDBACK_STATES.length === 4 && FEEDBACK_STATES.map((s) => s.id).join(',') === 'open,processing,fixed,dropped')
check('state terminal flags', FEEDBACK_STATES.filter((s) => s.terminal).map((s) => s.id).join(',') === 'fixed,dropped')
check('type-specific labels', (() => { const m = Object.fromEntries(FEEDBACK_STATES.map((s) => [s.id, s.labels])); return m.open.bug === '待处理' && m.open.feature === '待评估' && m.processing.bug === '处理中' && m.processing.feature === '评估中' && m.fixed.bug === '已修复' && m.fixed.feature === '已上线' && m.dropped.bug === '不处理' && m.dropped.feature === '不采纳' })())
check('transitions use only four states', Object.entries(FEEDBACK_TRANSITIONS).every(([from, tos]) => FEEDBACK_STATES.some((s) => s.id === from) && tos.every((t) => FEEDBACK_STATES.some((s) => s.id === t))))
check('relations are not new states', FEEDBACK_RELATIONS.map((r) => r.field).join(',') === 'needs_info,duplicate_of,planned_release,regression_of' && FEEDBACK_RELATIONS.every((r) => !FEEDBACK_STATES.some((s) => s.id === r.field)))
check('roles five', FEEDBACK_ROLES.length === 5 && FEEDBACK_ROLES.some((r) => r.id === 'reporter') && FEEDBACK_ROLES.some((r) => r.id === 'ai-agent') && FEEDBACK_ROLES.some((r) => r.id === 'probe'))
check('reporter cannot modify status/others', FEEDBACK_ROLES.find((r) => r.id === 'reporter').cannot.join(' ').includes('不能改状态') && FEEDBACK_ROLES.find((r) => r.id === 'reporter').cannot.join(' ').includes('不传用户名'))
check('AI agent source + no global', FEEDBACK_ROLES.find((r) => r.id === 'ai-agent').cannot.join(' ').includes('不继承全局'))
check('specs 12 topics', FEEDBACK_SPECS.length === 12 && FEEDBACK_SPECS.every((s) => s.id && s.title && s.summary && s.rules.length >= 3))
check('specs topics include P0 and P1/P2', ['entry', 'form', 'context', 'screenshot', 'my-feedback', 'triage', 'accessibility', 'ai-voice', 'outcome', 'monitor', 'close-loop', 'board'].every((id) => FEEDBACK_SPECS.some((s) => s.id === id)))
check('form field specs required only minimal', (() => { const f = FEEDBACK_SPECS.find((s) => s.id === 'form').fields; return f.filter((x) => x.required && x.name.startsWith('bug.')).length === 1 && f.filter((x) => x.required && x.name.startsWith('feature.')).length === 2 })())
check('ai-voice spec separate voice module boundary', FEEDBACK_SPECS.find((s) => s.id === 'ai-voice').rules.join(' ').includes('design_voice_interaction') && FEEDBACK_SPECS.find((s) => s.id === 'ai-voice').summary.includes('可编辑草稿'))
check('ai-voice spec fallback & no auto', FEEDBACK_SPECS.find((s) => s.id === 'ai-voice').rules.join(' ').includes('ai_fallback') && FEEDBACK_SPECS.find((s) => s.id === 'ai-voice').antiPatterns.join(' ').includes('自动提交'))
check('context spec never reads input value', FEEDBACK_SPECS.find((s) => s.id === 'context').rules.join(' ').includes('绝不读取 input/textarea value') && FEEDBACK_SPECS.find((s) => s.id === 'context').rules.join(' ').includes('pointer-events:none'))
check('screenshot spec original+annotated', FEEDBACK_SPECS.find((s) => s.id === 'screenshot').rules.join(' ').includes('原图与标注图') && FEEDBACK_SPECS.find((s) => s.id === 'screenshot').rules.join(' ').includes('矩形、箭头、文字'))
check('specs states topic', getUserFeedbackSpecs({ topic: 'states' }).states.length === 4 && getUserFeedbackSpecs({ topic: 'states' }).relations.length === 4)
check('specs roles topic', getUserFeedbackSpecs({ topic: 'roles' }).roles.length === 5)
check('specs decisions topic', getUserFeedbackSpecs({ topic: 'decisions' }).decisions.name.includes('design_user_feedback'))
check('specs unknown topic', getUserFeedbackSpecs({ topic: 'nope' }).ok === false)
check('specs list & phase filters', getUserFeedbackSpecs().total === 12 && getUserFeedbackSpecs({ phase: 'P1' }).total === 4 && getUserFeedbackSpecs({ phase: 'P2' }).total === 1)
check('specs outcome caveat', FEEDBACK_SPECS.find((s) => s.id === 'outcome').summary.includes('不是真实准确率') && FEEDBACK_SPECS.find((s) => s.id === 'outcome').antiPatterns.join(' ').includes('真实准确率'))
check('specs monitor default thresholds & failclosed', FEEDBACK_SPECS.find((s) => s.id === 'monitor').rules.join(' ').includes('slow_api≥5') && FEEDBACK_SPECS.find((s) => s.id === 'monitor').rules.join(' ').includes('备份成功才删'))
check('specs board original & AGPL caveat', FEEDBACK_SPECS.find((s) => s.id === 'board').rules.join(' ').includes('AGPL-3.0') && FEEDBACK_SPECS.find((s) => s.id === 'board').rules.join(' ').includes('aria-pressed'))

// 5. contracts
const c = USER_FEEDBACK_CONTRACTS
check('contracts boundary not SDK', c.boundary.includes('不是生产 SDK') && c.boundary.includes('模板为 Design Hub 独立原创'))
check('contracts entities >= 7', c.entities.length === 7 && c.entities.some((e) => e.name === 'feedback_ticket') && c.entities.some((e) => e.name === 'feedback_event') && c.entities.some((e) => e.name === 'notification_outbox'))
check('contracts 12 error codes', c.errors.length === 12 && ['FB-1001', 'FB-1101', 'FB-1409', 'FB-1503', 'FB-1505', 'FB-NETWORK'].every((code) => c.errors.some((e) => e.code === code)))
check('contracts error retry flags', c.errors.find((e) => e.code === 'FB-1503').retryable === true && c.errors.find((e) => e.code === 'FB-1409').http === 409 && c.errors.find((e) => e.code === 'FB-NETWORK').retryable === true)
check('contracts 15 invariants', c.invariants.length === 15 && c.invariants.every((i) => i.id && i.title && i.rule))
check('contracts invariants no input values / fail closed / FORCE RLS', c.invariants.some((i) => i.rule.includes('input/textarea value')) && c.invariants.some((i) => i.rule.includes('fail-closed')) && c.invariants.some((i) => i.rule.includes('FORCE')))
check('contracts dedupe 3 layers', c.dedupe.layers.length === 3 && c.dedupe.layers[1].includes('open/processing') && c.dedupe.layers[2].includes('regression_of'))
check('contracts fingerprint includes appId & excludes message for probe', c.dedupe.fingerprint.join(' ').includes('appId 必须第一位') && c.dedupe.fingerprint.join(' ').includes('不含 message'))
check('contracts states four + labels', c.states.canonical.join(',') === 'open,processing,fixed,dropped' && c.states.labels.feature.fixed === '已上线')
check('contracts isolation checklist', c.isolationChecklist.length === 7 && c.isolationChecklist.join(' ').includes('SET LOCAL') && c.isolationChecklist.join(' ').includes('subject id'))
check('contracts monitor default rule thresholds', c.autoMonitor.probeRules.length === 5 && c.autoMonitor.probeRules.find((r) => r.rule === 'slow_api').slowMs === 3000 && c.autoMonitor.dailyScan.join(' ').includes('regression_of'))
check('contracts metrics accuracy caveat', c.metrics.find((m) => m.id === 'accuracy_reported').formula === '全部正确数 ÷ 已反馈数' && c.metrics.find((m) => m.id === 'accuracy_reported').caution.includes('不是真实准确率'))
check('contracts api outline', c.apiOutline.length >= 6 && c.apiOutline.join(' ').includes('Idempotency-Key') && c.apiOutline.join(' ').includes('if_version'))
check('contracts topic query', getUserFeedbackContracts({ topic: 'isolation' }).ok && getUserFeedbackContracts({ topic: 'isolation' }).isolationChecklist.length === 7)
check('contracts topic dedupe/errors', getUserFeedbackContracts({ topic: 'dedupe' }).dedupe.layers.length === 3 && getUserFeedbackContracts({ topic: 'errors' }).errors.length === 12)
check('contracts unknown topic', getUserFeedbackContracts({ topic: 'nope' }).ok === false)
check('contracts full', getUserFeedbackContracts().ok === true && getUserFeedbackContracts().contract.invariants.length === 15)

// 6. templates & scaffolds
check('template meta 12 & unique (P0+P1+P2)', FEEDBACK_TEMPLATE_META.length === 12 && new Set(FEEDBACK_TEMPLATE_META.map((t) => t.id)).size === 12 && FEEDBACK_TEMPLATE_META.filter((t) => t.phase === 'P0').length === 7 && FEEDBACK_TEMPLATE_META.filter((t) => t.phase === 'P1').length === 4 && FEEDBACK_TEMPLATE_META.filter((t) => t.phase === 'P2').length === 1 && FEEDBACK_TEMPLATE_META.every((t) => ['P0','P1','P2'].includes(t.phase) && t.origin === 'original-portable' && t.viewports.join(',') === 'desktop,mobile' && t.summary && t.license.includes('Design Hub original')))
check('no planned templates left', FEEDBACK_PLANNED_TEMPLATES.length === 0)
const tlist = listUserFeedbackTemplates()
check('templates list available 12 planned 0', tlist.ok && tlist.availableTotal === 12 && tlist.available.length === 12 && tlist.planned.length === 0 && tlist.scaffoldsReady === 24 && tlist.totalPatterns === 12 && tlist.totalGeneratedResult === 24)
check('templates list phase P1 4 / P2 1, planned 0', listUserFeedbackTemplates({ phase: 'P1' }).available.length === 4 && listUserFeedbackTemplates({ phase: 'P1' }).planned.length === 0 && listUserFeedbackTemplates({ phase: 'P2' }).available.length === 1 && listUserFeedbackTemplates({ phase: 'P2' }).planned.length === 0)
check('template detail available P0', getUserFeedbackTemplate('feedback-bug-form').ok && getUserFeedbackTemplate('feedback-bug-form').available === true && getUserFeedbackTemplate('feedback-bug-form').template.viewportCount === 2)
const p2Tpl = getUserFeedbackTemplate('feedback-public-board')
check('template detail P2 available', p2Tpl.ok && p2Tpl.available === true && p2Tpl.template.phase === 'P2' && p2Tpl.template.name.includes('Public Feedback Board'))
check('template detail unknown', getUserFeedbackTemplate('nope').ok === false)
const p2Scaffold = createUserFeedbackScaffold('feedback-public-board', 'desktop')
check('scaffold P2 available', p2Scaffold.ok === true && p2Scaffold.templateId === 'feedback-public-board' && p2Scaffold.html.includes('data-feedback-template="feedback-public-board"'))
check('scaffold unknown viewport error', createUserFeedbackScaffold('feedback-entry', 'tablet').ok === false && createUserFeedbackScaffold('feedback-entry', 'tablet').available.join(',') === 'desktop,mobile')
const generated = {}
for (const meta of FEEDBACK_TEMPLATE_META) {
  for (const vp of ['desktop', 'mobile']) {
    const s = createUserFeedbackScaffold(meta.id, vp)
    generated[meta.id + '/' + vp] = s
    check('scaffold ' + meta.id + '/' + vp, s.ok === true && s.templateId === meta.id && s.viewport === vp && s.html.startsWith('<!doctype html>') && s.html.includes('lang="zh-CN"') && s.html.includes('data-viewport="' + vp + '"') && s.html.includes('data-feedback-template="' + meta.id + '"') && s.bytes === Buffer.byteLength(s.html, 'utf8'))
    check('self-contained no external ' + meta.id + '/' + vp, !/(<script[^>]+\bsrc=|<link[^>]+rel="stylesheet"|@import\s+|https?:\/\/|\bfetch\s*\(|XMLHttpRequest|new WebSocket)/i.test(s.html))
    check('synthetic no storage ' + meta.id + '/' + vp, s.html.includes('不发送网络请求') && s.html.includes('不采集真实个人信息') && !/localStorage|sessionStorage|document\.cookie/.test(s.html))
    check('a11y baseline ' + meta.id + '/' + vp, s.html.includes(':focus-visible') && s.html.includes('prefers-reduced-motion') && s.html.includes('role="status"') && s.html.includes('aria-live="polite"') && s.html.includes('min-height:40px'))
    check('original boundary ' + meta.id + '/' + vp, s.html.includes('只吸收契约与不变量') && s.html.includes('通用语音交互设计另行独立立项') && !s.html.includes('ErrorFeedbackHost') && !s.html.includes('FeedbackHost.tsx') && !s.html.includes('activity-schedule'))
  }
}
check('generated 24 unique documents', Object.keys(generated).length === 24 && new Set(Object.values(generated).map((s) => s.html)).size === 24)
check('desktop/mobile differ structurally', FEEDBACK_TEMPLATE_META.every((m) => generated[m.id + '/desktop'].html !== generated[m.id + '/mobile'].html && generated[m.id + '/mobile'].html.includes('data-viewport="mobile"') && generated[m.id + '/desktop'].html.includes('data-viewport="desktop"')))
let scriptCount = 0
for (const [key, s] of Object.entries(generated)) {
  const scripts = [...s.html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1])
  check('script syntax ' + key, scripts.length === 1 && (() => { try { new Function(scripts[0]); return true } catch { return false } })())
  scriptCount += scripts.length
}
check('24 inline scripts', scriptCount === 24)
check('entry launcher draggable/keyboard/badge/safe-area', (() => { const h = generated['feedback-entry/desktop'].html; const m = generated['feedback-entry/mobile'].html; return h.includes('fb-launcher') && h.includes('aria-expanded') && h.includes('aria-label="问题反馈，2 条待处理"') && h.includes('pointermove') && h.includes('e.key===\'Escape\'') && h.includes('launcher.focus()') && m.includes('fb-drawer-mobile') && h.includes('草稿与附件不会因收起/切换而丢失') })())
check('bug form fields & validation & fallback copy', (() => { const h = generated['feedback-bug-form/desktop'].html; return h.includes('id="fb-bug-what"') && h.includes('id="fb-bug-steps"') && h.includes('id="fb-bug-expected"') && h.includes('maxlength="4000"') && h.includes('aria-describedby="fb-bug-what-hint fb-bug-what-error"') && h.includes('最少必填'.slice(0,2)) && h.includes('提交失败（模拟网络中断）') && h.includes('fb-bug-copy') && h.includes('已合并到同类问题') && h.includes('最多添加 5 个附件') })())
check('bug form failure keeps content & retry same idempotency wording', generated['feedback-bug-form/desktop'].html.includes('已保留你的内容') && generated['feedback-bug-form/desktop'].html.includes('复用同一幂等键'))
check('feature form fields/impact/labels', (() => { const h = generated['feedback-feature-form/desktop'].html; return h.includes('id="fb-feat-want"') && h.includes('id="fb-feat-workaround"') && h.includes('name="fb-feat-impact"') && h.includes('value="only_me"') && h.includes('value="team"') && h.includes('value="company"') && h.includes('id="fb-feat-benefit"') && h.includes('需求池') && h.includes('不承诺具体排期') })())
check('context page confirm choices & picker', (() => { const h = generated['feedback-context-evidence/desktop'].html; return h.includes('fb-ev-yes') && h.includes('fb-ev-no') && h.includes('fb-ev-pick') && h.includes('fb-ev-skip') && h.includes('data-ev-pick=') && h.includes('fb-ev-confirm-pick') && h.includes('Esc 取消') && h.includes('已移除全部自动上下文') })())
check('context never reads demo input value', (() => { const h = generated['feedback-context-evidence/desktop'].html; return h.includes('绝不读取你在这里输入的内容') && !h.includes('fb-ev-input.value') && h.includes('已去 query') && h.includes('fb-ev-context') && h.includes('全部移除上下文') })())
check('screenshot toolbar & gallery & attachments', (() => { const h = generated['feedback-screenshot-attachments/mobile'].html; return h.includes('fb-shot-tool-rect') && h.includes('fb-shot-tool-arrow') && h.includes('fb-shot-tool-text') && h.includes('data-color="#e8493a"') && h.includes('fb-shot-undo') && h.includes('fb-shot-clear') && h.includes('原图 + 标注图') && h.includes('fb-shot-text') && h.includes('敏感信息请遮挡') && h.includes('最多添加 5 个附件') && h.includes('上传失败（模拟网络中断）') && h.includes('主单若已提交不会回滚') })())
check('my feedback type-specific status labels & focus deep link', (() => { const h = generated['feedback-my-feedback/desktop'].html; return h.includes('待处理') && h.includes('待评估') && h.includes('已修复') && h.includes('已上线') && h.includes('不处理') && h.includes('不采纳') && h.includes('?focus=FB-2026-0042') && h.includes('已定位并高亮') && h.includes('处理说明') && h.includes('时间线') && h.includes('切换空态') && h.includes('切换加载失败') && h.includes('不是“没有反馈”') })())
check('my feedback only own token based no username filter', generated['feedback-my-feedback/desktop'].html.includes('只看你本人提交的反馈') && generated['feedback-my-feedback/desktop'].html.includes('前端不传用户名'))
check('admin triage tabs/stats/readonly/conflict/actions', (() => { const h = generated['feedback-admin-triage/desktop'].html; return h.includes('故障工单') && h.includes('需求池') && h.includes('fb-admin-readonly-toggle') && h.includes('feedback:manage') && h.includes('只读权限') && h.includes('409 FB-1409') && h.includes('fb-adm-conflict') && h.includes('标记为「') && h.includes('只展示合法下一状态') && h.includes('已加载最新版本') && h.includes('自动监察') && h.includes('occurrences=3') })())
check('admin triage next actions restricted', generated['feedback-admin-triage/desktop'].html.includes("next={open:['processing','fixed','dropped'],processing:['fixed','dropped','open'],fixed:['open','processing'],dropped:['open','processing']}"))

// 7. audit / verify
check('audit rules 30 unique', USER_FEEDBACK_AUDIT_RULES.length === 30 && new Set(USER_FEEDBACK_AUDIT_RULES.map((r) => r.id)).size === 30)
for (const meta of FEEDBACK_TEMPLATE_META) {
  for (const vp of ['desktop', 'mobile']) {
    const audit = auditUserFeedback({ templateId: meta.id, viewport: vp })
    const verified = verifyUserFeedback({ templateId: meta.id, viewport: vp })
    check('audit pass/100 ' + meta.id + '/' + vp, audit.ok === true && audit.action === 'audit' && audit.verdict === 'pass' && audit.score === 100 && audit.errors === 0 && audit.warnings === 0 && audit.passed === 30 && audit.total === 30 && audit.findings.length === 0 && audit.rules.length === 30)
    check('verify pass/100 ' + meta.id + '/' + vp, verified.ok === true && verified.action === 'verify' && verified.verdict === 'pass' && verified.score === 100 && verified.errors === 0 && verified.warnings === 0 && verified.templateId === meta.id && verified.viewport === vp && verified.filename === 'user-feedback-' + meta.id.replace(/^feedback-/, '') + '-' + vp + '.html' && verified.checks.userFeedback.verdict === 'pass' && verified.checks.userFeedback.score === 100 && verified.checks.genericDesign.verdict === 'pass' && verified.checks.genericDesign.score === 100 && verified.checks.genericDesign.checks > 0)
  }
}
const badAudit = auditUserFeedback({ markup: '<div><button></button><input id="x"><p>Hello</p></div>', css: 'body{color:red;font-size:10px}' })
check('audit custom bad markup fails', badAudit.ok && badAudit.verdict === 'fail' && badAudit.errors >= 5 && badAudit.score < 100 && badAudit.findings.some((f) => f.ruleId === 'entry.accessible-name') && badAudit.findings.some((f) => f.ruleId === 'form.label') && badAudit.findings.some((f) => f.ruleId === 'entry.boundary'))
check('audit empty input/fails cleanly', auditUserFeedback({}).ok === false && auditUserFeedback({ templateId: 'nope' }).ok === false && auditUserFeedback({ templateId: 'feedback-entry', markup: '<p>x</p>' }).ok === false)
check('audit unknown template fails', auditUserFeedback({ templateId: 'nope', viewport: 'desktop' }).ok === false)
check('audit custom boundary & a11y pass', (() => { const good = auditUserFeedback({ templateId: 'feedback-entry', viewport: 'desktop' }); return good.verdict === 'pass' && good.rules.some((r) => r.id === 'ai.human-confirm') && good.boundary.includes('启发式') && good.boundary.includes('认证') })())
const verifyBad = verifyUserFeedback({ markup: '<main><h1>Hello</h1></main>' })
check('verify custom bad fails', verifyBad.ok && verifyBad.verdict === 'fail' && verifyBad.errors >= 2 && verifyBad.checks.userFeedback.findings.length >= 2)
check('verify invalid inputs', verifyUserFeedback({}).ok === false && verifyUserFeedback({ templateId: 'nope' }).ok === false && verifyUserFeedback({ templateId: 'feedback-bug-form', markup: '<p>x</p>' }).ok === false && verifyUserFeedback({ templateId: 'nope' }).ok === false)
const verifyText = renderUserFeedbackResult(verifyUserFeedback({ templateId: 'feedback-bug-form', viewport: 'desktop' }))
check('verify render pass', verifyText.includes('pass · 100 分') && verifyText.includes('feedback-bug-form/desktop') && verifyText.includes('userFeedback audit') && verifyText.includes('generic design_validate') && verifyText.includes('组合自检'))
const auditText = renderUserFeedbackResult(auditUserFeedback({ templateId: 'feedback-entry', viewport: 'mobile' }))
check('audit render pass', auditText.includes('pass · 100 分') && auditText.includes('30/30') && auditText.includes('启发式'))
check('render error/list/patterns/specs/contracts/checklist/template/scaffold', renderUserFeedbackResult(runUserFeedback({ action: 'nope' })).includes('未知用户反馈动作') && renderUserFeedbackResult(listUserFeedback()).includes('design_user_feedback') && renderUserFeedbackResult(listUserFeedback()).includes('已确认决策') && renderUserFeedbackResult(listUserFeedbackPatterns()).includes('feedback-ai-draft') && renderUserFeedbackResult(getUserFeedbackSpecs({ topic: 'form' })).includes('想要什么') && renderUserFeedbackResult(getUserFeedbackContracts({ topic: 'errors' })).includes('FB-1409') && renderUserFeedbackResult(getUserFeedbackChecklist()).includes('验收清单') && renderUserFeedbackResult(getUserFeedbackTemplate('feedback-bug-form')).includes('可用：是') && renderUserFeedbackResult(runUserFeedback({ action: 'scaffold', templateId: 'feedback-entry', viewport: 'desktop' })).includes('原创自包含'))
check('checklist 22 & groups', FEEDBACK_CHECKLIST.length === 22 && getUserFeedbackChecklist({ group: 'privacy' }).total === 2 && getUserFeedbackChecklist({ phase: 'P2' }).total === 1 && getUserFeedbackChecklist({ query: '语音' }).total >= 1)

// 8. Host tool / save-prototype
const described = describeDesignHubTools({ get: () => undefined })
check('described 24 tools includes feedback', described.length === 24 && described.filter((t) => t.name === 'design_user_feedback').length === 1)
const toolDef = __internals.userFeedbackDefinition()
check('tool name/actions/schema', toolDef.name === 'design_user_feedback' && toolDef.parameters.properties.action.enum.length === 13 && toolDef.parameters.properties.action.enum.join(',') === USER_FEEDBACK_ACTIONS.join(',') && toolDef.parameters.additionalProperties === false && toolDef.parameters.properties.viewport.enum.join(',') === 'desktop,mobile' && toolDef.parameters.properties.save.type === 'boolean')
check('tool description boundary', toolDef.description.includes('12 原则') && toolDef.description.includes('P0 7') && toolDef.description.includes('只吸收契约与不变量') && toolDef.description.includes('通用语音交互另立项') && toolDef.description.includes('P2'))
const toolList = await toolDef.execute({ action: 'list' })
check('tool executes list', toolList.ok === true && toolList.action === 'list' && toolList.counts.availableScaffolds === 24 && toolList.decisions.name.includes('design_user_feedback'))
check('tool executes scaffold/verify/audit', (await toolDef.execute({ action: 'scaffold', templateId: 'feedback-bug-form', viewport: 'desktop' })).bytes > 10000 && (await toolDef.execute({ action: 'verify', templateId: 'feedback-bug-form', viewport: 'desktop' })).score === 100 && (await toolDef.execute({ action: 'audit', templateId: 'feedback-entry', viewport: 'mobile' })).score === 100)
const tmpVerifyProject = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-user-feedback-verify-'))
const noSaveTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-user-feedback-nosave-'))
const noSave = await toolDef.execute({ action: 'verify', templateId: 'feedback-entry', viewport: 'mobile', projectPath: noSaveTmp })
check('verify default save:false behaves as parameter kept out of pure function', (() => { try { const r = verifyUserFeedback({ templateId: 'feedback-entry', viewport: 'desktop', save: true }); return r.ok === true && r.saved === undefined } catch { return false } })())
// execute with save:false uses the Host wrapper; if `save` is absent no write. (The underlying pure verify also ignores save.)
const noSaveExec = await toolDef.execute({ action: 'verify', templateId: 'feedback-entry', viewport: 'mobile', projectPath: noSaveTmp, save: false })
check('verify save:false no project writes', noSaveExec.ok === true && noSaveExec.verdict === 'pass' && noSaveExec.saved === undefined && !fs.existsSync(path.join(noSaveTmp, '.design-hub')))
const savedVerify = await toolDef.execute({ action: 'verify', templateId: 'feedback-admin-triage', viewport: 'desktop', save: true, projectPath: tmpVerifyProject, title: '用户反馈处理台 · verify+save', note: 'verify save test' })
check('verify save:true saves builtin prototype', savedVerify.ok === true && savedVerify.action === 'verify' && savedVerify.saved === true && savedVerify.prototype.designId && savedVerify.prototype.revision === 1 && savedVerify.prototype.previewUrl.startsWith('/design-hub/prototype/html?project=') && savedVerify.prototype.audit.score === 100 && savedVerify.prototype.filename === 'user-feedback-admin-triage-desktop.html' && !JSON.stringify(savedVerify).includes('<!doctype html>'))
check('verify save persisted', (() => { const p = getPrototype(tmpVerifyProject, savedVerify.prototype.designId, 1, 'default'); return p.ok === true && p.revision.html.includes('fb-admin-readonly-toggle') && p.revision.title === '用户反馈处理台 · verify+save' && p.revision.note === 'verify save test' })())
const directSave = await toolDef.execute({ action: 'save-prototype', templateId: 'feedback-bug-form', viewport: 'mobile', projectPath: tmpVerifyProject, name: 'fb-bug-mobile' })
check('save-prototype direct saves', directSave.ok === true && directSave.action === 'save-prototype' && directSave.designId && directSave.revision === 1 && directSave.audit.verdict === 'pass' && directSave.audit.score === 100 && directSave.filename === 'user-feedback-bug-form-mobile.html' && directSave.previewUrl.includes('/design-hub/prototype/html'))
check('save-prototype unknown rejected', (await toolDef.execute({ action: 'save-prototype', templateId: 'nope', viewport: 'desktop', projectPath: tmpVerifyProject })).ok === false)
const customSave = await toolDef.execute({ action: 'verify', markup: '<form><label for="a">示例</label><input id="a"></form>', save: true, projectPath: tmpVerifyProject })
check('verify custom markup save:true not saved', customSave.ok === true && customSave.saved === false && customSave.saveError.includes('仅支持 templateId'))
fs.rmSync(tmpVerifyProject, { recursive: true, force: true })
fs.rmSync(noSaveTmp, { recursive: true, force: true })
fs.rmSync(noSaveTmp, { recursive: true, force: true })
check('temp dirs cleaned', !fs.existsSync(tmpVerifyProject) && !fs.existsSync(noSaveTmp))

// 9. entry / skill / registry / MCP
const manifest = buildDesignEntryManifest()
check('entry counts 24 tools / 13 skills', manifest.counts.tools === 24 && manifest.tools.length === 24 && manifest.counts.skills === 14 && manifest.skills.length === 14)
check('entry feedback counts', manifest.counts.userFeedbackPrinciples === 12 && manifest.counts.userFeedbackPatterns === 12 && manifest.counts.userFeedbackAvailableTemplates === 12 && manifest.counts.userFeedbackScaffolds === 24 && manifest.counts.userFeedbackAuditRules === 30 && manifest.counts.userFeedbackChecklist === 22)
check('entry feedback module lists', manifest.modules.userFeedback.principles.length === 12 && manifest.modules.userFeedback.patterns.length === 12 && manifest.modules.userFeedback.templates.length === 12 && manifest.modules.userFeedback.planned.length === 0 && manifest.modules.userFeedback.decisions.name.includes('design_user_feedback'))
check('entry tool guide includes feedback', manifest.tools.some((t) => t.name === 'design_user_feedback' && t.actions.includes('contracts') && t.actions.includes('save-prototype')) && manifest.skills.some((s) => s.id === 'design-user-feedback'))
check('entry route user feedback', manifest.routes.some((r) => r.id === 'user-feedback' && r.tools.includes('design_user_feedback') && r.keywords.includes('用户反馈')) && manifest.workflows.some((w) => w.id === 'user-feedback'))
check('entry guardrail feedback origin boundary', manifest.guardrails.some((g) => g.includes('用户反馈模块边界') && g.includes('只吸收') && g.includes('独立立项') && g.includes('P2')))
check('entry commands user feedback', manifest.commands.join('\n').includes('design-hub user-feedback action=list') && manifest.commands.join('\n').includes('仅 Host 工具名单（24 个）') && manifest.commands.join('\n').includes('仅技能名单（14 个）'))
const overview = renderEntry(buildDesignEntry({}))
check('entry overview 24/13 + feedback', overview.includes('24 个工具') && overview.includes('14 个技能') && overview.includes('用户反馈与闭环') && overview.includes('feedback-bug-form'))
check('entry tools section feedback', renderEntry(buildDesignEntry({ section: 'tools' })).includes('design_user_feedback'))
check('entry modules section user feedback', renderEntry(buildDesignEntry({ section: 'modules' })).includes('## 用户反馈与闭环') && renderEntry(buildDesignEntry({ section: 'modules' })).includes('feedback-public-board'))
check('entry goal route feedback', (() => { const r = buildDesignEntry({ goal: '设计一个用户反馈功能' }); return r.goalMatches.length > 0 && r.goalMatches[0].id === 'user-feedback' && r.goalMatches[0].tools.includes('design_user_feedback') })())
check('entry goal render feedback', renderEntry(buildDesignEntry({ goal: '设计一个用户反馈功能' })).includes('用户反馈与闭环模块'))
check('skill 13 includes feedback', DESIGN_SKILLS.length === 14 && DESIGN_SKILLS.some((s) => s.name === USER_FEEDBACK_SKILL_NAME) && DESIGN_SKILLS.find((s) => s.name === USER_FEEDBACK_SKILL_NAME).content.includes('保留 P2') && DESIGN_SKILLS.find((s) => s.name === USER_FEEDBACK_SKILL_NAME).content.includes('通用语音交互设计另行独立立项') && DESIGN_SKILLS.find((s) => s.name === USER_FEEDBACK_SKILL_NAME).content.includes('只吸收契约与不变量'))
check('prompt includes feedback', DESIGN_PROMPT_SECTION.text.includes('design_user_feedback') && DESIGN_PROMPT_SECTION.text.includes('24 个工具索引') && DESIGN_PROMPT_SECTION.text.includes('14 个技能'))
const designHubRecord = PLUGIN_REGISTRY.find((r) => r.id === 'design-hub')
check('registry 24 tools / 13 skills', designHubRecord.tools.length === 24 && designHubRecord.tools.includes('design_user_feedback') && designHubRecord.skills.length === 14 && designHubRecord.skills.includes('design-user-feedback') && designHubRecord.version === '2.49.0')
check('registry capabilities include user feedback', designHubRecord.capabilities.includes('user-feedback-audit') && designHubRecord.capabilities.includes('user-feedback-prototype-save'))
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
check('package version 2.49.0 & files include feedback modules/skill/docs', pkg.version === '2.49.0' && ['lib/user-feedback.js', 'lib/user-feedback-audit.js', 'lib/user-feedback-templates.js', 'skills/*.md', 'docs/*.md'].every((f) => pkg.files.includes(f)))

// 10. Phase 2 P1: four new original templates & their guardrails
const P1_IDS = ['feedback-ai-draft', 'feedback-outcome-rating', 'feedback-ops-insights', 'feedback-close-loop']
const P2_IDS = ['feedback-public-board']
check('P1 templates available & scaffoldReady', P1_IDS.every((id) => FEEDBACK_TEMPLATE_META.some((t) => t.id === id && t.phase === 'P1') && getUserFeedbackTemplate(id).ok === true && getUserFeedbackTemplate(id).available === true && listUserFeedbackPatterns({ query: id }).patterns.length === 1))
check('P1 templates generate both viewports', P1_IDS.every((id) => ['desktop', 'mobile'].every((vp) => { const b = createUserFeedbackScaffold(id, vp); return b.ok === true && b.html.includes('data-feedback-template="' + id + '"') && b.html.includes('data-viewport="' + vp + '"') })))
check('P1 templates all verify pass / 100', P1_IDS.every((id) => ['desktop', 'mobile'].every((vp) => { const v = verifyUserFeedback({ templateId: id, viewport: vp }); return v.ok && v.verdict === 'pass' && v.score === 100 && v.checks.userFeedback.score === 100 && v.checks.genericDesign.score === 100 })))
check('new audit rules present', ['ai.draft-editable', 'ai.voice-fallback', 'outcome.tri-state', 'outcome.per-item-optional', 'monitor.ops-signals', 'loop.verify-options'].every((id) => USER_FEEDBACK_AUDIT_RULES.some((r) => r.id === id)))
const aiDraftHtml = generated['feedback-ai-draft/desktop'].html
check('AI draft editable + rule fallback labels', aiDraftHtml.includes('可编辑草稿') && aiDraftHtml.includes('规则草稿（ai_fallback=true）') && aiDraftHtml.includes('AI 草稿') && aiDraftHtml.includes('应用草稿') && aiDraftHtml.includes('丢掉') && aiDraftHtml.includes('尚未落库') && aiDraftHtml.includes('只有你核对后点击“提交反馈”才建单'))
check('AI draft never auto-submit & human confirm wording', aiDraftHtml.includes('永不自动提交') && aiDraftHtml.includes('请人工确认后点击提交反馈') && aiDraftHtml.includes('尚未提交；点击下方“提交反馈”才会建单') && aiDraftHtml.includes('单号 FB-2026-0051'))
check('AI draft voice capture boundary & fallback', aiDraftHtml.includes('按住说话（演示）') && aiDraftHtml.includes('静音（只看文字，不播放语音）') && aiDraftHtml.includes('打断播报') && aiDraftHtml.includes('重开') && aiDraftHtml.includes('改用文字反馈') && aiDraftHtml.includes('通用语音交互设计另行独立立项') && aiDraftHtml.includes('永不自动提交') && aiDraftHtml.includes('用转写生成草稿'))
check('AI draft voice failure is honest', aiDraftHtml.includes('语音网关暂不可用') && aiDraftHtml.includes('没有假装在听') && aiDraftHtml.includes('文字反馈不受影响'))
const outcomeHtml = generated['feedback-outcome-rating/desktop'].html
check('outcome tri-state & skip & optional per-item', outcomeHtml.includes('全部正确') && outcomeHtml.includes('部分错误') && outcomeHtml.includes('完全错误') && outcomeHtml.includes('跳过，暂不评价') && outcomeHtml.includes('逐条错误标记') && outcomeHtml.includes('可选增强') && outcomeHtml.includes('漏识别') && outcomeHtml.includes('多识别') && outcomeHtml.includes('备注'))
check('outcome metric caveats & low sample', outcomeHtml.includes('不是真实准确率') && outcomeHtml.includes('全部正确数 ÷ 已反馈数') && outcomeHtml.includes('66 ÷ 96 = 68.8%') && outcomeHtml.includes('反馈率 = 96 ÷ 240') && outcomeHtml.includes('n&lt;5') && outcomeHtml.includes('自由文本关键词近似分类'))
const opsHtml = generated['feedback-ops-insights/desktop'].html
check('ops metrics rules heartbeats backup failclosed', opsHtml.includes('js_error') && opsHtml.includes('http_5xx') && opsHtml.includes('http_403') && opsHtml.includes('slow_api') && opsHtml.includes('auth_401') && opsHtml.includes('≥3000ms') && opsHtml.includes('心跳') && opsHtml.includes('备份') && opsHtml.includes('失败保留数据') && opsHtml.includes('fail-closed') && opsHtml.includes('180 天') && opsHtml.includes('分批≤500'))
check('ops readonly/admin permission & manual confirm', opsHtml.includes('只读视角') && opsHtml.includes('feedback:manage') && opsHtml.includes('立即巡检（管理员）') && opsHtml.includes('执行每日扫描（管理员）') && opsHtml.includes('仅本地演示') && opsHtml.includes('window.confirm'))
check('ops metric origin caveat & low-volume', opsHtml.includes('从 created_at 起算') && opsHtml.includes('口径仍需业务确认') && opsHtml.includes('正确÷已反馈，非真实准确率') && opsHtml.includes('不是唯一优先级'))
const closeHtml = generated['feedback-close-loop/desktop'].html
check('close loop verify options & optional CSAT', closeHtml.includes('已解决') && closeHtml.includes('还没解决') && closeHtml.includes('不确定') && closeHtml.includes('CSAT') && closeHtml.includes('跳过评分') && closeHtml.includes('稍后处理') && closeHtml.includes('不强制评分'))
check('close loop reopen & regression audit trail', closeHtml.includes('重新打开并补充') && closeHtml.includes('FB-2026-0052') && closeHtml.includes('回归关联 FB-2026-0042') && closeHtml.includes('保留审计') && closeHtml.includes('通知失败不影响状态'))
check('close loop notification preferences opt-out', closeHtml.includes('保存通知偏好') && closeHtml.includes('退出修复回访') && closeHtml.includes('不预勾选营销/研究同意') && closeHtml.includes('回收率 32%') && closeHtml.includes('CSAT 84%'))
check('close loop no forced rating & data synthetic', closeHtml.includes('可跳过，不会反复追问') && closeHtml.includes('可以稍后回来验证') && closeHtml.includes('合成汇总'))

// 11. Phase 3 P2: original public feedback board
check('P2 board template available & both viewports verify 100', P2_IDS.every((id) => FEEDBACK_TEMPLATE_META.some((t) => t.id === id && t.phase === 'P2')) && createUserFeedbackScaffold('feedback-public-board', 'desktop').ok && createUserFeedbackScaffold('feedback-public-board', 'mobile').ok && ['desktop', 'mobile'].every((vp) => { const v = verifyUserFeedback({ templateId: 'feedback-public-board', viewport: vp }); return v.ok && v.verdict === 'pass' && v.score === 100 && v.checks.userFeedback.score === 100 && v.checks.genericDesign.score === 100 && v.checks.userFeedback.rules.length === 30 }))
check('P2 board new audit rules present', ['board.similar-search', 'board.vote-accessible', 'board.merge-transparent', 'board.privacy-roadmap'].every((id) => USER_FEEDBACK_AUDIT_RULES.some((r) => r.id === id)))
const boardHtml = generated['feedback-public-board/desktop'].html
check('board search / similar / vote / supplement / still new', boardHtml.includes('查重结果（相似反馈）') && boardHtml.includes('已有类似反馈') && boardHtml.includes('去投票') && boardHtml.includes('补充我的场景') && boardHtml.includes('仍然新建') && boardHtml.includes('活动列表按客户分组折叠') && boardHtml.includes('已有 28 人支持'))
check('board accessible votes & filter controls', boardHtml.includes('data-board-vote="70"') && boardHtml.includes('aria-pressed="false"') && boardHtml.includes('aria-pressed="true"') && boardHtml.includes('投票支持 · 28') && boardHtml.includes('已投票 · ') && boardHtml.includes('票数已计入') && boardHtml.includes('data-board-filter="all"') && boardHtml.includes('data-board-filter="merged"') && boardHtml.includes('人支持'))
check('board merge transparency', boardHtml.includes('合并透明') && boardHtml.includes('FB-2026-0072 → FB-2026-0070') && boardHtml.includes('原帖只读保留审计') && boardHtml.includes('票数/支持者已转移并计入主帖') && boardHtml.includes('已告知关注者') && boardHtml.includes('不做无说明删除'))
check('board roadmap & changelog', boardHtml.includes('路线图（Roadmap）') && boardHtml.includes('未计划 / 待评估') && boardHtml.includes('计划中 / 进行中') && boardHtml.includes('不采纳 / 已关闭') && boardHtml.includes('更新日志') && boardHtml.includes('2026-12-16') && boardHtml.includes('通知投票者/关注者'))
check('board privacy / anonymity / anti-brush / vote visibility', boardHtml.includes('匿名 / 实名') && boardHtml.includes('防刷票') && boardHtml.includes('账号权重') && boardHtml.includes('隐藏票数') && boardHtml.includes('显示票数') && boardHtml.includes('不公开姓名、邮箱、公司名') && boardHtml.includes('不诱导五星好评'))
check('board original no AGPL copy', boardHtml.includes('独立原创') && boardHtml.includes('不复制 Fider（AGPL-3.0）') && !/https?:\/\//.test(boardHtml) && !boardHtml.includes('fider.ui') && !boardHtml.includes('fider.js'))
check('board local interactive scope & draft safety', boardHtml.includes('fb-board-search') && boardHtml.includes('fb-board-check') && boardHtml.includes('fb-board-compose') && boardHtml.includes('fb-board-publish') && boardHtml.includes('fb-board-error') && boardHtml.includes('role="alert"') && boardHtml.includes('fb-board-status') && boardHtml.includes('role="status"') && boardHtml.includes('fb-board-refresh') && boardHtml.includes('frame 演示') === false)
check('board no storage/network & local vote state', boardHtml.includes("votes={'70':28,'42':14,'71':6}") && boardHtml.includes('voted[id]') && boardHtml.includes('aria-pressed') && !/localStorage|sessionStorage|document\.cookie|\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(boardHtml))
check('board compose validation & local publish text', boardHtml.includes('请至少写 4 个字的标题') && boardHtml.includes('aria-invalid') && boardHtml.includes('已发布到反馈板（本地演示）') && boardHtml.includes('未落库') && boardHtml.includes('仍然新建') && boardHtml.includes('取消'))

console.log('design-hub user feedback: ' + checks + ' checks passed')
