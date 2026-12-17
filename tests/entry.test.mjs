/**
 * AI-native entry tests: design_entry must expose the live capability map,
 * route natural-language goals, list every reusable module and stay aligned
 * with the registered tools, plugin registry, skills and mobile catalogs.
 */
import { readFileSync } from 'node:fs'
import { __internals } from '../index.js'
import { buildDesignEntry, buildDesignEntryManifest, renderEntry, DESIGN_ENTRY_VERSION, DESIGN_ENTRY_SECTIONS } from '../lib/entry.js'
import { getRegistry } from '../lib/plugin-registry.js'
import { runMobile, renderMobileList } from '../lib/mobile.js'
import { DESIGN_PROMPT_SECTION, DESIGN_SKILLS, CLI_SKILL_CONTENT } from '../lib/skill.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const manifest = buildDesignEntryManifest()
const entry = buildDesignEntry()
const overview = renderEntry(entry)
const registryEntry = getRegistry('design-hub')
const PORTABLE_MASTER = readFileSync(new URL('../skills/design-master.md', import.meta.url), 'utf8')
const PORTABLE_CLI = readFileSync(new URL('../skills/design-hub-cli.md', import.meta.url), 'utf8')

check('entry version', DESIGN_ENTRY_VERSION === 1 && entry.entryVersion === 1)
check('entry identity', entry.name === '设计中心' && entry.englishName === 'Design Hub' && entry.version === JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version)
check('entry ok/action', entry.ok === true && entry.action === 'entry' && entry.mode === 'overview')
check('24 tools', manifest.counts.tools === 24 && manifest.tools.length === 24)
check('14 skills', manifest.counts.skills === 14 && manifest.skills.length === 14 && manifest.skills.some((skill) => skill.id === 'design-dsh-plugin') && manifest.skills.some((skill) => skill.id === 'design-ai-native'))
check('systems/engines/slots', manifest.counts.systems === 22 && manifest.counts.engines === 23 && manifest.counts.slots === 12 && manifest.modules.catalog.systems.length === 22 && manifest.modules.catalog.engines.length === 23 && manifest.modules.catalog.systems.some((item) => item.id === 'dsh-plugin') && manifest.modules.catalog.engines.some((item) => item.id === 'dsh-plugin-engine'))
check('8 recipes', manifest.counts.recipes === 8 && manifest.modules.recipes.length === 8)
check('8 mobile templates + 8 scaffolds', manifest.counts.mobileTemplates === 8 && manifest.counts.mobileScaffolds === 8 && manifest.modules.mobile.templates.length === 8 && manifest.modules.mobile.scaffolds.length === 8)
check('25 kit modules / 5 categories', manifest.counts.mobileKitModules === 25 && manifest.counts.mobileKitCategories === 5 && manifest.modules.mobile.kit.total === 25 && manifest.modules.mobile.kit.categories.length === 5)
check('P2 extension providers manifest counts', manifest.counts.mobileAuthExtensionProviders === 4 && manifest.counts.mobileAuthExtensionVariants === 8 && manifest.counts.mobileAuthExtensionSources === 22 && manifest.counts.mobileAuthExtensionConformanceCases === 21 && manifest.modules.mobile.authExtensionProviders.length === 4 && manifest.modules.mobile.authExtensionProviders.some((item) => item.id === 'passkey' && item.variantIds.join(',') === 'platform-authenticator,cross-device-hybrid') && manifest.modules.mobile.authExtensionProviders.some((item) => item.id === 'enterprise-sso' && item.variantIds.length === 2) && manifest.modules.mobile.authExtensionCatalog.packVersion === '2026.12.3' && manifest.modules.mobile.authExtensionCatalog.sourceCount === 22)
check('16 auth components / 7 categories / contracts', manifest.counts.mobileAuthComponents === 16 && manifest.counts.mobileAuthComponentCategories === 7 && manifest.counts.mobileAuthP0Components === 8 && manifest.counts.mobileAuthP1Components === 8 && manifest.counts.mobileAuthErrorCodes === 17 && manifest.counts.mobileAuthConformanceCases === 17 && manifest.modules.mobile.authComponents.length === 16 && manifest.modules.mobile.authComponents.filter((item) => item.phase === 'P1').length === 8 && manifest.modules.mobile.authComponents.some((item) => item.id === 'account-recovery-panel' && item.phase === 'P1') && manifest.modules.mobile.authComponents.some((item) => item.id === 'third-party-sdk-notice') && manifest.modules.mobile.authComponentCategories.map((category) => category.id + ':' + category.count).join(',') === 'entry:1,authorize:4,binding:2,account:1,recovery-security:3,sessions:3,privacy:2' && manifest.modules.mobile.authContracts.version === '1.0.0' && manifest.modules.mobile.authContracts.errorCodes === 17)
check('kit categories 5 each', manifest.modules.mobile.kit.categories.every((category) => category.components.length === 5 && category.label.length > 0))
check('gesture module ids', manifest.modules.mobile.kit.categories.find((category) => category.id === 'gesture').components.map((item) => item.id).join(',') === 'pull-refresh,drag-sort,swipe-dismiss,long-press-menu,double-tap-zoom')
check('manifest fresh copy', (() => { manifest.tools[0].use = 'mutated'; const fresh = buildDesignEntryManifest(); return fresh.tools[0].use !== 'mutated' })())

// Tool index alignment with the plugin registry and actual registered tool definition.
const names = manifest.tools.map((tool) => tool.name)
check('tool names unique', new Set(names).size === 24)
check('tool set equals registry', names.slice().sort().join(',') === registryEntry.tools.slice().sort().join(',') && registryEntry.tools.length === 24 && names.includes('design_dsh'))
check('registry advertises AI entry', registryEntry.capabilities.includes('ai-entry') && registryEntry.capabilities.includes('capability-map') && registryEntry.capabilities.includes('ai-goal-routing') && registryEntry.associations.some((item) => item.target === 'ai-capability-entry'))
const definition = __internals.entryDefinition()
check('tool definition name', definition.name === 'design_entry')
const mobileDefinition = __internals.mobileDefinition()
check('design_mobile schema reflects gesture catalog', mobileDefinition.description.includes('25 个交互部件与手势模块') && mobileDefinition.description.includes('手势动作') && mobileDefinition.parameters.properties.category.description.includes('gesture') && mobileDefinition.parameters.properties.componentId.description.includes('double-tap-zoom') && !mobileDefinition.description.includes('20 个组件'))
check('tool schema goal/section', typeof definition.parameters.properties.goal.description === 'string' && definition.parameters.properties.section.enum.join(',') === DESIGN_ENTRY_SECTIONS.join(',') && definition.parameters.additionalProperties === false)
const toolResult = await definition.execute({ section: 'tools' })
check('tool executes', toolResult.ok === true && toolResult.action === 'entry' && toolResult.section === 'tools' && toolResult.tools.length === 24)
const toolText = definition.output.render({}, toolResult).map((block) => block.text).join('\n')
check('tool renders markdown', toolText.startsWith('# 设计中心 · AI 入口') && toolText.includes('## 工具速查（24）'))
const defaultTool = await definition.execute({})
check('tool default overview', defaultTool.mode === 'overview' && renderEntry(defaultTool).includes('30 秒知道这里有什么'))
check('tool invalid section fallback', (await definition.execute({ section: 'nope' })).section === 'overview')

// Overview must really enumerate the module shelf, not just counts.
check('overview compact', overview.length > 4500 && overview.length < 22000)
check('overview counts', overview.includes('24 个工具') && overview.includes('14 个技能') && overview.includes('22 个设计系统') && overview.includes('23 个设计引擎') && overview.includes('25 个部件/手势模块（5 类）') && overview.includes('7 个登录交互原型模板') && overview.includes('5 个跨 App 授权登录逻辑模板（4 家 Provider）') && overview.includes('16 个授权标准部件（P0 8 + P1 8，7 类）') && overview.includes('4 家 P2 扩展 Provider（8 变体）') && overview.includes('8 个页面配方') && overview.includes('DSH 插件 UI / 交互设计'))
check('overview all tool names', names.every((name) => overview.includes('`' + name + '`')))
check('overview all kit ids', manifest.modules.mobile.kit.categories.flatMap((category) => category.components).every((item) => overview.includes(item.id)))
check('overview all template ids', manifest.modules.mobile.templates.every((item) => overview.includes(item.id)))
check('overview all recipe ids', manifest.modules.recipes.every((item) => overview.includes(item.id)))
check('overview category labels', ['输入与操作', '选择控件', '反馈与浮层', '结构与手势', '手势动作'].every((label) => overview.includes(label)))
check('overview includes guardrails', overview.includes('## 护栏') && overview.includes('design_validate 有 error 不得交付') && overview.includes('design_gate'))
check('overview next calls', overview.includes('section: "modules"') && overview.includes('category: "gesture"') && overview.includes('design-hub entry'))
check('overview MCP commands', overview.includes('design-hub mcp --print-config') && overview.includes('design-hub-mcp --tools core') && overview.includes('9 个高频工具'))
check('overview routes', overview.includes('## 按目标直接走') && overview.includes('移动规范 / 三端模板 / 部件库 / 手势模块') && overview.includes('DSH 插件 UI / 交互设计（设计引擎与令牌）') && overview.includes('平面 / 海报 / 印刷 / 印前预检') && overview.includes('3D 资产审阅 / 转台 / Blender 渲染') && overview.includes('视频 / 动效 / 字幕 / 关键帧审阅'))

// Section filtering.
const toolsText = renderEntry(buildDesignEntry({ section: 'tools' }))
check('tools section', toolsText.includes('## 工具速查（24）') && names.every((name) => toolsText.includes('`' + name + '`')) && toolsText.includes('actions：list / profile / tokens') && !toolsText.includes('## 模块货架') && !toolsText.includes('## 按目标直接走'))
const modulesText = renderEntry(buildDesignEntry({ section: 'modules' }))
check('modules section', modulesText.includes('## 部件与手势模块') && modulesText.includes('### 手势动作（gesture，5）') && modulesText.includes('## 登录交互原型模板（7）') && modulesText.includes('## 跨 App 授权登录逻辑模板（5：统一身份链 + wecom / wechat / douyin / alipay）') && modulesText.includes('## 授权登录与账号安全标准部件（16 个 / 7 类；P0 8 + P1 8）') && modulesText.includes('`identity-chain`（orchestration）') && modulesText.includes('web-qr-login') && modulesText.includes('`auth-result-recovery`') && modulesText.includes('`account-recovery-panel`') && modulesText.includes('`third-party-sdk-notice`') && modulesText.includes('## P2 扩展 Provider 标准件（4 家 / 8 个实现变体）') && modulesText.includes('`passkey`') && modulesText.includes('`enterprise-sso`') && modulesText.includes('专项一致性场景 21 个') && modulesText.includes('AuthErrorTaxonomy 17 个标准错误码') && !modulesText.includes('## 工具速查'))
check('modules full systems', manifest.modules.catalog.systems.every((item) => modulesText.includes('`' + item.id + '` ' + item.name)))
check('modules full components names', ['拖拽排序 DragSort', '双击放大 DoubleTapZoom', '下拉刷新 PullToRefresh', '滑动关闭 SwipeDismiss', '长按菜单 LongPressMenu'].every((name) => modulesText.includes(name)))
const routesText = renderEntry(buildDesignEntry({ section: 'routes' }))
check('routes section', routesText.includes('## 按目标直接走（完整步骤）') && routesText.includes('design_video({ action: "frames"') && routesText.includes('关键词：') && !routesText.includes('## 工具速查'))
const workflowsText = renderEntry(buildDesignEntry({ section: 'workflows' }))
check('workflows section', workflowsText.includes('从 brief 到可验收页面') && workflowsText.includes('移动规范 / 样板 / 部件与手势库') && workflowsText.includes('design_gate({ action: "qa"') && !workflowsText.includes('## 工具速查'))
const commandsText = renderEntry(buildDesignEntry({ section: 'commands' }))
check('commands section', commandsText.includes('design-hub entry --json') && commandsText.includes('design-hub mobile action=kit platformId=ios') && commandsText.includes('design-hub mobile action=auth-components') && commandsText.includes('design-hub mobile action=auth-components phase=P1') && commandsText.includes('design-hub mobile action=auth-component componentId=account-recovery-panel platformId=ios') && commandsText.includes('design-hub mobile action=auth-kit platformId=ios') && commandsText.includes('design-hub mobile action=auth-contracts') && commandsText.includes('design-hub mobile action=auth-providers') && commandsText.includes('design-hub mobile action=auth-provider providerId=passkey variantId=platform-authenticator') && commandsText.includes('design-hub mobile action=auth-provider providerId=enterprise-sso variantId=saml2-websso') && commandsText.includes('design_entry({ section: "modules" })'))
check('commands section MCP', commandsText.includes('design-hub mcp --print-config --tools core') && commandsText.includes('design-hub-mcp --tools core'))
const guardrailsText = renderEntry(buildDesignEntry({ section: 'guardrails' }))
check('guardrails section', guardrailsText.includes('official / official-source 与 adapter') && guardrailsText.includes('移动样板/部件库是原创 HTML 演示起点') && guardrailsText.includes('授权标准部件与契约边界') && guardrailsText.includes('unknown/to_verify') && guardrailsText.includes('P1 账号安全与恢复部件边界') && guardrailsText.includes('P2 扩展 Provider 标准件边界') && guardrailsText.includes('不是平台官方 SDK') && !guardrailsText.includes('## 工具速查'))
const allText = renderEntry(buildDesignEntry({ section: 'all' }))
check('all section complete', allText.includes('## 工具速查（24）') && allText.includes('## 设计系统（22）') && allText.includes('## 设计引擎（23）') && allText.includes('## 登录交互原型模板（7）') && allText.includes('## 跨 App 授权登录逻辑模板（5：统一身份链 + wecom / wechat / douyin / alipay）') && allText.includes('## 授权登录与账号安全标准部件（16 个 / 7 类；P0 8 + P1 8）') && allText.includes('`account-recovery-panel`') && allText.includes('## P2 扩展 Provider 标准件（4 家 / 8 个实现变体）') && allText.includes('`enterprise-sso`') && allText.includes('## 按目标直接走（完整步骤）') && allText.includes('## 常用工作流') && allText.includes('## CLI 与下钻') && allText.includes('## 护栏'))
check('render failure graceful', renderEntry({ ok: false, error: 'boom' }).includes('boom') && renderEntry(null).includes('读取失败'))

// Natural-language goal routing.
const byGoal = (goal) => buildDesignEntry({ goal })
const matchedIds = (goal) => byGoal(goal).goalMatches.map((item) => item.id)
const goalText = (goal) => renderEntry(byGoal(goal))
const mobileGoal = '给移动端做一个可以拖拽排序的手势组件'
check('mobile goal route', matchedIds(mobileGoal)[0] === 'mobile' && byGoal(mobileGoal).matched === true)
check('mobile goal single focused route', matchedIds(mobileGoal).join(',') === 'mobile')
const mobileGoalText = goalText(mobileGoal)
check('mobile goal rendered', mobileGoalText.startsWith('# 设计中心 · 按目标出发') && mobileGoalText.includes('命中关键词') && mobileGoalText.includes('design_mobile({ action: "components", category: "gesture" })') && mobileGoalText.includes('drag-sort') && mobileGoalText.includes('pull-refresh') && mobileGoalText.includes('25 个部件/手势模块'))
check('mobile goal relevant tools', byGoal(mobileGoal).tools.filter((tool) => tool.name === 'design_mobile').length === 1 && mobileGoalText.includes('`design_mobile` — iOS / Android / HarmonyOS'))
check('poster goal graphic', matchedIds('做一张 A4 海报，出血 3mm，300dpi 印刷') [0] === 'graphic' && goalText('做一张 A4 海报，出血 3mm，300dpi 印刷').includes('design_graphic({ action: "formats" })') && goalText('做一张 A4 海报，出血 3mm，300dpi 印刷').includes('design_graphic({ action: "plan"'))
check('glb goal 3d', matchedIds('审阅这个 GLB 模型并渲染转台') [0] === 'model3d' && goalText('审阅这个 GLB 模型并渲染转台').includes('design_3d({ action: "inspect", path: "<model.glb>" })') && goalText('审阅这个 GLB 模型并渲染转台').includes('render'))
check('video goal', matchedIds('检查视频字幕与黑帧，导出关键帧') [0] === 'video' && goalText('检查视频字幕与黑帧，导出关键帧').includes('design_video({ action: "inspect", path: "<video.mp4>" })'))
check('tokens goal', matchedIds('给现有主题换肤，导出暗色令牌和 CSS 变量') [0] === 'tokens' && goalText('给现有主题换肤，导出暗色令牌和 CSS 变量').includes('design_tokens({ systemId: "<id>", tokens: "<现有令牌>" })') && goalText('给现有主题换肤，导出暗色令牌和 CSS 变量').includes('design_export'))
check('prototype goal', matchedIds('保存原型截图并做无障碍验收') [0] === 'prototype-qa' && goalText('保存原型截图并做无障碍验收').includes('design_evidence({ action: "capture"'))
check('web ui goal', matchedIds('帮我设计一个仪表盘页面') [0] === 'web-ui' && goalText('帮我设计一个仪表盘页面').includes('design_plan({ brief: "<产品、用户、平台、约束>" })'))
const loginGoal = '帮我设计一个登录页'
const loginGoalText = goalText(loginGoal)
check('login goal routes to auth-login', matchedIds(loginGoal)[0] === 'auth-login' && loginGoalText.includes('登录页交互原型 / 跨 App 授权登录逻辑') && loginGoalText.includes('design_mobile({ action: "login-templates" })') && loginGoalText.includes('design_mobile({ action: "auth-flow", flowId: "identity-chain" })') && loginGoalText.includes('design_mobile({ action: "login-scaffold", templateId: "auth-entry", platformId: "ios" })') && loginGoalText.includes('design_mobile({ action: "auth-components" })') && loginGoalText.includes('design_mobile({ action: "auth-contracts" })') && loginGoalText.includes('design_mobile({ action: "auth-components", phase: "P1" })') && loginGoalText.includes('design_mobile({ action: "auth-component", componentId: "account-recovery-panel", platformId: "ios" })') && loginGoalText.includes('design_mobile({ action: "auth-providers" })') && loginGoalText.includes('design_mobile({ action: "auth-provider", providerId: "passkey", variantId: "platform-authenticator" })'))
const wecomGoal = '做一个企业微信授权登录页，支持微信、抖音、支付宝身份链条'
check('auth providers goal', matchedIds(wecomGoal)[0] === 'auth-login' && goalText(wecomGoal).includes('design_mobile({ action: "auth-flows" })') && goalText(wecomGoal).includes('`design_mobile` — iOS / Android / HarmonyOS'))
check('system goal', matchedIds('帮我做设计系统选型和计划') [0] === 'design-system' && goalText('帮我做设计系统选型和计划').includes('design_catalog({ view: "compact", query: "<可选关键词>" })'))
check('comfy goal', matchedIds('用 ComfyUI 生成一组图并采集结果') [0] === 'comfy-run' && goalText('用 ComfyUI 生成一组图并采集结果').includes('design_run({ action: "preflight"'))
check('assets goal', matchedIds('把本轮文稿登记到资产库并放到画布') [0] === 'workbench-assets' && goalText('把本轮文稿登记到资产库并放到画布').includes('design_asset({ action: "register"'))
check('memory goal', matchedIds('读取项目设计记忆并记录决策例外') [0] === 'project-memory' && goalText('读取项目设计记忆并记录决策例外').includes('design_context({ action: "get" })'))
check('registry goal', matchedIds('查看插件能力登记和工具清单') [0] === 'capability-registry' && goalText('查看插件能力登记和工具清单').includes('design_registry({ action: "list" })'))
const dshGoal = '给 DSH 做一个插件设置页，用它的设计引擎和令牌'
check('dsh plugin goal route', matchedIds(dshGoal)[0] === 'dsh-plugin' && matchedIds(dshGoal).join(',') === 'dsh-plugin' && byGoal(dshGoal).matched === true)
const dshGoalText = goalText(dshGoal)
check('dsh goal rendered', dshGoalText.includes('DSH 插件 UI / 交互设计（设计引擎与令牌）') && dshGoalText.includes('design_dsh({ action: "tokens", theme: "light" })') && dshGoalText.includes('design_dsh({ action: "patterns", patternId: "settings-form" })') && dshGoalText.includes('design_dsh({ action: "audit", css, markup, code })') && dshGoalText.includes('`design_dsh` — DSH 插件 UI 与交互设计专用设计引擎'))
check('orientation goal', matchedIds('第一次来，不知道用哪个工具，有什么能力') [0] === 'orientation' && goalText('第一次来，不知道用哪个工具，有什么能力').includes('design_entry({ section: "modules" })'))
const noMatch = byGoal('帮我订一份午饭')
check('no match graceful', noMatch.matched === false && noMatch.goalMatches.length === 0 && renderEntry(noMatch).includes('没有直接命中关键词') && renderEntry(noMatch).includes('模块速览') && renderEntry(noMatch).includes('25 个部件/手势模块'))
check('goal with section keeps goals', byGoal('移动端手势组件').mode === 'goal' && byGoal('移动端手势组件').section === 'overview')

// Mobile list must be self-describing too.
const mobileList = runMobile({ action: 'list' })
check('mobile list scaffolds', mobileList.scaffolds.length === 8 && mobileList.counts.scaffolds === 8)
check('mobile list components', mobileList.components.length === 25 && mobileList.counts.kitModules === 25 && mobileList.counts.kitCategories === 5)
check('mobile list categories', mobileList.kit.categories.map((category) => category.id + ':' + category.count).join(',') === 'input:5,selection:5,feedback:5,structure:5,gesture:5')
check('mobile list actions', mobileList.actions.includes('scaffold') && mobileList.actions.includes('components') && mobileList.actions.includes('component') && mobileList.actions.includes('kit') && mobileList.actions.includes('login-templates') && mobileList.actions.includes('login-scaffold') && mobileList.actions.includes('auth-flow') && mobileList.actions.includes('auth-components') && mobileList.actions.includes('auth-component') && mobileList.actions.includes('auth-kit') && mobileList.actions.includes('auth-contracts'))
check('mobile list component metadata', mobileList.components.find((item) => item.id === 'drag-sort').categoryLabel === '手势动作' && mobileList.components.some((item) => item.id === 'pull-refresh'))
const listText = renderMobileList(mobileList)
check('mobile list render', listText.includes('## 流程样板（8 × 三端可交互 HTML）') && listText.includes('## 部件与手势模块（25 个 / 5 类）') && listText.includes('`gesture` 手势动作 · 5 个') && listText.includes('design_mobile action=kit platformId=ios') && listText.includes('## 登录交互原型模板（7 × 三端可交互 HTML）') && listText.includes('## 跨 App 授权登录逻辑模板（5：统一身份链 + wecom / wechat / douyin / alipay）') && listText.includes('## 授权登录标准部件（16 个 / 7 类；P0 8 + P1 8）') && listText.includes('`account-recovery-panel`') && listText.includes('P1 · 账号恢复与安全验证') && listText.includes('## P2 扩展 Provider 标准件（4 家 / 8 个实现变体）') && listText.includes('design_mobile action=auth-providers') && listText.includes('design_mobile action=login-templates') && listText.includes('design_mobile action=auth-flows') && listText.includes('design_mobile action=auth-components') && listText.includes('17 个 AUTH_* 错误码'))
check('mobile list existing fields intact', mobileList.platforms.length === 3 && mobileList.templates.length === 8 && mobileList.counts.tokens === 241 && listText.includes('## 平台') && listText.includes('## 原创移动模板'))

// Runtime prompt and skill copies carry the entry guidance.
check('system prompt entry-first', DESIGN_PROMPT_SECTION.text.includes('design_entry({})') && DESIGN_PROMPT_SECTION.text.includes('design_entry({ goal') && DESIGN_PROMPT_SECTION.text.includes('25 个部件/手势模块') && DESIGN_PROMPT_SECTION.text.includes('7 个登录交互原型模板') && DESIGN_PROMPT_SECTION.text.includes('5 个跨 App 授权登录逻辑模板') && DESIGN_PROMPT_SECTION.text.includes('16 个授权标准部件（P0 8 + P1 8，7 类）') && DESIGN_PROMPT_SECTION.text.includes('4 家 P2 扩展 Provider（8 变体）') && DESIGN_PROMPT_SECTION.text.includes('auth-providers') && DESIGN_PROMPT_SECTION.text.includes('auth-provider') && DESIGN_PROMPT_SECTION.text.includes('login-templates') && DESIGN_PROMPT_SECTION.text.includes('auth-components') && DESIGN_PROMPT_SECTION.text.includes('auth-contracts'))
check('system prompt mentions MCP', DESIGN_PROMPT_SECTION.text.includes('design-hub mcp --print-config') && DESIGN_PROMPT_SECTION.text.includes('design-hub-mcp') && DESIGN_PROMPT_SECTION.text.includes('docs/mcp.md'))
const master = DESIGN_SKILLS.find((skill) => skill.name === 'design-master')
const cliSkill = DESIGN_SKILLS.find((skill) => skill.name === 'design-hub-cli')
check('design-master skill description mentions entry', master.description.includes('design_entry') && master.whenToUse.includes('设计中心'))
check('design-master embedded entry section', master.content.includes('## 进入后第一步（AI native 入口）') && master.content.includes('design_entry({})') && master.content.includes('24 个工具') && master.content.includes('14 个技能') && master.content.includes('25 个部件/手势模块') && master.content.includes('design-dsh-plugin'))
check('design-master portable entry section', PORTABLE_MASTER.includes('## 进入后第一步（AI native 入口）') && PORTABLE_MASTER.includes("`design_entry({ section: 'modules' })`") && PORTABLE_MASTER.includes('`design_mobile`：iOS/Android/HarmonyOS'))
check('design-master MCP routing', master.content.includes('design-hub-mcp') && master.content.includes('design-hub mcp --print-config') && PORTABLE_MASTER.includes('design-hub-mcp') && PORTABLE_MASTER.includes('docs/mcp.md'))
check('design-master embedded tool list updated', master.content.includes('`design_entry`：AI 入口与能力地图') && master.content.includes('`design_mobile`：iOS/Android/HarmonyOS') && master.content.includes('16 个授权标准部件（P0 8 + P1 8') && master.content.includes('auth-contracts') && master.content.includes('auth-providers') && master.content.includes('`design_registry`：'))
check('cli skill entry updated', CLI_SKILL_CONTENT.includes('24 个工具') && CLI_SKILL_CONTENT.includes('14 个技能') && CLI_SKILL_CONTENT.includes('design-hub entry 移动端手势组件') && CLI_SKILL_CONTENT.includes('design-hub mobile action=auth-components') && CLI_SKILL_CONTENT.includes('design-hub mobile action=auth-providers') && CLI_SKILL_CONTENT.includes('design-hub mobile action=auth-provider providerId=passkey') && CLI_SKILL_CONTENT.includes('design_entry') && !CLI_SKILL_CONTENT.includes('20 个工具'))
check('portable cli skill matches entry', PORTABLE_CLI.includes('24 个工具') && PORTABLE_CLI.includes('14 个技能') && PORTABLE_CLI.includes('design-hub entry --json') && PORTABLE_CLI.includes('design-hub call design_entry section=modules'))
check('cli skill includes MCP adapter', CLI_SKILL_CONTENT.includes('## MCP 适配器（stdio，给其他 AI 客户端）') && CLI_SKILL_CONTENT.includes('design-hub mcp --print-config --tools core') && CLI_SKILL_CONTENT.includes('2025-11-25') && PORTABLE_CLI.includes('## MCP 适配器（stdio，给其他 AI 客户端）') && PORTABLE_CLI.includes('docs/mcp.md'))
check('design-mobile skill mentions list', DESIGN_SKILLS.find((skill) => skill.name === 'design-mobile').content.includes("design_entry({ goal: '移动端 …' })") && DESIGN_SKILLS.find((skill) => skill.name === 'design-mobile').content.includes('25 个部件/手势模块'))

console.log('design-hub AI entry: ' + String(checks) + ' checks passed')
