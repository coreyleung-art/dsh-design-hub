/**
 * Design Hub bridge — turn one design system's token architecture into a
 * frontend-ready contract.
 *
 * The generator is deliberately pure: the same function feeds the HTTP route
 * (panel preview), the `design_bridge` tool (agent), and the tests. It does not
 * invent brand values; it emits the neutral baseline from `SLOTS` plus the
 * *source token name* for every slot so the handoff stays auditable.
 */
import { findEngine, findSystem, resolveSourceToken, SLOTS, SLOT_GROUPS } from './catalog.js'
import { DSH_DESIGN_SYSTEM_ID, dshTokenPack } from './dsh-design.js'

export const FORMATS = [
  {
    id: 'dtcg',
    label: 'DTCG JSON',
    file: 'tokens.json',
    language: 'json',
    hint: 'W3C 设计令牌格式，跨工具事实源',
  },
  {
    id: 'css',
    label: 'CSS 变量',
    file: 'tokens.css',
    language: 'css',
    hint: '浏览器原生消费，引入即用',
  },
  {
    id: 'tailwind',
    label: 'Tailwind v4',
    file: 'theme.css',
    language: 'css',
    hint: '@theme 令牌 + 工具类命名空间',
  },
  {
    id: 'style-dictionary',
    label: 'Style Dictionary',
    file: 'sd.config.mjs',
    language: 'js',
    hint: '多端编译管线：CSS / JS / iOS / Android',
  },
  {
    id: 'ts',
    label: 'TypeScript',
    file: 'contract.ts',
    language: 'ts',
    hint: '类型安全的应用主题契约',
  },
]

export const NAMINGS = [
  { id: 'kebab', label: 'kebab-case' },
  { id: 'camel', label: 'camelCase' },
]

const DEFAULT_PREFIX = 'ds'
const GROUP_ORDER = ['color', 'radius', 'space', 'font', 'text', 'shadow', 'motion']

function sanitizePrefix(value) {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .replace(/^-+|-+$/g, '')
  return normalized === '' ? DEFAULT_PREFIX : normalized.slice(0, 24)
}

function sanitizeNaming(value) {
  return value === 'camel' ? 'camel' : 'kebab'
}

function normalizeFormat(value) {
  return FORMATS.some((format) => format.id === value) ? value : 'css'
}

/** `color.fg.muted` → `colorFgMuted` (camel) or `color-fg-muted` (kebab). */
export function tokenKey(slotId, naming) {
  const parts = slotId.split('.')
  if (naming !== 'camel') return parts.join('-')
  return parts
    .map((part, index) => (index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join('')
}

export function cssVarName(prefix, slotId, naming) {
  return '--' + prefix + '-' + tokenKey(slotId, naming)
}

function rowsFor(system, naming, prefix) {
  // DSH Plugin UI has real, versioned core values in its dedicated engine.
  // Other catalog systems retain Design Hub's neutral baseline until a system
  // specific token pack is supplied; DSH must never emit the generic blue/
  // rounded baseline because its brand-primary is neutral ink and tokens are
  // sourced from the installed DSH theme.
  const dshCore = system.id === DSH_DESIGN_SYSTEM_ID ? dshTokenPack('light') : null
  return SLOTS.map((slot) => {
    const sourceToken = resolveSourceToken(system, slot.id)
    return {
      id: slot.id,
      group: slot.group,
      type: slot.type,
      label: slot.label,
      hint: slot.hint,
      value: dshCore === null ? slot.light : dshCore.tokens[slot.id],
      darkValue: dshCore === null ? slot.dark : dshCore.darkTokens[slot.id],
      key: tokenKey(slot.id, naming),
      cssVar: cssVarName(prefix, slot.id, naming),
      sourceToken,
      mapped: sourceToken !== '',
    }
  })
}

function groupRows(rows) {
  const grouped = new Map()
  for (const id of GROUP_ORDER) grouped.set(id, [])
  for (const row of rows) {
    if (!grouped.has(row.group)) grouped.set(row.group, [])
    grouped.get(row.group).push(row)
  }
  return Array.from(grouped.entries()).filter(([, items]) => items.length > 0)
}

function dtcgDocument(system, rows, dark) {
  const darkValues = {}
  const root = {
    $description: system.name + ' 语义令牌的统一契约（Design Hub 生成）',
    $extensions: {
      'design-hub': {
        version: 1,
        sourceSystem: system.id,
        sourceName: system.name,
        confidence: system.mappingConfidence,
        note: system.mappingNote,
        dark: darkValues,
      },
    },
  }

  for (const row of rows) {
    const path = row.id.split('.')
    let node = root
    for (let index = 0; index < path.length - 1; index += 1) {
      const segment = path[index]
      if (node[segment] === undefined || typeof node[segment] !== 'object') node[segment] = {}
      node = node[segment]
    }
    const leaf = path[path.length - 1]
    node[leaf] = {
      $type: row.type,
      $value: row.value,
      $description: row.label + (row.sourceToken === '' ? '' : ' · 来源 ' + system.name + ' / ' + row.sourceToken),
    }
    if (dark && row.darkValue !== row.value) darkValues[row.id] = row.darkValue
  }

  return root
}

function cssFile(system, rows, prefix, naming, dark) {
  const lines = []
  lines.push('/*')
  lines.push(' * Design Hub · 统一设计令牌契约')
  lines.push(' * 来源：' + system.name + '（' + system.license + '）')
  lines.push(' * 映射：语义槽位 → 该系统的公开令牌命名（confidence: ' + system.mappingConfidence + '）')
  lines.push(' * 提示：' + system.mappingNote)
  lines.push(system.id === DSH_DESIGN_SYSTEM_ID
    ? ' * 生成：Design Hub · 已填入本机 DSH 0.3.0-rc.2 核心令牌；插件应直接消费宿主 var(--dsw-*)，不要用此文件覆盖宿主令牌（仅作独立预览/交接参考）'
    : ' * 生成：Design Hub · 请把基线值替换为品牌实际值')
  lines.push(' */')
  lines.push('')
  lines.push(':root {')
  for (const [group, items] of groupRows(rows)) {
    lines.push('  /* ' + (SLOT_GROUPS[group] ?? group) + ' */')
    for (const row of items) {
      const comment = row.sourceToken === '' ? '' : ' /* ' + row.sourceToken + ' */'
      lines.push('  ' + row.cssVar + ': ' + row.value + ';' + comment)
    }
  }
  lines.push('}')
  if (dark) {
    lines.push('')
    lines.push(system.id === DSH_DESIGN_SYSTEM_ID
      ? '/* 暗色覆盖：DSH 宿主使用 body[data-ds-dark-theme]；插件优先直接消费 var(--dsw-*) 而不是复制这些值 */'
      : '/* 暗色覆盖：按需改成 [data-theme="dark"] 或 .dark 选择器 */')
    lines.push(system.id === DSH_DESIGN_SYSTEM_ID ? 'body[data-ds-dark-theme] {' : '[data-theme="dark"] {')
    for (const row of rows) {
      if (row.darkValue === row.value) continue
      lines.push('  ' + row.cssVar + ': ' + row.darkValue + ';')
    }
    lines.push('}')
  }
  lines.push('')
  lines.push('/* 命名参考（' + naming + '）：' + rows.map((row) => row.key).join(', ') + ' */')
  return lines.join('\n')
}

function tailwindNamespace(row) {
  const rest = row.id.split('.').slice(1).join('-')
  const prefixPart = row.prefix
  switch (row.group) {
    case 'color':
      return '--color-' + prefixPart + '-' + rest
    case 'radius':
      return '--radius-' + prefixPart + '-' + rest
    case 'space':
      return '--spacing-' + prefixPart + '-' + rest
    case 'font':
      return '--font-' + prefixPart + '-' + rest
    case 'text':
      return '--text-' + prefixPart + '-' + rest
    case 'shadow':
      return '--shadow-' + prefixPart + '-' + rest
    default:
      return '--' + prefixPart + '-' + rest
  }
}

function tailwindFile(system, rows, prefix, dark) {
  const themeRows = rows.filter((row) => row.group !== 'motion')
  const motionRows = rows.filter((row) => row.group === 'motion')
  const lines = []
  lines.push('/*')
  lines.push(' * Design Hub · Tailwind v4 主题令牌')
  lines.push(' * 来源：' + system.name + ' · 命名空间前缀：' + prefix)
  lines.push(' * 用法：把本文件作为应用 CSS 入口的一部分，@theme 会生成对应工具类。')
  lines.push(' */')
  lines.push('')
  lines.push('@import "tailwindcss";')
  lines.push('')
  lines.push('@theme {')
  for (const row of themeRows) {
    const name = tailwindNamespace({ ...row, prefix })
    lines.push('  ' + name + ': ' + row.value + ';' + (row.sourceToken === '' ? '' : ' /* ' + row.sourceToken + ' */'))
  }
  lines.push('}')
  if (motionRows.length > 0) {
    lines.push('')
    lines.push(':root {')
    for (const row of motionRows) {
      lines.push('  --' + prefix + '-motion-' + row.id.split('.').slice(1).join('-') + ': ' + row.value + ';')
    }
    lines.push('}')
  }
  if (dark) {
    lines.push('')
    lines.push('/* 暗色覆盖：Tailwind v4 的 @theme 变量本身就是 CSS 变量，可直接覆盖。 */')
    lines.push('@media (prefers-color-scheme: dark) {')
    lines.push('  :root {')
    for (const row of rows) {
      if (row.darkValue === row.value) continue
      const name = row.group === 'motion'
        ? '--' + prefix + '-motion-' + row.id.split('.').slice(1).join('-')
        : tailwindNamespace({ ...row, prefix })
      lines.push('    ' + name + ': ' + row.darkValue + ';')
    }
    lines.push('  }')
    lines.push('}')
  }
  return lines.join('\n')
}

function styleDictionaryConfig(prefix) {
  return [
    "import StyleDictionary from 'style-dictionary'",
    '',
    'const sd = new StyleDictionary({',
    "  source: ['tokens.json'],",
    '  platforms: {',
    '    css: {',
    "      transformGroup: 'css',",
    "      buildPath: 'dist/',",
    '      files: [',
    '        {',
    "          destination: 'tokens.css',",
    "          format: 'css/variables',",
    '          options: { outputReferences: true },',
    '        },',
    '      ],',
    '    },',
    '    js: {',
    "      transformGroup: 'js',",
    "      buildPath: 'dist/',",
    "      files: [{ destination: 'tokens.mjs', format: 'javascript/es6' }],",
    '    },',
    '  },',
    '})',
    '',
    '/* 变量前缀：' + prefix + '（如需在产物里加前缀，可在此处加 name/kebab transform） */',
    'await sd.buildAllPlatforms()',
    '',
  ].join('\n')
}

function typescriptFile(system, rows, prefix, dark) {
  const literal = (value) => JSON.stringify(value)
  const keyLines = rows.map((row) => '  ' + row.key + ': ' + literal(row.value) + ',').join('\n')
  const darkRows = rows.filter((row) => row.darkValue !== row.value)
  const darkLines = darkRows.map((row) => '  ' + row.key + ': ' + literal(row.darkValue) + ',').join('\n')
  const lines = []
  lines.push('/**')
  lines.push(' * Design Hub · 统一设计令牌契约')
  lines.push(' * 来源：' + system.name + '（' + system.license + '）· confidence: ' + system.mappingConfidence)
  lines.push(' * 提示：' + system.mappingNote)
  lines.push(' */')
  lines.push('')
  lines.push('export const tokens = {')
  lines.push(keyLines)
  lines.push('} as const')
  lines.push('')
  if (dark && darkLines !== '') {
    lines.push('export const darkTokens = {')
    lines.push(darkLines)
    lines.push('} as const')
    lines.push('')
  }
  lines.push('export const meta = {')
  lines.push('  sourceSystem: ' + literal(system.id) + ',')
  lines.push('  sourceName: ' + literal(system.name) + ',')
  lines.push('  confidence: ' + literal(system.mappingConfidence) + ',')
  lines.push('  prefix: ' + literal(prefix) + ',')
  lines.push('} as const')
  lines.push('')
  lines.push('export type DesignTokenName = keyof typeof tokens')
  lines.push('export type DesignTokens = typeof tokens')
  lines.push('')
  lines.push("const toKebab = (value: string): string => value.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())")
  lines.push('')
  lines.push('/** 把契约转成 CSS 自定义属性表，供运行时注入或 SSR 输出。 */')
  lines.push('export function toCssVariables(prefix: string = ' + literal(prefix) + '): Record<string, string> {')
  lines.push('  return Object.fromEntries(')
  lines.push('    Object.entries(tokens).map(([name, value]) => [`--${prefix}-${toKebab(name)}`, value]),')
  lines.push('  )')
  lines.push('}')
  return lines.join('\n')
}

function buildSteps(system, format, engines, prefix) {
  const designTool = engines.find((engine) => engine.role === 'design-tool')
  const pipeline = engines.find((engine) => engine.role === 'token-pipeline')
  const steps = []

  steps.push({
    title: '收敛 12 个语义槽位',
    detail:
      designTool === undefined
        ? '在团队内部建立一份语义槽位表，只暴露颜色 / 圆角 / 间距 / 字体 / 字号 / 阴影 / 动效，不直接引用原始色阶。'
        : '在 ' + designTool.name + ' 中用变量维护 12 个语义槽位，设计稿与代码引用同一组名字。',
  })
  steps.push({
    title: '导出 DTCG JSON',
    detail:
      '以 W3C 设计令牌格式（$type / $value）提交到仓库，作为跨工具的唯一事实源；' +
      (pipeline === undefined ? '任何导出工具都应能产出该格式。' : pipeline.name + ' 可直接消费它。'),
  })
  if (format === 'style-dictionary') {
    steps.push({
      title: '运行 Style Dictionary',
      detail: '把 tokens.json 与 sd.config.mjs 放进构建目录，执行 node sd.config.mjs，产出 dist/tokens.css 与 dist/tokens.mjs。',
    })
    steps.push({
      title: '接入前端',
      detail: '应用入口引入 dist/tokens.css，组件里用 var(--' + prefix + '-*) 消费；需要多端时再加 iOS / Android 平台。',
    })
  } else if (format === 'tailwind') {
    steps.push({
      title: '接入 Tailwind v4',
      detail: '把 theme.css 合并进应用 CSS 入口，@theme 会生成 bg-* / text-* / rounded-* 等工具类。',
    })
    steps.push({
      title: '约束任意值',
      detail: '加一条 lint 规则限制 bg-[#...] 这类任意值，让页面只能消费主题令牌。',
    })
  } else if (format === 'ts') {
    steps.push({
      title: '注入应用主题',
      detail: '在主题层 import { tokens, toCssVariables }，用 toCssVariables() 生成变量表，再交给 Provider 或 SSR 注入。',
    })
    steps.push({
      title: '类型检查兜底',
      detail: '组件只接受 DesignTokenName，拼错令牌名会在编译期报错。',
    })
  } else if (format === 'dtcg') {
    steps.push({
      title: '接入令牌管线',
      detail: '把 tokens.json 交给 Style Dictionary / Tokens Studio / 自建脚本，按目标端生成 CSS、JS、iOS、Android 产物。',
    })
    steps.push({
      title: '保持单一事实源',
      detail: '设计工具只改 JSON，代码侧不手写颜色值；每次变更走评审后再发版。',
    })
  } else {
    steps.push({
      title: '引入 CSS 变量',
      detail: '在应用入口引入 tokens.css，组件用 var(令牌) 消费；暗色通过 [data-theme="dark"] 或 .dark 切换。',
    })
    steps.push(system.id === DSH_DESIGN_SYSTEM_ID
      ? { title: '继承 DSH 宿主令牌', detail: '这些值来自本机 DSH 0.3.0-rc.2 核心令牌；实际插件优先直接消费 var(--dsw-*)（见 design_dsh），不要把品牌值写成宿主主题覆盖；此文件仅作独立预览/交接参考。' }
      : { title: '替换品牌值', detail: '把 tokens.css 里的基线值替换成品牌实际值，并保留「来源令牌」注释，方便回溯设计稿。' })
  }
  return steps
}

export function buildBridge(options = {}) {
  const system = findSystem(options.systemId)
  if (system === undefined) {
    return {
      ok: false,
      error: '未知的设计系统 id：' + String(options.systemId ?? '') + '；可用 design_catalog 查询。',
    }
  }

  const format = normalizeFormat(options.format)
  const naming = sanitizeNaming(options.naming)
  const prefix = sanitizePrefix(options.prefix)
  const dark = options.dark !== false

  const rows = rowsFor(system, naming, prefix)
  const dtcg = dtcgDocument(system, rows, dark)
  const engines = (system.engines ?? [])
    .map((id) => findEngine(id))
    .filter((engine) => engine !== undefined)

  let files
  if (format === 'dtcg') {
    files = [{ name: 'tokens.json', language: 'json', content: JSON.stringify(dtcg, null, 2) + '\n' }]
  } else if (format === 'css') {
    files = [{ name: 'tokens.css', language: 'css', content: cssFile(system, rows, prefix, naming, dark) }]
  } else if (format === 'tailwind') {
    files = [{ name: 'theme.css', language: 'css', content: tailwindFile(system, rows, prefix, dark) }]
  } else if (format === 'style-dictionary') {
    files = [
      { name: 'sd.config.mjs', language: 'js', content: styleDictionaryConfig(prefix) },
      { name: 'tokens.json', language: 'json', content: JSON.stringify(dtcg, null, 2) + '\n' },
    ]
  } else {
    files = [{ name: 'contract.ts', language: 'ts', content: typescriptFile(system, rows, prefix, dark) }]
  }

  const warnings = []
  if (system.mappingConfidence === 'partial') {
    warnings.push('该系统部分令牌名为规范建议映射（confidence: partial），落地前请对照当前版本核对')
  }
  const unmapped = rows.filter((row) => !row.mapped)
  if (unmapped.length > 0) {
    warnings.push('有 ' + String(unmapped.length) + ' 个槽位没有公开令牌映射：' + unmapped.map((row) => row.id).join(', '))
  }

  return {
    ok: true,
    system: {
      id: system.id,
      name: system.name,
      vendor: system.vendor,
      license: system.license,
      licenseType: system.licenseType,
      tokenModel: system.tokenModel,
      confidence: system.mappingConfidence,
      note: system.mappingNote,
      frontendFit: system.frontendFit,
    },
    format,
    formatLabel: FORMATS.find((entry) => entry.id === format)?.label ?? format,
    prefix,
    naming,
    dark,
    generatedAt: new Date().toISOString(),
    slots: rows.map((row) => ({
      id: row.id,
      group: row.group,
      label: row.label,
      hint: row.hint,
      type: row.type,
      value: row.value,
      darkValue: row.darkValue,
      key: row.key,
      cssVar: format === 'tailwind' ? tailwindNamespace({ ...row, prefix }) : row.cssVar,
      sourceToken: row.sourceToken,
      mapped: row.mapped,
    })),
    files,
    steps: buildSteps(system, format, engines, prefix),
    engines: engines.map((engine) => ({ id: engine.id, name: engine.name, role: engine.role })),
    warnings,
  }
}

export { SLOTS }
