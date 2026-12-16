import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import {
  AI_NATIVE_ACTIONS, aiNativeProfile, validateAiNativeCatalog, listAiNative, listAiNativePrinciples,
  listAiNativePatterns, getAiNativePattern, getAiNativeScheduling, listAiNativeTemplates,
  getAiNativeTemplate, createAiNativeScaffold, getAiNativeChecklist, verifyAiNative, runAiNative, renderAiNativeResult,
} from '../lib/ai-native.js'
import {
  AI_NATIVE_SOURCES, AI_NATIVE_PRINCIPLES, AI_NATIVE_PATTERNS, AI_NATIVE_SCHEDULING,
  AI_NATIVE_CHECKLIST, AI_NATIVE_TEMPLATE_META, AI_NATIVE_UPSTREAM_TEMPLATES,
} from '../lib/ai-native-data.js'
import { DESIGN_SKILLS, DESIGN_PROMPT_SECTION, AI_NATIVE_SKILL_NAME } from '../lib/skill.js'
import { buildDesignEntryManifest, buildDesignEntry, renderEntry } from '../lib/entry.js'
import { describeDesignHubTools, __internals } from '../index.js'
import { PLUGIN_REGISTRY } from '../lib/plugin-registry.js'
import { getPrototype } from '../lib/prototype.js'
import { auditAiNative, AI_NATIVE_AUDIT_RULES } from '../lib/ai-native-audit.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let checks = 0
function check(name, value) { checks += 1; if (!value) throw new Error('failed: ' + name) }
const textOf = (value) => renderAiNativeResult(value)

// 1. catalog integrity
const v = validateAiNativeCatalog()
check('catalog validates', v.ok && v.errors.length === 0)
check('catalog counts', v.counts.sources === 11 && v.counts.principles === 11 && v.counts.patterns === 8 && v.counts.originalTemplates === 8 && v.counts.upstreamSnapshots === 2 && v.counts.viewports === 2 && v.counts.scaffolds === 16 && v.counts.schedulingPatterns === 10 && v.counts.schedulingLayers === 4 && v.counts.checklist === 16)
check('profile scope & boundary', aiNativeProfile().scope.includes('AI-native') && aiNativeProfile().boundary.includes('不是任何厂商认证') && aiNativeProfile().boundary.includes('原创本地演示'))
check('sources unique https', new Set(AI_NATIVE_SOURCES.map((s) => s.url)).size === AI_NATIVE_SOURCES.length && AI_NATIVE_SOURCES.every((s) => s.url.startsWith('https://') && s.title && s.org && s.kind))
check('official guideline sources present', ['apple-hig-genai', 'apple-hig-ml', 'google-pair', 'ms-hax-playbook', 'shadcn-ai-elements', 'openai-apps-sdk-ui', 'mcp-apps', 'mcp-spec-tasks', 'ag-ui', 'a2a', 'vercel-ai-elements'].every((id) => AI_NATIVE_SOURCES.some((s) => s.id === id)))
check('principles have do/dont/questions/sources', AI_NATIVE_PRINCIPLES.length === 11 && AI_NATIVE_PRINCIPLES.every((p) => p.do.length >= 2 && p.dont.length >= 2 && p.designQuestions.length >= 1 && p.sources.length >= 1))
check('patterns have anatomy/states/a11y/anti/metrics/principles', AI_NATIVE_PATTERNS.length === 8 && AI_NATIVE_PATTERNS.every((p) => p.whenToUse.length >= 2 && p.anatomy.length >= 4 && p.states.length >= 5 && p.a11y.length >= 3 && p.antiPatterns.length >= 3 && p.metrics.length >= 3 && p.relatedPrinciples.length >= 2))

// 2. list & principles
const list = runAiNative({ action: 'list' })
check('list default ok', list.ok && list.action === 'list' && list.profile.counts.scaffolds === 16 && list.profile.counts.auditRules === 19 && list.principles.length === 11 && list.patterns.length === 8 && list.templates.length === 8 && list.upstream.length === 2 && list.next.length >= 7)
const principles = runAiNative({ action: 'principles' })
check('principles all', principles.ok && principles.count === 11 && principles.total === 11 && principles.principles.every((p) => p.sources.every((s) => s.url && s.org)))
check('principles category filter', runAiNative({ action: 'principles', category: 'trust' }).principles.every((p) => p.category === 'trust') && runAiNative({ action: 'principles', category: 'trust' }).count >= 2)
check('principles query filter', runAiNative({ action: 'principles', query: '撤销' }).principles.some((p) => p.id === 'human-agency'))
check('principles unknown category error', runAiNative({ action: 'principles', category: 'nope' }).ok === false && Array.isArray(runAiNative({ action: 'principles', category: 'nope' }).available))
check('consequence confirmation principle', AI_NATIVE_PRINCIPLES.some((p) => p.id === 'consequence-confirmation' && p.summary.includes('高风险') && p.do.join(' ').includes('不可逆') && p.do.join(' ').includes('批准')))
check('privacy & accessibility principles', AI_NATIVE_PRINCIPLES.some((p) => p.id === 'privacy-minimization') && AI_NATIVE_PRINCIPLES.some((p) => p.id === 'inclusive-resilience' && p.dont.join(' ').includes('读屏')))

// 3. patterns
const patterns = runAiNative({ action: 'patterns' })
check('patterns all', patterns.ok && patterns.count === 8 && patterns.total === 8 && patterns.categories.length === 8)
check('patterns category filter', runAiNative({ action: 'patterns', category: 'control' }).count === 1 && runAiNative({ action: 'patterns', category: 'control' }).patterns[0].id === 'approval-checkpoint')
check('patterns query filter', runAiNative({ action: 'patterns', query: '人工' }).patterns.some((p) => p.id === 'agent-handoff'))
check('patterns unknown category error', runAiNative({ action: 'patterns', category: 'nope' }).ok === false)
check('pattern detail by id', getAiNativePattern('approval-checkpoint').ok && getAiNativePattern('approval-checkpoint').templateId === 'ai-approval-checkpoint' && getAiNativePattern('approval-checkpoint').a11y.length >= 3)
check('pattern detail accepts template id', getAiNativePattern('ai-agent-chat').id === 'agent-chat' && getAiNativePattern('ai-agent-chat').principlesDetail.some((p) => p.id === 'honest-feedback'))
check('pattern unknown error', runAiNative({ action: 'pattern', id: 'nope' }).ok === false && runAiNative({ action: 'pattern', id: 'nope' }).available.length === 8)

// 4. scheduling
const sched = runAiNative({ action: 'scheduling' })
check('scheduling ok & layers', sched.ok && sched.action === 'scheduling' && sched.layers.length === 4 && sched.layers.map((l) => l.id).join(',') === 'control-plane,scheduler,execution-plane,observability')
check('scheduling patterns 10', sched.patterns.length === 10 && ['discover-before-execute', 'intent-routing', 'admission-budget', 'priority-fair-queue', 'async-long-jobs', 'idempotency-retry', 'resource-leases', 'context-output-budget', 'streaming-backpressure', 'circuit-breaker-observability'].every((id) => sched.patterns.some((p) => p.id === id)))
check('scheduling fields complete', sched.requestEnvelope.length === 8 && sched.longJobStates.length === 8 && sched.longJobStates.filter((s) => s.terminal).length === 4)
check('Design Hub policy is explicit reference', sched.designHubAccessPolicy.status.includes('不代表当前运行时已强制实施') && sched.designHubAccessPolicy.futureRuntime.length >= 5)
check('Design Hub tool classes', sched.designHubAccessPolicy.toolClasses.length === 4 && sched.designHubAccessPolicy.toolClasses.map((c) => c.class).join(',') === 'read-only,generate-local,shared-write,high-risk-external')
check('Design Hub policy examples', sched.designHubAccessPolicy.toolClasses.find((c) => c.class === 'read-only').examples.includes('design_ai_native principles/patterns/scheduling/templates') && sched.designHubAccessPolicy.toolClasses.find((c) => c.class === 'high-risk-external').examples.join(' ').includes('cua_lock') && sched.designHubAccessPolicy.entryPattern.includes('design_entry'))
check('Design Hub budgets & retry policy', sched.designHubAccessPolicy.budgets.length === 4 && sched.designHubAccessPolicy.retryPolicy.length === 4 && sched.designHubAccessPolicy.retryPolicy.some((r) => r.retryable === false && r.error.includes('参数')) && sched.designHubAccessPolicy.retryPolicy.some((r) => r.retryable === 'only-with-idempotency'))
check('scheduling topic filter', runAiNative({ action: 'scheduling', topic: 'retry' }).patterns.some((p) => p.id === 'idempotency-retry') && runAiNative({ action: 'scheduling', topic: '重试' }).ok)
check('scheduling unknown topic error', runAiNative({ action: 'scheduling', topic: 'zzzz-no-topic' }).ok === false)
check('scheduling standard references', sched.sources.some((s) => s.id === 'mcp-spec-tasks') && sched.sources.some((s) => s.id === 'ag-ui') && sched.sources.some((s) => s.id === 'a2a') && sched.boundary.includes('experimental'))

// 5. checklist
const checklist = runAiNative({ action: 'checklist' })
check('checklist 16 / 8 + 8', checklist.ok && checklist.count === 16 && checklist.total === 16 && checklist.groups.find((g) => g.id === 'interface').count === 8 && checklist.groups.find((g) => g.id === 'scheduling').count === 8)
check('checklist group filter', runAiNative({ action: 'checklist', group: 'scheduling' }).items.length === 8 && runAiNative({ action: 'checklist', group: 'interface' }).items.every((c) => c.group === 'interface'))
check('checklist unknown group error', runAiNative({ action: 'checklist', group: 'x' }).ok === false)
check('checklist covers key requirements', AI_NATIVE_CHECKLIST.some((c) => c.id === 'ai.confirmation' && c.accept.includes('无自动批准')) && AI_NATIVE_CHECKLIST.some((c) => c.id === 'sched.idempotency') && AI_NATIVE_CHECKLIST.some((c) => c.id === 'sched.longjob') && AI_NATIVE_CHECKLIST.some((c) => c.id === 'sched.fairness'))

// 6. templates catalog & upstream snapshots
const templates = runAiNative({ action: 'templates' })
check('templates catalog counts', templates.ok && templates.originalCount === 8 && templates.upstreamCount === 2 && templates.total.original === 8 && templates.total.upstream === 2)
check('templates origin filter', runAiNative({ action: 'templates', origin: 'upstream-snapshot' }).originalCount === 0 && runAiNative({ action: 'templates', origin: 'upstream-snapshot' }).upstreamCount === 2 && runAiNative({ action: 'templates', origin: 'original-portable' }).originalCount === 8)
check('templates query filter & error', runAiNative({ action: 'templates', query: '审批' }).originalCount === 1 && runAiNative({ action: 'templates', origin: 'nope' }).ok === false)
check('upstream survey records current & deprecated', templates.upstreamSurvey.some((s) => s.id === 'shadcn-ai-elements' && s.status === 'current-standard-reference-not-vendored') && templates.upstreamSurvey.some((s) => s.id === 'vercel-ai-elements' && s.status === 'deprecated-upstream-not-vendored') && templates.upstreamSurvey.some((s) => s.id === 'openai-apps-sdk-ui' && s.status === 'vendored-snapshot') && templates.upstreamSurvey.some((s) => s.id === 'mcp-apps-examples' && s.status === 'vendored-snapshot'))
check('upstream survey protocols/guidelines', ['ag-ui', 'a2a', 'microsoft-hax', 'apple-hig-genai', 'google-pair'].every((id) => templates.upstreamSurvey.some((s) => s.id === id && s.repo.startsWith('https://'))))
check('original template detail', getAiNativeTemplate('ai-agent-chat').ok && getAiNativeTemplate('ai-agent-chat').origin === 'original-portable' && getAiNativeTemplate('ai-agent-chat').pattern.id === 'agent-chat')
const openai = getAiNativeTemplate('openai-apps-sdk-ui')
check('OpenAI snapshot detail', openai.ok && openai.origin === 'upstream-snapshot' && openai.availableLocally === true && openai.license === 'MIT' && openai.commit === '0f00143c7a639906f1621fe58e1b6be7b5bea46d' && openai.files.some((f) => f.path === '.storybook-base/components/tokens.ts' && f.bytes > 40000))
const mcp = getAiNativeTemplate('mcp-apps-examples')
check('MCP Apps snapshot detail', mcp.ok && mcp.availableLocally === true && mcp.commit === 'ceb8dba531b4b381f9167b850ee30c221c806e8f' && mcp.files.length === 6 && mcp.files.includes(undefined) === false)
check('template unknown error', runAiNative({ action: 'template', id: 'nope' }).ok === false && runAiNative({ action: 'template', id: 'nope' }).available.includes('openai-apps-sdk-ui'))
const upRoot = path.join(ROOT, 'templates/ai-native/upstream')
check('vendored LICENSE files exist', fs.existsSync(path.join(upRoot, 'openai/apps-sdk-ui/LICENSE')) && fs.readFileSync(path.join(upRoot, 'openai/apps-sdk-ui/LICENSE'), 'utf8').includes('MIT License') === false && fs.readFileSync(path.join(upRoot, 'openai/apps-sdk-ui/LICENSE'), 'utf8').includes('Permission is hereby granted') && fs.readFileSync(path.join(upRoot, 'modelcontextprotocol/ext-apps/LICENSE'), 'utf8').includes('Apache License') && fs.readFileSync(path.join(upRoot, 'modelcontextprotocol/ext-apps/LICENSE'), 'utf8').includes('Version 2.0'))
check('vendored NOTICE provenance', fs.existsSync(path.join(upRoot, 'NOTICE.md')) && fs.readFileSync(path.join(upRoot, 'NOTICE.md'), 'utf8').includes('0f00143c7a639906f1621fe58e1b6be7b5bea46d') && fs.readFileSync(path.join(upRoot, 'NOTICE.md'), 'utf8').includes('ceb8dba531b4b381f9167b850ee30c221c806e8f') && fs.readFileSync(path.join(upRoot, 'NOTICE.md'), 'utf8').includes('原样下载、未修改'))
check('vendored snapshots unmodified key markers', fs.readFileSync(path.join(upRoot, 'openai/apps-sdk-ui/README.md'), 'utf8').includes('Apps SDK UI') && fs.readFileSync(path.join(upRoot, 'openai/apps-sdk-ui/.storybook-base/components/tokens.ts'), 'utf8').includes('TEXT_COLORS') && fs.readFileSync(path.join(upRoot, 'modelcontextprotocol/ext-apps/README.md'), 'utf8').includes('MCP Apps') && fs.readFileSync(path.join(upRoot, 'modelcontextprotocol/ext-apps/examples/basic-host/sandbox.html'), 'utf8').includes('sandbox'))

// 7. all 16 original scaffolds: syntax, self-contained, accessible, interactive markers
const markers = {
  'ai-agent-chat': ['ai-chat-log', 'ai-chat-stop', 'ai-chat-temp', 'aria-live="polite"', 'AI 生成内容可能出错'],
  'ai-copilot-in-context': ['ai-cop-result', 'ai-cop-apply', 'ai-cop-manual', '上下文：订单 #INV-2048'],
  'ai-artifact-review': ['ai-art-editor', 'ai-art-regenerate', 'ai-art-undo', 'AI 生成草稿'],
  'ai-approval-checkpoint': ['ai-app-approve', 'ai-app-reject', 'ai-app-modify', '不可自动撤销', '审计'],
  'ai-long-running-task': ['ai-task-start', 'ai-task-pause', 'ai-task-cancel', 'role="progressbar"', 'ai-task-partial'],
  'ai-preferences-controls': ['ai-pref-enabled', 'ai-pref-memory', 'ai-pref-train', 'ai-pref-save', 'ai-pref-clear'],
  'ai-access-console': ['ai-ops-pause', 'ai-ops-load', 'ai-ops-breaker', 'interactive', 'WFQ'],
  'ai-agent-handoff': ['ai-hand-consent', 'ai-hand-summary', 'ai-hand-start', 'ai-hand-cancel', 'ai-hand-self'],
}
const generated = {}
for (const meta of AI_NATIVE_TEMPLATE_META) {
  for (const viewport of ['desktop', 'mobile']) {
    const sc = createAiNativeScaffold(meta.id, viewport)
    const key = meta.id + '/' + viewport
    generated[key] = sc
    const scripts = [...sc.html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
    let scriptSyntax = scripts.length === 1
    for (const code of scripts) { try { new Function(code) } catch (error) { scriptSyntax = false } }
    const noExternal = !/\bhttps?:\/\//i.test(sc.html) && !/<script\b[^>]*\bsrc\s*=/i.test(sc.html) && !/<link\b[^>]*\brel\s*=\s*["']?stylesheet/i.test(sc.html) && !/@import\s/i.test(sc.html) && !/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(sc.html)
    const selfContained = sc.html.startsWith('<!doctype html>') && sc.html.includes('<style>') && sc.html.includes('<script>') && sc.html.includes('data-viewport="' + viewport + '"') && sc.bytes === new TextEncoder().encode(sc.html).length && sc.filename === meta.id + '-' + viewport + '.html'
    const markerOk = markers[meta.id].every((m) => sc.html.includes(m))
    check('scaffold ' + key, sc.ok && sc.action === undefined && selfContained && scriptSyntax && noExternal && markerOk && sc.notice.includes('不调用真实模型') && sc.html.includes('prefers-reduced-motion'))
  }
}
check('generated 16 unique documents', Object.keys(generated).length === 16 && new Set(Object.values(generated).map((s) => s.html)).size === 16)
check('desktop/mobile differ structurally', AI_NATIVE_TEMPLATE_META.every((m) => generated[m.id + '/desktop'].html !== generated[m.id + '/mobile'].html && generated[m.id + '/mobile'].html.includes('data-viewport="mobile"')))
check('scaffold mobile larger touch targets & a11y', AI_NATIVE_TEMPLATE_META.every((m) => generated[m.id + '/mobile'].html.includes('@media(max-width:760px)') && generated[m.id + '/mobile'].html.includes('min-height:40px')))
check('scaffold approval safety copy', generated['ai-approval-checkpoint/desktop'].html.includes('默认不执行；拒绝或超时都不会视为批准') && generated['ai-approval-checkpoint/mobile'].html.includes('批准并执行'))
check('scaffold chat disclosure & controls', generated['ai-agent-chat/desktop'].html.includes('临时会话') && generated['ai-agent-chat/mobile'].html.includes('已停止') && generated['ai-agent-chat/mobile'].html.includes('停止'))
check('scaffold console scheduling data', generated['ai-access-console/desktop'].html.includes('429') && generated['ai-access-console/mobile'].html.includes('Retry-After') && generated['ai-access-console/mobile'].html.includes('幂等'))
check('scaffold render includes next/notice', textOf(runAiNative({ action: 'scaffold', templateId: 'ai-agent-chat', viewport: 'desktop' })).includes('design_prototype') && textOf(runAiNative({ action: 'scaffold', templateId: 'ai-agent-chat', viewport: 'desktop' })).includes('原创'))
check('scaffold invalid template error', createAiNativeScaffold('nope').ok === false && createAiNativeScaffold('nope').available.length === 8)
check('scaffold invalid viewport error', createAiNativeScaffold('ai-agent-chat', 'watch').ok === false && createAiNativeScaffold('ai-agent-chat', 'watch').available.join(',') === 'desktop,mobile')
check('scaffold default viewport desktop', createAiNativeScaffold('ai-agent-chat').viewport === 'desktop')

// 8. renderers & error entry handling
const renderCases = [
  [{ action: 'list' }, '# AI-native 接口设计与访问调度模块'], [{ action: 'principles' }, '# AI-native 设计原则'], [{ action: 'patterns' }, '# AI-native 界面模式'],
  [{ action: 'pattern', id: 'agent-handoff' }, '# AI → 人工无缝转接'], [{ action: 'scheduling' }, '# AI 访问调度设计'], [{ action: 'templates' }, '# AI-native 标准化原型模板目录'],
  [{ action: 'template', id: 'mcp-apps-examples' }, '# MCP Apps'], [{ action: 'checklist' }, '# AI-native 设计验收检查表'],
]
for (const [args, expected] of renderCases) { const value = runAiNative(args); const text = textOf(value); check('render ' + args.action, value.ok && text.startsWith(expected) && text.length > 200) }
check('render scheduling policy status & boundaries', textOf(runAiNative({ action: 'scheduling' })).includes('不代表当前运行时已强制实施') && textOf(runAiNative({ action: 'scheduling' })).includes('工具/操作分级'))
check('render templates mentions vendored & deprecated', textOf(runAiNative({ action: 'templates' })).includes('已拉取的上游开放许可参考快照') && textOf(runAiNative({ action: 'templates' })).includes('vercel/ai-elements') && textOf(runAiNative({ action: 'templates' })).includes('deprecated-upstream-not-vendored'))
check('render unknown action error', runAiNative({ action: 'nope' }).ok === false && textOf(runAiNative({ action: 'nope' })).includes('未知'))
check('runAiNative non-object fallback', runAiNative(null).ok === true && runAiNative('x').ok === true)

// 9. tool definition & dispatcher
const toolDef = __internals.aiNativeDefinition()
check('tool definition name & 12 actions', toolDef.name === 'design_ai_native' && toolDef.parameters.properties.action.enum.length === 12 && AI_NATIVE_ACTIONS.length === 12 && AI_NATIVE_ACTIONS.includes('audit') && AI_NATIVE_ACTIONS.includes('verify') && AI_NATIVE_ACTIONS.includes('save-prototype') && toolDef.parameters.additionalProperties === false)
check('tool definition description covers all', ['11 条 AI-native 设计原则', '8 个界面模式', '16 个原创自包含交互 HTML 原型', '10 个模式', '16 项验收检查表', '19 条启发式审计规则', 'audit', 'verify', 'design_validate', '100 分', 'save-prototype', 'OpenAI Apps SDK UI', 'MCP Apps', '不代表当前运行时已强制'].every((s) => toolDef.description.includes(s)))
check('tool parameters viewport/id/group/audit/save', toolDef.parameters.properties.viewport.enum.join(',') === 'desktop,mobile' && toolDef.parameters.properties.group.enum.join(',') === 'interface,scheduling' && toolDef.parameters.properties.templateId.description.includes('ai-agent-chat') && ['markup', 'css', 'schedule', 'projectPath', 'title', 'name', 'note', 'save'].every((k) => toolDef.parameters.properties[k] !== undefined) && toolDef.parameters.properties.save.type === 'boolean' && toolDef.parameters.properties.markup.description.includes('audit') && toolDef.parameters.properties.schedule.additionalProperties === true)
const toolList = await toolDef.execute({ action: 'list' })
check('tool execute list', toolList.ok && toolList.profile.counts.scaffolds === 16)
const toolScaffold = await toolDef.execute({ action: 'scaffold', templateId: 'ai-agent-handoff', viewport: 'mobile' })
check('tool execute scaffold', toolScaffold.ok && toolScaffold.viewport === 'mobile' && toolScaffold.bytes > 4000 && toolScaffold.html.includes('ai-hand-consent'))
const renderedTool = toolDef.output.render({}, toolScaffold)
check('tool output render', Array.isArray(renderedTool) && renderedTool.length === 1 && renderedTool[0].type === 'text' && renderedTool[0].text.includes('# AI → 人工无缝转接') && renderedTool[0].text.includes('ai-agent-handoff-mobile.html'))
const described = describeDesignHubTools({ get: () => undefined })
check('describe tools includes 23rd tool', described.length === 23 && described.some((t) => t.name === 'design_ai_native' && t.inputSchema.properties.action.enum.includes('scheduling') && t.inputSchema.properties.action.enum.includes('scaffold') && t.inputSchema.properties.action.enum.includes('audit') && t.inputSchema.properties.action.enum.includes('verify') && t.inputSchema.properties.action.enum.includes('save-prototype')) && described.find((t) => t.name === 'design_entry').description.includes('全部 23 个工具速查、12 个技能') && described.find((t) => t.name === 'design_entry').description.includes('AI-native 接口设计与访问调度') && described.find((t) => t.name === 'design_entry').inputSchema.properties.section.description.includes('tools（23 个工具）'))

// 10. entry, global skill, prompt, MCP & registry integration
const manifest = buildDesignEntryManifest()
check('manifest counts tools/skills', manifest.counts.tools === 23 && manifest.counts.skills === 12 && manifest.tools.some((t) => t.name === 'design_ai_native' && t.actions.length === 12 && t.actions.includes('audit') && t.actions.includes('verify') && t.actions.includes('save-prototype')) && manifest.skills.some((s) => s.id === 'design-ai-native'))
check('manifest aiNative counts', manifest.counts.aiNativeSources === 11 && manifest.counts.aiNativePrinciples === 11 && manifest.counts.aiNativePatterns === 8 && manifest.counts.aiNativeOriginalTemplates === 8 && manifest.counts.aiNativeUpstreamSnapshots === 2 && manifest.counts.aiNativeScaffolds === 16 && manifest.counts.aiNativeSchedulingPatterns === 10 && manifest.counts.aiNativeChecklist === 16 && manifest.counts.aiNativeAuditRules === 19)
check('manifest aiNative module', manifest.modules.aiNative.principles.length === 11 && manifest.modules.aiNative.patterns.length === 8 && manifest.modules.aiNative.templates.length === 8 && manifest.modules.aiNative.upstream.length === 2 && manifest.modules.aiNative.scheduling.layerCount === 4 && manifest.modules.aiNative.scheduling.patternCount === 10 && manifest.modules.aiNative.counts.auditRules === 19)
check('entry route ai-native present', manifest.routes.some((r) => r.id === 'ai-native' && r.tools.includes('design_ai_native') && r.steps.some((s) => s.includes('design_ai_native({ action: \"scheduling\" })'))) && manifest.workflows.some((w) => w.id === 'ai-native' && w.steps.some((s) => s.includes('design_ai_native'))))
check('entry commands AI-native', manifest.commands.some((c) => c.includes('design-hub ai-native action=list')) && manifest.commands.some((c) => c.includes('design-hub ai-native action=scaffold templateId=ai-agent-chat viewport=desktop')) && manifest.commands.some((c) => c.includes('design-hub ai-native action=audit templateId=ai-agent-chat viewport=desktop')) && manifest.commands.some((c) => c.includes('design-hub ai-native action=verify templateId=ai-agent-chat viewport=desktop')) && manifest.commands.some((c) => c.includes('design-hub ai-native action=verify templateId=ai-agent-chat viewport=desktop save=true')) && manifest.commands.some((c) => c.includes('design-hub ai-native action=save-prototype templateId=ai-approval-checkpoint viewport=mobile')) && manifest.commands.some((c) => c.includes('仅 Host 工具名单（23 个）')) && manifest.commands.some((c) => c.includes('仅技能名单（12 个）')) && manifest.commands.some((c) => c.includes('（23 个工具）')) && fs.readFileSync(path.join(ROOT, 'bin/design-hub.mjs'), 'utf8').includes("'ai-native': 'design_ai_native'"))
check('entry guardrail AI-native boundary', manifest.guardrails.some((g) => g.includes('AI-native 模块边界') && g.includes('不是厂商认证') && g.includes('不调用真实模型')))
const aiGoal = buildDesignEntry({ goal: '设计 AI-native 助手界面，审批门和长任务，并规划 AI 访问调度' })
check('goal routes to ai-native', aiGoal.ok && aiGoal.goalMatches[0].id === 'ai-native' && aiGoal.goalMatches.some((m) => m.id === 'ai-native'))
const goalText = renderEntry(aiGoal)
check('goal render header counts', goalText.includes('23 个工具 / 12 个技能'))
check('goal render includes tool steps & module', goalText.includes('design_ai_native({ action: "principles" })') && goalText.includes('design_ai_native({ action: "scheduling" })') && goalText.includes('## AI-native 模块') && goalText.includes('10 个访问调度模式') && goalText.includes('19 条可执行审计规则') && goalText.includes('verify 组合校验') && goalText.includes('save-prototype'))
const overview = renderEntry(buildDesignEntry({ section: 'overview' }))
check('overview counts & module shelf', overview.includes('23 个工具 · 12 个技能') && overview.includes('AI-native 11 原则 / 8 界面模式 / 16 个原创原型生成结果 / 10 个访问调度模式') && overview.includes('AI-native 接口设计与访问调度（11 原则'))
const modulesText = renderEntry(buildDesignEntry({ section: 'modules' }))
check('modules full AI-native section', modulesText.includes('## AI-native 接口设计与访问调度（11 原则 / 8 界面模式 / 8 原创模板 / 10 调度模式）') && modulesText.includes('`agent-chat` → `ai-agent-chat`') && modulesText.includes('OpenAI Apps SDK UI') && modulesText.includes('`design_ai_native` 为 Design Hub 第 23 个工具'))
check('goal other routes preserved', buildDesignEntry({ goal: '用 Passkey 和企业 SSO 登录' }).goalMatches[0].id === 'auth-login' && buildDesignEntry({ goal: '做一个仪表盘' }).goalMatches[0].id === 'web-ui')
const aiSkill = DESIGN_SKILLS.find((s) => s.name === AI_NATIVE_SKILL_NAME)
check('skill registered 12 total', DESIGN_SKILLS.length === 12 && aiSkill !== undefined && aiSkill.whenToUse.includes('AI-native') && aiSkill.description.includes('16 个原创'))
check('skill content covers design & scheduling & upstream', aiSkill.content.includes('design_ai_native') && aiSkill.content.includes('AI 访问调度') && aiSkill.content.includes('approval-checkpoint') && aiSkill.content.includes('OpenAI Apps SDK UI') && aiSkill.content.includes('不是厂商认证'))
check('global prompt mentions 23/12 & AI-native', DESIGN_PROMPT_SECTION.text.includes('23 个工具索引、12 个技能') && DESIGN_PROMPT_SECTION.text.includes('AI-native 接口设计与访问调度') && DESIGN_PROMPT_SECTION.text.includes('design-ai-native') && DESIGN_PROMPT_SECTION.text.includes('design_ai_native'))
check('master skill routes AI-native', DESIGN_SKILLS.find((s) => s.name === 'design-master').content.includes('design-ai-native') && DESIGN_SKILLS.find((s) => s.name === 'design-master').content.includes('design_ai_native'))
const mcpManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib/mcp-tool-manifest.json'), 'utf8'))
check('MCP manifest 23 tools with AI-native schema', mcpManifest.tools.length === 23 && mcpManifest.tools.some((t) => t.name === 'design_ai_native' && t.inputSchema.properties.action.enum.length === 12 && t.inputSchema.properties.action.enum.includes('audit') && t.inputSchema.properties.action.enum.includes('verify') && t.inputSchema.properties.action.enum.includes('save-prototype') && t.description.includes('AI-native') && t.description.includes('save-prototype')))
const mcpSource = fs.readFileSync(path.join(ROOT, 'lib/mcp-server.js'), 'utf8')
check('MCP instructions 23 & AI-native', mcpSource.includes('MCP server：23 个设计工具') && mcpSource.includes('design_ai_native：11 条设计原则') && mcpSource.includes('designHubAccessPolicy 是建议参考') && mcpSource.includes('默认 all（23 个）'))
const record = PLUGIN_REGISTRY.find((p) => p.id === 'design-hub') ?? null
check('registry has AI-native tool/skill/capabilities', record !== null && record.tools.includes('design_ai_native') && record.skills.includes('design-ai-native') && ['ai-native-interface-design', 'ai-native-access-scheduling', 'ai-native-prototypes', 'ai-native-upstream-snapshots', 'ai-native-audit', 'ai-native-verify', 'ai-native-prototype-save'].every((c) => record.capabilities.includes(c)) && record.associations.some((a) => a.target === 'ai-native-interface-design' && a.note.includes('design_ai_native') && a.note.includes('19 条')))
check('registry old capabilities preserved', record.tools.includes('design_mobile') && record.tools.length === 23 && record.skills.length === 12)
const docs = ['docs/ai-native.md', 'docs/ai-native-research.md']
check('AI-native docs exist & detailed', docs.every((d) => fs.existsSync(path.join(ROOT, d)) && fs.statSync(path.join(ROOT, d)).size > 4000) && fs.readFileSync(path.join(ROOT, 'docs/ai-native-research.md'), 'utf8').includes('2026 年 11 月底弃用') && fs.readFileSync(path.join(ROOT, 'docs/ai-native.md'), 'utf8').includes('不代表当前运行时已强制实施'))

// 11. executable heuristic audit: 19 rules, built-in templates pass, findings & fixes
check('audit rules catalog 19 (9 interface + 10 scheduling)', AI_NATIVE_AUDIT_RULES.length === 19 && AI_NATIVE_AUDIT_RULES.filter((r) => r.category === 'interface').length === 9 && AI_NATIVE_AUDIT_RULES.filter((r) => r.category === 'scheduling').length === 10 && new Set(AI_NATIVE_AUDIT_RULES.map((r) => r.ruleId)).size === 19 && AI_NATIVE_AUDIT_RULES.every((r) => r.title && r.expected && r.fix && r.principle))
for (const meta of AI_NATIVE_TEMPLATE_META) {
  for (const vp of ['desktop', 'mobile']) {
    const a = auditAiNative({ templateId: meta.id, viewport: vp })
    check('audit built-in ' + meta.id + '/' + vp, a.ok && a.action === 'audit' && a.scope === 'interface' && a.verdict === 'pass' && a.score === 100 && a.errors === 0 && a.warnings === 0 && a.findings.length === 0 && a.checked.template.id === meta.id && a.checked.template.viewport === vp && a.rules.interface.length === 9)
  }
}
const minimalBad = auditAiNative({ markup: '<main><h1>智能内容</h1><p>Hello world</p></main>' })
check('audit minimal markup fails with actionable findings', minimalBad.ok && minimalBad.scope === 'interface' && minimalBad.verdict === 'fail' && minimalBad.errors >= 2 && minimalBad.score < 100 && ['AIN-001', 'AIN-002'].every((id) => minimalBad.findings.some((f) => f.ruleId === id && f.severity === 'error' && f.fix)) && minimalBad.findings.some((f) => f.ruleId === 'AIN-006' && f.where === 'css'))
const goodMarkup = '<main data-ai-disclosure><h1>AI 助手</h1><p>AI 生成内容可能出错。来源：Q4-report.pdf 第 4 页，请原文核对。</p><button type="button">停止</button><p role="status">已完成</p><label><input type="checkbox"> 记忆开关：关闭后清除</label><p>非 AI 回退：手工操作或人工客服。</p></main>'
const goodCss = 'button:focus-visible{outline:2px solid #2457d6}@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important}}'
const goodCustom = auditAiNative({ markup: goodMarkup, css: goodCss })
check('audit good custom markup+css passes 100', goodCustom.ok && goodCustom.verdict === 'pass' && goodCustom.score === 100 && goodCustom.errors === 0 && goodCustom.warnings === 0 && goodCustom.checked.markupBytes > 0 && goodCustom.checked.cssBytes > 0)
const noMotion = auditAiNative({ markup: goodMarkup, css: 'button:focus-visible{outline:2px solid #2457d6}' })
check('audit CSS missing reduced-motion warns', noMotion.ok && noMotion.verdict === 'needs-attention' && noMotion.errors === 0 && noMotion.warnings === 1 && noMotion.findings.some((f) => f.ruleId === 'AIN-006' && f.actual.includes('prefers-reduced-motion')))
const noFocus = auditAiNative({ markup: goodMarkup, css: '@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms}}' })
check('audit CSS missing focus-visible warns', noFocus.ok && noFocus.warnings === 1 && noFocus.findings.some((f) => f.ruleId === 'AIN-006' && f.actual.includes(':focus-visible')))
const consequentialMissingGate = auditAiNative({ markup: goodMarkup + '<section><h2>退款 ¥1280</h2><button type="button">执行</button></section>', css: goodCss })
check('audit consequential action without confirmation errors', consequentialMissingGate.ok && consequentialMissingGate.verdict === 'fail' && consequentialMissingGate.findings.some((f) => f.ruleId === 'AIN-003' && f.severity === 'error'))
const consequentialWithGate = auditAiNative({ markup: goodMarkup + '<section><h2>退款 ¥1280</h2><p>不可逆，需确认。</p><button type="button">批准并执行</button><button type="button">拒绝</button></section>', css: goodCss })
check('audit consequential action with approval passes', consequentialWithGate.ok && consequentialWithGate.verdict === 'pass' && consequentialWithGate.errors === 0)
const safetyNegated = auditAiNative({ markup: goodMarkup + '<p>AI 不会自动发送邮件，也不自动批准退款。</p><p>默认不执行。</p>', css: goodCss })
check('audit negation phrases do not false-positive AIN-009', safetyNegated.ok && safetyNegated.findings.every((f) => f.ruleId !== 'AIN-009'))
const safetyDanger = auditAiNative({ markup: goodMarkup + '<p>超时自动批准退款。</p>', css: goodCss })
check('audit auto-approval copy errors', safetyDanger.ok && safetyDanger.verdict === 'fail' && safetyDanger.findings.some((f) => f.ruleId === 'AIN-009' && f.severity === 'error'))
const privacyMissing = auditAiNative({ markup: '<main data-ai-disclosure><p>AI 生成内容可能出错。来源：文档。保留个性化与记忆。</p><button type="button">停止</button><p role="status">已保存</p><p>非 AI 回退：手工。</p></main>', css: goodCss })
check('audit privacy triggers when memory controls absent', privacyMissing.ok && privacyMissing.verdict === 'needs-attention' && privacyMissing.findings.some((f) => f.ruleId === 'AIN-007' && f.severity === 'warning'))
const goodSchedule = { budgets: { maxCalls: 8, maxTokens: 120000, maxOutputBytes: 48000, maxDurationMs: 30000, maxCost: 0.2 }, rateLimit: { qps: 5, burst: 10, retryAfter: true, retryAfterSeconds: 3 }, retry: { maxAttempts: 3, backoff: 'exponential', jitter: true, honorRetryAfter: true, retryable: ['429', '503', 'network_timeout_uncommitted'] }, idempotency: { enabled: true, keyFields: ['agentId', 'intent', 'resource'] }, queues: [{ name: 'interactive', weight: 6 }, { name: 'workflow', weight: 3 }, { name: 'batch', weight: 1 }], fairness: 'tenant-WFQ + aging', approval: { enabled: true, requiredFor: ['refund', 'publish', 'delete', 'external-send'] }, locks: { enabled: true, ttlMs: 60000, renew: true, revisionCheck: true }, jobs: { async: true, states: ['queued', 'running', 'paused', 'awaiting-input', 'succeeded', 'failed', 'cancelled', 'expired'], cancel: true, progress: true }, observability: { traceId: true, audit: true, redact: true, fields: ['traceId', 'agentId', 'tenantId', 'tool', 'queueClass', 'durationMs', 'outcome'] }, circuitBreaker: { enabled: true, threshold: 5, cooldownMs: 30000 }, fallback: 'cache-or-human' }
const scheduleAudit = auditAiNative({ schedule: goodSchedule })
check('audit good scheduling spec passes 100', scheduleAudit.ok && scheduleAudit.scope === 'scheduling' && scheduleAudit.verdict === 'pass' && scheduleAudit.score === 100 && scheduleAudit.errors === 0 && scheduleAudit.warnings === 0 && scheduleAudit.checked.schedule === true && scheduleAudit.checked.scheduleFields === 12 && scheduleAudit.rules.scheduling.length === 10)
const scheduleFromString = runAiNative({ action: 'audit', schedule: JSON.stringify(goodSchedule) })
check('audit scheduling JSON string accepted', scheduleFromString.ok && scheduleFromString.verdict === 'pass' && scheduleFromString.score === 100)
const badSchedule = auditAiNative({ schedule: { retry: { maxAttempts: 9, backoff: 'fixed', jitter: false, honorRetryAfter: false, retryable: ['validation', 'security'] }, idempotency: { enabled: false } } })
check('audit unsafe schedule fails with specific rules', badSchedule.ok && badSchedule.verdict === 'fail' && badSchedule.score === 0 && ['AIN-SCH-001', 'AIN-SCH-002', 'AIN-SCH-003', 'AIN-SCH-004', 'AIN-SCH-005', 'AIN-SCH-006', 'AIN-SCH-007', 'AIN-SCH-008', 'AIN-SCH-009', 'AIN-SCH-010'].every((id) => badSchedule.findings.some((f) => f.ruleId === id)) && badSchedule.findings.filter((f) => f.ruleId === 'AIN-SCH-003' && f.severity === 'error').length >= 4)
const partialSchedule = auditAiNative({ schedule: { budgets: { maxCalls: 5 } } })
check('audit partial schedule reports missing core controls', partialSchedule.ok && partialSchedule.verdict === 'fail' && partialSchedule.errors === 3 && ['AIN-SCH-003', 'AIN-SCH-004', 'AIN-SCH-009'].every((id) => partialSchedule.findings.some((f) => f.ruleId === id && f.severity === 'error')) && partialSchedule.findings.some((f) => f.ruleId === 'AIN-SCH-005' && f.severity === 'warning'))
const unsafeRetryable = auditAiNative({ schedule: { ...goodSchedule, retry: { ...goodSchedule.retry, retryable: ['validation', '429'] } } })
check('audit rejects retrying validation errors', unsafeRetryable.ok && unsafeRetryable.verdict === 'fail' && unsafeRetryable.findings.some((f) => f.ruleId === 'AIN-SCH-003' && f.severity === 'error' && f.actual.includes('validation')))
const combined = auditAiNative({ templateId: undefined, markup: minimalBad && '<main><p>好内容</p></main>', css: '', schedule: { budgets: { maxCalls: 3 } } })
check('audit combined scope interface+scheduling', combined.ok && combined.scope === 'both' && combined.verdict === 'fail' && combined.findings.some((f) => f.category === 'interface') && combined.findings.some((f) => f.category === 'scheduling'))
check('audit invalid inputs error clearly', auditAiNative({}).ok === false && auditAiNative({ schedule: '{bad json' }).ok === false && auditAiNative({ schedule: '[1,2]' }).ok === false && auditAiNative({ templateId: 'nope' }).ok === false && auditAiNative({ templateId: 'ai-agent-chat', markup: '<p>x</p>' }).ok === false)
const auditText = renderAiNativeResult(runAiNative({ action: 'audit', templateId: 'ai-approval-checkpoint', viewport: 'mobile' }))
check('audit render pass 100', auditText.startsWith('# AI-native 设计审计（pass · 100 分）') && auditText.includes('rules') === false && auditText.includes('AIN-001') && auditText.includes('启发式'))
const auditBadText = renderAiNativeResult(runAiNative({ action: 'audit', markup: '<main>hi</main>' }))
check('audit render findings & fix', auditBadText.startsWith('# AI-native 设计审计（fail · ') && auditBadText.includes('| error | `AIN-001`') && auditBadText.includes('修复：') && auditBadText.includes('规则覆盖'))
check('audit render error', renderAiNativeResult(auditAiNative({})).includes('AI-native 审计失败'))
check('runAiNative audit builtin & save-prototype host-only error', runAiNative({ action: 'audit', templateId: 'ai-agent-chat', viewport: 'desktop' }).verdict === 'pass' && runAiNative({ action: 'save-prototype' }).ok === false && runAiNative({ action: 'save-prototype' }).error.includes('Host'))

// 12. Host save-prototype: generates inside Host, persists prototype revision, returns summary + auto audit
const tmpProject = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-ai-native-'))
const saveResult = await toolDef.execute({ action: 'save-prototype', templateId: 'ai-approval-checkpoint', viewport: 'mobile', projectPath: tmpProject, title: 'AI-native 审批门 · 测试', note: 'auto test' })
check('save-prototype first save ok', saveResult.ok === true && saveResult.action === 'save-prototype' && saveResult.templateId === 'ai-approval-checkpoint' && saveResult.viewport === 'mobile' && saveResult.filename === 'ai-approval-checkpoint-mobile.html' && saveResult.bytes > 15000 && saveResult.title === 'AI-native 审批门 · 测试')
check('save-prototype returns prototype summary without html', Boolean(saveResult.designId) && saveResult.revision === 1 && saveResult.prototype.id === saveResult.designId && saveResult.prototype.currentRevision === 1 && saveResult.prototype.title === 'AI-native 审批门 · 测试' && saveResult.html === undefined && saveResult.prototype.html === undefined && !JSON.stringify(saveResult).includes('<!doctype html>'))
check('save-prototype previewUrl', saveResult.previewUrl.startsWith('/design-hub/prototype/html?project=') && saveResult.previewUrl.includes('id=' + saveResult.designId) && saveResult.previewUrl.includes('revision=1'))
check('save-prototype auto audit summary', saveResult.audit.verdict === 'pass' && saveResult.audit.score === 100 && saveResult.audit.errors === 0 && saveResult.audit.warnings === 0 && saveResult.audit.findings.length === 0)
const persisted = getPrototype(tmpProject, saveResult.designId, 1, 'default')
check('save-prototype persisted in prototype store', persisted.ok === true && persisted.design.id === saveResult.designId && persisted.revision.html.includes('ai-app-approve') && persisted.revision.html.includes('批准并执行') && persisted.revision.title === 'AI-native 审批门 · 测试' && persisted.revision.note === 'auto test')
const saveSecond = await toolDef.execute({ action: 'save-prototype', templateId: 'ai-agent-chat', viewport: 'desktop', projectPath: tmpProject, name: 'ai-chat-custom' })
check('save-prototype second template creates distinct design', saveSecond.ok && saveSecond.templateId === 'ai-agent-chat' && saveSecond.designId !== saveResult.designId && saveSecond.revision === 1 && saveSecond.prototype.name === 'ai-chat-custom' && saveSecond.audit.verdict === 'pass' && saveSecond.audit.score === 100)
const saveText = renderAiNativeResult(saveResult)
check('save-prototype render summary', saveText.startsWith('# 已保存 AI-native 原型：AI-native 审批门 · 测试') && saveText.includes('修订：r1') && saveText.includes('自动审计：pass · 100 分') && saveText.includes('Prototype') && saveText.includes('启发式设计自检'))
const saveBadTemplate = await toolDef.execute({ action: 'save-prototype', templateId: 'nope', viewport: 'desktop', projectPath: tmpProject })
check('save-prototype invalid template error', saveBadTemplate.ok === false && Array.isArray(saveBadTemplate.available) && saveBadTemplate.available.length === 8)
const saveBadViewport = await toolDef.execute({ action: 'save-prototype', templateId: 'ai-agent-chat', viewport: 'watch', projectPath: tmpProject })
check('save-prototype invalid viewport error', saveBadViewport.ok === false && saveBadViewport.action === 'save-prototype')
check('save-prototype render error', renderAiNativeResult(saveBadTemplate).includes('AI-native 保存原型失败'))
fs.rmSync(tmpProject, { recursive: true, force: true })
check('temp project cleaned up (outside repo)', !fs.existsSync(tmpProject))

// 13. verify: AI-native audit + generic design_validate, alignment of all templates, optional save
for (const meta of AI_NATIVE_TEMPLATE_META) {
  for (const vp of ['desktop', 'mobile']) {
    const r = verifyAiNative({ templateId: meta.id, viewport: vp })
    check('verify built-in ' + meta.id + '/' + vp, r.ok && r.action === 'verify' && r.templateId === meta.id && r.viewport === vp && r.filename === meta.id + '-' + vp + '.html' && r.verdict === 'pass' && r.score === 100 && r.errors === 0 && r.warnings === 0 && r.checks.aiNative.verdict === 'pass' && r.checks.aiNative.score === 100 && r.checks.genericDesign.verdict === 'pass' && r.checks.genericDesign.score === 100 && r.checks.genericDesign.errors === 0 && r.checks.genericDesign.warnings === 0 && r.checks.genericDesign.findings.length === 0 && r.checks.genericDesign.checks >= 10 && r.checks.genericDesign.manualCount >= 1)
  }
}
const verifyGoodMarkup = '<main data-ai-disclosure><h1>AI 助手</h1><p>AI 生成内容可能出错。来源：Q4-report.pdf 第 4 页，请原文核对。</p><button type="button">停止</button><p role="status">已完成</p><label><input type="checkbox"> 记忆开关：关闭后清除</label><p>非 AI 回退：手工操作或人工客服。</p></main>'
const verifyGoodCss = 'button:focus-visible{outline:2px solid currentColor}@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important}}'
const verifyGood = verifyAiNative({ markup: verifyGoodMarkup, css: verifyGoodCss })
check('verify custom good passes both', verifyGood.ok && verifyGood.verdict === 'pass' && verifyGood.score === 100 && verifyGood.checks.aiNative.verdict === 'pass' && verifyGood.checks.genericDesign.verdict === 'pass' && verifyGood.checks.genericDesign.findings.length === 0 && verifyGood.templateId === undefined)
const verifyWarnColor = verifyAiNative({ markup: verifyGoodMarkup, css: 'button:focus-visible{outline:2px solid #333}@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important}}' })
check('verify surfaces generic color.hardcoded warning', verifyWarnColor.ok && verifyWarnColor.verdict === 'needs-attention' && verifyWarnColor.errors === 0 && verifyWarnColor.warnings === 1 && verifyWarnColor.score === 98 && verifyWarnColor.checks.aiNative.verdict === 'pass' && verifyWarnColor.checks.genericDesign.warnings === 1 && verifyWarnColor.checks.genericDesign.findings.some((f) => f.ruleId === 'color.hardcoded' && f.severity === 'warning'))
const verifyBadMarkup = verifyAiNative({ markup: '<main><h1>生成内容</h1><p>Hello</p></main>' })
check('verify custom bad fails with AI audit errors', verifyBadMarkup.ok && verifyBadMarkup.verdict === 'fail' && verifyBadMarkup.errors >= 2 && verifyBadMarkup.checks.aiNative.findings.some((f) => f.ruleId === 'AIN-001') && verifyBadMarkup.checks.aiNative.findings.some((f) => f.ruleId === 'AIN-002') && Array.isArray(verifyBadMarkup.checks.genericDesign.findings))
check('verify scheduling-only uses audit only', verifyAiNative({ schedule: goodSchedule }).verdict === 'pass' && verifyAiNative({ schedule: goodSchedule }).score === 100 && verifyAiNative({ schedule: goodSchedule }).checks.genericDesign === null && verifyAiNative({ schedule: { retry: { maxAttempts: 9, backoff: 'fixed', jitter: false, honorRetryAfter: false, retryable: ['validation', 'security'] }, idempotency: { enabled: false } } }).verdict === 'fail' && verifyAiNative({ schedule: { retry: { maxAttempts: 9, backoff: 'fixed', jitter: false, honorRetryAfter: false, retryable: ['validation', 'security'] }, idempotency: { enabled: false } } }).errors >= 7)
check('verify invalid inputs error clearly', verifyAiNative({}).ok === false && verifyAiNative({}).action === 'verify' && verifyAiNative({ templateId: 'nope' }).ok === false && verifyAiNative({ templateId: 'ai-agent-chat', markup: '<p>x</p>' }).ok === false && verifyAiNative({ templateId: 'ai-agent-chat', schedule: { budgets: { maxCalls: 1 } } }).ok === false && verifyAiNative({ markup: verifyGoodMarkup, schedule: '{bad' }).ok === false)
const verifyPassText = renderAiNativeResult(runAiNative({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'desktop' }))
check('verify render pass', verifyPassText.startsWith('# AI-native 验收校验（pass · 100 分）') && verifyPassText.includes('AI-native 启发式审计（19 条规则）') && verifyPassText.includes('通用 design_validate（确定性规则）') && verifyPassText.includes('字号 ≥12px') && verifyPassText.includes('pass') && verifyPassText.includes('未命中问题'))
const verifyFailText = renderAiNativeResult({ ...verifyBadMarkup })
check('verify render fail findings & next', verifyFailText.startsWith('# AI-native 验收校验（fail · ') && verifyFailText.includes('AIN-001') && verifyFailText.includes('AIN-002') && verifyFailText.includes('design_gate') && verifyFailText.includes('组合自检'))
check('verify render error', renderAiNativeResult(verifyAiNative({})).includes('AI-native 验收校验失败'))
const tmpVerifyProject = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-ai-native-verify-'))
const verifyNoSaveTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'design-hub-ai-native-nosave-'))
const verifyNoSave = await toolDef.execute({ action: 'verify', templateId: 'ai-agent-chat', viewport: 'mobile', projectPath: verifyNoSaveTmp })
check('verify default save:false is pure (no project writes)', verifyNoSave.ok && verifyNoSave.verdict === 'pass' && verifyNoSave.score === 100 && verifyNoSave.saved === undefined && !fs.existsSync(path.join(verifyNoSaveTmp, '.design-hub')))
const verifySaved = await toolDef.execute({ action: 'verify', templateId: 'ai-approval-checkpoint', viewport: 'mobile', save: true, projectPath: tmpVerifyProject, title: 'AI-native 审批门 · verify+save', note: 'verify save test' })
check('verify save:true saves built-in prototype', verifySaved.ok === true && verifySaved.action === 'verify' && verifySaved.verdict === 'pass' && verifySaved.score === 100 && verifySaved.saved === true && verifySaved.prototype.designId && verifySaved.prototype.revision === 1 && verifySaved.prototype.previewUrl.startsWith('/design-hub/prototype/html?project=') && verifySaved.prototype.audit.verdict === 'pass' && verifySaved.prototype.audit.score === 100 && verifySaved.prototype.filename === 'ai-approval-checkpoint-mobile.html' && !JSON.stringify(verifySaved).includes('<!doctype html>'))
const verifyPersisted = getPrototype(tmpVerifyProject, verifySaved.prototype.designId, 1, 'default')
check('verify save persisted to prototype store', verifyPersisted.ok === true && verifyPersisted.revision.html.includes('ai-app-approve') && verifyPersisted.revision.title === 'AI-native 审批门 · verify+save' && verifyPersisted.revision.note === 'verify save test')
const verifySavedText = renderAiNativeResult(verifySaved)
check('verify render saved prototype section', verifySavedText.includes('## 3. 已保存原型') && verifySavedText.includes('修订 r1') && verifySavedText.includes(verifySaved.prototype.designId) && verifySavedText.includes('/design-hub/prototype/html'))
const verifyCustomSave = await toolDef.execute({ action: 'verify', markup: verifyGoodMarkup, css: verifyGoodCss, save: true, projectPath: tmpVerifyProject })
check('verify save:true rejects custom markup with clear saveError', verifyCustomSave.ok === true && verifyCustomSave.verdict === 'pass' && verifyCustomSave.saved === false && verifyCustomSave.saveError.includes('仅支持 templateId') && verifyCustomSave.prototype === undefined)
const verifyBadSave = await toolDef.execute({ action: 'verify', templateId: 'nope', viewport: 'desktop', save: true, projectPath: tmpVerifyProject })
check('verify invalid template errors even with save', verifyBadSave.ok === false && verifyBadSave.action === 'verify' && Array.isArray(verifyBadSave.available))
fs.rmSync(tmpVerifyProject, { recursive: true, force: true })
fs.rmSync(verifyNoSaveTmp, { recursive: true, force: true })
check('verify temp dirs cleaned', !fs.existsSync(tmpVerifyProject) && !fs.existsSync(verifyNoSaveTmp))

console.log('design-hub AI-native design & access scheduling: ' + checks + ' checks passed')
