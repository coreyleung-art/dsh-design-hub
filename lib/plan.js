/**
 * design_plan — deterministic design decision + page spec from a short brief.
 *
 * It does not pretend to be a taste model. It turns a brief into the documents a
 * senior designer would start from: direction, system choice with rejected
 * alternatives, token overrides, page sections, states, a11y and the next tool
 * calls. The agent still supplies judgment and implementation.
 */
import { findSystem, SYSTEMS } from './catalog.js'
import { findRecipe, inferRecipe } from './recipes.js'

const FRAMEWORK_ALIASES = {
  react: 'react',
  vue: 'vue',
  svelte: 'svelte',
  angular: 'angular',
  'web components': 'web-components',
  webcomponents: 'web-components',
  'web-components': 'web-components',
  flutter: 'flutter',
}

export function normalizeFramework(value) {
  if (typeof value !== 'string') return ''
  return FRAMEWORK_ALIASES[value.trim().toLowerCase()] || ''
}

export function inferPlatform(brief) {
  const text = String(brief || '').toLowerCase()
  if (/移动|手机|小程序|mobile|app\b|ios|android|结算|checkout/.test(text)) return 'mobile'
  return 'web'
}

export function inferFramework(brief) {
  const text = String(brief || '').toLowerCase()
  for (const [alias, framework] of Object.entries(FRAMEWORK_ALIASES)) {
    if (text.includes(alias)) return framework
  }
  return ''
}

export function inferDirection(brief, darkMode) {
  const text = String(brief || '').toLowerCase()
  const keywords = []
  if (/极简|简洁|minimal|留白/.test(text)) keywords.push('克制', '留白', '强层级')
  if (/高端|premium|精致|luxury/.test(text)) keywords.push('精致', '低饱和', '质感')
  if (/活泼|playful|有趣|友好/.test(text)) keywords.push('友好', '圆润', '轻动效')
  if (/数据密集|dense|紧凑|高密度/.test(text)) keywords.push('高信息密度', '稳定节奏')
  if (/企业|enterprise|b2b|专业/.test(text)) keywords.push('专业', '可信', '工具感')
  if (darkMode) keywords.push('暗色', '低干扰', '高对比')
  if (keywords.length === 0) keywords.push('清晰', '克制', '可信')
  let styleSkill = ''
  if (/极简|简洁|minimal|高端|premium/.test(text)) styleSkill = 'apple-minimal'
  else if (darkMode) styleSkill = 'dark-saas'
  else if (/数据密集|bento|模块/.test(text)) styleSkill = 'bento-grid'
  return { keywords: Array.from(new Set(keywords)).slice(0, 5), styleSkill }
}

function systemReasons(system, context) {
  const reasons = []
  if (context.framework !== '' && system.frameworks.includes(context.framework)) reasons.push('匹配 ' + context.framework)
  if (context.platform === 'mobile' && system.platforms.includes('mobile-web')) reasons.push('移动端实现')
  if (context.product === 'dashboard' && (system.tags.includes('enterprise') || system.tags.includes('admin'))) reasons.push('中后台覆盖')
  if ((context.product === 'marketing-hero' || context.product === 'pricing') && system.tokenFormats.includes('tailwind')) reasons.push('Tailwind 令牌')
  if (system.mappingConfidence === 'high') reasons.push('映射置信度高')
  if (system.components >= 60) reasons.push('组件规模大')
  if (reasons.length === 0) reasons.push('综合契合度 ' + system.frontendFit + '/5')
  return reasons.slice(0, 3)
}

function scoreSystem(system, context) {
  let score = system.frontendFit * 4
  if (context.framework !== '') {
    score += system.frameworks.includes(context.framework) ? 20 : -18
  }
  if (context.platform === 'mobile') {
    if (system.platforms.includes('mobile-web')) score += 22
    else if (system.platforms.includes('web')) score -= 6
  } else if (system.platforms.includes('web')) {
    score += 8
  }
  if (context.product === 'dashboard') {
    if (system.tags.includes('enterprise') || system.tags.includes('admin')) score += 10
    if (system.components >= 60) score += 4
  }
  if (context.product === 'data-table') {
    if (system.components >= 60) score += 8
    if (system.tags.includes('admin') || system.tags.includes('enterprise')) score += 6
  }
  if (context.product === 'marketing-hero') {
    if (system.tokenFormats.includes('tailwind')) score += 8
    if (system.tags.includes('copy-in')) score += 6
  }
  if (context.product === 'mobile-checkout' && system.platforms.includes('mobile-web')) score += 10
  if (context.product === 'pricing' && system.tokenFormats.includes('tailwind')) score += 4
  if (['dashboard', 'settings-form', 'auth', 'data-table'].includes(context.product)) {
    if (system.components >= 50) score += 10
    if (system.components === 0) score -= 15
  }
  if (system.tokenFormats.includes('css-vars')) score += 4
  if (system.tokenFormats.includes('tailwind')) score += context.product === 'marketing-hero' ? 6 : 2
  score += system.mappingConfidence === 'high' ? 6 : -2
  score += system.licenseType === 'open' ? 4 : -8
  if (system.components >= 50) score += 3
  return score
}

function rankSystems(context) {
  return SYSTEMS.map((system) => ({
    system,
    score: scoreSystem(system, context),
    reasons: systemReasons(system, context),
    whyNot: system.frameworks.length > 0 && context.framework !== '' && !system.frameworks.includes(context.framework)
      ? '不支持 ' + context.framework
      : system.platforms.includes('mobile-web') || context.platform === 'web'
        ? '综合契合度低于首选'
        : '平台不匹配',
  })).sort((left, right) => right.score - left.score)
}

function recommendFormat(system, recipeId, brief) {
  const text = String(brief || '').toLowerCase()
  if (system.tokenFormats.includes('tailwind') && (recipeId === 'marketing-hero' || recipeId === 'pricing' || text.includes('tailwind'))) return 'tailwind'
  if (/figma|dtcg|设计令牌管线|style dictionary/.test(text)) return 'dtcg'
  if (system.tokenFormats.includes('css-vars')) return 'css'
  return 'ts'
}

function buildOverrides(brandValue, recipe, platform, density, darkMode) {
  const overrides = []
  if (density === 'compact') overrides.push({ slot: 'space.md', value: '8px', reason: '紧凑密度' })
  if (platform === 'mobile') {
    overrides.push({ slot: 'text.md', value: '16px', reason: '移动端正文与输入防缩放' })
    overrides.push({ slot: 'space.md', value: '16px', reason: '移动端触控留白' })
  }
  if (/^#[0-9a-f]{3,8}$/i.test(brandValue)) {
    overrides.push({ slot: 'color.brand', value: brandValue, reason: '指定品牌色' })
  }
  if (darkMode) overrides.push({ slot: 'dark', value: true, reason: '需要暗色主题' })
  return overrides.filter((entry, index, list) => list.findIndex((item) => item.slot === entry.slot) === index)
}

function sectionsFor(recipe, brief) {
  const text = String(brief || '').toLowerCase()
  const sections = recipe.sections.map((section) => ({
    name: section.name,
    purpose: section.purpose,
    components: section.components.slice(),
    states: section.states.slice(),
  }))
  const main = sections.find((section) => section.name === '主数据区') || sections[2] || sections[0]
  if (main !== undefined) {
    if (/图表|chart|趋势/.test(text) && !main.components.includes('ChartCard')) main.components.push('ChartCard')
    if (/导出|export/.test(text) && !main.components.includes('ExportButton')) main.components.push('ExportButton')
    if (/批量|bulk/.test(text) && !main.components.includes('BulkBar')) main.components.push('BulkBar')
    if (/暗色|dark|主题/.test(text) && !main.components.includes('ThemeToggle')) main.components.push('ThemeToggle')
  }
  if (/sso|单点/.test(text)) {
    const auth = sections.find((section) => section.name === 'SSO')
    if (auth !== undefined && !auth.components.includes('SSOButtons')) auth.components.push('SSOButtons')
  }
  return sections
}

function layoutFor(recipeId, platform) {
  if (platform === 'mobile') return { grid: '4-column', breakpoints: ['360', '390', '430'], maxWidth: '100%' }
  if (recipeId === 'auth') return { grid: '12-column', breakpoints: ['768', '1024', '1280'], maxWidth: '400px' }
  if (recipeId === 'settings-form') return { grid: '12-column', breakpoints: ['768', '1024', '1280'], maxWidth: '640px' }
  if (recipeId === 'marketing-hero' || recipeId === 'pricing') return { grid: '12-column', breakpoints: ['640', '768', '1024', '1280'], maxWidth: '1120px' }
  return { grid: '12-column', breakpoints: ['640', '768', '1024', '1280'], maxWidth: 'fluid' }
}

export function buildPlan(input = {}) {
  const brief = typeof input.brief === 'string' ? input.brief.trim() : ''
  if (brief === '') {
    return { ok: false, error: '需要 brief：一句话描述产品、用户与交付形态。' }
  }
  const recipeId = findRecipe(input.recipe) !== undefined ? input.recipe : inferRecipe(brief)
  const recipe = findRecipe(recipeId)
  const platform = input.platform === 'mobile' || input.platform === 'web' ? input.platform : inferPlatform(brief)
  const framework = normalizeFramework(input.framework) || inferFramework(brief)
  const darkMode = input.darkMode === true || /暗色|深色|dark/.test(brief)
  const density = input.density === 'compact' || /紧凑|dense|高密度/.test(brief) ? 'compact' : 'comfortable'
  const direction = inferDirection(brief, darkMode)
  const brandInput = typeof input.brand === 'string' ? input.brand.trim() : ''
  const briefBrand = brief.match(/#[0-9a-f]{3,8}\b/i)
  const brandValue = /^#[0-9a-f]{3,8}$/i.test(brandInput) ? brandInput : (briefBrand === null ? brandInput : briefBrand[0])
  const context = { product: recipeId, framework, platform }

  const ranked = rankSystems(context)
  const forced = typeof input.systemId === 'string' && input.systemId.trim() !== '' ? findSystem(input.systemId.trim()) : undefined
  if (typeof input.systemId === 'string' && input.systemId.trim() !== '' && forced === undefined) {
    return { ok: false, error: '未知的 systemId：' + input.systemId, hint: '先用 design_catalog({view:"compact"}) 查询。' }
  }
  const selectedEntry = forced === undefined
    ? ranked[0]
    : { system: forced, score: scoreSystem(forced, context), reasons: systemReasons(forced, context) }
  const system = selectedEntry.system
  const rejected = ranked
    .filter((entry) => entry.system.id !== system.id)
    .slice(0, 2)
    .map((entry) => ({ id: entry.system.id, name: entry.system.name, whyNot: entry.whyNot }))
  const resolvedFramework = framework || system.frameworks[0] || 'vanilla'
  const overrides = buildOverrides(brandValue, recipe, platform, density, darkMode)
  const format = recommendFormat(system, recipeId, brief)
  const prefix = typeof input.prefix === 'string' && input.prefix.trim() !== '' ? input.prefix.trim() : 'app'
  const sections = sectionsFor(recipe, brief)
  const components = Array.from(new Set(recipe.components.concat(...sections.map((section) => section.components))))
  const risks = []
  if (system.mappingConfidence === 'partial') risks.push('该系统部分令牌映射为建议值，落地前按版本文档核对。')
  if (!/^#[0-9a-f]{3,8}$/i.test(brandValue)) risks.push('品牌色/字体未提供；交付前必须替换基线值。')
  if (darkMode) risks.push('暗色主题需要单独检查对比度、阴影与品牌色。')
  if (platform === 'mobile' && (recipeId === 'data-table' || recipeId === 'dashboard')) risks.push('表格在小屏需要横向滚动与固定首列。')
  if (recipeId === 'auth') risks.push('错误文案不得泄露账号是否存在。')
  if (recipeId === 'marketing-hero') risks.push('产品截图/客户 Logo 等素材尚未提供。')
  if (system.licenseType === 'commercial') risks.push('该系统为商业许可，注意席位与授权范围。')
  if (framework !== '' && !system.frameworks.includes(framework)) risks.push('所选系统不官方支持 ' + framework + '，需要额外适配。')
  if (platform === 'mobile' && !system.platforms.includes('mobile-web')) risks.push('所选系统不是移动端实现，需评估触控与密度。')

  const openQuestions = [
    '品牌主色、字体与 Logo 是否已有最终值？',
    '内容/文案由谁提供？是否有多语言？',
    recipeId === 'auth' ? '使用邮箱密码、验证码还是企业 SSO？' : '首屏数据来自哪个接口，空/错/慢分别怎么处理？',
    '需要支持暗色主题吗？是否需要跟随系统？',
  ]

  return {
    ok: true,
    brief,
    recipe: { id: recipe.id, name: recipe.name, summary: recipe.summary },
    platform,
    framework: resolvedFramework,
    direction,
    density,
    darkMode,
    decision: {
      context: {
        product: recipe.name,
        audience: platform === 'mobile' ? '移动端用户' : 'Web 用户',
        platform,
        brand: brandValue,
        constraints: Array.isArray(input.constraints) ? input.constraints.slice(0, 8) : [],
      },
      direction,
      system: {
        id: system.id,
        name: system.name,
        why: selectedEntry.reasons.join('；'),
        rejected,
        confidence: system.mappingConfidence,
        score: selectedEntry.score,
      },
      tokens: {
        sourceSystem: system.id,
        format,
        prefix,
        dark: darkMode,
        overrides,
        note: system.mappingNote,
      },
      risks,
      acceptance: recipe.acceptance.concat(['design_validate 无 error']),
    },
    pageSpec: {
      goal: brief,
      sections,
      components,
      layout: layoutFor(recipeId, platform),
      a11y: Array.from(new Set(recipe.a11y.concat([
        '正文对比度 ≥ 4.5:1',
        '所有交互元素有可见焦点',
        '触控目标 ≥ 44px',
        '提供 prefers-reduced-motion 降级',
      ]))),
      responsive: recipe.responsive.concat(['320 / 768 / 1280 三个宽度检查']),
      states: recipe.states,
      acceptance: recipe.acceptance,
      openQuestions,
    },
    assumptions: [
      '平台按 brief 推断为 ' + platform + (input.platform === undefined ? '（可显式覆盖）' : ''),
      '框架按 brief/系统推断为 ' + resolvedFramework + (input.framework === undefined ? '（可显式覆盖）' : ''),
      '密度为 ' + density + '，暗色为 ' + (darkMode ? '开启' : '关闭'),
    ],
    next: [
      {
        tool: 'design_bridge',
        args: { systemId: system.id, format, prefix, naming: 'kebab', dark: darkMode },
        why: '生成基线令牌，替换品牌值后落到项目',
      },
      {
        tool: 'design_validate',
        args: {},
        why: '实现后传入 tokens/css/markup，error 清零再交付',
      },
      {
        tool: 'design_recipe',
        args: { id: recipe.id },
        why: '查看该配方的完整状态与验收清单',
      },
    ],
  }
}

export function renderPlan(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return '计划失败：' + String(value?.error ?? '未知错误')
  }
  const lines = []
  lines.push('# Design plan · ' + value.recipe.name)
  lines.push('')
  lines.push('- 平台：' + value.platform + ' · 框架：' + value.framework + ' · 密度：' + value.density + ' · 暗色：' + (value.darkMode ? '是' : '否'))
  lines.push('- 方向：' + value.direction.keywords.join(' / ') + (value.direction.styleSkill ? '（可加载风格技能 `' + value.direction.styleSkill + '`）' : ''))
  lines.push('')
  lines.push('## 选型')
  lines.push('')
  lines.push('**' + value.decision.system.name + '**（' + value.decision.system.id + '）— ' + value.decision.system.why)
  for (const rejected of value.decision.system.rejected) lines.push('- 未选 `' + rejected.id + '`：' + rejected.whyNot)
  lines.push('')
  lines.push('## 页面结构')
  lines.push('')
  lines.push('| 区块 | 目的 | 组件 | 状态 |')
  lines.push('| --- | --- | --- | --- |')
  for (const section of value.pageSpec.sections) {
    lines.push('| ' + section.name + ' | ' + section.purpose + ' | ' + section.components.join(', ') + ' | ' + section.states.join(', ') + ' |')
  }
  lines.push('')
  lines.push('## 令牌')
  lines.push('')
  lines.push('- 来源系统：' + value.decision.tokens.sourceSystem + ' · 输出：' + value.decision.tokens.format + ' · 前缀：--' + value.decision.tokens.prefix + '-*')
  for (const override of value.decision.tokens.overrides) lines.push('- `' + override.slot + '` → ' + String(override.value) + '：' + override.reason)
  lines.push('')
  if (value.decision.risks.length > 0) {
    lines.push('## 风险')
    lines.push('')
    for (const risk of value.decision.risks) lines.push('- ' + risk)
    lines.push('')
  }
  lines.push('## 下一步')
  lines.push('')
  value.next.forEach((step, index) => lines.push(String(index + 1) + '. `' + step.tool + '` — ' + step.why))
  lines.push('')
  lines.push('## 待确认')
  lines.push('')
  for (const question of value.pageSpec.openQuestions) lines.push('- ' + question)
  return lines.join('\n')
}
