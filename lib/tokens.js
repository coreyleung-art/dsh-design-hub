/**
 * Token import/diff — bring an existing token set into the Design Hub contract.
 *
 * The job is not to overwrite brand values. It is to answer: which semantic
 * slots exist, which are missing, how do they map to the chosen system's public
 * token names, and what must change before the contract is usable.
 */
import { findSystem, SLOTS } from './catalog.js'
import { flattenTokens, findSlotValue, validateDesign } from './validate.js'
import { normalizeTokenDocument } from './adapters.js'

const DARK_COLOR_SLOTS = ['color.bg', 'color.surface', 'color.fg', 'color.fg.muted', 'color.border', 'color.brand']

function matchesSlot(path, slotId) {
  return findSlotValue([{ path, value: true }], slotId) === true
}

export function importTokens(input = {}) {
  const system = findSystem(input.systemId)
  if (system === undefined) {
    return {
      ok: false,
      error: '未知的设计系统 id：' + String(input.systemId ?? ''),
      hint: '先用 design_catalog({view:"compact"}) 查询，再把 systemId 传进来。',
    }
  }
  const raw = input.tokens
  if (raw === null || raw === undefined || (typeof raw === 'object' && Object.keys(raw).length === 0)) {
    return { ok: false, error: '需要 tokens：DTCG 对象、扁平键值对象或 JSON 字符串。' }
  }
  const normalized = normalizeTokenDocument(raw, input.format)
  if (normalized.ok !== true) {
    return { ok: false, error: normalized.error, hint: '支持 dtcg / tokens-studio / figma / flat；可用 format 显式指定。' }
  }
  const entries = flattenTokens(normalized.tokens)
  const darkEntries = flattenTokens(normalized.dark)
  if (entries.length === 0 && darkEntries.length === 0) {
    return { ok: false, error: 'tokens 里没有可解析的令牌值。' }
  }

  const mapping = SLOTS.map((slot) => {
    const value = findSlotValue(entries, slot.id)
    const darkValue = findSlotValue(darkEntries, slot.id)
    return {
      slot: slot.id,
      label: slot.label,
      value: value === undefined ? null : value,
      darkValue: darkValue === undefined ? null : darkValue,
      sourceToken: system.mapping[slot.id] || '',
      status: value === undefined ? 'missing' : 'mapped',
    }
  })
  const missing = mapping.filter((entry) => entry.status === 'missing').map((entry) => entry.slot)
  const mapped = mapping.length - missing.length
  const darkMissing = darkEntries.length === 0
    ? []
    : DARK_COLOR_SLOTS.filter((slot) => findSlotValue(darkEntries, slot) === undefined)

  const extras = entries
    .filter((entry) => !SLOTS.some((slot) => matchesSlot(entry.path, slot.id)))
    .map((entry) => entry.path)
  const validationTokens = normalized.tokens !== null && typeof normalized.tokens === 'object' && !Array.isArray(normalized.tokens)
    ? { ...normalized.tokens, dark: normalized.dark }
    : normalized.tokens
  const validation = validateDesign({ tokens: validationTokens })
  const validationSummary = validation.ok === true
    ? {
        verdict: validation.verdict,
        score: validation.score,
        errors: validation.summary.errors,
        warnings: validation.summary.warnings,
        top: validation.findings.slice(0, 5).map((finding) => ({ ruleId: finding.ruleId, severity: finding.severity, where: finding.where })),
      }
    : { verdict: 'fail', score: 0, errors: 1, warnings: 0, top: [] }

  const recommendations = []
  if (missing.length > 0) recommendations.push('补齐缺失槽位：' + missing.join(', '))
  if (extraCount(extras) > 0) recommendations.push('有 ' + extras.length + ' 个非语义令牌；决定保留为组件令牌或删除，避免第二套颜色体系。')
  if (darkEntries.length === 0) recommendations.push('补充暗色令牌（至少 ' + DARK_COLOR_SLOTS.join(', ') + '）。')
  else if (darkMissing.length > 0) recommendations.push('暗色缺少：' + darkMissing.join(', '))
  if (validationSummary.errors > 0) recommendations.push('先修复 design_validate 的 error，再迁移。')
  if (mapping.some((entry) => entry.value !== null && BASELINE_VALUES.has(String(entry.value).trim().toLowerCase()))) {
    recommendations.push('部分值仍是模板基线；确认品牌化完成后再交付。')
  }
  if (recommendations.length === 0) recommendations.push('契约覆盖完整；可直接进入实现或比对目标系统。')

  return {
    ok: true,
    system: {
      id: system.id,
      name: system.name,
      confidence: system.mappingConfidence,
      note: system.mappingNote,
    },
    format: normalized.format,
    adapter: { warnings: normalized.warnings },
    imported: { tokens: entries.length, darkTokens: darkEntries.length },
    coverage: { mapped, missing: missing.length, total: SLOTS.length, percent: Math.round((mapped / SLOTS.length) * 100) },
    darkCoverage: { present: darkEntries.length > 0, missing: darkMissing },
    mapping,
    extras: { count: extras.length, sample: extras.slice(0, 8) },
    validation: validationSummary,
    recommendations,
    next: [
      { tool: 'design_bridge', args: { systemId: system.id, format: 'css', dark: darkEntries.length > 0 }, why: '生成目标系统的基线，再把导入值映射过去' },
      { tool: 'design_validate', args: {}, why: '把导入令牌与组件 CSS 一起验收' },
    ],
  }
}

const BASELINE_VALUES = new Set(['#ffffff', '#f7f8fa', '#16181d', '#6b7280', '#e3e6eb', '#4d6bfe', '#0b0d12', '#12151c', '#f2f4f8', '#9aa3b2', '#262b36', '#7c91ff'])

function extraCount(extras) {
  return Array.isArray(extras) ? extras.length : 0
}

export function renderTokens(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return '令牌导入失败：' + String(value?.error ?? '未知错误')
  }
  const lines = []
  lines.push('# Token import · ' + value.system.name)
  lines.push('')
  lines.push('- 格式：' + value.format + ' · 令牌数：' + String(value.imported.tokens) + ' · 暗色令牌：' + String(value.imported.darkTokens))
  lines.push('- 覆盖：' + String(value.coverage.mapped) + '/' + String(value.coverage.total) + '（' + String(value.coverage.percent) + '%）')
  lines.push('- 验收：' + value.validation.verdict + ' · ' + String(value.validation.score) + '/100 · ' + String(value.validation.errors) + ' error / ' + String(value.validation.warnings) + ' warning')
  lines.push('')
  lines.push('| 槽位 | 当前值 | 暗色值 | 目标系统源令牌 | 状态 |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const entry of value.mapping) {
    lines.push('| `' + entry.slot + '` | ' + (entry.value === null ? '—' : '`' + String(entry.value) + '`') + ' | ' + (entry.darkValue === null ? '—' : '`' + String(entry.darkValue) + '`') + ' | ' + (entry.sourceToken === '' ? '（未映射）' : '`' + entry.sourceToken + '`') + ' | ' + entry.status + ' |')
  }
  if (value.extras.count > 0) {
    lines.push('')
    lines.push('## 非语义令牌（' + String(value.extras.count) + '）')
    lines.push('')
    for (const path of value.extras.sample) lines.push('- `' + path + '`')
  }
  lines.push('')
  lines.push('## 建议')
  lines.push('')
  for (const item of value.recommendations) lines.push('- ' + item)
  return lines.join('\n')
}
