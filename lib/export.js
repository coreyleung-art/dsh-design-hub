/**
 * Token export compiler — multi-target output without an external build tool.
 *
 * This is the "execution" half of the token contract: import existing values,
 * then emit CSS / SCSS / JS / JSON / Swift / Android artifacts deterministically.
 * It is not a replacement for a full Style Dictionary pipeline, but it produces
 * reviewable, diffable output with zero dependencies.
 */
import { SLOTS } from './catalog.js'
import { flattenTokens, findSlotValue } from './validate.js'
import { normalizeTokenDocument } from './adapters.js'

export const EXPORT_TARGETS = [
  { id: 'css', label: 'CSS 变量' },
  { id: 'scss', label: 'SCSS 变量' },
  { id: 'js', label: 'JavaScript / ESM' },
  { id: 'json', label: 'JSON' },
  { id: 'swift', label: 'Swift' },
  { id: 'android', label: 'Android XML' },
]

function kebab(slotId) {
  return slotId.replace(/\./g, '-')
}

function camel(slotId) {
  return slotId.split('.').map((part, index) => index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)).join('')
}

function snake(slotId) {
  return slotId.replace(/\./g, '_')
}

function sanitizePrefix(value) {
  const text = String(value || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '')
  return text === '' ? 'ds' : text.slice(0, 24)
}

function collect(normalized) {
  const entries = flattenTokens(normalized.tokens)
  const dark = flattenTokens(normalized.dark)
  const values = []
  for (const slot of SLOTS) {
    const value = findSlotValue(entries, slot.id)
    const darkValue = findSlotValue(dark, slot.id)
    if (value === undefined) continue
    values.push({
      slot: slot.id,
      label: slot.label,
      type: slot.type,
      key: kebab(slot.id),
      camel: camel(slot.id),
      snake: snake(slot.id),
      value,
      darkValue: darkValue === undefined ? null : darkValue,
    })
  }
  return { values, darkCount: dark.length }
}

function cssFile(values, prefix) {
  const lines = [':root {']
  for (const item of values) lines.push('  --' + prefix + '-' + item.key + ': ' + item.value + ';')
  lines.push('}')
  const dark = values.filter((item) => item.darkValue !== null && item.darkValue !== item.value)
  if (dark.length > 0) {
    lines.push('', '[data-theme="dark"] {')
    for (const item of dark) lines.push('  --' + prefix + '-' + item.key + ': ' + item.darkValue + ';')
    lines.push('}')
  }
  return lines.join('\n') + '\n'
}

function scssFile(values, prefix) {
  const lines = ['// Design Hub token export']
  for (const item of values) lines.push('$' + prefix + '-' + item.key + ': ' + item.value + ';')
  return lines.join('\n') + '\n'
}

function jsFile(values, prefix) {
  const lines = ['// Design Hub token export', 'export const tokens = {']
  for (const item of values) lines.push('  ' + item.camel + ': ' + JSON.stringify(String(item.value)) + ',')
  lines.push('}')
  const dark = values.filter((item) => item.darkValue !== null)
  if (dark.length > 0) {
    lines.push('', 'export const darkTokens = {')
    for (const item of dark) lines.push('  ' + item.camel + ': ' + JSON.stringify(String(item.darkValue)) + ',')
    lines.push('}')
  }
  lines.push('', 'export const prefix = ' + JSON.stringify(prefix))
  return lines.join('\n') + '\n'
}

function jsonFile(values) {
  const output = { $description: 'Design Hub token export', tokens: {}, dark: {} }
  for (const item of values) {
    output.tokens[item.slot] = item.value
    if (item.darkValue !== null) output.dark[item.slot] = item.darkValue
  }
  return JSON.stringify(output, null, 2) + '\n'
}

function swiftFile(values) {
  const lines = ['import Foundation', '', 'public enum DesignTokens {']
  for (const item of values) {
    lines.push('    public static let ' + item.camel + ' = ' + JSON.stringify(String(item.value)))
  }
  lines.push('')
  const dark = values.filter((item) => item.darkValue !== null)
  if (dark.length > 0) {
    lines.push('    public enum Dark {')
    for (const item of dark) lines.push('        public static let ' + item.camel + ' = ' + JSON.stringify(String(item.darkValue)))
    lines.push('    }')
  }
  lines.push('}')
  return lines.join('\n') + '\n'
}

function androidFiles(values, prefix) {
  const colors = values.filter((item) => item.type === 'color')
  const dimens = values.filter((item) => item.type === 'dimension')
  const colorLines = ['<?xml version="1.0" encoding="utf-8"?>', '<resources>']
  for (const item of colors) colorLines.push('    <color name="' + prefix + '_' + item.snake + '">' + item.value + '</color>')
  colorLines.push('</resources>')
  const dimenLines = ['<?xml version="1.0" encoding="utf-8"?>', '<resources>']
  for (const item of dimens) dimenLines.push('    <dimen name="' + prefix + '_' + item.snake + '">' + item.value + '</dimen>')
  dimenLines.push('</resources>')
  return [
    { name: 'colors.xml', language: 'xml', content: colorLines.join('\n') + '\n' },
    { name: 'dimens.xml', language: 'xml', content: dimenLines.join('\n') + '\n' },
  ]
}

export function exportTokens(input = {}) {
  const prefix = sanitizePrefix(input.prefix)
  const targets = Array.isArray(input.targets) && input.targets.length > 0
    ? input.targets.filter((target) => EXPORT_TARGETS.some((entry) => entry.id === target))
    : ['css']
  if (targets.length === 0) {
    return { ok: false, error: 'targets 必须是：' + EXPORT_TARGETS.map((entry) => entry.id).join(', ') }
  }
  if (input.tokens === null || input.tokens === undefined || (typeof input.tokens === 'object' && Object.keys(input.tokens).length === 0)) {
    return { ok: false, error: '需要 tokens：DTCG、扁平键值或含 dark 的对象。' }
  }
  const normalized = normalizeTokenDocument(input.tokens, input.format)
  if (normalized.ok !== true) return { ok: false, error: normalized.error }
  const { values, darkCount } = collect(normalized)
  if (values.length === 0) return { ok: false, error: '没有可识别的语义槽位令牌。' }

  const files = []
  for (const target of targets) {
    if (target === 'css') files.push({ name: 'tokens.css', language: 'css', content: cssFile(values, prefix) })
    if (target === 'scss') files.push({ name: 'tokens.scss', language: 'scss', content: scssFile(values, prefix) })
    if (target === 'js') files.push({ name: 'tokens.mjs', language: 'js', content: jsFile(values, prefix) })
    if (target === 'json') files.push({ name: 'tokens.json', language: 'json', content: jsonFile(values) })
    if (target === 'swift') files.push({ name: 'DesignTokens.swift', language: 'swift', content: swiftFile(values) })
    if (target === 'android') files.push(...androidFiles(values, prefix))
  }
  const missing = SLOTS.filter((slot) => findSlotValue(flattenTokens(normalized.tokens), slot.id) === undefined).map((slot) => slot.id)

  return {
    ok: true,
    prefix,
    targets,
    format: normalized.format,
    adapter: { warnings: normalized.warnings },
    imported: { slots: values.length, darkSlots: darkCount },
    missing,
    files,
    next: ['把文件写入项目后运行 design_validate；有 error 不得交付。'],
  }
}

export function renderExport(value) {
  if (value === null || value === undefined || value.ok !== true) {
    return '导出失败：' + String(value?.error ?? '未知错误')
  }
  const lines = ['# Token export', '']
  lines.push('- 前缀：--' + value.prefix + '-* · 槽位：' + String(value.imported.slots) + '/12 · 暗色令牌：' + String(value.imported.darkSlots))
  if (value.format !== undefined) lines.push('- 输入格式：' + value.format)
  if (value.missing.length > 0) lines.push('- 缺失：' + value.missing.join(', '))
  lines.push('', '## 文件')
  for (const file of value.files) {
    lines.push('', '### ' + file.name)
    lines.push('```' + file.language)
    lines.push(file.content.replace(/\n$/, ''))
    lines.push('```')
  }
  return lines.join('\n')
}
