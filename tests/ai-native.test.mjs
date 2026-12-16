import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AI_NATIVE_ACTIONS, aiNativeProfile, validateAiNativeCatalog, listAiNative, listAiNativePrinciples,
  listAiNativePatterns, getAiNativePattern, getAiNativeScheduling, listAiNativeTemplates,
  getAiNativeTemplate, createAiNativeScaffold, getAiNativeChecklist, runAiNative, renderAiNativeResult,
} from '../lib/ai-native.js'
import {
  AI_NATIVE_SOURCES, AI_NATIVE_PRINCIPLES, AI_NATIVE_PATTERNS, AI_NATIVE_SCHEDULING,
  AI_NATIVE_CHECKLIST, AI_NATIVE_TEMPLATE_META, AI_NATIVE_UPSTREAM_TEMPLATES,
} from '../lib/ai-native-data.js'
import { DESIGN_SKILLS, DESIGN_PROMPT_SECTION, AI_NATIVE_SKILL_NAME } from '../lib/skill.js'
import { buildDesignEntryManifest, buildDesignEntry, renderEntry } from '../lib/entry.js'
import { describeDesignHubTools, __internals } from '../index.js'
import { PLUGIN_REGISTRY } from '../lib/plugin-registry.js'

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
check('list default ok', list.ok && list.action === 'list' && list.profile.counts.scaffolds === 16 && list.principles.length === 11 && list.patterns.length === 8 && list.templates.length === 8 && list.upstream.length === 2 && list.next.length >= 5)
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
check('tool definition name & 9 actions', toolDef.name === 'design_ai_native' && toolDef.parameters.properties.action.enum.length === 9 && AI_NATIVE_ACTIONS.length === 9 && toolDef.parameters.additionalProperties === false)
check('tool definition description covers all', ['11 条 AI-native 设计原则', '8 个界面模式', '16 个原创自包含交互 HTML 原型', '10 个模式', '16 项验收检查表', 'OpenAI Apps SDK UI', 'MCP Apps', '不代表当前运行时已强制'].every((s) => toolDef.description.includes(s)))
check('tool parameters viewport/id/group', toolDef.parameters.properties.viewport.enum.join(',') === 'desktop,mobile' && toolDef.parameters.properties.group.enum.join(',') === 'interface,scheduling' && toolDef.parameters.properties.templateId.description.includes('ai-agent-chat'))
const toolList = await toolDef.execute({ action: 'list' })
check('tool execute list', toolList.ok && toolList.profile.counts.scaffolds === 16)
const toolScaffold = await toolDef.execute({ action: 'scaffold', templateId: 'ai-agent-handoff', viewport: 'mobile' })
check('tool execute scaffold', toolScaffold.ok && toolScaffold.viewport === 'mobile' && toolScaffold.bytes > 4000 && toolScaffold.html.includes('ai-hand-consent'))
const renderedTool = toolDef.output.render({}, toolScaffold)
check('tool output render', Array.isArray(renderedTool) && renderedTool.length === 1 && renderedTool[0].type === 'text' && renderedTool[0].text.includes('# AI → 人工无缝转接') && renderedTool[0].text.includes('ai-agent-handoff-mobile.html'))
const described = describeDesignHubTools({ get: () => undefined })
check('describe tools includes 23rd tool', described.length === 23 && described.some((t) => t.name === 'design_ai_native' && t.inputSchema.properties.action.enum.includes('scheduling') && t.inputSchema.properties.action.enum.includes('scaffold')) && described.find((t) => t.name === 'design_entry').description.includes('全部 23 个工具速查、12 个技能') && described.find((t) => t.name === 'design_entry').description.includes('AI-native 接口设计与访问调度') && described.find((t) => t.name === 'design_entry').inputSchema.properties.section.description.includes('tools（23 个工具）'))

// 10. entry, global skill, prompt, MCP & registry integration
const manifest = buildDesignEntryManifest()
check('manifest counts tools/skills', manifest.counts.tools === 23 && manifest.counts.skills === 12 && manifest.tools.some((t) => t.name === 'design_ai_native' && t.actions.length === 9) && manifest.skills.some((s) => s.id === 'design-ai-native'))
check('manifest aiNative counts', manifest.counts.aiNativeSources === 11 && manifest.counts.aiNativePrinciples === 11 && manifest.counts.aiNativePatterns === 8 && manifest.counts.aiNativeOriginalTemplates === 8 && manifest.counts.aiNativeUpstreamSnapshots === 2 && manifest.counts.aiNativeScaffolds === 16 && manifest.counts.aiNativeSchedulingPatterns === 10 && manifest.counts.aiNativeChecklist === 16)
check('manifest aiNative module', manifest.modules.aiNative.principles.length === 11 && manifest.modules.aiNative.patterns.length === 8 && manifest.modules.aiNative.templates.length === 8 && manifest.modules.aiNative.upstream.length === 2 && manifest.modules.aiNative.scheduling.layerCount === 4 && manifest.modules.aiNative.scheduling.patternCount === 10)
check('entry route ai-native present', manifest.routes.some((r) => r.id === 'ai-native' && r.tools.includes('design_ai_native') && r.steps.some((s) => s.includes('design_ai_native({ action: \"scheduling\" })'))) && manifest.workflows.some((w) => w.id === 'ai-native' && w.steps.some((s) => s.includes('design_ai_native'))))
check('entry commands AI-native', manifest.commands.some((c) => c.includes('design-hub ai-native action=list')) && manifest.commands.some((c) => c.includes('design-hub ai-native action=scaffold templateId=ai-agent-chat viewport=desktop')) && manifest.commands.some((c) => c.includes('仅 Host 工具名单（23 个）')) && manifest.commands.some((c) => c.includes('仅技能名单（12 个）')) && manifest.commands.some((c) => c.includes('（23 个工具）')) && fs.readFileSync(path.join(ROOT, 'bin/design-hub.mjs'), 'utf8').includes("'ai-native': 'design_ai_native'"))
check('entry guardrail AI-native boundary', manifest.guardrails.some((g) => g.includes('AI-native 模块边界') && g.includes('不是厂商认证') && g.includes('不调用真实模型')))
const aiGoal = buildDesignEntry({ goal: '设计 AI-native 助手界面，审批门和长任务，并规划 AI 访问调度' })
check('goal routes to ai-native', aiGoal.ok && aiGoal.goalMatches[0].id === 'ai-native' && aiGoal.goalMatches.some((m) => m.id === 'ai-native'))
const goalText = renderEntry(aiGoal)
check('goal render header counts', goalText.includes('23 个工具 / 12 个技能'))
check('goal render includes tool steps & module', goalText.includes('design_ai_native({ action: "principles" })') && goalText.includes('design_ai_native({ action: "scheduling" })') && goalText.includes('## AI-native 模块') && goalText.includes('10 个访问调度模式'))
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
check('MCP manifest 23 tools with AI-native schema', mcpManifest.tools.length === 23 && mcpManifest.tools.some((t) => t.name === 'design_ai_native' && t.inputSchema.properties.action.enum.length === 9 && t.description.includes('AI-native')))
const mcpSource = fs.readFileSync(path.join(ROOT, 'lib/mcp-server.js'), 'utf8')
check('MCP instructions 23 & AI-native', mcpSource.includes('MCP server：23 个设计工具') && mcpSource.includes('design_ai_native：11 条设计原则') && mcpSource.includes('designHubAccessPolicy 是建议参考') && mcpSource.includes('默认 all（23 个）'))
const record = PLUGIN_REGISTRY.find((p) => p.id === 'design-hub') ?? null
check('registry has AI-native tool/skill/capabilities', record !== null && record.tools.includes('design_ai_native') && record.skills.includes('design-ai-native') && ['ai-native-interface-design', 'ai-native-access-scheduling', 'ai-native-prototypes', 'ai-native-upstream-snapshots'].every((c) => record.capabilities.includes(c)) && record.associations.some((a) => a.target === 'ai-native-interface-design' && a.note.includes('design_ai_native')))
check('registry old capabilities preserved', record.tools.includes('design_mobile') && record.tools.length === 23 && record.skills.length === 12)
const docs = ['docs/ai-native.md', 'docs/ai-native-research.md']
check('AI-native docs exist & detailed', docs.every((d) => fs.existsSync(path.join(ROOT, d)) && fs.statSync(path.join(ROOT, d)).size > 4000) && fs.readFileSync(path.join(ROOT, 'docs/ai-native-research.md'), 'utf8').includes('2026 年 11 月底弃用') && fs.readFileSync(path.join(ROOT, 'docs/ai-native.md'), 'utf8').includes('不代表当前运行时已强制实施'))

console.log('design-hub AI-native design & access scheduling: ' + checks + ' checks passed')
