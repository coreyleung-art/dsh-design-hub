/**
 * Mobile design standards — reusable token/interaction layer for iOS, Android
 * and HarmonyOS.
 *
 * The pack is composed from curated official-source facts plus clearly marked
 * Design Hub adapters. It is deterministic and dependency-free: the same data
 * feeds the `design_mobile` tool, the CLI, HTTP routes, tests and generated
 * Swift / Android XML / ArkTS / CSS / DTCG artifacts.
 */
import { SLOTS } from './catalog.js'
import { MOBILE_PROFILES, MOBILE_PACK_VERSION } from './mobile-data.js'
import {
  MOBILE_TEMPLATES,
  findMobileTemplate,
  listMobileTemplates,
  templateTokenSet,
} from './mobile-templates.js'
import { createMobileScaffold, listMobileScaffolds } from './mobile-scaffolds.js'
import { createMobileComponentDemo, createMobileKitGallery, getMobileKitComponent, listMobileKitComponents, MOBILE_KIT_CATEGORIES } from './mobile-kit.js'
import {
  listMobileLoginTemplates, getMobileLoginTemplate, createMobileLoginPrototype,
  listMobileAuthFlows, getMobileAuthFlow, validateMobileAuthCatalog,
  normalizeAuthFlowId, MOBILE_LOGIN_TEMPLATES, MOBILE_AUTH_PACK_VERSION,
} from './mobile-auth.js'
import {
  AUTH_COMPONENT_CATEGORIES, MOBILE_AUTH_COMPONENTS, listMobileAuthComponents, getMobileAuthComponent,
  createMobileAuthComponentDemo, createMobileAuthKit, validateMobileAuthComponents,
} from './mobile-auth-components.js'
import {
  AUTH_CONTRACTS_VERSION, AUTH_ERROR_TAXONOMY, AUTH_CONFORMANCE_CASES,
  getAuthContracts, validateAuthContracts,
} from './mobile-auth-contracts.js'
import {
  listAuthExtensionProviders, getAuthExtensionProvider, validateAuthExtensionCatalog,
  AUTH_P2_PROVIDER_IDS, AUTH_P2_PROVIDER_COUNT, AUTH_P2_VARIANT_COUNT,
} from './mobile-auth-p2.js'
import { MOBILE_AUTH_P2_SOURCES, AUTH_P2_EXTENSION_CONFORMANCE_CASES } from './mobile-auth-p2-data.js'

export const MOBILE_ACTIONS = ['list', 'profile', 'tokens', 'templates', 'template', 'compare', 'export', 'scaffold', 'components', 'component', 'kit', 'login-templates', 'login-template', 'login-scaffold', 'auth-flows', 'auth-flow', 'auth-components', 'auth-component', 'auth-kit', 'auth-contracts', 'auth-providers', 'auth-provider']

export const MOBILE_EXPORT_TARGETS = [
  { id: 'json', label: 'DTCG JSON（完整移动令牌包）', file: 'tokens.json' },
  { id: 'css', label: 'CSS 变量（移动预览）', file: 'tokens.css' },
  { id: 'swift', label: 'Swift / iOS 令牌常量', file: 'DesignTokens.swift' },
  { id: 'android', label: 'Android XML 资源', file: 'res/values/*.xml' },
  { id: 'harmony', label: 'HarmonyOS ArkTS / 资源', file: 'DesignTokens.ets' },
]

const PLATFORM_ALIASES = new Map([
  ['ios', 'ios'],
  ['iphone', 'ios'],
  ['ipad', 'ios'],
  ['ipados', 'ios'],
  ['apple', 'ios'],
  ['android', 'android'],
  ['material', 'android'],
  ['material3', 'android'],
  ['material-3', 'android'],
  ['m3', 'android'],
  ['harmony', 'harmonyos'],
  ['harmonyos', 'harmonyos'],
  ['harmonyos-next', 'harmonyos'],
  ['hmos', 'harmonyos'],
  ['next', 'harmonyos'],
  ['arkui', 'harmonyos'],
])

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeMobilePlatformId(value) {
  if (typeof value !== 'string') return ''
  return PLATFORM_ALIASES.get(value.trim().toLowerCase()) || ''
}

export function findMobilePlatform(id) {
  const normalized = normalizeMobilePlatformId(id)
  if (normalized === '') return undefined
  return MOBILE_PROFILES.find((profile) => profile.id === normalized)
}

export function mobilePackageVersion() {
  return MOBILE_PACK_VERSION
}

function firstSentence(text) {
  const value = String(text || '').trim()
  if (value === '') return ''
  return value.split(/[。！？.!?]\s*/)[0]
}

export function listMobilePlatforms() {
  return MOBILE_PROFILES.map((profile) => ({
    id: profile.id,
    systemId: profile.systemId,
    name: profile.name,
    shortName: profile.shortName,
    vendor: profile.vendor,
    license: profile.license,
    licenseType: profile.licenseType,
    version: profile.version,
    reviewedAt: profile.reviewedAt,
    status: profile.status,
    overview: firstSentence(profile.overview),
    tokenCount: profile.tokens.length,
    verifiedTokens: profile.tokens.filter((token) => token.status === 'official' || token.status === 'official-source').length,
    adapterTokens: profile.tokens.filter((token) => token.status === 'adapter').length,
    sourceCount: profile.sources.length,
    engines: profile.engines.slice(),
    templates: listMobileTemplates().length,
    unconfirmedCount: Array.isArray(profile.unconfirmed) ? profile.unconfirmed.length : 0,
  }))
}

function validateHex(value) {
  return /^#[0-9a-f]{3,8}$/i.test(value) && (value.length === 4 || value.length === 5 || value.length === 7 || value.length === 9)
}

function tokensFor(profile, brand) {
  return profile.tokens.map((token) => {
    const output = { ...token, sourceIds: Array.isArray(token.sourceIds) ? token.sourceIds.slice() : [] }
    if (brand !== '' && token.id === 'color.brand') {
      output.value = brand
      output.override = true
      output.note = String(output.note || '') + (output.note ? ' ' : '') + '（Design Hub：已用项目品牌色覆盖浅色值；暗色保留平台基线，需复核对比度。）'
    }
    return output
  })
}

function numeric(value) {
  const match = String(value ?? '').match(/-?\d*\.?\d+/)
  return match === null ? null : Number(match[0])
}

function cssValue(token) {
  const raw = String(token.value ?? '')
  if (token.type === 'dimension') {
    return raw.replace(/(?:pt|dp|vp|sp|fp|px)\b/i, 'px').trim()
  }
  return raw
}

/**
 * DTCG/CSS use RGBA hex (#RRGGBBAA), while Android resources and ArkUI use
 * ARGB hex (#AARRGGBB). Convert only at native export boundaries so color
 * channels and alpha stay correct instead of merely compiling.
 */
function argbHex(value) {
  let hex = String(value ?? '').replace('#', '').toUpperCase()
  if (hex.length === 3) hex = hex.split('').map((part) => part + part).join('')
  if (hex.length === 4) {
    const [r, g, b, a] = hex.split('').map((part) => part + part)
    return '#' + a + r + g + b
  }
  if (hex.length === 8) return '#' + hex.slice(6, 8) + hex.slice(0, 6)
  if (hex.length === 6) return '#' + hex
  return String(value ?? '')
}

function cssVarName(prefix, id) {
  return '--' + prefix + '-' + String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

function sanitizePrefix(value, fallback = 'ios') {
  const text = String(value || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '')
  return (text === '' ? fallback : text).slice(0, 24)
}

function nestedFromFlat(flat) {
  const root = {}
  for (const [path, value] of Object.entries(flat)) {
    const parts = path.split('.')
    let node = root
    for (let index = 0; index < parts.length - 1; index += 1) {
      const key = parts[index]
      if (!isObject(node[key])) node[key] = {}
      node = node[key]
    }
    node[parts[parts.length - 1]] = value
  }
  return root
}

function tokenDtcg(tokens, profile) {
  const root = {
    $description: profile.name + ' 移动设计令牌包（Design Hub 整理）',
    $extensions: {
      'design-hub': {
        version: 1,
        platformId: profile.id,
        sourceSystem: profile.systemId,
        packVersion: MOBILE_PACK_VERSION,
        license: profile.license,
        reviewedAt: profile.reviewedAt,
        note: profile.coreNote,
        sources: profile.sources.map((source) => ({ id: source.id, title: source.title, url: source.url, type: source.type })),
      },
    },
  }
  for (const token of tokens) {
    const parts = token.id.split('.')
    let node = root
    for (let index = 0; index < parts.length - 1; index += 1) {
      const key = parts[index]
      if (!isObject(node[key])) node[key] = {}
      node = node[key]
    }
    const leaf = parts[parts.length - 1]
    const meta = {
      sourceName: token.sourceName || token.id,
      status: token.status || 'adapter',
      sourceIds: token.sourceIds || [],
      ...(token.unit ? { unit: token.unit } : {}),
      ...(token.override === true ? { brandOverride: true } : {}),
    }
    const description = [token.label || token.id, token.sourceName ? '来源 ' + token.sourceName : '', token.note || ''].filter(Boolean).join(' · ')
    node[leaf] = {
      $type: token.type || 'string',
      $value: token.value,
      $description: description,
      $extensions: { 'design-hub': meta },
    }
    if (token.darkValue !== undefined && token.darkValue !== null && token.darkValue !== '') {
      node[leaf].$extensions['design-hub'].darkValue = token.darkValue
    }
  }
  return root
}

/** Build the full mobile pack plus a 12-slot core projection for design_export. */
export function buildMobileTokens(input = {}) {
  const profile = findMobilePlatform(input.platformId)
  if (profile === undefined) {
    return {
      ok: false,
      error: '未知移动平台：' + String(input.platformId ?? ''),
      available: MOBILE_PROFILES.map((entry) => entry.id),
    }
  }
  const rawBrand = typeof input.brand === 'string' ? input.brand.trim() : ''
  if (rawBrand !== '' && !validateHex(rawBrand)) {
    return { ok: false, error: 'brand 需要 #RGB / #RRGGBB / #RRGGBBAA 形式的十六进制颜色。' }
  }
  const brand = rawBrand.toLowerCase()
  const tokens = tokensFor(profile, brand)
  const tokenById = new Map(tokens.map((token) => [token.id, token]))
  const core = {}
  const dark = {}
  const mapping = []
  const missing = []
  for (const slot of SLOTS) {
    const reference = profile.core?.[slot.id]
    const token = isObject(reference) ? tokenById.get(reference.token) : undefined
    if (token === undefined) {
      missing.push(slot.id)
      mapping.push({ slot: slot.id, label: slot.label, value: null, darkValue: null, sourceToken: isObject(reference) ? String(reference.source || '') : '', status: 'missing' })
      continue
    }
    core[slot.id] = cssValue(token)
    const hasDark = typeof token.darkValue === 'string' && token.darkValue !== ''
    if (hasDark) dark[slot.id] = hasDark ? cssValue({ ...token, value: token.darkValue }) : null
    mapping.push({
      slot: slot.id,
      label: slot.label,
      value: core[slot.id],
      darkValue: hasDark ? dark[slot.id] : null,
      sourceToken: isObject(reference) ? String(reference.source || '') : '',
      tokenId: token.id,
      tokenStatus: token.status || 'adapter',
      status: 'mapped',
    })
  }
  const flat = {}
  const darkFlat = {}
  for (const token of tokens) {
    flat[profile.id + '.' + token.id] = token.value
    if (typeof token.darkValue === 'string' && token.darkValue !== '') darkFlat[profile.id + '.' + token.id] = token.darkValue
  }
  const dtcg = tokenDtcg(tokens, profile)
  return {
    ok: true,
    platformId: profile.id,
    systemId: profile.systemId,
    packVersion: MOBILE_PACK_VERSION,
    reviewedAt: profile.reviewedAt,
    status: profile.status,
    license: profile.license,
    brandOverride: brand || null,
    tokens: core,
    dark: input.dark === false ? {} : dark,
    mobileTokens: dtcg,
    allTokens: tokens,
    flat,
    darkFlat,
    mapping,
    missing,
    counts: {
      total: tokens.length,
      core: SLOTS.length - missing.length,
      dark: Object.keys(dark).length,
      official: tokens.filter((token) => token.status === 'official' || token.status === 'official-source').length,
      adapter: tokens.filter((token) => token.status === 'adapter').length,
    },
    next: [
      { tool: 'design_export', args: { tokens: { ...core, dark: input.dark === false ? {} : dark }, prefix: profile.id, targets: ['css', 'json', 'swift', 'android'] }, why: '只导出 12 语义槽时使用；与现有令牌流程互通' },
      { tool: 'design_mobile', args: { action: 'export', platformId: profile.id, targets: ['json', 'css', 'swift', 'android', 'harmony'] }, why: '导出完整移动令牌包' },
      { tool: 'design_mobile', args: { action: 'template', platformId: profile.id, templateId: 'sign-in' }, why: '结合平台交互模板开始页面规格' },
    ],
  }
}

function swiftIdentifier(id) {
  const parts = String(id).split('.').flatMap((part) => part.split(/[-_\s]+/)).filter(Boolean)
  const joined = parts.map((part, index) => {
    const clean = part.replace(/[^a-zA-Z0-9]/g, '')
    if (clean === '') return ''
    const head = clean.charAt(0).toLowerCase() + clean.slice(1)
    if (index === 0) return head
    return head.charAt(0).toUpperCase() + head.slice(1)
  }).join('')
  return /^[0-9]/.test(joined) ? '_' + joined : joined
}

function swiftTypeAndValue(token) {
  if (token.type === 'color') return { type: 'String', value: JSON.stringify(String(token.value)) }
  if (token.type === 'duration') {
    const ms = numeric(token.value)
    return { type: 'TimeInterval', value: String((ms ?? 0) / 1000) }
  }
  if (token.type === 'dimension') {
    const amount = numeric(token.value)
    return { type: 'CGFloat', value: amount === null ? '0' : String(amount) }
  }
  if (token.type === 'number' || token.type === 'fontWeight') {
    return { type: 'Double', value: String(numeric(token.value) ?? 0) }
  }
  return { type: 'String', value: JSON.stringify(String(token.value)) }
}

function swiftFile(tokens, profile, prefix) {
  const lines = [
    '// Design Hub mobile token export',
    '// 平台：' + profile.name,
    '// 许可：' + profile.license,
    '// 颜色字符串为 #RRGGBB / #RRGGBBAA（RGBA 顺序）；集成时可再映射为 Color(hex:)。维度按平台逻辑点输出。',
    'import Foundation',
    '',
    'public enum ' + prefix.split(/[^a-zA-Z0-9]/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('') + 'DesignTokens {',
  ]
  for (const token of tokens) {
    const name = swiftIdentifier(token.id)
    const light = swiftTypeAndValue(token)
    const comment = token.unit ? ' // ' + token.value : ''
    lines.push('    public static let ' + name + ': ' + light.type + ' = ' + light.value + comment)
    if (typeof token.darkValue === 'string' && token.darkValue !== '') {
      const darkValue = swiftTypeAndValue({ ...token, value: token.darkValue })
      lines.push('    public static let ' + name + 'Dark: ' + darkValue.type + ' = ' + darkValue.value + ' // ' + token.darkValue)
    }
  }
  lines.push('}')
  return lines.join('\n') + '\n'
}

function xmlEscape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function androidName(prefix, id) {
  return (prefix + '_' + id).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

function androidNumberAndUnit(token) {
  const amount = numeric(token.value) ?? 0
  const unit = token.unit === 'sp' || token.unit === 'fp' || /^(text|type)\./.test(token.id) ? 'sp' : 'dp'
  return amount + unit
}

function androidFiles(tokens, prefix) {
  const colors = tokens.filter((token) => token.type === 'color')
  const darkColors = colors.filter((token) => typeof token.darkValue === 'string' && token.darkValue !== '')
  const dimens = tokens.filter((token) => token.type === 'dimension')
  const ints = tokens.filter((token) => token.type === 'duration' || token.type === 'fontWeight' || token.type === 'number')
  const strings = tokens.filter((token) => !['color', 'dimension', 'duration', 'fontWeight', 'number'].includes(token.type))
  const xml = (type, entries) => ['<?xml version="1.0" encoding="utf-8"?>', '<resources>', ...entries.map((line) => '    ' + line), '</resources>', ''].join('\n')
  const files = []
  files.push({
    name: 'res/values/colors.xml',
    language: 'xml',
    content: xml('color', colors.map((token) => '<color name="' + androidName(prefix, token.id) + '">' + xmlEscape(argbHex(token.value)) + '</color>')),
  })
  if (darkColors.length > 0) {
    files.push({
      name: 'res/values-night/colors.xml',
      language: 'xml',
      content: xml('color', darkColors.map((token) => '<color name="' + androidName(prefix, token.id) + '">' + xmlEscape(argbHex(token.darkValue)) + '</color>')),
    })
  }
  files.push({
    name: 'res/values/dimens.xml',
    language: 'xml',
    content: xml('dimen', dimens.map((token) => '<dimen name="' + androidName(prefix, token.id) + '">' + xmlEscape(androidNumberAndUnit(token)) + '</dimen>')),
  })
  if (ints.length > 0) {
    files.push({
      name: 'res/values/integers.xml',
      language: 'xml',
      content: xml('integer', ints.map((token) => '<integer name="' + androidName(prefix, token.id) + '">' + String(Math.round(numeric(token.value) ?? 0)) + '</integer>')),
    })
  }
  if (strings.length > 0) {
    files.push({
      name: 'res/values/strings.xml',
      language: 'xml',
      content: xml('string', strings.map((token) => '<string name="' + androidName(prefix, token.id) + '">' + xmlEscape(token.value) + '</string>')),
    })
  }
  return files
}

function camelPart(value) {
  const parts = String(value).split(/[-_.\s]+/).filter(Boolean)
  if (parts.length === 0) return ''
  return parts.map((part, index) => {
    const clean = part.replace(/[^a-zA-Z0-9]/g, '')
    if (clean === '') return ''
    const lower = clean.charAt(0).toLowerCase() + clean.slice(1)
    return index === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1)
  }).join('')
}

function harmonyValue(token) {
  if (token.type === 'color') return argbHex(token.value)
  if (token.type === 'duration') return Math.round(numeric(token.value) ?? 0)
  if (token.type === 'dimension') {
    const amount = numeric(token.value) ?? 0
    const unit = token.unit === 'fp' || /^(text|type)\./.test(token.id) ? 'fp' : 'vp'
    return String(amount) + unit
  }
  if (token.type === 'fontWeight' || token.type === 'number') return numeric(token.value) ?? 0
  return String(token.value)
}

function harmonyObject(tokens) {
  const root = {}
  for (const token of tokens) {
    const parts = token.id.split('.')
    const category = camelPart(parts[0]) || 'tokens'
    let member = camelPart(parts.slice(1).join('.')) || camelPart(parts[0])
    if (/^[0-9]/.test(member)) member = 'level' + member
    if (!isObject(root[category])) root[category] = {}
    root[category][member] = harmonyValue(token)
    if (typeof token.darkValue === 'string' && token.darkValue !== '') {
      root[category][member + 'Dark'] = harmonyValue({ ...token, value: token.darkValue })
    }
  }
  return root
}

function harmonyFiles(tokens, profile, prefix) {
  const obj = harmonyObject(tokens)
  const etsLines = [
    '// Design Hub mobile token export',
    '// 平台：' + profile.name,
    '// 许可：' + profile.license,
    '// 数值尺寸使用 vp/fp 字符串，动效时长单位为毫秒；颜色使用 ArkUI 的 #AARRGGBB / #RRGGBB 顺序。',
    '// 显式接口 + 类型注解，符合严格 ArkTS（不使用 const 断言或未类型化对象字面量）。',
  ]
  const categories = Object.entries(obj)
  const typeName = (category) => 'Mobile' + category.charAt(0).toUpperCase() + category.slice(1) + 'Tokens'
  const varName = (category) => 'mobile' + category.charAt(0).toUpperCase() + category.slice(1) + 'Values'
  for (const [category, members] of categories) {
    etsLines.push('export interface ' + typeName(category) + ' {')
    for (const [member, value] of Object.entries(members)) etsLines.push('  readonly ' + member + ': ' + (typeof value === 'number' ? 'number' : 'string') + ';')
    etsLines.push('}', '')
  }
  for (const [category, members] of categories) {
    etsLines.push('const ' + varName(category) + ': ' + typeName(category) + ' = {')
    for (const [member, value] of Object.entries(members)) etsLines.push('  ' + member + ': ' + JSON.stringify(value) + ',')
    etsLines.push('};', '')
  }
  etsLines.push('export interface MobileDesignTokens {')
  for (const [category] of categories) etsLines.push('  readonly ' + category + ': ' + typeName(category) + ';')
  etsLines.push('}', '', 'export const designTokens: MobileDesignTokens = {')
  for (const [category] of categories) etsLines.push('  ' + category + ': ' + varName(category) + ',')
  etsLines.push('};', '')
  const files = [{ name: 'DesignTokens.ets', language: 'arkts', content: etsLines.join('\n') }]
  const colors = tokens.filter((token) => token.type === 'color')
  const colorEntry = (name, value) => ({ name, value })
  if (colors.length > 0) {
    files.push({
      name: 'resources/base/element/color.json',
      language: 'json',
      content: JSON.stringify({ color: colors.map((token) => colorEntry(androidName(prefix, token.id), argbHex(token.value))) }, null, 2) + '\n',
    })
    const darkColors = colors.filter((token) => typeof token.darkValue === 'string' && token.darkValue !== '')
    if (darkColors.length > 0) {
      files.push({
        name: 'resources/dark/element/color.json',
        language: 'json',
        content: JSON.stringify({ color: darkColors.map((token) => colorEntry(androidName(prefix, token.id), argbHex(token.darkValue))) }, null, 2) + '\n',
      })
    }
  }
  return files
}

function cssFile(tokens, prefix, profile) {
  const lines = [
    '/*',
    ' * Design Hub mobile token export',
    ' * 平台：' + profile.name,
    ' * 许可：' + profile.license,
    ' * 预览单位已换算为 CSS px；pt / dp / vp 是逻辑像素而非物理等长单位。',
    ' */',
    ':root {',
  ]
  for (const token of tokens) {
    if (typeof token.darkValue === 'string' && token.darkValue !== '') {
      lines.push('  ' + cssVarName(prefix, token.id) + ': ' + cssValue(token) + '; /* ' + (token.sourceName || token.id) + ' */')
    } else {
      lines.push('  ' + cssVarName(prefix, token.id) + ': ' + cssValue(token) + '; /* ' + (token.sourceName || token.id) + ' */')
    }
  }
  lines.push('}')
  const overrides = tokens.filter((token) => typeof token.darkValue === 'string' && token.darkValue !== '')
  if (overrides.length > 0) {
    lines.push('', '[data-theme="dark"] {')
    for (const token of overrides) lines.push('  ' + cssVarName(prefix, token.id) + ': ' + cssValue({ ...token, value: token.darkValue }) + ';')
    lines.push('}')
  }
  return lines.join('\n') + '\n'
}

/** Compile the full mobile token pack to deterministic code artifacts. */
export function exportMobileTokens(input = {}) {
  const built = buildMobileTokens(input)
  if (built.ok !== true) return built
  const profile = findMobilePlatform(built.platformId)
  const prefix = sanitizePrefix(input.prefix, profile.id)
  const requested = Array.isArray(input.targets) && input.targets.length > 0 ? input.targets : ['json']
  const targets = requested.filter((target) => MOBILE_EXPORT_TARGETS.some((entry) => entry.id === target))
  if (targets.length === 0) {
    return { ok: false, error: 'targets 必须是：' + MOBILE_EXPORT_TARGETS.map((entry) => entry.id).join(', ') }
  }
  const files = []
  const tokens = built.allTokens
  for (const target of targets) {
    if (target === 'json') files.push({ name: 'tokens.json', language: 'json', content: JSON.stringify(built.mobileTokens, null, 2) + '\n' })
    if (target === 'css') files.push({ name: 'tokens.css', language: 'css', content: cssFile(tokens, prefix, profile) })
    if (target === 'swift') files.push({ name: 'DesignTokens.swift', language: 'swift', content: swiftFile(tokens, profile, prefix) })
    if (target === 'android') files.push(...androidFiles(tokens, prefix))
    if (target === 'harmony') files.push(...harmonyFiles(tokens, profile, prefix))
  }
  return {
    ok: true,
    platformId: profile.id,
    prefix,
    targets,
    packVersion: built.packVersion,
    counts: built.counts,
    brandOverride: built.brandOverride,
    files,
    notes: [
      '生成文件是可审阅的令牌基线，不包含品牌 Logo、专有字体/图标或官方截图。',
      '导出到 native 工程前请按项目模块名、资源命名与平台版本核对；颜色/字体需由应用主题层消费。',
    ],
  }
}

function formatValue(value) {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}

export function renderMobileList(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动规范读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# Design Hub 移动设计规范', '', '令牌包版本：`' + value.packVersion + '`', '']
  lines.push('## 平台')
  lines.push('')
  for (const platform of value.platforms) {
    lines.push('- `' + platform.id + '` ' + platform.name + ' · ' + platform.tokenCount + ' 令牌 · ' + platform.sourceCount + ' 来源' + (platform.unconfirmedCount > 0 ? ' · ' + platform.unconfirmedCount + ' 未确认项' : ''))
  }
  lines.push('', '## 原创移动模板')
  lines.push('')
  for (const template of value.templates) lines.push('- `' + template.id + '` ' + template.name + ' — ' + template.summary)
  if (Array.isArray(value.scaffolds) && value.scaffolds.length > 0) {
    lines.push('', '## 流程样板（' + value.scaffolds.length + ' × 三端可交互 HTML）')
    lines.push('')
    for (const item of value.scaffolds) lines.push('- `' + item.id + '` ' + item.name)
  }
  if (value.kit !== undefined && value.kit !== null) {
    lines.push('', '## 部件与手势模块（' + value.kit.moduleCount + ' 个 / ' + value.kit.categoryCount + ' 类）')
    lines.push('')
    for (const category of value.kit.categories) lines.push('- `' + category.id + '` ' + category.label + ' · ' + category.count + ' 个 · `design_mobile action=components category=' + category.id + '`')
  }
  if (Array.isArray(value.loginTemplates) && value.loginTemplates.length > 0) {
    lines.push('', '## 登录交互原型模板（' + value.loginTemplates.length + ' × 三端可交互 HTML）')
    lines.push('')
    for (const item of value.loginTemplates) lines.push('- `' + item.id + '` ' + item.name + ' — ' + item.summary)
  }
  if (Array.isArray(value.authFlows) && value.authFlows.length > 0) {
    lines.push('', '## 跨 App 授权登录逻辑模板（' + value.authFlows.length + '：统一身份链 + ' + value.authFlows.filter((flow) => flow.kind === 'provider').map((flow) => flow.id).join(' / ') + '）')
    lines.push('')
    for (const flow of value.authFlows) lines.push('- `' + flow.id + '`（' + flow.kind + '）' + flow.name + ' — 变体 ' + flow.variantIds.join(' / '))
  }
  if (Array.isArray(value.authComponents) && value.authComponents.length > 0) {
    lines.push('', '## 授权登录标准部件（' + value.authComponents.length + ' 个 / ' + (value.counts?.authComponentCategories || 7) + ' 类；P0 8 + P1 8）')
    lines.push('')
    for (const item of value.authComponents) lines.push('- `' + item.id + '` ' + item.name + '（' + (item.phase || 'P0') + ' · ' + item.categoryLabel + '）— ' + item.summary)
    if (value.authContracts) lines.push('', '- 标准契约：v' + value.authContracts.version + ' · ' + value.authContracts.errorCodes + ' 个 AUTH_* 错误码 · ' + value.authContracts.conformanceCases + ' 个一致性场景')
  }
  if (Array.isArray(value.authExtensionProviders) && value.authExtensionProviders.length > 0) {
    lines.push('', '## P2 扩展 Provider 标准件（' + value.authExtensionProviders.length + ' 家 / ' + (value.counts?.authExtensionVariants || 8) + ' 个实现变体）')
    lines.push('')
    for (const item of value.authExtensionProviders) lines.push('- `' + item.id + '` ' + item.name + ' — 变体 ' + item.variantIds.join(' / ') + ' · 官方来源 ' + item.sourceCount + ' 个')
    if (value.authExtensionCatalog) lines.push('', '- 官方来源：' + value.authExtensionCatalog.sources + ' 个 · P2 专项一致性场景：' + value.authExtensionCatalog.conformanceCases + ' 个 · 复用 AuthProviderAdapter / AuthErrorTaxonomy')
  }
  lines.push('', '## 下一步')
  lines.push('')
  lines.push('- `design_mobile action=tokens platformId=ios` → 12 语义槽 + 完整移动令牌包')
  lines.push('- `design_mobile action=template platformId=android templateId=sign-in` → 平台化模板规格')
  lines.push('- `design_mobile action=export platformId=harmonyos targets=json,css,swift,android,harmony` → 多端文件')
  lines.push('- `design_mobile action=scaffold platformId=ios templateId=sign-in` → 三端自包含可交互流程样板')
  lines.push('- `design_mobile action=components category=gesture` → 5 个手势动作模块的交互、无障碍与演示')
  lines.push('- `design_mobile action=kit platformId=ios` → 整合 25 个模块的交互部件库')
  lines.push('- `design_mobile action=login-templates` → 7 个登录交互原型模板；`action=login-scaffold templateId=auth-entry platformId=ios` 生成可交互 HTML 原型')
  lines.push('- `design_mobile action=auth-flows` → 5 个跨 App 授权登录逻辑模板（identity-chain + 企业微信/微信/抖音/支付宝）；`action=auth-flow flowId=wechat variantId=web-qr-login` 查看官方入口与身份链')
  lines.push('- `design_mobile action=auth-components` → 16 个授权标准部件（P0 8 + P1 8，7 类；可加 `phase=P0|P1` 或 `category=` 过滤）；`action=auth-component componentId=account-recovery-panel platformId=ios` 生成独立演示；`action=auth-kit platformId=ios` 生成整合部件库')
  lines.push('- `design_mobile action=auth-contracts` → AuthErrorTaxonomy（17 个错误码）与 AuthProviderAdapter 契约/能力声明/一致性场景')
  lines.push('- `design_mobile action=auth-providers` → P2 扩展 Provider 标准件（4 家 / 8 变体：passkey、apple、google、enterprise-sso）；`action=auth-provider providerId=passkey variantId=platform-authenticator` 查看官方入口、Adapter 方法映射、能力声明、信号映射、专项一致性场景与来源；复用既有 16 个标准部件')
  return lines.join('\n')
}

export function renderMobileTokens(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动令牌生成失败：' + String(value?.error ?? '未知错误')
  const lines = ['# 移动令牌包 · ' + value.platformId, '']
  lines.push('- 令牌包版本：' + value.packVersion + ' · 令牌：' + value.counts.total + ' · 已核实/官方来源：' + value.counts.official + ' · Design Hub 适配：' + value.counts.adapter)
  lines.push('- 12 语义槽覆盖：' + value.counts.core + '/12' + (value.missing.length > 0 ? ' · 缺失：' + value.missing.join(', ') : ''))
  lines.push('- 品牌色覆盖：' + (value.brandOverride === null ? '未覆盖' : value.brandOverride))
  lines.push('', '| 语义槽 | 值 | 暗色 | 平台源令牌 | 证据状态 |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const row of value.mapping) lines.push('| `' + row.slot + '` | ' + formatValue(row.value) + ' | ' + formatValue(row.darkValue) + ' | ' + (row.sourceToken === '' ? '—' : '`' + row.sourceToken + '`') + ' | ' + (row.tokenStatus || row.status) + ' |')
  return lines.join('\n')
}

export function renderMobileProfile(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动平台读取失败：' + String(value?.error ?? '未知错误')
  const profile = value.profile
  const lines = ['# ' + profile.name, '', profile.overview, '']
  lines.push('- 平台 id：`' + profile.id + '` · 版本：' + profile.version + ' · 复核日期：' + profile.reviewedAt + ' · 状态：' + profile.status)
  lines.push('- 许可：' + profile.license)
  lines.push('- 12 槽投影置信度：' + profile.coreConfidence + ' · ' + profile.coreNote)
  lines.push('', '## 设计引擎')
  for (const engine of profile.engineDetails || []) lines.push('- **' + engine.name + '**（' + engine.license + '）— ' + engine.summary)
  lines.push('', '## 令牌（' + profile.tokens.length + '）')
  lines.push('', '| 类别 | 令牌 | 值 | 暗色 | 证据 | 来源 |')
  lines.push('| --- | --- | --- | --- | --- | --- |')
  for (const token of profile.tokens) lines.push('| ' + token.category + ' | `' + token.id + '` | ' + formatValue(token.value) + ' | ' + formatValue(token.darkValue) + ' | ' + token.status + ' | ' + (token.sourceIds || []).join(', ') + ' |')
  lines.push('', '## 交互规则')
  for (const rule of profile.interactions) lines.push('- **' + rule.title + '**：' + rule.rule + (rule.value ? '（' + rule.value + '）' : '') + ' `[' + (rule.sourceIds || []).join(', ') + ']`')
  lines.push('', '## 来源')
  for (const source of profile.sources) lines.push('- [' + source.title + '](' + source.url + ') — ' + source.type + ' · 访问 ' + source.accessedAt)
  if (Array.isArray(profile.unconfirmed) && profile.unconfirmed.length > 0) {
    lines.push('', '## 未确认项')
    for (const item of profile.unconfirmed) lines.push('- ' + item.topic + '：' + item.note)
  }
  return lines.join('\n')
}

export function renderMobileTemplate(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动模板读取失败：' + String(value?.error ?? '未知错误')
  if (Array.isArray(value.templates)) {
    const lines = ['# 移动交互模板库', '']
    for (const template of value.templates) lines.push('- `' + template.id + '` ' + template.name + ' — ' + template.summary)
    return lines.join('\n')
  }
  const template = value.template
  const lines = ['# ' + template.name, '', template.summary, '']
  lines.push('## 页面')
  for (const screen of template.screens) {
    lines.push('', '### ' + screen.name, '', screen.goal)
    for (const section of screen.sections) lines.push('- **' + section.name + '**：' + section.components.join(' / ') + ' · 状态：' + section.states.join(', '))
  }
  lines.push('', '## 状态', '', template.states.join(' · '))
  lines.push('', '## 令牌', '', template.tokens.map((token) => '`' + token + '`').join(' · '))
  lines.push('', '## 无障碍')
  for (const item of template.a11y) lines.push('- ' + item)
  lines.push('', '## 平台适配')
  for (const [platformId, note] of Object.entries(template.platformNotes || {})) lines.push('- **' + platformId + '**：' + note)
  lines.push('', '## 验收')
  for (const item of template.acceptance) lines.push('- ' + item)
  if (value.platformAdaptation !== undefined) {
    lines.push('', '## 当前平台解析', '', '- 平台：' + value.platformAdaptation.platformId + ' · ' + value.platformAdaptation.platformName)
    if (Array.isArray(value.platformAdaptation.resolvedTokens)) {
      lines.push('', '| 模板令牌 | 平台值 | 证据状态 |')
      lines.push('| --- | --- | --- |')
      for (const token of value.platformAdaptation.resolvedTokens) lines.push('| `' + token.id + '` | ' + formatValue(token.value) + ' | ' + token.status + ' |')
    }
  }
  return lines.join('\n')
}

export function renderMobileCompare(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动规范对比失败：' + String(value?.error ?? '未知错误')
  const lines = ['# 移动端规范对比', '']
  lines.push('| 令牌 | ' + value.platforms.map((platform) => platform).join(' | ') + ' |')
  lines.push('| --- | ' + value.platforms.map(() => '---').join(' | ') + ' |')
  for (const row of value.rows) {
    lines.push('| `' + row.id + '` | ' + value.platforms.map((platform) => formatValue(row.values[platform]?.value)).join(' | ') + ' |')
  }
  lines.push('', '优先使用各平台自己的语义令牌；跨端对比只用于发现差异，不是把一套几何/颜色硬套到三个平台。')
  return lines.join('\n')
}

export function renderMobileExport(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动令牌导出失败：' + String(value?.error ?? '未知错误')
  const lines = ['# 移动令牌导出 · ' + value.platformId, '', '- 令牌包：' + value.packVersion + ' · 前缀：`' + value.prefix + '` · 文件：' + value.files.length]
  for (const note of value.notes || []) lines.push('- ' + note)
  for (const file of value.files) {
    lines.push('', '## ' + file.name, '', '```' + file.language, file.content.replace(/\n$/, ''), '```')
  }
  return lines.join('\n')
}

export function renderMobileScaffold(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动样板生成失败：' + String(value?.error ?? '未知错误')
  const lines = ['# 可交互移动样板 · ' + value.title, '']
  lines.push('- 平台：`' + value.platformId + '` · 模板：`' + value.templateId + '` · 建议文件名：`' + value.filename + '` · 令牌包：' + value.packVersion + ' · HTML ' + value.bytes + ' bytes')
  lines.push('- 交互：')
  for (const feature of value.features) lines.push('  - ' + feature)
  lines.push('', '`html` 字段是完整、自包含的 HTML（内联 CSS/JS/原创 SVG，无外部网络请求）。可把它交给 `design_prototype({ action: "apply", title, html })` 保存并预览，再用 `design_validate` 验收。')
  lines.push('', '## 下一步')
  for (const step of value.next || []) lines.push('- `' + step.tool + '` — ' + step.why)
  return lines.join('\n')
}

export function renderMobileComponents(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动组件目录读取失败：' + String(value?.error ?? '未知错误')
  const lines = ['# 移动交互部件与模块目录', '', '共 ' + value.count + ' / ' + value.total + ' 个模块；分类：']
  for (const category of value.categories) lines.push('- `' + category.id + '` ' + category.label + '（' + category.count + '）— ' + category.description)
  lines.push('', '| # | id | 名称 | 分类 | 简介 |', '| --- | --- | --- | --- | --- |')
  for (const item of value.components) lines.push('| ' + String(item.order).padStart(2, '0') + ' | `' + item.id + '` | ' + item.name + ' | ' + item.categoryLabel + ' | ' + item.summary + ' |')
  lines.push('', '下一步：`design_mobile({ action: "component", componentId, platformId })` 获取交互/无障碍说明与该平台独立演示 HTML；`design_mobile({ action: "kit", platformId })` 获取整合 20 个模块的交互部件库页面。')
  return lines.join('\n')
}

export function renderMobileComponent(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动组件读取失败：' + String(value?.error ?? '未知错误')
  const item = value.component
  const lines = ['# ' + item.name, '', item.summary, '', '- 分类：`' + item.category + '` · ' + item.categoryLabel + ' · 编号 ' + String(item.order).padStart(2, '0') + ' / 20', '- 标签：' + item.tags.join(' · '), '', '## 交互']
  for (const entry of item.interactions) lines.push('- ' + entry)
  lines.push('', '## 无障碍')
  for (const entry of item.a11y) lines.push('- ' + entry)
  if (value.demo !== null && value.demo !== undefined) lines.push('', '## 独立演示', '', '`' + value.demo.filename + '` · ' + value.demo.bytes + ' bytes（`demo.html` 为完整自包含 HTML，当前平台 `' + value.demo.platformId + '`）')
  else lines.push('', '传入 `platformId`（ios / android / harmonyos）可同时获得独立演示 `demo.html`。')
  return lines.join('\n')
}

export function renderMobileKit(value) {
  if (value === null || value === undefined || value.ok !== true) return '移动交互部件库生成失败：' + String(value?.error ?? '未知错误')
  const lines = ['# 移动交互部件库 · ' + value.title, '', '- 平台：`' + value.platformId + '` · 默认文件名：`' + value.filename + '` · 令牌包：' + value.packVersion + ' · HTML ' + value.bytes + ' bytes', '- 已整合 **' + value.componentCount + '** 个可交互模块，分为 ' + value.categoryCount + ' 类：' + value.components.map((id) => '`' + id + '`').join('、'), '', '`html` 字段是完整、自包含的交互部件库网页，包含分类筛选、20 个可操作模块及其无障碍语义。可用 `design_prototype({ action: "apply", title, html })` 保存预览；需要单个模块时用 `action: "component", componentId, platformId`。']
  return lines.join('\n')
}

function templateFor(platformId, templateId) {
  const template = findMobileTemplate(templateId)
  if (template === undefined) {
    return { ok: false, error: '未知移动模板：' + String(templateId ?? ''), available: MOBILE_TEMPLATES.map((item) => item.id) }
  }
  const output = { ok: true, template: clone(template) }
  if (platformId !== undefined && platformId !== null && String(platformId).trim() !== '') {
    const profile = findMobilePlatform(platformId)
    if (profile === undefined) return { ok: false, error: '未知移动平台：' + String(platformId), available: MOBILE_PROFILES.map((entry) => entry.id) }
    const tokens = tokensFor(profile, '')
    const byId = new Map(tokens.map((token) => [token.id, token]))
    const resolved = template.tokens.map((id) => {
      const token = byId.get(id)
      return token === undefined
        ? { id, value: null, status: 'missing' }
        : { id, value: token.value, darkValue: token.darkValue || null, unit: token.unit || '', status: token.status, sourceName: token.sourceName || '' }
    })
    output.platformAdaptation = {
      platformId: profile.id,
      platformName: profile.name,
      note: template.platformNotes?.[profile.id] || '',
      resolvedTokens: resolved,
      missingTokens: resolved.filter((token) => token.value === null).map((token) => token.id),
    }
  }
  return output
}

function compareFor(platformIds) {
  const requested = Array.isArray(platformIds) && platformIds.length > 0 ? platformIds : MOBILE_PROFILES.map((profile) => profile.id)
  const ids = []
  for (const item of requested) {
    const normalized = normalizeMobilePlatformId(item)
    if (normalized === '') return { ok: false, error: '未知移动平台：' + String(item), available: MOBILE_PROFILES.map((entry) => entry.id) }
    if (!ids.includes(normalized)) ids.push(normalized)
  }
  const profiles = ids.map((id) => findMobilePlatform(id))
  const allIds = []
  for (const profile of profiles) for (const token of profile.tokens) if (!allIds.includes(token.id)) allIds.push(token.id)
  const rows = allIds.map((id) => {
    const values = {}
    let label = id
    for (const profile of profiles) {
      const token = profile.tokens.find((entry) => entry.id === id)
      if (token !== undefined) {
        label = token.label || label
        values[profile.id] = { value: token.value, darkValue: token.darkValue || null, unit: token.unit || '', status: token.status }
      } else {
        values[profile.id] = null
      }
    }
    return { id, label, values }
  })
  return { ok: true, packVersion: MOBILE_PACK_VERSION, platforms: ids, rows }
}

/** Shared dispatcher used by the tool, CLI and tests. */
export function runMobile(input = {}) {
  const options = isObject(input) ? input : {}
  const action = typeof options.action === 'string' && options.action !== '' ? options.action : 'list'
  try {
    if (action === 'list') {
      const scaffolds = listMobileScaffolds()
      const kit = listMobileKitComponents({})
      return {
        ok: true,
        action,
        packVersion: MOBILE_PACK_VERSION,
        actions: MOBILE_ACTIONS,
        platforms: listMobilePlatforms(),
        templates: listMobileTemplates(),
        scaffolds: scaffolds.map((item) => ({ id: item.id, name: item.name })),
        loginTemplates: listMobileLoginTemplates({}).templates,
        authFlows: listMobileAuthFlows({}).flows,
        authComponents: listMobileAuthComponents({}).components,
        authContracts: { version: AUTH_CONTRACTS_VERSION, errorCodes: AUTH_ERROR_TAXONOMY.length, conformanceCases: AUTH_CONFORMANCE_CASES.length },
        authExtensionProviders: listAuthExtensionProviders({}).providers,
        authExtensionCatalog: { packVersion: listAuthExtensionProviders({}).packVersion, capturedAt: listAuthExtensionProviders({}).capturedAt, variants: AUTH_P2_VARIANT_COUNT, sources: MOBILE_AUTH_P2_SOURCES.length, conformanceCases: AUTH_P2_EXTENSION_CONFORMANCE_CASES.length },
        components: kit.components.map((item) => {
          const category = kit.categories.find((entry) => entry.id === item.category)
          return { id: item.id, name: item.name, category: item.category, categoryLabel: category === undefined ? item.category : category.label }
        }),
        kit: {
          filenamePattern: 'component-kit-<platform>.html',
          moduleCount: kit.components.length,
          categoryCount: MOBILE_KIT_CATEGORIES.length,
          categories: kit.categories.map((category) => ({ id: category.id, label: category.label, count: kit.components.filter((item) => item.category === category.id).length })),
        },
        counts: {
          platforms: MOBILE_PROFILES.length,
          templates: MOBILE_TEMPLATES.length,
          tokens: MOBILE_PROFILES.reduce((sum, profile) => sum + profile.tokens.length, 0),
          sources: new Set(MOBILE_PROFILES.flatMap((profile) => profile.sources.map((source) => source.url))).size,
          scaffolds: scaffolds.length,
          kitModules: kit.components.length,
          kitCategories: MOBILE_KIT_CATEGORIES.length,
          loginTemplates: MOBILE_LOGIN_TEMPLATES.length,
          authFlows: listMobileAuthFlows({}).total,
          authProviders: listMobileAuthFlows({ kind: 'provider' }).count,
          authVariants: listMobileAuthFlows({}).flows.reduce((sum, flow) => sum + flow.variantCount, 0),
          authComponents: MOBILE_AUTH_COMPONENTS.length,
          authComponentCategories: AUTH_COMPONENT_CATEGORIES.length,
          authP0Components: MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P0').length,
          authP1Components: MOBILE_AUTH_COMPONENTS.filter((item) => item.phase === 'P1').length,
          authErrorCodes: AUTH_ERROR_TAXONOMY.length,
          authConformanceCases: AUTH_CONFORMANCE_CASES.length,
          authExtensionProviders: AUTH_P2_PROVIDER_COUNT,
          authExtensionVariants: AUTH_P2_VARIANT_COUNT,
          authExtensionSources: MOBILE_AUTH_P2_SOURCES.length,
          authExtensionConformanceCases: AUTH_P2_EXTENSION_CONFORMANCE_CASES.length,
        },
      }
    }
    if (action === 'profile') {
      const profile = findMobilePlatform(options.platformId)
      if (profile === undefined) return { ok: false, error: '未知移动平台：' + String(options.platformId ?? ''), available: MOBILE_PROFILES.map((entry) => entry.id) }
      return { ok: true, action, profile: clone(profile) }
    }
    if (action === 'tokens') return { ...buildMobileTokens(options), action }
    if (action === 'templates') {
      return { ok: true, action, templates: listMobileTemplates(), count: MOBILE_TEMPLATES.length }
    }
    if (action === 'template') {
      return { ...templateFor(options.platformId, options.templateId), action }
    }
    if (action === 'compare') return { ...compareFor(options.platformIds), action }
    if (action === 'export') return { ...exportMobileTokens(options), action }
    if (action === 'scaffold') {
      const built = buildMobileTokens(options)
      if (built.ok !== true) return built
      const created = createMobileScaffold(built, { templateId: options.templateId })
      if (created.ok !== true) return { ...created, action }
      return { ...created, action, packVersion: built.packVersion, tokens: built.tokens, dark: built.dark, brandOverride: built.brandOverride }
    }
    if (action === 'login-templates') return { ...listMobileLoginTemplates(options), action }
    if (action === 'login-template') {
      const detail = getMobileLoginTemplate(options.templateId)
      return detail.ok === true ? { ...detail, action } : { ...detail, action }
    }
    if (action === 'login-scaffold') {
      const built = buildMobileTokens(options)
      if (built.ok !== true) return { ...built, action }
      const created = createMobileLoginPrototype(built, { templateId: options.templateId })
      if (created.ok !== true) return { ...created, action }
      return { ...created, action, packVersion: built.packVersion, tokens: built.tokens, dark: built.dark, brandOverride: built.brandOverride }
    }
    if (action === 'auth-flows') return { ...listMobileAuthFlows(options), action }
    if (action === 'auth-flow') {
      const id = typeof options.flowId === 'string' && options.flowId.trim() !== '' ? options.flowId : options.providerId
      return { ...getMobileAuthFlow(id, { variantId: options.variantId }), action }
    }
    if (action === 'auth-components') return { ...listMobileAuthComponents(options), action }
    if (action === 'auth-component') {
      const detail = getMobileAuthComponent(options.componentId)
      if (detail.ok !== true) return { ...detail, action }
      let demo = null
      if (typeof options.platformId === 'string' && options.platformId.trim() !== '') {
        const built = buildMobileTokens(options)
        if (built.ok !== true) return { ...built, action }
        demo = createMobileAuthComponentDemo(built, { componentId: detail.id })
        if (demo.ok !== true) return { ...demo, action }
      }
      return { ...detail, action, packVersion: MOBILE_AUTH_PACK_VERSION, demoSpec: detail.demo, demo }
    }
    if (action === 'auth-kit') {
      const built = buildMobileTokens(options)
      if (built.ok !== true) return { ...built, action }
      const created = createMobileAuthKit(built)
      if (created.ok !== true) return { ...created, action }
      return { ...created, action, packVersion: built.packVersion, tokens: built.tokens, dark: built.dark, brandOverride: built.brandOverride }
    }
    if (action === 'auth-contracts') {
      const raw = typeof options.providerId === 'string' && options.providerId.trim() !== '' ? options.providerId : options.flowId
      if (typeof raw === 'string' && raw.trim() !== '') {
        const normalized = normalizeAuthFlowId(raw)
        if (normalized === '') return { ok: false, action, error: '未知 providerId：' + raw, available: ['identity-chain', 'wecom', 'wechat', 'douyin', 'alipay'] }
        if (normalized !== 'identity-chain') return { ...getAuthContracts({ providerId: normalized }), action }
      }
      return { ...getAuthContracts({}), action }
    }
    if (action === 'auth-providers') return { ...listAuthExtensionProviders(options), action }
    if (action === 'auth-provider') {
      const id = typeof options.providerId === 'string' && options.providerId.trim() !== '' ? options.providerId : options.flowId
      return { ...getAuthExtensionProvider(id, { variantId: options.variantId }), action }
    }
    if (action === 'components') return { ...listMobileKitComponents(options), action }
    if (action === 'component') {
      const detail = getMobileKitComponent(options.componentId)
      if (detail === undefined) return { ok: false, action, error: '未知交互模块：' + String(options.componentId ?? ''), available: listMobileKitComponents({}).components.map((item) => item.id) }
      let demo = null
      if (typeof options.platformId === 'string' && options.platformId.trim() !== '') {
        const built = buildMobileTokens(options)
        if (built.ok !== true) return built
        const created = createMobileComponentDemo(built, { componentId: detail.id })
        if (created.ok !== true) return { ...created, action }
        demo = created
      }
      return { ok: true, action, component: detail, demo }
    }
    if (action === 'kit') {
      const built = buildMobileTokens(options)
      if (built.ok !== true) return built
      const created = createMobileKitGallery(built, {})
      if (created.ok !== true) return { ...created, action }
      return { ...created, action, tokens: built.tokens, dark: built.dark, brandOverride: built.brandOverride }
    }
    return { ok: false, error: '未知 action：' + action, available: MOBILE_ACTIONS }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) }
  }
}

/** Internal data quality checks used by tests and the release verifier. */
export function validateMobileCatalog() {
  const errors = []
  const warnings = []
  const profileIds = new Set()
  for (const profile of MOBILE_PROFILES) {
    if (profileIds.has(profile.id)) errors.push('duplicate profile id: ' + profile.id)
    profileIds.add(profile.id)
    if (normalizeMobilePlatformId(profile.id) !== profile.id) errors.push(profile.id + ': id must be canonical')
    const sourceIds = new Set((profile.sources || []).map((source) => source.id))
    if (sourceIds.size === 0) errors.push(profile.id + ': no sources')
    for (const source of profile.sources || []) {
      if (!/^https?:\/\//.test(String(source.url || ''))) errors.push(profile.id + ': invalid source url ' + source.id)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(source.accessedAt || ''))) errors.push(profile.id + ': invalid accessedAt ' + source.id)
    }
    const tokenIds = new Set()
    for (const token of profile.tokens || []) {
      if (tokenIds.has(token.id)) errors.push(profile.id + ': duplicate token ' + token.id)
      tokenIds.add(token.id)
      if (!['color', 'dimension', 'duration', 'fontFamily', 'fontWeight', 'number', 'shadow', 'string'].includes(token.type)) errors.push(profile.id + '/' + token.id + ': unknown token type ' + token.type)
      if (!['official', 'official-source', 'adapter'].includes(token.status)) errors.push(profile.id + '/' + token.id + ': unknown status ' + token.status)
      if (token.status === 'adapter' && (token.sourceIds || []).length === 0) errors.push(profile.id + '/' + token.id + ': adapter token needs sourceIds explaining the adaptation')
      for (const sourceId of token.sourceIds || []) if (!sourceIds.has(sourceId)) errors.push(profile.id + '/' + token.id + ': unknown source ' + sourceId)
      if (token.type === 'color' && !validateHex(String(token.value).toLowerCase())) errors.push(profile.id + '/' + token.id + ': color is not hex')
      if (token.type === 'color' && token.darkValue !== undefined && !validateHex(String(token.darkValue).toLowerCase())) errors.push(profile.id + '/' + token.id + ': dark color is not hex')
    }
    for (const tokenId of tokenIds) {
      for (const otherId of tokenIds) {
        if (otherId !== tokenId && otherId.startsWith(tokenId + '.')) {
          errors.push(profile.id + ': token path collision — ' + tokenId + ' is both a token and a group prefix of ' + otherId)
        }
      }
    }
    const core = profile.core || {}
    for (const slot of SLOTS) {
      const reference = core[slot.id]
      if (!isObject(reference) || typeof reference.token !== 'string' || reference.token === '') errors.push(profile.id + ': core slot missing ' + slot.id)
      else if (!tokenIds.has(reference.token)) errors.push(profile.id + ': core slot ' + slot.id + ' references unknown token ' + reference.token)
      else if (typeof reference.source !== 'string' || reference.source === '') warnings.push(profile.id + ': core slot ' + slot.id + ' has no source label')
    }
    for (const engineId of profile.engines || []) {
      if (!isObject((profile.engineDetails || []).find((engine) => engine.id === engineId))) errors.push(profile.id + ': engine details missing for ' + engineId)
    }
    for (const rule of profile.interactions || []) {
      if (!rule.id || !rule.title || !rule.rule) errors.push(profile.id + ': malformed interaction rule')
      for (const sourceId of rule.sourceIds || []) if (!sourceIds.has(sourceId)) errors.push(profile.id + '/' + rule.id + ': unknown source ' + sourceId)
    }
  }
  for (const template of MOBILE_TEMPLATES) {
    if (!Array.isArray(template.screens) || template.screens.length === 0) errors.push('template ' + template.id + ': no screens')
    if (!Array.isArray(template.states) || template.states.length < 3) errors.push('template ' + template.id + ': too few states')
    if (!Array.isArray(template.a11y) || template.a11y.length < 3) errors.push('template ' + template.id + ': too few a11y rules')
    for (const platformId of ['ios', 'android', 'harmonyos']) {
      if (typeof template.platformNotes?.[platformId] !== 'string' || template.platformNotes[platformId].trim() === '') errors.push('template ' + template.id + ': missing ' + platformId + ' note')
    }
    for (const tokenId of template.tokens) {
      const missingIn = MOBILE_PROFILES.filter((profile) => !profile.tokens.some((token) => token.id === tokenId)).map((profile) => profile.id)
      if (missingIn.length > 0) warnings.push('template ' + template.id + ': token ' + tokenId + ' missing in ' + missingIn.join(','))
    }
  }
  const authQuality = validateMobileAuthCatalog()
  errors.push(...authQuality.errors)
  warnings.push(...authQuality.warnings)
  const componentQuality = validateMobileAuthComponents()
  errors.push(...componentQuality.errors)
  warnings.push(...componentQuality.warnings)
  const contractQuality = validateAuthContracts()
  errors.push(...contractQuality.errors)
  warnings.push(...contractQuality.warnings)
  const extensionQuality = validateAuthExtensionCatalog()
  errors.push(...extensionQuality.errors)
  warnings.push(...extensionQuality.warnings)
  return { ok: errors.length === 0, errors, warnings, authCounts: { ...authQuality.counts, ...componentQuality.counts, ...extensionQuality.counts, contracts: { errorCodes: AUTH_ERROR_TAXONOMY.length, conformanceCases: AUTH_CONFORMANCE_CASES.length, version: AUTH_CONTRACTS_VERSION } } }
}

export const __mobileInternals = {
  tokensFor,
  cssValue,
  argbHex,
  tokenDtcg,
  templateTokenSet,
  nestedFromFlat,
}

export { MOBILE_TEMPLATES, listMobileTemplates, findMobileTemplate, listMobileScaffolds, listMobileLoginTemplates, getMobileLoginTemplate, createMobileLoginPrototype, listMobileAuthFlows, getMobileAuthFlow, validateMobileAuthCatalog, MOBILE_LOGIN_TEMPLATES, MOBILE_AUTH_PACK_VERSION, listMobileAuthComponents, getMobileAuthComponent, createMobileAuthComponentDemo, createMobileAuthKit, validateMobileAuthComponents, MOBILE_AUTH_COMPONENTS, AUTH_COMPONENT_CATEGORIES, getAuthContracts, validateAuthContracts, AUTH_CONTRACTS_VERSION, listAuthExtensionProviders, getAuthExtensionProvider, validateAuthExtensionCatalog, AUTH_P2_PROVIDER_IDS, AUTH_P2_PROVIDER_COUNT, AUTH_P2_VARIANT_COUNT }
